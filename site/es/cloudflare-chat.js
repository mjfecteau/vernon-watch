import {mountArchie} from '/archie-ui.js?v=reply2';
// Cloudflare's chat-page-snippet owns the composer and the current exchange.
import '../cloudflare/search-snippet.chat.es.js?v=fresh1';

const template = document.getElementById('component');
const config = template.content.querySelector('chat-page-snippet');
const widget = document.createElement('chat-page-snippet');
for (const attr of config.attributes) widget.setAttribute(attr.name, attr.value);
widget.translations = JSON.parse(config.getAttribute('translations'));
const spanish=document.documentElement.lang==='es';
const welcome=spanish?['Hola, soy Archie, activista de IA de Vernon Watch.','Puedo ayudarle a buscar quejas policiales, explorar registros públicos, entender las conclusiones y encontrar documentos originales. ¿Qué le gustaría investigar?']:['Hi, I’m Archie, Vernon Watch’s AI Activist.','I can help you search police complaints, explore public records, understand findings and locate original documents. What would you like to investigate?'];
const translations={...widget.translations,chatEmptyTitle:welcome[0],chatEmptyDescription:welcome[1],loadingMessages:[spanish?'Preparando la respuesta…':'Preparing a reply…']};
widget.setAttribute('translations',JSON.stringify(translations));widget.translations=translations;
document.getElementById('chat-fallback').replaceWith(widget);
const root = widget.shadowRoot;
root.querySelector('.toggle-sidebar-button').remove();
root.querySelector('.chat-sidebar').remove();
const field = root.querySelector('.chat-input');
const messages = root.querySelector('.chat-messages');
const starters = document.getElementById('starters');
const styles = document.createElement('style');
styles.textContent = `
  .chat-page-container {position:relative;isolation:isolate}
  .chat-messages {overscroll-behavior:contain;padding:1.3rem;scrollbar-gutter:stable}
  .chat-message {max-width:min(92%, 48rem);flex:none}
  .chat-message-content {min-width:0}
  .chat-message-text {overflow-wrap:anywhere;line-height:1.6}
  .chat-message-text p {margin:0 0 .45em}
  .chat-message-text p:last-child {margin-bottom:0}
  .chat-message-text a {color:#094cb6;text-underline-offset:3px;font-weight:600}
  .chat-message-user a {color:inherit}
  .chat-message-text br {display:block;content:"";margin:.38rem 0}
  .chat-message-text p:has(a) {font-size:.9rem}
  .chat-message-text p:has(strong) {margin-bottom:.25rem}
  .chat-message-bubble {padding:.8rem 1rem}
  .chat-input-area {padding:1rem;background:white}
  .chat-input {min-height:44px;line-height:1.5;font-size:16px;border-radius:10px}
  .chat-send-button {min-height:44px;align-self:end;border-radius:10px}
  .chat-empty {padding:1.2rem;gap:.5rem}
  .chat-empty-icon {color:#105ad5;width:42px;height:42px;opacity:1}
  .chat-empty-title {font-size:1.3rem;letter-spacing:-.025em}
  .chat-empty-description {max-width:24rem;font-size:.95rem;line-height:1.55}
  .chat-page-header-title svg {display:none}
  .chat-page-header {background:#f4f8ff;min-height:64px;height:auto;padding:.5rem 1rem;gap:.45rem;flex-wrap:wrap}
  .chat-page-header-actions {flex-wrap:wrap;gap:.4rem}
  .header-button {min-height:40px}
  .print-chat {color:#094cb6;font-weight:600}
  .print-chat:disabled {color:#63748b;cursor:default}
  @media(max-width:540px){
    .header-button {font-size:.85rem;min-height:42px}
    .chat-page-header-actions {margin-left:auto}
    .clear-button svg {display:none}
  }
  button:focus-visible {outline:2px solid #135bc2;outline-offset:2px}
  @media(max-width:991px) {
    .chat-page-header {padding:0 .7rem}
    .chat-messages {padding:.85rem;scrollbar-gutter:auto}
    .chat-message {max-width:97%}
    .chat-message-avatar {display:none}
    .chat-message-bubble {padding:.7rem .85rem}
    .chat-message-content {max-width:100%}
    .chat-input-area {padding:.7rem}
    .chat-page-header-title {font-size:1rem}
    .chat-page-header-left {gap:.5rem}
    .header-button {padding:0 .6rem}
    .chat-input {min-width:0}
    .chat-send-button {min-width:4rem;padding:0 .75rem}
  }
  @media(max-width:374px) {
    .chat-page-header {padding:.5rem .6rem}
    .chat-page-header-actions {flex-wrap:nowrap;max-width:100%}
    .header-button {padding:0 .45rem;font-size:.8rem}
  }
  @media(prefers-reduced-motion:reduce) {* {transition:none!important;animation:none!important}}
`;
root.append(styles);
field.maxLength = 1200;
messages.setAttribute('role','log');
// Announce only the completed reply. Re-reading the full transcript as the
// widget rebuilds it on each turn makes screen readers difficult to use.
messages.setAttribute('aria-live','off');
messages.setAttribute('aria-label',spanish?'Conversación con Archie':'Conversación sobre registros');
field.autocomplete='off';
const es=document.documentElement.lang==='es';
const panel=document.getElementById('assistant');
const printButton=document.createElement('button');
printButton.type='button';
printButton.className='header-button print-chat';
printButton.textContent=es?'Imprimir / Guardar PDF':'Print / Save PDF';
const clearButton=root.querySelector('.clear-button');
clearButton.before(printButton);
const buttons=starters.querySelectorAll('button');
function updateActions(){
  for(const button of buttons)button.disabled=field.disabled;
  printButton.disabled=field.disabled || !messages.querySelector('.chat-message-text');
}
new MutationObserver(updateActions).observe(field,{attributes:true,attributeFilter:['disabled']});
new MutationObserver(updateActions).observe(messages,{childList:true});
updateActions();

// Only a user-initiated print makes a temporary, full-length transcript.
// Clone the formatted, checked messages, never the input, search results or page.
let printing=false;
function discardTranscript(){
  document.getElementById('archie-print')?.remove();
  printing=false;
}
function makeTranscript(){
  if(printing || printButton.disabled || document.querySelector('dialog[open]:not(#archie-dialog)'))return;
  checkLinks();
  const paper=document.createElement('article');
  paper.id='archie-print';
  const add=(tag,text)=>{
    const node=document.createElement(tag);
    node.textContent=text;
    paper.append(node);
  };
  add('div','VERNON WATCH    /    vernonwatch.com');
  add('h1',es?'Conversación con Archie':'Conversation with Archie');
  add('time',new Date().toLocaleString(es?'es-US':'en-US',{dateStyle:'long',timeStyle:'short'}));
  for(const row of messages.querySelectorAll('.chat-message')){
    const text=row.querySelector('.chat-message-text');
    if(!text)continue;
    add('h2',row.classList.contains('chat-message-user')?(es?'Usted':'You'):'Archie');
    const copy=text.cloneNode(true);
    for(const link of copy.querySelectorAll('a[href]'))link.href=link.href;
    for(const table of copy.querySelectorAll('table')){
      table.style.cssText='width:100%;border-collapse:collapse;font-size:10pt';
      for(const cell of table.querySelectorAll('td,th'))cell.style.cssText='text-align:left;padding:4pt;border:1px solid #b1bed0';
    }
    paper.append(copy);
  }
  add('aside',panel.querySelector('.chat-note > div').textContent.trim());
  paper.style.display='none';
  document.body.append(paper);
  printing=true;
}
window.addEventListener('beforeprint',makeTranscript);
window.addEventListener('afterprint',discardTranscript);
printButton.addEventListener('click',()=>{
  makeTranscript();
  if(!printing)return;
  try { window.print(); } catch { discardTranscript(); }
});

function clearDraft(){
  field.value='';
  field.style.height='auto';
  discardTranscript();
}
function resetChat(){
  clearDraft();
  widget.clearChat();
  messages.scrollTop=0;
  updateActions();
}
clearButton.addEventListener('click',clearDraft);
panel.addEventListener('leave-chat',resetChat);
// A page can be frozen and later restored without re-running this module.
window.addEventListener('pagehide',resetChat);
window.addEventListener('pageshow',event=>{if(event.persisted)resetChat()});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && !printing)resetChat();
});
// Keep same-page citations usable while the visitor reads the cited evidence.
document.addEventListener('click',event=>{
  if(printing || panel.contains(event.target) || event.target.closest('#detail,#ask-archie'))return;
  if(field.value || widget.getMessages().length)resetChat();
});

for(const button of buttons)button.addEventListener('click',()=>{
  if(field.disabled)return;
  widget.scrollIntoView({block:'nearest'});
  widget.sendMessage(button.textContent);
  messages.focus({preventScroll:true});
});
starters.hidden=false;

// Keep same-site citations attached to the conversation. Modified clicks can still open a new tab.
root.addEventListener('click',event=>{
 const a=event.target.closest('a[href]');
 if(!a||event.button!==0||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
 const u=new URL(a.href,location.href);
 // On a category page, follow record URLs to the actual record viewer.
 // A guide citation on this same page needs the dialog out of the way.
 const dialog=panel.closest('#archie-dialog');
 if(dialog){
  if(u.origin===location.origin&&u.pathname===location.pathname&&u.search===location.search&&u.hash)dialog.close();
  return;
 }
 if(u.origin!==location.origin||!['/','/es/'].includes(u.pathname)||!/^#record-[a-f0-9]{20}-[1-9]\d{0,3}$/.test(u.hash))return;
 event.preventDefault();
 location.hash=u.hash;
});

// Restrict interactive links, including restored conversation history.
const externalSources = new Set(['www.911.gov','www.mountvernonny.gov','www.recreation.cmvny.com','youthbureau.cmvny.com','www.justice.gov','www.nysenate.gov','www.criminaljustice.ny.gov','criminaljustice.ny.gov','www.nycourts.gov','opengovernment.ny.gov']);
function approveLink(anchor){
 let u;
 try{u=new URL(anchor.getAttribute('href'),location.href)}catch{return false}
 if(u.username||u.password)return false;
 if(u.origin===location.origin&&['/database/','/es/database/'].includes(u.pathname)){
  return ((u.search==='?view=people'&&!u.hash)||(!u.search&&u.hash==='#research'))&&!!anchor.closest('.chat-message-assistant .chat-message-text, .chat-message-assistant .answer-sources .source-list');
 }
 if(['https://nyopengov.org/foil-toolkit/','https://troopers.ny.gov/investigative-and-other-records-requests'].includes(u.href))return true;
 if(u.origin===location.origin && !u.search && ['/about/','/es/about/','/resources/','/es/resources/','/resources/mount-vernon-article-78.pdf'].includes(u.pathname))return true;
 if(u.origin===location.origin)return /^\/library\/originals\/(?:CC-2023-MV-5805|[a-f0-9]{20})\.pdf$/.test(u.pathname)||/^\/library\/2026\/(?:\d{3}[A-D]?|memo)\.pdf$/.test(u.pathname)||/^\/library\/decisions\/[0-9a-f]{20}\.pdf$/.test(u.pathname)||/^\/(?:es\/)?records-room\/(?:[0-9a-f]{20}\.pdf)?$/.test(u.pathname)||['/library/','/es/library/','/records-room/department/','/es/records-room/department/','/news/','/es/news/','/app/','/es/app/','/news/','/es/news/'].includes(u.pathname)||(['/','/es/'].includes(u.pathname)&&/^#(?:collection|assistant|record-[0-9a-f]{20}-\d+)$/.test(u.hash))||
  /^\/(?:es\/)?guide\/(?:[a-z0-9-]+\.pdf)?$/.test(u.pathname);
 if(u.protocol!=='https:')return false;
 return externalSources.has(u.host);
}
function checkLinks(){
 for(const a of messages.querySelectorAll('a[href]')){
  if(!approveLink(a)){a.removeAttribute('href');continue}
  a.setAttribute('rel','noopener noreferrer');
 }
}
new MutationObserver(checkLinks).observe(messages,{childList:true,subtree:true,attributes:true,attributeFilter:['href']});
checkLinks();
root.addEventListener('click',event=>{
 const a=event.target.closest('a[href]');
 if(a&&!approveLink(a)){event.preventDefault();event.stopImmediatePropagation()}
},true);

mountArchie({root,widget,panel,field,messages,starters,approveLink,es});
