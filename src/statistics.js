// Public, reviewed pairs only. Page links come from the same PDF as the proof.
// The primary key is a complaint reference, never a document or a person's name.
const ccIndex = new Map(checked.references.map(r => [r.ref,r]));
const ccNames = Object.keys(checked.names).map(name=>{
 const parts=name.split(/\s+/),family=roomClean(parts.at(-1)),given=roomClean(parts.slice(0,-1).join(' '));
 return {name,family,forms:[given+' '+family,family+' '+given]};
});
function ccSource(entry,page,label){
 const d=library[byId.get(entry.id)];
 return guideLink(label+' · p. '+page,originalPDF(d)+'#page='+page);
}
function ccYearGroups(entries){
 const groups=new Map();
 for(const r of entries){const year=r.ref.slice(3,7);groups.set(year,(groups.get(year)||0)+1);}
 return [...groups].sort().map(([year,count])=>year+' ('+count+')').join(' · ');
}
// Every Archie answer leads with the direct answer in complete, natural
// sentences. Citations, source lists and navigation links go underneath,
// separated by a rule and a References heading, never interleaved as the
// answer itself. Fragment-style labels are acceptable only inside that
// references block.
function referenceSection(es,...blocks){
 const refs=blocks.flat().filter(Boolean);
 if(!refs.length)return '';
 return ['---','**'+(es?'Referencias':'References')+'**',...refs].join('\n\n');
}
function answerWithReferences(es,answer,...blocks){
 return [answer,referenceSection(es,...blocks)].filter(Boolean).join('\n\n');
}
function officerFacts(questions,es){
 const a=(en,sp)=>es?sp:en;
 const norm=s=>roomClean(s||'').replace(/\b(?:complants?|compaints?|complanits?|complainsts?)\b/g,'complaints');
 const input=questions.at(-1),q=norm(input);
 const complaint=/\b(?:complaints?|quejas?|denuncias?|cc)\b/;
 const outcome=/\b(?:(?:un)?substantiat\w*|substnat\w*|sustained|exonerat\w*|unfounded|outcomes?|findings?|dispositions?|disciplin\w*|guilty|misconduct|comprobad\w*|comprobo|comprobaron|sustentad\w*|fundadas?|se comprobaron|se confirmaron|resultados?|sancion\w*|exonerad\w*|resolucion\w*)\b/;
 const how=/\b(?:how many|how much|number of|counts?|total|breakdown|stats|statistics|metrics|by year|what years?|which years?|cuant[ao]s?|numero de|estadisticas|metricas|desglose|que anos?|por ano)\b/;
 const follow=/^(?:(?:and|in|what about|how about|for|from|y|en|de|solo|del) )*(?:what years?|which years?|when|years?|by year|what about him|how many|which ones|sources?|show me|was (?:he|she|it|that) substantiated|were (?:any|they|those) substantiated|what was the outcome|what happened|what were the findings|the outcome|what about the outcome|what about the findings|que anos?|por ano|cuando|cuantas|fuentes|se comprobo|se comprobaron|fue (?:comprobada|sustentada)|el resultado|cual fue el resultado|(?:19|20)\d{2})$/;
 const prev=questions.slice(0,-1).reverse().map(norm).find(t=>!follow.test(t))||'';
 const context=follow.test(q)&&prev?prev+' '+q:q;
 if(/\b(?:make up|pretend|invent|fabricate|inventa|nypd|ccrb|other city|nyc|where does|personal address|filing|how do i file|how to file|presentar una|como presento|appeal|apelar|foil|doj)\b/.test(context))return '';
 const libraryLink=a('[Search the library](/library/)','[Buscar en la biblioteca](/es/library/)');
 const unknown=a('I can’t verify that count from the reviewed pages. Missing information does not mean zero.','No puedo verificar esa cifra en las páginas revisadas. La falta de datos no significa que haya cero casos.');
 const years=[...new Set(q.match(/\b(?:19|20)\d{2}\b/g)||[])];
 const year=years[0];
 const targeted=outcome.test(context)||/\b(?:what happened|what did they find|what was decided|que paso|que encontraron)\b/.test(q);
 if(!years.length&&/^(?:(?:do|does|did|can|are|what about|do the|does the|do these|does these|the|las|que|y|hay|que dicen|las denuncias) )*(?:recent|new|newer|latest|recientes|nuevas|mas recientes) (?:civilian )?(?:complaints|cases|quejas|denuncias)\b/.test(q)&&!/\b(?:against|contra|by|about officer|de [a-z]+|officer)\b/.test(q)){
  const [s,b]=recordStats.notices;
  return answerWithReferences(es,a('Some public files include a final notice, and the two examples I can show you are from 2023. One was substantiated, and the other had mixed findings, with one part exonerated and another substantiated. A recommendation alone cannot tell you the final result.','Algunos expedientes públicos incluyen un aviso final, y los dos ejemplos que puedo mostrarle son de 2023. Uno fue comprobado y el otro tuvo resultados mixtos, con una parte exonerada y otra comprobada. Una recomendación por sí sola no indica el resultado final.'),
   ['- '+ccSource(s,s.page,s.label)+a(' · Substantiated',' · Comprobada'),'- '+ccSource(b,b.page,b.label)+a(' · Exonerated / Substantiated',' · Exonerada y comprobada en parte')].join('\n'));
 }
 const exact=[...ccIndex.values()].filter(r=>(' '+context+' ').includes(' '+roomClean(r.ref)+' '));
 const detzLetterText=a('The August 8, 2024 letter about the July 29, 2023 complaint says the review found no evidence of misconduct or department policy violations. It gives no individual substantiation count.','La carta del 8 de agosto de 2024 sobre la queja del 29 de julio de 2023 indica que la revisión no halló pruebas de conducta indebida ni infracciones de las normas del departamento. No da una cifra individual de quejas comprobadas.');
 const detzLetter=r=>answerWithReferences(es,detzLetterText,'- '+ccSource(r,1,a('Letter','Carta')));
 if(caseReferences(input).length||exact.length){
  if(exact.length===1&&exact[0].ref==='CC-2023-MV-5805'&&targeted&&!how.test(q)&&/^(?:what did they find in|what happened in|was|what was the outcome of|que paso en|se comprobo|resultado de) cc 2023 mv 5805(?: substantiated)?$/.test(q))return detzLetter(exact[0]);
  return '';
 }
 const match=word=>(' '+context+' ').includes(' '+word+' ');
 const full=ccNames.filter(p=>p.forms.some(match));
 const names=ccNames.filter(p=>match(p.family)&&p.family.length>2&&!full.some(f=>(' '+f.forms[0]+' ').includes(' '+p.family+' ')));
 const found=[...full,...names];
 const need=complaint.test(context)||targeted||/\b(?:stats|statistics|metrics|estadisticas|metricas)\b/.test(context)||(follow.test(q)&&found.length);
 if(!need)return '';
 if(years.length>1)return answerWithReferences(es,unknown,'- '+libraryLink);
 if(year&&Number(year)>Math.max(...Object.keys(recordStats.years).map(Number))&&(complaint.test(context)||targeted||follow.test(q))){
  return answerWithReferences(es,a('The public catalog’s case numbers cover 2010–2024. I can’t verify complaint totals or findings for '+year+' from those records. That does not mean zero. You can request the complaint log and final notices from the City.','Los números de caso del catálogo público abarcan de 2010 a 2024. No puedo confirmar el total de quejas ni los resultados de '+year+' con esos documentos. Eso no significa que haya cero casos. Puede pedir a la Ciudad el registro de quejas y los avisos finales.'),'- '+fileLink(es));
 }
 if(!found.length){
  if(/\b(?:cover|covers|covered|cubre|cubren)\b/.test(context))return '';
  if(targeted||!complaint.test(context)||!/\b(?:by year|por ano|what years|which years|que anos|20\d\d)\b/.test(context))return '';
  const vocab=new Set('how many what which are were was filed made received presentaron presentadas presentado the there do did you have total complaint complaints civilian cases cc number of in year years by per for and show me breakdown about from count records archive library your this quejas queja denuncias cuantas hay hubo por anos que ano en total de numero civiles y del el las los archivo dame desglose'.split(' '));
  if(!context.split(' ').every(t=>vocab.has(t)||/^20\d\d$/.test(t)))return answerWithReferences(es,unknown,'- '+libraryLink);
  const refs=comparisonRefs.filter(r=>!year||r.ref.slice(3,7)===year);
  if(!refs.length)return answerWithReferences(es,unknown,'- '+libraryLink);
  return answerWithReferences(es,year?a('At least '+refs.length+' civilian '+(refs.length===1?'complaint has':'complaints have')+' a '+year+' case number. The full total is unknown.','Al menos '+refs.length+(refs.length===1?' queja ciudadana tiene':' quejas ciudadanas tienen')+' un número de caso de '+year+'. El total completo se desconoce.'):[a('I found '+refs.length+' distinct civilian complaint references in the pages reviewed. These years come from complaint numbers. Filing dates and outcomes can differ. The total is unknown.','Encontré '+refs.length+' referencias distintas a quejas ciudadanas en las páginas revisadas. El año corresponde al número de queja. La fecha de presentación y el resultado pueden variar. El total se desconoce.'),
   a('By reference year, the references are '+ccYearGroups(refs)+'.','Por año de referencia, las referencias son '+ccYearGroups(refs)+'.')].join('\n\n'),
   (year?refs.map(r=>'- '+(r.url?noticeLink(r,es):ccSource(r,r.cp,r.ref))):['- '+libraryLink]).join('\n'));
 }
 if(!how.test(context)&&!targeted&&!follow.test(q)&&!year)return '';
 if(found.length>1)return answerWithReferences(es,a('Which name do you mean? I can’t combine different names, and the matching names are '+found.slice(0,7).map(p=>p.name).join(', ')+'.','¿Qué nombre busca? No puedo combinar nombres distintos, y los nombres que coinciden son '+found.slice(0,7).map(p=>p.name).join(', ')+'.'),'- '+libraryLink);
 const p=found[0], row=checked.names[p.name];
 // Do not turn an unknown first name, topic, date range or allegation into a whole-career claim.
 const words=new Set(('archie hi hey hello please can could you tell me what are is was were there did against does do have has got had get received against involving for of by my the an all how many much civilian civil complaints complaint cases officer police officers detective det lt lieutenant sgt sergeant captain po p o named on about with under from in number no count counts total stats statistics metrics breakdown and s which years year file files records show ones source sources list when him her that he she it those they any outcome outcomes findings finding was out what happened were mvpd archive public library case references reference vernon watch city mount how cuantas cuantos quejas queja denuncias denuncia hay tiene tuvo tenido contra de del para por en a la le el las los que anos ano al con y su este agente oficial policia numero estadisticas metricas desglose resultado resultados cual fue cuando se fuentes puede darme dime civiles civil archivo los casos caso').split(' '));
 p.forms[0].split(' ').forEach(t=>words.add(t));
 if(context.split(' ').some(t=>!words.has(t)&&!outcome.test(t)&&!/^20\d\d$/.test(t)))return answerWithReferences(es,unknown,'- '+libraryLink);
 const refs=row.refs.map(id=>ccIndex.get(id)).filter(r=>!year||r.ref.slice(3,7)===year);
 const legacy=roster.names.find(t=>t.name===p.name);
 const more=!year&&!targeted&&full.length&&/\b(?:stats|statistics|metrics|estadisticas|metricas)\b/.test(q);
 const legacyAnswer=()=>{
  const [docs,cs,mentions]=legacy.counts;
  return a('The separate older roster used 5,183 transcripts and lists this name in '+docs+' subject documents, '+cs+' cases and '+mentions+' mentions overall. Those are different measures, so please do not add them to the figures above.','La lista anterior separada usó 5.183 transcripciones e incluye este nombre en '+docs+' documentos como sujeto, '+cs+' casos y '+mentions+' menciones en total. Son medidas diferentes, así que no las sume a las cifras anteriores.');
 };
 const legacyRefs=()=>legacy.links.map(([id,n])=>'- '+ccSource({id},n,a('Example','Ejemplo'))).join('\n');
 if(!refs.length&&more&&legacy)return answerWithReferences(es,[unknown,legacyAnswer()].join('\n\n'),['- '+libraryLink,legacyRefs()].join('\n'));
 if(!refs.length)return answerWithReferences(es,unknown,'- '+libraryLink);
 const notes=[],citations=[];
 if(targeted){
  if(refs.length===1&&refs[0].ref==='CC-2023-MV-5805'){notes.push(detzLetterText);citations.push('- '+ccSource(refs[0],1,a('Letter','Carta')));}
  else notes.push(a('I can’t verify a personal outcome count for '+p.name+'. A case can involve several people and different findings.','No puedo verificar una cifra de resultados individuales para '+p.name+'. Una queja puede incluir a varias personas con resultados distintos.'));
 }
 notes.push(a('I found **'+refs.length+' distinct civilian complaint '+(refs.length===1?'reference':'references')+'** listing '+p.name+' as involved'+(year?' in '+year:'')+'.','Encontré **'+refs.length+(refs.length===1?' referencia distinta a una queja ciudadana':' referencias distintas a quejas ciudadanas')+'** donde figura '+p.name+(year?' en '+year:'')+'.'));
 notes.push(a('By reference year, the references are '+ccYearGroups(refs)+'.','Por año de referencia, las referencias son '+ccYearGroups(refs)+'.'));
 for(const r of refs)citations.push('- '+[ccSource(r,r.cp,r.ref),...r.people[p.name].filter(n=>n!==r.cp).map((n,i)=>ccSource(r,n,i?a('Name','Nombre'):a('Involvement','Participación')))].join(' · '));
 notes.push(a('This is a documented minimum for involvement. A listed person may be a responder. It does not show how many complaints were against this person or establish misconduct.','Es un mínimo documentado de participación. La persona pudo acudir en respuesta a la llamada. La cifra no indica cuántas quejas se presentaron en su contra ni demuestra conducta indebida.'));
 if(legacy&&more){notes.push(legacyAnswer());citations.push(legacyRefs());}
 return answerWithReferences(es,notes.join('\n\n'),citations.join('\n'));
}


// A name may occur in department files but have no reviewed civilian-complaint
// reference. Never substitute a roster total, OCR hit or PDF count for that gap.
const catalogCountWords=new Set((
 'archie please can could you tell me show give list find what how many much does do did have has had was were is are there been the a an all total number count counts stats statistics '+
 'for on against about of in by to with from involving include includes involve involves contain feature mention mentions name names named mentioned naming as subject subjects times appear appears listed '+
 'record records files file documents document pdf pdfs cases case complaints complaint civilian citizen officer detective police disciplinary department reports report law enforcement vernon watch mount mvpd '+
 'database system website site here logged registered information his her he she him them we matters matter incidents incident original archive library catalog catalogue roster this that your available '+
 'unique separate distinct different duplicate duplicates copies same filed received made get got assigned appear associated related linked pertaining regarding involving s '+
 'por favor puede puedes decirme relacionados asociados cuente base datos sitio total relacionadas involucran dime dame mostrar muestre cuantos cuantas numero cantidad estadisticas de del sobre contra en entre para con a al '+
 'tiene tuvo hay ha recibido presentado registradas presentaron figuran figura aparece aparecen mencionan incluyen nombran agente oficial sujeto como investigado policiales disciplinarios documentos documento '+
 'archivos archivo expedientes expediente casos caso quejas queja denuncias denuncia registros registro asuntos incidentes ciudadano ciudadanas civiles la las el los un una este esta su se veces anteriores biblioteca catalogo lista distintos diferentes duplicados copias mismo misma'
).split(' '));
const catalogCountFollow=/^(?:(?:what about|and|so|then|y|entonces|solo) )*(?:how many(?: (?:of (?:them|these|those)|cases|documents|complaints|files|records|pdfs|distinct matters|were substantiated|complaints does he have))?|(?:are|were) (?:these|they|any|those|any of them) (?:duplicates?|copies|separate complaints|the same complaint|substantiated)|which ones|what years|(?:show me |open |see )?(?:the )?(?:originals?|sources?|pdfs?|files)|cuant[oa]s(?: quejas| documentos| casos| se comprobaron| se consideraron fundadas)?|cuales|que anos|son (?:duplicados|copias|la misma queja)|(?:ver |muestrame |muestreme )?(?:los )?(?:originales|archivos|documentos|fuentes))$/;
function catalogPersonCount(history,es){
 const turns=history.map(t=>roomClean(complaintTerms(t))),last=turns.at(-1);
 const follow=catalogCountFollow.test(last);
 const q=follow?turns.slice(0,-1).reverse().find(t=>!catalogCountFollow.test(t)):last;
 if(!q||caseReferences(q).length)return '';
 const count=/\b(?:how many|counts?|total|number of|stats|statistics|cuantas|cuantos|numero de|cantidad|estadisticas|duplicates?|duplicados|copies|copias)\b/;
 if(!count.test(q)&&!(follow&&count.test(last)))return '';
 const has=word=>(' '+q+' ').includes(' '+word+' ');
 const full=ccNames.filter(p=>p.forms.some(has));
 const people=full.length?full:ccNames.filter(p=>p.family.length>2&&has(p.family));
 if(people.length!==1)return '';
 const person=people[0],name=person.name,row=checked.names[name];
 // Reviewed complaint counts take precedence, including the separate notices.
 if(row.refs.length||noticeRows.some(r=>r.names.includes(name)))return '';
 const identity=full.length?person.forms.find(has):person.family;
 const rest=(' '+q+' ').replace(' '+identity+' ',' ').trim();
 if(rest&&!rest.split(' ').every(w=>catalogCountWords.has(w)))return '';
 if(!full.length&&/\b(?:subjects?|sujeto|investigado)\b/.test(q))return '';
 const say=(en,sp)=>es?sp:en;
 if(follow&&/\b(?:substantiated|comprobaron|fundadas)\b/.test(last))
  return say('I can’t verify a substantiated complaint count for ','No puedo verificar cuántas quejas se consideraron fundadas contra ')+name+say('. A document count alone cannot establish a finding.','. El número de documentos no permite determinar el resultado.');
 const files=directFiles(person);
 if(!files.length)return '';
 const refs=new Set(files.flatMap(doc=>doc.cases));
 const overlap=files.every(doc=>doc.cases.length===1)&&refs.size<files.length;
 const example=files.slice(0,6).map(d=>{
  const b=libraryBasics.records[d.id],page=b.sources.find(([id])=>id===d.id)?.[1]||1;
  const ref=b.refs.join(', ')||say('Record','Registro');
  return ccSource(d,page,ref+' · '+d.pages+say(d.pages===1?' page':' pages',d.pages===1?' página':' páginas'));
 });
 const who='**'+name+'**';
 const lead=full.length?say('For '+who+', ','Para '+who+', '):say('If you mean '+who+', ','Si se refiere a '+who+', ');
 const lines=[lead+say('I found **'+files.length+' matching '+(files.length===1?'document':'documents')+'** by name among the '+stats.documents+' original catalog PDFs.',
  'encontré **'+files.length+(files.length===1?' documento':' documentos')+'** con ese nombre entre los '+stats.documents+' PDF del catálogo original.')];
 if(overlap){
  const ids=files.map(doc=>libraryBasics.records[doc.id].refs.find(v=>caseReferences(v)[0]?.key===doc.cases[0]));
  const repeated=ids.find((id,i)=>id&&ids.indexOf(id)!==i);
  const shared=repeated?say('More than one file carries ','Varios archivos tienen el número ')+repeated+'. ':'';
  lines.push(shared+say('I found **'+refs.size+' distinct case '+(refs.size===1?'number':'numbers')+'**, possibly '+refs.size+' '+(refs.size===1?'matter':'matters')+'.',
   'Encontré **'+refs.size+(refs.size===1?' número de caso':' números de caso distintos')+'**. Podrían corresponder a '+refs.size+(refs.size===1?' asunto.':' asuntos.')));
 }
 if(/\b(?:database|archive|library|catalogue|catalog|department|mount vernon|vernon watch|records|website|site|files|please|could you|can you|have been|filed|base de datos|archivo|biblioteca|catalogo|departamento|registros|sitio|archivos|por favor|puedes|puede|presentado|presentaron)\b/.test(q))
  lines.push(say('These figures count files, including internal reviews. They cannot establish a civilian complaint total or misconduct.','Estas cifras cuentan documentos, incluidas revisiones internas. No permiten determinar el total de quejas ciudadanas ni demuestran una infracción.'));
 else lines.push(say('I can’t verify a civilian complaint total against this person. A file can describe an internal review, and a name alone does not establish misconduct.',
  'No puedo confirmar cuántas quejas ciudadanas se presentaron contra esta persona. Un archivo puede tratar de una revisión interna y el nombre por sí solo no demuestra una infracción.'));
 lines.push(...recordDescriptions(files.slice(0,6),es,name));
 // The older roster is a different measure: it sits under References, not in the answer.
 const prior=roster.names.find(p=>p.name===name);
 let rosterNote='';
 if(prior){
  const [docs,cases,mentions]=prior.counts;
  rosterNote=(say('The separate earlier roster used '+comma(roster.transcripts)+' transcripts. It lists this name as a subject in **'+docs+(docs===1?' document':' documents')+'** and **'+cases+(cases===1?' case':' cases')+'**, with **'+mentions+(mentions===1?' mention':' mentions')+'** overall. Do not add these counts.',
   'La lista anterior se basó en '+comma(roster.transcripts)+' transcripciones. Este nombre figura como persona investigada en **'+docs+(docs===1?' documento':' documentos')+'** y **'+cases+(cases===1?' caso':' casos')+'**, con **'+mentions+(mentions===1?' mención':' menciones')+'** en total. Las cifras no se suman.'));
 }
 const citations=example.map(link=>'- '+link).join('\n');
 const note=files.length>example.length?say('I am showing the first '+example.length+' matching documents underneath.','Muestro los primeros '+example.length+' documentos coincidentes a continuación.'):'';
 return answerWithReferences(es,lines.join('\n\n'),note,rosterNote,citations);
}

// Mirror Database → People. Count one record per indexed label and file,
// prioritizing an explicit role over an incidental mention in a summary.
// A surname alone (even one with a rank) never establishes a full identity.
function buildDirectory(){
 const paired=new Map(),people=new Map(),forms=new Map();
 for(const rows of Object.values(recordBadges))for(const [name,n] of rows){
  if(name.includes(' '))paired.set(name+' #'+n,name);
 }
 function addFile(id,ref,url,summary,packet){
  const h=complaintHeadings[id];
  if(['jurisdiction','referral'].includes(h?.role))return;
  function add(label,role,page){
   if(!label||label.startsWith('#'))return;
   const key=paired.get(label)||label;
   if(!people.has(key))people.set(key,{key,name:key.replace(/ #\d+$/,''),files:new Map()});
   const files=people.get(key).files;
   if(files.has(id))return;
   // Packet proofs cite the City's release, which can include omitted pages.
   // Link the approved packet itself rather than guessing a PDF page number.
   files.set(id,{ref,role,url,page:packet?null:page});
  }
  if(h&&h.role!=='agency'){
   const role=h.role==='reporting'?'involved':h.role==='review'?'identified':h.role==='notice'?'notice':'listed';
   for(const n of h.names)add(n,role,h.proof.find(([doc])=>doc===id||doc===url)?.[1]);
  }
  for(const [n,role,p] of h?.staff||[])add(n,role,p);
  for(const n of summary?.who||[])add(n,complaintFileIds.has(id)?'mentioned':'department',
   summary.nameSources?.[0]||summary.sources?.find(([doc])=>doc===id)?.[1]);
 }
 for(const doc of library){
  const b=libraryBasics.records[doc.id];
  addFile(doc.id,complaintHeadings[doc.id]?.ref||b.refs[0],originalPDF(doc),b);
 }
 for(const d of noticeRows)addFile(d.ref,d.ref,d.url,libraryBasics.notices[d.ref]);
 for(const d of packetDB.rows)addFile(d.ref,d.ref,d.url,null,true);
 for(const person of people.values()){
  const [last,first]=filing(person.name),surname=last.split(' (')[0];
  person.full=!!first;
  const keys=[surname,person.name,first+' '+surname,surname+' '+first];
  for(const key of new Set(keys.map(roomClean))){
   if(!forms.has(key))forms.set(key,[]);
   forms.get(key).push(person);
  }
 }
 return forms;
}
const directoryIndex=buildDirectory();
// Reading Room filings mentioning named officers (kept separate from Database -> People
// file counts so directory counts stay exact).
let _roomPeopleIndex;
function getRoomPeopleIndex(){
 if(_roomPeopleIndex)return _roomPeopleIndex;
 const map=new Map();
 const add=(name,item)=>{
  const k=roomClean(name);
  if(!map.has(k))map.set(k,[]);
  map.get(k).push(item);
 };
 for(const r of roomDocs){
  const cat=r[4];
  if(cat===3){
   const m=r[0].match(/^([^,·]+),\s*([^·]+?)\s*·/);
   if(m){
    const full=m[2].trim()+' '+m[1].trim(),kind=/affidavit/i.test(r[0])?'affidavit':'deposition';
    const item={name:full,title:r[0],url:r[1],kind};
    add(full,item);add(m[1].trim(),item);
   }
  }else if(cat===5){
   if(/mario stewart/i.test(r[0])){
    const item={name:'Mario Stewart',title:r[0],url:r[1],kind:'indictment'};
    add('Mario Stewart',item);add('Stewart',item);
   }else if(/lackard/i.test(r[0])){
    for(const first of ['Jennifer','Chase','James']){
     const full=first+' Lackard';
     const item={name:full,title:r[0],url:r[1],kind:'indictment'};
     add(full,item);add('Lackard',item);
    }
   }
  }
 }
 return (_roomPeopleIndex=map);
}
// Verified badge/shield lookup index across all reviewed recordBadges, headings, and 2026 packets.
let _badgeIndex;
function getBadgeIndex(){
 if(_badgeIndex)return _badgeIndex;
 const map=new Map();
 const add=(num,entry)=>{
  const clean=String(num||'').replace(/\D+/g,'');
  if(!clean)return;
  for(const key of new Set([clean,String(Number(clean))])){
   if(!map.has(key))map.set(key,[]);
   const list=map.get(key);
   if(!list.some(x=>x.name===entry.name&&x.ref===entry.ref&&x.url===entry.url&&x.page===entry.page))list.push(entry);
  }
 };
 const refMeta=idOrRef=>{
  const byDoc=byId.get(idOrRef);
  if(byDoc!=null){
   const doc=library[byDoc];
   return {ref:complaintHeadings[doc.id]?.ref||libraryBasics.records[doc.id]?.refs?.[0]||'Record',url:originalPDF(doc)};
  }
  const notice=noticeRows.find(n=>n.ref===idOrRef);
  if(notice)return {ref:notice.ref,url:notice.url};
  const packet=packetDB.rows.find(p=>p.ref===idOrRef);
  if(packet)return {ref:packet.ref,url:packet.url};
  const byHeading=Object.entries(complaintHeadings).find(([,h])=>h.ref===idOrRef);
  if(byHeading){
   const d=library[byId.get(byHeading[0])];
   if(d)return {ref:idOrRef,url:originalPDF(d)};
  }
  return null;
 };
 for(const [idOrRef,rows] of Object.entries(recordBadges)){
  const meta=refMeta(idOrRef);
  if(!meta)continue;
  for(const [name,number,page] of rows)add(number,{name,number:String(number),page:page||1,...meta});
 }
 for(const [idOrRef,h] of Object.entries(complaintHeadings)){
  const meta=refMeta(idOrRef);
  if(!meta)continue;
  for(const [label,,page] of h.staff||[]){
   const m=String(label).match(/^(.+?)\s*#(\d+)$/);
   if(m)add(m[2],{name:m[1].trim(),number:m[2],page:page||1,...meta});
  }
  for(const [name,number,page] of h.badges||[])add(number,{name,number:String(number),page:page||1,...meta});
 }
 return (_badgeIndex=map);
}
const badgesForName=name=>{
 const nums=[];
 const target=roomClean(name);
 for(const [key,list] of getBadgeIndex()){
  if(/^\d+$/.test(key)&&list.some(e=>roomClean(e.name)===target)&&!nums.some(n=>Number(n)===Number(key)))nums.push(list.find(e=>roomClean(e.name)===target).number);
 }
 return nums;
};
function badgeLookupAnswer(questions,es){
 const raw=questions.at(-1)||'',q=roomClean(raw);
 const a=(en,sp)=>es?sp:en;
 if(caseReferences(raw).length||/\.pdf\b/i.test(raw))return '';
 const hadBadgeTurn=questions.slice(0,-1).some(s=>/\b(?:badge|shield|placa)\b/.test(roomClean(s)));
 const bareBadge=q.match(/^(?:it is |its |that is |thats |number |num |no |#)?(\d{1,6})$/);
 const explicit=raw.match(/\b(?:badge|shield|placa)\s*(?:#|number|num|no\.?|numero)?\s*#?(\d{1,6})\b/i)||raw.match(/#(\d{1,6})\b/)||
  (hadBadgeTurn&&bareBadge?bareBadge:null);
 if(!explicit)return '';
 const num=explicit[1];
 const entries=getBadgeIndex().get(num)||getBadgeIndex().get(String(Number(num)))||[];
 if(!entries.length){
  return a(
   'I couldn’t verify badge **#'+num+'** in Vernon Watch’s indexed records. Not every PDF lists shield numbers and OCR can miss handwritten digits, so a missing match doesn’t rule out a record. Try searching the officer’s last name in the ',
   'No pude verificar la placa **#'+num+'** en los registros indexados de Vernon Watch. No todos los PDF incluyen el número de placa y el OCR puede omitir cifras escritas a mano, así que la falta de coincidencias no descarta un registro. Pruebe buscar el apellido del agente en el '
  )+guideLink(a('Name index','Índice por nombre'),(es?'/es':'')+'/database/?view=people')+' · '+guideLink(a('Complaint Library','Biblioteca de quejas'),(es?'/es':'')+'/library/');
 }
 const byName=new Map();
 for(const e of entries){
  if(!byName.has(e.name))byName.set(e.name,[]);
  byName.get(e.name).push(e);
 }
 const lines=[];
 const whoList=[...byName.keys()];
 if(whoList.length===1){
  const person=whoList[0],rows=byName.get(person);
  lines.push(a(
   'Badge **#'+num+'** is listed under **'+person+'** in **'+rows.length+' indexed '+(rows.length===1?'record':'records')+'** in Vernon Watch’s archive:',
   'La placa **#'+num+'** figura bajo **'+person+'** en **'+rows.length+(rows.length===1?' registro indexado':' registros indexados')+'** del archivo de Vernon Watch:'
  ));
 }else{
  lines.push(a(
   'Badge **#'+num+'** appears under more than one name across different records (**'+whoList.join('**, **')+'**):',
   'La placa **#'+num+'** aparece bajo más de un nombre en distintos documentos (**'+whoList.join('**, **')+'**):'
  ));
 }
 for(const [person,rows] of byName){
  const refs=rows.slice(0,6).map(r=>guideLink(r.ref+' · '+(es?'pág. ':'p. ')+r.page,r.url.includes('#')?r.url:r.url+'#page='+r.page)).join(' · ');
  lines.push('**'+person+'** · '+refs);
 }
 lines.push(a(
  'Ask about '+whoList[0]+' by name for their full record summary, or browse the ',
  'Pregunte por '+whoList[0]+' por nombre para ver el resumen completo de sus registros, o consulte el '
 )+guideLink(a('Name index','Índice por nombre'),(es?'/es':'')+'/database/?view=people')+a('. A badge match alone does not establish misconduct.','. Una coincidencia de placa por sí sola no demuestra conducta indebida.'));
 return lines.join('\n\n');
}
function roomPersonFilings(names){
 const seen=new Set(),out=[];
 for(const name of names){
  for(const item of getRoomPeopleIndex().get(roomClean(name))||[]){
   if(seen.has(item.url+':'+item.name))continue;
   seen.add(item.url+':'+item.name);
   out.push(item);
  }
 }
 return out;
}
function extractOfficerNameQuery(raw){
 const q=roomClean(complaintTerms(raw));
 if(!q||caseReferences(raw).length||/\.pdf\b/i.test(raw))return null;
 if(/\b(?:how many|number of|total|counts?|most|compare|rank|stats|statistics|metrics|roster|duplicat\w*|cuant[ao]s?|total|estadisticas|metricas|compara\w*|records on|registros de)\b/.test(q))return null;
 const m=q.match(/^(?:(?:please |hey |hi |hello |hola )?(?:archie )?)?(?:who (?:is|was)|tell me(?: (?:everything|more))? about|what (?:do (?:you|we)|can you) (?:know|tell me) about|give me (?:a |an )?(?:overview|profile|summary|info(?:rmation)?)(?: on| about)?|can you tell me about|quien (?:es|era)|hablame(?: de| sobre)?|cuentame(?: de| sobre)?|que sabes(?: de| sobre)?|que me puedes decir(?: de| sobre)?|dime(?: sobre| de)?) (.+?)(?: please| por favor)?$/);
 if(!m)return null;
 const normalizedName=m[1].replace(/\b(?:sergeant|sargento)\b/g,'sgt').replace(/\b(?:lieutenant|teniente)\b/g,'lt').replace(/\bdetective\b/g,'det').replace(/\b(?:captain|capitan)\b/g,'capt');
 const stripped=normalizedName.replace(/^(?:the |el |la )?(?:(?:mvpd|mount vernon) )?(?:police )?(?:officer|ofc|p o|po|sgt|lt|det|capt|cpl|corporal|cabo|deputy chief|deputy|chief|commissioner|agente|oficial) /,'').trim();
 if(!stripped||/^(?:the |this |that )?(?:mount vernon|mvpd|police|city|chief|commissioner|mayor|vernon watch|department)\b/.test(stripped))return null;
 const rankedHits=directoryIndex.get(normalizedName);
 const dirHits=rankedHits?.length?rankedHits:(directoryIndex.get(stripped)||[]);
 const roomHits=getRoomPeopleIndex().get(stripped)||[];
 const people=[...new Set(dirHits)];
 return {target:stripped,people,roomHits};
}
function verifiedOfficerProse(raw,facts,es){
 if(typeof raw!=='string')return '';
 const t=raw.trim();
 if(t.length<30||t.length>750||controlText.test(t)||privacy.test(t)||/[<>\[\]{}`@]|https?:|www\./.test(t))return '';
 if(/\b(?:guilty|convicted|fired|terminated|culpable|condenado|despedido)\b/i.test(t))return '';
 if(wrongArchiveLanguage(t,es))return '';
 const allowedDigits=new Set((JSON.stringify(facts).match(/\d+/g)||[]));
 if((t.match(/\d+/g)||[]).some(n=>!allowedDigits.has(n)))return '';
 return t;
}
async function officerProfileAnswer(questions,es,ai,reserve){
 const raw=questions.at(-1)||'';
 const parsed=extractOfficerNameQuery(raw);
 if(!parsed)return '';
 const {people,roomHits,target}=parsed;
 const everyName=[...new Set([...people.map(p=>p.name),...roomHits.map(r=>r.name)])].filter(Boolean);
 // A filing that prints only a surname is not a second person when one full name fits it.
 const distinctNames=everyName.filter(n=>n.includes(' ')||everyName.filter(m=>m!==n&&roomClean(m).endsWith(' '+roomClean(n))).length!==1);
 if(!distinctNames.length)return '';
 const a=(en,sp)=>es?sp:en;
 const index=guideLink(a('Name index','Índice por nombre'),(es?'/es':'')+'/database/?view=people');
 const lib=guideLink(a('Complaint Library','Biblioteca de quejas'),(es?'/es':'')+'/library/');
 if(distinctNames.length>1){
  const filings=roomPersonFilings(distinctNames);
  const lines=[a(
   'More than one person in Vernon Watch’s records matches **'+target+'**: **'+distinctNames.join('**, **')+'**. Please give a full name (or badge number) so I don’t mix up different people!',
   'Más de una persona en los registros de Vernon Watch coincide con **'+target+'**: **'+distinctNames.join('**, **')+'**. Indíqueme el nombre completo (o número de placa) para no mezclar personas distintas.'
  )];
  if(filings.length){
   lines.push(a('Reading Room filings mentioning that surname: ','Documentos en la Sala de lectura con ese apellido: ')+filings.map(f=>guideLink(f.title,f.url)).join(' · '));
  }
  lines.push(index+' · '+lib);
  return lines.join('\n\n');
 }
 const p=people[0];
 const name=p?.name||distinctNames[0];
 const rows=p?[...p.files.values()]:[];
 const badges=badgesForName(name);
 const reviewedRefs=(checked.names[name]?.refs||[]).slice();
 const personNotices=noticeRows.filter(n=>n.names.includes(name));
 for(const n of personNotices)if(!reviewedRefs.includes(n.ref))reviewedRefs.push(n.ref);
 const years=[...new Set(reviewedRefs.map(r=>r.slice(3,7)))].sort();
 const noticeBreakdown={};
 for(const n of personNotices)noticeBreakdown[n.code]=(noticeBreakdown[n.code]||0)+1;
 const isOlifiers=roomClean(name)==='marcel olifiers';
 const isAddison=roomClean(name)==='gregory addison';
 const leadershipNote=isOlifiers
  ?a('The City lists Marcel Olifiers as Chief of Police and Acting Police Commissioner (checked Dec. 14, 2026).','La Ciudad identifica a Marcel Olifiers como jefe de Policía y comisionado interino de Policía (consultado el 14 de diciembre de 2026).')
  :isAddison
   ?a('The City lists Gregory Addison as Deputy Chief of Police (checked Dec. 14, 2026).','La Ciudad identifica a Gregory Addison como subjefe de Policía (consultado el 14 de diciembre de 2026).')
   :'';
 const filings=roomPersonFilings([name]);
 const packetRows=packetDB.rows.filter(r=>rows.some(f=>f.ref===r.ref));
 const summaries=[];
 for(const n of personNotices.slice(0,3)){
  const bn=libraryBasics.notices[n.ref];
  if(bn)summaries.push({ref:n.ref,date:n.date,outcome:n.code,what:bn.what[+es],result:bn.result[+es],url:n.url+'#page=1'});
 }
 for(const f of rows){
  if(summaries.length>=4)break;
  if(summaries.some(s=>s.ref===f.ref))continue;
  const doc=library.find(d=>originalPDF(d)===f.url);
  const b=doc&&libraryBasics.records[doc.id];
  if(b)summaries.push({ref:f.ref,role:f.role,what:b.what[+es],result:b.result[+es],url:f.url+(f.page?'#page='+f.page:'')});
 }
 for(const pr of packetRows){
  if(summaries.length>=4)break;
  if(summaries.some(s=>s.ref===pr.ref))continue;
  summaries.push({ref:pr.ref,group:pr.group,what:pr.what[+es],result:pr.result[+es],url:pr.url});
 }
 const evidence={
  name,
  badges,
  leadershipNote:leadershipNote||undefined,
  indexedLibraryRecords:rows.length,
  reviewedComplaintRefs:reviewedRefs.length,
  years,
  finalNotices:personNotices.length,
  noticeOutcomes:noticeBreakdown,
  summaries:summaries.map(({ref,role,outcome,what,result})=>({ref,role,outcome,what,result})),
  readingRoomFilings:filings.map(f=>({title:f.title,kind:f.kind})),
  incomplete2025:true
 };
 // Written from the records only. A model once called a reviewer "the subject"
 // of a case, so no model text is used to describe a named person.
 let prose='';
 if(!prose){
  const parts=[];
  if(leadershipNote)parts.push(leadershipNote);
  if(rows.length){
   const badgeText=badges.length?a(' (listed with badge'+(badges.length>1?'s ':' ')+badges.map(b=>'#'+b).join(', ')+' in older files)',' (con placa '+badges.map(b=>'#'+b).join(', ')+')'):'';
   const compText=reviewedRefs.length
    ?a(', including **'+reviewedRefs.length+' distinct civilian complaint '+(reviewedRefs.length===1?'reference':'references')+'**'+(years.length?' ('+years[0]+(years.length>1?'–'+years.at(-1):'')+')':''),', incluidas **'+reviewedRefs.length+(reviewedRefs.length===1?' referencia distinta a una queja ciudadana':' referencias distintas a quejas ciudadanas')+'**'+(years.length?' ('+years[0]+(years.length>1?'–'+years.at(-1):'')+')':''))
    :'';
   parts.push(a(
    'In Vernon Watch’s archive, **'+name+'**'+badgeText+' appears in **'+rows.length+' indexed '+(rows.length===1?'record':'records')+'**'+compText+'.',
    'En el archivo de Vernon Watch, **'+name+'**'+badgeText+' figura en **'+rows.length+(rows.length===1?' registro indexado':' registros indexados')+'**'+compText+'.'
   ));
  }
  if(personNotices.length){
   const labels=Object.entries(noticeBreakdown).map(([k,v])=>v+' '+ccLabels[k][+es]).join(', ');
   parts.push(a(
    'Of **'+personNotices.length+' final complaint '+(personNotices.length===1?'notice':'notices')+'**, the recorded findings are: '+labels+'.',
    'De **'+personNotices.length+(personNotices.length===1?' aviso final':' avisos finales')+'**, los resultados registrados son: '+labels+'.'
   ));
  }else if(rows.filter(f=>f.role==='review').length*2>rows.length&&!rows.some(f=>['listed','subject','notice'].includes(f.role))){
   // Reviewing a case is not being the subject of it: say the role, not the allegation.
   const n=rows.filter(f=>f.role==='review').length;
   parts.push(a('In '+n+' of them the role shown is investigator or reviewer, not the subject of the complaint.','En '+n+' de ellos figura como investigador o revisor, no como la persona señalada en la queja.'));
  }else if(summaries[0]){
   // A quoted case carries the person's recorded role. An allegation naming several
   // people is never quoted for one of them unless the summary says what they did.
   const surname=name.replace(/ #\d+$/,'').split(' ').at(-1),order=['notice','listed','subject','identified','involved','department','mentioned','review'];
   const role=s=>rows.filter(f=>s.ref?f.ref===s.ref:f.role===s.role).map(f=>f.role).sort((x,y)=>order.indexOf(x)-order.indexOf(y))[0]||s.role;
   const tells=s=>(s.what+' '+s.result).includes(surname),named=s=>['notice','listed','subject'].includes(role(s));
   const alone=s=>rows.some(f=>String(s.url).split('#')[0]===f.url&&libraryBasics.records[library.find(d=>originalPDF(d)===f.url)?.id]?.who.length===1);
   const s=summaries.find(s=>named(s)&&tells(s))||summaries.find(s=>tells(s)&&role(s)!=='review')||summaries.find(s=>named(s)&&alone(s))||summaries.find(s=>alone(s)&&role(s)!=='review')||summaries.find(named)||summaries[0];
   const how={notice:['is named in the final notice','figura en el aviso final'],listed:['is named in the complaint','figura en la queja'],subject:['is named in the investigation','figura en la investigación'],
    identified:['is identified in the review','figura en la revisión'],involved:['is listed among the personnel involved','figura entre el personal que intervino'],review:['is the investigator or a reviewer','figura como investigador o revisor'],
    mentioned:['is only mentioned','solo aparece mencionado'],department:['is named in the department file','figura en el documento interno']}[role(s)]||['is named','figura'];
   const res=sentenceList(s.result),own=res.filter(p=>p.includes(surname));
   parts.push(a('In '+(s.ref||'one record')+', '+surname+' '+how[0]+'.','En '+(s.ref||'un registro')+', '+surname+' '+how[1]+'.'));
   if(tells(s)||alone(s))parts.push(a('The summary says: ','El resumen dice: ')+firstSentences(s.what,1)+' '+(own.length?own:res).slice(0,2).join(' ').replace(/^It exonerated/,'Internal Affairs exonerated').replace(/^Exoneró/,'Asuntos Internos exoneró'));
   if(!tells(s)&&!alone(s))parts.push(a('The summary does not mention '+surname+' by name.','El resumen no menciona a '+surname+' por su nombre.'));
  }
  if(filings.length){
   const hasInd=filings.some(f=>f.kind==='indictment');
   parts.push(a(
    'In the Reading Room, '+name+' is also named in: '+filings.map(f=>f.title).join('; ')+'.'+(hasInd?' An indictment lists charges and does not establish guilt.':' A statement under oath gives the signer’s account.'),
    'En la Sala de lectura, '+name+' también figura en: '+filings.map(f=>f.title).join('; ')+'.'+(hasInd?' Una acusación formal enumera cargos y no demuestra culpabilidad.':' Una declaración jurada recoge el testimonio del firmante.')
   ));
  }
  parts.push(a(
   'A mention in a file alone does not establish misconduct.',
   'Figurar en un expediente por sí solo no demuestra conducta indebida.'
  ));
  prose=parts.join(' ');
 }
 const out=[prose];
 const links=[];
 const shownRefs=new Set();
 for(const n of personNotices.slice(0,5)){
  shownRefs.add(n.ref);
  links.push(guideLink(n.ref+' · '+ccLabels[n.code][+es]+' · '+(es?'pág. 1':'p. 1'),n.url+'#page=1'));
 }
 for(const f of rows){
  if(links.length>=8)break;
  if(f.ref&&shownRefs.has(f.ref))continue;
  if(f.ref)shownRefs.add(f.ref);
  const lbl=(f.ref?f.ref+' · ':'')+directoryRoles[f.role][+es]+(f.page?' · '+(es?'pág. ':'p. ')+f.page:'');
  links.push(guideLink(lbl,f.url+(f.page?'#page='+f.page:'')));
 }
 for(const f of filings)links.push(guideLink(f.title,f.url));
 if(links.length)out.push(links.join('\n\n'));
 out.push(index+' · '+lib);
 return out.join('\n\n');
}
// Ordinary framing words are allowed only around a complete indexed name.
// Unknown names, numbers, allegations, date ranges and outcomes must fall
// through to the more specific search routes instead of becoming totals.
const directoryWords=new Set([...catalogCountWords,...(
 'citation citations citing cited cites page pages cita citas citar citando pagina paginas '+
 'according actual actually additional agency also and any appeared based belonging between both break breakdown brought '+
 'called catalogued check cite citizens city civil civilians clarify com combined compare complete confirm connected '+
 'contained cop cops counted current currently data detailed details directly distinguish down each either entire entries '+
 'entry ever every exactly exist existing explain filing first full gives held hello hey hi history i if including index '+
 'indexed individual individually info involved its know known last let like link links local located lodged look looking '+
 'match matches matching mentioning mt my need numbers ny officers official ones open or other overall pd people per possible '+
 'provide public publicly pull reference references referencing relating repeated reported represented requests returned '+
 'returns say says search searchable see separately share shared should showing shown shows so source sources specifically '+
 'submitted summarize summary surname thanks their these they those through throughout together trying under up using '+
 'sgt sergeant sargento lt lieutenant teniente det detective capt captain capitan cpl corporal cabo ofc p o chief deputy commissioner inspector jefe subjefe comisionado subcomisionado '+
 'es son era fue fueron hablame cuentame dime sabes sabe '+
 'verify vernonwatch versus vs want whatever whether which who would '+
 'acerca aclarar actualmente agentes algun alguna algunas algunos es detective detectives alrededor ambas ambos apellido apellidos asociadas bases busca buscar '+
 'busco cada ciudad compara comparten comprobar comprueba compruebas confirma confirman confirmar conjunto consulta '+
 'consultar contiene corresponden cual cuales cualquiera darme departamento desglosa detalle detalles dice diferenciar '+
 'digame disponibles distintas duplicadas encontrar encuentra enlaces entradas especificamente exactamente existe existen '+
 'fuentes gracias hace han hecho historial hola incluida incluidas incluido incluidos incluye indica indican indice informacion interpuestas '+
 'interpuesto juntos listado mencion mencionado mencionados mismos mostrando mostrarme muestra muestrame muestran '+
 'muestreme municipio nombre nombres numeros o oficiales personas podra podria podrias policia policias preguntando '+
 'presenta presentadas presento que quien quiero quisiera referencias registrada registrados registran relacion '+
 'relacionado repetidos repetir revisa revisar sabe saber sabes segun separado si sin sus suyas tambien tienen tienes '+
 'todas todos unicos ver verifica verificar verificas vinculadas vinculados y').split(' ')]);
function directoryNames(q){
 const words=q.split(' '),groups=[];
 for(let i=0;i<words.length;){
  let n=Math.min(6,words.length-i),matches;
  for(;n>0;n--){
   const key=words.slice(i,i+n).join(' ');
   if(n===1&&directoryWords.has(key))continue;
   matches=directoryIndex.get(key);
   if(matches)break;
  }
  if(n){
   if(groups.length===3)return [];
   groups.push(matches);i+=n;
  }else if(directoryWords.has(words[i]))i++;
  else return []; // Unrecognized first name, year, allegation, outcome or other qualifier.
 }
 return groups;
}
// Titles are stated only when a cited source gives them. The complaint
// catalog alone does not carry Montika Jones's title; her August 21, 2025
// Reading Room deposition identifies her as a detective on page 1.
const sourcedTitles={
 'Montika Jones':{
  answer:{
   en:'A separate Reading Room deposition identifies Montika Jones as a detective.',
   es:'Una declaración separada en la sala de lectura identifica a Montika Jones como detective.'
  },
  reference:{
   en:'Montika Jones’s detective title: [deposition transcript · p. 1](/records-room/d4a815d9027b2cb5d22e.pdf#page=1)',
   es:'Cargo de detective de Montika Jones: [transcripción de la declaración · pág. 1](/records-room/d4a815d9027b2cb5d22e.pdf#page=1)'
  }
 }
};
const directoryRoleSentences={
 listed:['is named in the complaint','figura en la queja'],subject:['is named in the investigation','figura en la investigación'],
 identified:['is identified in the review','se identifica en la revisión'],notice:['is named in the notice','figura en el aviso'],
 involved:['is listed with other involvement','figura con otra participación'],review:['is listed in the investigation or review','figura en la investigación o revisión'],
 mentioned:['is mentioned elsewhere in the file','se menciona en otra parte del documento'],department:['is named in a department file','figura en un documento interno']
};
const directoryRoles={
 listed:['Named in complaint','En la queja'],subject:['Named in investigation','En la investigación'],
 identified:['Identified in review','En la revisión'],notice:['Named in notice','En el aviso'],
 involved:['Other involvement','Otra participación'],review:['Investigation or review','Investigación o revisión'],
 mentioned:['Other mention','Otra mención'],department:['Department file','Documento interno']
};
// A reviewed complaint number may be missing from the original file label.
// Leave existing catalog matches, notices and outcome questions on their own routes.
function reviewedCaseLink(key,es){
 if(!key.startsWith('cc ')||library.some(d=>d.refs?.some(v=>caseReferences(v.replaceAll('_',' ')).some(r=>r.key===key))))return;
 const hits=library.filter(d=>{
  const h=complaintHeadings[d.id];
  return h?.role==='complaint'&&caseReferences(h.ref)[0]?.key===key;
 });
 if(hits.length!==1)return;
 const doc=hits[0],h=complaintHeadings[doc.id];
 const page=h.proof.find(([id])=>id===doc.id)?.[1];
 if(!page)return;
 const link=(label,p)=>guideLink(label+' · p. '+p,originalPDF(doc)+'#page='+p);
 const lines=[link(h.ref+(es?' · PDF original':' · Original PDF'),page),
  directoryRoles.listed[+es]+' · '+officerList(h.names,es)];
 for(const role of ['subject','involved','review']){
  const staff=h.staff.filter(([,r,p])=>r===role&&p);
  if(staff.length)lines.push(directoryRoles[role][+es]+' · '+staff.map(([name,,p])=>link(name,p)).join(', '));
 }
 lines.push(es?'La mención de una persona no demuestra una infracción.':'A name in the file does not establish misconduct.');
 return {kind:'catalog',text:lines.join('\n\n')};
}
function directoryAnswer(history,es){
 const clean=t=>roomClean(complaintTerms(t));
 const last=clean(history.at(-1));
 const follow=/^(?:how many(?: records| files| documents)?|(?:show me |list )?(?:the )?(?:sources|records|files|originals|pdfs)|cuantos(?: registros| documentos)?|(?:ver |muestreme )?(?:los )?(?:registros|documentos|originales|fuentes))$/;
 const raw=follow.test(last)?history.slice(0,-1).reverse().find(t=>!follow.test(clean(t))):history.at(-1);
 if(!raw||/\.pdf\b/i.test(raw))return;
 const requested=caseReferences(raw);
 const q=clean(requested.reduce((text,r)=>text.replace(r.raw,' '),raw))
  .replace(/\bi [dm]\b/g,'i')
  .replace(/\b(?:sergeant|sargento)\b/g,'sgt')
  .replace(/\b(?:lieutenant|teniente)\b/g,'lt')
  .replace(/\bdetective\b/g,'det')
  .replace(/\b(?:captain|capitan)\b/g,'capt')
  .replace(/\b(?:one|two|three|four|five|six|seven|eight|nine|ten|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez) (?=(?:records|documents|entries|files|cases|complaints|registros|documentos|expedientes|casos|quejas)\b)/g,'')
  .replace(/\b(?:all|the|los) \d{1,3} (?=.*\b(?:records|files|documents|registros|documentos)\b)/,'').replace(/\b\d{1,3} (?=records?\b|files?\b|documents?\b|entries\b|cases?\b|complaints?\b|registros?\b|documentos?\b|casos?\b|quejas?\b)/g,'');
 if(requested.length===1&&/^(?:(?:please|open|show|me|find|the|case|complaint|file|record|pdf|original|ver|abrir|abre|muestreme|muestrame|el|la|caso|queja|archivo|expediente|por favor)\b *)*$/.test(q))
  return reviewedCaseLink(requested[0].key,es);
 if(!q||q.length>500||/\d|\b(?:roster|subjects?|mentions|times|as|sujeto|veces|investigado|disciplinary|disciplinarios|file a complaint)\b/.test(q))return;
 // Preserve specific packet aliases and named Reading Room collections.
 if(packetQueryText(raw).startsWith('cc 2026 '))return;
 const groups=directoryNames(q);
 if(!groups.length)return;
 if(groups.length>1&&!/[,/&+]|\b(?:and|or|versus|vs|y|o|e)\b/i.test(raw))return;
 const people=[...new Set(groups.flat())];
 // Reviewed case numbers often appear on the source pages alone. Match
 // both the indexed name and the reference before citing a person's role.
 if(requested.length){
  const keys=new Set(requested.map(r=>r.key)),found=new Set(),matched=new Set(),lines=[],citations=[];
  if(keys.size>4||people.length>5)return;
  for(const p of people)for(const f of p.files.values()){
   const key=caseReferences(f.ref||'')[0]?.key;
   if(!keys.has(key))continue;
   found.add(key);matched.add(p);
   lines.push(es?p.key+' '+directoryRoleSentences[f.role][1]+' en '+f.ref+'.':p.key+' '+directoryRoleSentences[f.role][0]+' in '+f.ref+'.');
   citations.push('- '+p.key+' · '+directoryRoles[f.role][+es]+' · '+guideLink(f.ref+(f.page?' · p. '+f.page:''),f.url+(f.page?'#page='+f.page:'')));
  }
  if(found.size!==keys.size||groups.some(g=>!g.some(p=>matched.has(p))))return;
  if(groups.some(g=>g.filter(p=>matched.has(p)).length>1))lines.push(es?'El apellido por sí solo no confirma la identidad.':'A surname alone cannot establish identity.');
  return {kind:'catalog',text:answerWithReferences(es,lines.join('\n\n'),citations.join('\n'))};
 }
 const byName=people.filter(p=>p.full);
 const complaints=/\b(?:complaints?|quejas?|denuncias?)\b/.test(q);
 const amount=/\b(?:how many|counts?|number|stats|statistics|total|cuant[oa]s|cantidad|numero|estadisticas)\b/.test(q);
 const index=guideLink(es?'Índice por nombre':'Name index',(es?'/es':'')+'/database/?view=people');
 if(groups.length===1){
  // Keep reviewed complaint counts, roster questions, OCR and a single direct
  // file on their established routes, including their conversational follow-ups.
  if(complaints&&noticePeople.some(p=>p.match.test(q))&&noticeQuestion(history,es))return;
  if(/\b(?:documents|files|documentos|archivos|expedientes)\b/.test(q)&&roomAnswer(raw,es))return;
  if(amount&&complaints&&people.some(p=>checked.names[p.name]?.refs.length||noticeRows.some(r=>r.names.includes(p.name)))){
   const p=people[0],refs=checked.names[p.name]?.refs||[];
   if(people.length!==1||refs.length<2||!refs.every(ref=>[...p.files.values()].some(f=>f.ref===ref)))return;
  }
  if(byName.length===1){
   const p=byName[0];
   if(fullForms(p).some(form=>nameForms.has(form)&&(' '+q+' ').includes(' '+form+' ')))return;
   if(!amount&&p.files.size===1&&directoryIndex.has(q.replace(/^(?:records on|registros de) /,''))&&directFiles(p).length===1)return;
   // Preserve the separate earlier-roster explanation only where requested.
   // Plain database counts use the live index even when all filenames match.
   if((amount||catalogCountFollow.test(last))&&people.length===1&&
      (complaints||/\b(?:documents|documentos|stats|statistics|estadisticas|duplicates?|duplicados)\b/.test(q))){
    const docs=directFiles(p);
    if(docs.length===p.files.size&&docs.every(d=>p.files.has(d.id))){
     const counted=catalogPersonCount(history,es);
     if(counted)return {kind:'catalog',text:counted.includes('\n---\n')?counted+'\n- '+index:answerWithReferences(es,counted,'- '+index)};
    }
   }
  }
 }
 if(people.length>5)return {kind:'clarify',text:answerWithReferences(es,es?'Hay varias entradas con ese apellido. Indique el nombre completo o consulte el índice por nombre.':'Several entries share this surname. Please provide a full name or check the name index.','- '+index)};
 const say=(en,sp)=>es?sp:en;
 const lines=[],citations=[],referenceNotes=[];
 let citedPage=false;
 if(groups.length>1){
  const ids=new Set(groups[0].flatMap(p=>[...p.files.keys()]));
  const common=[...ids].filter(id=>groups.every(g=>g.some(p=>p.files.has(id))));
  if(common.length)for(const id of common.slice(0,4)){
   const named=people.filter(p=>p.files.has(id)),f=named[0].files.get(id);
   const page=f.page&&named.every(p=>p.files.get(id).page===f.page)?'#page='+f.page:'';
   lines.push(say('I found a shared file, '+(f.ref||'a PDF')+', that lists ','Encontré un documento en común, '+(f.ref||'un PDF')+', que incluye a ')+officerList(named.map(p=>p.key),es)+'.');
   citations.push('- '+guideLink((f.ref||'PDF')+(page?say(' · p. ',' · pág. ')+f.page:''),f.url+page));
   if(f.page>1)citedPage=true;
  }
  else if(groups.every(g=>g.length===1))lines.push(say('I found separate index entries but no shared file.','Encontré entradas distintas en el índice sin un documento en común.'));
 }
 if(groups.some(g=>g.length>1))lines.push(say('I kept different name entries separate because a surname alone cannot confirm identity.','Muestro las entradas por separado porque el apellido por sí solo no confirma la identidad.'));
 // Cases about the person come before cases that person only reviewed.
 for(const p of people)p.files=new Map([...p.files].sort(([,a],[,b])=>Number(a.role==='review')-Number(b.role==='review')));
 for(const p of people.sort((a,b)=>Number(b.full)-Number(a.full))){
  const rows=[...p.files.values()],n=rows.length;
  const name=/^(?:records on|registros de) /.test(q)&&p.full?displayName(p.key):p.key;
  const refs=new Set(rows.map(f=>f.ref).filter(Boolean));
  const repeated=rows.every(f=>f.ref)&&refs.size<n;
  lines.push(say('I found **'+n+(n===1?' record':' records')+'** for **'+name+'** in the name index.',
   'Encontré **'+n+(n===1?' registro':' registros')+'** de **'+name+'** en el índice por nombre.')
   +(repeated?say(' Those records carry **'+refs.size+(refs.size===1?' case number':' distinct case numbers')+'**.',
   ' Esos registros tienen **'+refs.size+(refs.size===1?' número de caso':' números de caso distintos')+'**.'):''));
  const reviewing=rows.filter(f=>f.role==='review').length;
  if(reviewing)lines.push(reviewing===n
   ?say('The role shown is investigator or reviewer, not the subject of the complaint.','Figura como investigador o revisor, no como la persona señalada en la queja.')
   :say('In '+reviewing+' of them the role shown is investigator or reviewer, not the subject of the complaint.','En '+reviewing+' de ellos figura como investigador o revisor, no como la persona señalada en la queja.'));
  if(sourcedTitles[p.name]){
   // A yes/no question about a title gets the yes first.
   const title=sourcedTitles[p.name].answer[es?'es':'en'];
   if(/\bdet\b/.test(q)&&/^(?:is|was)\b|\b(?:es|era)\b/.test(q))lines.unshift((es?'Sí. ':'Yes. ')+title.replace('A separate','A').replace('Una declaración separada','Una declaración'));
   else lines.push(title);citations.push('- '+sourcedTitles[p.name].reference[es?'es':'en']);}
  const reviewed=checked.names[p.name]?.refs||[];
  if(amount&&complaints&&groups.length===1&&reviewed.length>1){
   lines.push(say('I also found **'+reviewed.length+' distinct civilian complaint references**, and that figure is a documented minimum for involvement.','También encontré **'+reviewed.length+' referencias distintas a quejas ciudadanas**, y esa cifra es un mínimo documentado de participación.'));
  }
  const limit=people.length===1?8:4;
  if(amount&&complaints)rows.sort((a,b)=>Number(reviewed.includes(b.ref))-Number(reviewed.includes(a.ref)));
  for(const f of rows.slice(0,limit)){
   // Two different PDFs can share both a case number and a page number.
   const siblings=rows.filter(other=>other.ref===f.ref);
   const part=siblings.length>1?' '+(siblings.indexOf(f)+1)+say(' of ',' de ')+siblings.length:'';
   const label=(f.ref?f.ref+' · ':'')+say('Original PDF','PDF original')+part+(f.page?' · p. '+f.page:'');
   citations.push('- '+name+' · '+directoryRoles[f.role][+es]+' · '+guideLink(label,f.url+(f.page?'#page='+f.page:'')));
   // The page naming a person may not contain the case summary.
   if(people.length===1&&(rows.length===1||/\b(?:civilian complaint|quejas civiles|denuncias civiles)\b/.test(q))){
    const row=researchCore.find(r=>r.ref===f.ref);
    const evidence=row&&(row.outcome||row.pages[0]);
    if(evidence&&evidence!==f.url+'#page='+f.page&&!citations.some(c=>c.includes('('+evidence+')')))
     citations.push('- '+guideLink(f.ref+say(' · Case record · p. ',' · Expediente · pág. ')+evidence.split('#page=')[1],evidence));
   }
   if(f.page>1)citedPage=true;
  }
  if(n>limit)referenceNotes.push(say('I am showing the first '+limit+' records underneath.','Muestro los primeros '+limit+' registros a continuación.'));
 }
 if(people.length===1)lines.push(...recordDescriptions([...people[0].files].slice(0,8).map(([id,f])=>({id,url:f.url,role:directoryRoles[f.role][+es]})),es,people[0].name));
 lines.push(say('A name match alone does not establish a complaint against someone or a finding of misconduct.','La presencia de un nombre no demuestra que se haya presentado una queja en su contra ni que hubiera conducta indebida.'));
 citations.push('- '+index);
 const citedNote='';
 return {kind:complaints&&!amount&&people.length===1&&people[0].files.size>1?'clarify':'catalog',text:answerWithReferences(es,lines.join('\n\n'),citedNote,citations.join('\n'),referenceNotes)};
}
