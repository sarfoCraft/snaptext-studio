(function(){
'use strict';
const $=id=>document.getElementById(id), slug=document.body.dataset.expansionTool, input=$('toolFile'), btn=$('runTool'), status=$('toolStatus');
if(!slug)return;
const MAX_PDF=30*1024*1024, MAX_IMAGE=20*1024*1024, MAX_PIXELS=25000000;
const libCache={};
function isPrivateOrReservedHost(host){
 const value=String(host||'').toLowerCase().replace(/^\[|\]$/g,'').replace(/\.$/,'');
 if(value==='localhost'||value.endsWith('.localhost')||value.endsWith('.local')||value.endsWith('.internal')||value.endsWith('.lan')||value.endsWith('.home.arpa'))return true;
 if(value.includes(':')){
  // Permit only global-unicast IPv6 (2000::/3); block loopback, link-local,
  // unique-local, multicast, unspecified and IPv4-mapped forms.
  return !/^[23][0-9a-f:]*$/i.test(value)||/^2001:db8:/i.test(value);
 }
 const parts=value.split('.');
 if(parts.length!==4||parts.some(x=>!/^\d+$/.test(x)||Number(x)>255))return false;
 const [a,b,c]=parts.map(Number);
 return a===0||a===10||a===127||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||
  (a===100&&b>=64&&b<=127)||(a===192&&b===0&&c===0)||(a===192&&b===0&&c===2)||
  (a===198&&(b===18||b===19))||(a===198&&b===51&&c===100)||(a===203&&b===0&&c===113)||a>=224;
}
function say(s,kind){if(status){status.textContent=s;status.className='tool-status'+(kind?' '+kind:'');}}
function loadGlobal(name,url){if(window.WordToPDFLibraries)return window.WordToPDFLibraries.load(name,url);if(window[name])return Promise.resolve(window[name]);if(libCache[name])return libCache[name];if(name==='pdfjsLib'){libCache[name]=import(url).then(lib=>{if(!lib||typeof lib.getDocument!=='function')throw Error('PDF.js did not initialize.');lib.GlobalWorkerOptions.workerSrc=url.replace(/pdf\.mjs(?:\?.*)?$/,'pdf.worker.mjs');window.pdfjsLib=lib;return lib;}).catch(e=>{delete libCache[name];throw e;});return libCache[name];}libCache[name]=new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=url;s.async=true;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';s.onload=()=>window[name]?resolve(window[name]):(delete libCache[name],reject(Error(name+' did not initialize.')));s.onerror=()=>{delete libCache[name];reject(Error('Could not load '+name+'. Check your connection and retry.'));};document.head.appendChild(s);});return libCache[name];}
async function pdfLib(){const x=await loadGlobal('PDFLib','https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js');return x;}
async function pdfjs(){const x=await loadGlobal('pdfjsLib','https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.mjs');x.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@6.5.438/build/pdf.worker.mjs';return x;}
async function jszip(){return loadGlobal('JSZip','/assets/vendor/jszip.min.js?v=20261129-v022speed1');}
function dl(blob,name){const u=URL.createObjectURL(blob),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000);}
function baseName(f){return (f.name||'document').replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/gi,'-').slice(0,80)||'document';}
function requireFile(f,exts,max){if(!f)throw Error('Choose a file first.');if(f.size<=0||f.size>(max||MAX_PDF))throw Error('File is empty or exceeds the size limit.');const ext=(f.name.split('.').pop()||'').toLowerCase();if(exts&&!exts.includes(ext))throw Error('Unsupported file type. Choose '+exts.join(', ').toUpperCase()+'.');}
async function loadPdfJsDoc(f){requireFile(f,['pdf']);const p=await pdfjs();const task=p.getDocument({data:new Uint8Array(await f.arrayBuffer()),isEvalSupported:false});try{const d=await task.promise;if(!Number.isInteger(d.numPages)||d.numPages<1||d.numPages>150)throw Error('Use a PDF with 1 to 150 pages.');return d;}catch(e){try{await task.destroy();}catch(_){}throw e;}}
async function loadPdfLibDoc(f){requireFile(f,['pdf']);const p=await pdfLib();return p.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:false,updateMetadata:false});}
function parseRanges(raw,total){const set=new Set();for(const part of raw.split(',')){const m=part.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/);if(!m)throw Error('Use page numbers like 1, 3-5.');const a=Number(m[1]),b=Number(m[2]||m[1]);if(a<1||b<a||b>total||b-a>total)throw Error('Page range is outside this PDF.');for(let i=a;i<=b;i++)set.add(i-1);}return [...set].sort((a,b)=>a-b);}
async function textFromPdf(f){
 requireFile(f,['pdf'],30*1024*1024);const bytes=await f.arrayBuffer();
 const pages=await new Promise((resolve,reject)=>{let worker,timer,finished=false;const finish=(error,result)=>{if(finished)return;finished=true;clearTimeout(timer);worker?.terminate();error?reject(error):resolve(result);};try{worker=new Worker('/assets/js/pdf-text-worker-v161.js');timer=setTimeout(()=>finish(Error('PDF processing timed out. Try a smaller supported PDF.')),20000);worker.onerror=()=>finish(Error('Local PDF worker failed. Reload and retry.'));worker.onmessageerror=()=>finish(Error('Invalid PDF worker response.'));worker.onmessage=({data})=>{if(!data?.ok)return finish(Error(data?.error||'PDF extraction failed.'));const p=data.pages;if(!Array.isArray(p)||!p.length||p.length>100||p.some(x=>x!==null&&typeof x!=='string')||p.every(x=>x===null)||p.reduce((n,x)=>n+(x?.length||0),0)>250000)return finish(Error('Invalid extraction response.'));finish(null,p);};worker.postMessage(bytes,[bytes]);}catch(e){finish(e);}});
 if(pages.some(x=>x!==null&&/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/u.test(x)))throw Error('Extracted text contains unsupported control characters.');
 const missing=pages.flatMap((x,i)=>x===null?[i+1]:[]);
 return {text:pages.map((x,i)=>'--- Page '+(i+1)+' ---\n'+(x===null?'[No readable selectable text; OCR may be required.]':x)).join('\n\n'),notice:missing.length?' No readable text on page(s): '+missing.join(', ')+'. These pages are marked in the download.':''};
}
async function runLocalTextExport(){if(btn.disabled)return;const f=input.files[0];btn.disabled=true;input.disabled=true;try{say('Reading selectable PDF text locally…');const {text,notice}=await textFromPdf(f);if(slug==='pdf-to-google-docs'){if(!window.WTDOffice)throw Error('DOCX exporter unavailable. Refresh and retry.');const b=await window.WTDOffice.word(text);dl(b,baseName(f)+'-google-docs-ready.docx');say('DOCX created. Review the extracted text, then upload it yourself to Google Drive and open with Google Docs.'+notice,'success');}else{dl(new Blob([text],{type:'text/plain;charset=utf-8'}),baseName(f)+'.txt');say('Text extraction complete. Review reading order and content against the source PDF.'+notice,'success');}}catch(e){say(e.message||'Conversion failed.','error');}finally{input.disabled=false;btn.disabled=!input.files.length;}}

function canvasBlob(c,type,q){return new Promise((res,rej)=>c.toBlob(b=>!b?rej(Error('Could not encode image.')):type&&b.type!==type?rej(Error('Selected output format is not supported by this browser.')):res(b),type,q));}
async function bitmapCanvas(file){requireFile(file,['jpg','jpeg','png','webp','bmp'],MAX_IMAGE);const im=await createImageBitmap(file);let c;try{if(!im.width||!im.height||im.width>12000||im.height>12000||im.width*im.height>MAX_PIXELS)throw Error('Image exceeds browser canvas limits (25 megapixels or 12000 pixels per side). Resize it first.');c=document.createElement('canvas');c.width=im.width;c.height=im.height;const ctx=c.getContext('2d');if(!ctx)throw Error('Could not allocate image canvas.');ctx.drawImage(im,0,0);return c;}catch(e){if(c)c.width=c.height=1;throw e;}finally{im.close();}}
async function imageBytes(file,kind){const c=await bitmapCanvas(file);try{const type=kind||((file.type==='image/png')?'image/png':'image/jpeg');const b=await canvasBlob(c,type,.92);return {bytes:new Uint8Array(await b.arrayBuffer()),type,width:c.width,height:c.height};}finally{c.width=c.height=1;}}
async function createImagePdf(files,accept){const out=await window.WTDImagePdf.convert(files,{extensions:accept,progress:(i,n)=>say('Adding image '+i+' of '+n+'…')});return out.arrayBuffer();}
async function renderPdfPage(d,n,scale){const p=await d.getPage(n);let c;try{const v=p.getViewport({scale});if(!Number.isFinite(v.width)||!Number.isFinite(v.height)||v.width<=0||v.height<=0)throw Error('Invalid PDF page dimensions.');const s=Math.min(1,Math.sqrt(5000000/(v.width*v.height)),12000/v.width,12000/v.height),view=p.getViewport({scale:scale*s});c=document.createElement('canvas');c.width=Math.ceil(view.width);c.height=Math.ceil(view.height);if(!c.width||!c.height||c.width*c.height>5100000||c.width>12000||c.height>12000)throw Error('PDF page exceeds canvas limits.');const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas allocation failed.');await p.render({canvasContext:ctx,viewport:view,background:'#fff'}).promise;return {canvas:c,viewport:view};}catch(e){if(c)c.width=c.height=1;throw e;}finally{p.cleanup();}}
async function zipCanvases(d,type){const Z=await jszip(),zip=new Z();for(let n=1;n<=d.numPages;n++){say('Rendering page '+n+' of '+d.numPages+'…');const r=await renderPdfPage(d,n,1.5);const b=await canvasBlob(r.canvas,type||'image/png');zip.file('page-'+String(n).padStart(3,'0')+'.png',b);r.canvas.width=r.canvas.height=1;}return zip.generateAsync({type:'blob',compression:'DEFLATE'});}
function num(id,min,max){const v=Number($(id)?.value);if(!Number.isFinite(v)||v<min||v>max)throw Error('Enter a value between '+min+' and '+max+'.');return v;}
function setupInput(){if(input&&btn){const upd=()=>{btn.disabled=!input.files.length;};input.addEventListener('change',upd);upd();}}
setupInput();

// PDF page extraction into separate PDFs.
if(slug==='extract-pdf-pages')btn.addEventListener('click',async()=>{try{const f=input.files[0];requireFile(f,['pdf']);const P=await pdfLib(),src=await loadPdfLibDoc(f),ids=parseRanges($('pageRanges').value,src.getPageCount());if(ids.length>50)throw Error('Choose no more than 50 pages at a time.');const Z=await jszip(),zip=new Z();for(let i=0;i<ids.length;i++){say('Creating PDF for page '+(i+1)+' of '+ids.length+'…');const out=await P.PDFDocument.create(),pages=await out.copyPages(src,[ids[i]]);out.addPage(pages[0]);zip.file('page-'+String(ids[i]+1).padStart(3,'0')+'.pdf',await out.save());}dl(await zip.generateAsync({type:'blob',compression:'DEFLATE'}),baseName(f)+'-pages.zip');say('Done. '+ids.length+' individual PDF files were added to the ZIP.');}catch(e){say(e.message||'Extraction failed.');}});

if(slug==='pdf-to-text')btn.addEventListener('click',runLocalTextExport);

if(slug==='merge-pdf-and-images')btn.addEventListener('click',async()=>{if(btn.disabled)return;btn.disabled=true;input.disabled=true;try{const files=[...input.files];if(!files.length||files.length>15)throw Error('Choose 1 to 15 files.');if(files.reduce((s,f)=>s+f.size,0)>80*1024*1024)throw Error('Combined size exceeds 80 MB.');const P=await pdfLib(),out=await P.PDFDocument.create();for(let i=0;i<files.length;i++){const f=files[i],ext=f.name.split('.').pop().toLowerCase();say('Processing '+(i+1)+' of '+files.length+': '+f.name);if(ext==='pdf'){requireFile(f,['pdf']);if(!(await f.slice(0,1024).text()).includes('%PDF-'))throw Error('Invalid PDF header.');const src=await P.PDFDocument.load(await f.arrayBuffer(),{ignoreEncryption:false});const count=src.getPageCount();if(!Number.isSafeInteger(count)||count<1||out.getPageCount()+count>300)throw Error('Use no more than 300 combined pages.');const pages=await out.copyPages(src,src.getPageIndices());pages.forEach(p=>out.addPage(p));}else{if(out.getPageCount()>=300)throw Error('Use no more than 300 combined pages.');requireFile(f,['jpg','jpeg','png','webp'],MAX_IMAGE);const im=await imageBytes(f,f.type==='image/png'?'image/png':'image/jpeg');const emb=im.type==='image/png'?await out.embedPng(im.bytes):await out.embedJpg(im.bytes);const s=Math.min(595/im.width,842/im.height,1),w=im.width*s,h=im.height*s,p=out.addPage([Math.max(200,w+40),Math.max(200,h+40)]);p.drawImage(emb,{x:(p.getWidth()-w)/2,y:(p.getHeight()-h)/2,width:w,height:h});}}if(!out.getPageCount())throw Error('No pages were added.');dl(new Blob([await out.save()],{type:'application/pdf'}), 'merged-pdf-and-images.pdf');say('Merge complete. The selected order was preserved.');}catch(e){say(e.message||'Merge failed.','error');}finally{input.disabled=false;btn.disabled=!input.files.length;}});

// Blank-page detector: candidates are only suggestions; user chooses what to remove.
if(slug==='remove-blank-pdf-pages'){
 let candidates=[];
 input.addEventListener('change',()=>{$('scanTool').disabled=!input.files.length;$('runTool').disabled=true;$('blankCandidates').replaceChildren();});
 $('scanTool').addEventListener('click',async()=>{const f=input.files[0];if(!f)return;const scan=$('scanTool');scan.disabled=true;$('runTool').disabled=true;$('blankCandidates').replaceChildren();candidates=[];let d;try{d=await loadPdfJsDoc(f);for(let n=1;n<=d.numPages;n++){say('Checking page '+n+' of '+d.numPages+'…');const p=await d.getPage(n),tc=await p.getTextContent(),hasText=tc.items.some(x=>(x.str||'').trim());let ink=0;if(!hasText){const r=await renderPdfPage(d,n,.35),ctx=r.canvas.getContext('2d'),data=ctx.getImageData(0,0,r.canvas.width,r.canvas.height).data;for(let i=0;i<data.length;i+=16){const lum=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];if(lum<238)ink++;}ink=ink/(data.length/16);r.canvas.width=r.canvas.height=1;}if(!hasText&&ink<.001)candidates.push(n);p.cleanup();}if(!candidates.length){say('No likely blank pages found. Nothing was changed.');return;}const list=$('blankCandidates');candidates.forEach(n=>{const label=document.createElement('label');label.className='wtd-candidate';const cb=document.createElement('input');cb.type='checkbox';cb.value=n;const span=document.createElement('span');span.textContent='Page '+n+' appears blank. Select to remove.';label.append(cb,span);list.append(label);});$('runTool').disabled=false;say('Review the suggested pages. Nothing has been removed yet.');}catch(e){say(e.message||'Blank-page scan failed.');}finally{if(d)await d.destroy();scan.disabled=false;}});
 $('runTool').addEventListener('click',async()=>{try{const chosen=[...$('blankCandidates').querySelectorAll('input:checked')].map(x=>Number(x.value));if(!chosen.length)throw Error('Select at least one suggested blank page.');const f=input.files[0],d=await loadPdfLibDoc(f);if(chosen.length>=d.getPageCount())throw Error('At least one page must remain.');chosen.sort((a,b)=>b-a).forEach(n=>d.removePage(n-1));dl(new Blob([await d.save()],{type:'application/pdf'}),baseName(f)+'-blank-pages-removed.pdf');say('Created a new PDF without the selected pages. This is not secure redaction or guaranteed forensic data erasure.');}catch(e){say(e.message||'Could not remove pages.');}});
}



// Basic PDF reader.
if(slug==='pdf-reader'){
 let doc=null,page=1,scale=1.2,busy=false;
 const canvas=$('readerCanvas'),ctx=canvas.getContext('2d'),label=$('readerPage');
 const controls=['prevPage','nextPage','zoomOut','zoomIn'];
 function sync(){input.disabled=busy;controls.forEach(id=>$(id).disabled=busy||!doc);if(!busy&&doc){$('prevPage').disabled=page<=1;$('nextPage').disabled=page>=doc.numPages;$('zoomOut').disabled=scale<=.5;$('zoomIn').disabled=scale>=2.5;}}
 function clearCanvas(){canvas.width=canvas.height=1;label.textContent='Page 0 / 0';}
 async function release(){const old=doc;doc=null;if(old)await old.destroy();}
 async function draw(){let p;try{
  p=await doc.getPage(page);const v=p.getViewport({scale});
  if(!Number.isFinite(v.width)||!Number.isFinite(v.height)||v.width<=0||v.height<=0)throw Error('Invalid PDF page dimensions.');
  // Limit backing-store pixels and each axis before allocating the canvas.
  const ratio=Math.min(1,Math.sqrt(4900000/(v.width*v.height)),4095/v.width,4095/v.height);
  const view=ratio<1?p.getViewport({scale:scale*ratio}):v;
  const w=Math.ceil(view.width),h=Math.ceil(view.height);
  if(!Number.isSafeInteger(w)||!Number.isSafeInteger(h)||w<1||h<1||w>4096||h>4096||w*h>5000000)throw Error('PDF page exceeds the browser rendering limit.');
  canvas.width=w;canvas.height=h;
  await p.render({canvasContext:ctx,viewport:view,background:'#fff'}).promise;
  label.textContent='Page '+page+' / '+doc.numPages;
  say(ratio<1?'PDF opened locally. Rendering resolution limited for this large page.':'PDF opened locally in this browser.','success');
 }finally{if(p)try{p.cleanup();}catch(e){}}}
 async function run(action){if(busy)return;busy=true;sync();try{await action();}catch(e){clearCanvas();say(e.message||'Could not render PDF.','error');}finally{busy=false;sync();}}
 input.addEventListener('change',()=>run(async()=>{const file=input.files[0];clearCanvas();await release();if(!file){say('Choose a PDF to read it in your browser.');return;}say('Opening PDF locally…');doc=await loadPdfJsDoc(file);page=1;scale=1.2;await draw();}));
 function navigate(change){if(!doc||busy)return;run(async()=>{change();say('Rendering page…');await draw();});}
 $('prevPage').addEventListener('click',()=>navigate(()=>{page=Math.max(1,page-1);}));
 $('nextPage').addEventListener('click',()=>navigate(()=>{page=Math.min(doc.numPages,page+1);}));
 $('zoomOut').addEventListener('click',()=>navigate(()=>{scale=Math.max(.5,Math.round((scale-.2)*10)/10);}));
 $('zoomIn').addEventListener('click',()=>navigate(()=>{scale=Math.min(2.5,Math.round((scale+.2)*10)/10);}));
 clearCanvas();sync();
}

if(slug==='download-pdf-from-url')btn.addEventListener('click',async()=>{let timer;try{const raw=$('pdfUrl').value.trim();const u=new URL(raw);if(!['http:','https:'].includes(u.protocol)||u.username||u.password)throw Error('Enter a public HTTP or HTTPS URL without embedded credentials.');if(isPrivateOrReservedHost(u.hostname))throw Error('Private, local and reserved network addresses are not accepted.');say('Requesting the PDF from the source website…');const controller=new AbortController();timer=setTimeout(()=>controller.abort(),15000);const r=await fetch(u.href,{mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',redirect:'manual',signal:controller.signal});if(r.type==='opaqueredirect'||(r.status>=300&&r.status<400))throw Error('This URL redirects. For safety, redirects are not followed. Open the source website and copy its final public PDF URL, or download the PDF and upload it directly.');if(!r.ok)throw Error('The source returned HTTP '+r.status+'.');const len=Number(r.headers.get('content-length')||0);if(len>MAX_PDF)throw Error('The PDF exceeds the 30 MB limit.');let b;if(r.body&&r.body.getReader){const reader=r.body.getReader(),chunks=[];let total=0;while(true){const part=await reader.read();if(part.done)break;total+=part.value.byteLength;if(total>MAX_PDF){await reader.cancel();throw Error('The PDF exceeds the 30 MB limit.');}chunks.push(part.value);}b=new Blob(chunks,{type:'application/pdf'});}else{b=await r.blob();if(b.size>MAX_PDF)throw Error('The PDF exceeds the 30 MB limit.');}const head=new Uint8Array(await b.slice(0,5).arrayBuffer());if(String.fromCharCode(...head)!=='%PDF-')throw Error('The URL did not return a PDF file.');const name=decodeURIComponent(u.pathname.split('/').pop()||'download.pdf').replace(/[^a-z0-9._-]/gi,'_');dl(new Blob([b],{type:'application/pdf'}),name.toLowerCase().endsWith('.pdf')?name:name+'.pdf');say('Download complete. If another site blocks cross-origin browser downloads, download the file there and use a PDF upload tool instead.');}catch(e){say(e.name==='AbortError'?'The source did not respond within 15 seconds. Try again or download the PDF from its website.':e.name==='TypeError'?'The source may block cross-origin browser downloads (CORS), or the URL could not be reached.':(e.message||'Could not fetch this PDF.'));}finally{if(timer)clearTimeout(timer);}});

if(slug==='image-compressor'||slug==='image-resizer'){
 const compressor=slug==='image-compressor';
 if(compressor)$('imageQuality').addEventListener('input',()=>{$('qualityValue').textContent=$('imageQuality').value+'%';});
 btn.addEventListener('click',async()=>{
  if(btn.disabled||input.disabled)return;
  const fields=(compressor?['imageFormat','imageQuality','v119TargetRun','v119Target','v119TargetFormat']:['resizeWidth','resizeHeight','keepRatio','resizeFormat','v119ResizePreset']).map($).filter(Boolean);
  const states=fields.map(el=>el.disabled);let c,out;btn.disabled=true;input.disabled=true;fields.forEach(el=>el.disabled=true);
  try{
   const f=input.files[0];requireFile(f,['jpg','jpeg','png','webp'],MAX_IMAGE);
   const type=$(compressor?'imageFormat':'resizeFormat').value;
   if(!['image/png','image/jpeg','image/webp'].includes(type))throw Error('Choose PNG, JPEG or WebP.');
   const quality=compressor?num('imageQuality',30,95)/100:.9;
   let w=compressor?null:num('resizeWidth',1,12000),h=compressor?null:num('resizeHeight',1,12000);
   if(!compressor&&(!Number.isInteger(w)||!Number.isInteger(h)))throw Error('Enter whole pixel dimensions.');
   say(compressor?'Compressing image…':'Resizing image…');
   c=await bitmapCanvas(f);
   if(compressor){w=c.width;h=c.height;}else if($('keepRatio').checked){const ratio=c.width/c.height;if(w/h>ratio)w=Math.max(1,Math.round(h*ratio));else h=Math.max(1,Math.round(w/ratio));}
   if(w*h>MAX_PIXELS)throw Error('Output exceeds 25 megapixels. Choose smaller dimensions.');
   if(w!==c.width||h!==c.height||type==='image/jpeg'){
    out=document.createElement('canvas');out.width=w;out.height=h;const ctx=out.getContext('2d');if(!ctx)throw Error('Could not allocate image canvas.');
    if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h);}ctx.drawImage(c,0,0,w,h);
   }
   const blob=await canvasBlob(out||c,type,quality),ext=type==='image/jpeg'?'jpg':type==='image/webp'?'webp':'png';
   if(compressor&&blob.size>=f.size){say('No size reduction: this output would be '+Math.round((blob.size/f.size-1)*100)+'% larger than the original. Lower the quality or choose another format. Your original file has not been changed.','error');return;}
   dl(blob,baseName(f)+(compressor?'-compressed.':'-resized.')+ext);
   say(compressor?'Compressed to '+blob.size.toLocaleString()+' bytes. '+Math.round((1-blob.size/f.size)*100)+'% smaller.':'Resized from '+c.width+' × '+c.height+' to '+w+' × '+h+' pixels.','success');
  }catch(e){say(e.message||'Image conversion failed.','error');}finally{if(out)out.width=out.height=1;if(c)c.width=c.height=1;fields.forEach((el,i)=>el.disabled=states[i]);input.disabled=false;btn.disabled=!input.files.length;}
 });
}

// XLSX first-sheet preview: preserve physical row/column positions and literal values.
if(slug==='excel-to-jpg')btn.addEventListener('click',async()=>{
 if(btn.disabled)return;let canvas;btn.disabled=true;input.disabled=true;
 try{
  const f=input.files[0];requireFile(f,['xlsx'],20*1024*1024);
  const NS='http://schemas.openxmlformats.org/spreadsheetml/2006/main',REL='http://schemas.openxmlformats.org/package/2006/relationships',RID='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
  const Z=await jszip(),z=await Z.loadAsync(f);
  const parts=Object.values(z.files);if(parts.length>2500)throw Error('Workbook has too many archive entries.');let expanded=0;for(const part of parts){if(part.unsafeOriginalName&&part.unsafeOriginalName!==part.name)throw Error('Invalid workbook archive path.');if(part.dir)continue;const size=part._data?.uncompressedSize;if(!Number.isSafeInteger(size)||size<0||size>32*1024*1024||(expanded+=size)>100*1024*1024)throw Error('Workbook archive exceeds the expanded size limit.');}
  async function readXml(path){const part=z.file(path);if(!part)throw Error('Workbook part not found: '+path);if(!Number.isSafeInteger(part._data?.uncompressedSize)||part._data.uncompressedSize<0||part._data.uncompressedSize>20*1024*1024)throw Error('Workbook XML exceeds the browser preview limit.');const bytes=await part.async('uint8array');if(bytes.length>20*1024*1024)throw Error('Workbook XML exceeds the browser preview limit.');const text=new TextDecoder('utf-8',{fatal:true}).decode(bytes);if(/<!DOCTYPE|<!ENTITY/i.test(text))throw Error('Unsupported workbook XML declarations.');const xml=new DOMParser().parseFromString(text,'application/xml');if(xml.querySelector('parsererror'))throw Error('Invalid workbook XML.');return xml;}
  const wb=await readXml('xl/workbook.xml'),rd=await readXml('xl/_rels/workbook.xml.rels'),sheet=wb.getElementsByTagNameNS(NS,'sheet')[0];if(!sheet)throw Error('No worksheet found.');
  const rid=sheet.getAttributeNS(RID,'id'),rel=[...rd.getElementsByTagNameNS(REL,'Relationship')].find(x=>x.getAttribute('Id')===rid),target=rel?.getAttribute('Target');
  if(!target||rel.getAttribute('TargetMode')==='External'||!rel.getAttribute('Type')?.endsWith('/worksheet'))throw Error('First sheet is not a supported local worksheet.');
  const path=target.startsWith('/')?target.slice(1):'xl/'+target.replace(/^\.\//,'');if(!/^xl\/worksheets\/[\w.-]+\.xml$/.test(path))throw Error('Unsupported worksheet path.');
  const richText=el=>el?[...el.getElementsByTagNameNS(NS,'t')].filter(t=>!(t.parentElement?.namespaceURI===NS&&t.parentElement?.localName==='rPh')).map(t=>t.textContent).join(''):'';
  let shared=[];if(z.file('xl/sharedStrings.xml'))shared=[...(await readXml('xl/sharedStrings.xml')).getElementsByTagNameNS(NS,'si')].map(richText);
  const sd=await readXml(path),data=sd.getElementsByTagNameNS(NS,'sheetData')[0];if(!data)throw Error('No worksheet data found.');
  const grid=Array.from({length:100},()=>Array(12).fill(''));let maxRow=0,maxCol=0,nextRow=1,truncated=false,clipped=false,previewChars=0;const seenRows=new Set(),seenCells=new Set();
  for(const row of data.getElementsByTagNameNS(NS,'row')){
   const rowNum=Number(row.getAttribute('r')||nextRow);nextRow=rowNum+1;if(!Number.isSafeInteger(rowNum)||rowNum<1||seenRows.has(rowNum))throw Error('Invalid or duplicate worksheet row number.');seenRows.add(rowNum);
   if(rowNum>100){truncated=true;continue;}let nextCol=1;
   for(const c of row.getElementsByTagNameNS(NS,'c')){
    const ref=c.getAttribute('r'),m=ref?.match(/^([A-Z]{1,3})([1-9]\d*)$/);if(ref&&!m)throw Error('Invalid worksheet cell reference.');
    let col=nextCol;if(m){col=0;for(const ch of m[1])col=col*26+ch.charCodeAt(0)-64;if(Number(m[2])!==rowNum)throw Error('Cell reference does not match its row.');}nextCol=col+1;
    if(col>12){truncated=true;continue;}const key=rowNum+':'+col;if(seenCells.has(key))throw Error('Duplicate worksheet cell.');seenCells.add(key);const v=c.getElementsByTagNameNS(NS,'v')[0]?.textContent??'',t=c.getAttribute('t');let value=v;
    if(t==='inlineStr')value=richText(c.getElementsByTagNameNS(NS,'is')[0]);
    if(t==='s'){if(!/^\d+$/.test(v)||Number(v)>=shared.length)throw Error('Invalid shared string index.');value=shared[Number(v)];}
    if(t==='b'){if(!['0','1'].includes(v))throw Error('Invalid Boolean cell.');value=v==='1'?'TRUE':'FALSE';}else if(!value&&c.getElementsByTagNameNS(NS,'f').length)value='[uncached formula]';
    previewChars+=value.length;if(value.length>32767||previewChars>500000)throw Error('Workbook text exceeds the preview limit.');grid[rowNum-1][col-1]=value;maxRow=Math.max(maxRow,rowNum);maxCol=Math.max(maxCol,col);
   }
  }
  if(!maxRow||!maxCol)throw Error('No cells found in the first 100 rows and 12 columns.');
  const cw=150,rh=34;canvas=document.createElement('canvas');canvas.width=maxCol*cw;canvas.height=maxRow*rh;const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.font='14px Arial';
  for(let y=0;y<maxRow;y++)for(let x=0;x<maxCol;x++){ctx.strokeStyle='#cbd5e1';ctx.strokeRect(x*cw,y*rh,cw,rh);ctx.fillStyle='#172033';let label=grid[y][x].replace(/[\r\n\t]/g,' ');if(label.length>200){label=Array.from(label).slice(0,200).join('')+'…';clipped=true;}if(ctx.measureText(label).width>cw-14){const chars=Array.from(label);while(chars.length&&ctx.measureText(chars.join('')+'…').width>cw-14)chars.pop();label=chars.join('')+'…';clipped=true;}ctx.save();ctx.beginPath();ctx.rect(x*cw+1,y*rh+1,cw-2,rh-2);ctx.clip();ctx.fillText(label,x*cw+7,y*rh+22);ctx.restore();}
  const blob=await canvasBlob(canvas,'image/jpeg',.9);if(blob.type!=='image/jpeg')throw Error('JPEG encoding failed.');dl(blob,baseName(f)+'-sheet-preview.jpg');say('Exported the first worksheet as a basic table image. '+(truncated?'Cells beyond row 100 or column L were omitted. ':'')+(clipped?'Long cell text was shortened with ellipses. ':'')+'Only stored cell values are shown; formulas are not recalculated. Charts, styling and merged cells are not reproduced.');
 }catch(e){say(e.message||'Could not export worksheet.','error');}finally{if(canvas)canvas.width=canvas.height=1;input.disabled=false;btn.disabled=!input.files.length;}
});

if(slug==='pdf-to-google-docs')btn.addEventListener('click',runLocalTextExport);

if(slug==='pdf-signature-validator')btn.addEventListener('click',async()=>{try{const f=input.files[0],d=await loadPdfLibDoc(f),fields=d.getForm().getFields(),found=fields.filter(x=>typeof PDFLib.PDFSignature==='function' && x instanceof PDFLib.PDFSignature);const lines=['PDF signature field inspection','File: '+f.name,'Pages: '+d.getPageCount(),'Form fields: '+fields.length,'Signature form fields: '+found.length,'',...found.map(x=>'- '+x.getName()+' ('+x.constructor.name+')'),'','LIMITATION: This report does not cryptographically validate a digital signature, certificate chain, signer identity, timestamp or revocation status. A PDF can contain signature bytes without being trusted.'];$('signatureReport').textContent=lines.join('\n');dl(new Blob([lines.join('\n')],{type:'text/plain;charset=utf-8'}),baseName(f)+'-signature-inspection.txt');say(found.length?'Signature form field(s) detected. Cryptographic validity was not checked.':'No signature form fields detected by this basic inspector. Cryptographic validity was not checked.');}catch(e){say(e.message||'Inspection failed.');}});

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
    if (!count || count > 2500 || start + length !== end) fail();
    var pos = start, total = 0, names = new Set(), ranges = [];
    var decoder = new TextDecoder('utf-8', {fatal:true});
    for (var i = 0; i < count; i++) {
      if (pos + 46 > end || u32(pos) !== 0x02014b50) fail();
      var flags = u16(pos + 8), method = u16(pos + 10), compressed = u32(pos + 20), expanded = u32(pos + 24);
      var nameLen = u16(pos + 28), extraLen = u16(pos + 30), commentLen = u16(pos + 32), local = u32(pos + 42);
      var next = pos + 46 + nameLen + extraLen + commentLen;
      if (!nameLen || next > end || u16(pos + 34) || flags & 0x2041 || (method !== 0 && method !== 8)) fail();
      if (compressed === 0xffffffff || expanded === 0xffffffff || local === 0xffffffff || (method === 0 && compressed !== expanded)) fail();
      if (expanded > 32 * 1024 * 1024) throw new Error('A DOCX archive entry exceeds the 32 MB browser safety limit.');
      total += expanded;
      if (total > 100 * 1024 * 1024) throw new Error('DOCX expanded size exceeds the 100 MB browser safety limit. Reduce embedded images or split the document.');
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

if(slug==='delete-pages-from-word')btn.addEventListener('click',async()=>{btn.disabled=true;input.disabled=true;try{
 const f=input.files[0];requireFile(f,['docx'],30*1024*1024);const bytes=inspectDocxArchive(await f.arrayBuffer());const Z=await jszip(),z=await Z.loadAsync(bytes),part=z.file('word/document.xml');
 if(!part||!z.file('[Content_Types].xml')||!z.file('_rels/.rels'))throw Error('This file does not contain a standard DOCX document body.');
 if(!Number.isSafeInteger(part._data?.uncompressedSize)||part._data.uncompressedSize<0||part._data.uncompressedSize>20*1024*1024)throw Error('Document exceeds the browser processing limit.');
 const xml=await part.async('string');if(xml.length>20*1024*1024)throw Error('Document XML exceeds the browser processing limit.');const x=new DOMParser().parseFromString(xml,'application/xml'),ns='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 if(x.querySelector('parsererror')||x.documentElement.namespaceURI!==ns||x.documentElement.localName!=='document'||!x.getElementsByTagNameNS(ns,'body').length)throw Error('Invalid Word document XML.');
 const breaks=[...x.getElementsByTagNameNS(ns,'br')].filter(e=>e.getAttributeNS(ns,'type')==='page');
 const rendered=[...x.getElementsByTagNameNS(ns,'lastRenderedPageBreak')];
 if(!breaks.length&&!rendered.length)throw Error('No explicit page-break markers were found. Automatic page overflow cannot be removed reliably.');
 [...breaks,...rendered].forEach(e=>e.remove());z.file('word/document.xml',new XMLSerializer().serializeToString(x));
 const blob=await z.generateAsync({type:'blob',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document',compression:'DEFLATE'});dl(blob,baseName(f)+'-manual-page-breaks-removed.docx');say('Removed '+breaks.length+' manual page break(s) and '+rendered.length+' cached rendered marker(s). Word may repaginate the document when opened.');
 }catch(e){say(e.message||'Could not update this DOCX.','error');}finally{input.disabled=false;btn.disabled=!input.files.length;}});

// Landing page operations.
if(slug==='jpg-to-pdf'||slug==='png-to-pdf')btn.addEventListener('click',async()=>{if(btn.disabled)return;btn.disabled=true;input.disabled=true;try{const ext=slug==='jpg-to-pdf'?['jpg','jpeg']:['png'],bytes=await createImagePdf([...input.files],ext);dl(new Blob([bytes],{type:'application/pdf'}),slug+'.pdf');say('Created a PDF with one image per page.');}catch(e){say(e.message||'Conversion failed.');}finally{input.disabled=false;btn.disabled=!input.files.length;}});
if(slug==='pdf-to-png')btn.addEventListener('click',async()=>{let d;try{const f=input.files[0];d=await loadPdfJsDoc(f);if(d.numPages>50)throw Error('Maximum 50 pages for PNG export.');const b=await zipCanvases(d,'image/png');dl(b,baseName(f)+'-png-pages.zip');say('PNG export complete.');}catch(e){say(e.message||'PNG export failed.');}finally{if(d)await d.destroy();}});
if(slug.startsWith('compress-pdf-to-'))btn.addEventListener('click',async()=>{if(btn.disabled)return;let d,activeCanvas;const field=$('targetKB');btn.disabled=true;input.disabled=true;if(field)field.disabled=true;try{const f=input.files[0];requireFile(f,['pdf']);const target=(slug==='compress-pdf-to-size'?num('targetKB',10,20000):Number((slug.match(/(100|200|500)kb$/i)||[])[1]))*1024;if(f.size<=target){say('Your original file already meets the target. No compression is needed.');return;}d=await loadPdfJsDoc(f);if(d.numPages>15)throw Error('Maximum 15 pages for this target-size workflow.');const P=await pdfLib();const trials=[{scale:.85,quality:.58},{scale:.68,quality:.44},{scale:.52,quality:.32}];let best=null;for(let ti=0;ti<trials.length;ti++){const trial=trials[ti],out=await P.PDFDocument.create();for(let n=1;n<=d.numPages;n++){say('Compression pass '+(ti+1)+' of '+trials.length+', page '+n+' of '+d.numPages+'…');const r=await renderPdfPage(d,n,trial.scale);activeCanvas=r.canvas;const blob=await canvasBlob(r.canvas,'image/jpeg',trial.quality),bytes=new Uint8Array(await blob.arrayBuffer());r.canvas.width=r.canvas.height=1;activeCanvas=null;const img=await out.embedJpg(bytes),srcPage=await d.getPage(n),vp=srcPage.getViewport({scale:1});srcPage.cleanup();const page=out.addPage([vp.width,vp.height]);page.drawImage(img,{x:0,y:0,width:vp.width,height:vp.height});r.canvas.width=r.canvas.height=1;}const bytes=await out.save();if(!best||bytes.length<best.length)best=bytes;if(bytes.length<=target)break;}if(!best||best.length>=f.size)throw Error('Compression did not produce a smaller file. Keep the original.');const blob=new Blob([best],{type:'application/pdf'});dl(blob,baseName(f)+'-'+Math.round(target/1024)+'kb-best-effort.pdf');say('Output size: '+blob.size.toLocaleString()+' bytes. Target: '+target.toLocaleString()+' bytes. '+(blob.size<=target?'Target reached.':'Target not reached after 3 compression passes.')+' This output is raster-based and loses selectable text, links, annotations and form fields.');}catch(e){say(e.message||'Compression failed.','error');}finally{if(activeCanvas)activeCanvas.width=activeCanvas.height=1;if(d){try{await d.destroy();}catch(_){}}input.disabled=false;if(field)field.disabled=false;btn.disabled=!input.files.length;}});
if(slug==='highlight-pdf')btn.addEventListener('click',async()=>{try{const f=input.files[0],d=await loadPdfLibDoc(f),page=num('pageNumber',1,d.getPageCount()),p=d.getPage(page-1),b=p.getCropBox(),x=num('left',0,99)/100*b.width,y=num('top',0,99)/100*b.height,w=num('width',1,100)/100*b.width,h=num('height',1,100)/100*b.height;if(x+w>b.width||y+h>b.height)throw Error('Highlight area must stay within the page.');p.drawRectangle({x:b.x+x,y:b.y+b.height-y-h,width:w,height:h,color:PDFLib.rgb(1,.88,.1),opacity:.32,borderColor:PDFLib.rgb(.85,.62,.05),borderWidth:.5});dl(new Blob([await d.save()],{type:'application/pdf'}),baseName(f)+'-highlighted.pdf');say('Added a translucent rectangular highlight.');}catch(e){say(e.message||'Could not add highlight.');}});
if(slug==='insert-image-into-pdf'){const syncInsert=()=>{btn.disabled=!(input.files.length&&$('imageFile').files.length);};input.addEventListener('change',syncInsert);$('imageFile').addEventListener('change',syncInsert);btn.addEventListener('click',async()=>{try{const f=input.files[0],imf=$('imageFile').files[0];requireFile(imf,['jpg','jpeg','png'],15*1024*1024);const d=await loadPdfLibDoc(f),n=num('pageNumber',1,d.getPageCount()),p=d.getPage(n-1),box=p.getCropBox(),im=await imageBytes(imf,imf.type==='image/png'?'image/png':'image/jpeg'),emb=im.type==='image/png'?await d.embedPng(im.bytes):await d.embedJpg(im.bytes),left=num('left',0,99)/100*box.width,top=num('top',0,99)/100*box.height,w=num('width',1,100)/100*box.width,h=w*im.height/im.width;if(left+w>box.width||top+h>box.height)throw Error('Image placement must stay within the page. Reduce its width or change its position.');p.drawImage(emb,{x:box.x+left,y:box.y+box.height-top-h,width:w,height:h});dl(new Blob([await d.save()],{type:'application/pdf'}),baseName(f)+'-with-image.pdf');say('Image inserted on page '+n+'.');}catch(e){say(e.message||'Could not insert image.');}});}
if(slug==='add-text-to-pdf')btn.addEventListener('click',async()=>{try{const f=input.files[0],text=$('overlayText').value.trim();if(!text||text.length>120)throw Error('Enter 1 to 120 characters.');if(/[^\x20-\x7e\u00a0-\u00ff]/.test(text))throw Error('This tool currently supports basic Latin characters only.');const d=await loadPdfLibDoc(f),n=num('pageNumber',1,d.getPageCount()),p=d.getPage(n-1),box=p.getCropBox(),font=await d.embedFont(PDFLib.StandardFonts.Helvetica),size=num('fontSize',8,72),x=box.x+num('left',0,99)/100*box.width,y=box.y+box.height-num('top',0,99)/100*box.height-size;if(x+font.widthOfTextAtSize(text,size)>box.x+box.width||y<box.y)throw Error('Text does not fit at this position. Adjust the size or location.');p.drawText(text,{x,y,size,font,color:PDFLib.rgb(.08,.12,.2)});dl(new Blob([await d.save()],{type:'application/pdf'}),baseName(f)+'-text-added.pdf');say('Text overlay added to page '+n+'.');}catch(e){say(e.message||'Could not add text.');}});

})();
