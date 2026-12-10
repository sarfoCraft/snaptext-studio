/* Local static PDF reorder and blank-page insertion. */
'use strict';
importScripts('../wordtopdf-engine/core.js?v=20261207-v1063');
self.onmessage=async ({data})=>{
 try{
  const {bytes,mode,ranges,after,count}=data||{};
  if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>30*1024*1024)throw Error('Choose a non-empty PDF up to 30 MB.');
  const opts={maxBytes:30*1024*1024,maxPages:150,maxObjects:30000,maxDecodedBytes:64*1024*1024,maxStreamBytes:16*1024*1024};
  const e=self.WordToPDFEngine;
  let out;if(mode==='reorder')out=await e.reorderPages(bytes,ranges,opts);else if(mode==='blank')out=await e.insertBlankPages(bytes,after,count,opts);else throw Error('Invalid operation.');
  if(out.byteLength>60*1024*1024)throw Error('Output exceeds the 60 MB limit.');
  const buffer=out.buffer.slice(out.byteOffset,out.byteOffset+out.byteLength);self.postMessage({ok:true,bytes:buffer},[buffer]);
 }catch(e){self.postMessage({ok:false,error:String(e?.message||'PDF operation failed.').slice(0,300)});}
};
