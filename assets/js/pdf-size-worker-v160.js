/* Local PDF page box inspection; no third-party library. */
'use strict';
importScripts('../wordtopdf-engine/core.js?v=20261207-v1060');
self.onmessage=async event=>{
  try {
    const bytes=event.data;
    if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>30*1024*1024)throw Error('Choose a PDF up to 30 MB.');
    const doc=await self.WordToPDFEngine.parse(bytes,{maxBytes:30*1024*1024,maxPages:150,maxObjects:30000,maxDecodedBytes:64*1024*1024,maxStreamBytes:16*1024*1024});
    if(!doc.pages.length)throw Error('No pages found.');
    self.postMessage({ok:true,pages:doc.pageSizes()});
  }catch(err){self.postMessage({ok:false,error:String(err?.message||'Unable to inspect this PDF.').slice(0,300)});}
};
