(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const fileInput = $('pdfaFile');
  const run = $('pdfaRun');
  const status = $('pdfaStatus');
  if (!fileInput || !run || !status) return;

  const PDFJS_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
  const PDFJS_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  const PDF_LIB_URL = 'https://esm.sh/@cantoo/pdf-lib@2.11.1?bundle&target=es2022';
  let pdfJsPromise;
  let pdfLibPromise;
  let busy = false;

  function say(message, kind) {
    status.textContent = message;
    status.className = 'tool-status' + (kind ? ' ' + kind : '');
  }
  function loadPdfJs() {
    if (window.WordToPDFLibraries) return window.WordToPDFLibraries.load('pdfjsLib', PDFJS_URL).then(lib => { lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL; return lib; });
    if (window.pdfjsLib) {
      window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
      return Promise.resolve(window.pdfjsLib);
    }
    if (!pdfJsPromise) {
      pdfJsPromise = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = PDFJS_URL;
        script.async = true;
        script.crossOrigin = 'anonymous';
        script.referrerPolicy = 'no-referrer';
        script.onload = () => {
          if (!window.pdfjsLib) return reject(new Error('The PDF reader library did not initialize.'));
          window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER_URL;
          resolve(window.pdfjsLib);
        };
        script.onerror = () => reject(new Error('Could not load the PDF reader library. Check your connection and try again.'));
        document.head.append(script);
      });
    }
    return pdfJsPromise;
  }
  function loadPdfLib() {
    if (window.WordToPDFPdfLib) return Promise.resolve(window.WordToPDFPdfLib);
    if (!pdfLibPromise) {
      pdfLibPromise = import(PDF_LIB_URL).then(module => {
        if (!module.PDFDocument) throw new Error('The PDF/A library did not initialize.');
        return module;
      }).catch(error => { pdfLibPromise = undefined; throw error; });
    }
    return pdfLibPromise;
  }
  function download(blob, name) {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }
  function safeStem(name) {
    return String(name || 'document').replace(/\.pdf$/i, '').replace(/[^\p{L}\p{N}._-]+/gu, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'document';
  }
  function hasPdfaMarkers(bytes) {
    const raw = new TextDecoder('latin1').decode(bytes);
    const xmp = /pdfaid:part\s*>\s*1\s*</i.test(raw) && /pdfaid:conformance\s*>\s*B\s*</i.test(raw);
    const outputIntent = /\/OutputIntents\b/.test(raw) && /\/GTS_PDFA1\b/.test(raw);
    const unencrypted = !/\/Encrypt\b/.test(raw);
    const pdf14 = /^%PDF-1\.4/m.test(raw.slice(0, 32));
    return { xmp, outputIntent, unencrypted, pdf14 };
  }
  async function convert(file) {
    if (!file || !file.size) throw new Error('Choose a PDF file first.');
    if (file.size > 30 * 1024 * 1024) throw new Error('This tool supports PDFs up to 30 MB.');
    if (!/\.pdf$/i.test(file.name) && file.type !== 'application/pdf') throw new Error('Choose a PDF file.');
    const dpi = Number($('pdfaDpi').value || 150);
    if (![100, 150, 200].includes(dpi)) throw new Error('Choose a supported output resolution.');
    const password = $('pdfaPassword').value || undefined;
    say('Loading the PDF reader and PDF/A library…');
    const [pdfjs, pdfLib] = await Promise.all([loadPdfJs(), loadPdfLib()]);
    const input = new Uint8Array(await file.arrayBuffer());
    const task = pdfjs.getDocument({ data: input, password, stopAtErrors: true, isEvalSupported: false });
    let source;
    try {
      source = await task.promise;
    } catch (error) {
      if (error && (error.name === 'PasswordException' || error.code === 1 || error.code === 2)) {
        throw new Error('This PDF needs a valid opening password. Enter it above and try again.');
      }
      throw error;
    }
    const pageCount = source.numPages;
    if (!pageCount || pageCount > 50) {
      await source.destroy();
      throw new Error('This preview supports 1 to 50 pages per PDF.');
    }

    const output = await pdfLib.PDFDocument.create();
    const sourceMeta = await source.getMetadata().catch(() => ({ info: {} }));
    const info = sourceMeta.info || {};
    const title = $('pdfaTitle').value.trim() || info.Title || safeStem(file.name);
    const author = $('pdfaAuthor').value.trim() || info.Author || '';
    output.setTitle(title);
    if (author) output.setAuthor(author);
    output.setSubject(info.Subject || 'Rasterized PDF/A-1b preparation');
    output.setCreator('WordToPDF PDF/A preparation tool');
    output.setProducer('WordToPDF with @cantoo/pdf-lib');
    output.setCreationDate(new Date());
    output.setModificationDate(new Date());

    const scale = dpi / 72;
    let totalPixels = 0;
    try {
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
        say('Rendering page ' + pageNumber + ' of ' + pageCount + ' at ' + dpi + ' DPI…');
        const page = await source.getPage(pageNumber);
        const base = page.getViewport({ scale: 1 });
        const viewport = page.getViewport({ scale });
        const width = Math.max(1, Math.ceil(viewport.width));
        const height = Math.max(1, Math.ceil(viewport.height));
        const pixels = width * height;
        totalPixels += pixels;
        if (pixels > 18_000_000 || totalPixels > 60_000_000) {
          throw new Error('The selected resolution would use too much memory. Choose a lower DPI or a shorter PDF (60 million total pixels maximum).');
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const context = canvas.getContext('2d', { alpha: false });
        if (!context) throw new Error('Canvas rendering is not available in this browser.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, width, height);
        await page.render({
          canvasContext: context,
          viewport,
          background: 'rgb(255,255,255)',
          annotationMode: pdfjs.AnnotationMode ? pdfjs.AnnotationMode.ENABLE : undefined
        }).promise;
        const imageBlob = await new Promise((resolve, reject) => {
          canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Could not encode page ' + pageNumber + '.')), 'image/jpeg', 0.94);
        });
        const imageBytes = new Uint8Array(await imageBlob.arrayBuffer());
        const image = await output.embedJpg(imageBytes);
        const outPage = output.addPage([base.width, base.height]);
        outPage.drawImage(image, { x: 0, y: 0, width: base.width, height: base.height });
        canvas.width = 1;
        canvas.height = 1;
        page.cleanup();
        await new Promise(resolve => setTimeout(resolve, 0));
      }
    } finally {
      await source.destroy();
    }

    say('Adding PDF/A-1b identification metadata and an embedded sRGB output intent…');
    if (typeof output.convertToPDFA !== 'function') {
      throw new Error('The loaded PDF library does not support PDF/A output. No file was downloaded.');
    }
    output.convertToPDFA({ conformance: '1B' });
    const bytes = await output.save({ useObjectStreams: false });
    const checks = hasPdfaMarkers(bytes);
    if (!checks.xmp || !checks.outputIntent || !checks.unencrypted || !checks.pdf14) {
      throw new Error('The generated file did not pass the PDF/A structural preflight. No file was downloaded.');
    }

    say('Checking the generated PDF can be opened and has the expected page count…');
    const verification = await pdfjs.getDocument({ data: bytes.slice(), stopAtErrors: true, isEvalSupported: false }).promise;
    const verifiedPages = verification.numPages;
    await verification.destroy();
    if (verifiedPages !== pageCount) throw new Error('The generated file page count did not match the source. No file was downloaded.');

    const blob = new Blob([bytes], { type: 'application/pdf' });
    download(blob, safeStem(file.name) + '-PDF-A-1b-candidate.pdf');
    return { pageCount, dpi, size: blob.size };
  }

  function update() {
    const file = fileInput.files && fileInput.files[0];
    run.disabled = busy || !file || !file.size;
  }
  fileInput.addEventListener('change', () => {
    const file = fileInput.files && fileInput.files[0];
    say(file ? file.name + ' selected. Choose an output resolution and start the preflight.' : 'Choose a PDF to begin.');
    update();
  });
  run.addEventListener('click', async () => {
    if (busy) return;
    busy = true;
    update();
    try {
      const result = await convert(fileInput.files[0]);
      say('Created a PDF/A-1b candidate and passed local structural checks (' + result.pageCount + ' pages, ' + result.dpi + ' DPI). This browser preflight is not an independent ISO conformance validation. The output is rasterized, so selectable text, links, forms, bookmarks and digital signatures are not preserved. Validate with veraPDF before formal archival use.', 'success');
    } catch (error) {
      say(error && error.message ? error.message : 'PDF/A preparation failed. Try a smaller supported PDF.', 'error');
    } finally {
      busy = false;
      update();
    }
  });
  update();
})();
