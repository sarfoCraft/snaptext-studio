/* Bounded selectable-text extraction using the existing first-party parser. */
'use strict';
importScripts('../wordtopdf-engine/core.js?v=20261207-v1060');
self.onmessage=async ({data:bytes})=>{
 try{
  if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>30*1024*1024)throw Error('Choose a non-empty PDF up to 30 MB.');
  const doc=await self.WordToPDFEngine.parse(bytes,{maxBytes:30*1024*1024,maxPages:100,maxObjects:30000,maxDecodedBytes:32*1024*1024,maxStreamBytes:8*1024*1024});
  const pages=await doc.extractText({maxPages:100});let count=0;
  if(!pages.length)throw Error('No pages found.');
  const result=pages.map(p=>{const text=p.text.replace(/\r\n?/g,'\n').trim();count+=text.length;if(count>250000||text.includes('\0'))throw Error('Extracted text exceeds the supported size or contains unsupported characters.');return /[\p{L}\p{N}]/u.test(text)?text:null;});
  if(result.every(x=>x===null))throw Error('No readable selectable text found. Scanned PDFs require OCR first.');
  self.postMessage({ok:true,pages:result});
 }catch(e){self.postMessage({ok:false,error:String(e?.message||'Unable to read this PDF.').slice(0,300)});}
};
