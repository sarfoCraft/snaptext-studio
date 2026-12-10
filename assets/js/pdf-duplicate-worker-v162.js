/* Local static PDF page duplication. */
'use strict';
importScripts('../wordtopdf-engine/core.js?v=20261207-v1062');
self.onmessage=async ({data})=>{
 try{
  const {bytes,ranges,after}=data||{};
  if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>30*1024*1024)throw Error('Choose a PDF up to 30 MB.');
  const out=await self.WordToPDFEngine.duplicatePages(bytes,ranges,after,{maxBytes:30*1024*1024,maxPages:150,maxObjects:30000,maxDecodedBytes:64*1024*1024,maxStreamBytes:16*1024*1024});
  if(out.byteLength>60*1024*1024)throw Error('Output exceeds the 60 MB limit.');
  const buffer=out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);self.postMessage({ok:true,bytes:buffer},[buffer]);
 }catch(err){self.postMessage({ok:false,error:String(err?.message||'Unable to duplicate this PDF.').slice(0,300)});}
};
