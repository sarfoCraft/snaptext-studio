/* Local static PDF page editing interface. */
(function(){'use strict';
 const $=id=>document.getElementById(id),order=$('pages'),input=$('pdfFile')||$('toolFile'),button=$('runTool'),status=$('toolStatus');
 if(!input||!button||!status)return;
 const fields=order?[order]:[$('afterPage'),$('blankCount')];let busy=false;
 const say=(msg,kind='')=>{status.textContent=msg;status.className='tool-status'+(kind?' '+kind:'');};
 const reset=()=>{button.disabled=busy||!input.files.length;say(input.files.length?input.files[0].name:'Choose a PDF to begin.');};
 input.addEventListener('change',reset);fields.forEach(f=>f.addEventListener('input',()=>{if(!busy)reset();}));reset();
 button.addEventListener('click',async()=>{
  if(busy||!input.files.length)return;
  const f=input.files[0];if(!/\.pdf$/i.test(f.name)||!f.size||f.size>30*1024*1024){say('Choose a non-empty PDF up to 30 MB.','error');return;}
  const mode=order?'reorder':'blank',ranges=order?.value,after=order?null:Number(fields[0].value),count=order?null:Number(fields[1].value);
  if(!order&&(!fields[0].value.trim()||!fields[1].value.trim()||!Number.isInteger(after)||after<0||!Number.isInteger(count)||count<1||count>20)){say('Enter a whole insertion position and 1 to 20 blank pages.','error');return;}
  if(order&&(!ranges.trim()||ranges.length>2000)){say('Enter every page number once (up to 2,000 characters).','error');return;}
  busy=true;[input,button,...fields].forEach(f=>f.disabled=true);say('Processing PDF…');
  try{
   const bytes=await f.arrayBuffer();
   const result=await new Promise((resolve,reject)=>{let worker,timer,settled=false;const finish=(err,value)=>{if(settled)return;settled=true;clearTimeout(timer);worker?.terminate();err?reject(err):resolve(value);};
    try{worker=new Worker('/assets/js/pdf-page-edit-worker-v163.js');timer=setTimeout(()=>finish(Error('PDF processing timed out. Try a smaller supported file.')),25000);
     worker.onmessage=({data})=>{if(!data?.ok)return finish(Error(data?.error||'PDF processing failed.'));if(!(data.bytes instanceof ArrayBuffer)||data.bytes.byteLength<8||data.bytes.byteLength>60*1024*1024||new TextDecoder().decode(data.bytes.slice(0,5))!=='%PDF-')return finish(Error('Invalid PDF output.'));finish(null,data.bytes);};
     worker.onerror=()=>finish(Error('Local PDF worker failed. Reload and retry.'));worker.onmessageerror=()=>finish(Error('Invalid worker response.'));worker.postMessage({bytes,mode,ranges,after,count},[bytes]);
    }catch(e){finish(e);}
   });
   const stem=f.name.replace(/\.pdf$/i,'').replace(/[^\p{L}\p{N}._-]/gu,'_').slice(0,100)||'document',url=URL.createObjectURL(new Blob([result],{type:'application/pdf'})),a=document.createElement('a');a.href=url;a.download=stem+(order?'-reordered.pdf':'-blank-pages-added.pdf');document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
   say('Created a static PDF copy. Review the result before sharing. Interactive features are not preserved.','success');
  }catch(e){say(e.message||'PDF processing failed.','error');}finally{busy=false;[input,...fields].forEach(f=>f.disabled=false);button.disabled=!input.files.length;}
 });
})();
