/* Local selectable-text invoice PDF extraction. No remote libraries. */
'use strict';
importScripts('../wordtopdf-engine/core.js?v=20261206-v1052');
self.onmessage=async event=>{
  try {
    const bytes=event.data;
    if(!(bytes instanceof ArrayBuffer)||!bytes.byteLength||bytes.byteLength>10*1024*1024)throw Error('Choose a PDF up to 10 MB.');
    const limits={maxBytes:10*1024*1024,maxPages:20,maxObjects:12000,maxDecodedBytes:32*1024*1024,maxStreamBytes:8*1024*1024};
    const doc=await self.WordToPDFEngine.parse(bytes,limits);
    const pages=await doc.extractText({maxPages:20});
    const text=pages.map(p=>p.text).join('\n\n').trim();
    if(!text||!/[\p{L}\p{N}]/u.test(text))throw Error('No readable selectable text found. Scanned invoices require OCR first.');
    if(text.length>50000||text.includes('\0'))throw Error('Extracted text is too large or contains unsupported characters. Copy a smaller readable section instead.');
    const unreadable=pages.filter(p=>!/[\p{L}\p{N}]/u.test(p.text)).length;
    self.postMessage({ok:true,text,pages:pages.length,unreadable});
  } catch(err) {self.postMessage({ok:false,error:String(err?.message||'Unable to read this PDF.').slice(0,300)});}
};
