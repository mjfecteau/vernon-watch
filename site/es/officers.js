'use strict';
// Legacy deep links remain valid alongside the homepage tabs.
function route(){
 const key=location.hash;
 if(key==='#saved'||key==='#collection')location.replace('/es/library/');
 if(key==='#complaint')location.replace('/es/guide/#complaints');
}
addEventListener('hashchange',route);route();

const parts=s=>normalize(s).split(' ').filter(Boolean);
const caseYears=r=>[...new Set([...r.caseIds,complaintHeadings[r.id]?.ref||''].map(c=>catalogCaseYear(c,catalogYear)).filter(Boolean))];
function acceptsCase(r,key){
 if(!key)return true;
 const values=[...r.caseIds,complaintHeadings[r.id]?.ref||'',...r.references.map(a=>a.title)];
 const [ref]=caseReferences(key);
 return ref?.raw===key?matchesCaseKey(values,ref.key):values.some(t=>(' '+normalize(t)+' ').includes(' '+key+' '));
}
function setupOfficers(){
 const years=[...new Set([...documents.flatMap(caseYears),...homePackets.map(r=>r.ref.slice(3,7))])].sort().reverse();
 $('#year').options.length=1;
 for(const y of years)$('#year').add(new Option(y,y));
 $('#find').disabled=false;
}
// Each set of name filters must match one person, even when a PDF has
// several labels. filing() handles compound surnames, ranks and suffixes.
function nameMatches(given,family,{first,last,words}){
 const suffix=given.match(/\s+(?:Jr\.?|Sr\.?|II|III|IV)$/i)?.[0]||'';
 const full=given+' '+family;
 if(!matches(full,words))return false;
 // A lone initial in a signature or label does not supply a first name.
 if(first.length&&(!matches(given,first)||/^[a-z]$/i.test(normalize(given))))return false;
 return matches(family,last)||(suffix&&last.length>1&&matches(family+suffix,last));
}
function rosterNameMatches(name,filter){
 const [family,given]=filing(name);
 const surname=family.replace(/(?:\s*#\d+|\s*\([^()]*\))+$/,'').trim();
 return !!surname&&nameMatches(given,surname,filter);
}
function officerLabel(title,filter){
 return title.replace(/\.pdf$/i,'').split('_').some(label=>{
  if(label.split(',').length>2)return false;
  const pair=label.trim().match(/^([\p{L}.'’ -]+?)[,.]\s*([\p{L}.'’ -]+)/u);
  if(!pair)return false;
  const given=pair[2].replace(/\b(?:redacted|final|part|pt)\b.*/i,'').trim();
  // "J. Scott" is an initial and surname, not a family named J.
  if(normalize(pair[1]).length===1)return nameMatches(pair[1],given,filter);
  return !!normalize(given)&&nameMatches(given,pair[1],filter);
 });
}
// Use the same packet number for quick search, advanced filters and links.
// Keep the letter: 023A is one record, while 023 is the four-record group.
function normalizeCase(value){
 const key=normalize(value).replace(/^(?:case|caso) (?:number |numero )?/,'');
 const packet=key.match(/^(?:cc ?)?2026 (\d{1,3}) ?([a-d]?)$/)||key.match(/^cc ?2026(\d{1,3})([a-d]?)$/);
 return packet?'cc 2026 '+packet[1].padStart(3,'0')+packet[2]:key;
}
// A plain number is a badge. A reference with a prefix or separators is a case.
function interpret(raw){
 const q=raw.trim(),n=normalize(q);
 const badge=q.match(/^(?:(?:(?:badge|shield|placa|id)(?:\s+(?:number|no|n[uú]mero))?|(?:n[uú]mero|no\.?)\s+de\s+placa)[.:]?\s*)?#?\s*([0-9]{1,8})$/i);
 if(badge)return {badge:badge[1],shieldOnly:/\b(?:badge|shield|placa)\b/i.test(q)};
 const ref=normalizeCase(q);
 if(/^cc 2026 \d{3}[a-d]?$/.test(ref)||/^(?:case|caso|cc|ia|uof|93|mv) (?:number |numero )?\d/.test(n)||/\d+\s*[-–/]\s*\d/.test(q)){
  return {ref};
 }
 const namedBadge=q.match(/^(.+?\p{L}\.?)\s+#?\s*(\d{1,8})$/u);
 if(namedBadge)return {words:parts(namedBadge[1]),badge:namedBadge[2]};
 return {words:parts(q)};
}
function personMatches(key,filter){
 const aliases=(libraryBasics.records[key]||libraryBasics.notices[key])?.aliases||[];
 return [...recordPeople(key).names,...(complaintHeadings[key]?.aliases||[]),...aliases].some(name=>rosterNameMatches(name,filter));
}
// A number elsewhere in a file, including an OCR hit, cannot confirm that
// it belongs to the requested person. Match only explicitly paired labels.
function badgeListed(key,shield,filter,shieldOnly=false){
 const catalog=typeof recordBadges==='undefined'?[]:recordBadges[key]||[];
 const pairs=[...catalog,...(complaintHeadings[key]?.badges||[])];
 for(const name of recordPeople(key).names){
  const digits=name.match(/#(\d+)\b/);
  if(shieldOnly&&key==='CC-2026-051'&&complaintHeadings[key].staff.some(([person,role])=>person===name&&role==='involved'))continue;
  if(digits)pairs.push([name,digits[1]]);
 }
 return pairs.some(([name,digits])=>Number(digits)===Number(shield)&&(!filter||!!name&&rosterNameMatches(name,filter)));
}
const homePackets=[...libraryDecisions,...packetDB.rows];
function packetMatchesCase(r,query){
 if(!query)return true;
 const code=query.match(/^(?:cc )?2026 (\d{1,3})([a-d]?)$/);
 if(code){
  const id=code[1].padStart(3,'0')+code[2].toUpperCase();
  return r.id===id||id==='023'&&r.id?.startsWith('023');
 }
 const [ref]=caseReferences(query);
 return ref?.raw===query?matchesCaseKey([r.ref],ref.key):normalize(r.ref)===query;
}
// Always explain a record-level number match even if the title names someone else.
function badgeSourceLine(key,shield){
 if(!shield)return '';
 const l=summaryLabel;
 return (recordBadges[key]||[]).filter(([,number])=>Number(shield)===Number(number)).map(([name,number,page])=>
  '<p class="small mt-1 mb-1">'+esc(displayName(name))+' · #'+number+' · '+(key.startsWith('CC-2026-')?l('Source p. ','Pág. de origen '):l('PDF p. ','PDF pág. '))+page+'</p>'
 ).join('');
}
function homePacketResult(r,shield){
 const h=complaintHeadings[r.ref],l=summaryLabel;
 const path=summaryLanguage?'/es':'';
 const link=path+(['referral','jurisdiction'].includes(h.role)?'/records-room/#':'/library/?complaints=')+r.ref;
 const count=r.scan?.count||r.pages,form=r.scan?.form||r.form,review=r.scan?.review||r.review;
 const jump=(p,css,label)=>p?'<a class="'+css+'" href="'+esc(r.url)+'#page='+p+'" target="_blank" rel="noopener">'+label+p+'</a>':'';
 return '<a class="record-title" href="'+esc(link)+'">'+esc(complaintHeadingLabel(r.ref,h.titles[summaryLanguage]))+'</a>'+complaintDateLine(r.ref,r.url)+badgeSourceLine(r.ref,shield)+recordRoles(r.ref)+(['referral','unknown','reporting','response'].includes(h.role)||r.ref==='CC-2026-051'||r.ref==='CC-2026-002'?'<p class="small mt-2">'+esc(h.notes?.[summaryLanguage]||l('No individual officer identified.','No se identificó a un agente en particular.'))+'</p>':'')+
  '<div class="small my-2">'+count+l(count===1?' page':' páginas',count===1?' página':' páginas')+'</div>'+
  '<div class="d-flex flex-wrap gap-3 small"><a href="'+esc(r.url)+'" target="_blank" rel="noopener">'+(r.scan?l('PDF original','PDF original'):l('Final notice (PDF)','Aviso final (PDF)'))+'</a>'+
  jump(form,'packet-form',l('Complaint · p. ','Queja · pág. '))+jump(review,'packet-review',l('Review / findings · p. ','Revisión y conclusiones · pág. '))+'</div>';
}
const statusBox=$('#officer-status'),resultsBox=$('#officer-results');
let officerRows=[],offset=0,searchId=0;
function drawOfficers(){
 const next=officerRows.slice(offset,offset+8);
 for(const {r,pages,packet,shield} of next){
  const entry=document.createElement('article');
  entry.className='match';
  if(packet){
   entry.dataset.ref=r.ref;
   entry.innerHTML=homePacketResult(r,shield);
   resultsBox.append(entry);
   continue;
  }
  const page=pages[0]?.page||1;
  entry.innerHTML='<button class="record-title btn btn-link text-start p-0" data-detail="'+r.id+'" data-page="'+page+'">'+esc(complaintHeadingLabel(r.id,summaryTitle(r)))+'</button>'+referenceLine(r)+badgeSourceLine(r.id,shield)+recordRoles(r.id,summaryTitle(r))+'<div class="small my-2">'+r.pages+' páginas'+(pages.length?' · Mención de placa en '+pages.length+' página(s)':'')+'</div><div class="d-flex flex-wrap gap-3 small"><a href="'+esc(validUrl(r.url))+'" target="_blank" rel="noopener">PDF original</a>'+pages.slice(0,12).map(p=>'<button class="btn btn-sm btn-link p-0" data-detail="'+r.id+'" data-page="'+p.page+'">Página '+p.page+'</button>').join('')+'</div>';
  resultsBox.append(entry);
 }
 offset+=next.length;
 $('#more-officers').hidden=offset>=officerRows.length;
}
$('#more-officers').onclick=drawOfficers;
function clearOfficers(){
 searchId++;$('#officer-mentions').replaceChildren();offset=0;officerRows=[];resultsBox.replaceChildren();statusBox.textContent='';
 $('#more-officers').hidden=true;$('#find').disabled=!documents.length;
}
$('#officer-form').onreset=()=>{clearOfficers();$('#query').focus()};
$('#officer-form').onsubmit=async event=>{
 event.preventDefault();clearOfficers();const now=searchId;
 const quick=interpret($('#query').value),first=parts($('#first').value),last=parts($('#last').value);
 const key=normalizeCase($('#case').value),extra=quick.ref||'';
 const es=document.documentElement.lang==='es';
 const words=quick.words||[];
 const filter=first.length||last.length||words.length?{first,last,words}:null;
 const pairs=ref=>officerLabel(ref.title,filter);
 $('.hits').hidden=false;
 const warn=text=>{statusBox.textContent=text;statusBox.focus()};
 if($('#query').value.trim()&&!normalize($('#query').value))return warn(es?'Escriba un nombre o número.':'Enter a name or number.');
 if(quick.badge&&$('#shield').value&&Number(quick.badge)!==Number($('#shield').value))return warn(es?'Use un solo número de placa.':'Use just one badge number.');
 if(extra&&key&&extra!==key)return warn(es?'Use un solo número de caso.':'Use just one case number.');
 const packet=(extra||key).match(/^cc 2026 (\d{1,3})([a-d]?)$/);
 const year=$('#year').value,shield=quick.badge||$('#shield').value.trim(),mode=$('#availability').value;
 if([['#first',first.length],['#last',last.length],['#case',key.length]].some(([id,len])=>$(id).value.trim()&&!len)){
  statusBox.textContent='Escriba un nombre o referencia con letras o números.';return;
 }
 const eligible=documents.filter(r=>{
  if(year&&!caseYears(r).includes(year))return false;
  if(mode==='none'&&r.searchablePages||mode==='partial'&&(!r.searchablePages||!r.reviewPages)||mode==='complete'&&r.reviewPages)return false;
  if(!acceptsCase(r,key)||!acceptsCase(r,extra))return false;
  // With a shield, evaluate both fields together below.
  return !filter||shield||r.references.some(pairs)||personMatches(r.id,filter);
 }).map(r=>filter?matchingReference(r,pairs):r);
 let incomplete=false;
 if(shield&&!filter&&eligible.length&&!corpus){
  $('#find').disabled=true;statusBox.textContent='Buscando el número de placa en las páginas…';
  try{await loadCorpus()}catch{incomplete=true}
  if(now!==searchId)return;
  $('#find').disabled=false;
 }
 const badge=shield&&!filter&&corpus?new RegExp('\\b(?:shield|badge|shld)\\b[\\s.:#-]*(?:(?:no|number|num)[\\s.:#-]*)?0*'+shield.replace(/^0+(?=\d)/,'')+'\\b','i'):null;
 officerRows=eligible.map(r=>({r,shield,pages:badge?(corpus.get(r.id)||[]).filter(p=>p.text&&badge.test(p.text)):[],heading:summaryTitle(r)})).filter(a=>!shield||a.pages.length||badgeListed(a.r.id,shield,filter));
 if(!mode||mode==='none')for(const r of homePackets){
  if(year&&r.ref.slice(3,7)!==year||!packetMatchesCase(r,key)||!packetMatchesCase(r,extra))continue;
  if(shield ? !badgeListed(r.ref,shield,filter,quick.shieldOnly) : filter&&!personMatches(r.ref,filter))continue;
  officerRows.push({r,shield,packet:true,heading:complaintHeadings[r.ref].titles[summaryLanguage]});
 }
 officerRows.sort((a,b)=>a.heading.localeCompare(b.heading,es?'es':'en',{numeric:true,sensitivity:'base'}));
 const count=officerRows.length;
 statusBox.textContent=(count?count+' PDF'+(count===1?' encontrado':' encontrados')+'. ':'No se encontró ningún PDF. Pruebe otra ortografía o use menos filtros. ')+(badge?'El número puede corresponder a otra persona. Verifique el original.':filter?summaryLabel('Matches include file labels and people listed in different roles. A mention alone does not establish misconduct.','Las coincidencias incluyen nombres de archivos y personas con distintas funciones. Una mención por sí sola no demuestra una falta.'):'');
 const shared=repeatedReferenceNote(officerRows);
 if(shared)statusBox.append(' '+shared);
 if(incomplete)statusBox.append(summaryLabel(' Scanned text is unavailable. Results from older files may be incomplete.',' El texto escaneado no está disponible. Pueden faltar resultados de archivos anteriores.'));
 if(packet&&count&&!filter&&!shield){
  const cc='CC-2026-'+packet[1].padStart(3,'0')+packet[2].toUpperCase();
  const a=document.createElement('a');
  const referral=['referral','jurisdiction'].includes(complaintHeadings[cc]?.role);
  a.href=(es?'/es':'')+(referral?'/records-room/#':'/library/?complaints=')+cc;
  a.textContent=(referral?summaryLabel('Open in the Reading Room','Abrir en la sala de lectura'):summaryLabel('Open in the Library','Abrir en la biblioteca'))+' · '+cc;
  statusBox.append(a);
 }
 drawOfficers();statusBox.focus();
 if(!shield&&(quick.words?.length>1||first.length&&last.length)&&!(quick.words?.length&&(first.length||last.length))){
  const box=$('#officer-mentions');
  try{
   const leads=await extraNamePages((quick.words?.length?quick.words:[...first,...last]).join(' '));
   if(now!==searchId)return;
   const subset=leads.filter(({id})=>{
    const d=docById(id);
    if(year&&!caseYears(d).includes(year))return false;
    if(!acceptsCase(d,key)||!acceptsCase(d,extra))return false;
    return !(mode==='none'&&d.searchablePages||mode==='partial'&&(!d.searchablePages||!d.reviewPages)||mode==='complete'&&d.reviewPages);
   });
   renderNamePages(box,subset);
   if(subset.length)statusBox.append(' Revise las posibles coincidencias en las páginas escaneadas que aparecen más abajo.');
  }catch{if(now===searchId)nameNotice(box,'No se pudieron consultar las páginas escaneadas. Los resultados por nombre siguen disponibles.')}
 }
};
if(documents.length)setupOfficers();

// Keep active filters apparent even when the disclosure is closed.
{
 const advanced=document.getElementById('advanced');
 const count=document.getElementById('filter-count');
 const form=document.getElementById('officer-form');
 const controls=Array.from(advanced.querySelectorAll('input,select'));
 const update=()=>{
  const n=controls.filter(el=>el.value.trim()).length;
  count.textContent=n?' ('+n+')':'';
 };
 form.addEventListener('reset',()=>{advanced.open=false;count.textContent=''});
 advanced.addEventListener('invalid',()=>{advanced.open=true},true);
 advanced.addEventListener('input',update);
 advanced.addEventListener('change',update);
 window.addEventListener('pageshow',update);
 update();
}
