(()=>{
  'use strict';
  const input=document.getElementById('homeToolSearch'), panel=document.getElementById('homeSearchResults'), list=document.getElementById('homeSearchList'), status=document.getElementById('homeSearchStatus'), all=document.getElementById('homeSearchAll');
  if(!input||!panel||!list||!status||!all)return;
  const recentBox=document.getElementById('homeRecent'), recentList=document.getElementById('homeRecentList'), clear=document.getElementById('homeClearRecent');
  const key='wordtopdf-directory-recent-v1'; let catalog=null, pending=null, serial=0, timer;
  const norm=s=>String(s).normalize('NFKD').replace(/\p{M}/gu,'').toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const aliases={jpg:'jpeg',jpeg:'jpg',docx:'word',word:'docx',xlsx:'excel',excel:'xlsx',pptx:'powerpoint',powerpoint:'pptx',combine:'merge',merge:'combine',shrink:'compress',compress:'shrink',separate:'split',split:'separate'};
  function load(){
    if(catalog)return Promise.resolve(catalog);
    if(!pending)pending=fetch('/assets/js/home-tool-catalog.json?v=1.2.4',{credentials:'same-origin'}).then(r=>{if(!r.ok)throw Error('Catalog unavailable');return r.json();}).then(rows=>{
      if(!Array.isArray(rows)||rows.length!==245)throw Error('Invalid catalog');
      catalog=rows.filter(r=>Array.isArray(r)&&r.length===4&&r.every(x=>typeof x==='string')&&/^\/(?:[a-z]{2}\/)?[a-z0-9-]+\/$/.test(r[2])&&r[2]==='/'+r[0]+'/').map(r=>({slug:r[0],title:r[1],path:r[2],name:norm(r[1]),text:norm(r[0]+' '+r[1]+' '+r[3])}));
      if(catalog.length!==245){catalog=null;throw Error('Invalid catalog');}return catalog;
    }).finally(()=>{pending=null;});
    return pending;
  }
  function read(){try{const v=JSON.parse(localStorage.getItem(key)||'[]');return Array.isArray(v)?[...new Set(v.filter(x=>typeof x==='string'))].slice(0,12):[];}catch(e){return [];}}
  function write(v){try{localStorage.setItem(key,JSON.stringify(v));return true;}catch(e){return false;}}
  function link(e){const li=document.createElement('li'), a=document.createElement('a');a.href=e.path;a.textContent=e.title;li.append(a);return li;}
  async function renderRecent(){const recent=read();if(!recent.length){recentBox.hidden=true;recentList.replaceChildren();return;}try{const rows=await load(), current=read();const entries=current.map(s=>rows.find(e=>e.slug===s)).filter(Boolean);recentList.replaceChildren(...entries.map(link));recentBox.hidden=!entries.length;}catch(e){recentBox.hidden=true;}}
  async function search(){const id=++serial,q=norm(input.value);list.replaceChildren();if(!q){panel.hidden=true;return;}panel.hidden=false;all.href='/tools/?q='+encodeURIComponent(input.value.trim());status.textContent='Finding tools…';try{const rows=await load();if(id!==serial)return;const tokens=q.split(' ');const hits=rows.filter(e=>tokens.every(x=>e.text.includes(x)||(aliases[x]&&e.text.includes(aliases[x]))));const score=e=>(e.name===q?1000:0)+(e.name.startsWith(q)?100:0)+tokens.reduce((sum,x)=>sum+(e.name.includes(x)?10:aliases[x]&&e.name.includes(aliases[x])?5:0),0);hits.sort((a,b)=>score(b)-score(a));list.replaceChildren(...hits.slice(0,6).map(link));status.textContent=hits.length?`${hits.length} matching tool${hits.length===1?'':'s'} — top ${Math.min(6,hits.length)} shown`:'No matching tools. Try another search.';}catch(e){if(id===serial)status.textContent='Quick search unavailable. Use Search tools to open the full directory.';}}
  input.addEventListener('input',()=>{++serial;clearTimeout(timer);list.replaceChildren();if(!norm(input.value)){panel.hidden=true;return;}panel.hidden=false;status.textContent='Finding tools…';all.href='/tools/?q='+encodeURIComponent(input.value.trim());timer=setTimeout(search,100);});
  input.addEventListener('focus',()=>{load().catch(()=>{});if(input.value.trim())search();});
  input.addEventListener('keydown',e=>{if(e.key==='Escape'){++serial;clearTimeout(timer);panel.hidden=true;}else if(e.key==='ArrowDown'&&!panel.hidden){const first=list.querySelector('a');if(first){e.preventDefault();first.focus();}}});
  panel.addEventListener('keydown',e=>{if(e.key==='Escape'){panel.hidden=true;input.focus();++serial;clearTimeout(timer);panel.hidden=true;}});
  clear.addEventListener('click',()=>{if(write([])){renderRecent();input.focus();}else{recentBox.querySelector('p').textContent='Browser storage could not be cleared. Use your browser settings.';}});
  window.addEventListener('storage',e=>{if(e.key===key||e.key===null)renderRecent();});
  // A first-time visitor downloads no catalog until search interaction. Returning visitors load it for history.
  if(read().length)renderRecent();
})();
