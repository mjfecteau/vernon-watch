'use strict';
const summaryLanguage = Number(document.documentElement.lang==='es');
const summaryLabel = (en,es)=>summaryLanguage?es:en;
// A filing title identifies the source. Staff roles come only from reviewed
// entries, never from text matches, filenames or an unclassified mention.
function recordPeople(key){
 const h=complaintHeadings[key],b=libraryBasics.records[key]||libraryBasics.notices[key];
 const groups={subject:new Set(),involved:new Set(),review:new Set(),other:new Set()};
 const indexed=h?.role==='agency'?[]:h?.names||[];
 const names=new Set(indexed);
 for(const [name,role] of h?.staff||[]){
  if(!Object.hasOwn(groups,role))continue;
  groups[role].add(name);
  names.add(name);
 }
 for(const name of b?.who||[]){
  if(!names.has(name))groups.other.add(name);
  names.add(name);
 }
 return {groups,names:[...names]};
}
function nameSource(key){
 if(key==='CC-2026-023D')return {id:'be24927eafa4589a6794',page:6};
 if(key==='CC-2026-025')return {id:'51ffb6e8f755db389776',page:9};
}
function recordRoles(key,heading=''){
 const l=summaryLabel;
 const labels={subject:l('Named in complaint','Señalados en la queja'),involved:l('Officers involved','Agentes que intervinieron'),review:l('Investigators or reviewers','Investigadores o revisores'),other:l('Other mentions','Otras menciones')};
 if(['unknown','response'].includes(complaintHeadings[key]?.role))labels.involved=l('Staff involved in the response','Personal que intervino en la respuesta');
 if(key==='CC-2026-002')labels.involved=l('Provided video for the review','Entregó el video para la revisión');
 if(key==='CC-2026-051'){
  labels.involved=l('Robbery case report · staff IDs · source p. 863','Informe del robo · identificadores de personal · pág. original 863');
  labels.review=l('Complaint assignment memo · PDF p. 1','Memorando de asignación de la queja · PDF pág. 1');
 }
 const {groups}=recordPeople(key);
 if(key==='CC-2026-028'&&groups.involved.delete('Alexander Green')){
  groups.recordings=new Set(['Alexander Green']);
  labels.recordings=l('Provided recordings for the review','Entregó las grabaciones para la revisión');
 }
 const entry=complaintHeadings[key];
 const pairings=typeof recordBadges==='undefined'?[]:recordBadges[key]||[];
 const showPerson=name=>{
  const numbers=pairings.filter(([person])=>person===name).map(([,id])=>'#'+id);
  return [displayName(name),...new Set(numbers)].join(' ');
 };
 // The title already lists these names on files without a specific complaint subject.
 if(heading&&!entry&&heading===summaryTitle({id:key}))groups.other.clear();
 const rows=Object.entries(groups).filter(([,names])=>names.size)
  .map(([role,names])=>'<div data-role="'+role+'"><dt>'+labels[role]+'</dt><dd>'+[...names].map(showPerson).map(esc).join(' · ')+'</dd></div>');
 const original=key==='19b56543fce14c56b762'?'<p class="small text-secondary my-2">'+l('Pages 10–16, 18 and 35–41 are black in the supplied PDF.','Las páginas 10 a 16, 18 y 35 a 41 ya están en negro en el PDF recibido.')+'</p>':'';
 const topic=['badge','unknown'].includes(entry?.role)?'<p class="small complaint-topic mt-1 mb-1">'+esc(entry.topics[summaryLanguage])+'</p>':'';
 // A badge on a form stays with its own officer. An unrelated roster hit
 // cannot supply a missing name or turn a report identifier into a badge.
 const people=entry?entry.role==='agency'?[]:entry.names:libraryBasics.records[key]?.who||[];
 const badges=[];
 for(const person of people){
  const number=person.match(/#(\d+)$/)?.[0];
  if(number)badges.push(person===number?(entry?.role==='badge'?number:l('Unidentified Officer','Agente sin identificar')+' '+number):people.length===1?number:displayName(person));
  for(const [named,id] of pairings)if(named===person)badges.push((people.length>1?displayName(person)+' ':'')+'#'+id);
 }
 if(badges.length)rows.unshift('<div data-role="badges"><dt>'+l(badges.length===1?'Badge':'Badges',badges.length===1?'Placa':'Placas')+'</dt><dd>'+[...new Set(badges)].map(esc).join(' · ')+'</dd></div>');
 const source=nameSource(key);
 const attribution=source?'<p class="small mt-1 mb-1">'+esc(entry.notes[summaryLanguage])+' <a href="'+(summaryLanguage?'/es':'')+'/records-room/department/#record-'+source.id+'-'+source.page+'">'+l('See page ','Ver página ')+source.page+'</a></p>':'';
 const comparison=key==='CC-2026-009'?'<p class="small mt-1 mb-2">'+esc(entry.notes[summaryLanguage])+' <a href="'+(summaryLanguage?'/es':'')+'/records-room/department/#record-51ffb6e8f755db389776-9">'+l('Compare the other report, p. 9','Ver el otro informe, pág. 9')+'</a></p>':'';
 return topic+attribution+comparison+(rows.length?'<dl class="record-roles">'+rows.join('')+'</dl>':'')+original;
}
function recordNameMatch(key,words){
 const pairs=typeof recordBadges==='undefined'?[]:recordBadges[key]||[];
 return words.length>0&&[...pairs.map(([name,num])=>name+' #'+num),...recordPeople(key).names,...(complaintHeadings[key]?.aliases||[]),...((libraryBasics.records[key]||libraryBasics.notices[key])?.aliases||[])].some(name=>matches(name,words));
}
function summaryTitle(r){
 const b=libraryBasics.records[r.id], l=summaryLabel;
 if(typeof complaintHeadings!=='undefined'&&complaintHeadings[r.id])return complaintHeadings[r.id].titles[summaryLanguage];
 return officerList(b.who.map(n=>displayName(n.replace(/ #\d+$/,''))),summaryLanguage)||l('Department record','Expediente del departamento');
}
// Count only explicit references. A repeated number does not establish that
// two scans are identical or that two complaints were filed.
function listedReferences(r){
 const labels=new Map();
 for(const label of [...(libraryBasics.records[r.id]?.refs||[]),...(r.caseIds||[])]){
  const ref=caseReferences(label)[0];
  if(ref&&ref.raw===label&&!labels.has(ref.key))labels.set(ref.key,label);
 }
 return labels;
}
function referenceLine(r){
 const refs=[...listedReferences(r).values()];
 return complaintDateLine(r.id,r.url)+(refs.length?'<div class="small fw-semibold text-secondary mt-1 mb-1">'+esc(refs.join(' · '))+'</div>':'');
}
function repeatedReferenceNote(rows){
 if(rows.length<2)return '';
 const references=new Map(),repeats=new Set();
 for(const {r,packet,notice} of rows){
  if(packet||notice)return '';
  const labels=listedReferences(r);
  if(labels.size!==1)return '';
  const [[key,label]]=labels;
  if(references.has(key))repeats.add(references.get(key));
  else references.set(key,label);
 }
 if(!repeats.size)return '';
 const n=references.size;
 const count=n+summaryLabel(n===1?' case number.':' distinct case numbers.',n===1?' número de caso.':' números de caso distintos.');
 const shared=repeats.size===1?[...repeats][0]:summaryLabel('a case number','un número de caso');
 return count+summaryLabel(' Files sharing '+shared+' may describe the same matter.',' Los archivos que comparten '+shared+' pueden referirse al mismo asunto.');
}
// Filename dates are searchable, but they are not necessarily incident dates.
function fileSearchText(name){
 const stamp=name.match(/(\d{2})_(\d{2})_((?:19|20)\d{2})/);
 if(!stamp)return name;
 const date=new Date(stamp[3]+'-'+stamp[1]+'-'+stamp[2]+'T00:00:00Z');
 if(isNaN(date))return name;
 return [name,...['en-US','es'].flatMap(locale=>['medium','long'].map(dateStyle=>date.toLocaleDateString(locale,{dateStyle,timeZone:'UTC'})))].join(' ');
}
function summaryBody(b,compact=false){
 const l=summaryLabel,n=summaryLanguage;
 const line=(title,body)=>'<div><dt>'+title+'</dt><dd>'+esc(body)+'</dd></div>';
 const names=b.who.length?line(l('Mentioned in the file, in any role','Personas mencionadas, en cualquier función'),b.who.join(', ')):'';
 return '<dl class="record-basics">'+(compact?'':names)+line(l('What was reported?','¿Qué se informó?'),b.what[n])+
 line(l('What was the outcome?','¿Cuál fue el resultado?'),b.result[n])+'</dl>';
}
function summaryCitations(r,b,arrival){
 const l=summaryLabel;
 const groups=new Map();
 for(const [id,p] of b.sources){
  if(!groups.has(id))groups.set(id,[]);
  groups.get(id).push(p);
 }
 // An incoming page link can point outside the pages supporting the summary.
 // Keep that page available without attributing a finding to it.
 const direct=arrival&&!groups.get(r.id)?.includes(arrival)?
  '<div class="proof-pages"><span>'+l('Selected page','Página seleccionada')+'</span><a href="'+esc(validUrl(r.url))+'#page='+arrival+'" target="_blank" rel="noopener">p. '+arrival+' ↗</a></div>':'';
 return direct+[...groups].map(([id,pages])=>{
   const d=docById(id),url=esc(validUrl(d.url).split('?')[0]);
   const label=r.id===id?l('Source pages','Páginas fuente'):l('Related PDF','PDF relacionado');
   return '<div class="proof-pages"><span>'+label+'</span>'+pages.sort((a,b)=>a-b).map(p=>'<a href="'+url+'#page='+p+'" target="_blank" rel="noopener" aria-label="'+label+' · '+l('Page','Página')+' '+p+'">p. '+p+' ↗</a>').join('')+'</div>';
 }).join('');
}
function recordSummary(r,page,linked=true){
 const l=summaryLabel,b=libraryBasics.records[r.id],heading=summaryTitle(r);
 const ref=b.refs.filter(x=>!heading.includes(x)).join(' · ');
 return '<h2 id="detail-title">'+esc(complaintHeadingLabel(r.id,heading))+'</h2>'+complaintDateLine(r.id,r.url)+
 (ref?'<div class="small text-secondary mb-3">'+esc(ref)+'</div>':'')+
 '<section class="summary-panel" aria-labelledby="record-summary"><h3 id="record-summary">'+l('Summary','Resumen')+'</h3>'+
 summaryBody(b,true)+(typeof targetNote==='function'&&(complaintHeadings[r.id]?.notes||complaintHeadings[r.id]?.role==='agency')?targetNote(r):'')+recordRoles(r.id,heading)+summaryCitations(r,b,linked?page:null)+(typeof relatedCopies==='function'?relatedCopies(r.id):'')+'</section>'+
 '<div class="detail-actions align-items-center">'+(typeof fullFileLink==='function'?fullFileLink(r):'<a class="btn btn-primary" href="'+esc(validUrl(r.url))+'" target="_blank" rel="noopener">'+l('Open original PDF','Abrir PDF original')+' ↗</a>')+'<button id="copy-citation">'+l('Copy citation','Copiar cita')+'</button></div>'+
 '<p class="small text-secondary">'+l('A name alone does not establish misconduct.','Una mención por sí sola no demuestra una falta.')+'</p>'+
 '<details class="summary-source" id="transcript"><summary>'+l('View page transcription','Ver transcripción por página')+'</summary><div class="page-controls"><label for="page-number">'+l('Page','Página')+' <input type="number" id="page-number" min="1" max="'+r.pages+'" value="'+page+'"> '+l('of','de')+' '+r.pages+'</label></div>'+
 '<div id="page-content" aria-live="polite"></div><div class="page-buttons"><button id="prev-page">'+l('Previous page','Página anterior')+'</button><button id="next-page">'+l('Next page','Página siguiente')+'</button></div></details>';
}

