/* Small main-thread bridge for the qpdf WebAssembly worker. */
(function (root) {
  'use strict';
  if (!root || !root.document) return;
  let nextId = 1;
  function run(action, file, options) {
    if (!root.Worker) return Promise.reject(new Error('This browser does not support module workers.'));
    if (!root.crypto || !root.crypto.getRandomValues || !root.isSecureContext) {
      return Promise.reject(new Error('PDF encryption requires a secure HTTPS page and Web Crypto support.'));
    }
    if (!file || !file.size) return Promise.reject(new Error('Choose a non-empty PDF file first.'));
    if (file.size > 50 * 1024 * 1024) return Promise.reject(new Error('Choose a PDF smaller than 50 MB.'));
    const requestId = nextId++;
    const worker = new Worker('/assets/js/pdf-security-worker.js?v=20261205-v1012', { type: 'module', name: 'wordtopdf-pdf-security' });
    return file.arrayBuffer().then(buffer => new Promise((resolve, reject) => {
      let settled = false;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        worker.terminate();
        fn(value);
      };
      worker.onmessage = event => {
        const message = event.data || {};
        if (message.requestId !== requestId) return;
        if (!message.ok) return finish(reject, new Error(message.error || 'PDF processing failed.'));
        const blob = new Blob([message.buffer], { type: 'application/pdf' });
        finish(resolve, {
          blob,
          pageCount: message.pageCount,
          encrypted: message.encrypted,
          warnings: message.warnings || []
        });
      };
      worker.onerror = event => finish(reject, new Error(event.message || 'The PDF security worker failed to load. Check your connection and try again.'));
      worker.onmessageerror = () => finish(reject, new Error('The browser could not read the PDF worker response.'));
      worker.postMessage(Object.assign({ requestId, action, buffer }, options || {}), [buffer]);
    }));
  }
  root.WordToPDFPdfSecurity = Object.freeze({ run });
})(typeof window !== 'undefined' ? window : null);
