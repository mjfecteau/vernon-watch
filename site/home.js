'use strict';
(()=>{
 const query=document.getElementById('query'),fullHint=query.placeholder;
 const compact=matchMedia('(max-width: 1099.98px)');
 function hint(){
  query.placeholder=compact.matches?(document.documentElement.lang==='es'?'Nombre, caso o placa':'Name, case or shield'):fullHint;
 }
 compact.addEventListener('change',hint);hint();
 const tabs=[...document.querySelectorAll('.lookup-tabs [role="tab"]')];
 const panes=tabs.map(t=>document.getElementById(t.getAttribute('aria-controls')));
 function select(i,navigate){
  if(i===0&&!panes[1].hidden)panes[1].dispatchEvent(new Event('leave-chat'));
  tabs.forEach((t,j)=>{
   t.setAttribute('aria-selected',String(i===j)); t.tabIndex=i===j?0:-1;
   panes[j].hidden=i!==j;
  });
  if(navigate){
   history.replaceState(null,'',i?'#assistant':'#officers');
   dispatchEvent(new Event('hashchange'));
   const rect=tabs[i].getBoundingClientRect();
   if(rect.bottom>innerHeight*.5||rect.top<0)document.getElementById('officers').scrollIntoView({block:'start',behavior:'instant'});
  }
 }
 tabs.forEach((t,i)=>{
  t.addEventListener('click',()=>select(i,true));
  t.addEventListener('keydown',e=>{
   const next={ArrowLeft:1-i,ArrowRight:1-i,Home:0,End:1}[e.key];
   if(!Number.isInteger(next))return;
   e.preventDefault();tabs[next].focus();select(next,true);
  });
 });
 function byHash(){
  if(location.hash==='#assistant')select(1,false);
  else if(!location.hash||location.hash==='#officers')select(0,false);
 }
 byHash();addEventListener('hashchange',byHash);
 const hits=document.querySelector('.hits'),status=document.getElementById('officer-status');
 function visible(){hits.hidden=!status.textContent}
 new MutationObserver(visible).observe(status,{childList:true,subtree:true,characterData:true});visible();
})();
