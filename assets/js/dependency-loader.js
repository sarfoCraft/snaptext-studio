/* WordToPDF dependency loader — pinned CDN sources, ESM support, timeout and retry. */
(function(root){
 'use strict';
 const pending=new Map();
 const PDFJS_VERSION='6.5.438';
 function alternatives(url){
  if(url.startsWith('https://unpkg.com/'))return [url,url.replace('https://unpkg.com/','https://cdn.jsdelivr.net/npm/')];
  if(url.startsWith('https://cdn.jsdelivr.net/npm/'))return [url,url.replace('https://cdn.jsdelivr.net/npm/','https://unpkg.com/')];
  const m=url.match(/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/([^/]+)\/([^/]+)\/(.+)$/);
  if(m){const names={'pdf.js':'pdfjs-dist','cropperjs':'cropperjs','html2canvas':'html2canvas','qrcodejs':'qrcodejs'};const prefix={'pdf.js':'build/','cropperjs':'dist/','html2canvas':'dist/','qrcodejs':''};if(names[m[1]])return [url,'https://cdn.jsdelivr.net/npm/'+names[m[1]]+'@'+m[2]+'/'+prefix[m[1]]+m[3]];}
  return [url];
 }
 function withTimeout(promise,name){
  let timer;
  return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timed out loading '+name)),15000);})]).finally(()=>clearTimeout(timer));
 }
 async function attempt(name,url){
  if(name==='pdfjsLib'){
   const lib=await withTimeout(import(url),name);
   if(!lib||typeof lib.getDocument!=='function'||!lib.GlobalWorkerOptions)throw Error('PDF.js ESM module did not expose the expected API.');
   const workerUrl=url.replace(/pdf\.mjs(?:\?.*)?$/,'pdf.worker.mjs');
   if(!workerUrl.endsWith('pdf.worker.mjs'))throw Error('Could not resolve the matching PDF.js module worker.');
   lib.GlobalWorkerOptions.workerSrc=workerUrl;
   root[name]=lib;
   return lib;
  }
  return withTimeout(new Promise((resolve,reject)=>{
   const s=document.createElement('script');let settled=false;
   function finish(error){if(settled)return;settled=true;s.onload=s.onerror=null;if(error){s.remove();reject(error);}else resolve(root[name]);}
   s.async=true;s.src=url;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';
   s.onload=()=>finish(root[name]?null:Error(name+' did not initialize.'));
   s.onerror=()=>finish(Error('Could not load '+name));
   document.head.appendChild(s);
  }),name);
 }
 function load(name,url){
  if(root[name])return Promise.resolve(root[name]);
  if(pending.has(name))return pending.get(name);
  const p=(async()=>{let last;for(const source of alternatives(url)){try{return await attempt(name,source);}catch(e){last=e;if(root[name])return root[name];}}throw Error('Could not load '+name+'. Check your connection or reload the page and retry. '+(last&&last.message?last.message:''));})();
  pending.set(name,p);p.then(()=>pending.delete(name),()=>pending.delete(name));return p;
 }
 root.WordToPDFLibraries={load,versions:Object.freeze({pdfjs:PDFJS_VERSION,mammoth:'1.13.1'})};
})(window);
