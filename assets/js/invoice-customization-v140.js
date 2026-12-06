(()=>{'use strict';
const main=document.querySelector('.wtd-document-tools'),picker=main?.querySelector('.wtd-design-picker');if(!picker)return;
const output=main.querySelector('#inv-preview,#bd-preview,#sp-output,#iu-output');if(!output)return;
const office=main.dataset.wtdDesign==='office';
const node=(tag,text,cls)=>{const el=document.createElement(tag);if(text!==undefined)el.textContent=text;if(cls)el.className=cls;return el};
const button=(text,fn)=>{const b=node('button',text,'wtd-custom-button');b.type='button';b.addEventListener('click',fn);return b};
const bar=node('section',undefined,'wtd-custom-bar');bar.setAttribute('aria-label','Document preview options');bar.append(node('h3','Preview & customize'));
const controls=node('div',undefined,'wtd-custom-controls');bar.append(controls);picker.after(bar);
const dlg=node('dialog',undefined,'wtd-preview-dialog');dlg.setAttribute('aria-labelledby','wtd-preview-title');const header=node('div',undefined,'wtd-preview-toolbar'),title=node('h2','Full-screen document preview');title.id='wtd-preview-title';const close=button('Close preview',()=>dlg.close());header.append(title,close);const stage=node('div',undefined,'wtd-preview-stage');dlg.append(header,stage);document.body.append(dlg);
let marker=null;const open=button('Full-screen preview',()=>{if(dlg.open)return;marker=document.createComment('document-preview-position');output.before(marker);stage.append(output);dlg.showModal();close.focus()});controls.append(open);
dlg.addEventListener('close',()=>{if(marker){marker.replaceWith(output);marker=null}open.focus()});
if(office){bar.append(node('p','Review the document here. The editable Office file uses the selected design palette.','wtd-custom-note'));return}
const body=document.body;const paperLabel=node('label','Paper size');const paper=node('select');paper.id='wtd-paper-size';for(const [value,label] of [['a4','A4 (210 × 297 mm)'],['letter','US Letter (8.5 × 11 in)']]){const o=node('option',label);o.value=value;paper.append(o)}paperLabel.append(paper);controls.append(paperLabel);
body.dataset.wtdPaper='a4';paper.addEventListener('change',()=>{body.dataset.wtdPaper=paper.value==='letter'?'letter':'a4'});
const colorLabel=node('label','Custom brand color');const color=node('input');color.id='wtd-brand-color';color.type='color';color.value='#06469f';colorLabel.append(color);controls.append(colorLabel);
const vars=['--theme-dark','--theme-accent','--theme-pale','--theme-head','--theme-foot','--wtd-wave-top','--wtd-wave-bottom','--wtd-brand-mid'];
const reset=button('Restore template colors',()=>{for(const v of vars)body.style.removeProperty(v);delete body.dataset.wtdCustomBrand;const c=getComputedStyle(body).getPropertyValue('--theme-dark').trim();if(/^#[0-9a-f]{6}$/i.test(c))color.value=c;note.textContent='Paper size applies to browser PDF printing. Check the print dialog before saving.'});controls.append(reset);
const note=node('p','Paper size applies to browser PDF printing. Check the print dialog before saving.','wtd-custom-note');bar.append(note);
function rgb(hex){return [1,3,5].map(i=>parseInt(hex.slice(i,i+2),16))}function hex(rgb){return '#'+rgb.map(x=>Math.round(x).toString(16).padStart(2,'0')).join('')}function mix(a,b,t){return a.map((x,i)=>x*(1-t)+b[i]*t)}function lum(a){return a.map(x=>{x/=255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4}).reduce((s,x,i)=>s+x*[.2126,.7152,.0722][i],0)}
function custom(){if(body.dataset.wtdTheme==='classic')return;let a=rgb(color.value),d=a;while((1.05/(lum(d)+.05))<4.8)d=mix(d,[0,0,0],.1);const dark=hex(d),accent=hex(mix(d,[255,255,255],.28)),pale=hex(mix(d,[255,255,255],.92));const wave=`linear-gradient(162deg,${dark} 0 35%,${accent} 36% 47%,#fff 48%)`,foot=`linear-gradient(166deg,${pale} 0 26%,${accent} 27% 39%,${dark} 40%)`;for(const [k,v] of Object.entries({'--theme-dark':dark,'--theme-accent':accent,'--theme-pale':pale,'--theme-head':wave,'--theme-foot':foot,'--wtd-wave-top':wave,'--wtd-wave-bottom':foot,'--wtd-brand-mid':hex(mix(d,[0,0,0],.18))}))body.style.setProperty(k,v);body.dataset.wtdCustomBrand='true';note.textContent='Custom colors applied; decorative curves use a matching geometric gradient. Dark colors are adjusted for readable white text.'}
color.addEventListener('input',custom);color.addEventListener('change',custom);
function sync(){reset.click();color.disabled=reset.disabled=body.dataset.wtdTheme==='classic'}
new MutationObserver(sync).observe(body,{attributes:true,attributeFilter:['data-wtd-theme']});picker.addEventListener('click',e=>{if(e.target.closest('button'))queueMicrotask(sync)});sync();
})();
