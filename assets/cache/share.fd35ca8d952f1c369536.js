(function(){
  'use strict';
  document.querySelectorAll('[data-share-page]').forEach(function(button){
    button.addEventListener('click',async function(){
      var status=button.parentElement.querySelector('[data-share-status]');
      var data={title:document.title,text:'Explore this WordToPDF page',url:window.location.href};
      button.disabled=true;
      try{
        if(navigator.share){await navigator.share(data);if(status)status.textContent='Share options opened.';}
        else if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(window.location.href);if(status)status.textContent='Page link copied.';}
        else if(status){status.textContent='Copy this page URL from your browser address bar.';}
      }catch(error){
        if(error&&error.name!=='AbortError'&&status)status.textContent='Sharing was unavailable. Copy the page URL from the address bar.';
      }finally{button.disabled=false;}
    });
  });
})();
