/* First-party image PDF writer. Raster RGB, white-backed alpha, lossless deflate for PNG. */
(function(root){'use strict';
 const MB=1024*1024;
 async function convert(files,opts={}){
  if(!files.length||files.length>(opts.maxFiles||20))throw Error('Choose a supported number of images.');
  if(files.reduce((n,f)=>n+f.size,0)>(opts.maxBytes||80*MB))throw Error('Combined image size exceeds the limit.');
  const enc=new TextEncoder(),parts=[],offsets=[0];let length=0,pixels=0;
  function add(x){if(typeof x==='string')x=enc.encode(x);parts.push(x);length+=x.length;}
  function obj(n,body,bytes){offsets[n]=length;add(n+' 0 obj\n'+body);if(bytes){add('\nstream\n');add(bytes);add('\nendstream');}add('\nendobj\n');}
  add('%PDF-1.4\n');obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Count '+files.length+' /Kids ['+files.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');
  for(let i=0;i<files.length;i++){
   const f=files[i],ext=f.name.split('.').pop().toLowerCase();if(!opts.extensions.includes(ext)||!f.size||f.size>20*MB)throw Error('Choose a valid supported image under 20 MB.');
   const h=new Uint8Array(await f.slice(0,12).arrayBuffer());const png=h.length>=8&&[137,80,78,71,13,10,26,10].every((x,j)=>h[j]===x),jpg=h[0]===255&&h[1]===216&&h[2]===255,webp=String.fromCharCode(...h.slice(0,4))==='RIFF'&&String.fromCharCode(...h.slice(8,12))==='WEBP',bmp=h[0]===66&&h[1]===77,gif=String.fromCharCode(...h.slice(0,6)).match(/^GIF8[79]a$/);if(!({png,jpg,jpeg:jpg,webp,bmp,gif}[ext]))throw Error('Image contents do not match the file extension.');
   opts.progress?.(i+1,files.length);let im,c;
   try{im=await createImageBitmap(f);const iw=im.width,ih=im.height;if(!iw||!ih||iw>12000||ih>12000||iw*ih>25000000||(pixels+=iw*ih)>100000000)throw Error('Image pixel limit exceeded.');
    c=document.createElement('canvas');c.width=iw;c.height=ih;const ctx=c.getContext('2d',{alpha:false,willReadFrequently:png});ctx.fillStyle='#fff';ctx.fillRect(0,0,iw,ih);ctx.drawImage(im,0,0);let bytes,filter;
    if(png&&typeof CompressionStream==='function'){
     const rgba=ctx.getImageData(0,0,iw,ih).data,rgb=new Uint8Array(iw*ih*3);for(let a=0,b=0;a<rgba.length;a+=4,b+=3){rgb[b]=rgba[a];rgb[b+1]=rgba[a+1];rgb[b+2]=rgba[a+2];}bytes=new Uint8Array(await new Response(new Blob([rgb]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());filter='FlateDecode';
    }else{const blob=await new Promise((res,rej)=>c.toBlob(b=>b?res(b):rej(Error('Image encoding failed.')),'image/jpeg',.96));bytes=new Uint8Array(await blob.arrayBuffer());if(bytes[0]!==255||bytes[1]!==216)throw Error('JPEG encoding failed.');filter='DCTDecode';}
    if(length+bytes.length>150*MB)throw Error('Output exceeds the 150 MB limit.');
    let W,H,w,hh;if(opts.a4){W=595.28;H=841.89;const k=Math.min((W-44)/iw,(H-44)/ih);w=iw*k;hh=ih*k;}else{const k=Math.min(595/iw,842/ih,1);w=iw*k;hh=ih*k;W=Math.max(200,w+40);H=Math.max(200,hh+40);}
    const fmt=n=>n.toFixed(4),n=3+i*3,content=enc.encode(`q ${fmt(w)} 0 0 ${fmt(hh)} ${fmt((W-w)/2)} ${fmt((H-hh)/2)} cm /Im Do Q\n`);
    obj(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(W)} ${fmt(H)}] /Resources << /XObject << /Im ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
    obj(n+1,`<< /Type /XObject /Subtype /Image /Width ${iw} /Height ${ih} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /${filter} /Length ${bytes.length} >>`,bytes);obj(n+2,`<< /Length ${content.length} >>`,content);
   }finally{if(im)im.close();if(c)c.width=c.height=1;}
  }
  const xref=length;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF\n');return new Blob(parts,{type:'application/pdf'});
 }
 root.WTDImagePdf={convert};
})(window);
