// Optional Cloudflare build step. Requires npm registry access. Run from the repository root.
// Pins the existing versions; does not upgrade or bundle OCR language data, qpdf or PDF/A modules.
import {mkdtempSync, mkdirSync, copyFileSync, existsSync, readFileSync, writeFileSync, readdirSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const root=resolve('.');
if(!existsSync(join(root,'VERSION')))throw Error('Run from the website repository root.');
const specs=[
 ['pdfjs-dist','3.11.174','https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/',[['build/pdf.min.js','pdf.min.js'],['build/pdf.worker.min.js','pdf.worker.min.js']]],
 ['pdf-lib','1.17.1','https://unpkg.com/pdf-lib@1.17.1/dist/',[['dist/pdf-lib.min.js','pdf-lib.min.js']]],
 ['mammoth','1.8.0','https://cdn.jsdelivr.net/npm/mammoth@1.8.0/',[['mammoth.browser.min.js','mammoth.browser.min.js']]],
 ['docx','8.5.0','https://unpkg.com/docx@8.5.0/build/',[['build/index.umd.js','index.umd.js']]],
 ['cropperjs','1.6.2','https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.6.2/',[['dist/cropper.min.js','cropper.min.js'],['dist/cropper.min.css','cropper.min.css']]],
 ['html2canvas','1.4.1','https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/',[['dist/html2canvas.min.js','html2canvas.min.js']]]
];
const temp=mkdtempSync(join(tmpdir(),'wtd-vendor-'));const replacements=[];
try{
 for(const [name,version,base,files] of specs){
  const work=join(temp,name);mkdirSync(work);const output=execFileSync('npm',['pack',name+'@'+version,'--ignore-scripts','--json','--pack-destination',work],{encoding:'utf8',timeout:120000});
  const archive=JSON.parse(output)[0].filename;execFileSync('tar',['-xzf',join(work,archive),'-C',work]);
  const pkg=join(work,'package');const meta=JSON.parse(readFileSync(join(pkg,'package.json'),'utf8'));if(meta.name!==name||meta.version!==version)throw Error('Unexpected package '+name);
  const dest=join(root,'assets/vendor',name+'-'+version);mkdirSync(dest,{recursive:true});
  for(const [src,filename] of files){copyFileSync(join(pkg,src),join(dest,filename));replacements.push([base+filename,'/assets/vendor/'+name+'-'+version+'/'+filename]);}
  // Preserve upstream license and notice files alongside the distributed assets.
  const notices=readdirSync(pkg).filter(x=>/^(licen[cs]e|copying|notice)(\.|$)/i.test(x));
  if(!notices.length)throw Error('Missing license in '+name);for(const notice of notices)copyFileSync(join(pkg,notice),join(dest,notice));
 }
 // Only rewrite source URLs once all required package assets and notices exist.
 function walk(dir){for(const item of readdirSync(dir,{withFileTypes:true})){if(['.git','node_modules','vendor','scripts','engine-tests'].includes(item.name))continue;const p=join(dir,item.name);if(item.isDirectory())walk(p);else if(/\.(html|js|css)$/.test(item.name)){const s=readFileSync(p,'utf8');let next=s;for(const [from,to] of replacements)next=next.split(from).join(to);if(next!==s)writeFileSync(p,next);}}}
 walk(root);console.log('Prepared '+replacements.length+' same-origin library assets.');
}finally{rmSync(temp,{recursive:true,force:true});}
