(()=>{
'use strict';
const $=id=>document.getElementById(id);
const number=(s)=>{if(!String(s).trim()||!Number.isFinite(Number(s)))throw Error('Enter a valid number.');return Number(s);};
const format=n=>{if(!Number.isFinite(n))throw Error('Result is outside the supported range.');return String(Number(n.toPrecision(12)));};
const decode=bytes=>new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(Uint8Array.from(bytes));
function convert(slug,mode,input,base){
 if(input.length>200000)throw Error('Use at most 200,000 input characters.');
 if(slug==='text-to-binary-converter'||slug==='hex-to-text-converter'){
  const binary=slug==='text-to-binary-converter',radix=binary?2:16,width=binary?8:2;
  if(mode==='encode')return Array.from(new TextEncoder().encode(input),b=>b.toString(radix).padStart(width,'0')).join(' ');
  const t=input.replace(/\s/g,'');if(!(binary?/^[01]*$/:/^[0-9a-f]*$/i).test(t)||t.length%width)throw Error('Enter complete '+width+'-character '+(binary?'binary':'hexadecimal')+' bytes.');
  return decode(t.match(new RegExp('.{'+width+'}','g'))?.map(x=>parseInt(x,radix))||[]);
 }
 if(slug==='rgb-to-hex-converter'){
  if(mode==='encode'){const m=input.trim().match(/^(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})$/);if(!m||m.slice(1).some(v=>Number(v)>255))throw Error('Enter three comma-separated integers from 0 to 255.');return '#'+m.slice(1).map(v=>Number(v).toString(16).padStart(2,'0')).join('').toUpperCase();}
  let t=input.trim().replace(/^#/,'');if(/^[0-9a-f]{3}$/i.test(t))t=t.replace(/./g,c=>c+c);if(!/^[0-9a-f]{6}$/i.test(t))throw Error('Enter a 3- or 6-digit HEX color.');return t.match(/../g).map(x=>parseInt(x,16)).join(', ');
 }
 if(slug==='unix-timestamp-converter'){
  if(mode==='date'){const t=input.trim();if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d{1,3})?Z$/.test(t))throw Error('Enter a UTC ISO date, for example 1970-01-01T00:00:00Z.');const d=new Date(t);if(!Number.isFinite(+d)||d.toISOString().slice(0,19)!==t.slice(0,19))throw Error('Invalid UTC date.');return 'Seconds: '+(+d/1000).toFixed(3).replace(/\.?0+$/, '')+'\nMilliseconds: '+String(+d);}
  if(!/^-?\d+$/.test(input.trim()))throw Error('Enter a whole-number timestamp.');const n=number(input),ms=mode==='seconds'?n*1000:n;if(!Number.isSafeInteger(ms)||Math.abs(ms)>8640000000000000)throw Error('Timestamp outside the supported date range.');return new Date(ms).toISOString();
 }
 const n=number(input),b=number(base);if(b<=0)throw Error('The reference value must be greater than zero.');
 if(slug==='inches-to-pixels-calculator'){if(n<0)throw Error('Enter a nonnegative dimension.');return mode==='encode'?format(n*b)+' px':format(n/b)+' in';}
 if(slug==='px-to-rem-converter')return mode==='encode'?format(n/b)+' rem':format(n*b)+' px';
 throw Error('Unknown conversion.');
}
const root=$('v119Workspace');
if(root){const input=$('v119Input'),output=$('v119Output'),status=$('v119Status'),mode=$('v119Mode');function clear(){output.value='';status.textContent='Ready to convert.';}input.addEventListener('input',clear);mode.addEventListener('change',clear);$('v119Base')?.addEventListener('input',clear);$('v119Run').addEventListener('click',()=>{try{output.value=convert(root.dataset.slug,mode.value,input.value,$('v119Base')?.value);status.textContent='Conversion complete.';}catch(e){output.value='';status.textContent='Error: '+(e.message||'Invalid input.');}});$('v119Copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(output.value);status.textContent='Copied.';}catch{output.focus();output.select();status.textContent='Select and copy the result manually.';}});$('v119Clear').addEventListener('click',()=>{input.value='';clear();input.focus();});}
const estimate=$('v119Estimates');
if(estimate){const text=$('newTextInput');const run=()=>{try{const count=(text?.value.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length;const manual=$('v119WordCount').value;const words=manual===''?count:number(manual);const read=number($('v119Reading').value),speak=number($('v119Speaking').value),per=number($('v119PerPage').value);if(words<0||!Number.isInteger(words)||read<=0||speak<=0||per<=0)throw Error('Use a nonnegative whole word count and positive rates.');const duration=rate=>{const s=Math.round(words/rate*60);if(!Number.isSafeInteger(s))throw Error('Estimate is too large.');return Math.floor(s/60)+' min '+s%60+' sec';};estimate.textContent=words+' words · Reading: '+duration(read)+' · Speaking: '+duration(speak)+' · Pages: '+format(words/per);}catch(e){estimate.textContent='Error: '+e.message;}};$('v119EstimateRun').addEventListener('click',run);}
const presets=$('v119ResizePreset');if(presets){presets.addEventListener('change',()=>{if(!presets.value)return;const [w,h]=presets.value.split('x');$('resizeWidth').value=w;$('resizeHeight').value=h;$('keepRatio').checked=false;});}
const target=$('v119TargetRun');if(target){target.addEventListener('click',async()=>{const status=$('v119TargetStatus');let bitmap,canvas;target.disabled=true;try{const f=$('toolFile').files[0];if(!f||!/^image\/(jpeg|png|webp)$/.test(f.type)||f.size>20*1024*1024)throw Error('Choose a JPG, PNG or WebP image up to 20 MiB.');const targetKB=$('v119Target').value;const limit=Number(targetKB)*1000;const type=$('v119TargetFormat').value;bitmap=await createImageBitmap(f);if(bitmap.width*bitmap.height>25000000)throw Error('Image exceeds 25 megapixels.');canvas=document.createElement('canvas');let scale=1,found=null;for(let pass=0;pass<12&&!found;pass++){canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));const ctx=canvas.getContext('2d');if(type==='image/jpeg'){ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);}ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);for(const q of [.9,.75,.6,.45,.3,.15]){const b=await new Promise(r=>canvas.toBlob(r,type,q));if(!b||b.type!==type)throw Error('Selected output format is not supported by this browser.');if(b.size<=limit){found=b;break;}}scale*=.72;}if(!found)throw Error('Could not reach the selected size. Try a larger target.');const a=document.createElement('a'),url=URL.createObjectURL(found);a.href=url;a.download='image-under-'+targetKB+'kb.'+(type==='image/jpeg'?'jpg':'webp');document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);status.textContent='Output: '+found.size+' bytes · '+canvas.width+' × '+canvas.height+' px. Target met.';}catch(e){status.textContent='Error: '+e.message;}finally{bitmap?.close();if(canvas)canvas.width=canvas.height=1;target.disabled=false;}});}
})();
