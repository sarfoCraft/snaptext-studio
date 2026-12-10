/* Generated from runtime.js by the private release build. Do not edit independently. */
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

  function init() { transfer.cleanup().catch(function () {}); initWordToPdf(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
