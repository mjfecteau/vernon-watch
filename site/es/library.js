'use strict';
// Prepare the OCR index only for visitors who search page text. Boilerplate
// comes from complete lines repeated in independent PDFs, never from common
// words alone. Keep a boundary in their place so a phrase cannot cross them.
let ocrIndex;
let nameWords;
function couldBeFullName(words){
 if(words.length<2)return false;
 // The optional lookup only knows full names. Ordinary topic queries and
 // search-as-you-type fragments should not trigger network requests.
 if(!nameWords){
  const ids=new Set([...Object.keys(libraryBasics.records),...Object.keys(complaintHeadings)]);
  nameWords=new Set();
  for(const id of ids)for(const name of recordPeople(id).names){
   for(const word of normalize(name).split(' '))nameWords.add(word);
  }
 }
 return words.every(w=>nameWords.has(w));
}

function indexOCR(files){
 const counts=new Map(),lines=new Map();
 for(const group of files.values()){
  const seen=new Set();
  for(const p of group){
   if(!p.text)continue;
   const list=p.text.split(/\r?\n/).map(normalize).filter(Boolean);
   lines.set(p,list);
   for(const line of list)if(line.length>=18&&line.includes(' '))seen.add(line);
  }
  for(const line of seen)counts.set(line,(counts.get(line)||0)+1);
 }
 const boilerplate=new Set([...counts].filter(([,n])=>n>=12).map(([s])=>s));
 const skip=line=>boilerplate.has(line)||
  /^(?:(?:[a-z]{1,4} ){0,5}(?:city of )?(?:mount vernon )?police department|city of mount vernon|(?:mount vernon )?ny 10550|(?:phone|fax|tel) 914 \d{3} \d{4}|internal affairs notified n a)$/.test(line)||
  /^(?:[a-z]{1,4} ){0,5}2 (?:north |n )?roosevelt (?:square|sq)(?: north)?(?: (?:mount|mt) vernon(?: ny)?(?: 10550)?)?$/.test(line)||
  /\brear end\b.{0,55}\b(?:right angle|head on|sideswipe)\b/.test(line)||line==='rear end';
 const index=new Map();
 for(const [p,list] of lines)index.set(p,maskFormText(' '+list.map(line=>skip(line)?'|':line).join(' ')+' '));
 return {index,skip};
}
// OCR often attaches signatures and form labels to the preceding narrative.
// Mask those phrases in place without removing the rest of the sentence.
function maskFormText(text){
 return text.replace(/\b(?:respectfully submitted|command discipline report election|race sex employment nature of|officer signature required at end of report|use reverse side for additional information|decline to accept any disciplinary action without a formal hearing|formal hearing on written charges before a|my right to a formal hearing before a)\b/g,
  phrase=>phrase.replace(/[a-z]+/g,'|'));
}
function ocrQuery(value,mode){
 const phrase=normalize(value);
 const quoted=value.replace(/[“”«»]/g,'"');
 const parts=quoted.match(/"[^"]+"|[^"\s]+/g)||[];
 const phrases=mode==='words'||/"[^"]+"/.test(quoted)?
  parts.flatMap(piece=>piece.startsWith('"')?[normalize(piece)]:normalize(piece).split(' ')):[phrase];
 return {phrase,required:[...new Set(phrases.filter(Boolean))]};
}
function rankedPages(group,query,sources,lookup){
 const hits=[];
 if(!query.required.length)return hits;
 const needle=' '+query.phrase+' ';
 for(const p of group){
  const text=lookup.get(p);
  if(!text||!query.required.every(part=>text.includes(' '+part+' ')))continue;
  let position=text.indexOf(needle),count=0;
  // An adjacent phrase outranks separated words regardless of PDF size.
  while(position>=0&&count<6){
   count++;
   position=text.indexOf(needle,position+needle.length-1);
  }
  const cited=sources.has(p.page);
  // Prefer the cited finding or narrative over an attached policy excerpt.
  const policy=text.includes(' operational procedures procedure no ')||text.includes(' the purpose of this order is ');
  const score=(count?100:0)+count*3+(cited?7:0)-(policy?10:0);
  hits.push({text:p.text,page:p.page,score,query});
 }
 return hits.sort((a,b)=>b.score-a.score||a.page-b.page);
}
function compareRelevance(a,b){
 const score=row=>row.pageMatches[0].score+Math.min(6,row.pageMatches.length);
 return score(b)-score(a);
}
// Map normalized tokens back to original offsets only for the excerpts in
// view. The full transcript is never trimmed, rewritten or stripped of lines.
function ocrHighlight(text,query,skip,excerpt=false){
 const tokens=[];
 for(const line of text.matchAll(/[^\r\n]+/g)){
  if(skip(normalize(line[0]))){tokens.push({word:'|'});continue}
  for(const m of line[0].matchAll(/[\p{L}\p{N}\p{M}]+/gu)){
   const start=line.index+m.index;
   for(const word of normalize(m[0]).split(' '))if(word)tokens.push({word,start,end:start+m[0].length});
  }
 }
 const parts=[query.phrase,...query.required].map(x=>x.split(' '));
 const visible=maskFormText(tokens.map(t=>t.word).join(' ')).split(' ');
 const spans=[];
 for(let i=0;i<tokens.length;i++){
  const match=parts.find(words=>words.every((w,j)=>w===visible[i+j]));
  if(!match)continue;
  spans.push({start:tokens[i].start,end:tokens[i+match.length-1].end,weight:match.length});
  i+=match.length-1;
 }
 const best=spans.reduce((a,b)=>!a||a.weight<b.weight?b:a,null);
 const start=excerpt&&best?Math.max(0,best.start-90):0;
 const end=excerpt?Math.min(text.length,Math.max(start+340,best?.end||0)):text.length;
 let html=start?'…':'',cursor=start;
 for(const span of spans){
  if(span.start<start||span.end>end)continue;
  html+=esc(text.slice(cursor,span.start))+'<mark>'+esc(text.slice(span.start,span.end))+'</mark>';
  cursor=span.end;
 }
 return html+esc(text.slice(cursor,end))+(end<text.length?'…':'');
}
function transcriptHighlight(text){
 return ocrIndex&&$('#scope').value!=='titles'&&!activeCC?
  ocrHighlight(text,ocrQuery($('#search').value,$('#scope').value),ocrIndex.skip):highlight(text,terms());
}
function ocrSnippet(r,hits){
 const best=hits[0];
 const label=ui(hits.length===1?'matching page':'matching páginas',hits.length===1?'página coincidente':'páginas coincidentes');
 const jump=ui('Open PDF at page ','Abrir PDF en la página ')+best.page;
 return '<div class="snippet"><b>'+hits.length+' '+label+ui(' · Best match on page ',' · Mejor coincidencia en la página ')+best.page+'</b>'+
  '<span lang="en">'+ocrHighlight(best.text,best.query,ocrIndex.skip,true)+'</span>'+
  '<div class="record-actions"><button data-detail="'+r.id+'" data-page="'+best.page+'">'+ui('Leer esta página','Leer esta página')+'</button>'+
  '<a href="'+esc(validUrl(r.url))+'#page='+best.page+'" target="_blank" rel="noopener">'+jump+' ↗</a></div></div>';
}
const relevance=new Option(ui('Relevance','Relevancia'),'relevance');
relevance.hidden=relevance.disabled=true;
$('#sort').add(relevance,0);
$('#scope').add(new Option(ui('All words on a page','Palabras en la misma página'),'words'));
let hadQuery=false;
function searchControls(value){
 const mode=activeCC?'titles':$('#scope').value;
 const textMode=mode!=='titles';
 const ranked=textMode&&!!value;
 if(relevance.hidden===ranked){
  relevance.hidden=relevance.disabled=!ranked;
  $('#sort').value=ranked?'relevance':'az';
 }
 // Only reset on clearing. An explicit browse view may be sorted while blank.
 if(hadQuery&&!value)$('#sort').value='az';
 hadQuery=!!value;
 if(!activeCC)$('#search').placeholder=textMode?ui('Phrase in the original document','Frase del documento original'):oldPlaceholder;
 return mode;
}

let limit=12,renderVersion=0;
async function render(){const version=++renderVersion;
 const value=$('#search').value.trim();
 const mode=searchControls(value);
 const extraBox=$('#text-mentions');
 extraBox.replaceChildren();
 // The main Library opens as a search form. Explicit collections and direct
 // record links remain browsable without requiring an additional query.
 const idle=!value&&!activeCC&&!departmentView&&!originalsMode&&!filter&&!identification.value;
 $('#result-controls').hidden=idle;
 const names=mode==='titles'?surnameResults(value):null;
 if(renderComplaints(names))return;
 preserveIdentification();
 if(idle){
  $('#results-status').textContent='';
  $('#results').replaceChildren();
  $('#results').setAttribute('aria-busy','false');
  $('#more').hidden=true;
  $('#search-hint').textContent=mode==='titles'?
   ui('Enter a name or case number, or choose All documents to browse.','Escriba un nombre o número de caso, o elija Todos los documentos para ver la lista.'):
   mode==='text'?ui('Search a phrase in the original text.','Busque una frase en el idioma original.'):
   ui('Use quotes to keep a phrase together.','Use comillas para buscar una frase exacta.');
  return;
 }
 const words=terms(),textSearch=mode!=='titles'&&!!value;
 $('#results').setAttribute('aria-busy','true');
 if(textSearch&&!corpus){$('#results-status').textContent='Cargando el texto disponible…';$('#search-hint').textContent='Cargando el texto digitalizado para esta visita.';try{await loadCorpus()}catch(e){if(version!==renderVersion)return;$('#results').innerHTML='<div class="empty">'+esc(e.message)+'<p>Inténtelo de nuevo o busque por título y número de caso.</p><button id="retry-search">Volver a buscar</button></div>';$('#results-status').textContent='Texto no disponible';$('#results').setAttribute('aria-busy','false');return}}
 if(version!==renderVersion)return;
 const ref=caseReferences($('#search').value.trim()).find(r=>r.raw===$('#search').value.trim());
 const badge=!textSearch&&explicitBadge($('#search').value);
 // This filter counts indexed case references. A heading alone can be an
 // editorial identifier, even when no reference is indexed for that PDF.
 const eligible=documents.filter(r=>inCollection(r)&&hasIdentification(r.id)&&
  (filter!=='case'||r.caseIds.length||libraryBasics.records[r.id]?.refs.some(ref=>catalogCaseYear(ref,catalogYear))));
 const query=ocrQuery($('#search').value,mode);
 if(textSearch&&!ocrIndex)ocrIndex=indexOCR(corpus);
 let rows=[];
 for(const r of eligible){
  if(textSearch){
   const sources=new Set(libraryBasics.records[r.id].sources.filter(([id])=>id===r.id).map(([,n])=>n));
   const pageMatches=rankedPages(corpus.get(r.id)||[],query,sources,ocrIndex.index);
   if(pageMatches.length)rows.push({r,pageMatches});
   continue;
  }
  if(names){
   if(names.has(r.id))rows.push({r,pageMatches:[]});
   continue;
  }
  let found=badge?badgeMatches(r.id,badge):ref?
   matchesCaseKey([complaintHeadings[r.id]?.ref||'',...r.caseIds,...r.references.map(x=>x.title)],ref.key):
   r.references.some(a=>matches(fileSearchText(a.title)+' '+r.caseIds.join(' '),words))||
   recordNameMatch(r.id,words)||matches(complaintHeadings[r.id]?.titles[langIndex]||'',words);
  if(!ref&&!badge&&filter!=='case'&&copyByID.has(r.id)){
   const copy=copyByID.get(r.id);
   found=found||matches([copy.file,...copy.label,compilation.file,'Gregory Addison compilation recopilación'].join(' '),words);
  }
  if(found)rows.push({r,pageMatches:[]});
 }
 if(!departmentView&&!textSearch){
  for(const notice of libraryDecisions){
   if(!hasIdentification(notice.ref))continue;
   if(names?names.has(notice.ref):badge?badgeMatches(notice.ref,badge):ref?caseReferences(notice.ref)[0].key===ref.key:recordNameMatch(notice.ref,words)||matches(decisionSearchText(notice),words))rows.push({r:{title:notice.ref,pages:notice.pages},notice});
  }
 }
 const originals=rows.length;
 if(!departmentView&&!textSearch){
  for(const packet of (originalsMode?packetDB.rows:civilianPackets)){
   if(hasIdentification(packet.ref)&&(!originalsMode||packet.scan)&&(names?names.has(packet.ref):packetMatches(packet,$('#search').value)))rows.push({r:{title:packet.ref,pages:packet.scan?.count||1},packet});
  }
 }
 const compilationVisible=departmentView&&!names&&!textSearch&&words.length>0&&rows.some(row=>copyByID.has(row.r.id));
 // Sort on the same public headings visitors see.
 for(const row of rows){
  const r=row.r;
  row.displayTitle=(row.packet||row.notice)?resultHeading(row.packet||row.notice,names):names?.get(r.id)||summaryTitle(r);
 }
 const sort=$('#sort').value,dir=sort==='za'?-1:1;
 rows.sort((a,b)=>(sort==='relevance'&&textSearch?compareRelevance(a,b):0)||(sort==='pages'?b.r.pages-a.r.pages:0)||
   dir*(titleOrder.compare(a.displayTitle,b.displayTitle)||
        titleOrder.compare(a.r.id||a.r.title,b.r.id||b.r.title)));
 $('#results-status').textContent=rows.length.toLocaleString()+ui(rows.length===1?' documento':' documents',rows.length===1?' documento':' documentos')+
  (words.length?ui(' que coinciden con la búsqueda',rows.length===1?' que coincide con la búsqueda':' que coinciden con la búsqueda'):'');
 const indexed=eligible.filter(d=>d.searchablePages>0).length;
 $('#search-hint').textContent=mode==='titles'?ui('Search by title, case number or name.','Busque por título, número de caso o nombre.'):
  (mode==='text'?ui('Search a phrase in the original text.','Busque una frase en el idioma original.'):ui('Use quotes to keep a phrase together.','Use comillas para buscar una frase exacta.'))+
  ui(' Repeated headers and common form text are omitted.',' Se omiten encabezados repetidos y texto común de formularios.')+
  (textSearch?' OCR · '+indexed+ui(' PDFs with con texto text',' PDF con texto disponible'):'');
 if(textSearch){
  const count=rows.reduce((sum,row)=>sum+row.pageMatches.length,0);
  $('#results-status').textContent=rows.length+' PDF'+(rows.length===1||langIndex?'':'s')+' · '+count+' '+
   ui(count===1?'matching page':'matching páginas',count===1?'página coincidente':'páginas coincidentes');
 }
 if(names){
  $('#search-hint').textContent=surnameHint($('#search').value);
 }else if(!departmentView&&!words.length&&filter==='all'&&!identification.value&&!textSearch){
  // The default collection omits the separately listed 2026 referral.
  const notices=rows.filter(row=>row.notice).length;
  const kind=originalsMode==='all'?ui('catalog files','archivos del catálogo'):originalsMode?ui('earlier files','archivos anteriores'):ui('complaint files','archivos de quejas');
  $('#results-status').textContent=rows.length+ui(' PDFs · ',' PDF · ')+
   (originals-notices)+' '+kind+' + '+notices+ui(' decisions',' decisiones')+
   ' + '+(rows.length-originals)+ui(' packets from 2026',' expedientes de 2026');
 }else if(!textSearch&&words.length){
  const shared=repeatedReferenceNote(rows);
  if(shared)$('#search-hint').textContent=shared;
 }
 $('#results').innerHTML=(compilationVisible?compilationLink():'')+rows.slice(0,originalsMode==='1'?rows.length:limit).map(({r,pageMatches,notice,packet,displayTitle})=>packet?packetCard(packet,displayTitle):notice?decisionCard(notice,displayTitle):originalsMode&&!textSearch?originalResult(r,displayTitle):!departmentView&&!originalsMode?earlierCard(r,displayTitle,pageMatches,names?[]:words):`<article class="record card border-0 shadow-sm mb-3"><div class="doc-icon" aria-hidden="true">▤</div><div><div class="record-meta">PDF ORIGINAL · ${r.pages} PÁGINAS</div><button class="record-title btn btn-link text-start p-0" data-detail="${r.id}">${highlight(complaintHeadingLabel(r.id,displayTitle),names?[]:words)}</button><div class="record-info">${referenceLine(r)}${recordRoles(r.id,displayTitle)}${(complaintHeadings[r.id]?.role==='agency'||complaintHeadings[r.id]?.notes)?targetNote(r):''}${summaryBody(libraryBasics.records[r.id],true)}</div>${pageMatches.length?ocrSnippet(r,pageMatches):''}<div class="record-actions">${fullFileLink(r)}<button data-detail="${r.id}">Ver resumen</button></div>${relatedCopies(r.id)}${sourceCopyLink(r)}</div></article>`).join('')||'<div class="empty"><b>'+ ('No hay documentos que coincidan en esta categoría.')+'</b><p>'+('Pruebe con menos palabras, otra ortografía o una categoría distinta. La falta de resultados no descarta un incidente.')+'</p><button id="reset">Borrar búsqueda y filtros</button></div>';
 if(textSearch&&couldBeFullName(words)&&!/["“”«»]/.test($('#search').value)){
  const ids=new Set(eligible.map(d=>d.id));
  extraNamePages(words.join(' ')).then(hits=>{if(version===renderVersion)renderNamePages(extraBox,hits.filter(h=>ids.has(h.id)))}).catch(()=>{if(version===renderVersion)nameNotice(extraBox,'Las coincidencias adicionales no están disponibles por ahora.')});
 }
 $('#more').hidden=originalsMode==='1'||rows.length<=limit;$('#results').setAttribute('aria-busy','false');
}

function setFilter(next){markFilter(next);firstPage()}
let debounce;
function firstPage(){
 clearTimeout(debounce);
 limit=12;
 render();
}
$('#search-form').addEventListener('submit',e=>{e.preventDefault();firstPage()});
$('#search').addEventListener('input',()=>{
 renderVersion++;
 clearTimeout(debounce);
 if(!$('#search').value.trim()){
  firstPage();
  return;
 }
 // An edit is pending even if the previous results are still on screen.
 hadQuery=true;
 $('#results').setAttribute('aria-busy','true');
 debounce=setTimeout(firstPage,180);
});
$('#scope').addEventListener('change',firstPage);
$('#sort').addEventListener('change',firstPage);
$('#more').addEventListener('click',()=>{limit+=12;render()});
document.addEventListener('click',e=>{
 const f=e.target.closest('[data-filter]');
 if(f)setFilter(f.dataset.filter);
 if(e.target.id==='reset'){
  identification.value='';$('#search').value='';$('#scope').value='titles';
  setFilter(departmentView||originalsMode?'all':'');
 }
 if(e.target.id==='retry-search')render();
});
if(documents.length)render();
