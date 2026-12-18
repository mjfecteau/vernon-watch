const links=[...document.querySelectorAll('.contents a')].sort((a,b)=>document.querySelector(a.hash).compareDocumentPosition(document.querySelector(b.hash))&Node.DOCUMENT_POSITION_FOLLOWING?-1:1);
function indicate(){
 const visible=links.filter(link=>document.querySelector(link.hash).getBoundingClientRect().top<=105);
 const active=window.scrollY+innerHeight>=document.documentElement.scrollHeight-3 ? links.at(-1) : visible.at(-1)||links[0];
 for(const link of links)if(link===active)link.setAttribute('aria-current','location');else link.removeAttribute('aria-current');
}
addEventListener('scroll',indicate,{passive:true});indicate();
for(const [button,field,status] of [['copy-request','request','copy-message'],['copy-file','file-request','file-message']]){
 document.getElementById(button).onclick=async()=>{
 const area=document.getElementById(field),msg=document.getElementById(status);
 try{await navigator.clipboard.writeText(area.value);msg.textContent='Modelo copiado. Reemplace los campos entre corchetes antes de enviarlo.'}
 catch{area.focus();area.select();msg.textContent='Se seleccionó el modelo. Use la opción de copiar de su dispositivo.'}
};
}
// Wait for the mobile menu to finish collapsing before jumping down the
// long guide. WebKit otherwise measures the anchor while the header moves.
const guideNav=document.getElementById('nav');
const footage=guideNav.querySelector('a[href$="/guide/#footage"]');
footage.addEventListener('click',event=>{
 if(event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey)return;
 const menu=window.bootstrap?.Collapse.getInstance(guideNav);
 if(!menu||!guideNav.matches('.show,.collapsing')||footage.pathname!==location.pathname||location.search)return;
 event.preventDefault();
 guideNav.addEventListener('hidden.bs.collapse',()=>{
  if(location.hash!==footage.hash)location.hash=footage.hash;
  document.getElementById('footage').scrollIntoView({behavior:'instant',block:'start'});
 },{once:true});
 if(guideNav.classList.contains('collapsing')){
  guideNav.addEventListener('shown.bs.collapse',()=>menu.hide(),{once:true});
 }else menu.hide();
});
