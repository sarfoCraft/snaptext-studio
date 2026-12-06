(()=>{
'use strict';
const body=document.body, slug=body.dataset.newTool, kind=body.dataset.newToolKind;
const $=id=>document.getElementById(id);
const root=$('newToolControls'), status=$('newToolStatus');
const say=(s,kind='')=>{if(status){status.textContent=s;status.dataset.state=kind;}};
const el=(tag,attrs={},text='')=>{const n=document.createElement(tag);for(const [k,v] of Object.entries(attrs)){if(k==='class')n.className=v;else if(k==='htmlFor')n.htmlFor=v;else n.setAttribute(k,v);}if(text)n.textContent=text;return n;};
const field=(label,id,type='range',value='100',min='0',max='200',step='1')=>{const wrap=el('label',{'class':'new-tool-control'},label);let input;if(type==='select'){input=el('select',{id,'class':'wtd-field'});for(const [v,t] of value){const o=el('option',{value:v},t);input.append(o);}}else{input=el('input',{id,type,'class':'wtd-field'});if(type==='range'||type==='number'){input.min=min;input.max=max;input.step=step;input.value=value;}else if(type==='color'){input.value=value;}}wrap.append(input);return wrap;};
const button=(id,text,cls='tool-action')=>el('button',{id,type:'button','class':cls},text);
const clearDownload=()=>{const old=$('newToolDownload');if(old){URL.revokeObjectURL(old.href);old.remove();}};
const downloadBlob=(blob,name)=>{clearDownload();const u=URL.createObjectURL(blob),a=el('a',{href:u,download:name,'class':'tool-action'},'Download result');a.hidden=false;root.append(a);a.id='newToolDownload';};
const safeName=s=>(s||'output').replace(/\.[^.]+$/,'').replace(/[^a-z0-9_-]+/gi,'-').slice(0,70)||'output';
const loadBitmap=file=>createImageBitmap(file,{imageOrientation:'from-image'});
const fileLabel=(id,multiple=false,labelText)=>{const w=el('label',{'class':'new-tool-control'},labelText||(multiple?'Choose images':'Choose image'));const i=el('input',{id,type:'file',accept:'image/jpeg,image/png,image/webp,image/gif,image/bmp',...(multiple?{multiple:''}:{})});i.className='wtd-field';w.append(i);return w;};
const canvasLimit=(w,h,max=40000000)=>{if(!w||!h||w*h>max||w>12000||h>12000)throw Error('Image dimensions are too large for safe browser processing. Choose a smaller image.');};
const canvasBlob=c=>new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('The browser could not create the output image.')),'image/png'));
function buildImageUI(){
 const multiple=['image-contact-sheet-maker'].includes(slug),compare=slug==='image-comparison-tool',dims=slug==='image-dimensions-checker';
 root.append(fileLabel('newImageFiles',multiple,compare?'Choose first image':undefined));
 if(compare)root.append(fileLabel('newSecondImage',false,'Choose second image'));
 const controls={
 'image-brightness-adjuster':[field('Brightness (%)','brightness','range','100','25','200','1')],
 'image-contrast-adjuster':[field('Contrast (%)','contrast','range','100','25','250','1')],
 'image-saturation-adjuster':[field('Saturation (%)','saturation','range','100','0','250','1')],
 'image-exposure-adjuster':[field('Exposure (stops)','exposure','range','0','-3','3','0.1')],
 'image-hue-rotator':[field('Hue shift (degrees)','hue','range','0','-180','180','1')],
 'sepia-photo-filter':[field('Sepia strength (%)','sepia','range','100','0','100','1')],
 'image-tint-tool':[field('Tint colour','tintColor','color','#3478c8'),field('Tint strength (%)','tintStrength','range','25','0','100','1')],
 'image-vignette-maker':[field('Vignette strength (%)','vignette','range','45','0','100','1')],
 'image-sharpen-tool':[field('Sharpen strength (%)','sharpen','range','50','0','100','1')],
 'image-threshold-converter':[field('Threshold','threshold','range','128','0','255','1')],
 'image-posterize-tool':[field('Colour levels per channel','levels','range','5','2','16','1')],
 'duotone-image-maker':[field('Shadow colour','shadowColor','color','#243b70'),field('Highlight colour','highlightColor','color','#ffd28a')],
 'image-color-remover':[field('Colour to make transparent','removeColor','color','#ffffff'),field('Colour tolerance (%)','tolerance','range','12','0','100','1')],
 'transparent-image-background-filler':[field('Background colour','backgroundColor','color','#ffffff')],
 'image-contact-sheet-maker':[field('Columns','columns','number','3','1','6','1'),field('Tile size (pixels)','tileSize','number','260','100','600','10')]
 };
 (controls[slug]||[]).forEach(x=>root.append(x));
 if(dims)root.append(el('p',{'class':'muted'},'The tool reads the selected image dimensions and file metadata. It does not change the file.'));
 if(multiple)root.append(el('p',{'class':'muted'},'Choose 2 to 20 images. Each source image is processed locally in this browser.'));
 if(compare)root.append(el('p',{'class':'muted'},'Choose two images. They will be fitted side by side on one downloadable canvas.'));
 const run=button('newRun',dims?'Check image details':multiple?'Create contact sheet':compare?'Compare images':'Apply effect');root.append(run);
 const preview=el('img',{id:'newPreview',alt:'Selected image preview'});preview.hidden=true;preview.className='wtd-image-preview';root.append(preview);
 const canvas=el('canvas',{id:'newCanvas'});canvas.hidden=true;canvas.style.maxWidth='100%';canvas.style.height='auto';canvas.style.marginTop='14px';root.append(canvas);
 const info=el('pre',{id:'newImageInfo','class':'new-tool-output'});info.hidden=true;root.append(info);
 const inputs=[...root.querySelectorAll('input,select')];
 const clearResult=()=>{clearDownload();canvas.hidden=true;canvas.width=1;canvas.height=1;info.hidden=true;info.textContent='';};
 inputs.forEach(input=>input.addEventListener('change',()=>{clearResult();say('Settings or image changed. Run the tool to create a new result.');}));
 run.addEventListener('click',async()=>{
  if(run.disabled)return;run.disabled=true;inputs.forEach(x=>x.disabled=true);clearResult();const bitmaps=new Set();
  const open=async(f,max=40000000)=>{const bm=await loadBitmap(f);bitmaps.add(bm);canvasLimit(bm.width,bm.height,max);return bm;};
  try{
   const files=$('newImageFiles').files;if(!files.length)throw Error('Choose an image first.');
   if([...files].some(f=>!/^image\/(jpeg|png|webp|gif|bmp)$/i.test(f.type)||!f.size||f.size>25*1024*1024))throw Error('Choose supported images smaller than 25 MB each.');
   if(dims){const f=files[0],bm=await open(f);const ratio=bm.width/bm.height,gcd=(a,b)=>b?gcd(b,a%b):a,gg=gcd(bm.width,bm.height);info.hidden=false;info.textContent=[`File: ${f.name}`,`Type: ${f.type||'Unknown'}`,`Size: ${(f.size/1024).toFixed(1)} KB`,`Dimensions: ${bm.width} × ${bm.height} pixels`,`Aspect ratio: ${bm.width/gg}:${bm.height/gg}`,`Last modified: ${f.lastModified?new Date(f.lastModified).toLocaleString():'Not available'}`].join('\n');bm.close();bitmaps.delete(bm);say('Image details ready.','success');return;}
   const c=$('newCanvas'),ctx=c.getContext('2d',{willReadFrequently:true});let outName='image-tool-result.png';
   if(multiple){if(files.length<2||files.length>20)throw Error('Choose between 2 and 20 images.');const cols=Math.max(1,Math.min(6,Math.round(Number($('columns').value)||3))),tile=Math.max(100,Math.min(600,Math.round(Number($('tileSize').value)||260))),rows=Math.ceil(files.length/cols);canvasLimit(cols*tile,rows*(tile+34),20000000);c.width=cols*tile;c.height=rows*(tile+34);ctx.fillStyle='#f2f4f7';ctx.fillRect(0,0,c.width,c.height);for(let i=0;i<files.length;i++){const bm=await open(files[i]),x=(i%cols)*tile,y=Math.floor(i/cols)*(tile+34);const scale=Math.min(tile/bm.width,tile/bm.height),w=bm.width*scale,h=bm.height*scale;ctx.fillStyle='#fff';ctx.fillRect(x,y,tile,tile);ctx.drawImage(bm,x+(tile-w)/2,y+(tile-h)/2,w,h);ctx.fillStyle='#172033';ctx.font='13px sans-serif';ctx.fillText(files[i].name.slice(0,24),x+8,y+tile+22);bm.close();bitmaps.delete(bm);}outName='image-contact-sheet.png';
   }else if(compare){const f2=$('newSecondImage').files[0];if(!f2||!/^image\/(jpeg|png|webp|gif|bmp)$/i.test(f2.type)||!f2.size||f2.size>25*1024*1024)throw Error('Choose a second supported image smaller than 25 MB.');const a=await open(files[0]),b=await open(f2),tileW=700,tileH=700;canvasLimit(tileW*2,tileH+48,20000000);c.width=tileW*2;c.height=tileH+48;ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);for(const [bm,x,label] of [[a,0,'Image 1'],[b,tileW,'Image 2']]){const scale=Math.min(tileW/bm.width,tileH/bm.height),w=bm.width*scale,h=bm.height*scale;ctx.drawImage(bm,x+(tileW-w)/2,36+(tileH-h)/2,w,h);ctx.fillStyle='#172033';ctx.font='bold 18px sans-serif';ctx.fillText(label,x+12,25);}a.close();b.close();bitmaps.delete(a);bitmaps.delete(b);outName='image-comparison.png';
   }else{const bm=await open(files[0],slug==='image-sharpen-tool'?12000000:40000000);c.width=bm.width;c.height=bm.height;ctx.clearRect(0,0,c.width,c.height);
    if(slug==='transparent-image-background-filler'){ctx.fillStyle=$('backgroundColor').value;ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bm,0,0);}
    else if(['image-brightness-adjuster','image-contrast-adjuster','image-saturation-adjuster','image-exposure-adjuster','image-hue-rotator','sepia-photo-filter'].includes(slug)){let filter='';if(slug==='image-brightness-adjuster')filter=`brightness(${Number($('brightness').value)}%)`;if(slug==='image-contrast-adjuster')filter=`contrast(${Number($('contrast').value)}%)`;if(slug==='image-saturation-adjuster')filter=`saturate(${Number($('saturation').value)}%)`;if(slug==='image-exposure-adjuster')filter=`brightness(${Math.pow(2,Number($('exposure').value))})`;if(slug==='image-hue-rotator')filter=`hue-rotate(${Number($('hue').value)}deg)`;if(slug==='sepia-photo-filter')filter=`sepia(${Number($('sepia').value)}%)`;ctx.filter=filter;ctx.drawImage(bm,0,0);ctx.filter='none';}
    else {ctx.drawImage(bm,0,0);let im=ctx.getImageData(0,0,c.width,c.height),d=im.data;
     if(slug==='image-color-inverter'){for(let i=0;i<d.length;i+=4){d[i]=255-d[i];d[i+1]=255-d[i+1];d[i+2]=255-d[i+2];}}
     if(slug==='image-tint-tool'){const col=$('tintColor').value.slice(1),rgb=[0,2,4].map(i=>parseInt(col.slice(i,i+2),16)),a=Number($('tintStrength').value)/100;for(let i=0;i<d.length;i+=4){d[i]=d[i]*(1-a)+rgb[0]*a;d[i+1]=d[i+1]*(1-a)+rgb[1]*a;d[i+2]=d[i+2]*(1-a)+rgb[2]*a;}}
     if(slug==='image-vignette-maker'){const strength=Number($('vignette').value)/100,cx=(c.width-1)/2,cy=(c.height-1)/2,max=Math.hypot(cx,cy)||1;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){const q=(Math.hypot(x-cx,y-cy)/max),factor=1-strength*Math.pow(Math.max(0,(q-.25)/.75),2);const i=(y*c.width+x)*4;d[i]*=factor;d[i+1]*=factor;d[i+2]*=factor;}}
     if(slug==='image-threshold-converter'){const t=Number($('threshold').value);for(let i=0;i<d.length;i+=4){const y=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2],v=y>=t?255:0;d[i]=d[i+1]=d[i+2]=v;}}
     if(slug==='image-posterize-tool'){const levels=Math.max(2,Number($('levels').value));for(let i=0;i<d.length;i+=4)for(let k=0;k<3;k++)d[i+k]=Math.round(Math.round(d[i+k]/255*(levels-1))/(levels-1)*255);}
     if(slug==='duotone-image-maker'){const a=$('shadowColor').value.slice(1),b=$('highlightColor').value.slice(1),lo=[0,2,4].map(i=>parseInt(a.slice(i,i+2),16)),hi=[0,2,4].map(i=>parseInt(b.slice(i,i+2),16));for(let i=0;i<d.length;i+=4){const y=(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2])/255;for(let k=0;k<3;k++)d[i+k]=lo[k]*(1-y)+hi[k]*y;}}
     if(slug==='image-color-remover'){const col=$('removeColor').value.slice(1),rgb=[0,2,4].map(i=>parseInt(col.slice(i,i+2),16)),tol=Number($('tolerance').value)*2.55;for(let i=0;i<d.length;i+=4)if(Math.hypot(d[i]-rgb[0],d[i+1]-rgb[1],d[i+2]-rgb[2])<=tol*Math.sqrt(3))d[i+3]=0;}
     if(slug==='image-sharpen-tool'){const src=new Uint8ClampedArray(d),amount=Number($('sharpen').value)/100;for(let y=1;y<c.height-1;y++)for(let x=1;x<c.width-1;x++){const i=(y*c.width+x)*4;for(let k=0;k<3;k++){const center=src[i+k],neigh=src[i-4+k]+src[i+4+k]+src[i-c.width*4+k]+src[i+c.width*4+k];d[i+k]=Math.max(0,Math.min(255,center+(center*4-neigh)*amount*.5));}}}
     ctx.putImageData(im,0,0);
    }
    bm.close();bitmaps.delete(bm);outName=safeName(files[0].name)+'-'+slug+'.png';
   }
   const blob=await canvasBlob(c);downloadBlob(blob,outName);c.hidden=false;say('Finished. Preview the result and download your new image.','success');
  }catch(e){clearResult();say(e.message||'Could not process the selected file.','error');}finally{bitmaps.forEach(bm=>bm.close());inputs.forEach(x=>x.disabled=false);run.disabled=false;}
 });
}
function parseCSV(text){
 text=text.replace(/^\uFEFF/,'');const rows=[];let row=[],cell='',state='start',started=false;
 const field=()=>{row.push(cell);cell='';state='start';};
 const record=()=>{if(started||row.length){field();rows.push(row);}row=[];cell='';state='start';started=false;};
 for(let i=0;i<text.length;i++){const ch=text[i];
  if(state==='quoted'){if(ch==='"'){if(text[i+1]==='"'){cell+='"';i++;}else state='closed';}else cell+=ch;continue;}
  if(ch===','){started=true;field();continue;}
  if(ch==='\r'||ch==='\n'){if(ch==='\r'&&text[i+1]==='\n')i++;record();continue;}
  if(state==='closed')throw Error('Unexpected character after a quoted CSV field.');
  if(ch==='"'){if(state!=='start')throw Error('Quotes inside an unquoted CSV field are not supported.');state='quoted';started=true;continue;}
  cell+=ch;state='plain';started=true;
 }
 if(state==='quoted')throw Error('CSV has an unclosed quoted field.');record();return rows;
}
function safeJSON(text){const value=JSON.parse(text);const stack=[value];while(stack.length){const v=stack.pop();if(typeof v==='number'&&(!Number.isFinite(v)||(Number.isInteger(v)&&!Number.isSafeInteger(v))))throw Error('JSON contains a number outside the safe numeric range. Use a quoted string to preserve it.');if(v&&typeof v==='object')for(const x of Object.values(v))stack.push(x);}return value;}
function csvEscape(v){const s=v==null?'':String(v);return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}
function buildTextUI(){
 const first=el('label',{'class':'new-tool-control'},slug==='text-diff-checker'?'Original text':'Input text');const input=el('textarea',{id:'newTextInput','class':'wtd-field',rows:'9',placeholder:'Paste or type your text here…'});input.style.width='100%';first.append(input);root.append(first);
 if(slug==='text-diff-checker'){const l=el('label',{'class':'new-tool-control'},'Revised text');const second=el('textarea',{id:'newTextSecond','class':'wtd-field',rows:'9',placeholder:'Paste the revised text here…'});second.style.width='100%';l.append(second);root.append(l);}
 if(slug==='text-case-converter')root.append(field('Convert to','caseMode','select',[['upper','UPPERCASE'],['lower','lowercase'],['title','Title Case'],['sentence','Sentence case']]));
 if(slug==='reverse-text-tool')root.append(field('Reverse mode','reverseMode','select',[['characters','Characters'],['words','Words'],['lines','Lines']]));
 if(slug==='sort-text-lines')root.append(field('Sort order','sortMode','select',[['asc','A to Z'],['desc','Z to A']]));
 if(slug==='remove-duplicate-text-lines')root.append(field('Comparison','duplicateMode','select',[['exact','Exact line'],['trimmed','Ignore surrounding spaces'],['case','Ignore case and surrounding spaces']]));
 if(slug==='url-encoder-decoder')root.append(field('Mode','urlMode','select',[['encode','Encode component'],['decode','Decode component']]));
 if(slug==='base64-text-encoder-decoder')root.append(field('Mode','base64Mode','select',[['encode','Encode UTF-8 text'],['decode','Decode Base64 to UTF-8 text']]));
 if(slug==='json-formatter-validator')root.append(field('Indentation','jsonIndent','select',[['2','2 spaces'],['4','4 spaces'],['tab','Tab']]));
 const run=button('newRun','Process text');root.append(run);
 const stats=el('p',{id:'newTextStats','class':'muted'});root.append(stats);
 const outputLabel=el('label',{'class':'new-tool-control'},'Result');const output=el('textarea',{id:'newTextOutput','class':'wtd-field',rows:'10',readonly:''});output.style.width='100%';outputLabel.append(output);root.append(outputLabel);
 const actions=el('div',{'class':'new-tool-actions'});actions.append(button('newCopy','Copy result','tool-action secondary'),button('newDownload','Download result','tool-action secondary'));root.append(actions);
 const copy=$('newCopy'),save=$('newDownload');let ready=false;
 const clearResult=()=>{ready=false;output.value='';stats.textContent='';clearDownload();copy.disabled=save.disabled=true;};
 clearResult();root.querySelectorAll('textarea:not([readonly]),select').forEach(e=>{e.addEventListener('input',()=>{clearResult();say('Input changed. Process text for a new result.');});e.addEventListener('change',()=>{clearResult();say('Input changed. Process text for a new result.');});});
 copy.addEventListener('click',async()=>{if(!ready)return;try{await navigator.clipboard.writeText(output.value);say('Copied result to clipboard.','success');}catch{say('Clipboard access was blocked by this browser. Select and copy the result manually.','error');}});
 save.addEventListener('click',()=>{if(!ready)return;const ext=slug==='json-to-csv-converter'?'csv':['json-formatter-validator','csv-to-json-converter'].includes(slug)?'json':'txt';const type=ext==='csv'?'text/csv':ext==='json'?'application/json':'text/plain';const blob=new Blob([output.value],{type:type+';charset=utf-8'});downloadBlob(blob,slug+'-result.'+ext);});
 run.addEventListener('click',()=>{clearResult();try{const t=input.value;if(t.length>500000||($('newTextSecond')?.value.length||0)>500000)throw Error('Use at most 500,000 characters per input.');let out='';
  if(slug==='text-case-converter'){const mode=$('caseMode').value;if(mode==='upper')out=t.toUpperCase();if(mode==='lower')out=t.toLowerCase();if(mode==='title')out=t.toLowerCase().replace(/(^|[\s([{])([\p{L}\p{N}])/gu,(m,a,b)=>a+b.toUpperCase());if(mode==='sentence')out=t.toLowerCase().replace(/(^\s*|[.!?]\s+)([\p{L}])/gu,(m,a,b)=>a+b.toUpperCase());}
  else if(['word-counter','character-counter','line-counter'].includes(slug)){const words=(t.match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu)||[]).length,lines=t.length?t.split(/\r\n|\r|\n/).length:0,nonempty=t.split(/\r\n|\r|\n/).filter(x=>x.trim()).length,chars=Array.from(t).length,noSpaces=Array.from(t.replace(/\s/g,'')).length,sentences=(t.match(/[.!?]+(?=\s|$)/g)||[]).length,paragraphs=t.trim()?t.trim().split(/\n\s*\n/).length:0;const uniqueLines=new Set(t.split(/\r\n|\r|\n/).filter(x=>x.trim())).size;out=[`Words: ${words}`,`Characters (including spaces): ${chars}`,`Characters (excluding whitespace): ${noSpaces}`,`Lines: ${lines}`,`Non-empty lines: ${nonempty}`,`Unique non-empty lines: ${uniqueLines}`,`Sentences (approx.): ${sentences}`,`Paragraphs: ${paragraphs}`].join('\n');}
  else if(slug==='remove-duplicate-text-lines'){const mode=$('duplicateMode').value,seen=new Set;out=t.split(/\r\n|\r|\n/).filter(line=>{let k=mode==='exact'?line:mode==='trimmed'?line.trim():line.trim().toLocaleLowerCase();if(seen.has(k))return false;seen.add(k);return true;}).join('\n');}
  else if(slug==='sort-text-lines'){out=t.split(/\r\n|\r|\n/).sort((a,b)=>$('sortMode').value==='asc'?a.localeCompare(b):b.localeCompare(a)).join('\n');}
  else if(slug==='reverse-text-tool'){const mode=$('reverseMode').value;out=mode==='words'?t.split(/(\s+)/).reverse().join(''):mode==='lines'?t.split(/\r\n|\r|\n/).reverse().join('\n'):Array.from(t).reverse().join('');}
  else if(slug==='url-slug-generator'){out=t.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-+|-+$/g,'');}
  else if(slug==='json-formatter-validator'){const obj=safeJSON(t);out=JSON.stringify(obj,null,$('jsonIndent').value==='tab'?'\t':Number($('jsonIndent').value));}
  else if(slug==='csv-to-json-converter'){const rows=parseCSV(t);if(rows.length<2)throw Error('Include a header row and at least one data row.');const headers=rows[0];if(headers.some(h=>!h.trim())||new Set(headers).size!==headers.length)throw Error('CSV headers must be non-empty and unique.');if(rows.slice(1).some(r=>r.length!==headers.length))throw Error('Every CSV row must have the same number of fields as the header.');out=JSON.stringify(rows.slice(1).map(r=>Object.fromEntries(headers.map((h,i)=>[h,r[i]]))),null,2);}
  else if(slug==='json-to-csv-converter'){const arr=safeJSON(t);if(!Array.isArray(arr)||!arr.every(x=>x&&typeof x==='object'&&!Array.isArray(x)))throw Error('Input must be an array of JSON objects.');const keys=[...new Set(arr.flatMap(x=>Object.keys(x)))];if(!keys.length)throw Error('Include at least one object with a named field.');if(arr.length*keys.length>1000000)throw Error('CSV would exceed one million cells. Convert smaller groups of records.');out=[keys.map(csvEscape).join(','),...arr.map(o=>keys.map(k=>{const v=Object.hasOwn(o,k)?o[k]:null;return csvEscape(typeof v==='object'&&v!==null?JSON.stringify(v):v);}).join(','))].join('\r\n');}
  else if(slug==='text-diff-checker'){const a=t.split(/\r\n|\r|\n/),b=$('newTextSecond').value.split(/\r\n|\r|\n/);if(a.length>10000||b.length>10000||a.length*b.length>2000000)throw Error('Text is too large for detailed diff. Compare smaller sections.');const dp=Array.from({length:a.length+1},()=>new Uint32Array(b.length+1));for(let i=a.length-1;i>=0;i--)for(let j=b.length-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1]);let i=0,j=0,lines=[];while(i<a.length||j<b.length){if(i<a.length&&j<b.length&&a[i]===b[j]){lines.push('  '+a[i]);i++;j++;}else if(j<b.length&&(i===a.length||dp[i][j+1]>=dp[i+1][j])){lines.push('+ '+b[j++]);}else lines.push('- '+a[i++]);}out=lines.join('\n');}
  else if(slug==='url-encoder-decoder'){out=$('urlMode').value==='encode'?encodeURIComponent(t):decodeURIComponent(t);}
  else if(slug==='base64-text-encoder-decoder'){if($('base64Mode').value==='encode'){const bytes=new TextEncoder().encode(t);let bin='';for(const x of bytes)bin+=String.fromCharCode(x);out=btoa(bin);}else{const bin=atob(t.replace(/\s/g,'')),bytes=Uint8Array.from(bin,c=>c.charCodeAt(0));out=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes);}}
  $('newTextOutput').value=out;ready=true;copy.disabled=save.disabled=false;$('newTextStats').textContent=`Input: ${Array.from(t).length.toLocaleString()} characters · Output: ${Array.from(out).length.toLocaleString()} characters`;say(slug==='json-to-csv-converter'?'Completed. CSV values are preserved as provided; import untrusted values as text in spreadsheets.':'Completed. Review, copy or download the result.','success');
 }catch(e){clearResult();say(e.message||'Could not process this text.','error');}});
}
if(!root||!status)return;
if(kind==='image')buildImageUI();else buildTextUI();
})();
