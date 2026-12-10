/* WordToPDF PDF security worker
 * Uses qpdf compiled to WebAssembly. PDF bytes and passwords remain in this browser worker.
 * qpdf is Apache-2.0; wrapper is MIT. See assets/vendor/THIRD-PARTY-NOTICES-pdf-security.txt.
 */
const QPDF_MODULE_URL = 'https://esm.sh/@arshad-shah/qpdf-wasm@0.1.0?bundle&target=es2022';
const QPDF_WASM_URL = 'https://cdn.jsdelivr.net/npm/@arshad-shah/qpdf-wasm@0.1.0/dist/qpdf.wasm';
let qpdfApiPromise;

function getQpdfApi() {
  if (!qpdfApiPromise) {
    qpdfApiPromise = import(QPDF_MODULE_URL).then(api => {
      if (typeof api.configure !== 'function' || typeof api.encrypt !== 'function' ||
          typeof api.decrypt !== 'function' || typeof api.optimize !== 'function' || typeof api.inspect !== 'function' ||
          typeof api.check !== 'function') {
        throw new Error('The PDF security engine did not expose the required functions.');
      }
      api.configure({ wasmUrl: QPDF_WASM_URL });
      return api;
    }).catch(error => { qpdfApiPromise = undefined; throw error; });
  }
  return qpdfApiPromise;
}

  function validatePasswords(user, owner) {
    const valid = value => typeof value === 'string' && Array.from(value).length >= 8 &&
      new TextEncoder().encode(value).length <= 120 && !/[\u0000-\u001f\u007f]/.test(value) && value.trim().length > 0;
    if (!valid(user) || !valid(owner)) throw new Error('Use two passwords of at least 8 characters, at most 120 UTF-8 bytes, without control characters.');
    if (user.normalize('NFKC') === owner.normalize('NFKC')) throw new Error('Opening and owner passwords must be different.');
  }

self.addEventListener('message', async event => {
  const data = event.data || {};
  const { requestId, action, buffer } = data;
  try {
    if (!(buffer instanceof ArrayBuffer) || !buffer.byteLength) {
      throw new Error('The selected PDF is empty or could not be read.');
    }
    if (buffer.byteLength > 50 * 1024 * 1024) {
      throw new Error('Choose a PDF smaller than 50 MB.');
    }
    if (!['encrypt','decrypt','repair'].includes(action)) throw new Error('Unknown PDF security operation.');
    if (action === 'encrypt') validatePasswords(data.userPassword, data.ownerPassword);
    if (action === 'decrypt' && (typeof data.password !== 'string' || !data.password || data.password.includes('\0'))) throw new Error('Enter a valid existing PDF password.');
    if (action !== 'repair' && !new TextDecoder('latin1').decode(new Uint8Array(buffer, 0, Math.min(1024, buffer.byteLength))).includes('%PDF-')) throw new Error('Invalid PDF header.');
    const api = await getQpdfApi();
    const input = new Uint8Array(buffer);
    let result;
    let verification;
    let checkResult;

    if (action === 'encrypt') {
      const { userPassword, ownerPassword, permissions } = data;
      if (!userPassword || !ownerPassword) throw new Error('Both PDF passwords are required.');
      result = await api.encrypt(input, {
        userPassword,
        ownerPassword,
        permissions: permissions || {
          print: 'none', modify: 'none', extract: false,
          annotate: false, form: false, assemble: false, modifyOther: false
        }
      });
      verification = await api.inspect(result.bytes, userPassword);
      if (!verification.encrypted || verification.needsPassword || !verification.pageCount) {
        throw new Error('The encrypted PDF did not pass the password verification check.');
      }
      checkResult = await api.check(result.bytes, userPassword);
    } else if (action === 'decrypt') {
      const password = String(data.password || '');
      if (!password) throw new Error('Enter the existing PDF password.');
      result = await api.decrypt(input, password);
      verification = await api.inspect(result.bytes);
      if (verification.encrypted || verification.needsPassword || !verification.pageCount) throw new Error('The decrypted PDF did not pass the readability check.');
      checkResult = await api.check(result.bytes);
    } else if (action === 'repair') {
      result = await api.optimize(input, {
        objectStreams: 'preserve',
        compressStreams: false,
        recompressFlate: false,
        removeUnreferenced: false,
        linearize: false
      });
      verification = await api.inspect(result.bytes);
      if (verification.encrypted || verification.needsPassword) {
        throw new Error('This repair preview does not process encrypted PDFs. Use Unlock PDF with the existing password first.');
      }
      if (!verification.pageCount) throw new Error('No readable PDF pages were recovered.');
      checkResult = await api.check(result.bytes);
    } else {
      throw new Error('Unknown PDF security operation.');
    }

    const output = new Uint8Array(result.bytes);
    if (output.length < 5 || output.length > 100 * 1024 * 1024 || String.fromCharCode(...output.subarray(0,5)) !== '%PDF-') throw new Error('Invalid PDF output or output exceeds 100 MB.');
    const transferable = output.slice().buffer;
    self.postMessage({
      requestId,
      ok: true,
      action,
      buffer: transferable,
      pageCount: verification && verification.pageCount || null,
      encrypted: !!(verification && verification.encrypted),
      warnings: [...new Set([...(result.warnings || []), ...(verification && verification.warnings || []), ...(checkResult && checkResult.warnings || [])])].slice(0, 12)
    }, [transferable]);
  } catch (error) {
    const message = error && error.code === 'WRONG_PASSWORD'
      ? 'The password is incorrect. Check it and try again.'
      : (error && error.message ? error.message : 'PDF processing failed.');
    self.postMessage({ requestId, ok: false, error: message });
  }
});
