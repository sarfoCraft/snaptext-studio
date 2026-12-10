(()=>{'use strict';
const main=document.querySelector('.inv-main');if(!main)return;
const layout=document.getElementById('inv-layout'),oldTheme=document.getElementById('iu-theme'),workspace=main.querySelector(':scope > .inv-workspace,:scope > .inv-panel');if(!workspace)return;
const themes={"modern": "Modern Blue", "dark": "Elegant Dark", "minimal": "Minimalist", "emerald": "Emerald Green", "purple": "Creative Purple", "orange": "Bold Orange", "navy": "Corporate Navy", "gradient": "Modern Gradient", "azure-pro": "Azure Wave", "gold-pro": "Onyx Gold", "emerald-pro": "Emerald Luxe", "violet-pro": "Violet Flow", "navy-pro": "Executive Slate", "orange-pro": "Industrial Orange", "teal-pro": "Teal Horizon", "rose-pro": "Rose Gold", "apex-gradient": "Gradient Cards"};const office=main.dataset.wtdDesign==='office';const section=document.createElement('section');section.className='wtd-design-picker';section.setAttribute('aria-labelledby','wtd-design-title');
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e};
const heading=node('div',undefined,'wtd-design-heading');const h=node('h2','Choose your document design');h.id='wtd-design-title';const desc=node('p',office?'Choose a color theme for your preview and editable Office export.':'Choose a design for the preview and printed PDF. All 17 designs are currently free.');heading.append(h,desc);section.append(heading);const grid=node('div',undefined,'wtd-design-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Document designs');section.append(grid);const collection=node('h3','Premium collection — free for now','wtd-collection-title');const premiumGrid=node('div',undefined,'wtd-design-grid');premiumGrid.setAttribute('role','group');premiumGrid.setAttribute('aria-label','Premium designs, currently free');section.append(collection,premiumGrid);
const buttons=new Map();let selected='modern';let summaryLabel=null;
function sync(key){if(!Object.hasOwn(themes,key)&&key!=='classic')key='modern';selected=key;document.body.dataset.wtdTheme=key;for(const [id,b] of buttons)b.setAttribute('aria-pressed',String(id===key));if(classic)classic.setAttribute('aria-pressed',String(key==='classic'));label.textContent='Selected: '+(themes[key]||'Classic');if(summaryLabel)summaryLabel.textContent=label.textContent;}
function choose(key){if(layout){layout.value=key;layout.dispatchEvent(new Event('input',{bubbles:true}));}if(oldTheme){oldTheme.value=key==='minimal'?'gray':key==='emerald'?'green':'blue';}sync(key);}
for(const [key,name] of Object.entries(themes)){const b=node('button',undefined,'wtd-design-card');b.type='button';b.dataset.theme=key;b.setAttribute('aria-pressed','false');const thumb=node('span',undefined,'wtd-thumb');thumb.setAttribute('aria-hidden','true');for(const cls of ['wtd-thumb-head','wtd-thumb-lines','wtd-thumb-foot'])thumb.append(node('span',undefined,cls));b.append(thumb,node('span',name));b.addEventListener('click',()=>choose(key));buttons.set(key,b);(Object.keys(themes).indexOf(key)<8?grid:premiumGrid).append(b)}
const foot=node('div',undefined,'wtd-design-foot'),label=node('span','Selected: Modern Blue');label.setAttribute('aria-live','polite');foot.append(label);let classic=null;if(layout){classic=node('button','Classic (original)');classic.type='button';classic.addEventListener('click',()=>choose('classic'));foot.append(classic);layout.addEventListener('input',()=>sync(layout.value));layout.addEventListener('change',()=>sync(layout.value));layout.form?.addEventListener('reset',()=>queueMicrotask(()=>sync(layout.value)));}else if(oldTheme){oldTheme.closest('label')?.setAttribute('hidden','');}if(office)foot.append(node('span','Office files use matching colors, not the PDF decorative shapes.'));section.append(foot);
// Keep the main invoice form in view on initial load; native details supports keyboard interaction.
if(main.hasAttribute('data-wtd-compact-picker')){
  section.classList.add('wtd-design-picker-compact');
  const details=node('details',undefined,'wtd-design-details');
  const summary=node('summary',undefined,'wtd-design-summary');
  summaryLabel=node('span','Selected: Modern Blue','wtd-design-summary-selected');
  h.append(summaryLabel);summary.append(h);
  const content=node('div',undefined,'wtd-design-content');
  while(section.firstChild)content.append(section.firstChild);
  details.append(summary,content);section.append(details);
}
workspace.before(section);sync(layout?.value||'modern');
})();