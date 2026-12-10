(()=>{
  'use strict';
  const input=document.getElementById('directorySearch'), status=document.getElementById('directoryMatches'), main=document.querySelector('main');
  if(!input||!status||!main)return;
  const cards=[...main.querySelectorAll('a[data-tool]')];
  if(!cards.length)return;
  const categories={all:'All categories',business:'Invoices & business',convert:'PDF converters',pdf:'PDF editing & utilities',image:'Image tools',office:'Office & documents',ocr:'OCR & scanning',text:'Text tools',dev:'Developer & data'};
  const business=/invoice|estimate-generator|receipt-generator|quotation-generator|purchase-order-generator|credit-note-generator|debit-note-generator|delivery-note-generator|packing-slip-generator|billing-statement-generator|payment-voucher-generator|work-order-generator|sales-tax-calculator|vat-calculator|gst-calculator|late-payment-fee-calculator|partial-payment-calculator|freelance-hourly-rate-calculator|payment-reminder-generator/;
  function category(slug){
    if(business.test(slug))return 'business';
    if(/^(image-to-text|batch-ocr|ocr-pdf|document-scanner|scan-to-pdf|jpg-to-word|jpg-to-excel)$/.test(slug))return 'ocr';
    if(/^(pdf-to-|.*-to-pdf$)/.test(slug)&&!/^pdf-to-(grayscale|black-and-white)$/.test(slug))return 'convert';
    if(/pdf/.test(slug))return 'pdf';
    if(/^(image-|background-remover|rounded-image|base64-to-image|sepia-photo|duotone-image|transparent-image|ico-to-png|svg-to-png|gif-frame)/.test(slug))return 'image';
    if(/word-to-jpg|excel-to-jpg|delete-pages-from-word|protect-excel|unlock-excel|docx-/.test(slug))return 'office';
    if(/^(text-case|word-counter|character-counter|line-counter|remove-duplicate-text|sort-text|reverse-text|text-diff)/.test(slug))return 'text';
    return 'dev';
  }
  const normalize=s=>String(s).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const aliases={jpg:'jpeg',jpeg:'jpg',docx:'word',word:'docx',xlsx:'excel',excel:'xlsx',pptx:'powerpoint',powerpoint:'pptx',combine:'merge',merge:'combine',shrink:'compress',compress:'shrink',split:'separate',separate:'split',scan:'scanner',scanner:'scan'};
  const bySlug=new Map(cards.map(a=>[a.dataset.tool,a]));
  const keys={favorites:'wordtopdf-directory-favorites-v1',recent:'wordtopdf-directory-recent-v1'};
  let storageAvailable=true;
  function clean(value,limit){return Array.isArray(value)?[...new Set(value.filter(v=>typeof v==='string'&&bySlug.has(v)))].slice(0,limit):[];}
  function read(key,limit){try{return clean(JSON.parse(localStorage.getItem(key)||'[]'),limit);}catch(e){if(e instanceof SyntaxError)return [];storageAvailable=false;return [];}}
  let favorites=read(keys.favorites,217),recent=read(keys.recent,12);
  function node(tag,text,cls){const n=document.createElement(tag);if(text)n.textContent=text;if(cls)n.className=cls;return n;}
  function select(id,label,options){const wrap=node('div',null,'wtd-dir-field'),l=node('label',label),s=node('select');l.htmlFor=id;s.id=id;for(const [value,text] of Object.entries(options)){const o=node('option',text);o.value=value;s.append(o);}wrap.append(l,s);return {wrap,s};}
  const controls=node('div',null,'wtd-dir-controls');
  const cat=select('directoryCategory','Category',categories),view=select('directoryView','Show',{all:'All tools',favorites:'Favorites',recent:'Recently opened'});
  const clear=node('button','Reset filters','wtd-dir-button');clear.type='button';
  controls.append(cat.wrap,view.wrap,clear);input.after(controls);
  const personal=node('div',null,'wtd-dir-personal'),note=node('p',null,'wtd-dir-note'),clearRecent=node('button','Clear recent history','wtd-dir-button');clearRecent.type='button';
  const recentList=node('div',null,'wtd-dir-recent');recentList.setAttribute('aria-label','Most recently opened tools');
  personal.append(note,clearRecent,recentList);status.after(personal);
  const groups=new Map();
  const entries=cards.map(a=>{
    const slug=a.dataset.tool,title=a.querySelector('strong')?.textContent.trim()||a.textContent.trim();
    let group=a;while(group.parentElement&&group.parentElement!==main)group=group.parentElement;
    const wrapper=node('div',null,'wtd-dir-card');a.before(wrapper);wrapper.append(a);
    const star=node('button',null,'wtd-dir-favorite');star.type='button';wrapper.append(star);
    const entry={slug,title,cat:category(slug),text:normalize(title+' '+slug+' '+a.textContent),wrapper,star,a};
    if(!groups.has(group))groups.set(group,[]);groups.get(group).push(entry);
    star.addEventListener('click',()=>{favorites=favorites.includes(slug)?favorites.filter(v=>v!==slug):[...favorites,slug];save(keys.favorites,favorites);refresh();if(wrapper.hidden)view.s.focus();});
    const record=()=>{recent=[slug,...recent.filter(v=>v!==slug)].slice(0,12);save(keys.recent,recent);refresh();};
    a.addEventListener('click',e=>{if(!e.defaultPrevented)record();});a.addEventListener('auxclick',e=>{if(e.button===1&&!e.defaultPrevented)record();});
    return entry;
  });
  function save(key,value){try{localStorage.setItem(key,JSON.stringify(value));}catch(e){storageAvailable=false;}}
  function matches(entry,query){return query.every(token=>entry.text.includes(token)||(aliases[token]&&entry.text.includes(aliases[token])));}
  function renderPersonal(){
    note.textContent='Favorites and the last 12 recently opened tools stay in this browser. '+(storageAvailable?'No account required.':'Browser storage is unavailable; changes last only on this page.');
    clearRecent.disabled=!recent.length;
    recentList.replaceChildren();
    if(view.s.value==='recent'&&recent.length){
      for(const slug of recent){const e=entries.find(v=>v.slug===slug);if(!e||e.wrapper.hidden)continue;const a=node('a',e.title);a.href=e.a.getAttribute('href');a.addEventListener('click',()=>{recent=[slug,...recent.filter(v=>v!==slug)].slice(0,12);save(keys.recent,recent);});recentList.append(a);}
    }
    recentList.hidden=!recentList.children.length;
  }
  function refresh(){
    const query=normalize(input.value).split(' ').filter(Boolean);let count=0;
    for(const e of entries){const starred=favorites.includes(e.slug);e.star.textContent=starred?'★ Saved':'☆ Save';e.star.setAttribute('aria-pressed',String(starred));e.star.setAttribute('aria-label',(starred?'Remove favorite: ':'Save favorite: ')+e.title);
      const show=(cat.s.value==='all'||cat.s.value===e.cat)&&(view.s.value==='all'||(view.s.value==='favorites'?starred:recent.includes(e.slug)))&&matches(e,query);e.wrapper.hidden=!show;if(show)count++;
    }
    for(const [group,items] of groups){const show=items.some(e=>!e.wrapper.hidden);group.hidden=!show;
      if(group.tagName==='DIV'){let previous=group.previousElementSibling;const preceding=[];while(previous&&['P','H2'].includes(previous.tagName)){preceding.push(previous);if(previous.tagName==='H2'){for(const p of preceding)p.hidden=!show;break;}previous=previous.previousElementSibling;}}
    }
    status.textContent=count+' matching tool'+(count===1?'':'s')+(count?'':'. Try another search or reset filters.');renderPersonal();
  }
  const params=new URLSearchParams(window.location.search);if(params.has('q'))input.value=(params.get('q')||'').slice(0,200);input.maxLength=200;
  input.addEventListener('input',refresh);cat.s.addEventListener('change',refresh);view.s.addEventListener('change',refresh);
  clear.addEventListener('click',()=>{input.value='';cat.s.value='all';view.s.value='all';refresh();input.focus();});
  clearRecent.addEventListener('click',()=>{recent=[];save(keys.recent,recent);refresh();view.s.focus();});
  window.addEventListener('storage',e=>{if(e.key===keys.favorites||e.key===keys.recent||e.key===null){favorites=read(keys.favorites,217);recent=read(keys.recent,12);refresh();}});
  refresh();
})();
