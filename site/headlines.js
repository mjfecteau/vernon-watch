'use strict';
(async()=>{
 const section=document.getElementById('wire'),list=document.getElementById('headlines');
 const es=document.documentElement.lang==='es';
 try{
  const r=await fetch('/news/headlines.json',{credentials:'omit',signal:AbortSignal.timeout(6500)});
  if(!r.ok)return;
  const {items,checked,available,sources,lastSuccess}=await r.json();
  for(const item of items){
   const url=new URL(item.url);
   if(url.protocol!=='https:'||!['www.justice.gov','mountvernonny.gov','www.mountvernonny.gov'].includes(url.hostname))continue;
   const li=document.createElement('li'),a=document.createElement('a'),meta=document.createElement('small');
   a.href=url.href;a.rel='noopener noreferrer';a.lang='en';a.textContent=item.title;
   meta.textContent=item.source+' · '+item.date;
   li.append(meta,a);list.append(li);
  }
  if(list.children.length){
   const when=lastSuccess||(available?checked:null);
   const stamp=when?new Date(when).toLocaleString(es?'es-US':'en-US',{dateStyle:'medium',timeStyle:'short'}):'';
   const msg=available===0?(es?'Últimos titulares guardados. Las fuentes no responden.':'Previously saved headlines. Official feeds are unavailable.'):
    available<sources?(es?'Algunas fuentes no responden.':'Some official feeds are unavailable.'):'';
   document.getElementById('checked').textContent=[stamp?(es?'Última consulta con éxito · ':'Last successful check · ')+stamp:'',msg].filter(Boolean).join(' ');
   section.hidden=false;
  }
 }catch{} // The reviewed, dated entries always remain available.
})();
