/* WordToPDF dependency loader — pinned sources, timeout and retry. */
(function(root){
 'use strict';
 const pending=new Map();
 function alternatives(url){
  if(url.startsWith('https://unpkg.com/'))return [url,url.replace('https://unpkg.com/','https://cdn.jsdelivr.net/npm/')];
  if(url.startsWith('https://cdn.jsdelivr.net/npm/'))return [url,url.replace('https://cdn.jsdelivr.net/npm/','https://unpkg.com/')];
  const m=url.match(/^https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/([^/]+)\/([^/]+)\/(.+)$/);
  if(m){const names={'pdf.js':'pdfjs-dist','cropperjs':'cropperjs','html2canvas':'html2canvas','qrcodejs':'qrcodejs'};const prefix={'pdf.js':'build/','cropperjs':'dist/','html2canvas':'dist/','qrcodejs':''};if(names[m[1]])return [url,'https://cdn.jsdelivr.net/npm/'+names[m[1]]+'@'+m[2]+'/'+prefix[m[1]]+m[3]];}
  return [url];
 }
 function attempt(name,url){return new Promise((resolve,reject)=>{
  const s=document.createElement('script');let settled=false;let timer;
  function finish(error){if(settled)return;settled=true;clearTimeout(timer);s.onload=s.onerror=null;if(error){s.remove();reject(error);}else resolve(root[name]);}
  s.async=true;s.src=url;s.crossOrigin='anonymous';s.referrerPolicy='no-referrer';
  s.onload=()=>finish(root[name]?null:Error(name+' did not initialize.'));
  s.onerror=()=>finish(Error('Could not load '+name));
  timer=setTimeout(()=>finish(Error('Timed out loading '+name)),12000);
  document.head.appendChild(s);
 });}
 function load(name,url){if(root[name])return Promise.resolve(root[name]);if(pending.has(name))return pending.get(name);
  const p=(async()=>{for(const source of alternatives(url)){try{return await attempt(name,source);}catch(e){if(root[name])return root[name];}}throw Error('Could not load '+name+'. Check your connection or reload the page and retry. Your file was not uploaded.');})();
  pending.set(name,p);p.then(()=>pending.delete(name),()=>pending.delete(name));return p;
 }
 root.WordToPDFLibraries={load};
})(window);
