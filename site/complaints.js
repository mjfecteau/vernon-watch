'use strict';
const complaintLabels={
 adjudication:['Final notice','Aviso final'],letter:['Department letter','Carta del departamento'],review:['Internal review','Revisión interna'],report:['Investigation report','Informe de investigación'],conflicting:['Reviewers disagree','Los revisores discrepan'],recommendation:['Recommendation','Recomendación'],unclear:['Outcome not verified','Resultado sin verificar'],
 substantiated:['Substantiated','Comprobada'],unsubstantiated:['Unsubstantiated','No comprobada'],exonerated:['Exonerated','Exoneración'],unfounded:['Unfounded','Infundada'],disputed:['Disputed','En disputa'],
 founded:['Founded','Fundada'],'partly founded':['Founded in part','Fundada en parte'],'no evidence of misconduct or policy violations':['No evidence of misconduct or policy violations','Sin pruebas de conducta indebida ni infracciones de las normas']
};

const langIndex=Number(document.documentElement.lang==='es');
const ui=(en,es)=>langIndex?es:en;
const labelCase=k=>complaintLabels[k][langIndex];
const departmentView=!!document.querySelector('[data-collection="department"]');
let originalsMode='';
function inCollection(doc){
 if(originalsMode==='all')return true;
 if(originalsMode==='1')return complaintFileIds.has(doc.id)||previousFileIds.has(doc.id);
 return complaintFileIds.has(doc.id)!==departmentView;
}
function fullFileLink(d){
 const ref=complaintHeadings[d.id]?.ref;
 const text=ref?ui('Open full complaint packet','Abrir expediente completo'):ui('Open original','Abrir original');
 const count=d.pages+ui(d.pages===1?' page':' pages',d.pages===1?' página':' páginas');
 const label=text+' · '+(ref?ref+' · ':'')+count;
 const form=d.id==='c890166677a8aa6267a0'?'<a class="fw-semibold packet-form" href="'+esc(validUrl(d.url).split('?')[0])+'#page=11" target="_blank" rel="noopener">'+ui('Complaint form · pp. 11–13','Formulario de queja · págs. 11–13')+' ↗</a>':'';
 return '<a class="full-file fw-semibold" href="'+esc(validUrl(d.url))+'" target="_blank" rel="noopener" aria-label="'+esc(label)+'">'+text+' (PDF) · '+count+' ↗</a>'+form;
}
function originalResult(d,heading){
 const complaint=complaintFileIds.has(d.id);
 const type=complaint?ui('Complaint file','Expediente de queja'):previousFileIds.has(d.id)?ui('Related record','Documento relacionado'):ui('Department record','Expediente del departamento');
 return '<article class="card border-0 shadow-sm p-3 mb-3" data-original="'+d.id+'"><div class="small text-secondary mb-1">'+type+'</div>'+
  '<h3 class="h6 mb-0 fw-bold text-break">'+esc(complaintHeadingLabel(d.id,heading))+'</h3>'+referenceLine(d)+recordRoles(d.id,heading)+originalNote(d)+'<div class="record-actions mt-2">'+fullFileLink(d)+'<button data-detail="'+d.id+'">'+ui('View summary','Ver resumen')+'</button></div></article>';
}
function setOriginals(mode){
 if(departmentView)return;
 originalsMode=mode;
 const nav=$('#original-nav');
 if(!nav)return;
 if(!nav.dataset.initial)nav.dataset.initial=nav.innerHTML;
 nav.innerHTML=mode?'<a href="'+caseRoot+'" class="small fw-semibold">'+ui('← Back to all listings','← Volver a la biblioteca')+'</a>'+
  '<a class="small fw-semibold ms-md-auto" href="'+caseRoot+'?originals='+(mode==='1'?'all':'1')+'">'+(mode==='1'?ui('Browse all original PDFs','Ver todos los PDF originales'):ui('Complaint packets and related files','Expedientes de quejas y documentos relacionados'))+'</a>':nav.dataset.initial;
 if(mode)nav.insertAdjacentHTML('beforeend','<a class="small fw-semibold" href="'+(langIndex?'/es':'')+'/database/?view=people">'+ui('Complaints by name','Quejas por nombre')+'</a>');
 if(mode==='1')nav.insertAdjacentHTML('beforeend','<a href="'+caseRoot+'?complaints=2026" class="small fw-semibold">'+ui('2026 collection','Colección de 2026')+'</a>');
 const controls=$('[data-filter=all]').parentElement;
 controls.hidden=!!mode;
 controls.classList.toggle('d-flex',!mode);
 const title=$('.section-mast h1'),deck=$('.section-mast .deck');
 if(!title.dataset.normal){title.dataset.normal=title.textContent;deck.dataset.normal=deck.textContent}
 title.textContent=mode==='1'?ui('Original complaint packets','Expedientes originales de quejas'):mode==='all'?ui('Original PDFs','PDF originales'):title.dataset.normal;
 deck.textContent=mode==='1'?ui('Browse 55 packets from 2026, 21 earlier complaint files, five decision notices and 20 related records.','Consulte 55 expedientes de 2026, 21 archivos de quejas anteriores, cinco avisos de decisión y 20 documentos relacionados.'):mode==='all'?ui('Search the full catalog of complaints and department records.','Busque en el catálogo completo de quejas y expedientes del departamento.'):deck.dataset.normal;
 if(mode){
  document.title=title.textContent+' | Vernon Watch';
  const alt=$('a.locale');if(alt)alt.href=(langIndex?'':'/es')+'/library/?originals='+mode;
 }
}
const titleOrder=new Intl.Collator(document.documentElement.lang,{numeric:true,sensitivity:'base'});
function syncOriginalButton(){
 const nav=$('#original-nav');
 if(!nav)return;
 const browse=$('#open-originals');
 let current=$('#view-matching-packet');
 const cards=document.querySelectorAll('#results article');
 const card=cards.length===1?cards[0]:null;
 const file=card?.querySelector('a.full-file');
 if(!file||!$('#search').value.trim()){current?.remove();if(browse)browse.className='btn btn-primary fw-semibold';return}
 if(!current){
  current=document.createElement('a');
  current.id='view-matching-packet';
  current.className='btn btn-primary fw-semibold';
  nav.prepend(current);
 }
 if(browse)browse.className='btn btn-outline-primary';
 // Land on the actual complaint. The cover and other public pages remain accessible.
 const form=card.querySelector('a.packet-form');
 current.href=(form||file).href;
 current.dataset.label=card.querySelector('h3,.record-title')?.textContent.trim()||'';
 current.textContent=ui('View original complaint','Ver queja original')+' (PDF)';
 if(!form)current.textContent=ui('View original PDF','Ver PDF original');
}
if(!departmentView){
 new MutationObserver(syncOriginalButton).observe($('#results'),{childList:true});
 $('#search').addEventListener('input',()=>$('#view-matching-packet')?.remove());

}
const civilianPackets=packetDB.rows.filter(r=>!['referral','jurisdiction'].includes(complaintHeadings[r.ref].role));
function targetOf(r){return complaintHeadings[r.primary?.[0]||r.ref||r.id]}
function complaintHeading(r){return targetOf(r).titles[langIndex]}
function originalNote(r){
 const h=targetOf(r);
 return h&&(h.notes||['agency','referral','unknown','reporting','response'].includes(h.role))?targetNote(r):'';
}
// The binder's page numbers differ from the shorter PDF available to readers.
// Only link to a page if the published page list establishes its position.
function packetProof(r,h){
 const pages=h.proof.filter(([key])=>!key).map(([,page])=>page);
 if(!r.scan||!pages.length)return '';
 const included=[];
 for(const span of r.scan.included.split(',')){
  const [start,end=start]=span.trim().split(/[–-]/).map(Number);
  for(let n=start;n<=end&&included.length<=r.scan.count;n++)included.push(n);
 }
 const links=pages.map(page=>{
  const pos=included.length===r.scan.count?included.indexOf(page)+1:0;
  if(!pos)return esc(page);
  return '<a href="'+esc(r.url)+'#page='+pos+'" target="_blank" rel="noopener">'+esc(page)+' ('+ui('PDF p. ','PDF pág. ')+pos+')</a>';
 });
 return ui(pages.length===1?'Source p. ':'Source pp. ',pages.length===1?'Pág. de origen ':'Págs. de origen ')+links.join(', ');
}
function targetNote(r){
 const h=targetOf(r);
 if(!h||nameSource(h.ref))return '';
 const label={
  badge:ui('The form lists badge numbers only','El formulario solo indica números de placa'),
  form:ui('Named in the complaint','En la queja'),
  reporting:ui('Reporting officer','Agente que redactó el informe'),
  response:ui('Staff identified in the review','Personal identificado en la revisión'),
  review:ui('Named in the review','En la revisión'),
  unknown:ui('No individual officer identified as the subject','Sin agente identificado como objeto de la queja'),
  referral:ui('Names written on the form','Nombres escritos en el formulario'),
  agency:ui('Complaint against the department. The report lists officers involved without identifying individual targets.','Queja contra el departamento. El informe enumera a los agentes presentes sin especificar contra quién se presentó la queja.'),
  notice:ui('Named in the notice','En el aviso')
 }[h.role];
 return '<p class="small text-secondary mb-2">'+[esc(label),packetProof(r,h),h.ref==='CC-2026-009'?'':esc(h.notes?.[langIndex])].filter(Boolean).join(' · ')+'</p>';
}
function relatedCopies(id){
 const links=(complaintCopies[id]||[]).map((k,i)=>'<a href="'+(langIndex?'/es':'')+'/records-room/department/#record-'+k+'-1">'+ui('Related file','Archivo relacionado')+' '+(i+1)+'</a>');
 return links.length?'<div class="small mt-2">'+links.join(' · ')+'</div>':'';
}
// A single letter browses surnames. Never match initials, the 's in a
// possessive, a rank, a document label or an incidental mention in prose.
const surnameKey=s=>normalize(s).replaceAll(' ','');
function surnameResults(input){
 const value=input.trim();
 if(!/^\p{L}[\p{L}\p{M}'’ -]*$/u.test(value))return null;
 const prefix=surnameKey(value);
 if(!prefix||['cc','ia','uof'].includes(prefix))return null;
 const results=new Map();
 function add(id,names,h){
  const first=[],rest=[];
  for(const name of names){
   if(name.startsWith('#')){
    rest.push(ui('Unidentified Officer','Agente sin identificar'));
    continue;
   }
   const bare=name.replace(/ #\d+$/,'');
   const last=filing(bare)[0].split(' (')[0];
   const label=displayName(bare)+(h?.ref==='CC-2026-036'?' (Detective)':'');
   (surnameKey(last).startsWith(prefix)?first:rest).push(label);
  }
  if(!first.length)return;
  // A response file is about the incident. Identify the matched staff as
  // responders only and keep the incident heading visible beside them.
  if(h?.role==='response'){
   results.set(id,officerList(first,langIndex)+ui(' (responding staff) · ',' (personal que intervino) · ')+h.titles[langIndex]);
   return;
  }
  // Lead with the match without losing co-listed names or their roles.
  const role=h?.role==='agency'?ui('Officers involved','Agentes que intervinieron'):'';
  results.set(id,officerList([...first,...rest],langIndex)+(role?' · '+role:''));
 }
 for(const [id,h] of Object.entries(complaintHeadings))add(id,h.listedNames||h.names,h);
 if(departmentView||originalsMode){
  for(const d of documents)if(!complaintHeadings[d.id]&&inCollection(d))add(d.id,libraryBasics.records[d.id].who);
 }
 // Keep full names, ordinary title words, case identifiers and outcome
 // searches available when the input isn't a surname prefix.
 return results.size||prefix.length<=2?results:null;
}
function surnameHint(input){
 return ui('Last names starting with “','Apellidos que empiezan por «')+input.trim()+ui('”. Matching names appear first.','». Los nombres que coinciden aparecen primero.');
}
function resultHeading(r,names){
 return names?.get(r.primary?.[0]||r.ref)||complaintHeading(r);
}
function byReference(a,b,names){
 return ($('#sort').value==='za'?-1:1)*(titleOrder.compare(resultHeading(a,names),resultHeading(b,names))||titleOrder.compare(a.ref,b.ref));
}
if(!departmentView){
 $('#sort option[value="az"]').textContent=ui('Heading A–Z','Título A–Z');
 $('#sort option[value="za"]').textContent=ui('Heading Z–A','Título Z–A');
}
const viewParams=new URLSearchParams(location.search);
if(!departmentView&&viewParams.get('collection')==='addison')location.replace((langIndex?'/es':'')+'/records-room/department/?collection=addison');
const libraryComplaints=publicComplaints.filter(r=>complaintFileIds.has(r.primary[0])).concat(libraryDecisions);
const identification=document.createElement('select');
identification.id='officer-identification';
identification.className='form-select';
identification.setAttribute('aria-label',ui('Officer identification','Identificación del agente'));
for(const [key,en,es] of [
 ['','All records','Todos los registros'],
 ['named','Officer or employee named','Con nombre de agente o empleado'],
 ['badge','Unidentified Officer · badge only','Sin identificar · solo placa'],
 ['topic','Unidentified Officer · no badge','Agente sin identificar · sin placa'],
 ['agency','Department or referral','Departamento o remisión'],
 ['related','Related records','Documentos relacionados']
])identification.add(new Option(ui(en,es),key));
if(!departmentView){
 const box=document.createElement('div');
 box.className='col-12 col-lg-auto';box.append(identification);
 $('#scope').closest('.col-md-auto').after(box);
 identification.value=viewParams.get('identification')||'';
 identification.addEventListener('change',()=>{limit=12;render()});
}
function hasIdentification(key){
 if(!identification.value)return true;
 const role=complaintHeadings[key]?.role;
 const group=role==='unknown'?'topic':role==='badge'?'badge':['referral','agency','jurisdiction'].includes(role)?'agency':role?'named':'related';
 return group===identification.value;
}
function preserveIdentification(path=location.href){
 if(departmentView)return;
 const url=new URL(path,location.href);
 if(identification.value)url.searchParams.set('identification',identification.value);
 else url.searchParams.delete('identification');
 if(!activeCC){
  if(filter&&!originalsMode)url.searchParams.set('filter',filter);
  else url.searchParams.delete('filter');
  // Keep incoming citations reproducible, but never copy a typed search to the URL.
  for(const key of ['q','complaints']){
   if(url.searchParams.has(key)&&url.searchParams.get(key).trim()!==$('#search').value.trim())url.searchParams.delete(key);
  }
 }
 if(url.href!==location.href)history.replaceState(null,'',url);
 const alt=$('a.locale');if(alt)alt.href=(langIndex?'':'/es')+'/library/'+url.search+url.hash;
}
// Retain the MV marker unless the catalog also indexes the shorter form.
function earlierReference(input){
 const [hit]=caseReferences(input);
 if(!hit||hit.raw!==input)return '';
 for(const key of complaintFileIds){
  const ref=complaintHeadings[key].ref;
  if(matchesCaseKey([ref],hit.key))return ref;
  if(ref.includes('-MV-')&&matchesCaseKey([ref.replace('-MV-','-')],hit.key)&&matchesCaseKey(docById(key)?.caseIds||[],hit.key))return ref;
 }
 return '';
}
// Older citations used ?q=. Resolve those through the same reviewed-file,
// decision, packet and referral routes. Leave ordinary keyword searches alone.
const legacyQuery=(viewParams.get('q')||'').trim();
const legacyCase=/^(?:all|decisions|2026)$/.test(legacyQuery)||
 /^(?:CC|IA)[\s‐‑–-]+\d{4}[\s‐‑–-]+(?:MV[\s‐‑–-]+)?\d{1,6}[A-D]?$/i.test(legacyQuery);
const firstCase=!departmentView&&(viewParams.get('complaints')||
 (legacyCase&&!viewParams.has('originals')?legacyQuery:''));
const movedCase=publicComplaints.find(r=>r.ref===firstCase&&!complaintFileIds.has(r.primary[0]));
if(movedCase)location.replace((langIndex?'/es':'')+'/records-room/department/#record-'+movedCase.primary.join('-'));
if(['jurisdiction','referral'].includes(complaintHeadings[firstCase]?.role))location.replace((langIndex?'/es':'')+'/records-room/#'+firstCase);
const caseRoot=(langIndex?'/es':'')+'/library/';
const docButtons=$('[data-filter=all]').parentElement;
const ccButton=document.createElement('button');
ccButton.className='btn btn-sm btn-outline-secondary chip';
ccButton.textContent=ui('Reviewed complaints','Quejas revisadas');
ccButton.id='complaint-view';ccButton.type='button';
docButtons.children[0].after(ccButton);
const decisionButton=document.createElement('button');
decisionButton.type='button';
decisionButton.className=ccButton.className;
decisionButton.textContent=ui('Complaint decisions','Decisiones sobre quejas');
decisionButton.id='complaint-decisions';
ccButton.after(decisionButton);
let decisionsOnly=false;
const ccPanel=document.createElement('div');
ccPanel.className='pt-3';ccPanel.hidden=true;
ccPanel.innerHTML='<div class="row g-2"><div class="col-md-3"><label for="cc-year" class="form-label fw-semibold">'+ui('Reference year','Año de referencia')+'</label><select class="form-select" id="cc-year"><option value="">'+ui('All years','Todos los años')+'</option></select></div><div class="col-md-3"><label for="cc-stage" class="form-label fw-semibold">'+ui('Evidence','Documento')+'</label><select class="form-select" id="cc-stage"><option value="">'+ui('All stages','Todas las etapas')+'</option></select></div><div class="col-md-3 d-flex align-items-end"><button class="btn btn-outline-primary w-100" id="cc-reset">'+ui('Clear filters','Quitar filtros')+'</button></div></div><p class="mt-3 mb-0 small text-secondary">'+ui('Each row represents one reviewed complaint. The archive is incomplete. An officer may be listed as a responder. A recommendation can change before a final decision.','Cada fila corresponde a una queja revisada. El archivo está incompleto. Un agente puede figurar por haber acudido al lugar. Una recomendación puede cambiar antes de la decisión final.')+'</p>';
docButtons.after(ccPanel);
for(const y of [...new Set(libraryComplaints.map(r=>r.ref.slice(3,7)))].sort().reverse())$('#cc-year').add(new Option(y,y));
for(const k of ['adjudication','letter','recommendation','review','report','conflicting','unclear'])$('#cc-stage').add(new Option(labelCase(k),k));
const decisionHint=document.createElement('p');
decisionHint.className='alert alert-primary small mt-3 mb-0';
decisionHint.textContent=ui('These five notices came from a request about Mario Stewart. Some also name other officers. Page 1 of each PDF shows the department’s final notice. Dates refer to that notice.','Estos cinco avisos provienen de una solicitud sobre Mario Stewart. Algunos también nombran a otros agentes. La primera página de cada PDF muestra el aviso final del departamento. Las fechas corresponden a ese aviso.');
ccPanel.append(decisionHint);
const finding=document.createElement('div');
finding.className='col-md-3';
finding.innerHTML='<label for="cc-finding" class="form-label fw-semibold">'+ui('Reported outcome','Resultado indicado')+'</label><select class="form-select" id="cc-finding"><option value="">'+ui('All outcomes','Todos los resultados')+'</option></select>';
$('#cc-stage').parentElement.after(finding);
for(const k of [...new Set(libraryComplaints.flatMap(r=>r.codes))])$('#cc-finding').add(new Option(labelCase(k),k));
const scope=$('#scope').closest('.col-md-auto');
const oldLabel=$('label[for=search]').textContent,oldPlaceholder=$('#search').placeholder;
let activeCC=false;
function selectCC(on,decisions=false){
 markBatch(false);
 decisionsOnly=on&&decisions;
 decisionHint.hidden=!decisionsOnly;
 decisionButton.classList.toggle('selected',decisionsOnly);
 decisionButton.setAttribute('aria-pressed',String(decisionsOnly));
 activeCC=on;ccPanel.hidden=!on;
 scope.hidden=on;
 const pages=$('#sort option[value="pages"]');
 pages.disabled=pages.hidden=on;
 if(on&&$('#sort').value==='pages')$('#sort').value='az';
 ccButton.classList.toggle('selected',on&&!decisionsOnly);
 ccButton.setAttribute('aria-pressed',String(on&&!decisionsOnly));
 if(on)for(const b of document.querySelectorAll('[data-filter]')){b.classList.remove('selected');b.setAttribute('aria-pressed','false')}
 $('label[for=search]').textContent=on?ui('Search reviewed civilian complaints','Buscar quejas ciudadanas revisadas'):oldLabel;
 $('#search').placeholder=on?ui('Name or case','Nombre o caso'):oldPlaceholder;
 if(!on){history.replaceState(null,'',caseRoot);const alt=$('a.locale');if(alt)alt.href=(langIndex?'':'/es')+'/library/'}
}
function changeCC(){limit=12;render()}
function clearCC(decisions=false){
 identification.value='';$('#search').value='';$('#cc-year').value='';$('#cc-stage').value='';$('#cc-finding').value='';
 selectCC(true,decisions);changeCC();
}
ccButton.onclick=()=>clearCC();
decisionButton.onclick=()=>clearCC(true);
$('#cc-reset').onclick=()=>clearCC(decisionsOnly);
$('#cc-finding').onchange=$('#cc-stage').onchange=$('#cc-year').onchange=changeCC;
docButtons.addEventListener('click',e=>{
 if(activeCC&&e.target.closest('[data-filter]')){$('#search').value='';selectCC(false)}
});

// Keep the provisional record set separate from final notices and named-subject statistics.
const packetToggle=document.createElement('button');
packetToggle.type='button';packetToggle.id='packets-2026';packetToggle.className=ccButton.className;
packetToggle.textContent=ui('2026 complaints','Quejas de 2026')+' · '+civilianPackets.length;
ccButton.after(packetToggle);
if(departmentView){for(const b of [ccButton,decisionButton,packetToggle])b.remove()}
const batch=document.createElement('section');
batch.className='mt-3';batch.hidden=true;
batch.innerHTML='<div class="p-3 rounded-3 bg-primary-subtle text-primary-emphasis"><h2 class="h5 fw-bold">'+ui('October 2026 records','Documentos de octubre de 2026')+'</h2>'+
 '<p class="small mb-2">'+ui('These 54 summaries are provisional. The label on each record describes what the City supplied. The separate referral is in the Reading Room. Some reviews disagree. A recommendation alone cannot confirm a final decision or penalty.','Estos 54 resúmenes son provisionales. La etiqueta de cada registro describe lo que entregó la Ciudad. La remisión se encuentra en la Sala de lectura. Hay revisiones contradictorias. Una recomendación por sí sola no confirma una decisión o sanción definitiva.')+'</p>'+
 '<details class="small"><summary class="fw-semibold">'+ui('About the count and shared memo','Sobre el recuento y el memorando común')+'</summary><p class="mt-2 mb-1">'+ui('No separate 019 was identified. ','No se identificó un expediente 019 separado. ')+esc(packetDB.memo.what[langIndex])+' '+esc(packetDB.memo.result[langIndex])+'</p><a class="fw-semibold" id="shared-excerpt" target="_blank" rel="noopener" href="'+packetDB.memo.url+'">'+ui('Shared memo scan · p. 411 (PDF)','Memorando escaneado · pág. 411 (PDF)')+' ↗</a></details></div>'+
 '<div class="d-flex align-items-end flex-wrap gap-2 mt-3"><div class="flex-grow-1" style="min-width:0"><label for="packet-group" class="form-label fw-semibold">'+ui('What the file shows','Qué indica el expediente')+'</label>'+
 '<select id="packet-group" class="form-select"><option value="">'+ui('All summaries','Todos los resúmenes')+' ('+civilianPackets.length+')</option><option value="S">'+ui('Some support in review','Algún respaldo en la revisión')+' ('+civilianPackets.filter(x=>x.group==='S').length+')</option><option value="O">'+ui('Other findings only','Solo otros resultados')+' ('+civilianPackets.filter(x=>x.group==='O').length+')</option><option value="U">'+ui('No finding verified','Sin decisión verificada')+' ('+civilianPackets.filter(x=>x.group==='U').length+')</option></select></div><button type="button" class="btn btn-outline-primary" id="packet-reset">'+ui('Reset','Restablecer')+'</button></div>'+
 '<p class="small text-secondary mt-2 mb-0">'+ui('The first group includes substantiated findings and recommendations, even when disputed or limited to one allegation.','El primer grupo incluye decisiones y recomendaciones que respaldan alguna alegación, incluso parciales o en disputa.')+'</p>';
ccPanel.after(batch);
const packetGroup=$('#packet-group');
let packetMode=false;
const otherLink=document.createElement('a');
otherLink.href=(langIndex?'/es':'')+'/records-room/#other-complaints';
otherLink.textContent=ui('Other complaint records','Otras quejas');
batch.querySelector('details').append(' · ',otherLink);
function markBatch(on){
 packetMode=on;batch.hidden=!on;
 packetToggle.classList.toggle('selected',on);packetToggle.setAttribute('aria-pressed',String(on));
 if(!on)return;
 ccPanel.hidden=true;scope.hidden=true;
 for(const b of [ccButton,decisionButton,...docButtons.querySelectorAll('[data-filter]')]){
  b.classList.remove('selected');b.setAttribute('aria-pressed','false');
 }
 $('label[for=search]').textContent=ui('Search the 2026 packets','Buscar en los expedientes de 2026');
 $('#search').placeholder=ui('Name, badge or case','Nombre, placa o caso');
}
function startBatch(search='',group=''){
 selectCC(true,false);markBatch(true);
 $('#search').value=search;packetGroup.value=['S','U','O'].includes(group)?group:'';
}
packetToggle.onclick=$('#packet-reset').onclick=()=>{identification.value='';startBatch();changeCC()};
packetGroup.onchange=changeCC;
// A leading # or explicit badge label narrows results to a single name/number
// pair. Bare numbers still work as short case numbers in the 2026 tab.
function explicitBadge(query){
 const hit=query.trim().match(/^(.*?)(?:\b((?:badge|shield)(?: number)?|(?:n[uú]mero de )?placa)\s*#?\s*|#\s*)(\d{1,6})$/i);
 if(!hit)return null;
 const name=normalize(hit[1]).replace(/^(?:officer|agente|oficial)(?: |$)/,'');
 return {number:Number(hit[3]),name:name.split(' ').filter(Boolean),shield:!!hit[2]};
}
function badgeMatches(key,query){
 const h=complaintHeadings[key];
 const pairs=[...(recordBadges[key]||[]),...(h?.badges||[])];
 for(const name of recordPeople(key).names){
  const num=name.match(/#(\d+)$/);
  // The robbery report identifies staff by employee ID only.
  if(query.shield&&key==='CC-2026-051'&&h.staff.some(([person,role])=>person===name&&role==='involved'))continue;
  if(num)pairs.push([name,num[1]]);
 }
 return pairs.some(([name,id])=>Number(id)===query.number&&matches(name,query.name));
}
const packetQuery=q=>!explicitBadge(q)&&normalize(q).match(/^(?:cc ?)?2026(?: ?0*(\d{1,3}) ?([a-d]?))?$/);
function packetMatches(r,q){
 const badge=explicitBadge(q);
 if(badge)return badgeMatches(r.ref,badge);
 const hit=packetQuery(q)||packetMode&&!q.startsWith('#')&&normalize(q).match(/^0*(\d{1,3}) ?([a-d]?)$/);
 if(hit){
  if(!hit[1])return true;
  const id=hit[1].padStart(3,'0')+(hit[2]||'').toUpperCase();
  return r.id===id||id==='023'&&r.id.startsWith(id);
 }
 const k=normalize(q);
 if(['substantiated','comprobadas','comprobada','fundadas','fundada'].includes(k))return r.group==='S';
 if(['unknown','unclear','sin decision'].includes(k))return r.group==='U';
 const words=k.split(' ').filter(Boolean);
 return recordNameMatch(r.ref,words)||matches([...targetOf(r).titles,...(targetOf(r).topics||[]),...(r.ref==='CC-2026-009'?[]:targetOf(r).notes||[]),r.ref,...r.what,...r.result,r.quote].join(' '),words);
}
function packetJumps(r){
 const {form,review}=r.scan||r;
 const jump=(kind,page,label)=>'<a class="fw-semibold packet-'+kind+'" href="'+esc(r.url)+'#page='+page+'" target="_blank" rel="noopener">'+label+' ↗</a>';
 const formText=r.id==='023D'?ui('Handwritten complaint · pp. 6–7','Queja manuscrita · págs. 6–7'):ui('Complaint · p. ','Queja · pág. ')+form;
 return (form?jump('form',form,formText):'')+(review?jump('review',review,ui('Review / findings · p. ','Revisión y conclusiones · pág. ')+review):'');
}
function scanActions(r,more=''){
 const s=r.scan;
 const n=s.count+ui(' of ',' de ')+s.total+ui(' pages',' páginas');
 return '<div class="record-actions mt-2"><a class="full-file fw-semibold" href="'+r.url+'" target="_blank" rel="noopener">'+ui('Open original PDF','Abrir PDF original')+' · '+n+' ↗</a>'+packetJumps(r)+more+'</div>'+
 '<div class="small text-secondary mt-2">'+ui('Public source pages ','Páginas originales publicadas ')+esc(s.included)+(s.withheld?' · '+ui('Omitted ','Omitidas ')+esc(s.withheld):'')+'</div>';
}
// Use the same reading order for earlier files, notices and the new scans.
function decisionSources(body){
 const pages=body.sources.slice(1).sort((a,b)=>a[1]-b[1]);
 const links=pages.map(([url,p])=>'<a class="fw-semibold" href="'+esc(url)+'#page='+p+'" target="_blank" rel="noopener">'+ui('p. ','pág. ')+p+'</a>');
 return '<div class="record-actions small mb-2" data-decision-evidence><span>'+ui('Complaint and review in the PDF','Queja y revisión en el PDF')+'</span>'+links.join('')+'</div>';
}
function complaintCard({attrs,key,url,title,displayTitle,stage,actions,body,note='',details='',decision=false}){
 const finding=decision?ui('Final decision','Decisión final'):ui('What the review shows','Qué indica la revisión');
 return '<article '+attrs+' class="complaint-card complaint-entry card border-0 shadow-sm mb-3 p-3 p-md-4'+(decision?' decision-entry':'')+'">'+
 '<div class="d-flex gap-2 align-items-baseline flex-wrap mb-2"><h3 class="h5 fw-bold mb-0">'+title+'</h3>'+
 (stage?'<span class="badge rounded-pill bg-primary-subtle text-primary-emphasis py-2 px-3 text-wrap">'+esc(stage)+'</span>':'')+'</div>'+
 complaintDateLine(key,url)+
 '<h4 class="h6 fw-bold mb-1">'+ui('What was alleged','Qué se denunció')+'</h4><p>'+esc(body.what[langIndex])+'</p>'+
 '<h4 class="h6 fw-bold mb-1">'+finding+'</h4><p class="mb-2">'+esc(body.result[langIndex])+'</p>'+
 (decision?decisionSources(body):'')+
 '<div class="border-top pt-2 mt-2">'+recordRoles(key,displayTitle)+note+actions+'</div>'+details+'</article>';
}
function earlierCard(r,title,pageMatches=[],words=[],details='',reviewed=null){
 const c=reviewed||publicComplaints.find(v=>v.primary[0]===r.id);
 const b=libraryBasics.records[r.id],h=complaintHeadings[r.id];
 const heading='<button class="btn btn-link text-start p-0" data-detail="'+r.id+'">'+highlight(complaintHeadingLabel(r.id,title),words)+'</button>';
 const source=c?.source&&docById(c.source[0]),page=c?.source?.[1];
 const review=source&&validUrl(source.url)&&page>0&&page<=source.pages?
 '<a class="fw-semibold earlier-review" href="'+esc(validUrl(source.url).split('?')[0])+'#page='+page+'" target="_blank" rel="noopener">'+esc(labelCase(c.stage))+ui(' · p. ',' · pág. ')+page+' ↗</a>':'';
 const actions='<div class="record-actions mt-2">'+fullFileLink(r)+review+'<button data-detail="'+r.id+'">'+ui('View summary','Ver resumen')+'</button></div>';
 if(pageMatches.length)details+=ocrSnippet(r,pageMatches);
 return complaintCard({attrs:'data-case="'+esc(h?.ref||r.id)+'"',key:r.id,url:r.url,title:heading,displayTitle:title,stage:c?labelCase(c.stage):ui('Source PDF','PDF original'),actions,body:b,
  note:h?.role==='agency'||h?.notes?targetNote(r):'',details:details+relatedCopies(r.id)+sourceCopyLink(r)});
}
// The same modal serves scans and notices from the originals list. Keep
// the visitor's filters, scroll position and keyboard focus on return.
function summaryButton(r){
 return '<button type="button" data-summary="'+esc(r.ref)+'" aria-haspopup="dialog">'+ui('View summary','Ver resumen')+'</button>';
}
document.addEventListener('click',event=>{
 const trigger=event.target.closest('[data-summary]');
 if(!trigger)return;
 const ref=trigger.dataset.summary;
 const packet=packetDB.rows.find(row=>row.ref===ref);
 const row=packet||libraryDecisions.find(row=>row.ref===ref);
 if(!row)return;
 const body=packet||libraryBasics.notices[ref];
 const actions=packet?scanActions(row):noticeActions(row);
 const finding=packet?ui('What the review shows','Qué indica la revisión'):ui('Final decision','Decisión final');
 $('#detail-content').innerHTML='<h2 id="detail-title">'+esc(complaintHeadingLabel(ref,complaintHeading(row)))+'</h2>'+
  '<div class="small text-secondary mb-3">'+esc(ref)+'</div>'+complaintDateLine(ref,row.url)+
  '<section class="summary-panel" aria-labelledby="record-summary"><h3 id="record-summary">'+ui('Summary','Resumen')+'</h3>'+
  '<h4 class="h6 fw-bold">'+ui('What was alleged','Qué se denunció')+'</h4><p>'+esc(body.what[langIndex])+'</p>'+
  '<h4 class="h6 fw-bold">'+finding+'</h4><p>'+esc(body.result[langIndex])+'</p>'+
  (packet?'':decisionSources(body))+recordRoles(ref)+targetNote(row)+'</section>'+actions;
 const detail=$('#detail');
 detail.showModal();
 detail.scrollTop=0;
});
function packetCard(r,heading=complaintHeading(r)){
 heading=complaintHeadingLabel(r.ref,heading);
 if(originalsMode)return '<article data-packet="'+r.id+'" class="card border-0 shadow-sm p-3 mb-3"><h3 class="h6 mb-0 fw-bold text-break">'+esc(heading)+'</h3>'+complaintDateLine(r.ref,r.url)+recordRoles(r.ref)+originalNote(r)+scanActions(r,summaryButton(r))+'</article>';
 return complaintCard({attrs:'data-packet="'+r.id+'"',key:r.ref,url:r.url,title:'<a href="'+esc(r.url)+(r.scan.form?'#page='+r.scan.form:'')+'" aria-label="'+esc(heading)+' · '+ui('View original PDF','Ver PDF original')+'">'+esc(heading)+'</a>',
  stage:r.group==='U'?ui('No verified finding','Sin conclusión verificada'):ui('Review in file','Revisión en el expediente'),actions:scanActions(r),note:targetNote(r),body:r,
  details:'<details class="small mt-2"><summary>'+ui('Read the transcription from source page','Leer la transcripción en inglés de la página original')+' '+r.page+'</summary><blockquote class="mt-2 mb-0 px-3 border-start border-primary" lang="en">“'+esc(r.quote)+'”</blockquote></details>'});
}
function renderBatch(names){
 const value=$('#search').value.trim(),g=packetGroup.value;
 const rows=civilianPackets.filter(r=>hasIdentification(r.ref)&&(!g||g===r.group)&&(names?names.has(r.ref):packetMatches(r,value))).sort((a,b)=>byReference(a,b,names));
 const params=new URLSearchParams({complaints:rows.length===1&&packetQuery(value)?rows[0].ref:'2026'});
 if(g)params.set('group',g);
 preserveIdentification(caseRoot+'?'+params);
 $('#text-mentions').replaceChildren();
 $('#results-status').textContent=rows.length+' '+ui('of '+civilianPackets.length+' complaint summaries','de '+civilianPackets.length+' resúmenes de quejas');
 $('#search-hint').textContent=names?surnameHint(value):ui('Search by name, badge or case number.','Busque por nombre, placa o número de caso.');
 $('#results').innerHTML=rows.slice(0,limit).map(r=>packetCard(r,resultHeading(r,names))).join('')||'<p class="empty">'+ui('Try a different word or reset the filters.','Pruebe otra palabra o restablezca los filtros.')+'</p>';
 $('#more').hidden=rows.length<=limit;$('#results').setAttribute('aria-busy','false');return true;
}
if(firstCase==='2026'||(firstCase&&packetQuery(firstCase))||(!departmentView&&viewParams.get('year')==='2026'))startBatch(firstCase&&packetQuery(firstCase)&&firstCase!=='2026'?firstCase:'',viewParams.get('group'));
$('#cc-year').add(new Option('2026','2026'),1);
$('#cc-year').onchange=()=>{if($('#cc-year').value==='2026')startBatch();changeCC()};


if(!firstCase&&!packetMode&&!departmentView&&['1','all'].includes(viewParams.get('originals'))){
 setOriginals(viewParams.get('originals'));
}
if(!packetMode&&firstCase){
 // Some original files have no separate entry in the reviewed subset.
 // Leave them in All documents so the direct link still opens the source.
 const earlier=earlierReference(firstCase);
 if(!earlier||libraryComplaints.some(r=>r.ref===earlier))selectCC(true,firstCase==='decisions');
 if(libraryComplaints.some(r=>r.ref===firstCase))$('#search').value=firstCase;
 else if(!decisionsOnly&&firstCase!=='all')$('#search').value=firstCase.slice(0,40);
 if(viewParams.has('year'))$('#cc-year').value=viewParams.get('year');
 if(viewParams.has('finding'))$('#cc-finding').value=viewParams.get('finding');
 if(viewParams.has('stage'))$('#cc-stage').value=viewParams.get('stage');
}
// No filter means the untouched search form. An explicit All documents
// selection must stay browsable, even when the search box is empty.
let filter='';
function markFilter(next){
 filter=next;
 for(const button of docButtons.querySelectorAll('[data-filter]')){
  const selected=button.dataset.filter===filter;
  button.classList.toggle('selected',selected);
  button.setAttribute('aria-pressed',String(selected));
 }
}
const linkedQuery=!departmentView&&!firstCase&&!packetMode?legacyQuery:'';
if(linkedQuery&&linkedQuery.length<=200)$('#search').value=linkedQuery;
if(!activeCC){
 const requested=viewParams.get('filter');
 markFilter(departmentView||originalsMode?'all':['all','case'].includes(requested)?requested:'');
}
function noticeActions(r,more=''){
 const label=ui('Open original PDF','Abrir PDF original')+' · '+r.pages+ui(' of ',' de ')+r.originalPages+ui(' pages',' páginas');
 const source='<div class="small text-secondary mt-2">'+esc(r.ref)+' · '+ui('Final notice on page 1 · Source pages in PDF order ','Aviso final en la página 1 · Páginas originales en el orden del PDF ')+esc(r.sourceOrder)+'</div>';
 const links='<a target="_blank" rel="noopener" class="full-file fw-semibold packet-decision" href="'+esc(r.url)+'" aria-label="'+esc(r.ref)+' · '+label+'">'+label+' ↗</a>'+packetJumps(r);
 return '<div class="record-actions mt-2">'+links+more+'</div>'+source;
}
function decisionCard(r,heading=complaintHeading(r)){
 const article='<article data-notice="'+esc(r.ref)+'" class="card border-0 shadow-sm mb-3 p-3 complaint-entry decision-entry" style="overflow-wrap:anywhere">';
 const title=esc(heading);
 if(originalsMode)return article+'<h3 class="h6 mb-0 fw-bold text-break">'+title+'</h3>'+complaintDateLine(r.ref,r.url)+recordRoles(r.ref)+noticeActions(r,summaryButton(r))+'</article>';
 return complaintCard({attrs:'data-notice="'+esc(r.ref)+'"',key:r.ref,url:r.url,title,stage:labelCase(r.stage),decision:true,body:libraryBasics.notices[r.ref],
  note:targetOf(r).notes?targetNote(r):'',actions:noticeActions(r)});
}
function decisionSearchText(r){
 return [r.ref,...r.names,r.date,...libraryBasics.notices[r.ref].what,'MVPD civilian complaint decision notice PDF decisión queja civil ciudadana aviso',labelCase(r.stage),...r.codes,...r.codes.map(labelCase)].join(' ');
}
function cardForCase(r,heading){
 if(r.url)return decisionCard(r,heading);
 const source=(v,label)=>{
  const d=docById(v[0]);if(!d||!validUrl(d.url)||v[1]>d.pages)return '';
  const page=v[1];
  return '<div class="d-flex flex-wrap gap-2 align-items-baseline"><button type="button" class="btn btn-link fw-semibold p-0 text-start" data-detail="'+d.id+'" data-page="'+page+'">'+esc(label)+' · p. '+page+'</button><a class="small" target="_blank" rel="noopener" href="'+esc(validUrl(d.url).split('?')[0])+'#page='+page+'">'+ui('Original PDF','PDF original')+' ↗</a></div>';
 };
 const seen=new Set(),lines=[];
 const add=(v,title)=>{if(!v||seen.has(v.join('-')))return;seen.add(v.join('-'));lines.push(source(v,title))};
 add(r.source,labelCase(r.stage));add(r.primary,ui('Complaint reference','Referencia de la queja'));
 add(r.report,ui('Police service call','Registro policial'));
 for(const item of r.related)add(item,ui('Supporting record','Documento relacionado'));
 for(const n of [...new Set(Object.values(r.pages).flat())])add([r.primary[0],n],ui('Name and role','Nombre y función'));
 const details='<details class="small mt-2"><summary>'+ui('Source pages and related records','Páginas originales y documentos relacionados')+'</summary>'+lines.join('')+'</details>';
 return earlierCard(docById(r.primary[0]),heading,[],[],details,r);
}
const [compilation,...sourceFiles]=sourceCopies;
const copyByID=new Map(sourceFiles.map(r=>[r.id,r]));
function sourceCopyLink(r){
 const file=copyByID.get(r.id);
 if(!file)return '';
 const label=file.upright?ui('Upright scan','Copia orientada'):ui('Source copy','Copia del archivo');
 return '<div class="pt-2 mt-2 border-top small" style="overflow-wrap:anywhere"><a class="source-copy fw-semibold" href="'+esc(file.url)+'" target="_blank" rel="noopener">'+label+' · '+esc(file.label[langIndex])+' ↗</a></div>';
}
function compilationLink(){
 return '<aside class="alert alert-primary mb-3" style="overflow-wrap:anywhere"><a class="fw-bold compilation" target="_blank" rel="noopener" href="'+esc(compilation.url)+'">'+ui('Gregory Addison · 104-page compilation','Gregory Addison · Recopilación de 104 páginas')+' ↗</a><p class="small mb-0 mt-1">'+ui('This compilation repeats the five individual files. It adds no new complaints.','La recopilación repite los cinco archivos individuales. No añade quejas nuevas.')+' <a href="'+caseRoot+'?collection=addison">'+ui('View all five records','Ver los cinco expedientes')+'</a></p></aside>';
}
if(departmentView&&viewParams.get('collection')==='addison'){
 $('#search').value='Gregory Addison';
 const alt=$('a.locale');if(alt)alt.href=(langIndex?'':'/es')+'/records-room/department/?collection=addison';
}
function renderComplaints(names){
 if(!activeCC)return false;
 if(packetMode)return renderBatch(names);
 if(!decisionsOnly&&packetQuery($('#search').value)){
  startBatch($('#search').value);return renderBatch(names);
 }
 const yr=$('#cc-year').value,st=$('#cc-stage').value,code=$('#cc-finding').value,words=terms();
 const q=normalize($('#search').value);
 const direct=caseReferences($('#search').value.trim()).find(s=>normalize(s.raw)===q);
 const earlier=direct&&earlierReference(direct.raw);
 const badge=explicitBadge($('#search').value);
 const pool=decisionsOnly?libraryDecisions:libraryComplaints;
 const rows=pool.filter(r=>{
  if(!hasIdentification(r.primary?.[0]||r.ref))return false;
  if(yr&&!r.ref.startsWith('CC-'+yr+'-')||st&&r.stage!==st||code&&!r.codes.includes(code))return false;
  if(names)return names.has(r.primary?.[0]||r.ref);
  if(direct)return r.ref===earlier||caseReferences(r.ref)[0].key===direct.key;
  if(badge)return badgeMatches(r.primary?.[0]||r.ref,badge);
  const brief=r.url?libraryBasics.notices[r.ref]:libraryBasics.records[r.primary[0]];
  const hay=[complaintHeading(r),brief.what[langIndex],brief.result[langIndex],r.url?decisionSearchText(r):r.ref,...r.names,labelCase(r.stage),...r.codes,...r.codes.map(labelCase)];
  if(r.ref.includes('-MV-'))hay.push(r.ref.replace('-MV-','-'));
  if(q==='comprobada'||q==='comprobadas')return r.codes.includes('substantiated');
  return recordNameMatch(r.primary?.[0]||r.ref,words)||matches(hay.join(' '),words);
 }).sort((a,b)=>byReference(a,b,names));
 const params=new URLSearchParams({complaints:decisionsOnly?'decisions':direct&&rows.length===1?rows[0].ref:'all'});
 if(yr)params.set('year',yr);if(st)params.set('stage',st);if(code)params.set('finding',code);
 preserveIdentification(caseRoot+'?'+params+location.hash);
 $('#text-mentions').replaceChildren();
 $('#results-status').textContent=rows.length+' '+ui('of','de')+' '+pool.length+' '+(decisionsOnly?ui('complaint decisions','decisiones sobre quejas'):ui('reviewed complaints','quejas revisadas'));
 $('#search-hint').textContent=names?surnameHint($('#search').value):ui('Select All documents for full PDF and page text search.','Elija Todos los documentos para buscar en los PDF y sus páginas.');
 $('#results').innerHTML=rows.slice(0,limit).map(r=>cardForCase(r,resultHeading(r,names))).join('')||'<div class="empty">'+ui('No reviewed match. Try All documents to search complaint files.','Sin coincidencias revisadas. Pruebe Todos los documentos para buscar en el archivo de quejas.')+'</div>';
 $('#more').hidden=rows.length<=limit;$('#results').setAttribute('aria-busy','false');return true;
}


// A direct link should show the case before the masthead or search form.
// Restore normal order as soon as the listing changes.
const focusedCase=firstCase||(!originalsMode&&linkedQuery);
if(focusedCase&&/^(?:CC|IA)[\s-]/i.test(focusedCase)){
 const results=$('#results'),collection=$('#collection'),mast=$('.section-mast');
 const slot=document.createComment('ordinary results position');
 results.before(slot);
 const syncPosition=()=>{
  const row=results.querySelector('article:only-child');
  const ref=row?.dataset.case||row?.dataset.notice||(row?.dataset.packet?'CC-2026-'+row.dataset.packet:'');
  const focused=!!ref&&normalize(ref)===normalize(earlierReference(focusedCase)||focusedCase);
  if(focused&&results!==collection.firstElementChild){
   collection.prepend(results);
   mast.classList.add('visually-hidden');
   mast.querySelector('a')?.setAttribute('hidden','');
  }else if(!focused&&results===collection.firstElementChild){
   slot.after(results);
   mast.classList.remove('visually-hidden');
   mast.querySelector('a')?.removeAttribute('hidden');
  }
 };
 new MutationObserver(syncPosition).observe(results,{childList:true});
 syncPosition();
}
