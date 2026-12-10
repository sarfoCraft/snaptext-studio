(function () {
  'use strict';

  var $ = function (id) { return document.getElementById(id); };
  var config = window.WordToPDFConfig || {};

  function status(id, message, kind) {
    var node = $(id);
    if (!node) return;
    node.textContent = message;
    node.classList.remove('error', 'success');
    if (kind) node.classList.add(kind);
  }

  function busy(id, on, label) {
    var button = $(id);
    if (!button) return;
    var progress = $(id + 'Progress');
    if (on) {
      button.setAttribute('aria-busy', 'true');
      if (!progress) {
        progress = document.createElement('progress');
        progress.id = id + 'Progress';
        progress.className = 'wtd-conversion-progress';
        progress.setAttribute('aria-label', 'Conversion in progress');
        button.insertAdjacentElement('afterend', progress);
      }
      progress.hidden = false;
      if (!button.dataset.originalHtml) button.dataset.originalHtml = button.innerHTML;
      button.disabled = true;
      button.textContent = label || 'Working…';
    } else {
      button.removeAttribute('aria-busy');
      if (progress) progress.hidden = true;
      button.disabled = false;
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
        delete button.dataset.originalHtml;
      }
    }
  }

  var lazyLibraryPromises = Object.create(null);
  var lazyLibraryUrls = {
    mammoth: 'https://cdn.jsdelivr.net/npm/mammoth@1.13.1/mammoth.browser.min.js',
    pdfjsLib: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs',
    PDFLib: 'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    Tesseract: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
    JSZip: '/assets/vendor/jszip.min.js?v=20261129-v022speed1',
    docx: 'https://unpkg.com/docx@8.5.0/build/index.umd.js',
    Cropper: 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.js'
  };
  function loadLibrary(globalName) {
    if (window.WordToPDFLibraries && lazyLibraryUrls[globalName]) return window.WordToPDFLibraries.load(globalName, lazyLibraryUrls[globalName]);
    if (window[globalName]) return Promise.resolve(window[globalName]);
    if (lazyLibraryPromises[globalName]) return lazyLibraryPromises[globalName];
    var src = lazyLibraryUrls[globalName];
    if (!src) return Promise.reject(new Error('No approved source is configured for ' + globalName + '.'));
    lazyLibraryPromises[globalName] = new Promise(function (resolve, reject) {
      var script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.referrerPolicy = 'no-referrer';
      script.onload = function () {
        if (window[globalName]) resolve(window[globalName]);
        else { delete lazyLibraryPromises[globalName]; reject(new Error(globalName + ' loaded but did not expose its expected API.')); }
      };
      script.onerror = function () { delete lazyLibraryPromises[globalName]; reject(new Error('Could not load ' + globalName + '. Check your connection and try again.')); };
      document.head.appendChild(script);
    });
    return lazyLibraryPromises[globalName];
  }
  function loadCropperStyles() {
    if (document.querySelector('link[data-wtd-cropper-css]')) return;
    var link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = 'https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/cropper.min.css';
    link.crossOrigin = 'anonymous';
    link.referrerPolicy = 'no-referrer';
    link.setAttribute('data-wtd-cropper-css', '');
    document.head.appendChild(link);
  }

  function safeName(filename) {
    return (filename || 'document')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-z0-9_-]+/gi, '-')
      .replace(/^-+|-+$/g, '') || 'document';
  }

  function downloadBlob(blob, filename) {
    var url = URL.createObjectURL(blob);
    var link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }

  function canvasBlob(canvas, type, quality) {
    return new Promise(function (resolve, reject) {
      canvas.toBlob(function (blob) {
        if (blob) resolve(blob);
        else reject(new Error('Could not create the output file.'));
      }, type || 'image/png', quality);
    });
  }

  var MAX_IMAGE_PIXELS = 25000000;
  var MAX_BATCH_IMAGE_PIXELS = 100000000;
  var MAX_BATCH_BYTES = 100 * 1024 * 1024;
  var MAX_MERGE_BYTES = 150 * 1024 * 1024;

  function validateFile(file, types, maxBytes) {
    if (!file) throw new Error('Choose a file first.');
    var extension = (file.name.split('.').pop() || '').toLowerCase();
    if (types.indexOf(extension) === -1) throw new Error('This file type is not supported.');
    if (maxBytes && file.size > maxBytes) throw new Error('This file is too large for this browser tool.');
    if (!file.size) throw new Error('This file is empty. Choose another file.');
  }

  function fileSignatureMatches(extension, bytes) {
    function ascii(offset, value) {
      for (var i = 0; i < value.length; i++) if (bytes[offset + i] !== value.charCodeAt(i)) return false;
      return true;
    }
    if (extension === 'pdf') return ascii(0, '%PDF-');
    if (extension === 'docx') return bytes[0] === 0x50 && bytes[1] === 0x4b && [0x03, 0x05, 0x07].indexOf(bytes[2]) !== -1;
    if (extension === 'jpg' || extension === 'jpeg') return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
    if (extension === 'png') return bytes[0] === 0x89 && ascii(1, 'PNG') && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a;
    if (extension === 'gif') return ascii(0, 'GIF87a') || ascii(0, 'GIF89a');
    if (extension === 'webp') return ascii(0, 'RIFF') && ascii(8, 'WEBP');
    if (extension === 'bmp') return ascii(0, 'BM');
    return false;
  }

  async function validateFileContent(file, types, maxBytes) {
    validateFile(file, types, maxBytes);
    var extension = (file.name.split('.').pop() || '').toLowerCase();
    var header = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!fileSignatureMatches(extension, header)) {
      throw new Error('The file contents do not match the selected file type. Choose a genuine ' + extension.toUpperCase() + ' file.');
    }
    return true;
  }

  async function validateImageFile(file, maxBytes) {
    await validateFileContent(file, ['jpg', 'jpeg', 'png', 'webp', 'bmp', 'gif'], maxBytes || 20 * 1024 * 1024);
    var bitmap;
    try { bitmap = await createImageBitmap(file); }
    catch (error) { throw new Error('This image could not be decoded. Try another image file.'); }
    var pixels = bitmap.width * bitmap.height;
    var tooLarge = bitmap.width > 12000 || bitmap.height > 12000 || pixels > MAX_IMAGE_PIXELS;
    if (bitmap.close) bitmap.close();
    if (tooLarge) throw new Error('This image has very large dimensions. Use an image with no more than 25 megapixels and 12,000 pixels on either side.');
    return pixels;
  }

  function validateBatchSize(files, maxTotalBytes, label) {
    var total = files.reduce(function (sum, file) { return sum + (file ? file.size : 0); }, 0);
    if (total > maxTotalBytes) {
      var mb = Math.round(maxTotalBytes / (1024 * 1024));
      throw new Error((label || 'Selected files') + ' exceed the combined ' + mb + ' MB limit. Choose fewer or smaller files.');
    }
  }


  async function loadPdfJs(file) {
    var pdfjs = await loadLibrary('pdfjsLib');
    if (config.pdfWorkerUrl) pdfjs.GlobalWorkerOptions.workerSrc = config.pdfWorkerUrl;
    var task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false });
    try { return await task.promise; } catch (error) { try { await task.destroy(); } catch (_) {} throw error; }
  }

  // Keep per-page allocations bounded; do not silently downsample or crop output.
  function validatePdfViewport(view) {
    var w = Math.ceil(view.width), h = Math.ceil(view.height);
    if (!Number.isFinite(w) || !Number.isFinite(h) || w < 1 || h < 1 || w > 12000 || h > 12000 || w * h > 25000000) {
      throw new Error('A PDF page exceeds the browser rendering limit (25 megapixels or 12,000 pixels per side). Try a smaller page.');
    }
  }
  async function releasePdf(pdf) { if (pdf) { try { await pdf.destroy(); } catch (_) {} } }

  async function loadPdfLib(file) {
    var lib = await loadLibrary('PDFLib');
    return lib.PDFDocument.load(await file.arrayBuffer(), { ignoreEncryption: false });
  }

  function addFileChange(inputId, buttonId, statusId, minFiles) {
    var input = $(inputId);
    var button = $(buttonId);
    if (!input || !button) return;
    minFiles = minFiles || 1;
    input.addEventListener('change', function () {
      var count = input.files ? input.files.length : 0;
      button.disabled = button.getAttribute('aria-busy') === 'true' || count < minFiles;
      if (count) status(statusId, count + ' file' + (count === 1 ? '' : 's') + ' selected. Ready to process.');
      else status(statusId, 'Choose a file to begin.');
    });
  }

  // Local IndexedDB handoff. Cropped images expire after one hour and are cleaned on tool-page visits.
  var TRANSFER_TTL_MS = 60 * 60 * 1000;
  var transfer = {
    open: function () {
      return new Promise(function (resolve, reject) {
        if (!window.indexedDB) return reject(new Error('This browser does not support the local crop handoff.'));
        var request = indexedDB.open('wordtopdf-transfer', 1);
        request.onupgradeneeded = function () {
          if (!request.result.objectStoreNames.contains('files')) request.result.createObjectStore('files');
        };
        request.onsuccess = function () {
          request.result.onversionchange = function () { request.result.close(); };
          resolve(request.result);
        };
        request.onerror = function () { reject(request.error); };
      });
    },
    cleanup: async function () {
      var db = await transfer.open();
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readwrite');
        var store = tx.objectStore('files');
        var request = store.get('crop');
        request.onsuccess = function () {
          var record = request.result;
          if (record && (!record.createdAt || Date.now() - record.createdAt > TRANSFER_TTL_MS)) store.delete('crop');
        };
        request.onerror = function () { db.close(); reject(request.error); };
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('Could not clean temporary browser storage.')); };
      });
    },
    save: async function (blob) {
      var db = await transfer.open();
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readwrite');
        tx.objectStore('files').put({ blob: blob, createdAt: Date.now(), contentType: blob.type || 'image/png' }, 'crop');
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); reject(tx.error); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('Could not save the temporary crop.')); };
      });
    },
    take: async function () {
      var db = await transfer.open();
      return new Promise(function (resolve, reject) {
        var tx = db.transaction('files', 'readwrite');
        var store = tx.objectStore('files');
        var request = store.get('crop');
        var result = null;
        request.onsuccess = function () {
          var record = request.result;
          if (record && record.blob && record.createdAt && Date.now() - record.createdAt <= TRANSFER_TTL_MS) result = record.blob;
          // Remove both consumed records and legacy records without a verifiable creation time.
          if (record) store.delete('crop');
        };
        request.onerror = function () { db.close(); reject(request.error); };
        tx.oncomplete = function () { db.close(); resolve(result); };
        tx.onerror = function () { db.close(); reject(tx.error); };
        tx.onabort = function () { db.close(); reject(tx.error || new Error('Could not retrieve the temporary crop.')); };
      });
    }
  };
  window.WordToPDFTransfer = transfer;

  // Bound the declared DOCX ZIP structure before invoking the document reader.
  function inspectDocxArchive(buffer) {
    var view = new DataView(buffer), size = view.byteLength;
    function fail() { throw new Error('Invalid or unsupported DOCX archive. Save a new standard DOCX copy and retry.'); }
    function u16(p) { return view.getUint16(p, true); }
    function u32(p) { return view.getUint32(p, true); }
    if (size < 22) fail();
    var end = -1;
    for (var p = size - 22; p >= Math.max(0, size - 65557); p--) {
      if (u32(p) === 0x06054b50 && p + 22 + u16(p + 20) === size) { end = p; break; }
    }
    if (end < 0 || u16(end + 4) || u16(end + 6) || u16(end + 8) !== u16(end + 10)) fail();
    var count = u16(end + 10), length = u32(end + 12), start = u32(end + 16);
    if (!count || count > 4096 || start + length !== end) fail();
    var pos = start, total = 0, names = new Set(), ranges = [];
    var decoder = new TextDecoder('utf-8', {fatal:true});
    for (var i = 0; i < count; i++) {
      if (pos + 46 > end || u32(pos) !== 0x02014b50) fail();
      var flags = u16(pos + 8), method = u16(pos + 10), compressed = u32(pos + 20), expanded = u32(pos + 24);
      var nameLen = u16(pos + 28), extraLen = u16(pos + 30), commentLen = u16(pos + 32), local = u32(pos + 42);
      var next = pos + 46 + nameLen + extraLen + commentLen;
      if (!nameLen || next > end || u16(pos + 34) || flags & 0x2041 || (method !== 0 && method !== 8)) fail();
      if (compressed === 0xffffffff || expanded === 0xffffffff || local === 0xffffffff || (method === 0 && compressed !== expanded)) fail();
      total += expanded;
      if (total > 128 * 1024 * 1024) throw new Error('DOCX expanded size exceeds the 128 MB browser safety limit. Reduce embedded images or split the document.');
      var nameBytes = new Uint8Array(buffer, pos + 46, nameLen), name;
      try { name = decoder.decode(nameBytes); } catch (_) { fail(); }
      if (name.startsWith('/') || /[\\\u0000-\u001f]/.test(name) || name.split('/').some(function (part) { return part === '..' || part === '.'; }) || names.has(name)) fail();
      names.add(name);
      if (local + 30 > start || u32(local) !== 0x04034b50 || u16(local + 6) !== flags || u16(local + 8) !== method || u16(local + 26) !== nameLen) fail();
      var dataStart = local + 30 + nameLen + u16(local + 28), dataEnd = dataStart + compressed;
      if (dataStart > start || dataEnd > start) fail();
      for (var j = 0; j < nameLen; j++) if (view.getUint8(local + 30 + j) !== nameBytes[j]) fail();
      if (!(flags & 8) && (u32(local + 18) !== compressed || u32(local + 22) !== expanded)) fail();
      ranges.push([local, dataEnd]);
      pos = next;
    }
    ranges.sort(function (a,b) { return a[0] - b[0]; });
    for (var k = 1; k < ranges.length; k++) if (ranges[k][0] < ranges[k - 1][1]) fail();
    if (pos !== end || !names.has('[Content_Types].xml') || !names.has('word/document.xml') || !names.has('_rels/.rels')) fail();
    return buffer;
  }

  function initWordToPdf() {
    var input = $('wordPdfInput');
    var button = $('wordPdfBtn');
    if (!input || !button) return;

    input.addEventListener('change', function () {
      var file = input.files && input.files[0];
      button.disabled = !file;
      status('wordPdfStatus', file ? file.name + ' selected. Ready to convert.' : 'Choose a DOCX file to begin.');
    });

    button.addEventListener('click', async function () {
      var file = input.files && input.files[0];
      if (!file || button.disabled) return;
      var printWindow = window.open('', '_blank');
      if (!printWindow) {
        status('wordPdfStatus', 'Allow pop-ups for this site, then try again.', 'error');
        return;
      }
      busy('wordPdfBtn', true, 'Preparing document…');
      input.disabled = true;
      try {
        status('wordPdfStatus', 'Validating DOCX file…');
        await validateFileContent(file, ['docx'], 25 * 1024 * 1024);
        var docxBuffer = inspectDocxArchive(await file.arrayBuffer());
        status('wordPdfStatus', 'Loading document reader…');
        var mammoth = await loadLibrary('mammoth');
        status('wordPdfStatus', 'Reading DOCX content…');
        var result = await mammoth.convertToHtml({ arrayBuffer: docxBuffer }, { externalFileAccess: false, includeEmbeddedStyleMap: false });
        status('wordPdfStatus', 'Preparing print layout…');
        var safeHtml = sanitizeDocumentHtml(result.value || '');
        if (!safeHtml.trim()) throw new Error('No readable document content was found in this DOCX file.');
        var title = escapeHtml(file.name.replace(/\.docx$/i, '') || 'Word document');
        var nonce = Array.from(crypto.getRandomValues(new Uint8Array(16)), function (byte) { return byte.toString(16).padStart(2, '0'); }).join('');
        printWindow.opener = null;
        printWindow.document.open();
        printWindow.document.write(
          '<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
          '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; img-src data:; style-src \'unsafe-inline\'; script-src \'nonce-' + nonce + '\'; base-uri \'none\'; form-action \'none\'">' +
          '<title>' + title + ' | WordToPDF</title><style>' +
          'html{background:#fff}body{margin:0;padding:24mm 18mm;color:#1b2437;font:11pt/1.6 Arial,Helvetica,sans-serif}' +
          'main{max-width:850px;margin:0 auto}h1,h2,h3{line-height:1.25;break-after:avoid}p{margin:0 0 10pt}table{width:100%;border-collapse:collapse;margin:12pt 0}td,th{border:1px solid #cbd5e1;padding:6pt;vertical-align:top}img{max-width:100%;height:auto}li{margin:0 0 4pt}a{color:#174ea6;text-decoration:underline}' +
          '@page{size:A4;margin:18mm}@media print{body{padding:0}a{color:inherit;text-decoration:none}}' +
          '</style></head><body><main>' + safeHtml + '</main><script nonce="' + nonce + '">window.addEventListener("load",function(){setTimeout(function(){window.focus();window.print();},400);});</script></body></html>'
        );
        printWindow.document.close();
        status('wordPdfStatus', 'Print window opened. Choose “Save as PDF” as the destination.', 'success');
      } catch (error) {
        if (printWindow && !printWindow.closed) printWindow.close();
        status('wordPdfStatus', error.message || 'Could not convert this DOCX file.', 'error');
      } finally {
        input.disabled = false;
        busy('wordPdfBtn', false);
        button.disabled = !(input.files && input.files[0]);
      }
    });
  }

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, function (ch) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[ch];
    });
  }

  function sanitizeDocumentHtml(html) {
    // Template contents are inert: untrusted markup is never attached to the active document.
    var template = document.createElement('template');
    template.innerHTML = html;
    var allowed = new Set(['P','BR','STRONG','B','EM','I','U','H1','H2','H3','H4','UL','OL','LI','TABLE','THEAD','TBODY','TR','TH','TD','BLOCKQUOTE','A','IMG','HR','SUP','SUB']);
    var blocked = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','TEMPLATE','NOSCRIPT','LINK','META','BASE','FORM','INPUT','BUTTON','TEXTAREA','SELECT']);
    function copyNode(node, depth) {
      if (depth > 100) throw new Error('Document formatting is nested too deeply.');
      if (node.nodeType === Node.TEXT_NODE) return document.createTextNode(node.nodeValue || '');
      var fragment = document.createDocumentFragment();
      if (node.nodeType !== Node.ELEMENT_NODE || node.namespaceURI !== 'http://www.w3.org/1999/xhtml' || blocked.has(node.tagName)) return fragment;
      if (!allowed.has(node.tagName)) {
        Array.prototype.forEach.call(node.childNodes, function (child) { fragment.appendChild(copyNode(child, depth + 1)); });
        return fragment;
      }
      var clean = document.createElement(node.tagName.toLowerCase());
      if (node.tagName === 'A') {
        var href = (node.getAttribute('href') || '').trim();
        try {
          // Do not reinterpret relative paths as links to this converter's origin.
          var parsedUrl = new URL(href);
          if (['http:', 'https:', 'mailto:'].indexOf(parsedUrl.protocol) !== -1) clean.setAttribute('href', parsedUrl.href);
        } catch (e) {}
        clean.setAttribute('rel', 'noopener noreferrer');
      }
      if (node.tagName === 'IMG') {
        var src = node.getAttribute('src') || '';
        if (/^data:image\/(png|jpeg|gif|webp);base64,[a-z0-9+/=]+$/i.test(src)) clean.setAttribute('src', src);
        clean.setAttribute('alt', node.getAttribute('alt') || '');
      }
      if (node.tagName === 'TD' || node.tagName === 'TH') {
        ['colspan', 'rowspan'].forEach(function (attr) {
          var value = parseInt(node.getAttribute(attr), 10);
          if (value > 0 && value < 100) clean.setAttribute(attr, String(value));
        });
      }
      Array.prototype.forEach.call(node.childNodes, function (child) { clean.appendChild(copyNode(child, depth + 1)); });
      return clean;
    }
    var wrapper = document.createElement('div');
    Array.prototype.forEach.call(template.content.childNodes, function (child) { wrapper.appendChild(copyNode(child, 0)); });
    return wrapper.innerHTML;
  }

  function initPdfToWord() {
    addFileChange('pdfWordInput', 'pdfWordBtn', 'pdfWordStatus');
    var button = $('pdfWordBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var file = $('pdfWordInput').files && $('pdfWordInput').files[0];
      if (!file || button.disabled) return;
      var pdf = null, activeCanvas = null;
      var input = $('pdfWordInput');
      input.disabled = true;
      busy('pdfWordBtn', true, 'Validating PDF…');
      var ocrWorker = null;
      try {
        await validateFileContent(file, ['pdf'], 50 * 1024 * 1024);
        busy('pdfWordBtn', true, 'Extracting text…');
        status('pdfWordStatus', 'Opening PDF pages…');
        pdf = await loadPdfJs(file);
        if (pdf.numPages > 100) throw new Error('This PDF has more than 100 pages. Split it into smaller files before converting.');
        var docx = await loadLibrary('docx');
        var paragraphs = [];
        var foundText = false;
        for (var pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          status('pdfWordStatus', 'Reading page ' + pageNo + ' of ' + pdf.numPages + '…');
          var page = await pdf.getPage(pageNo);
          var content = await page.getTextContent();
          var items = content.items.filter(function (item) { return item.str && item.str.trim(); });
          var positioned = items.map(function (item) {
            return { text: item.str.trim(), x: item.transform ? item.transform[4] : 0, y: item.transform ? item.transform[5] : 0 };
          }).sort(function (a, b) {
            return Math.abs(b.y - a.y) > 2 ? b.y - a.y : a.x - b.x;
          });
          var lines = [];
          var current = '';
          var currentY = null;
          positioned.forEach(function (item) {
            if (currentY !== null && Math.abs(item.y - currentY) > 3) {
              if (current.trim()) lines.push(current.trim());
              current = '';
            }
            current += (current ? ' ' : '') + item.text;
            currentY = item.y;
          });
          if (current.trim()) lines.push(current.trim());

          // A scanned page can contain a small selectable item (for example,
          // a page number) while the main text is only an image. OCR sparse
          // pages as well as pages with no selectable text.
          var selectableTextLength = lines.join(' ').replace(/\s+/g, ' ').trim().length;
          if (selectableTextLength < 60) {
            var canvas = null;
            try {
              if (!ocrWorker) {
                var tesseract = await loadLibrary('Tesseract');
                ocrWorker = await tesseract.createWorker($('pdfWordLanguage') ? $('pdfWordLanguage').value : 'eng', 1);
              }
              status('pdfWordStatus', 'Running OCR on scanned or mixed-content page ' + pageNo + ' of ' + pdf.numPages + '…');
              var viewport = page.getViewport({ scale: 1.5 });
              validatePdfViewport(viewport);
              canvas = document.createElement('canvas');
              canvas.width = Math.ceil(viewport.width);
              canvas.height = Math.ceil(viewport.height);
              await page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
              var ocr = await ocrWorker.recognize(canvas);
              var ocrLines = (ocr.data.text || '').split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
              var ocrTextLength = ocrLines.join(' ').replace(/\s+/g, ' ').trim().length;
              if (ocrTextLength > selectableTextLength) lines = ocrLines;
            } catch (ocrError) {
              // Preserve any selectable text if the optional OCR engine fails.
              // If the page has no text at all, allow the conversion to report
              // the OCR error rather than silently returning an empty page.
              if (!lines.length) throw ocrError;
              status('pdfWordStatus', 'OCR was unavailable on page ' + pageNo + '; keeping its selectable text.');
            } finally {
              if (canvas) { canvas.width = 0; canvas.height = 0; }
            }
          }
          if (page.cleanup) page.cleanup();
          if (lines.length) foundText = true;
          if (pageNo > 1) {
            paragraphs.push(new docx.Paragraph({
              text: 'Page ' + pageNo,
              heading: docx.HeadingLevel ? docx.HeadingLevel.HEADING_2 : undefined,
              pageBreakBefore: true
            }));
          }
          lines.forEach(function (line) {
            paragraphs.push(new docx.Paragraph({ children: [new docx.TextRun({ text: line })] }));
          });
        }
        if (!foundText) throw new Error('No readable text was found. Try a text-based PDF or a clearer scan.');
        var documentFile = new docx.Document({ sections: [{ properties: {}, children: paragraphs }] });
        var blob = await docx.Packer.toBlob(documentFile);
        downloadBlob(blob, safeName(file.name) + '-converted.docx');
        status('pdfWordStatus', 'DOCX downloaded. Review the layout and OCR text before using it.', 'success');
      } catch (error) {
        status('pdfWordStatus', error.message || 'Could not convert this PDF.', 'error');
      } finally {
        if (ocrWorker) {
          try { await ocrWorker.terminate(); } catch (e) {}
        }
        if (activeCanvas) { activeCanvas.width = 0; activeCanvas.height = 0; }
        await releasePdf(pdf);
        input.disabled = false;
        busy('pdfWordBtn', false);
        button.disabled = !input.files.length;
      }
    });
  }

  function initPdfToImages() {
    addFileChange('pdfImagesInput', 'pdfImagesBtn', 'pdfImagesStatus');
    var button = $('pdfImagesBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var file = $('pdfImagesInput').files && $('pdfImagesInput').files[0];
      if (!file || button.disabled) return;
      var pdf = null, activeCanvas = null;
      var input = $('pdfImagesInput');
      input.disabled = true;
      busy('pdfImagesBtn', true, 'Validating PDF…');
      try {
        await validateFileContent(file, ['pdf'], 50 * 1024 * 1024);
        busy('pdfImagesBtn', true, 'Rendering pages…');
        pdf = await loadPdfJs(file);
        if (pdf.numPages > 150) throw new Error('This PDF has more than 150 pages. Split it into smaller files first.');
        var JSZip = await loadLibrary('JSZip');
        var zip = new JSZip();
        for (var i = 1; i <= pdf.numPages; i++) {
          status('pdfImagesStatus', 'Rendering page ' + i + ' of ' + pdf.numPages + '…');
          var page = await pdf.getPage(i);
          var viewport = page.getViewport({ scale: 1.5 });
          validatePdfViewport(viewport);
          var canvas = activeCanvas = document.createElement('canvas');
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          await page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
          zip.file('page-' + String(i).padStart(3, '0') + '.png', await canvasBlob(canvas));
          canvas.width = 0; canvas.height = 0; activeCanvas = null;
          if (page.cleanup) page.cleanup();
        }
        downloadBlob(await zip.generateAsync({ type: 'blob' }), safeName(file.name) + '-pages.zip');
        status('pdfImagesStatus', pdf.numPages + ' page images exported.', 'success');
      } catch (error) {
        status('pdfImagesStatus', error.message || 'Could not export PDF pages.', 'error');
      } finally {
        if (activeCanvas) { activeCanvas.width = 0; activeCanvas.height = 0; }
        await releasePdf(pdf);
        input.disabled = false;
        busy('pdfImagesBtn', false);
        button.disabled = !input.files.length;
      }
    });
  }

  async function imageToPngBytes(file) {
    var bitmap = await createImageBitmap(file);
    var canvas = document.createElement('canvas');
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    var ctx = canvas.getContext('2d');
    ctx.drawImage(bitmap, 0, 0);
    if (bitmap.close) bitmap.close();
    var blob = await canvasBlob(canvas, 'image/png');
    return blob.arrayBuffer();
  }

  function initImagesToPdf() {
    addFileChange('imagesPdfInput', 'imagesPdfBtn', 'imagesPdfStatus');
    var button = $('imagesPdfBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var files = Array.from(($('imagesPdfInput').files || []));
      if (!files.length) return;
      try {
        if (files.length > 50) throw new Error('Choose 50 images or fewer at a time.');
        validateBatchSize(files, MAX_BATCH_BYTES, 'Selected images');
        busy('imagesPdfBtn', true, 'Building PDF…');
        $('imagesPdfInput').disabled = true;
        var pdfBlob = await window.WTDImagePdf.convert(files, {a4:true,maxFiles:50,maxBytes:MAX_BATCH_BYTES,extensions:['jpg','jpeg','png','webp','bmp','gif'],progress:function(i,n){status('imagesPdfStatus','Adding image '+i+' of '+n+'…');}});
        downloadBlob(pdfBlob, 'wordtopdf-images-to-pdf.pdf');
        status('imagesPdfStatus', files.length + ' image(s) combined into a PDF.', 'success');
      } catch (error) {
        status('imagesPdfStatus', error.message || 'Could not create the PDF.', 'error');
      } finally {
        $('imagesPdfInput').disabled = false;
        busy('imagesPdfBtn', false);
        button.disabled = !$('imagesPdfInput').files.length;
      }
    });
  }

  function initMergePdf() {
    addFileChange('mergePdfInput', 'mergePdfBtn', 'mergePdfStatus', 2);
    var button = $('mergePdfBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var input = $('mergePdfInput');
      var files = Array.from(input.files || []);
      if (button.disabled || files.length < 2) return;
      input.disabled = true;
      busy('mergePdfBtn', true, 'Validating PDFs…');
      try {
        if (files.length > 20) throw new Error('Choose 20 PDFs or fewer at a time.');
        validateBatchSize(files, MAX_MERGE_BYTES, 'Selected PDFs');
        busy('mergePdfBtn', true, 'Merging PDFs…');
        var PDFDocument = (await loadLibrary('PDFLib')).PDFDocument;
        var merged = await PDFDocument.create();
        var totalPages = 0;
        for (var i = 0; i < files.length; i++) {
          await validateFileContent(files[i], ['pdf'], 50 * 1024 * 1024);
          status('mergePdfStatus', 'Adding file ' + (i + 1) + ' of ' + files.length + '…');
          var source = await PDFDocument.load(await files[i].arrayBuffer(), { ignoreEncryption: false });
          var count = source.getPageCount();
          if (!Number.isSafeInteger(count) || count < 1) throw new Error('A selected PDF contains no usable pages.');
          totalPages += count;
          if (totalPages > 300) throw new Error('These PDFs contain more than 300 pages combined. Merge fewer pages at a time.');
          var pages = await merged.copyPages(source, source.getPageIndices());
          pages.forEach(function (page) { merged.addPage(page); });
        }
        var bytes = await merged.save();
        downloadBlob(new Blob([bytes], { type: 'application/pdf' }), 'wordtopdf-merged.pdf');
        status('mergePdfStatus', 'Merged ' + files.length + ' PDFs successfully.', 'success');
      } catch (error) {
        status('mergePdfStatus', error.message || 'Could not merge these PDFs. Password-protected files may not work.', 'error');
      } finally {
        input.disabled = false;
        busy('mergePdfBtn', false);
        button.disabled = input.files.length < 2;
      }
    });
  }

  function parsePageSelection(raw, pageCount) {
    if (!Number.isSafeInteger(pageCount) || pageCount < 1 || pageCount > 300) throw new Error('Use a PDF with 1 to 300 pages.');
    if (raw.length > 4000) throw new Error('Page selection is too long.');
    if (!raw.trim()) return Array.from({ length: pageCount }, function (_, index) { return index; });
    var selected = new Set();
    raw.split(',').forEach(function (part) {
      var value = part.trim();
      if (!value) return;
      var match = value.match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!match) throw new Error('Invalid page range: "' + value + '". Use a format like 1, 3-5.');
      var start = Number(match[1]);
      var end = Number(match[2] || match[1]);
      if (start < 1 || end < start || end > pageCount) throw new Error('Page range ' + value + ' is outside this PDF (1-' + pageCount + ').');
      for (var p = start; p <= end; p++) selected.add(p - 1);
    });
    if (!selected.size) throw new Error('Enter at least one valid page number.');
    return Array.from(selected).sort(function (a, b) { return a - b; });
  }

  function initSplitPdf() {
    addFileChange('splitPdfInput', 'splitPdfBtn', 'splitPdfStatus');
    var button = $('splitPdfBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var input = $('splitPdfInput'), pagesInput = $('splitPagesInput');
      var file = input.files && input.files[0];
      if (!file || button.disabled) return;
      var range = pagesInput ? pagesInput.value : '';
      input.disabled = true;
      if (pagesInput) pagesInput.disabled = true;
      busy('splitPdfBtn', true, 'Validating PDF…');
      try {
        await validateFileContent(file, ['pdf'], 50 * 1024 * 1024);
        busy('splitPdfBtn', true, 'Extracting pages…');
        var source = await loadPdfLib(file);
        var indices = parsePageSelection(range, source.getPageCount());
        var output = await (await loadLibrary('PDFLib')).PDFDocument.create();
        var copied = await output.copyPages(source, indices);
        copied.forEach(function (page) { output.addPage(page); });
        var bytes = await output.save();
        downloadBlob(new Blob([bytes], { type: 'application/pdf' }), safeName(file.name) + '-selected-pages.pdf');
        status('splitPdfStatus', 'Exported ' + indices.length + ' page(s).', 'success');
      } catch (error) {
        status('splitPdfStatus', error.message || 'Could not split this PDF.', 'error');
      } finally {
        input.disabled = false;
        if (pagesInput) pagesInput.disabled = false;
        busy('splitPdfBtn', false);
        button.disabled = !input.files.length;
      }
    });
  }

  function initCompressPdf() {
    addFileChange('compressPdfInput', 'compressPdfBtn', 'compressPdfStatus');
    var slider = $('compressQuality');
    if (slider) slider.addEventListener('input', function () {
      if ($('compressQualityValue')) $('compressQualityValue').textContent = slider.value + '%';
    });
    var button = $('compressPdfBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var file = $('compressPdfInput').files && $('compressPdfInput').files[0];
      if (!file || button.disabled) return;
      var pdf = null, activeCanvas = null;
      var input = $('compressPdfInput');
      var quality = Number(slider ? slider.value : 65) / 100;
      input.disabled = true;
      if (slider) slider.disabled = true;
      busy('compressPdfBtn', true, 'Validating PDF…');
      try {
        await validateFileContent(file, ['pdf'], 50 * 1024 * 1024);
        busy('compressPdfBtn', true, 'Rendering pages…');
        pdf = await loadPdfJs(file);
        if (!Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1 || pdf.numPages > 80) throw new Error('This PDF has more than 80 pages. Split it into smaller files first.');
        var PDFDocument = (await loadLibrary('PDFLib')).PDFDocument;
        var output = await PDFDocument.create();
        if (!Number.isFinite(quality) || quality < .35 || quality > .9) throw new Error('Choose a quality between 35% and 90%.');
        var encodedTotal = 0;
        for (var pageNo = 1; pageNo <= pdf.numPages; pageNo++) {
          status('compressPdfStatus', 'Optimizing page ' + pageNo + ' of ' + pdf.numPages + '…');
          var page = await pdf.getPage(pageNo);
          var base = page.getViewport({ scale: 1 });
          var view = page.getViewport({ scale: 1.2 });
          validatePdfViewport(view);
          var canvas = activeCanvas = document.createElement('canvas');
          canvas.width = Math.ceil(view.width);
          canvas.height = Math.ceil(view.height);
          var ctx = canvas.getContext('2d');
          ctx.fillStyle = '#fff';
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          await page.render({ canvasContext: ctx, viewport: view, background: '#ffffff' }).promise;
          var jpeg = await canvasBlob(canvas, 'image/jpeg', quality);
          if (jpeg.type !== 'image/jpeg') throw new Error('JPEG encoding is unavailable.');
          encodedTotal += jpeg.size;
          if (encodedTotal > 100 * 1024 * 1024) throw new Error('Rendered images exceed the 100 MB processing budget. Split the PDF first.');
          var image = await output.embedJpg(await jpeg.arrayBuffer());
          var outPage = output.addPage([base.width, base.height]);
          outPage.drawImage(image, { x: 0, y: 0, width: base.width, height: base.height });
          canvas.width = 0; canvas.height = 0; activeCanvas = null;
          if (page.cleanup) page.cleanup();
        }
        var bytes = await output.save({ useObjectStreams: true });
        var blob = new Blob([bytes], { type: 'application/pdf' });
        downloadBlob(blob, safeName(file.name) + '-compressed.pdf');
        var change = Math.round((1 - blob.size / file.size) * 100);
        status('compressPdfStatus', change > 0 ? 'New file is about ' + change + '% smaller. Text is now image-based; links, annotations and forms are not preserved.' : 'Export complete, but the file did not become smaller. Text is now image-based; links, annotations and forms are not preserved.', change > 0 ? 'success' : '');
      } catch (error) {
        status('compressPdfStatus', error.message || 'Could not compress this PDF.', 'error');
      } finally {
        if (activeCanvas) { activeCanvas.width = 0; activeCanvas.height = 0; }
        await releasePdf(pdf);
        input.disabled = false;
        if (slider) slider.disabled = false;
        busy('compressPdfBtn', false);
        button.disabled = !input.files.length;
      }
    });
  }

  function initImageConvert() {
    addFileChange('imageConvertInput', 'imageConvertBtn', 'imageConvertStatus');
    var button = $('imageConvertBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      var files = Array.from(($('imageConvertInput').files || []));
      if (!files.length) return;
      try {
        if (files.length > 50) throw new Error('Choose 50 images or fewer at a time.');
        validateBatchSize(files, MAX_BATCH_BYTES, 'Selected images');
        busy('imageConvertBtn', true, 'Converting images…');
        var mime = $('imageFormatSelect').value;
        var extension = mime === 'image/png' ? 'png' : 'jpg';
        var JSZip = files.length > 1 ? await loadLibrary('JSZip') : null;
        var zip = files.length > 1 ? new JSZip() : null;
        var single = null;
        var usedNames = new Set();
        for (var i = 0; i < files.length; i++) {
          await validateImageFile(files[i], 20 * 1024 * 1024);
          status('imageConvertStatus', 'Converting image ' + (i + 1) + ' of ' + files.length + '…');
          var bitmap = await createImageBitmap(files[i]);
          var canvas = document.createElement('canvas');
          canvas.width = bitmap.width;
          canvas.height = bitmap.height;
          var ctx = canvas.getContext('2d');
          if (mime === 'image/jpeg') {
            ctx.fillStyle = '#fff';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
          }
          ctx.drawImage(bitmap, 0, 0);
          if (bitmap.close) bitmap.close();
          var blob = await canvasBlob(canvas, mime, 0.92);
          var stem = safeName(files[i].name), name = stem + '.' + extension, suffix = 2;
          while (usedNames.has(name.toLowerCase())) name = stem + '-' + suffix++ + '.' + extension;
          usedNames.add(name.toLowerCase());
          if (zip) zip.file(name, blob);
          else single = { blob: blob, name: name };
        }
        if (zip) downloadBlob(await zip.generateAsync({ type: 'blob' }), 'wordtopdf-converted-images.zip');
        else downloadBlob(single.blob, single.name);
        status('imageConvertStatus', files.length + ' image(s) converted to ' + extension.toUpperCase() + '.', 'success');
      } catch (error) {
        status('imageConvertStatus', error.message || 'Could not convert these images.', 'error');
      } finally {
        busy('imageConvertBtn', false);
      }
    });
  }

  function initBackgroundRemover() {
    var input = $('bgRemoveInput');
    if (!input) return;
    var imageInfo = null;
    var sample = null, originalFrame = null, generation = 0;
    input.addEventListener('change', async function () {
      var token = ++generation;
      imageInfo = sample = originalFrame = null;
      $('bgRemoveBtn').disabled = true;
      $('bgPreviewWrap').classList.add('hidden');
      var file = input.files && input.files[0];
      if (!file) { status('bgRemoveStatus', 'Choose an image to begin.'); return; }
      try {
        await validateImageFile(file, 20 * 1024 * 1024);
        var bitmap = await createImageBitmap(file);
        if (token !== generation) { bitmap.close(); return; }
        var maxSide = 1200;
        var scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
        var canvas = $('bgCanvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        canvas.getContext('2d', { willReadFrequently: true }).drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        imageInfo = { name: file.name };
        originalFrame = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height);
        if (bitmap.close) bitmap.close();
        sample = null;
        $('bgSampleDot').style.background = '#fff';
        $('bgSampleText').textContent = 'Click the background to sample its colour.';
        $('bgPreviewWrap').classList.remove('hidden');
        $('bgRemoveBtn').disabled = false;
        status('bgRemoveStatus', 'Click a plain background area in the preview to sample its colour.');
      } catch (error) {
        if (token === generation) status('bgRemoveStatus', error.message || 'Could not open this image.', 'error');
      }
    });
    var canvas = $('bgCanvas');
    if (canvas) canvas.addEventListener('click', function (event) {
      if (!originalFrame) return;
      var rect = canvas.getBoundingClientRect();
      var x = Math.max(0, Math.min(canvas.width - 1, Math.floor((event.clientX - rect.left) * canvas.width / rect.width)));
      var y = Math.max(0, Math.min(canvas.height - 1, Math.floor((event.clientY - rect.top) * canvas.height / rect.height)));
      var pixel = originalFrame.data.subarray((y * canvas.width + x) * 4, (y * canvas.width + x) * 4 + 4);
      sample = [pixel[0], pixel[1], pixel[2]];
      var color = 'rgb(' + pixel[0] + ', ' + pixel[1] + ', ' + pixel[2] + ')';
      $('bgSampleDot').style.background = color;
      $('bgSampleText').textContent = 'Sampled ' + color + '. Adjust tolerance if needed.';
    });
    var range = $('bgTolerance');
    if (range) range.addEventListener('input', function () { $('bgToleranceValue').textContent = range.value; });
    var button = $('bgRemoveBtn');
    if (!button) return;
    button.addEventListener('click', async function () {
      if (!imageInfo || !originalFrame) return;
      if (!sample) {
        status('bgRemoveStatus', 'Click the background in the preview first.', 'error');
        return;
      }
      try {
        busy('bgRemoveBtn', true, 'Removing background…');
        input.disabled = true;
        var ctx = canvas.getContext('2d', { willReadFrequently: true });
        var frame = new ImageData(new Uint8ClampedArray(originalFrame.data), originalFrame.width, originalFrame.height);
        var pixels = frame.data;
        var tolerance = Number(range ? range.value : 45) * 2.2;
        var feather = 24;
        for (var i = 0; i < pixels.length; i += 4) {
          var dr = pixels[i] - sample[0], dg = pixels[i + 1] - sample[1], db = pixels[i + 2] - sample[2];
          var distance = Math.sqrt(dr * dr + dg * dg + db * db);
          var alpha = Math.max(0, Math.min(255, ((distance - tolerance) / feather) * 255));
          pixels[i + 3] = Math.round(pixels[i + 3] * alpha / 255);
        }
        ctx.putImageData(frame, 0, 0);
        downloadBlob(await canvasBlob(canvas), safeName(imageInfo.name) + '-transparent.png');
        status('bgRemoveStatus', 'Transparent PNG downloaded. This tool works best on plain, single-colour backgrounds.', 'success');
      } catch (error) {
        status('bgRemoveStatus', error.message || 'Could not remove the background.', 'error');
      } finally {
        busy('bgRemoveBtn', false);
        input.disabled = false;
        $('bgRemoveBtn').disabled = !imageInfo;
      }
    });
  }

  function ocrDeadline(promise, ms, message, late) {
    return new Promise(function(resolve,reject) {
      var expired=false;
      var timer=setTimeout(function(){expired=true;reject(new Error(message));},ms);
      Promise.resolve(promise).then(function(value){clearTimeout(timer);if(expired){if(late)late(value);}else resolve(value);},function(error){clearTimeout(timer);if(!expired)reject(error);});
    });
  }
  async function stopOcrWorker(w) {
    if(w)try { await ocrDeadline(Promise.resolve().then(function(){return w.terminate();}), 3000, 'OCR cleanup timed out.'); } catch (_) {}
  }
  async function createOcrWorker(language, logger) {
    var lib=await ocrDeadline(loadLibrary('Tesseract'),60000,'OCR engine loading timed out. Check your connection and retry.');
    var active=true;
    try { return await ocrDeadline(lib.createWorker(language,1,{logger:function(m){if(active)logger(m);}}),90000,'OCR language loading timed out. Retry with a supported language.',stopOcrWorker); }
    catch(e){active=false;throw e;}
  }
  function recognizeOcr(w,image) { return ocrDeadline(w.recognize(image),120000,'OCR timed out. Try a smaller or clearer image.'); }
  function boundedOcrText(result) {
    var text=result?.data?.text;
    if(typeof text!=='string')throw new Error('Invalid OCR response. Please retry.');
    if(text.length>500000)throw new Error('OCR output exceeds the supported text limit. Use smaller images.');
    return text.trim();
  }
  function initBatchOcr() {
    addFileChange('batchOcrInput', 'batchOcrBtn', 'batchOcrStatus');
    var button = $('batchOcrBtn');
    if (!button) return;
    var input = $('batchOcrInput'), languageInput = $('batchOcrLanguage'), resultBox = $('batchOcrResult'), downloadButton = $('batchOcrDownload'), running = false;
    function clearBatch() { resultBox.value = ''; downloadButton.disabled = true; }
    input.addEventListener('change', clearBatch);
    languageInput.addEventListener('change', clearBatch);
    button.addEventListener('click', async function () {
      var files = Array.from(($('batchOcrInput').files || []));
      if (!files.length || running) return;
      running = true; clearBatch(); input.disabled = true; languageInput.disabled = true;
      busy('batchOcrBtn', true, 'Preparing OCR…');
      var worker = null;
      try {
        if (files.length > 20) throw new Error('Choose 20 images or fewer at a time.');
        validateBatchSize(files, MAX_BATCH_BYTES, 'Selected images');
        var totalPixels = 0;
        for (var checkIndex = 0; checkIndex < files.length; checkIndex++) {
          totalPixels += await validateImageFile(files[checkIndex], 20 * 1024 * 1024);
          if (totalPixels > MAX_BATCH_IMAGE_PIXELS) throw new Error('Selected images exceed the combined 100 megapixel limit.');
        }
        var language = languageInput.value;
        worker = await createOcrWorker(language, function(message) {
          if (running && message.status === 'recognizing text') status('batchOcrStatus', 'Reading image… ' + Math.round((message.progress || 0) * 100) + '%');
        });
        var output = [], anyText = false, totalChars = 0;
        for (var i = 0; i < files.length; i++) {
          status('batchOcrStatus', 'Scanning ' + (i + 1) + ' of ' + files.length + ': ' + files[i].name);
          var result = await recognizeOcr(worker,files[i]);
          var text = boundedOcrText(result);
          totalChars += text.length;
          if(totalChars>1000000)throw new Error('Combined OCR output exceeds one million characters. Scan fewer images.');
          if (text) anyText = true;
          output.push('===== ' + files[i].name + ' =====\n' + (text || '[No readable text found]'));
        }
        resultBox.value = anyText ? output.join('\n\n') : '';
        downloadButton.disabled = !anyText;
        status('batchOcrStatus', anyText ? 'Finished scanning ' + files.length + ' image(s). Proofread the results.' : 'No readable text found. Try clearer images or another language.', anyText ? 'success' : 'error');
      } catch (error) {
        clearBatch();
        status('batchOcrStatus', error.message || 'Batch OCR could not finish.', 'error');
      } finally {
        await stopOcrWorker(worker);
        running = false; input.disabled = false; languageInput.disabled = false;
        busy('batchOcrBtn', false); button.disabled = !input.files.length;
      }
    });
    var download = $('batchOcrDownload');
    if (download) download.addEventListener('click', function () {
      var text = $('batchOcrResult').value;
      if (text.trim()) downloadBlob(new Blob([text], { type: 'text/plain;charset=utf-8' }), 'wordtopdf-batch-ocr.txt');
    });
  }

  function initCropper() {
    var input = $('cropInput');
    if (!input) return;
    var cropper = null;
    var objectUrl = null;
    var image = $('cropPreview');
    input.addEventListener('change', async function () {
      var file = input.files && input.files[0];
      if (!file) return;
      try { await validateImageFile(file, 20 * 1024 * 1024); }
      catch (error) { status('cropStatus', error.message, 'error'); return; }
      if (cropper) { cropper.destroy(); cropper = null; }
      if (objectUrl) URL.revokeObjectURL(objectUrl);
      objectUrl = URL.createObjectURL(file);
      image.onload = async function () {
        $('cropPreviewWrap').classList.remove('hidden');
        try {
          loadCropperStyles();
          var Cropper = await loadLibrary('Cropper');
          cropper = new Cropper(image, {
            viewMode: 1, dragMode: 'crop', autoCropArea: 0.9,
            responsive: true, background: false, movable: true,
            zoomable: true, scalable: false, rotatable: true,
            guides: true, center: true
          });
          $('cropToOcrBtn').disabled = false;
          status('cropStatus', 'Adjust the crop frame, then send it to the OCR workspace.');
        } catch (error) {
          status('cropStatus', error.message || 'The crop tool could not load.', 'error');
        }
      };
      image.src = objectUrl;
    });
    var button = $('cropToOcrBtn');
    if (button) button.addEventListener('click', async function () {
      if (!cropper) return;
      try {
        busy('cropToOcrBtn', true, 'Preparing crop…');
        var canvas = cropper.getCroppedCanvas({ maxWidth: 3200, maxHeight: 3200, imageSmoothingQuality: 'high' });
        await transfer.save(await canvasBlob(canvas));
        if (config.ocrUrl) window.location.assign(config.ocrUrl);
        else status('cropStatus', 'Open the Image to Text page to continue.', 'success');
      } catch (error) {
        status('cropStatus', error.message || 'Could not crop this image.', 'error');
      } finally {
        busy('cropToOcrBtn', false);
      }
    });
    window.addEventListener('beforeunload', function () {
      if (cropper) cropper.destroy();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    });
  }

  function initQr() {
    var button = $('qrGenerateBtn');
    if (!button) return;
    var input=$('qrText'), sizeInput=$('qrSize'), target=$('qrCanvas'), output=$('qrOutput'), save=$('qrDownloadBtn'), generation=0;
    function clear(message) {
      generation++; target.replaceChildren(); output.classList.add('hidden'); save.disabled=true;
      if(message) status('qrStatus',message);
    }
    input.addEventListener('input',function(){clear('Generate a new QR code for the updated text.');});
    sizeInput.addEventListener('change',function(){clear('Generate a new QR code for the selected size.');});
    clear();
    button.addEventListener('click', function () {
      clear();
      var text=input.value, size=Number(sizeInput.value);
      if (!text.trim()) { status('qrStatus','Enter a URL or some text first.','error'); return; }
      try {
        if (![180,240,320].includes(size)) throw new Error('Choose a supported QR image size.');
        if (typeof window.WTDTextQR !== 'function') throw new Error('Local QR library unavailable. Reload the page.');
        var matrix=window.WTDTextQR(text), n=matrix.length, scale=Math.floor(size/(n+8));
        if(scale<2) throw new Error('Choose a larger image size for this text.');
        var canvas=document.createElement('canvas'); canvas.width=canvas.height=size;
        canvas.setAttribute('aria-label','Generated QR code'); canvas.setAttribute('role','img');
        var ctx=canvas.getContext('2d'), offset=Math.floor((size-n*scale)/2);
        ctx.fillStyle='#fff'; ctx.fillRect(0,0,size,size); ctx.fillStyle='#14233f';
        matrix.forEach(function(row,y){row.forEach(function(dark,x){if(dark)ctx.fillRect(offset+x*scale,offset+y*scale,scale,scale);});});
        target.append(canvas); output.classList.remove('hidden'); save.disabled=false;
        status('qrStatus','QR code generated locally. Scan it with a phone to test it.','success');
      } catch(error) { clear(); status('qrStatus',error.message||'Could not generate this QR code.','error'); }
    });
    save.addEventListener('click',function(){
      var canvas=target.querySelector('canvas'), stamp=generation;
      if(!canvas||save.disabled) return;
      canvas.toBlob(function(blob){if(blob && stamp===generation && !save.disabled)downloadBlob(blob,'wordtopdf-qr-code.png');},'image/png');
    });
  }

  function initImageToText() {
    var input = $('imageInput');
    if (!input) return;
    var els = {
      dropzone: $('dropzone'), browseBtn: $('browseBtn'), pasteBtn: $('pasteBtn'), captureBtn: $('captureBtn'),
      previewWrap: $('previewWrap'), imagePreview: $('imagePreview'), fileName: $('fileName'), fileMeta: $('fileMeta'),
      removeImageBtn: $('removeImageBtn'), languageSelect: $('languageSelect'), enhanceToggle: $('enhanceToggle'),
      ocrBtn: $('ocrBtn'), ocrBtnText: $('ocrBtnText'), progressWrap: $('progressWrap'),
      progressLabel: $('progressLabel'), progressPercent: $('progressPercent'), progressFill: $('progressFill'),
      textOutput: $('textOutput'), emptyHint: $('emptyHint'), editorStatus: $('editorStatus'),
      wordCount: $('wordCount'), charCount: $('charCount'), confidenceLabel: $('confidenceLabel'),
      cleanTextBtn: $('cleanTextBtn'), copyBtn: $('copyBtn'), downloadTxtBtn: $('downloadTxtBtn'),
      clearTextBtn: $('clearTextBtn'), pdfBtn: $('pdfBtn'), resetBtn: $('resetBtn'), toast: $('toast')
    };
    var currentFile = null, currentUrl = null, worker = null, workerLanguage = '', working = false, toastTimer = null, selection = 0, validating = false, scanId = 0;

    function toast(message) {
      if (!els.toast) return;
      els.toast.textContent = message;
      els.toast.classList.add('show');
      window.clearTimeout(toastTimer);
      toastTimer = window.setTimeout(function () { els.toast.classList.remove('show'); }, 2600);
    }
    function updateCounts() {
      var value = els.textOutput.value || '';
      var trimmed = value.trim();
      els.wordCount.textContent = trimmed ? trimmed.split(/\s+/u).length.toLocaleString() : '0';
      els.charCount.textContent = value.length.toLocaleString();
      var hasText = !!trimmed;
      els.emptyHint.classList.toggle('hidden', hasText);
      ['cleanTextBtn', 'copyBtn', 'downloadTxtBtn', 'clearTextBtn', 'pdfBtn'].forEach(function (id) {
        if ($(id)) $(id).disabled = working || !hasText;
      });
    }
    function editorStatus(message, success) {
      if (!els.editorStatus) return;
      els.editorStatus.textContent = message;
      els.editorStatus.classList.toggle('success', !!success);
    }
    function progress(percent, message) {
      var value = Math.max(0, Math.min(100, Math.round(percent || 0)));
      els.progressWrap.classList.remove('hidden');
      els.progressFill.style.width = value + '%';
      els.progressPercent.textContent = value + '%';
      if (message) els.progressLabel.textContent = message;
    }
    function setBusy(value) {
      working = value;
      els.ocrBtn.disabled = value || validating || !currentFile;
      input.disabled = value;
      els.textOutput.readOnly = value;
      [els.removeImageBtn,els.resetBtn,els.languageSelect,els.enhanceToggle].forEach(function(el){if(el)el.disabled=value;});
      updateCounts();
      els.ocrBtnText.textContent = value ? 'Extracting text…' : 'Extract text from image';
      [els.browseBtn, els.pasteBtn, els.captureBtn].forEach(function (button) { if (button) button.disabled = value; });
    }
    async function setImage(file) {
      if (!file || working) return;
      var stamp=++selection;
      validating=true; els.ocrBtn.disabled=true;
      try {
        await validateImageFile(file, 20 * 1024 * 1024);
      } catch (error) {
        if(stamp===selection){validating=false;els.ocrBtn.disabled=!currentFile;toast(error.message || 'Choose a valid image file.');}
        return;
      }
      if(stamp!==selection || working)return;
      validating=false;
      currentFile = file;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = URL.createObjectURL(file);
      els.imagePreview.src = currentUrl;
      els.fileName.textContent = file.name || 'Pasted screenshot';
      els.fileMeta.textContent = Math.max(1, Math.round(file.size / 1024)) + ' KB · ' + (file.type ? file.type.replace('image/', '').toUpperCase() : 'IMAGE');
      els.previewWrap.classList.remove('hidden');
      els.dropzone.classList.add('has-image');
      els.ocrBtn.disabled = working;
      editorStatus(els.textOutput.value.trim() ? 'New image ready. Editor contains previous text until a new scan succeeds.' : 'Image ready to scan');
      els.confidenceLabel.textContent = 'Not scanned yet';
    }
    function removeImage() {
      if(working)return;
      ++selection; validating=false;
      currentFile = null;
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      currentUrl = null;
      els.imagePreview.removeAttribute('src');
      els.previewWrap.classList.add('hidden');
      input.value = '';
      els.ocrBtn.disabled = true;
      editorStatus(els.textOutput.value.trim() ? 'Image removed. Previous text is still in the editor.' : 'Waiting for an image');
      els.confidenceLabel.textContent = 'Not scanned yet';
    }
    async function preprocess(file) {
      if (!els.enhanceToggle || !els.enhanceToggle.checked) return file;
      var bitmap = await createImageBitmap(file);
      var maxSide = 2400;
      var scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
      var canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(bitmap.width * scale));
      canvas.height = Math.max(1, Math.round(bitmap.height * scale));
      try {
      var ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      var frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
      var pixels = frame.data;
      for (var i = 0; i < pixels.length; i += 4) {
        var gray = 0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2];
        var adjusted = Math.max(0, Math.min(255, (gray - 128) * 1.1 + 128));
        pixels[i] = pixels[i + 1] = pixels[i + 2] = adjusted;
      }
      ctx.putImageData(frame, 0, 0);
      return await canvasBlob(canvas, 'image/png');
      } finally { if(bitmap.close)bitmap.close();canvas.width=canvas.height=1; }
    }
    async function getWorker(language) {
      var stamp=scanId;
      worker = await createOcrWorker(language,function (message) {
          if(!working||stamp!==scanId)return;
          if (message.status === 'loading tesseract core') progress(5, 'Loading OCR engine…');
          else if (message.status === 'loading language traineddata') progress(18, 'Loading language data…');
          else if (message.status === 'recognizing text') progress(35 + (message.progress || 0) * 62, 'Reading your image…');
      });
      workerLanguage = language;
      return worker;
    }
    async function extract() {
      if (!currentFile || working || validating) return;
      var stamp=++scanId;
      try {
        setBusy(true);
        els.confidenceLabel.textContent = 'Scanning…';
        editorStatus('Reading image…');
        var image = await preprocess(currentFile);
        var ocrWorker = await getWorker(els.languageSelect.value);
        var result = await recognizeOcr(ocrWorker,image);
        var text = boundedOcrText(result);
        els.textOutput.value = text;
        updateCounts();
        var confidence = Math.max(0,Math.min(100,Math.round(Number(result.data.confidence)||0)));
        els.confidenceLabel.textContent = 'OCR confidence: ' + confidence + '%';
        editorStatus(text ? 'Text extracted successfully' : 'No readable text found', !!text);
        progress(100, text ? 'Extraction complete' : 'Scan complete');
        toast(text ? 'Text extracted. Review the result.' : 'No readable text found. Try a clearer image or another language.');
      } catch (error) {
        editorStatus(els.textOutput.value.trim() ? 'Scan failed. Previous text retained.' : 'Could not complete the scan');
        els.confidenceLabel.textContent = 'Scan failed';
        toast(error.message || 'OCR could not complete.');
      } finally {
        await stopOcrWorker(worker);worker=null;workerLanguage='';
        setBusy(false);
        window.setTimeout(function () { if(!working&&stamp===scanId)els.progressWrap.classList.add('hidden'); }, 1500);
      }
    }
    function cleanText() {
      els.textOutput.value = els.textOutput.value.replace(/\r\n?/g, '\n').replace(/[\t ]+/g, ' ').split('\n').map(function (line) { return line.trim(); }).join('\n').replace(/\n{3,}/g, '\n\n').trim();
      updateCounts();
      toast('Text spacing cleaned up.');
    }
    async function copyText() {
      var value = els.textOutput.value;
      if (!value.trim()) return;
      try {
        await navigator.clipboard.writeText(value);
        toast('Text copied.');
      } catch (error) {
        els.textOutput.focus();
        els.textOutput.select();
        toast(document.execCommand('copy') ? 'Text copied.' : 'Select and copy the text manually.');
      }
    }
    function downloadText() {
      if (!els.textOutput.value.trim()) return;
      downloadBlob(new Blob([els.textOutput.value], { type: 'text/plain;charset=utf-8' }), 'wordtopdf-extracted-text.txt');
    }
    function exportPdf() {
      var text = els.textOutput.value;
      if (!text.trim()) return;
      var win = window.open('', '_blank');
      if (!win) { toast('Allow pop-ups to export the PDF.'); return; }
      var hasArabicScript = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/u.test(text);
      var dir = hasArabicScript ? 'rtl' : 'ltr';
      var selectedLanguage = (els.languageSelect.value || 'eng').toLowerCase();
      var documentLanguage = hasArabicScript
        ? (selectedLanguage.indexOf('urd') !== -1 ? 'ur' : 'ar')
        : (selectedLanguage.indexOf('hin') !== -1 ? 'hi' : selectedLanguage.indexOf('spa') !== -1 ? 'es' : selectedLanguage.indexOf('fra') !== -1 ? 'fr' : selectedLanguage.indexOf('deu') !== -1 ? 'de' : 'en');
      win.document.open();
      win.document.write('<!doctype html><html lang="' + documentLanguage + '" dir="' + dir + '"><head><meta charset="utf-8"><title>WordToPDF OCR Document</title><style>body{font:12pt/1.7 Arial,sans-serif;padding:20mm;color:#202a3b}main{max-width:760px;margin:auto;white-space:pre-wrap;overflow-wrap:anywhere;unicode-bidi:plaintext}@page{margin:18mm}@media print{body{padding:0}}</style></head><body><main>' + escapeHtml(text) + '</main><script>window.addEventListener("load",function(){setTimeout(function(){window.print();},300);});</script></body></html>');
      win.document.close();
    }
    function chooseFile(file) {
      if (!file) return;
      if (file.type && file.type.indexOf('image/') === 0) setImage(file);
      else toast('Choose an image file.');
    }
    async function pasteImage() {
      try {
        var items = await navigator.clipboard.read();
        for (var i = 0; i < items.length; i++) {
          var type = items[i].types.find(function (t) { return t.indexOf('image/') === 0; });
          if (type) {
            var blob = await items[i].getType(type);
            var pastedExtension = type === 'image/jpeg' ? 'jpg' : (type.split('/')[1] || 'png').replace('jpeg', 'jpg');
            await setImage(new File([blob], 'pasted-image.' + pastedExtension, { type: type }));
            return;
          }
        }
        toast('No image found in clipboard. Copy a screenshot first.');
      } catch (error) {
        toast('Use Ctrl + V to paste a copied screenshot.');
      }
    }
    async function captureScreen() {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
        toast('Screen capture is not available in this browser.');
        return;
      }
      var stream;
      try {
        stream = await navigator.mediaDevices.getDisplayMedia({ video: { cursor: 'always' }, audio: false });
        var video = document.createElement('video');
        video.srcObject = stream;
        video.muted = true;
        await video.play();
        await new Promise(function (resolve) { requestAnimationFrame(resolve); });
        var canvas = document.createElement('canvas');
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        canvas.getContext('2d').drawImage(video, 0, 0);
        var blob = await canvasBlob(canvas, 'image/png');
        stream.getTracks().forEach(function (track) { track.stop(); });
        if (blob) await setImage(new File([blob], 'screen-capture.png', { type: 'image/png' }));
      } catch (error) {
        if (stream) stream.getTracks().forEach(function (track) { track.stop(); });
        if (error.name !== 'NotAllowedError') toast('Could not capture the screen.');
      }
    }

    els.browseBtn.addEventListener('click', function (event) { event.stopPropagation(); input.click(); });
    els.dropzone.addEventListener('click', function (event) {
      if (!working && !event.target.closest('#browseBtn')) input.click();
    });
    input.addEventListener('change', function () { chooseFile(input.files && input.files[0]); });
    els.dropzone.addEventListener('dragover', function (event) { event.preventDefault(); els.dropzone.classList.add('dragover'); });
    els.dropzone.addEventListener('dragleave', function () { els.dropzone.classList.remove('dragover'); });
    els.dropzone.addEventListener('drop', function (event) { event.preventDefault(); els.dropzone.classList.remove('dragover'); chooseFile(event.dataTransfer.files && event.dataTransfer.files[0]); });
    document.addEventListener('paste', function (event) {
      var items = Array.from((event.clipboardData && event.clipboardData.items) || []);
      var imageItem = items.find(function (item) { return item.type.indexOf('image/') === 0; });
      if (imageItem) {
        var file = imageItem.getAsFile();
        if (file) { setImage(file); event.preventDefault(); }
      }
    });
    els.pasteBtn.addEventListener('click', pasteImage);
    els.captureBtn.addEventListener('click', captureScreen);
    els.removeImageBtn.addEventListener('click', removeImage);
    els.ocrBtn.addEventListener('click', extract);
    els.textOutput.addEventListener('input', updateCounts);
    els.cleanTextBtn.addEventListener('click', cleanText);
    els.copyBtn.addEventListener('click', copyText);
    els.downloadTxtBtn.addEventListener('click', downloadText);
    els.clearTextBtn.addEventListener('click', function () { els.textOutput.value = ''; updateCounts(); els.confidenceLabel.textContent = 'Text cleared'; editorStatus('Text cleared'); });
    els.pdfBtn.addEventListener('click', exportPdf);
    els.resetBtn.addEventListener('click', function () {
      if (working) return;
      removeImage();
      els.textOutput.value = '';
      updateCounts();
      els.confidenceLabel.textContent = 'No scan yet';
      editorStatus('Waiting for an image');
      els.progressWrap.classList.add('hidden');
      toast('Workspace cleared.');
    });
    transfer.take().then(function (blob) {
      if (blob) setImage(new File([blob], 'cropped-document.png', { type: 'image/png' }));
    }).catch(function () {});
    updateCounts();
    window.addEventListener('beforeunload', function () {
      if (currentUrl) URL.revokeObjectURL(currentUrl);
      if (worker) stopOcrWorker(worker);
    });
  }

  function initDropAndFilter() {
    document.querySelectorAll('.filter-bar button').forEach(function (button) {
      button.addEventListener('click', function () {
        document.querySelectorAll('.filter-bar button').forEach(function (item) {
          item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
        });
        document.querySelectorAll('.tool-tile').forEach(function (card) {
          card.classList.toggle('u-hide', button.dataset.filter !== 'All' && card.dataset.group !== button.dataset.filter);
        });
      });
    });
  }

  function init() {
    transfer.cleanup().catch(function () {});
    initWordToPdf();
    initPdfToWord();
    initPdfToImages();
    initImagesToPdf();
    initMergePdf();
    initSplitPdf();
    initCompressPdf();
    initImageConvert();
    initBackgroundRemover();
    initBatchOcr();
    initCropper();
    initQr();
    initImageToText();
    initDropAndFilter();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
