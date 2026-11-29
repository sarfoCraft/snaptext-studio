(function () {
  'use strict';
  const input = document.getElementById('pdfFile'), button = document.getElementById('runTool'), status = document.getElementById('toolStatus');
  const $ = id => document.getElementById(id);
  let busy = false;
  const lazy = Object.create(null);
  function loadGlobal(name, src) {
    if (window[name]) return Promise.resolve(window[name]);
    if (lazy[name]) return lazy[name];
    lazy[name] = new Promise((resolve, reject) => {
      const script = document.createElement('script'); script.src = src; script.async = true;
      script.crossOrigin = 'anonymous'; script.referrerPolicy = 'no-referrer';
      script.onload = () => window[name] ? resolve(window[name]) : (delete lazy[name], reject(Error(name + ' did not initialize.')));
      script.onerror = () => { delete lazy[name]; reject(Error('Could not load ' + name + '. Check your connection and retry.')); };
      document.head.appendChild(script);
    });
    return lazy[name];
  }
  input.addEventListener('change', () => { button.disabled = busy || !input.files.length; status.textContent = input.files.length ? input.files[0].name : 'Choose a PDF to begin.'; });
  function pageList(raw, count, blankAll = false) {
    raw = raw.trim();
    if (!raw && blankAll) return Array.from({length:count}, (_,i)=>i);
    if (!raw) throw Error('Enter page numbers.');
    const result = [], seen = new Set();
    for (const part of raw.split(',')) {
      const m = part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);
      if (!m) throw Error('Use page numbers or ranges separated by commas.');
      const start=Number(m[1]), end=m[2] ? Number(m[2]) : start;
      if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || start<1 || end>count || end<start) throw Error('Page selection is outside the PDF or range is invalid.');
      for(let n=start;n<=end;n++){if(seen.has(n)) throw Error('Enter each page number only once.');seen.add(n);result.push(n-1);}
    }
    return result;
  }
  function download(blob, name) {
    const url = URL.createObjectURL(blob), link = document.createElement('a');
    link.href=url;link.download=name;document.body.appendChild(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  }
  button.addEventListener('click', async () => {
    if (busy || !input.files.length) return;
    const file = input.files[0];
    if (!file.size || file.size > 50*1024*1024) { status.textContent='Choose a non-empty PDF under 50 MB.';return; }
    busy=true;button.disabled=true;input.disabled=true;status.textContent='Processing PDF…';
    try {
      const stem=file.name.replace(/\.pdf$/i,'').replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,100)||'document';
      const bytes=await file.arrayBuffer();
      const lib = await loadGlobal('PDFLib','https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js');
      const {PDFDocument,degrees,StandardFonts,rgb}=lib;
      const pdf=await PDFDocument.load(bytes);
      const count=pdf.getPageCount();
      if(!count) throw Error('The PDF contains no pages.');
const output=pdf; const angle=Number($('angle').value); if(![90,180,270].includes(angle)) throw Error('Choose a valid rotation.'); for(const i of pageList($('pages').value,count,true)){const p=pdf.getPage(i);p.setRotation(degrees(((p.getRotation().angle+angle)%360+360)%360));}
      download(new Blob([await output.save()],{type:'application/pdf'}),stem+'-rotated.pdf');
      status.textContent='Done. Your download is ready.';
    } catch(error) { status.textContent=error && error.message ? error.message : 'Conversion failed. Try another PDF.'; }
    finally {busy=false;input.disabled=false;button.disabled=!input.files.length;}
  });
})();
