'use strict';
(async()=>{
const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],es=document.documentElement.lang==='es',lang=+es,t=(en,sp)=>es?sp:en,base=es?'/es':'';
const esc=x=>String(x??'').replace(/[<>&"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=x=>String(x).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const order=new Intl.Collator(es?'es':'en',{numeric:true,sensitivity:'base'});
const sort=(a,b)=>order.compare(String(a),String(b));
const unique=a=>[...new Set(a.filter(Boolean))];
const types={file:t('Complaint file','Expediente de queja'),dept:t('Department file','Documento interno'),notice:t('Final notice','Aviso final'),scan:t('Scanned packet','Expediente escaneado'),excerpt:t('Excerpt','Extracto')};
const status={letter:t('Department letter','Carta del departamento'),adjudication:t('Final notice','Aviso final'),review:t('Internal review','Revisión interna'),report:t('Investigation report','Informe de investigación'),recommendation:t('Recommendation','Recomendación'),conflicting:t('Reviews differ','Hay discrepancias'),unclear:t('Unverified','Sin verificar'),reviewed:t('Reviewed record','Documento revisado'),form:t('Form','Formulario'),order:t('Order','Orden'),counseling:t('Counseling','Asesoramiento correctivo'),attendance:t('Attendance','Asistencia'),charges:t('Charges','Cargos'),employment:t('Employment','Empleo'),referral:t('Referral','Remisión'),S:t('Some support in review','Algún respaldo en la revisión'),O:t('Other findings only','Solo otros resultados'),U:t('No verified finding','Sin resultado verificado')};
const labels={last:t('Last name','Apellido'),first:t('First name','Nombre'),count:t('Records','Registros'),complaints:t('Complaint records','Registros de quejas'),dept:t('Department files','Documentos internos'),years:t('Case years','Años de casos'),sources:t('Sources','Fuentes'),ref:t('Reference','Referencia'),who:t('Names in record','Nombres en el documento'),year:t('Case year','Año del caso'),kind:t('Record type','Tipo de registro'),stage:t('Review status','Estado de revisión'),pages:t('PDF pages','Páginas del PDF'),what:t('What was reported','Qué se informó'),result:t('Outcome or review','Resultado o revisión'),pdf:t('Source PDF','PDF fuente'),initial:t('Last name initial','Inicial del apellido')};
const roleLabels={listed:t('Complaint or notice','Queja o aviso'),involved:t('Officers involved','Agentes que intervinieron'),review:t('Investigated or reviewed','Investigación o revisión'),mentioned:t('Other mentions','Otras menciones')};
Object.assign(labels,roleLabels,{numbers:t('Badges or staff IDs','Placas o identificadores de personal'),roles:t('Roles','Funciones')});
const fields={people:['last','first','count','listed','involved','review','mentioned','years','numbers','sources'],complaints:['ref','pdf','who','year','kind','stage','what','result','pages'],files:['ref','pdf','who','kind','year','pages','what','result','stage']};
const initial={people:'last',complaints:'who',files:'ref'};
const link=(url,label,css='')=>'<a'+(css?' class="'+css+'"':'')+' href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>';
const deptTitle=t('Department record','Documento del departamento'),unknown=t('Unspecified','Sin especificar'),k5805='c890166677a8aa6267a0';
const years=refs=>unique(refs.map(v=>v.match(/(?:^|-)((?:19|20)\d{2})(?=-)/)?.[1])).sort(sort);
const records=[];
try{
 const resp=await fetch('/catalog.json?v=originals2');if(!resp.ok)throw Error('catalog');
 const source=await resp.json();
 const reviews=new Map(publicComplaints.map(r=>[r.primary[0],r]));
 for(const d of source.documents){
  const b=libraryBasics.records[d.id],h=complaintHeadings[d.id],cc=complaintFileIds.has(d.id);
  const refs=unique([h?.ref,...b.refs,...d.caseIds]);
  const ref=h?.ref||b.refs[0]||d.caseIds[0]||t('No case number listed','Sin número de caso');
  const names=unique([...b.who,...(h?.role==='agency'?[]:h?.names||[])]);
  const who=h?.role==='agency'?t('Department as a whole','Departamento en conjunto'):names.join(', ')||unknown;
  if(d.url!=='/library/originals/'+(d.id===k5805?'CC-2023-MV-5805':d.id)+'.pdf')throw Error('Unknown file');
  records.push({id:d.id,names,ref,refs,who,years:years(cc?[ref]:refs),kind:cc?'file':'dept',stage:cc&&reviews.has(d.id)?reviews.get(d.id).stage:b.stage,pages:d.pages,url:d.url,what:b.what[lang],result:b.result[lang],term:[...d.references.map(a=>a.title),...(b.aliases||[])].join(' '),detail:base+(cc?'/library/':'/records-room/department/')+'#record-'+d.id+'-1',note:d.id==='19b56543fce14c56b762'?t('Pages 10–16, 18 and 35–41 are black in the supplied PDF.','Las páginas 10 a 16, 18 y 35 a 41 ya están en negro en el PDF recibido.'):h?.notes?.[lang],role:h?.role});
 }
 for(const d of libraryDecisions){
  const b=libraryBasics.notices[d.ref];
  records.push({id:d.ref,ref:d.ref,refs:[d.ref],names:b.who,who:b.who.join(', '),years:years([d.ref]),kind:'notice',stage:'adjudication',role:'notice',note:complaintHeadings[d.ref]?.notes?.[lang],url:d.url,pages:d.pages,form:d.form,review:d.review,originalPages:d.originalPages,sourceOrder:d.sourceOrder,what:b.what[lang],result:b.result[lang],detail:base+'/library/?complaints='+d.ref});
 }
 for(const d of packetDB.rows){
  const h=complaintHeadings[d.ref];const extra=['jurisdiction','referral'].includes(h.role);
  records.push({id:d.ref,ref:d.ref,refs:[d.ref],extra,scan:d.scan,names:h.names,who:h.names.join(', ')||unknown,years:['2026'],kind:d.scan?'scan':'excerpt',stage:extra?h.role:d.group,pages:d.scan?.count||1,url:d.url,what:d.what[lang],result:d.result[lang],detail:extra?base+'/records-room/#'+d.ref:base+'/library/?complaints='+d.ref,note:h.notes?.[lang],role:h.role,sourcePages:d.scan.included});
 }
 const total=Number($('#database').dataset.files);
 if(records.length!==total||new Set(records.map(d=>d.id)).size!==total)throw Error('incomplete');
}catch(e){
 $('#empty').textContent=t('Could not load all records. Reload the page or open the Complaint Library.','No se pudieron cargar los registros. Recargue la página o abra la biblioteca de quejas.');return;
}
function rosterFor(d){
 const h=complaintHeadings[d.id];
 const roster=new Map();
 const add=(person,role)=>{if(person&&!roster.has(person))roster.set(person,role)};
 if(h?.role!=='agency')for(const n of h?.names||[])add(n,h.role==='reporting'?'involved':'listed');
 for(const [name,role] of h?.staff||[])add(name,role==='subject'?'listed':role);
 for(const n of d.names)add(n,'mentioned');
 return roster;
}
function roleFor(d,person){
 const role=d.roster.get(person);
 if(role==='involved'){
  if(d.ref==='CC-2026-002')return t('Provided video for the review','Entregó el video para la revisión');
  if(d.ref==='CC-2026-028'&&person==='Alexander Green')return t('Provided recordings for the review','Entregó las grabaciones para la revisión');
  if(d.ref==='CC-2026-051')return t('Robbery case report · staff IDs','Informe del robo · identificadores de personal');
  if(['unknown','response'].includes(d.role))return t('Responding staff','Personal que intervino');
  if(d.role==='reporting')return t('Reporting officer','Agente que redactó el informe');
 }
 if(role==='review'&&d.ref==='CC-2026-051')return t('Complaint assignment memo','Memorando de asignación de la queja');
 if(role==='listed'&&d.role==='review')return t('Identified in the review','En la revisión');
 return roleLabels[role];
}
function groupedStaff(d){
 const groups=[];
 if(['badge','unknown'].includes(d.role)){
  const h=complaintHeadings[d.id];
  groups.push([h.titles[lang],h.topics[lang]]);
  if(d.role==='badge')groups.push([t('Badge numbers','Números de placa'),h.names.join(' · ')]);
 }
 if(d.role==='referral')groups.push([t('Referral','Remisión'),complaintHeadings[d.id].titles[lang]]);
 if(d.role==='agency')groups.push([t('Complaint concerns','La queja se refiere a'),t('Department as a whole','El departamento en conjunto')]);
 const byRole=new Map();
 for(const key of Object.keys(roleLabels)){
  if(d.role==='badge'&&key==='listed')continue;
  for(const [name,role] of d.roster){
   if(role!==key)continue;
   const label=roleFor(d,name);
   if(!byRole.has(label))byRole.set(label,[]);
   const numbers=(recordBadges[d.id]||[]).filter(([person])=>person===name).map(([,n])=>'#'+n);
   const person=role==='listed'?complaintHeadingLabel(d.id,displayName(name)):displayName(name);
   byRole.get(label).push([person,...numbers].join(' '));
  }
 }
 for(const [label,names] of byRole)groups.push([label,names.join(' · ')]);
 return groups;
}
const staffLines=d=>d.groups.map(([label,names])=>'<div class="db-personnel"><b>'+esc(label)+'</b> '+esc(names)+'</div>').join('')||esc(unknown);
for(const d of records){
 d.roster=rosterFor(d);
 d.names=[...d.roster.keys()];
 d.groups=groupedStaff(d);
 d.who=d.groups.map(a=>a.join(' — ')).join(' | ')||unknown;
 d.orderName=complaintHeadings[d.id]?.titles[lang]||d.names[0]||d.ref;
 d.year=d.years.join(', ')||'—';
 d.search=norm([d.ref,...(complaintHeadings[d.id]?.aliases||[]),...d.refs,...(libraryBasics.notices[d.id]?.aliases||[]),d.who,...(recordBadges[d.id]||[]).map(([,number])=>number),...d.names,d.what,d.result,d.year,d.term,d.note,types[d.kind],status[d.stage]].join(' '));
}
const pkLabel=d=>d.kind==='excerpt'?t('Excerpt','Extracto'):d.kind==='notice'?t('Decision packet','Expediente de decisión'):['scan','dept'].includes(d.kind)?t('Original PDF','PDF original'):t('Full packet','Expediente completo');
// Combine an inline badge with a plain full name only when another document
// explicitly pairs that same full name and number. Keep the original row labels.
const pairedNames=new Map();
for(const rows of Object.values(recordBadges))for(const [name,n] of rows){
 if(name.includes(' '))pairedNames.set(name+' #'+n,name);
}
function personNumbers(d,name){
 const inline=/#(\d+)$/.exec(name)?.[1];
 const numbers=(recordBadges[d.id]||[]).filter(([n])=>n===name).map(([,id])=>id);
 return unique([inline,...numbers]);
}
function people(docs,scope='',matchPerson=()=>true){
 const map=new Map();
 for(const d of docs)if(!d.extra)for(const name of d.names){
  if(name.startsWith('#')||!matchPerson(d,name)||scope&&d.roster.get(name)!==scope)continue;
  const key=pairedNames.get(name)||name;
  if(!map.has(key))map.set(key,new Map());
  const sources=map.get(key);
  if(!sources.has(d))sources.set(d,name);
 }
 return [...map].map(([key,sources])=>{
  const name=key.replace(/ #\d+$/,''),links=[...sources.keys()];
  const [last,first]=filing(name),dept=links.filter(d=>d.kind==='dept').length;
  const byRole=Object.fromEntries(Object.keys(roleLabels).map(k=>[k,links.filter(d=>d.roster.get(sources.get(d))===k).length]));
  const numbers=unique(links.flatMap(d=>personNumbers(d,sources.get(d)).map(n=>d.ref==='CC-2026-051'?'ID '+n:'#'+n))).join(', ')||'—';
  return {name,numbers,sources,first:first||'—',last,links,...byRole,initial:last[0].toUpperCase(),years:unique(links.flatMap(d=>d.years)).sort(sort).join(', ')||'—',count:links.length,dept,complaints:links.length-dept};
 });
}
function pool(mode){return records.filter(d=>mode==='people'?!d.extra:(mode==='complaints'?d.kind!=='dept'&&!d.extra:['file','dept','scan','notice'].includes(d.kind)))}
const views=all('button[data-view]'),params=new URLSearchParams(location.search);
const state={hidden:new Set(),folded:new Set()};
let view,rows=[],ordered=[],opened='',letter='',unmatched=[];
const main=$('#database'),query=$('#db-search'),zone=$('#db-table'),dlg=$('#db-detail');
const sortKey=()=>$('#sort').value,dir=()=>$('#direction').value==='desc'?-1:1;
const columns=()=>fields[view].filter(c=>!state.hidden.has(c));
const groupKeys=()=>view==='people'?['initial','count','listed','involved','review','mentioned']:['kind','year','stage'];
const sortValue=(r,k)=>k==='who'?r.orderName:val(r,k);
const val=(r,k)=>k==='kind'?types[r.kind]:k==='stage'?status[r.stage]||unknown:k==='pdf'?r.url:k==='sources'?r.links.map(d=>d.ref).join(' | '):r[k];
function options(id,values,strings={},first){
 const el=$('#'+id);el.replaceChildren();
 if(first)el.add(new Option(first,''));
 for(const v of values)el.add(new Option(strings[v]||v,v));
}
function panel(key){
 opened=opened===key?'':key;
 for(const k of ['fields','filters','groups','sorts']){
  const button=$('#'+k);
  button.setAttribute('aria-expanded',String(k===opened));button.setAttribute('aria-controls','opt-'+k);
  $('#opt-'+k).hidden=k!==opened;
 }
}
for(const k of ['fields','filters','groups','sorts'])$('#'+k).onclick=()=>panel(k);
for(const button of views){
 button.querySelector('span').textContent=button.dataset.view==='people'?people(records).length:pool(button.dataset.view).length;
 button.onclick=()=>init(button.dataset.view,true);
}
function init(mode,keep=false){
 view=mode;letter='';$('#db-az').hidden=mode!=='people';$('#db-role').closest('label').hidden=mode!=='people';
 options('db-role',Object.keys(roleLabels),roleLabels,t('All roles','Todas las funciones'));
 state.hidden.clear();state.folded.clear();panel('');
 if(!keep)query.value='';
 const ds=pool(mode),allText=t('All','Todos');
 for(const b of views)b.setAttribute('aria-pressed',String(b.dataset.view===view));
 options('kind',unique(ds.map(d=>d.kind)),types,allText);
 options('review',unique(ds.map(d=>d.stage)),status,allText);
 const years=unique(ds.flatMap(d=>d.years)).sort(sort).reverse();
 if(ds.some(d=>!d.years.length))years.push('none');
 options('year',years,{none:t('No reference year','Sin año de referencia')},allText);
 options('group',groupKeys(),labels,t('No grouping','Sin agrupar'));
 options('sort',fields[mode].filter(key=>!['pdf','sources'].includes(key)),labels);
 options('direction',['asc','desc'],{asc:t('Ascending','Ascendente'),desc:t('Descending','Descendente')});
 $('#sort').value=initial[mode];$('#direction').value='asc';
 $('#opt-fields').replaceChildren();
 fields[view].forEach((k,i)=>{
  const l=document.createElement('label'),box=document.createElement('input');
  box.type='checkbox';box.checked=true;box.disabled=!i;box.value=k;
  l.append(box,labels[k]);$('#opt-fields').append(l);
  box.onchange=()=>{if(box.checked)state.hidden.delete(k);else state.hidden.add(k);paint()};
 });
 const url=new URL(location.href);url.searchParams.set('view',view);url.searchParams.delete('record');
 history.replaceState(null,'',url.pathname+url.search+(url.hash==='#research'?url.hash:''));
 $('.locale').href=(es?'/':'/es/')+'database/?view='+mode+(url.hash==='#research'?url.hash:'');
 $('#db-caption').textContent=mode==='people'?t('Numbers count records by role. Select a name for sources and results.','Las cifras cuentan documentos por función. Elija un nombre para ver fuentes y resultados.'):t('Select a reference for details. Coverage of 2025 is incomplete.','Seleccione una referencia para ver detalles. Faltan registros de 2025.');
 apply();
}
// A complete reference must match as one unit. 050 must never match shield 2050.
function parseRef(text){
 const m=/^(cc|ia|uof|93)?((?:19|20)\d{2})(mv)?(\d{1,6})([a-z]?)$/.exec(norm(text).replaceAll(' ',''));
 return m&&{type:m[1],year:m[2],mv:m[3],serial:Number(m[4]),suffix:m[5]};
}
function matchesRef(d,wanted){
 const refs=d.kind==='dept'?d.refs:[d.ref];
 return refs.some(text=>{
  const r=parseRef(text);
  return r&&(!wanted.type||wanted.type===r.type)&&wanted.year===r.year&&(!wanted.mv||wanted.mv===r.mv)&&wanted.serial===r.serial&&(!wanted.suffix||wanted.suffix===r.suffix);
 });
}
const knownYears=new Set(records.flatMap(d=>d.years));
function searchFor(raw){
 let text=raw.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
 const cases=[],numbers=[];
 const badgeOnly=/\b(?:badge|shield|placa)\b/.test(text);
 // Protect references embedded in a longer query from badge or text matches.
 text=text.replace(/\b(?:(?:cc|ia|uof|93)[\s‐‑–-]*)?(?:19|20)\d\d[\s‐‑–-]*(?:mv[\s‐‑–-]*)?\d{1,6}[a-z]?\b/g,m=>{
  cases.push(parseRef(m));return ' ';
 });
 text=text.replace(/(?:\b(?:(?:numero de )?(?:badge|shield|placa|id))(?: (?:number|no|numero))?\.?\s*#?\s*|#\s*)(\d{1,8})\b/g,(_,n)=>{
  numbers.push(Number(n));return ' ';
 });
 const q=norm(text),plain=!numbers.length&&/^\d{1,8}$/.test(q)&&!knownYears.has(q);
 const tokens=q.split(' ').filter(Boolean);
 const bare=plain?q:tokens.length>1&&tokens.find(v=>/^\d{1,4}$/.test(v)&&!knownYears.has(v));
 if(bare&&!numbers.length)numbers.push(Number(bare));
 const words=tokens.filter(v=>v!==bare&&!(numbers.length&&['officer','agente','oficial'].includes(v))),matches=v=>words.every(w=>v.includes(w));
 const byRef=d=>cases.every(c=>c&&matchesRef(d,c));
 const byName=(d,n)=>matches(norm(n))||(d.ref==='CC-2026-006'&&n==='Steve Dandridge (DPW)'&&matches('steven dandridge dpw'));
 if(numbers.length){
  const person=(d,n)=>!(badgeOnly&&d.ref==='CC-2026-051'&&d.roster.get(n)==='involved')&&byName(d,n)&&numbers.every(v=>personNumbers(d,n).some(id=>Number(id)===v));
  const reported=d=>!words.length&&numbers.length===1&&complaintHeadings[d.id]?.badges?.some(([,id])=>Number(id)===numbers[0]);
  const record=d=>byRef(d)&&(d.names.some(n=>person(d,n))||reported(d)||plain&&parseRef(d.ref)?.serial===numbers[0]);
  const unverified=d=>reported(d)||d.names.some(n=>n.startsWith('#')&&person(d,n));
  return {record,person:plain&&!records.some(d=>reported(d)||d.names.some(n=>person(d,n)))?undefined:person,unverified};
 }
 const isName=words.length>0&&records.some(d=>d.names.some(n=>byName(d,n)));
 return {record:d=>byRef(d)&&matches(d.search),person:isName?byName:undefined};
}
function apply(){
 const search=searchFor(query.value),year=$('#year').value;
 const permitted=d=>(!$('#kind').value||d.kind===$('#kind').value)&&
  (!year||(year==='none'?!d.years.length:d.years.includes(year)))&&(!$('#review').value||d.stage===$('#review').value);
 const docs=pool(view).filter(permitted).filter(search.record);
 unmatched=[];
 if(view==='people'){
  const scope=$('#db-role').value;
  const found=people(docs,scope,search.person);
  if(!scope&&norm(query.value)){
   unmatched=records.filter(d=>permitted(d)&&search.record(d)&&(d.extra||!d.names.some(n=>!n.startsWith('#'))||search.unverified?.(d)));
  }
  const initials=new Set(found.map(r=>r.initial));
  if(!initials.has(letter))letter='';
  $('#db-az').innerHTML=['',...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(k=>'<button type="button" data-letter="'+k+'" aria-pressed="'+(letter===k)+'"'+(k&&!initials.has(k)?' disabled':'')+'>'+(k||t('All','Todos'))+'</button>').join('');
  rows=found.filter(r=>!letter||r.initial===letter);
 }else rows=docs;
 state.folded.clear();paint();
}
function paint(){
 const cols=columns(),key=sortKey(),g=$('#group').value;
 const extra=[...['year','kind','review','db-role'].map(k=>$('#'+k)).filter(el=>el.value).map(el=>el.selectedOptions[0].text),g&&t('Group by ','Agrupar por ')+labels[g],state.hidden.size?state.hidden.size+t(' hidden fields',' campos ocultos'):''].filter(Boolean);
 $('#db-applied').hidden=!extra.length;$('#db-applied').textContent=extra.join('  ·  ');
 $('thead').innerHTML='<tr>'+cols.map(k=>{
  const active=k===key,attr=active?' aria-sort="'+(dir()===1?'ascending':'descending')+'"':'';
  const cell=['sources','pdf'].includes(k)?'<div class="px-3">'+labels[k]+'</div>':'<button type="button" data-sort="'+k+'">'+labels[k]+'<span aria-hidden="true">'+(active?(dir()===1?'↑':'↓'):'↕')+'</span></button>';
  return '<th scope="col"'+attr+'>'+cell+'</th>';
 }).join('')+'</tr>';
 ordered=rows.slice().sort((a,b)=>(g?sort(val(a,g),val(b,g)):0)||dir()*sort(sortValue(a,key),sortValue(b,key))||sort(a.last||a.ref,b.last||b.ref)||sort(a.first||a.id,b.first||b.id));
 const counts=new Map();if(g)for(const r of ordered)counts.set(val(r,g),(counts.get(val(r,g))||0)+1);
 let prior=null;
 $('tbody').innerHTML=ordered.map((r,i)=>{
  let section='';
  if(g){
   const group=val(r,g),v=String(group),closed=state.folded.has(v);
   if(group!==prior){
    section='<tr><th scope="row" class="db-section" colspan="'+cols.length+'"><button type="button" data-group="'+esc(v)+'" aria-expanded="'+(!closed)+'">'+(closed?'▸':'▾')+' '+esc(v)+' · '+counts.get(group)+'</button></th></tr>';
    prior=group;
   }
   if(closed)return section;
  }
  return section+'<tr data-row="'+i+'">'+cols.map((k,j)=>{
   let text=esc(val(r,k));
   if(!j)text='<button class="db-link" type="button">'+text+'</button>';
   else if(k==='sources')text='<button class="db-link" type="button">'+t('View records','Ver documentos')+' →</button>';
   else if(k==='pdf')text=link(r.url,pkLabel(r));
   else if(k==='who')text=staffLines(r);
   else if(Object.hasOwn(roleLabels,k))text=r[k]?'<span class="db-badge '+(k==='listed'?'mint':k==='review'?'gold':k==='mentioned'?'slate':'')+'">'+r[k]+'</span>':'<span class="db-none">—</span>';
   else if(k==='count')text='<span class="db-total">'+text+'</span>';
   else if(['kind','stage','complaints','dept'].includes(k)){
    const color=k==='dept'||(k==='kind'&&r.kind==='dept')?'slate':k==='complaints'||(k==='kind'&&r.kind==='scan')?'mint':k==='stage'?'gold':'';
    text='<span class="db-badge '+color+'">'+text+'</span>';
   }
   return '<td>'+text+'</td>';
  }).join('')+'</tr>';
 }).join('');
 const empty=$('#empty');empty.hidden=rows.length>0;
 empty.textContent=t('No matching records. Try another name or reset the filters.','No hay coincidencias. Pruebe otro nombre o restablezca los filtros.');
 if(view==='people'&&unmatched.length){
  empty.hidden=false;
  const mode=unmatched.some(d=>d.kind!=='dept'&&!d.extra)?'complaints':'files';
  const b=document.createElement('button');b.className='db-link';b.type='button';
  b.textContent=mode==='complaints'?t('See matching complaints','Ver quejas coincidentes'):t('See matching files','Ver archivos coincidentes');
  b.onclick=()=>{
   const filters=['kind','year','review'].map(id=>[$('#'+id),$('#'+id).value]);
   init(mode,true);
   for(const [el,v] of filters)if([...el.options].some(o=>o.value===v))el.value=v;
   apply();
  };
  const refs=unmatched.map(d=>d.ref).join(', ');
  empty.replaceChildren(refs+' · '+t('Check the original before linking a name to this record. ','Consulte el original antes de asociar un nombre al expediente. '),b);
 }
 $('#db-count').textContent=rows.length+' '+(view==='people'?t(rows.length===1?'name':'names',rows.length===1?'nombre':'nombres'):t(rows.length===1?'record':'records',rows.length===1?'registro':'registros'));
 zone.scrollTop=0;
}
const byId=new Map(records.map(d=>[d.id,d]));
function evidenceLinks(d){
 const evidence=libraryBasics.records[d.id]||libraryBasics.notices[d.id];
 if(!evidence)return '';
 const links=evidence.sources.flatMap(([id,page])=>{
  const source=d.kind==='notice'?d:byId.get(id);
  if(!source||page>source.pages||page<1)return [];
  if(source===d&&[d.form,d.review,d.id===k5805?11:0].includes(page))return [];
  const caption=(source===d?t('Source','Fuente'):source.ref)+' · '+t('p. ','pág. ')+page;
  return [link(source.url+'#page='+page,caption,'db-evidence')];
 });
 return links.join('');
}
function detail(r){
 const docs=r.links?r.links.slice().sort((a,b)=>sort(b.year,a.year)||sort(a.ref,b.ref)):[r];$('#db-title').textContent=r.name||r.ref;
 $('#db-body').innerHTML='<p class="mt-3 text-secondary">'+t('Names can appear in different roles. Findings apply only as stated in the record.','Los nombres pueden figurar en distintas funciones. Consulte el documento para interpretar el resultado.')+'</p>'+docs.map(d=>{
  const start=d.id===k5805?11:d.scan?.form||d.form;
  const formText=d.id===k5805?t('Complaint form · pp. 11–13','Formulario · págs. 11–13'):d.ref==='CC-2026-023D'?t('Handwritten complaint · pp. 6–7','Queja manuscrita · págs. 6–7'):t('Complaint · p. ','Queja · pág. ')+start;
  const form=start?link(d.url+'#page='+start,formText,'packet-form'):'';
  const rv=d.scan?.review||d.review;
  const review=rv?link(d.url+'#page='+rv,t('Review / findings · p. ','Revisión y conclusiones · pág. ')+rv,'packet-review'):'';
  const note=d.role==='review'?t('The name comes from a review.','El nombre figura en la revisión.'):d.role==='agency'?t('This complaint concerns the department as a whole.','Esta queja corresponde al departamento en su conjunto.'):'';
  return '<article><h3>'+esc(d.ref)+(r.name?' <span class="db-badge">'+esc(roleFor(d,r.sources.get(d)))+'</span>':'')+'</h3>'+complaintDateLine(d.id,d.url)+'<p class="small text-secondary">'+esc(types[d.kind])+' · '+d.pages+(d.scan||d.originalPages?t(' of ',' de ')+(d.scan?.total||d.originalPages):'')+t((d.scan?.total||d.pages)===1?' page':' pages',(d.scan?.total||d.pages)===1?' página':' páginas')+(d.sourceOrder?' · '+t('Final notice on page 1 · Source pages in PDF order ','Aviso final en la página 1 · Páginas originales en el orden del PDF ')+esc(d.sourceOrder):'')+(d.sourcePages?' · '+t('Public source pages ','Páginas originales publicadas ')+esc(d.sourcePages)+(d.scan.withheld?' · '+t('Omitted ','Omitidas ')+esc(d.scan.withheld):''):'')+'</p>'+
   '<p><b>'+t('What was reported','Qué se informó')+'</b> · '+esc(d.what)+'</p><p><b>'+t('Outcome or review','Resultado o revisión')+'</b> · '+esc(d.result)+'</p>'+
   '<div class="mb-3">'+staffLines(d)+'</div>'+
   (note||d.note?'<p class="small text-secondary">'+esc([note,d.note].filter(Boolean).join(' '))+'</p>':'')+
   '<div class="db-source">'+link(d.url,pkLabel(d)+(pkLabel(d).includes('PDF')?'':' (PDF)'),d.kind==='notice'?'packet-decision':'')+form+review+evidenceLinks(d)+link(d.detail,t('Library entry','Ficha del archivo'))+'</div></article>';
 }).join('');
 dlg.showModal();dlg.scrollTop=0;
}
$('#db-detail .btn-close').onclick=()=>dlg.close();
zone.onclick=e=>{
 const b=e.target.closest('[data-sort]'),fold=e.target.closest('[data-group]'),row=e.target.closest('[data-row]');
 if(b){
  const k=b.dataset.sort;$('#direction').value=sortKey()===k&&dir()===1?'desc':'asc';$('#sort').value=k;
  paint();$('[data-sort="'+k+'"]').focus({preventScroll:true});
 }else if(fold){
  const v=fold.dataset.group,top=zone.scrollTop;if(state.folded.has(v))state.folded.delete(v);else state.folded.add(v);paint();zone.scrollTop=top;all('[data-group]').find(b=>b.dataset.group===v)?.focus({preventScroll:true});
 }else if(row&&!e.target.closest('a')&&!window.getSelection().toString())detail(ordered[+row.dataset.row]);
};
$('#db-az').onclick=e=>{
 const b=e.target.closest('button[data-letter]');if(!b)return;
 letter=b.dataset.letter;apply();$('#db-az [data-letter="'+letter+'"]').focus({preventScroll:true});
};
query.oninput=()=>{letter='';apply()};
all('.db-options select').forEach(el=>el.onchange=apply);
$('#reset').onclick=()=>init(view);
function expand(on){
 main.classList.toggle('wide',on);document.body.classList.toggle('overflow-hidden',on);
 $('#expand').setAttribute('aria-pressed',String(on));$('#expand span').textContent=on?t('Collapse','Reducir'):t('Expand','Ampliar');
}
$('#expand').onclick=()=>expand(!main.classList.contains('wide'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!dlg.open){if(opened)panel('');else expand(false)}});
$('#csv').onclick=()=>{
 const encode=x=>{const s=String(x??'');return '"'+(/^\s*[=+@-]/.test(s)?"'":'')+s.replaceAll('"','""')+'"'};
 const cols=columns(),data=[cols.map(k=>labels[k]),...ordered.map(r=>cols.map(k=>k==='pdf'?new URL(r.url,location.origin).href:val(r,k)))];
 const url=URL.createObjectURL(new Blob(['\ufeff',data.map(line=>line.map(encode).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='Vernon-Watch-'+view+'.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),5000);
};
init(views.some(b=>b.dataset.view===params.get('view'))?params.get('view'):'people');
})();

// Work from the same reviewed rows as Archie. No query or report goes to a server.
(()=>{
 const el=id=>document.getElementById(id);
 const root=el('research'),area=el('research-tools');
 if(!root||!area)return;
 const data=JSON.parse(el('reviewed-data').content.textContent);
 const es=document.documentElement.lang==='es',i=+es,t=(en,sp)=>es?sp:en;
 const html=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const earlier=data.rows.filter(r=>!r.provisional),release=data.rows.filter(r=>r.provisional&&r.stage!=='referral');
 const names=[...new Set(earlier.flatMap(r=>Object.keys(r.subjects)))].sort((a,b)=>a.localeCompare(b));
 const years=[...new Set(earlier.map(r=>r.year))].sort();
 const list=(id,title,entries)=>'<label>'+title+'<select id="research-'+id+'">'+entries.map(([key,label])=>'<option value="'+html(key)+'">'+html(label)+'</option>').join('')+'</select></label>';
 const all=t('All','Todos');
 const actions={all:t('All stages','Todas las etapas'),final:t('Final notice','Aviso final'),order:t('Personnel order','Orden de personal'),other:t('Other action documented','Otra medida documentada'),issue:t('Discrepancy to review','Discrepancia por revisar')};
 const chooseYear=t('All reference years','Todos los años');
 const summary=t('Case history','Historial de expedientes');
 const disclaimer=t('One entry per complaint number. A case year can differ from the incident and decision dates. These are selected public records. Missing records do not mean zero complaints. The counts cannot establish a citywide trend.',
  'Una entrada por número de queja. El año del expediente puede diferir del año del incidente o de la decisión. Son documentos seleccionados. La falta de datos no significa que no haya quejas. No se puede deducir una tendencia municipal.');
 const limits=t('An allegation does not establish misconduct. A signed form, a recommendation or a finding alone cannot confirm an imposed penalty. Actions can concern a different person in the same file.',
  'Una alegación no demuestra una infracción. Un formulario firmado, una recomendación o una conclusión por sí solos no confirman una sanción impuesta. Una medida puede corresponder a otra persona del expediente.');
 area.innerHTML='<div class="vw-toolbar"><div role="group" aria-label="'+t('Collection','Colección')+'"><button type="button" id="research-earlier" aria-pressed="true">'+t('Reviewed cases','Casos revisados')+'</button><button type="button" aria-pressed="false" id="research-release">'+t('2026 provisional','2026 provisional')+'</button></div><button type="button" id="research-download">'+t('Download report','Descargar informe')+' ↓</button></div>'+
  '<div class="vw-controls">'+list('person',t('Documented subject','Agente señalado'),[['',t('All cases','Todos los casos')],...names.map(n=>[n,n])])+
  list('theme',t('Allegation theme','Tema de la alegación'),[['',all],...Object.entries(data.themes).map(([k,l])=>[k,l[i]])])+
  list('action',t('Evidence','Evidencia'),Object.entries(actions))+
  list('year',t('Reference year','Año de expediente'),[['',chooseYear],...years.map(y=>[y,y])])+
  '<button type="button" id="research-reset">'+t('Reset','Restablecer')+'</button></div>'+
  '<p id="research-scope"></p><div id="research-plot"></div><p class="vw-notes">'+disclaimer+' '+limits+'</p>'+
  '<div class="vw-list-head"><h2>'+summary+'</h2><strong id="research-count" aria-live="polite"></strong></div><div id="research-cases"></div>';
 const control=key=>el('research-'+key);
 const filters=['person','theme','action','year'];
 let provisional=false,visible=[];
 function citation(url,full=false){
  const u=new URL(url,location.origin);
  const label=t('Page ','Pág. ')+u.hash.slice(6);
  return '<a href="'+html(u.href)+'" rel="noopener noreferrer" target="_blank">'+html(full?label+' · '+u.pathname.split('/').pop():label)+'</a>';
 }
 function card(r,full=false){
  const person=control('person').value,subject=person&&r.subjects[person];
  const heading='<b>'+html(r.ref)+'</b> <span>'+html(data.stage[r.stage][i])+'</span>';
  const clause=(label,v)=>'<p><strong>'+html(label)+'</strong> · '+html(v)+'</p>';
  const context=r.date?clause(t('Notice date','Fecha del aviso'),r.date):'';
  const who=subject?'<p>'+html(person)+' · '+t('Subject listed on ','Agente señalado en ')+citation(subject,full)+'</p>':'';
  const pages=r.pages.map((u,j)=>'<li>'+citation(u,full)+(r.outcome===u?' · '+t('Disposition','Resultado'):'')+(r.order===u?' · '+t('Order','Orden'):'')+(!full&&new Set(r.pages.map(x=>x.split('#')[0])).size>1?' · PDF '+(1+[...new Set(r.pages.map(x=>x.split('#')[0]))].indexOf(u.split('#')[0])):'')+'</li>').join('');
  const body=who+context+clause(t('Allegation','Alegación'),r.what[i])+clause(t('Record','Expediente'),r.result[i])+
   (r.action?clause(t('Action in this file','Medida en este expediente'),r.action[i+1]):'')+
   (r.issue?clause(t('Check the originals','Consulte los originales'),r.issue[i]):'')+
   '<h4>'+t('Source pages','Páginas de origen')+'</h4><ul>'+pages+'</ul>';
  return full?'<article><h2>'+heading+'</h2>'+body+'</article>':'<details class="vw-case"><summary>'+heading+'<small>'+html(r.what[i])+'</small></summary>'+body+'</details>';
 }
 function paint(){
  const key=k=>control(k).value;
  const pool=provisional?release:earlier;
  const facets=pool.filter(r=>(!key('person')||r.subjects[key('person')])&&(!key('theme')||r.themes.includes(key('theme')))&&
    (key('action')==='all'||({order:!!r.order,other:r.action&&!r.order,final:r.stage==='adjudication',issue:!!r.issue})[key('action')]));
  visible=facets.filter(r=>!key('year')||r.year===+key('year'));
  control('scope').textContent=provisional?
   t('October release. One referral is excluded. The last column counts provisional assessments or recommendations with a substantiated allegation. These are not final decisions.',
    'Publicación de octubre. Se excluye una remisión. La última columna cuenta valoraciones o recomendaciones provisionales con una alegación fundada. No son decisiones finales.'):
   t('Only reviewed complaint subjects appear in the name filter. Each bar shows the records available for one reference year. Select a year to inspect the cases.',
    'El filtro incluye solo personas señaladas en quejas revisadas. Cada barra muestra los registros disponibles por año de expediente. Seleccione un año para ver los casos.');
  const series=(provisional?[2026]:years).map(year=>{
   const rows=facets.filter(r=>r.year===year);
   return {year,n:rows.length,final:rows.filter(r=>provisional?r.group==='S':r.stage==='adjudication').length,order:rows.filter(r=>r.order).length};
  }).filter(r=>r.n);
  const max=Math.max(1,...series.map(r=>r.n));
  const headings=[t('Year','Año'),t('References','Referencias'),provisional?t('Substantiated (provisional)','Fundadas (provisional)'):t('Final notices','Avisos finales')];
  if(!provisional)headings.push(t('Orders','Órdenes'));
  control('plot').innerHTML=series.length?'<div class="vw-chart'+(provisional?' provisional':'')+'"><div class="vw-axis">'+headings.map(h=>'<span>'+h+'</span>').join('')+'</div>'+
    series.map(r=>'<button type="button" data-year="'+r.year+'" aria-pressed="'+(key('year')===String(r.year))+'" '+(provisional?'disabled':'')+'><span>'+r.year+'</span><span><meter min="0" max="'+max+'" value="'+r.n+'"></meter>'+r.n+'</span><span>'+r.final+'</span>'+(provisional?'':'<span>'+r.order+'</span>')+'</button>').join('')+'</div>':'';
  control('count').textContent=visible.length+' '+t(visible.length===1?'case':'cases',visible.length===1?'caso':'casos');
  control('cases').innerHTML=visible.map(r=>card(r)).join('')||'<p>'+t('No matching reviewed record. Try clearing a filter.','No hay coincidencias verificadas. Pruebe a quitar un filtro.')+'</p>';
  control('download').disabled=!visible.length;
 }
 function selectCollection(on){
  provisional=on;
  filters.forEach(k=>{control(k).selectedIndex=0;control(k).parentElement.hidden=on&&k!=='action';});
  control('action').querySelectorAll('option').forEach(o=>o.disabled=on&&!['all','issue'].includes(o.value));
  control('earlier').setAttribute('aria-pressed',String(!on));
  control('release').setAttribute('aria-pressed',String(on));
  paint();
 }
 control('earlier').onclick=()=>selectCollection(false);
 control('release').onclick=()=>selectCollection(true);
 control('reset').onclick=()=>selectCollection(provisional);
 filters.forEach(k=>control(k).onchange=()=>{if(k!=='year')control('year').value='';paint()});
 control('plot').onclick=e=>{
  const y=e.target.closest('button[data-year]')?.dataset.year;
  if(!y||provisional)return;
  control('year').value=control('year').value===y?'':y;
  paint();control('plot').querySelector('[data-year="'+y+'"]')?.focus({preventScroll:true});
 };
 control('download').onclick=()=>{
  if(!visible.length)return;
  const scope=filters.filter(k=>!control(k).parentElement.hidden).map(k=>control(k).selectedOptions[0].textContent).join(' · ');
  const title=t('Vernon Watch · Research report','Vernon Watch · Informe de investigación');
  const doc='<!doctype html><html lang="'+(es?'es':'en')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'"><title>'+title+'</title><style>body{max-width:48rem;margin:auto;padding:5%;font:16px/1.6 system-ui;color:#162f50}article{border-top:1px solid #ccc;break-inside:avoid}h1,h2{line-height:1.2}h2 span{font-size:.85em;font-weight:400}a{overflow-wrap:anywhere;color:#004dcc}li{margin-bottom:4px}</style><main><h1>'+title+'</h1><p>'+html(data.asOf)+' · '+html(control(provisional?'release':'earlier').textContent)+' · '+visible.length+' '+t('references','referencias')+'</p><p>'+html(scope)+'</p><p>'+html(provisional?visible.filter(r=>r.group==='S').length+t(' cases with a provisional substantiated assessment or recommendation. One referral excluded. No final decisions are implied.',' casos con una valoración o recomendación provisional fundada. Se excluye una remisión. No se indican decisiones finales.'):control('scope').textContent.split('. ')[0]+'.')+'</p><p>'+disclaimer+' '+limits+'</p>'+visible.map(r=>card(r,true)).join('')+'<p><a href="'+html(location.origin+location.pathname)+'">Vernon Watch</a></p></main></html>';
  const url=URL.createObjectURL(new Blob([doc],{type:'text/html;charset=utf-8'}));
  const a=document.createElement('a');a.href=url;a.download='Vernon-Watch-'+data.asOf+(es?'-es':'-en')+'.html';
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
 };
 // WebKit can restore an old fragment position after the database finishes layout.
 const open=()=>{if(location.hash==='#research'){root.open=true;root.scrollIntoView({block:'start'});}};
 root.addEventListener('toggle',()=>{if(root.open&&!control('cases').children.length)paint()});
 window.addEventListener('hashchange',open);
 open();
 if(root.open){
  paint();
  window.addEventListener('load',()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(root.open&&location.hash==='#research'&&document.activeElement===document.body)open();
  })),{once:true});
 }
})();
