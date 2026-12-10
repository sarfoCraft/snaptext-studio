/* WordToPDF advanced local workflows. All selected files stay in the browser.
 * Some outputs are deliberately labelled limited previews because they flatten
 * pages or support only a documented subset of the source format.
 */
(function (root) {
  'use strict';
  const doc = root.document;
  if (!doc) return;
  const $ = id => doc.getElementById(id);
  const mode = doc.body && doc.body.dataset.advancedTool;
  if (!mode) return;
  const MB = 1024 * 1024;
  const PDFJS_URL = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs';
  const PDFJS_WORKER = 'https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs';
  let busy = false;
  const say = (message, error) => {
    const node = $('advancedStatus');
    if (!node) return;
    node.textContent = message;
    node.classList.toggle('error', !!error);
    node.classList.toggle('success', !error && /complete|ready|created|unlocked|protected|recovered/i.test(message));
  };
  const fileStem = f => (f.name.replace(/\.[^.]+$/, '').replace(/[^\p{L}\p{N}._-]/gu, '_').slice(0, 80) || 'document');
  const download = (blob, name) => {
    const url = URL.createObjectURL(blob), a = doc.createElement('a');
    a.href = url; a.download = name; doc.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  function checkFile(f, extensions, maxBytes) {
    if (!f || !f.size) throw new Error('Choose a non-empty file first.');
    if (f.size > (maxBytes || 30 * MB)) throw new Error('This file is larger than the current browser limit.');
    const ext = f.name.split('.').pop().toLowerCase();
    if (!extensions.includes(ext)) throw new Error('Supported formats: ' + extensions.join(', ') + '.');
    return f;
  }
  const scripts = {};
  function loadScript(key, src, globalName) {
    if (root.WordToPDFLibraries) return root.WordToPDFLibraries.load(globalName, src);
    if (root[globalName]) return Promise.resolve(root[globalName]);
    if (globalName === 'pdfjsLib') {
      scripts[key] = import(src).then(lib => { if (!lib || typeof lib.getDocument !== 'function') throw new Error('PDF.js did not initialize.'); lib.GlobalWorkerOptions.workerSrc = src.replace(/pdf\.mjs(?:\?.*)?$/, 'pdf.worker.mjs'); root.pdfjsLib = lib; return lib; }).catch(error => { delete scripts[key]; throw error; });
      return scripts[key];
    }
    if (scripts[key]) return scripts[key];
    scripts[key] = new Promise((resolve, reject) => {
      const s = doc.createElement('script'); s.src = src; s.async = true; s.crossOrigin = 'anonymous'; s.referrerPolicy = 'no-referrer';
      s.onload = () => root[globalName] ? resolve(root[globalName]) : (delete scripts[key], reject(new Error('Required browser library did not initialize.')));
      s.onerror = () => { delete scripts[key]; reject(new Error('Could not load the required library. Check your connection and try again.')); };
      doc.head.append(s);
    });
    return scripts[key];
  }
  async function getZip() { return loadScript('jszip', '/assets/vendor/jszip.min.js?v=20261130-v024', 'JSZip'); }
  async function getPdfJs() {
    const lib = await loadScript('pdfjs', PDFJS_URL, 'pdfjsLib');
    lib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
    return lib;
  }
  function xmlDoc(raw) {
    const x = new DOMParser().parseFromString(raw, 'application/xml');
    if (x.querySelector('parsererror')) throw new Error('The Office file contains invalid XML.');
    return x;
  }
  const W_NS = 'http://schemas.openxmlformats.org/wordprocessingml/2006/main';
  const P_NS = 'http://schemas.openxmlformats.org/presentationml/2006/main';
  const A_NS = 'http://schemas.openxmlformats.org/drawingml/2006/main';
  const R_NS = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const nodes = (el, ns, name) => Array.from(el.getElementsByTagNameNS(ns, name));
  function attr(el, name) { return el ? el.getAttribute(name) : ''; }

  function jpegPdf(images) {
    if (!images.length) throw new Error('No pages were created.');
    const enc = new TextEncoder(), parts = [enc.encode('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')], offsets = [0];
    let length = parts[0].length;
    const add = b => { if (typeof b === 'string') b = enc.encode(b); parts.push(b); length += b.length; };
    function obj(n, body, stream) {
      offsets[n] = length; add(n + ' 0 obj\n' + body);
      if (stream) { add('\nstream\n'); add(stream); add('\nendstream'); }
      add('\nendobj\n');
    }
    obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
    obj(2, '<< /Type /Pages /Count ' + images.length + ' /Kids [' + images.map((_, i) => (3 + 3 * i) + ' 0 R').join(' ') + '] >>');
    images.forEach((im, i) => {
      const n = 3 + 3 * i, landscape = im.w > im.h, W = landscape ? 842 : 595, H = landscape ? 595 : 842;
      const k = Math.min((W - 36) / im.w, (H - 36) / im.h), w = (im.w * k).toFixed(2), h = (im.h * k).toFixed(2), x = ((W - w) / 2).toFixed(2), y = ((H - h) / 2).toFixed(2);
      obj(n, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im ${n + 1} 0 R >> >> /Contents ${n + 2} 0 R >>`);
      obj(n + 1, `<< /Type /XObject /Subtype /Image /Width ${im.w} /Height ${im.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${im.data.length} >>`, im.data);
      const content = enc.encode(`q ${w} 0 0 ${h} ${x} ${y} cm /Im Do Q\n`);
      obj(n + 2, `<< /Length ${content.length} >>`, content);
    });
    const xref = length; add('xref\n0 ' + offsets.length + '\n0000000000 65535 f \n');
    for (let n = 1; n < offsets.length; n++) add(String(offsets[n]).padStart(10, '0') + ' 00000 n \n');
    add('trailer\n<< /Size ' + offsets.length + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n');
    return new Blob(parts, { type: 'application/pdf' });
  }
  async function renderPdf(file, password, maxPages) {
    checkFile(file, ['pdf'], 30 * MB);
    const pdfjs = await getPdfJs();
    const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()), password: password || undefined, stopAtErrors: false, isEvalSupported: false });
    const pdf = await task.promise;
    try {
      if (!pdf.numPages || pdf.numPages > (maxPages || 40)) throw new Error('This workflow supports up to ' + (maxPages || 40) + ' pages.');
      const images = [];
      for (let i = 1; i <= pdf.numPages; i++) {
        say('Rendering page ' + i + ' of ' + pdf.numPages + '…');
        const page = await pdf.getPage(i), base = page.getViewport({ scale: 1 });
        const scale = Math.min(1.55, 1800 / Math.max(base.width, base.height));
        const vp = page.getViewport({ scale });
        if (vp.width * vp.height > 12000000) throw new Error('A page is too large to process safely.');
        const canvas = doc.createElement('canvas'); canvas.width = Math.ceil(vp.width); canvas.height = Math.ceil(vp.height);
        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) throw new Error('Canvas is unavailable in this browser.');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport: vp, background: 'rgb(255,255,255)' }).promise;
        const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Could not encode a PDF page.')), 'image/jpeg', .88));
        images.push({ w: canvas.width, h: canvas.height, data: new Uint8Array(await blob.arrayBuffer()) });
        canvas.width = canvas.height = 1; page.cleanup();
      }
      return { images, pages: pdf.numPages };
    } finally { await pdf.destroy(); }
  }
  async function unlockPdf() {
    const file = checkFile($('advancedFile').files[0], ['pdf'], 50 * MB), password = $('advancedPassword').value;
    if (!password) throw new Error('Enter the existing PDF password. This tool does not crack or bypass passwords.');
    if (!root.WordToPDFPdfSecurity) throw new Error('The PDF security worker is not available. Refresh this page and try again.');
    say('Loading the PDF security engine and checking the supplied password…');
    const result = await root.WordToPDFPdfSecurity.run('decrypt', file, { password });
    download(result.blob, fileStem(file) + '-unlocked.pdf');
    say('Password protection removed. The PDF structure and selectable content are preserved where supported by qpdf. ' + (result.warnings.length ? 'qpdf warnings: ' + result.warnings.slice(0, 2).join(' ') + ' ' : '') + 'Existing digital signatures may no longer be valid after rewriting the file. Open and inspect the output before sharing.');
    $('advancedPassword').value = '';
  }
  async function repairPdf() {
    const file = checkFile($('advancedFile').files[0], ['pdf'], 50 * MB);
    if (!root.WordToPDFPdfSecurity) throw new Error('The PDF repair worker is not available. Refresh this page and try again.');
    say('Loading qpdf and attempting structural recovery…');
    const result = await root.WordToPDFPdfSecurity.run('repair', file, {});
    download(result.blob, fileStem(file) + '-repaired.pdf');
    say('A rewritten PDF passed qpdf structural checks (' + (result.pageCount || 'page count not reported') + ' pages). ' + (result.warnings.length ? 'qpdf warnings: ' + result.warnings.slice(0, 2).join(' ') + ' ' : '') + 'This can repair recoverable cross-reference or structural issues; it cannot restore missing or corrupted page content. Open and inspect the output.');
  }

  function excelPasswordHash(password) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const value = password.charCodeAt(i) << (i + 1);
      hash ^= ((value & 0x7fff) | (value >>> 15));
    }
    hash ^= password.length; hash ^= 0xCE4B;
    return (hash & 0xffff).toString(16).toUpperCase().padStart(4, '0');
  }
  function validateOfficeArchive(zip, maxEntries=2500) {
    const entries=Object.values(zip.files);let total=0;
    if(entries.length>maxEntries)throw Error('Office archive contains too many entries.');
    for(const e of entries){
      if(e.unsafeOriginalName&&e.unsafeOriginalName!==e.name)throw Error('Invalid Office archive path.');
      if(e.dir)continue;
      const n=e._data?.uncompressedSize;
      if(!Number.isSafeInteger(n)||n<0||n>32*MB||(total+=n)>100*MB)throw Error('Office archive exceeds expansion limits.');
    }
  }
  async function readOfficeXml(zip,path){
    const e=zip.file(path);if(!e)throw Error('Required Office part is missing: '+path);
    if(e._data.uncompressedSize>8*MB)throw Error('Office XML exceeds 8 MB.');
    const raw=await e.async('string');if(raw.length>8*MB)throw Error('Office XML exceeds 8 MB.');
    if(/<!DOCTYPE|<!ENTITY/i.test(raw))throw Error('Unsupported Office XML declarations.');
    return xmlDoc(raw);
  }
  const S_NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
  async function readWorksheet(zip,path){const x=await readOfficeXml(zip,path);if(x.documentElement.namespaceURI!==S_NS||x.documentElement.localName!=='worksheet'||nodes(x,S_NS,'sheetData').length!==1)throw Error('Invalid worksheet XML.');return x;}
  async function loadWorkbook(file) {
    checkFile(file, ['xlsx'], 20 * MB);
    const JSZip = await getZip(), zip = await JSZip.loadAsync(file);
    validateOfficeArchive(zip);
    if(Object.keys(zip.files).some(n=>/^_xmlsignatures\//i.test(n)))throw Error('Digitally signed workbooks are not modified because rewriting invalidates signatures.');
    if (!zip.file('xl/workbook.xml') || !zip.file('xl/_rels/workbook.xml.rels')) throw new Error('This is not a supported, unencrypted XLSX workbook.');
    const wb=await readOfficeXml(zip,'xl/workbook.xml'),rels=await readOfficeXml(zip,'xl/_rels/workbook.xml.rels');
    if(wb.documentElement.namespaceURI!==S_NS||wb.documentElement.localName!=='workbook')throw Error('Invalid workbook XML.');
    const sheets = nodes(wb, 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'sheet');
    if (!sheets.length || sheets.length > 30) throw new Error('This workflow supports 1 to 30 worksheets.');
    const paths = [];
    for (const sheet of sheets) {
      const rid = sheet.getAttributeNS(R_NS, 'id') || sheet.getAttribute('r:id');
      const rel = nodes(rels, 'http://schemas.openxmlformats.org/package/2006/relationships', 'Relationship').find(x => x.getAttribute('Id') === rid);
      if (!rel || rel.getAttribute('TargetMode') === 'External' || !/\/worksheet$/.test(rel.getAttribute('Type')||'')) throw new Error('Workbook contains an unsupported sheet relationship.');
      let path = rel.getAttribute('Target') || '';
      path = path.startsWith('/') ? path.slice(1) : 'xl/' + path.replace(/^\.\//, '');
      path = path.replace(/^xl\/\.\//, 'xl/');
      const normalized = []; for (const part of path.split('/')) { if (!part || part === '.') continue; if (part === '..') normalized.pop(); else normalized.push(part); } path = normalized.join('/');
      if (!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path) || !zip.file(path)) throw new Error('Unsupported worksheet path.');
      if(paths.includes(path))throw Error('Duplicate worksheet relationship.');
      paths.push(path);
    }
    return { JSZip, zip, wb, paths };
  }
  function serializeXml(x) { return new XMLSerializer().serializeToString(x); }
  async function protectExcel() {
    const file = $('advancedFile').files[0], password = $('advancedPassword').value, confirm = $('advancedConfirm').value;
    if (!password || !/^[\x20-\x7E]{4,15}$/.test(password)) throw new Error('Choose a 4 to 15 character ASCII worksheet password. Excel worksheet protection uses a legacy, weak verifier. Do not reuse an important password.')
    if (password !== confirm) throw new Error('The passwords do not match.');
    const data = await loadWorkbook(file), hash = excelPasswordHash(password);
    for (const path of data.paths) {
      const x=await readWorksheet(data.zip,path);
      const rootEl = x.documentElement;
      const old = nodes(x, 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'sheetProtection')[0];
      if (old) throw new Error('At least one worksheet is already protected. Use Unlock Excel Worksheets with its existing password first. No output was created.');
      const protection = x.createElementNS(rootEl.namespaceURI, 'sheetProtection');
      protection.setAttribute('password', hash); protection.setAttribute('sheet', '1'); protection.setAttribute('objects', '1'); protection.setAttribute('scenarios', '1');
      const anchor=nodes(x,S_NS,'sheetCalcPr')[0]||nodes(x,S_NS,'sheetData')[0];
      rootEl.insertBefore(protection,anchor.nextSibling);
      data.zip.file(path, serializeXml(x));
    }
    const out = await data.zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
    download(out, fileStem(file) + '-protected-worksheets.xlsx');
    say('Worksheet protection added to ' + data.paths.length + ' sheets. This prevents casual editing only; it does not encrypt the workbook or hide its contents.');
  }
  async function unlockExcel() {
    const file = $('advancedFile').files[0], password = $('advancedPassword').value;
    if (!/^[\x20-\x7E]{1,15}$/.test(password)) throw new Error('Enter the existing 1 to 15 character ASCII legacy worksheet password. This tool does not decrypt encrypted workbooks or crack passwords.');
    const data = await loadWorkbook(file), expected = excelPasswordHash(password);
    let removed = 0;
    for (const path of data.paths) {
      const x=await readWorksheet(data.zip,path);
      const protections = nodes(x, 'http://schemas.openxmlformats.org/spreadsheetml/2006/main', 'sheetProtection');
      if(protections.length>1)throw Error('Invalid duplicate worksheet protection elements.');
      for (const p of protections) {
        const stored = (p.getAttribute('password') || '').toUpperCase();
        if (!/^[0-9A-F]{1,4}$/.test(stored)||['algorithmName','hashValue','saltValue','spinCount'].some(a=>p.hasAttribute(a))) throw new Error('This sheet uses a modern protection hash or unsupported protection method. No changes were made.');
        if (stored.padStart(4,'0') !== expected) throw new Error('The password did not match. No download was created.');
        p.remove(); removed++;
      }
      if(protections.length)data.zip.file(path, serializeXml(x));
    }
    if (!removed) throw new Error('No legacy password-protected worksheets were found. File-level encrypted workbooks are not supported.');
    const out = await data.zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', compression: 'DEFLATE' });
    download(out, fileStem(file) + '-worksheet-unlocked.xlsx');
    say('Removed protection from ' + removed + ' worksheet(s) after checking the supplied password. Workbook file encryption is not supported.');
  }

  async function imageFilesToPdf(files, kind) {
    if (!files.length || files.length > 10) throw new Error('Choose 1 to 10 files.');
    const total = files.reduce((n, f) => n + f.size, 0);
    if (total > 50 * MB) throw new Error('Combined image size must be 50 MB or less.');
    const images = [];let encodedBytes=0;
    for (const file of files) {
      checkFile(file,kind==='heic'?['heic','heif']:['tif','tiff'],20*MB);
      const ext = file.name.split('.').pop().toLowerCase();
      if (kind === 'heic' && !['heic', 'heif'].includes(ext)) throw new Error('Choose HEIC or HEIF images only.');
      if (kind === 'tiff' && !['tif', 'tiff'].includes(ext)) throw new Error('Choose TIFF images only.');
      say('Decoding ' + file.name + '…');
      let bitmap;
      if (kind === 'heic') {
        const header=new Uint8Array(await file.slice(0,256).arrayBuffer());const type=new TextDecoder('ascii').decode(header);if(header.length<16||type.slice(4,8)!=='ftyp'||!/(heic|heix|hevc|hevx|heim|heis|hevm|hevs|mif1|msf1)/.test(type.slice(8)))throw Error('Invalid HEIC/HEIF file header.');
        try {
          if (typeof createImageBitmap !== 'function') throw new Error('Native HEIC decoder is unavailable.');
          bitmap = await createImageBitmap(file);
        } catch (nativeError) {
          say('Loading the browser HEIC decoder…');
          const heic2any = await loadScript('heic2any', 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js', 'heic2any');
          const converted = await heic2any({ blob: file, toType: 'image/jpeg', quality: 0.92 });
          if(Array.isArray(converted)&&converted.length!==1)throw Error('Multi-image HEIC output is not supported; export individual images first.');
          const jpegBlob = Array.isArray(converted) ? converted[0] : converted;
          if (!jpegBlob) throw new Error('The HEIC decoder did not return an image.');
          bitmap = await createImageBitmap(jpegBlob);
        }
      } else {
        bitmap = await createImageBitmap(file);
      }
      let canvas;try {
        if (!bitmap.width||!bitmap.height||bitmap.width * bitmap.height > 20000000) throw new Error('An image exceeds 20 megapixels.');
        const scale = Math.min(1, 1800 / Math.max(bitmap.width, bitmap.height));
        canvas = doc.createElement('canvas'); canvas.width = Math.max(1, Math.round(bitmap.width * scale)); canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const ctx = canvas.getContext('2d', { alpha: false }); if (!ctx) throw new Error('Canvas is unavailable.');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height); ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        const blob = await new Promise((resolve, reject) => canvas.toBlob(b => b ? resolve(b) : reject(new Error('Image encoding failed.')), 'image/jpeg', .9));
        if(blob.type!=='image/jpeg')throw Error('JPEG encoding failed.');if((encodedBytes+=blob.size)>40*MB)throw Error('Image PDF output exceeds 40 MB.');
        images.push({ w: canvas.width, h: canvas.height, data: new Uint8Array(await blob.arrayBuffer()) });
      } finally { if(canvas)canvas.width=canvas.height=1;if (bitmap.close) bitmap.close(); }
    }
    return jpegPdf(images);
  }

  function decodeTiff(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer), view = new DataView(arrayBuffer);
    if (bytes.length < 8) throw new Error('TIFF header is incomplete.');
    const little = bytes[0] === 0x49 && bytes[1] === 0x49;
    if (!little && !(bytes[0] === 0x4d && bytes[1] === 0x4d)) throw new Error('Invalid TIFF byte order.');
    const u16 = p => view.getUint16(p, little), u32 = p => view.getUint32(p, little);
    if (u16(2) !== 42) throw new Error('BigTIFF and non-standard TIFF variants are not supported.');
    const sizeOf = t => ({1:1,2:1,3:2,4:4,5:8,6:1,7:1,8:2,9:4,10:8,11:4,12:8}[t] || 0);
    function values(entry, type, count, valuePos) {
      const size = sizeOf(type), total = size * count; if (!size || count > 1000000) throw new Error('Unsupported TIFF field type.');
      const base = total <= 4 ? valuePos : u32(valuePos); if (base < 0 || base + total > bytes.length) throw new Error('TIFF field points outside the file.');
      const out = [];
      for (let i=0;i<count;i++) { const p=base+i*size; if(type===1||type===2||type===6||type===7)out.push(bytes[p]); else if(type===3||type===8)out.push(u16(p)); else if(type===4||type===9)out.push(u32(p)); else throw new Error('Unsupported TIFF sample field type.'); }
      return out;
    }
    function packBits(input, expected) {
      const out = new Uint8Array(expected); let i=0,o=0;
      while(i<input.length && o<expected){let n=input[i++]; if(n>127)n-=256; if(n>=0){const count=n+1;if(i+count>input.length||o+count>expected)throw new Error('Invalid TIFF PackBits strip.');out.set(input.subarray(i,i+count),o);i+=count;o+=count;}else if(n>=-127){if(i>=input.length)throw new Error('Invalid TIFF PackBits run.');const count=1-n;if(o+count>expected)throw new Error('TIFF strip expands beyond its declared dimensions.');out.fill(input[i++],o,o+count);o+=count;}}
      if(o<expected)throw new Error('TIFF strip is shorter than expected.'); return out;
    }
    const pages=[],seenIFD=new Set(); let ifd=u32(4), pageCount=0,totalPixels=0;
    while(ifd && pageCount<10){
      if(ifd<8||ifd+2>bytes.length||seenIFD.has(ifd))throw new Error('TIFF directory offset is invalid or cyclic.');seenIFD.add(ifd);
      const n=u16(ifd); if(n>512||ifd+2+n*12+4>bytes.length)throw new Error('TIFF directory is invalid.');
      const tags={};
      for(let i=0;i<n;i++){const p=ifd+2+i*12,tag=u16(p),type=u16(p+2),count=u32(p+4);tags[tag]=values(p,type,count,p+8);}
      const one=(tag,def)=>tags[tag]?.[0]??def;
      const width=one(256,0),height=one(257,0),compression=one(259,1),photo=one(262,1),spp=one(277,1),rowsPerStrip=one(278,height),planar=one(284,1);
      const bits=tags[258]||[1];
      if(!width||!height||width*height>20000000)throw new Error('TIFF dimensions are invalid or exceed 20 megapixels.');
      if((totalPixels+=width*height)>24000000)throw Error('TIFF decoded pixel budget exceeds 24 megapixels per file.');
      if(!Number.isSafeInteger(rowsPerStrip)||rowsPerStrip<1)throw Error('Invalid TIFF rows per strip.');
      if(one(274,1)!==1)throw Error('TIFF orientation must be top-left; normalize the image before conversion.');
      if(![1,2,3,4].includes(spp)||planar!==1||![0,1,2].includes(photo)||bits.some(b=>b!==8))throw new Error('This TIFF variant is not supported. Use 8-bit grayscale, RGB or RGBA chunky pixels.');
      if(![1,32773].includes(compression))throw new Error('This TIFF compression is not supported. Supported: uncompressed and PackBits.');
      if((photo===2&&![3,4].includes(spp))||(photo!==2&&![1,2].includes(spp)))throw Error('Invalid TIFF sample count.');
      if(bits.length!==spp)throw Error('Invalid TIFF bits per sample.');
      if(spp===(photo===2?4:2)&&one(338,0)!==2)throw Error('TIFF alpha must be unassociated; normalize the image before conversion.');
      const offsets=tags[273]||[],counts=tags[279]||[]; if(!offsets.length||offsets.length!==counts.length||offsets.length!==Math.ceil(height/rowsPerStrip))throw new Error('TIFF strip table is missing or invalid.');
      const expected=width*height*spp, raw=new Uint8Array(expected); let dest=0;
      for(let i=0;i<offsets.length;i++){const off=offsets[i],len=counts[i];if(off+len>bytes.length)throw new Error('TIFF strip extends beyond the file.');const rows=Math.min(rowsPerStrip,height-i*rowsPerStrip),want=rows*width*spp,part=bytes.subarray(off,off+len),decoded=compression===1?part:packBits(part,want);if(decoded.length<want||dest+want>raw.length)throw new Error('TIFF strip length does not match its dimensions.');raw.set(decoded.subarray(0,want),dest);dest+=want;}
      if(dest<expected)throw new Error('TIFF pixel data is incomplete.');
      const rgba=new Uint8ClampedArray(width*height*4);
      for(let i=0,j=0;i<width*height;i++,j+=spp){let r,g,b,a=255;if(photo===2){r=raw[j];g=raw[j+1];b=raw[j+2];if(spp===4)a=raw[j+3];}else{const v=photo===0?255-raw[j]:raw[j];r=g=b=v;if(spp===2)a=raw[j+1];}const k=i*4;rgba[k]=r;rgba[k+1]=g;rgba[k+2]=b;rgba[k+3]=a;}
      pages.push({width,height,rgba}); pageCount++; ifd=u32(ifd+2+n*12);
    }
    if(!pages.length)throw new Error('No TIFF pages found.');
    if(ifd)throw new Error('This TIFF has more than 10 pages.');
    return pages;
  }
  async function decodeTiffAny(arrayBuffer) {
    try { return decodeTiff(arrayBuffer); }
    catch (nativeError) {
      if (!/compression|variant|unsupported|BigTIFF|not supported/i.test(nativeError.message || '')) throw nativeError;
      say('Loading the extended TIFF decoder…');
      const UTIF = root.WordToPDFUTIF || await loadScript('utif', 'https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.js', 'UTIF');
      const ifds = UTIF.decode(arrayBuffer);
      if (!Array.isArray(ifds) || !ifds.length || ifds.length > 10) throw new Error('This TIFF must contain between 1 and 10 readable pages.');
      const pages = [];let totalPixels=0;
      for (const ifd of ifds) {
        const width=Number(ifd.t256?.[0]||ifd.width),height=Number(ifd.t257?.[0]||ifd.height);
        if(!Number.isSafeInteger(width)||!Number.isSafeInteger(height)||width<1||height<1||width*height>20000000||(totalPixels+=width*height)>24000000)throw Error('TIFF decoded pixel budget exceeds supported dimensions.');
        if(Number(ifd.t274?.[0]||1)!==1)throw Error('TIFF orientation must be top-left; normalize the image before conversion.');
        UTIF.decodeImage(arrayBuffer,ifd);
        if(Number(ifd.width)!==width||Number(ifd.height)!==height)throw Error('TIFF decoded dimensions differ from header.');
        const rgba = UTIF.toRGBA8(ifd);
        if (!rgba || rgba.length !== width * height * 4) throw new Error('The TIFF decoder returned incomplete pixel data.');
        pages.push({ width, height, rgba: new Uint8ClampedArray(rgba) });
      }
      return pages;
    }
  }
  async function tiffToPdf() {
    const files=Array.from($('advancedFile').files||[]);if(!files.length||files.length>10)throw Error('Choose 1 to 10 TIFF files.');
    let total=0;for(const f of files){checkFile(f,['tif','tiff'],20*MB);if((total+=f.size)>50*MB)throw Error('Combined TIFF size must be 50 MB or less.');}
    const images=[];let bytes=0;
    for(const f of files){say('Reading '+f.name+'…');const pages=await decodeTiffAny(await f.arrayBuffer());if(images.length+pages.length>40)throw Error('Combined TIFF output is limited to 40 pages.');
      for(const p of pages){const c=doc.createElement('canvas');let target;try{c.width=p.width;c.height=p.height;const ctx=c.getContext('2d');ctx.putImageData(new ImageData(p.rgba,p.width,p.height),0,0);p.rgba=null;
        const scale=Math.min(1,2400/Math.max(c.width,c.height));target=doc.createElement('canvas');target.width=Math.max(1,Math.round(c.width*scale));target.height=Math.max(1,Math.round(c.height*scale));const tc=target.getContext('2d',{alpha:false});tc.fillStyle='#fff';tc.fillRect(0,0,target.width,target.height);tc.drawImage(c,0,0,target.width,target.height);c.width=c.height=1;
        const b=await new Promise((res,rej)=>target.toBlob(v=>v?res(v):rej(Error('TIFF page encoding failed.')),'image/jpeg',.9));if(b.type!=='image/jpeg')throw Error('TIFF JPEG encoding failed.');if((bytes+=b.size)>40*MB)throw Error('TIFF output exceeds 40 MB.');images.push({w:target.width,h:target.height,data:new Uint8Array(await b.arrayBuffer())});
      }finally{c.width=c.height=1;if(target)target.width=target.height=1;}}
    }download(jpegPdf(images),'tiff-images.pdf');say('Created a PDF from '+images.length+' TIFF page(s). Images are flattened onto white and scaled to fit. Unusual TIFF variants may be unsupported.');
  }

  async function renderTextJpegs(blocks,onPage,limit=30){
    let canvas=null,ctx,y=0,count=0,bytes=0;
    const margin=100,maxWidth=1040,pageHeight=1754;
    function start(){canvas=doc.createElement('canvas');canvas.width=1240;canvas.height=pageHeight;ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas is unavailable.');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);y=130;}
    async function flush(){if(!canvas||y===130)return;if(++count>limit)throw Error('Text preview is limited to '+limit+' output pages.');
      try{say('Creating page '+count+'…');const blob=await new Promise((res,rej)=>canvas.toBlob(v=>v?res(v):rej(Error('Could not create JPG page.')),'image/jpeg',.9));if(blob.type!=='image/jpeg')throw Error('JPEG encoding failed.');bytes+=blob.size;if(bytes>40*MB)throw Error('Text image output exceeds 40 MB.');await onPage(blob,canvas.width,canvas.height,count);}finally{canvas.width=canvas.height=1;canvas=null;}
    }
    function wrap(text,font){ctx.font=font;const lines=[];let line='';for(const word of text.split(/[ \t]+/)){const next=line?line+' '+word:word;if(ctx.measureText(next).width<=maxWidth){line=next;continue;}if(line){lines.push(line);line='';}for(const char of word){if(line&&ctx.measureText(line+char).width>maxWidth){lines.push(line);line='';}line+=char;}}if(line||!lines.length)lines.push(line);return lines;}
    try{start();for(const b of blocks){if(b.breakBefore&&y>130){await flush();start();}if(!b.text)continue;
      const heading=/title|heading1/i.test(b.style||''),sub=/heading2|heading3/i.test(b.style||''),font=heading?'bold 34px Arial':sub?'bold 27px Arial':'20px Arial',lh=heading?46:sub?38:31;
      for(const part of b.text.split('\n')){const lines=wrap(part,font);for(const line of lines){if(y+lh>pageHeight-margin){await flush();start();}ctx.fillStyle='#111827';ctx.font=font;ctx.textBaseline='top';ctx.fillText(line,margin,y);y+=lh;}}y+=heading?26:16;
    }await flush();if(!count)throw Error('No readable text found.');return count;}finally{if(canvas)canvas.width=canvas.height=1;}
  }
  async function wordToJpg() {
    const file=checkFile($('advancedFile').files[0],['docx'],15*MB), JSZip=await getZip(),zip=await JSZip.loadAsync(file);
    validateOfficeArchive(zip);const x=await readOfficeXml(zip,'word/document.xml'),paras=nodes(x,W_NS,'p');if(!paras.length)throw Error('No text paragraphs found in this DOCX.');
    if(paras.length>20000)throw Error('Too many Word paragraphs.');
    const blocks=[];let chars=0;
    for(const p of paras){const style=nodes(p,W_NS,'pStyle')[0]?.getAttributeNS(W_NS,'val')||'';let text='',before=nodes(p,W_NS,'pageBreakBefore').some(e=>!['0','false','off'].includes(e.getAttributeNS(W_NS,'val')));
      const push=()=>{if(text.trim()){chars+=text.length;if(chars>200000)throw Error('Word text exceeds 200,000 characters.');blocks.push({text,style,breakBefore:before});before=false;}text='';};
      for(const e of p.getElementsByTagNameNS(W_NS,'*')){if(e.localName==='t')text+=e.textContent;else if(e.localName==='tab')text+='    ';else if(e.localName==='cr'||e.localName==='br'){if(e.getAttributeNS(W_NS,'type')==='page'){push();before=true;blocks.push({text:'',breakBefore:true});}else text+='\n';}}push();
    }
    const out=new JSZip(),count=await renderTextJpegs(blocks,(b,w,h,i)=>{out.file('page-'+String(i).padStart(3,'0')+'.jpg',b);});
    download(await out.generateAsync({type:'blob',compression:'STORE'}),fileStem(file)+'-jpg-pages.zip');say('Created '+count+' JPG page(s). This is a text-only layout: embedded pictures, exact fonts, columns, headers, footers and complex tables are not preserved.');
  }

  async function extractJpegObjects() {
    const file=checkFile($('advancedFile').files[0],['pdf'],30*MB), Engine=await loadScript('wtd-engine','/assets/wordtopdf-engine/core.js?v=20261206-v1052','WordToPDFEngine');
    const JSZip=await getZip(), parsed=await Engine.parse(await file.arrayBuffer()), archive=new JSZip(), seen=new Set();let count=0,total=0;
    if(!parsed.pages.length||parsed.pages.length>200)throw Error('Choose a PDF with 1 to 200 pages.');
    function resolveObject(value){return value&&typeof value.id==='number'?parsed.getObject(value):value;}
    function getDict(value){value=resolveObject(value);return value&&typeof value.get==='function'?value:null;}
    for(let i=0;i<parsed.pages.length;i++){
      const page=parsed.pages[i];let resources=getDict(page.dict.get('Resources'));
      if(!resources){for(let j=page.ancestors.length-1;j>=0&&!resources;j--)resources=getDict(parsed.getObject(page.ancestors[j])?.get('Resources'));}
      if(!resources)continue;const xobj=getDict(resources.get('XObject'));if(!xobj||typeof xobj.entries!=='function')continue;
      for(const [name,ref] of xobj.entries()){
        const obj=resolveObject(ref);if(!obj||!obj.dict||!obj.bytes)continue;
        const subtype=obj.dict.get('Subtype'),filter=obj.dict.get('Filter'),filterName=filter&&filter.value;
        if(!subtype||subtype.value!=='Image'||filterName!=='DCTDecode'&&filterName!=='DCT')continue;
        const id=ref&&typeof ref.id==='number'?ref.id+':'+(ref.gen||0):String(name)+'-'+i;if(seen.has(id))continue;seen.add(id);
        total+=obj.bytes.length;if(++count>100||total>50*MB)throw new Error('Embedded JPEG extraction exceeded 100 images or 50 MB.');
        if(obj.bytes.length<4||obj.bytes[0]!==255||obj.bytes[1]!==216||obj.bytes[2]!==255)throw Error('An embedded JPEG stream has an invalid header.');
        const w=Number(obj.dict.get('Width')),h=Number(obj.dict.get('Height'));if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w*h>20000000)throw Error('Embedded JPEG dimensions exceed supported limits.');
        let bitmap;try{bitmap=await createImageBitmap(new Blob([obj.bytes],{type:'image/jpeg'}));if(bitmap.width!==w||bitmap.height!==h)throw Error('JPEG dimensions differ from PDF metadata.');}catch(e){throw Error('An embedded JPEG could not be decoded or has inconsistent dimensions.');}finally{bitmap?.close();}
        const filename='page-'+String(i+1).padStart(3,'0')+'-image-'+String(count).padStart(3,'0')+'.jpg';archive.file(filename,obj.bytes);say('Found '+count+' embedded JPEG image(s)…');
      }
    }
    if(!count)throw new Error('No directly embedded JPEG images were found. This tool currently extracts JPEG image objects only. For full-page images, use PDF to Images.');
    const blob=await archive.generateAsync({type:'blob',compression:'STORE'});download(blob,fileStem(file)+'-embedded-jpegs.zip');say('Extracted '+count+' embedded JPEG image(s). PNG, Flate-compressed, inline and nested Form XObject images are not yet supported.');
  }

  function resolvePath(base, target) {
    if(!target||/^[a-z][a-z0-9+.-]*:/i.test(target)||target.startsWith('//'))return '';const parts=target.startsWith('/')?[]:base.split('/').slice(0,-1);for(const part of target.split('/')){if(!part||part==='.')continue;if(part==='..'){if(!parts.length)return '';parts.pop();}else parts.push(part);}return parts.join('/');
  }
  let pptPreviewUrls=[];
  function clearPptPreview(){pptPreviewUrls.forEach(url=>URL.revokeObjectURL(url));pptPreviewUrls=[];$('advancedOutput').replaceChildren();$('advancedOutput').hidden=true;$('advancedPrint').hidden=true;}
  if(mode==='powerpoint-to-pdf'){$('advancedFile').addEventListener('change',clearPptPreview);root.addEventListener('pagehide',e=>{if(!e.persisted)clearPptPreview();});}
  async function powerpointToPdf() {
    clearPptPreview();
    const file=checkFile($('advancedFile').files[0],['pptx'],25*MB), JSZip=await getZip(), zip=await JSZip.loadAsync(file);
    let declared=0;const entries=Object.values(zip.files).filter(e=>!e.dir);if(entries.length>2000)throw Error('Presentation contains too many archive entries.');for(const e of entries){const n=e._data?.uncompressedSize;if(!Number.isSafeInteger(n)||n<0||n>32*MB||(declared+=n)>100*MB)throw Error('Presentation exceeds archive expansion limits.');if(e.unsafeOriginalName&&e.unsafeOriginalName!==e.name)throw Error('Invalid presentation archive path.');}
    async function readXml(path){const entry=zip.file(path);if(!entry)throw Error('Required presentation part is missing: '+path);if(entry._data.uncompressedSize>8*MB)throw Error('Presentation XML exceeds 8 MB.');return xmlDoc(await entry.async('string'));}
    const pres=await readXml('ppt/presentation.xml');
    const rels=await readXml('ppt/_rels/presentation.xml.rels');
    const sldSz=nodes(pres,P_NS,'sldSz')[0], sw=sldSz?Number(attr(sldSz,'cx')):9144000, sh=sldSz?Number(attr(sldSz,'cy')):5143500;if(!Number.isSafeInteger(sw)||!Number.isSafeInteger(sh)||sw<=0||sh<=0||sw/sh>10||sh/sw>10)throw Error('Invalid or unsupported slide dimensions.');
    const ids=nodes(pres,P_NS,'sldId');if(!ids.length||ids.length>50)throw new Error('Choose a presentation with 1 to 50 slides.');
    const relNodes=nodes(rels,'http://schemas.openxmlformats.org/package/2006/relationships','Relationship');
    const frag=doc.createDocumentFragment();let totalMedia=0;const mediaUrls=[];let keepPreview=false;try{
    for(let i=0;i<ids.length;i++){
      say('Preparing slide '+(i+1)+' of '+ids.length+'…');
      const rid=ids[i].getAttributeNS(R_NS,'id')||ids[i].getAttribute('r:id'), rel=relNodes.find(r=>r.getAttribute('Id')===rid);if(!rel||rel.getAttribute('TargetMode')==='External')throw new Error('A slide relationship is missing or external.');
      const slidePath=resolvePath('ppt/presentation.xml',rel.getAttribute('Target'));
      const slideFile=zip.file(slidePath);if(!slideFile)throw new Error('Could not read slide '+(i+1)+'.');
      const slide=await readXml(slidePath);
      const slash=slidePath.lastIndexOf('/'),slideRelPath=slidePath.slice(0,slash+1)+'_rels/'+slidePath.slice(slash+1)+'.rels';
      const slideRelFile=zip.file(slideRelPath), slideRelDoc=slideRelFile?await readXml(slideRelPath):null;
      const slideRels=slideRelDoc?nodes(slideRelDoc,'http://schemas.openxmlformats.org/package/2006/relationships','Relationship'):[];
      const section=doc.createElement('section');section.className='kw-slide ppt-layout-slide';
      section.style.aspectRatio=sw+'/'+sh;section.style.position='relative';section.style.width='100%';section.style.maxWidth='100%';section.style.overflow='hidden';section.style.background='#fff';section.style.color='#111';
      const bg=nodes(slide,P_NS,'bg')[0],bgColor=bg&&nodes(bg,A_NS,'srgbClr')[0];if(bgColor&&/^([0-9a-f]{6})$/i.test(attr(bgColor,'val')))section.style.background='#'+attr(bgColor,'val');
      const tree=nodes(slide,P_NS,'spTree')[0];if(!tree)throw new Error('Slide '+(i+1)+' has no supported shape tree.');
      const children=Array.from(tree.children||[]);
      for(const child of children){
        const local=child.localName;
        if(local==='sp'){
          const xfrm=nodes(child,A_NS,'xfrm')[0],off=xfrm&&nodes(xfrm,A_NS,'off')[0],ext=xfrm&&nodes(xfrm,A_NS,'ext')[0];
          if(!off||!ext)continue;
          const box=doc.createElement('div');box.style.position='absolute';box.style.left=(Number(attr(off,'x'))/sw*100)+'%';box.style.top=(Number(attr(off,'y'))/sh*100)+'%';box.style.width=(Number(attr(ext,'cx'))/sw*100)+'%';box.style.height=(Number(attr(ext,'cy'))/sh*100)+'%';box.style.boxSizing='border-box';box.style.overflow='hidden';
          const spPr=nodes(child,P_NS,'spPr')[0],fill=spPr&&nodes(spPr,A_NS,'solidFill')[0],fillColor=fill&&nodes(fill,A_NS,'srgbClr')[0];if(fillColor&&/^([0-9a-f]{6})$/i.test(attr(fillColor,'val')))box.style.backgroundColor='#'+attr(fillColor,'val');
          const tx=nodes(child,P_NS,'txBody')[0];if(tx){const paras=nodes(tx,A_NS,'p');for(const para of paras){const line=doc.createElement('div'),txt=nodes(para,A_NS,'t').map(t=>t.textContent).join('');line.textContent=txt;const pp=nodes(para,A_NS,'pPr')[0];const align=attr(pp,'algn');line.style.textAlign=align==='ctr'?'center':align==='r'?'right':'left';const rpr=nodes(para,A_NS,'rPr')[0]||nodes(para,A_NS,'defRPr')[0];if(rpr){const sz=Number(attr(rpr,'sz'));if(sz>0)line.style.fontSize=Math.max(8,Math.min(72,sz/75))+'px';if(attr(rpr,'b')==='1')line.style.fontWeight='700';const solid=nodes(rpr,A_NS,'solidFill')[0],color=solid&&nodes(solid,A_NS,'srgbClr')[0];if(color&&/^([0-9a-f]{6})$/i.test(attr(color,'val')))line.style.color='#'+attr(color,'val');}line.style.whiteSpace='pre-wrap';line.style.margin='0 0 .25em';box.append(line);}}
          section.append(box);
        } else if(local==='pic'){
          const xfrm=nodes(child,A_NS,'xfrm')[0],off=xfrm&&nodes(xfrm,A_NS,'off')[0],ext=xfrm&&nodes(xfrm,A_NS,'ext')[0],blip=nodes(child,A_NS,'blip')[0];if(!off||!ext||!blip)continue;
          const rid=blip.getAttributeNS(R_NS,'embed')||blip.getAttribute('r:embed'),rel=slideRels.find(r=>r.getAttribute('Id')===rid);if(!rel||rel.getAttribute('TargetMode')==='External')throw Error('A slide image relationship is missing or external.');
          const mediaPath=resolvePath(slidePath,rel.getAttribute('Target')),media=zip.file(mediaPath);if(!media)throw Error('An embedded slide image is missing.');if(totalMedia+media._data.uncompressedSize>20*MB)throw Error('Embedded slide images exceed the 20 MB processing limit.');
          const blob=await media.async('blob');totalMedia+=blob.size;if(totalMedia>20*MB)throw new Error('Embedded slide images exceed the 20 MB processing limit.');
          const extName=mediaPath.split('.').pop().toLowerCase();if(!['jpg','jpeg','gif','png','svg'].includes(extName))throw Error('Unsupported embedded image format: '+extName);const mime=extName==='jpg'||extName==='jpeg'?'image/jpeg':extName==='gif'?'image/gif':extName==='svg'?'image/svg+xml':'image/png';
          const url=URL.createObjectURL(new Blob([blob],{type:mime})),img=doc.createElement('img');mediaUrls.push(url);img.src=url;img.alt='';img.style.position='absolute';img.style.left=(Number(attr(off,'x'))/sw*100)+'%';img.style.top=(Number(attr(off,'y'))/sh*100)+'%';img.style.width=(Number(attr(ext,'cx'))/sw*100)+'%';img.style.height=(Number(attr(ext,'cy'))/sh*100)+'%';img.style.objectFit='contain';try{await img.decode();}catch(e){throw Error('An embedded slide image could not be decoded.');}if(img.naturalWidth*img.naturalHeight>20000000)throw Error('Embedded slide image exceeds 20 megapixels.');section.append(img);
        }
      }
      frag.append(section);
    }
    const output=$('advancedOutput');output.replaceChildren(frag);output.hidden=false;$('advancedPrint').hidden=false;pptPreviewUrls=mediaUrls;keepPreview=true;
    try {
      say('Loading the slide renderer and preparing PDF pages…');
      const html2canvas = await loadScript('html2canvas', 'https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js', 'html2canvas');
      await Promise.all(Array.from(output.querySelectorAll('img')).map(img => img.decode()));
      const slides = Array.from(output.querySelectorAll('.ppt-layout-slide'));
      const images=[];let totalBytes=0;
      for(let i=0;i<slides.length;i++){
        say('Rendering slide '+(i+1)+' of '+slides.length+' to PDF…');
        const rect=slides[i].getBoundingClientRect();if(rect.width<=0||rect.height<=0)throw Error('Slide preview is not visible.');const scale=Math.min(1.5,Math.sqrt(5000000/(rect.width*rect.height)),4096/rect.width,4096/rect.height);const canvas=await html2canvas(slides[i],{backgroundColor:'#ffffff',scale,useCORS:true,allowTaint:false,logging:false});try{
        const blob=await new Promise((resolve,reject)=>canvas.toBlob(value=>value?resolve(value):reject(new Error('Could not render slide '+(i+1)+'.')),'image/jpeg',0.9));
        if(blob.type!=='image/jpeg')throw Error('Slide JPEG encoding failed.');totalBytes+=blob.size;if(totalBytes>40*MB)throw new Error('The generated slide images exceed the 40 MB output limit. Reduce the slide count or embedded image sizes.');
        images.push({w:canvas.width,h:canvas.height,data:new Uint8Array(await blob.arrayBuffer())});
        }finally{canvas.width=canvas.height=1;}
        await new Promise(resolve=>setTimeout(resolve,0));
      }
      if(!images.length)throw new Error('No supported slides could be rendered.');
      download(jpegPdf(images),fileStem(file)+'-basic.pdf');
      say('Created a basic rasterized PDF from '+images.length+' slide(s). Charts, SmartArt, video, animations, masters, complex fills and some fonts are not preserved. Slide text in the PDF is not selectable.');
    } catch(error) {
      say('Slide preview is ready, but automatic PDF rendering failed: '+(error.message||'unknown error')+'. Use Print / Save as PDF as a fallback. Complex PowerPoint elements are not preserved.');
    }
    }finally{if(!keepPreview)mediaUrls.forEach(url=>URL.revokeObjectURL(url));}
  }


  function translationChunks(text,limit=2500){const result=[];for(const paragraph of text.split(/\n+/).filter(x=>x.trim())){let rest=paragraph;while(rest.length>limit){let at=rest.lastIndexOf(' ',limit);if(at<limit/2)at=limit;if(/^[\uDC00-\uDFFF]$/.test(rest[at]))at--;result.push(rest.slice(0,at));rest=rest.slice(at).trimStart();}if(rest)result.push(rest);}return result;}
  async function translatePdf() {
    const file=checkFile($('advancedFile').files[0],['pdf'],20*MB);
    const source=$('sourceLanguage').value,target=$('targetLanguage').value;
    if(!source||!target||source===target)throw new Error('Choose two different source and target languages.');
    if(!root.Translator||typeof root.Translator.create!=='function')throw new Error('This browser does not provide the on-device Translator API. Try a supported browser with the feature enabled.');
    const pdfjs=await getPdfJs(),pdf=await pdfjs.getDocument({data:new Uint8Array(await file.arrayBuffer()),stopAtErrors:false,isEvalSupported:false}).promise;
    let sourceText='';
    try{
      if(!pdf.numPages||pdf.numPages>20)throw new Error('Translation preview supports up to 20 pages.');
      for(let i=1;i<=pdf.numPages;i++){
        say('Extracting text from page '+i+' of '+pdf.numPages+'…');
        const page=await pdf.getPage(i);try{const content=await page.getTextContent();
        const text=content.items.map(item=>{const value=item.str||'';return value+(item.hasEOL?'\n':' ');}).join('').replace(/[ \t]+/g,' ').replace(/ *\n */g,'\n').trim();
        if(text)sourceText+='\n\n'+text;if(sourceText.length>80000)throw Error('This preview supports up to 80,000 extracted characters.');}finally{page.cleanup();}
      }
    } finally {await pdf.destroy();}
    sourceText=sourceText.trim();if(!sourceText)throw new Error('No selectable text was found. Run OCR on scanned pages first.');
    if(sourceText.length>80000)throw new Error('This preview supports up to 80,000 extracted characters.');
    const availability=typeof root.Translator.availability==='function'?await root.Translator.availability({sourceLanguage:source,targetLanguage:target}):'available';
    if(availability==='unavailable')throw new Error('The selected language pair is not available in this browser.');
    say(availability==='downloadable'?'The browser may download a language model. Preparing translation…':'Preparing on-device translation…');
    const translator=await root.Translator.create({sourceLanguage:source,targetLanguage:target});
    let translated='';
    try{
      const chunks=translationChunks(sourceText);if(chunks.length>500)throw Error('Too many translation blocks.');
      for(let i=0;i<chunks.length;i++){say('Translating text block '+(i+1)+' of '+chunks.length+'…');const t=await translator.translate(chunks[i]);if(typeof t!=='string'||!t.trim())throw Error('Translator returned no text for a block.');translated+=(translated?'\n\n':'')+t;if(translated.length>200000)throw Error('Translated output exceeds 200,000 characters.');}
    } finally {if(typeof translator.destroy==='function')translator.destroy();}
    const images=[];await renderTextJpegs(translated.split(/\n+/).map(text=>({text})),async(blob,w,h)=>{images.push({w,h,data:new Uint8Array(await blob.arrayBuffer())});});
    download(jpegPdf(images),fileStem(file)+'-translated-'+target+'.pdf');
    say('Translated text PDF created. Original page images, tables, links, signatures and layout are not preserved. Review the translation carefully before relying on it.');
  }

  async function run() {
    if (mode==='unlock-pdf') return unlockPdf();
    if (mode==='repair-pdf') return repairPdf();
    if (mode==='protect-excel') return protectExcel();
    if (mode==='unlock-excel') return unlockExcel();
    if (mode==='heic-to-pdf') return imageFilesToPdf(Array.from($('advancedFile').files||[]),'heic').then(blob=>download(blob,'heic-images.pdf')).then(()=>say('Created a PDF from HEIC/HEIF images. Only one image per file is supported; native decoders may expose only the primary image. Original HEIC metadata is not retained.'));
    if (mode==='tiff-to-pdf') return tiffToPdf();
    if (mode==='word-to-jpg') return wordToJpg();
    if (mode==='extract-images-from-pdf') return extractJpegObjects();
    if (mode==='powerpoint-to-pdf') return powerpointToPdf();
    if (mode==='translate-pdf') return translatePdf();
    throw new Error('This workflow is not enabled.');
  }
  const status=$('advancedStatus');if(status){status.setAttribute('role','status');status.setAttribute('aria-live','polite');status.setAttribute('aria-atomic','true');}
  const button=$('advancedRun');
  if (button) button.addEventListener('click', async () => {
    if (busy) return;
    const invalid=Array.from(doc.querySelectorAll('.tool-page-card input,.tool-page-card select,.tool-page-card textarea')).find(x=>!x.disabled&&!x.checkValidity());if(invalid){invalid.reportValidity();say('Check the highlighted input before continuing.',true);return;}
    busy=true;button.disabled=true;button.setAttribute('aria-busy','true');say('Processing…');
    const controls=Array.from(doc.querySelectorAll('.tool-page-card input,.tool-page-card select,.tool-page-card textarea,.tool-page-card button')).filter(x=>x!==button&&!x.disabled);controls.forEach(x=>x.disabled=true);
    try { await run(); }
    catch (e) { say(e && e.message ? e.message : 'The operation could not be completed.', true); }
    finally { busy=false;button.disabled=false;button.removeAttribute('aria-busy');controls.forEach(x=>x.disabled=false); }
  });
  if ($('advancedPrint')) $('advancedPrint').addEventListener('click',()=>root.print());
  // Expose pure helpers for deterministic local QA and diagnostics.
  root.WordToPDFAdvancedTools = Object.freeze({ excelPasswordHash, decodeTiff, jpegPdf, translationChunks });
})(typeof window!=='undefined'?window:globalThis);
