(()=>{
 const nav=document.getElementById('nav');
 const menu=document.getElementById('menu');
 const close=()=>window.bootstrap?.Collapse.getInstance(nav)?.hide();
 const current=nav.querySelector('[aria-current]');
 const foil=nav.querySelector('a[href$="/guide/#footage"]');
 if(current && foil && current.pathname===foil.pathname){
  function indicate(){
   const atFootage=['#footage','#audit','#request','#copy-request'].includes(location.hash);
   current.removeAttribute('aria-current');foil.removeAttribute('aria-current');
   (atFootage?foil:current).setAttribute('aria-current',atFootage?'location':'page');
  }
  window.addEventListener('hashchange',indicate);
  window.addEventListener('pageshow',indicate);
  indicate();
 }
 nav.addEventListener('click',e=>{
  if(e.target.closest('a'))close();
 });
 nav.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&nav.classList.contains('show')){close();menu.focus()}
 });
})();
