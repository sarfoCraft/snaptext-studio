(function(){
 const search=document.getElementById('blogSearch');
 const category=document.getElementById('blogCategory');
 const cards=[...document.querySelectorAll('.blog-card')];
 const count=document.getElementById('blogResultCount');
 const empty=document.getElementById('blogEmpty');
 const prev=document.getElementById('blogPrev');
 const next=document.getElementById('blogNext');
 const label=document.getElementById('blogPageLabel');
 const pageSize=12; let page=1; let filtered=[];
 function apply(){
  const q=(search?.value||'').trim().toLowerCase(); const c=category?.value||'';
  filtered=cards.filter(card=>{const text=(card.dataset.search||card.textContent||'').toLowerCase();return (!q||text.includes(q))&&(!c||card.dataset.category===c);});
  const pages=Math.max(1,Math.ceil(filtered.length/pageSize)); if(page>pages)page=pages;
  cards.forEach(card=>card.hidden=true);
  filtered.slice((page-1)*pageSize,page*pageSize).forEach(card=>card.hidden=false);
  if(count)count.textContent=`Showing ${filtered.length?((page-1)*pageSize+1):0}–${Math.min(page*pageSize,filtered.length)} of ${filtered.length} matching articles`;
  if(empty)empty.style.display=filtered.length?'none':'block';
  if(prev)prev.disabled=page<=1; if(next)next.disabled=page>=pages;
  if(label)label.textContent=`Page ${page} of ${pages}`;
 }
 search?.addEventListener('input',()=>{page=1;apply();});
 category?.addEventListener('change',()=>{page=1;apply();});
 prev?.addEventListener('click',()=>{if(page>1){page--;apply();}});
 next?.addEventListener('click',()=>{const pages=Math.max(1,Math.ceil(filtered.length/pageSize));if(page<pages){page++;apply();}});
 if(cards.length)apply();
 document.querySelectorAll('[data-copy-prompt]').forEach(btn=>btn.addEventListener('click',async()=>{const target=document.getElementById(btn.dataset.copyPrompt);if(!target)return;try{await navigator.clipboard.writeText(target.textContent);btn.textContent='Copied';}catch(e){btn.textContent='Select and copy the prompt';}}));
})();
