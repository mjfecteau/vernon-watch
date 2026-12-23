import {historyFor,readAnswer} from './archie-stream.js?v=reply2';
import {animateArchie} from './archie-mascot.js?v=faces2';

// View adapter for the existing Cloudflare widget. Never parse or store a transcript
// outside the chat. Transport metadata and approved links drive the illustration.
export function mountArchie({root,widget,panel,field,messages,starters,approveLink,es}){
 const pick=(en,sp)=>es?sp:en;
 const find=s=>root.querySelector(s);
 const element=(tag,cl,t)=>{
  const el=document.createElement(tag);el.className=cl;
  if(t)el.textContent=t;
  return el;
 };
 const button=(cl,label)=>{
  const b=element('button',cl);b.type='button';b.title=label;b.setAttribute('aria-label',label);return b;
 };
 const sheet=element('link','archie-theme');sheet.rel='stylesheet';sheet.href='/archie-chat.css?v=stream1';root.append(sheet);
 const header=find('.chat-page-header-title'),actions=find('.chat-page-header-actions');
 const mascot=element('archie-mascot','archie-face');
 const show=animateArchie(mascot);
 const bio=element('div','bio');
 bio.append(element('strong','name','Archie'),element('span','role',pick('AI Activist','Activista de IA')));
 header.replaceChildren(mascot,bio);
 const clear=find('.clear-button');
 clear.textContent=pick('New chat','Nuevo chat');
 clear.title=pick('Clear this conversation and start a new chat','Borrar esta conversación e iniciar un nuevo chat');
 clear.setAttribute('aria-label',clear.textContent);
 clear.addEventListener('click',()=>field.focus({preventScroll:true}));
 const close=button('header-button close-archie',pick('Close and clear chat','Cerrar y borrar el chat'));
 close.innerHTML='<svg viewBox="0 0 24 24" width="23" height="23" aria-hidden="true" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="m5 5 14 14M19 5 5 19"/></svg>';
 actions.append(close);
 const send=find('.chat-send-button');
 const arrow='<svg width="23" height="23" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true"><path d="M12 20V4M5 11l7-7 7 7"/></svg>';
 send.innerHTML=arrow;
 send.setAttribute('aria-label',pick('Send message','Enviar mensaje'));
 const input=find('.chat-input-area');
 const stop=button('stop-reply',pick('Stop generation','Detener la respuesta'));
 stop.textContent=pick('Stop','Detener');
 stop.hidden=true;
 send.after(stop);
 const announce=element('div','reply-status');
 announce.setAttribute('role','status');
 announce.setAttribute('aria-atomic','true');
 input.append(announce);
 const note=element('div','chat-disclaimer',pick('AI can make mistakes. Check the original record.','La IA puede equivocarse. Consulte el documento original.'));
 input.append(note);
 // Keep the first disclaimer available for the existing print export.
 panel.querySelector('.chat-note > div').hidden=true;
 note.textContent+=pick(' A complaint alone does not prove misconduct.',' Una queja por sí sola no demuestra una falta.');
 const urgent=panel.querySelector('.urgent');
 panel.append(panel.querySelector('#chat-lifetime'),panel.querySelector('.chat-note'),urgent);
 // Place the actual existing questions in the welcome view, with their existing handlers.
 starters.slot='prompts';widget.append(starters);
 const mountEmpty=()=>{
  const empty=find('.chat-empty');
  if(!empty||empty.querySelector('slot'))return;
  const slot=element('slot','questions');slot.name='prompts';empty.append(slot);
 };
 messages.tabIndex=0;
 const tab=document.getElementById('ask-archie'),search=document.getElementById('officer-heading');
 // Enhance the existing button in place so focus and artwork stay put.
 const launcher=document.getElementById('archie-launcher');
 const small=launcher.querySelector('archie-mascot');
 const loading=document.getElementById('archie-loading');
 const motion=button('motion-switch',pick('Pause mascot animation','Pausar la animación de Archie'));
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const motionSetting=()=>{
  const paused=small.hasAttribute('paused');
  motion.setAttribute('aria-pressed',String(paused));
  motion.textContent=paused?pick('Resume animation','Reanudar animación'):pick('Pause animation','Pausar animación');
  motion.setAttribute('aria-label',motion.textContent);motion.title=motion.textContent;
  motion.hidden=media.matches;
 };
 motion.onclick=()=>{
  const value=!small.hasAttribute('paused');
  for(const m of [mascot,small])m.toggleAttribute('paused',value);motionSetting();
 };
 panel.querySelector('.chat-note').append(motion);
 media.addEventListener('change',motionSetting);motionSetting();
 const launchState=animateArchie(small);
 launcher.addEventListener('pointerenter',()=>launchState('hover'));
 launcher.addEventListener('pointerleave',()=>launchState('idle'));
 const dialog=panel.closest('#archie-dialog');
 if(dialog){
  // Preserve the underlying page, including its search, deep link and scroll.
  launcher.setAttribute('aria-controls',dialog.id);
  launcher.setAttribute('aria-haspopup','dialog');
  launcher.setAttribute('aria-expanded','false');
  launcher.onclick=()=>{
   dialog.showModal();
   dialog.scrollTop=0;
   launcher.setAttribute('aria-expanded','true');
   panel.focus({preventScroll:true});
   show('greeting');
  };
  close.onclick=()=>dialog.close();
  dialog.addEventListener('keydown',e=>{
   if(e.key==='Escape')e.stopPropagation();
  });
  dialog.addEventListener('click',e=>{
   if(e.target!==dialog)return;
   const box=dialog.getBoundingClientRect();
   if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)dialog.close();
  });
  dialog.addEventListener('close',()=>{
   panel.dispatchEvent(new Event('leave-chat'));
   launcher.setAttribute('aria-expanded','false');
   launcher.focus({preventScroll:true});
  });
 }else{
  let returnTo=tab;
  function entered(){
   launcher.hidden=!panel.hidden;
   launcher.setAttribute('aria-expanded',String(!panel.hidden));
   if(!panel.hidden)show('greeting');else show('idle');
  }
  new MutationObserver(entered).observe(panel,{attributes:true,attributeFilter:['hidden']});entered();
  const focusChat=()=>{
   window.scrollTo({top:panel.getBoundingClientRect().top+window.scrollY-12,behavior:'instant'});
   panel.focus({preventScroll:true});
  };
  tab.addEventListener('click',()=>{returnTo=tab;
   // Both handlers must finish before measuring the newly visible tab panel.
   requestAnimationFrame(()=>{if(!panel.hidden)focusChat()})});
  launcher.onclick=()=>{tab.click();returnTo=launcher};
  close.onclick=()=>{
   search.click();entered();returnTo.focus({preventScroll:true});
   if(returnTo===tab)tab.scrollIntoView({block:'center',behavior:'instant'});
  };
 }
 // A click outside clears the conversation, exactly as before. Escape should
 // not discard the visitor's work or interfere with a source record dialog.
 const typed=()=>{if(!pending&&!field.disabled)show(field.value.trim()?'listening':'idle')};
 field.addEventListener('input',typed);
 field.addEventListener('blur',()=>{if(mascot.state==='listening')show('idle')});
 field.addEventListener('focus',()=>{if(field.value.trim())typed()});
 // The snippet temporarily disables the composer. Retain keyboard intent
 // only for this send, and only while the visitor stays in the chat.
 let typing=false;
 field.addEventListener('keydown',event=>{
  if(event.key==='Enter'&&event.isComposing){event.stopImmediatePropagation();return}
  if(event.key==='Enter'&&!event.shiftKey&&field.value.trim())typing=true;
 },true);
 send.addEventListener('click',event=>{typing=event.detail===0&&!!field.value.trim()},true);
 let pending=null,version=0;
 const view=widget.chatView;
 const progress=element('div','archie-progress');
 progress.setAttribute('role','status');
 progress.hidden=true;
 input.before(progress);
 const stages={
  searching:pick('Searching records…','Buscando registros…'),
  reviewing:pick('Reviewing sources…','Revisando fuentes…'),
  preparing:pick('Preparing answer…','Preparando la respuesta…')
 };
 function clearProgress(){
  progress.hidden=true;
  progress.textContent='';
  stop.hidden=true;
  stop.disabled=false;
  send.hidden=false;
 }
 function reset(){
  clearProgress();
  announce.textContent='';
  version++;
  typing=false;
  pending=null;
  show('idle');
 }
 panel.addEventListener('leave-chat',reset);
 clear.addEventListener('click',reset);
 window.addEventListener('pagehide',reset);
 const results=()=>[...messages.querySelectorAll('.chat-message-assistant .chat-message-text')];
 function isRecord(link){
  const u=new URL(link.href);
  return /\.pdf$/i.test(u.pathname)||/^#record-/.test(u.hash)||/^CC-\d/.test(u.searchParams.get('complaints')||'');
 }
 // The snippet already sanitizes inline Markdown. Consume only its own DOM
 // nodes here. Table cells never interpret source text as HTML.
 function grid(el,lang){
  for(const separator of el.querySelectorAll('p')){
   const label=separator.textContent.trim().replace(/^\||\|$/g,'').split('|');
   if(label.length<2||label.length>12||!label.every(x=>/^:?-{2,}:?$/.test(x.trim())))continue;
   const head=separator.previousElementSibling;
   if(!head?.matches('p'))continue;
   const parse=(p,header)=>{
    const parts=[[]];
    for(const n of p.childNodes){
     if(n.nodeType!==Node.TEXT_NODE){parts.at(-1).push(n.cloneNode(true));continue}
     n.textContent.split('|').forEach((part,i)=>{
      if(i)parts.push([]);
      if(part.trim())parts.at(-1).push(part);
     });
    }
    if(p.textContent.trim().startsWith('|'))parts.shift();
    if(p.textContent.trim().endsWith('|'))parts.pop();
    if(parts.length!==label.length)return;
    const tr=document.createElement('tr');
    for(const [index,group] of parts.entries()){
     const cell=document.createElement(header?'th':'td');
     if(header)cell.scope='col';
     const format=label[index].trim();
     if(format.endsWith(':'))cell.className=format.startsWith(':')?'center':'number';
     cell.append(...group);
     tr.append(cell);
    }
    return tr;
   };
   const titles=parse(head,true);
   if(!titles)continue;
   const table=document.createElement('table');
   const body=table.createTBody();
   table.createTHead().append(titles);
   for(let p=separator.nextElementSibling;p?.matches('p');p=separator.nextElementSibling){
    const tr=parse(p,false);
    if(!tr)break;
    body.append(tr);
    p.remove();
   }
   if(!body.rows.length)continue;
   const wrap=element('div','answer-table');
   wrap.tabIndex=0;
   wrap.setAttribute('role','region');
   wrap.setAttribute('aria-label',lang==='es'?'Tabla de resultados':'Results table');
   wrap.append(table);
   head.replaceWith(wrap);
   separator.remove();
  }
 }
 let regenerate=false;
 function tools(row,msg,lang){
  const local=(en,sp)=>lang==='es'?sp:en;
  const text=row.querySelector('.chat-message-text');
  const metadata=row.querySelector('.chat-message-metadata');
  const links=[...text.querySelectorAll('a[href]')].filter(approveLink);
  const refs=links.filter(isRecord);
  for(const a of refs)a.classList.add(refs.length>3||a.closest('table')?'source-tag':'source-card');
  if(links.length&&!msg.incomplete){
   const sources=element('details','answer-sources');
   const list=element('ol','source-list');
   const seen=new Set();
   for(const a of links){
    if(seen.has(a.href))continue;
    seen.add(a.href);
    const u=new URL(a.href);
    const link=a.cloneNode(true);
    link.className='';
    const item=element('li','');
    item.append(link);
    const name=u.pathname.split('/').filter(Boolean).at(-1);
    const page=u.hash.match(/^#page=(\d+)/)?.[1]||u.hash.match(/^#record-[0-9a-f]{20}-(\d+)$/)?.[1];
    const source=u.origin!==location.origin?u.hostname:
     name?.endsWith('.pdf')?'PDF':'Vernon Watch';
    const locationText=source+(page?' · '+local('Page ','Página ')+page:'');
    item.append(element('span','source-origin',locationText));
    list.append(item);
   }
   const title=local(seen.size===1?'Source':'Sources',seen.size===1?'Fuente':'Fuentes');
   sources.append(element('summary','',title+' ('+seen.size+')'),list);
   sources.open=!!msg.expanded;
   sources.addEventListener('toggle',()=>{msg.expanded=sources.open});
   metadata.before(sources);
  }
  metadata.lang=lang;
  if(!msg.incomplete&&!msg.failed){
   const label=local('Copy response','Copiar respuesta');
   const copy=button('reply-action copy-response',label);
   copy.textContent=local('Copy','Copiar');
   copy.onclick=async()=>{
    try{
     // Preserve links and table columns when pasted into another app.
     const body=msg.content.replace(/\]\((\/(?!\/)[^)\s]*)\)/g,(_,path)=>']('+location.origin+path+')');
     await navigator.clipboard.writeText(body);
     if(!copy.isConnected)return;
     copy.textContent=local('Copied','Copiado');
     announce.textContent=local('Response copied.','Respuesta copiada.');
     setTimeout(()=>{copy.textContent=local('Copy','Copiar')},2000);
    }catch{
     if(!copy.isConnected)return;
     const range=document.createRange();
     range.selectNodeContents(text);
     const selection=window.getSelection();
     selection.removeAllRanges();selection.addRange(range);
     copy.textContent=local('Select and copy','Seleccionar y copiar');
     announce.textContent=local('Use your device’s Copy command.','Use la opción de copiar de su dispositivo.');
    }
   };
   metadata.append(copy);
  }
  if(msg===view.messages.at(-1)){
   const retry=button('reply-action regenerate',local('Regenerate response','Volver a generar la respuesta'));
   retry.textContent=local('Regenerate','Regenerar');
   retry.onclick=()=>{
    if(view.isStreaming||msg!==view.messages.at(-1))return;
    const prompt=view.messages.at(-2);
    if(prompt?.role!=='user')return;
    view.setMessages(view.messages.slice(0,-2));
    regenerate=true;
    widget.sendMessage(prompt.content);
    stop.focus({preventScroll:true});
   };
   metadata.append(retry);
  }
 }
 function format(){
  mountEmpty();
  const rows=messages.querySelectorAll('.chat-message');
  for(const [i,row] of rows.entries()){
   const msg=view.messages[i];
   if(!msg)continue;
   const el=row.querySelector('.chat-message-text');
   if(msg.role==='user'){
    if(el)el.textContent=msg.content;
    continue;
   }
   const streaming=!!row.querySelector('.chat-streaming');
   const face=element('archie-mascot','archie-face');
   face.setAttribute('paused','');
   face.state=msg.pose||(streaming?'thinking':'idle');
   row.querySelector('.chat-message-avatar').prepend(face);
   if(!el||streaming)continue;
   const lang=msg.lang||(es?'es':'en');
   el.lang=lang;
   if(msg.incomplete)el.textContent=msg.content;
   grid(el,lang);
   for(const br of el.querySelectorAll('br+br,p+br:has(+p)'))br.remove();
   tools(row,msg,lang);
  }
 }
 // A snippet redraw rebuilds all message nodes. Enhance once per redraw, not
 // on each streamed token, and let the snippet handle plain-text deltas.
 const bubble=view.renderMessage.bind(view);
 view.renderMessage=(message,streaming)=>bubble(message.role==='user'?{...message,content:'…'}:message,streaming);
 const render=view.renderMessages.bind(view);
 view.renderMessages=(...args)=>{render(...args);format()};
 format();
 function filingGuide(u){
  return u.hash==='#complaints'||u.pathname==='/FormCenter/Police-6'||
   ['/guide/mvpd-complaint-en.pdf','/guide/mvpd-complaint-es.pdf'].includes(u.pathname);
 }
 function follow(links,empty,lang){
  const pick=(en,sp)=>lang==='es'?sp:en;
  const options=[];
  const urls=links.map(a=>new URL(a.href));
  // A comparison can cite several cases. Only suggest an appeal for a single one.
  const packets=new Set(urls.map(u=>u.pathname.match(/\/library\/2026\/(\d{3}[A-D]?)\.pdf$/)?.[1]).filter(Boolean));
  const packet=packets.size===1?[...packets][0]:null;
  if(empty)return;
  const query=view.messages.at(-2)?.content||'';
  if(results().at(-1)?.querySelector('table')&&/\b(?:officers?|agentes?|quejas?|complaints?|sustained|fundadas?)\b/i.test(query+' '+results().at(-1).textContent)){
   options.push(pick('How many of those were sustained?','¿Cuántas de esas quejas fueron fundadas?'),
    pick('Show me the original documents.','Muéstreme los documentos originales.'));
   if(results().at(-1).querySelectorAll('tbody tr').length>1)
    options.push(pick('Compare the first two officers.','Compare a los dos primeros agentes.'));
  }else if(urls.some(u=>['#foil','#article-78'].includes(u.hash))&&/\b(?:foil|appeal|apelación|apelacion)\b/i.test(query)){
   if(!/appeal|apel|art[ií]c/i.test(query))
    options.push(pick('What if no one answers my FOIL request?','¿Qué pasa si nadie responde a mi solicitud FOIL?'));
   if(!/art[ií]c/i.test(query))
    options.push(pick('What if the City ignores my FOIL appeal?','¿Qué pasa si la Ciudad ignora mi apelación FOIL?'));
  }else if(packet&&/\b(?:appeal|reversal|apelación|revocación)\b/i.test(results().at(-1).textContent)){
   options.push(pick('How do I request my complete complaint packet?','¿Cómo pido el expediente completo de mi queja?'));
  }else if(packet){
   const ref='CC-2026-'+packet;
   options.push(pick('Was '+ref+' appealed?','¿Se apeló la queja '+ref+'?'));
  }else if(urls.some(u=>u.searchParams.get('group')==='S')){
   options.push(pick('Which ones?','¿Cuáles?'),pick('What percentage is that?','¿Qué porcentaje es eso?'));
  }else if(urls.some(u=>u.searchParams.get('complaints')==='2026')){
   options.push(pick('How many were substantiated in 2026?','¿Cuántas quejas se consideraron fundadas en 2026?'));
  }else if(urls.some(filingGuide)){
   options.push(pick('How do I request body camera footage?','¿Cómo pido el video de la cámara corporal?'));
  }else if(links.some(isRecord)){
   options.push(pick('How do I save this chat?','¿Cómo guardo este chat?'));
  }else if(urls.some(u=>u.pathname.endsWith('/library/'))){
   options.push(pick('How do I find a complaint?','¿Cómo busco una queja?'));
  }
  const next=options.filter(x=>x.toLowerCase()!==query.toLowerCase()).slice(0,3);
  if(!next.length)return;
  const box=element('div','follow-up');box.lang=lang;box.setAttribute('role','group');box.setAttribute('aria-label',pick('Follow-up questions','Preguntas relacionadas'));
  for(const option of next){
   const b=element('button','next-question',option);b.type='button';
   b.onclick=()=>{if(!field.disabled){widget.sendMessage(option);find('.chat-messages').focus({preventScroll:true})}};
   box.append(b);
  }
  messages.append(box);
 }
 function finish(job){
  if(job!==pending||job.id!==version)return;
  const restoreFocus=job.typing||root.activeElement===stop||job.stopped;
  clearProgress();
  pending=null;
  if(restoreFocus&&!panel.hidden&&!document.hidden&&
      (document.activeElement===document.body||document.activeElement===widget)){
   field.focus({preventScroll:true});
  }
  const reply=results().at(-1);
  if(!reply)return;
  const links=[...reply.querySelectorAll('a[href]')].filter(approveLink);
  const empty=job.kind==='unverified';
  const found=links.some(isRecord);
  const outcome=empty?'no-results':links.some(a=>filingGuide(new URL(a.href)))?'empathy':found?'found':job.kind==='clarify'?'thinking':'idle';
  job.msg.pose=job.stopped?'idle':job.error?'error':job.search==='emergency'?'empathy':job.pose||outcome;
  show(job.msg.pose);
  const face=reply.closest('.chat-message-assistant').querySelector('archie-mascot');
  if(face)face.state=job.msg.pose;
  announce.lang=job.lang;
  announce.textContent=job.msg.incomplete?reply.textContent:(job.lang==='es'?'Respuesta lista.':'Answer ready.');
  if(!empty&&!job.msg.boundary&&!job.error&&!['clarify','unverified'].includes(job.kind))follow(links,empty,job.lang);
  // Keep the visitor's question and the beginning of Archie's reply visible after final render.
  requestAnimationFrame(()=>{
   if(version!==job.id||!reply.isConnected)return;
   const top=messages.getBoundingClientRect().top;
   const ask=messages.querySelectorAll('.chat-message-user')[view.messages.length/2-1];
   if(!ask)return;
   const y=ask.getBoundingClientRect().top-top;
   if(y<10||y>messages.clientHeight-120)messages.scrollTop+=y-12;
  });
 }
 // The vendor's parser accepts a truncated stream as a complete answer.
 // Keep its composer and cancellable request but require a confirmed end before
 // enabling citation, copy and follow-up controls or reusing a turn as context.
 const client=view.client;
 const showError=view.showErrorInMessage.bind(view);
 view.showErrorInMessage=(id,notice)=>{
  const last=view.messages.at(-1);
  if(last?.id===id&&last.incomplete)last.content=notice;
  else showError(id,notice);
 };
 stop.onclick=()=>{
  if(!pending||!view.isStreaming)return;
  pending.stopped=true;
  stop.disabled=true;
  view.currentChatAbortController?.abort();
 };
 client.chat=async function*(question,{signal}){
  const msg=view.messages.at(-1);
  const job={id:++version,msg,typing,lang:es?'es':'en'};
  const body={messages:[...historyFor(view.messages.slice(0,-2)),{role:'user',content:question}],stream:true,archieStream:true};
  if(regenerate)body.regenerate=true;
  regenerate=false;
  typing=false;
  pending=job;
  announce.textContent='';
  show('thinking');
  send.hidden=true;
  stop.hidden=false;
  progress.hidden=false;
  progress.textContent=pick('Sending question…','Enviando pregunta…');
  function update({meta,progress:stage}){
   if(job!==pending||signal.aborted)return;
   if(meta){
    if(meta.kind)job.kind=meta.kind;
    if(meta.search)job.search=meta.search;
    if(meta.lang==='en'||meta.lang==='es')job.lang=meta.lang;
    if(['sad','empathy','laughing','greeting'].includes(meta.pose))job.pose=meta.pose;
    msg.lang=job.lang;
    msg.boundary=['privacy','private','refusal','safety','restricted'].includes(job.kind)||job.search==='emergency';
    msg.failed=job.error=['rate-limit','timeout','format','busy','index','unavailable'].includes(job.kind);
   }
   if(Object.hasOwn(stages,stage)){
    progress.textContent=stages[stage];
    show(stage==='searching'?'searching':'thinking');
   }
  }
  // Bound both the initial fetch and a stalled response body. Capture this
  // request's controller so an old timer can never cancel the next turn.
  const controller=view.currentChatAbortController;
  const deadline=setTimeout(()=>{
   if(job===pending&&!signal.aborted){
    job.timedOut=true;
    controller.abort();
   }
  },45000);
  try{
   const response=await client.request(body,'chat/completions',signal,{headers:{'X-Archie-Stream':'1'}});
   update({meta:{kind:response.headers.get('X-Records-Result'),
    search:response.headers.get('X-Records-Search'),pose:response.headers.get('X-Archie-Pose'),
    lang:response.headers.get('Content-Language')?.toLowerCase().split('-')[0]}});
   for await(const part of readAnswer(response,signal,update)){
    if(job!==pending||signal.aborted)return;
    progress.hidden=true;
    yield {type:'text',message:part};
   }
  }catch{
   if(job!==pending)return;
   job.error=msg.incomplete=true;
   if(job.timedOut)throw Error(pick('The answer took too long. Please try again.','La respuesta tardó demasiado. Inténtelo de nuevo.'));
   throw Error(job.stopped?pick('Stopped.','Respuesta detenida.'):
    pick('The answer was interrupted. Please try again.','Se interrumpió la respuesta. Inténtelo de nuevo.'));
  }finally{clearTimeout(deadline)}
 };
 new MutationObserver(()=>{
  if(!field.disabled)send.innerHTML=arrow;
  if(!field.disabled&&pending)finish(pending);
  else if(!field.disabled&&!messages.querySelector('.chat-message'))reset();
 }).observe(field,{attributes:true,attributeFilter:['disabled']});
 // The native popover works even while the module graph is downloading.
 // Only honor a click that the visitor hasn't dismissed or cancelled.
 const openRequested=loading?.hidePopover && loading.matches(':popover-open');
 launcher.removeAttribute('popovertarget');
 if(openRequested)loading.hidePopover();
 loading?.remove();
 if(openRequested)launcher.click();

}
