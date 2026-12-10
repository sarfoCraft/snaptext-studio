(function () {
  'use strict';
  const input = document.getElementById('pdfFile'), button = document.getElementById('runTool'), status = document.getElementById('toolStatus');
  const $ = id => document.getElementById(id);
  let busy = false;
  const lazy = Object.create(null);
  function loadGlobal(name, src) {
    if (window.WordToPDFLibraries) return window.WordToPDFLibraries.load(name, src);
    if (window[name]) return Promise.resolve(window[name]);
    if (lazy[name]) return lazy[name];
    if (name === 'pdfjsLib') {
      lazy[name] = import(src).then(lib => {
        if (!lib || typeof lib.getDocument !== 'function') throw Error('PDF.js did not initialize.');
        lib.GlobalWorkerOptions.workerSrc = src.replace(/pdf\.mjs(?:\?.*)?$/, 'pdf.worker.mjs');
        window.pdfjsLib = lib;
        return lib;
      }).catch(error => { delete lazy[name]; throw error; });
      return lazy[name];
    }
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
      const pdfjs = await loadGlobal('pdfjsLib','https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs');
      const JSZip = await loadGlobal('JSZip','/assets/vendor/jszip.min.js?v=20261129-v022speed1');
      pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs';
      const task=pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false});
      let pdf;const zip=new JSZip();let total=0;
      try {pdf=await task.promise;if(pdf.numPages>100)throw Error('This version supports up to 100 pages per conversion.');
      for(let i=1;i<=pdf.numPages;i++){
        status.textContent='Rendering page '+i+' of '+pdf.numPages+'…';
        const page=await pdf.getPage(i), basic=page.getViewport({scale:1});
        if(!basic.width||!basic.height)throw Error('Invalid page dimensions.');
        const scale=Math.min(2,4096/basic.width,4096/basic.height,Math.sqrt(8000000/(basic.width*basic.height)));
        const view=page.getViewport({scale}), canvas=document.createElement('canvas');
        canvas.width=Math.max(1,Math.ceil(view.width));canvas.height=Math.max(1,Math.ceil(view.height));
        try {const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable.');await page.render({canvasContext:ctx,viewport:view,background:'white'}).promise;
        const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',Number($('quality').value)));if(!blob)throw Error('Could not create JPG.');total+=blob.size;if(total>100*1024*1024)throw Error('Output exceeds 100 MB. Split the PDF and try again.');zip.file('page-'+String(i).padStart(3,'0')+'.jpg',blob);
        } finally {canvas.width=0;canvas.height=0;page.cleanup();}
      }
      status.textContent='Creating ZIP…';download(await zip.generateAsync({type:'blob'}),stem+'-jpg.zip');
      } finally {await task.destroy();}
      status.textContent='Done. Your download is ready.';
    } catch(error) { status.textContent=error && error.message ? error.message : 'Conversion failed. Try another PDF.'; }
    finally {busy=false;input.disabled=false;button.disabled=!input.files.length;}
  });
})();
