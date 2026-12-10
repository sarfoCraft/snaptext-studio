/* Small main-thread bridge for the qpdf WebAssembly worker. */
(function (root) {
  'use strict';
  if (!root || !root.document) return;
  let nextId = 1;
  const maxBytes = 50 * 1024 * 1024;
  const timeoutMs = 120000;
  function validatePasswords(user, owner) {
    const valid = value => typeof value === 'string' && Array.from(value).length >= 8 &&
      new TextEncoder().encode(value).length <= 120 && !/[\u0000-\u001f\u007f]/.test(value) && value.trim().length > 0;
    if (!valid(user) || !valid(owner)) throw new Error('Use two passwords of at least 8 characters, at most 120 UTF-8 bytes, without control characters.');
    if (user.normalize('NFKC') === owner.normalize('NFKC')) throw new Error('Opening and owner passwords must be different.');
  }
  async function run(action, file, options) {
    if (!['encrypt','decrypt','repair'].includes(action)) throw new Error('Unknown PDF security operation.');
    if (action === 'encrypt') validatePasswords(options?.userPassword, options?.ownerPassword);
    if (action === 'decrypt' && (typeof options?.password !== 'string' || !options.password || options.password.includes('\0'))) throw new Error('Enter a valid existing PDF password.');
    if (!root.Worker) throw new Error('This browser does not support module workers.');
    if (!root.crypto || !root.crypto.getRandomValues || !root.isSecureContext) throw new Error('PDF security tools require a secure HTTPS page and Web Crypto support.');
    if (!file || !file.size || typeof file.arrayBuffer !== 'function') throw new Error('Choose a non-empty PDF file first.');
    if (file.size > maxBytes) throw new Error('Choose a PDF no larger than 50 MB.');
    // Read before allocating a worker so a failed read cannot leak a worker.
    const buffer = await file.arrayBuffer();
    if (!(buffer instanceof ArrayBuffer) || !buffer.byteLength || buffer.byteLength > maxBytes) throw new Error('The selected PDF could not be read within the 50 MB limit.');
    if (action !== 'repair' && !new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength))).includes('%PDF-')) throw new Error('Invalid PDF header.');
    const requestId = nextId++;
    const worker = new root.Worker('/assets/js/pdf-security-worker.js?v=7ac88e361beac58f', { type: 'module', name: 'wordtopdf-pdf-security' });
    return new Promise((resolve, reject) => {
      let settled = false;
      let timer;
      const finish = (fn, value) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        worker.onmessage = worker.onerror = worker.onmessageerror = null;
        worker.terminate();
        fn(value);
      };
      worker.onmessage = event => {
        const message = event.data || {};
        if (message.requestId !== requestId) return;
        if (!message.ok) return finish(reject, new Error(message.error || 'PDF processing failed.'));
        const bytes = message.buffer instanceof ArrayBuffer ? new Uint8Array(message.buffer) : null;
        if (message.action !== action || !bytes || bytes.length < 5 || bytes.length > 100 * 1024 * 1024 ||
            String.fromCharCode(...bytes.subarray(0,5)) !== '%PDF-' ||
            !Number.isSafeInteger(message.pageCount) || message.pageCount < 1 ||
            message.encrypted !== (action === 'encrypt')) {
          return finish(reject, new Error('The PDF security engine returned an invalid or unexpected result. No file was downloaded.'));
        }
        const blob = new Blob([message.buffer], { type: 'application/pdf' });
        finish(resolve, { blob, pageCount: message.pageCount, encrypted: message.encrypted,
          warnings: Array.isArray(message.warnings) ? message.warnings.filter(x => typeof x === 'string').slice(0,12) : [] });
      };
      worker.onerror = () => finish(reject, new Error('The PDF security worker failed to load or run. Check your connection and try again.'));
      worker.onmessageerror = () => finish(reject, new Error('The browser could not read the PDF worker response.'));
      timer = setTimeout(() => finish(reject, new Error('PDF processing timed out. Try a smaller file or check your connection.')), timeoutMs);
      try {
        const payload = { requestId, action, buffer };
        // Only forward parameters relevant to this operation.
        if (action === 'encrypt') Object.assign(payload, { userPassword: options?.userPassword, ownerPassword: options?.ownerPassword, permissions: options?.permissions });
        if (action === 'decrypt') payload.password = options?.password;
        worker.postMessage(payload, [buffer]);
      } catch (_) { finish(reject, new Error('The browser could not start PDF processing.')); }
    });
  }
  root.WordToPDFPdfSecurity = Object.freeze({ run, validatePasswords });
})(typeof window !== 'undefined' ? window : null);
