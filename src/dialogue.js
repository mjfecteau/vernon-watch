// Replay only bounded, validated user turns. Never learn names, counts, decisions,
// links or identities from previous assistant prose or from client-supplied state.
function archieDialogue(history,es=false){
 const questions=history.slice(-10), last=questions.length-1;
 if(last<0)return {questions};
 const t=(en,sp)=>es?sp:en;
 const result=(answer,kind='catalog')=>({questions,answer,kind});
 const turns=questions.map(q=>roomClean(complaintTerms(q)));
 const current=turns[last];
 const annual=/^(?:(?:and|what about|how about|only|just|in|during|for|y|en|solo|para|durante|el ano) )*((?:19|20)\d\d)$/;
 const originals=/^(?:(?:and|please|can you|could you|show|send|give|list|open|pull up|link|me|to|the|his|her|their|those|these|original|source|y|ver|mostrar|muestra|muestrame|muestreme|abre|abrir|dame|los|las|sus) )*(?:sources?|files?|documents?|originals?|pdfs?|links?|records?|fuentes?|expedientes?|archivos?|documentos?|originales?|enlaces?)(?: (?:originales?|en pdf|please|por favor))?$/;
 const sustained=/^(?:(?:and|but|how many|which|what|were|are|was|is|they|those|these|of|them|any|both|his|her|the|their|complaints?|cases?|actually|final|ever|found|y|cuantas|cuales|de|esas|estas|ellas|las|quejas|denuncias|fueron|se|quedaron|resultaron) )*(?:sustained|substantiated|upheld|comprobadas?|comprobaron|sustentadas?|fundadas?)(?: (?:ones|complaints?|findings?|casos))?$/;
 const comparison=/^(?:please |can you |and |y |por favor )?(?:compare|contrast|compara|compareme|comparar) (?:(?:the |those |los |las |esos |a los )?(?:(?:first|top|primeros|primeras) )?(?:two|2|both|them|dos(?: primeros| primeras)?|ambos)(?: (?:officers|people|names|agentes|oficiales|policias))?|both officers)$/;
 const personal=/^(?:and |what about |how about |y )?(?:how many does (?:he|she) have|how many (?:complaints|records|files|cases) (?:does (?:he|she) have|against (?:him|her)|mention (?:him|her))|(?:his|her|their) (?:records|files|complaints|cases)|complaints against (?:him|her)|cuantas (?:quejas|denuncias|registros) (?:tiene (?:el|ella)|contra (?:el|ella))|(?:quejas|denuncias) contra (?:el|ella)|sus (?:quejas|registros|archivos))$/;
 const index=guideLink(t('Name index','Índice por nombre'),(es?'/es':'')+'/database/?view=people');
 const lib=guideLink(t('Reviewed complaints','Quejas revisadas'),(es?'/es':'')+'/library/?complaints=all');
 const choices=names=>new Intl.ListFormat(es?'es':'en',{type:'disjunction'}).format(names);
 const clarify=names=>result((names.length?
  t('Which name do you mean? ','¿Qué nombre busca? ')+choices(names.slice(0,5))+'? ':
  t('Which officers do you mean? Please give the names. ','¿A qué agentes se refiere? Indique los nombres. '))+index,'clarify');

 // A possible misspelling is a question, never evidence. Confirmation applies
 // only to one immediately preceding lookup and cannot repair an ID or date.
 const confirmation=/^(?:yes|yes please|correct|that s right|si|si por favor|correcto|asi es)$/;
 for(let i=1;i<last;i++){
  if(!confirmation.test(turns[i]))continue;
  const prev=dialogueSpelling(questions[i-1],turns[i-1]);
  if(prev?.names.length===1)turns[i]=roomClean(prev.query);
 }
 const confirm=confirmation.test(current);
 const target=confirm?last-1:last;
 if(target>=0){
  const suggestion=dialogueSpelling(questions[target],turns[target]);
  if(suggestion){
   const {names,query}=suggestion;
   if(confirm&&names.length===1)return {questions:[query]};
   return result(t('Did you mean ','¿Quiso decir ')+choices(names.slice(0,5))+'? '+
    (names.length===1?t('Please confirm the name before I look up records.','Confirme el nombre antes de buscar documentos.'):
     t('Please enter the full name.','Escriba el nombre completo.'))+' '+index,'clarify');
  }
 }

 // Compact the conversation into the active set of named subjects, a reference
 // year and the requested measure. A change of topic clears this local summary.
 let scope;
 for(let i=0;i<=last;i++){
  const q=turns[i], isLast=i===last;
  const year=q.match(annual)?.[1];
  if(scope){
   if(year){
    scope.year=year;
    if(!scope.outcomes&&!scope.compare&&!scope.selected){
     scope.people=dialogueLeaders(year,scope.plural);
     if(scope.people.length)scope.displayed=scope.people;
    }
    continue;
   }
   if(personal.test(q)){
    if(scope.people.length!==1){
     if(isLast)return clarify(scope.people);
     scope=undefined;
    }
    continue;
   }
   if(sustained.test(q)){scope.outcomes=true;continue}
   if(originals.test(q)){scope.files=true;continue}
   if(comparison.test(q)){
    if(scope.displayed.length<2){
     if(isLast)return clarify([]);
     scope=undefined;
    }else{
     scope.people=scope.displayed.slice(0,2);
     scope.compare=true;
    }
    continue;
   }
   if(/^(?:all years|remove (?:the )?year filter|todos los anos|sin filtro de ano)$/.test(q)){
    scope.year=undefined;
    scope.people=scope.displayed=scope.initial;
    scope.selected=scope.compare=false;
    continue;
   }
   if(/^(?:(?:what about|how about|show|and|y|ver) )?(?:the |el )?(first|second|primero|segundo)(?: one| officer| agent| agente)?$/.test(q)){
    const at=/second|segundo/.test(q)?1:0;
    if(!scope.displayed[at]){
     if(isLast)return clarify([]);
     scope=undefined;
     continue;
    }
    scope.people=[scope.displayed[at]];
    scope.selected=true;
    scope.compare=false;
    continue;
   }
  }
  scope=undefined;
  if(!/\b(most|top|highest|greatest|largest|mas|mayor|ranking)\b/.test(q))continue;
  const base=q.replace(/\btop (?:two|2)\b/,'top').replace(/\b(?:los |las )?dos (agentes|oficiales|policias)\b/,'$1');
  const rank=rankIntent([base]);
  if(!rank||!['rank','noSubjects'].includes(rank.mode)||['2025','2026'].includes(rank.year))continue;
  const plural=/\b(?:officers|cops|people|top (?:two|2)|quienes|agentes|oficiales|policias)\b/.test(q);
  // Existing singular maximum questions keep their verified tie, source and
  // caution rendering. Multi-person comparisons need the next rank as well.
  if(isLast&&!plural)return {questions};
  const people=dialogueLeaders(rank.year,plural);
  scope={year:rank.year,people,initial:people,displayed:people,plural};
 }
 if(scope){
  if(scope.year==='2025')return result(incomplete2025(es)+' '+lib);
  if(scope.year==='2026')return result(t('Some 2026 records omit names. I can’t rank officers or verify personal counts. Missing evidence doesn’t mean zero.','Algunos expedientes de 2026 omiten nombres. No puedo comparar a los agentes ni verificar cifras personales. La falta de datos no equivale a cero.')+' '+guideLink(t('2026 files','Archivos de 2026'),(es?'/es':'')+'/library/?complaints=2026'));
  if(!scope.plural&&!scope.outcomes&&!scope.files&&!scope.compare&&!scope.selected&&annual.test(current)){
   const rank=rankSubjects(scope.year);
   return result(rankingCard({...rank,mode:rank.count?'rank':'noSubjects'},es)+'\n\n'+rankCaution(es));
  }
  return result(dialogueComparison(scope,es,lib));
 }

 // Resolve "this officer" / "that officer" / "este agente" from a confirmed single
 // officer or badge lookup earlier in the current chat, or ask clearly.
 const thisOfficer=/\b(?:this officer|that officer|the officer|this cop|este agente|ese agente|el agente|este oficial|este policia)\b/;
 const upheldQ=/\b(?:upheld|substantiated|sustained|comprobaron|comprobo|sustentaron|fundadas?)\b/;
 const recentQ=/\b(?:most recent|latest|newest|mas reciente|ultima queja)\b/;
 const roleQ=/\b(?:being investigated|subject|just a witness|witness|investigando|investigado|testigo)\b/;
 const findConfirmedOfficer=()=>{
  for(let i=last-1;i>=0;i--){
   const turnRaw=questions[i],turnClean=turns[i];
   const badgeM=turnRaw.match(/\b(?:badge|shield|placa)\s*(?:#|number|num|no\.?|numero)?\s*#?(\d{1,6})\b/i)||turnRaw.match(/#(\d{1,6})\b/)||(/^\d{1,6}$/.test(turnClean)&&questions.slice(0,i).some(s=>/\b(?:badge|shield|placa)\b/i.test(s))?[turnClean,turnClean]:null);
   if(badgeM){
    const bIndex=getBadgeIndex();
    const bEntries=bIndex.get(badgeM[1])||bIndex.get(String(Number(badgeM[1])))||[];
    const bNames=[...new Set(bEntries.map(e=>e.name))];
    if(bNames.length===1)return directoryIndex.get(roomClean(bNames[0]))?.[0]||null;
    if(bNames.length>1)return {ambiguous:bNames};
   }
   const prof=extractOfficerNameQuery(turnRaw);
   if(prof){
    const names=[...new Set(prof.people.map(p=>p.name))];
    if(names.length===1)return prof.people[0];
    if(names.length>1)return {ambiguous:names};
   }
   const normTurn=turnClean.replace(/\b(?:sergeant|sargento)\b/g,'sgt').replace(/\b(?:lieutenant|teniente)\b/g,'lt').replace(/\bdetective\b/g,'det').replace(/\b(?:captain|capitan)\b/g,'capt');
   const groups=directoryNames(normTurn);
   const people=[...new Set(groups.flat())];
   if(people.length===1&&people[0].full)return people[0];
   if(people.length>1)return {ambiguous:people.map(p=>p.name)};
  }
  return null;
 };
 const priorOfficer=last?findConfirmedOfficer():null;
 if(thisOfficer.test(current)&&(upheldQ.test(current)||recentQ.test(current)||roleQ.test(current)||personal.test(current))||
    last&&priorOfficer&&!priorOfficer.ambiguous&&upheldQ.test(current)&&/\b(?:which|what|cuales|que|how many|cuantas)\b/.test(current)&&/\b(?:findings?|complaints?|allegations?|hallazgos?|quejas?|upheld|substantiated|comprobadas?)\b/.test(current)&&!caseReferences(questions.slice(0,last).reverse().find(s=>caseReferences(s).length)||'').length){
  if(priorOfficer?.ambiguous){
   return clarify(priorOfficer.ambiguous);
  }
  if(!priorOfficer){
   if(roleQ.test(current))return result(t(
    'Which officer or case would you like me to check? Share the officer’s full name or case number and I’ll check their documented role! The ',
    '¿Qué agente o caso le gustaría consultar? Indíqueme el nombre completo del agente o el número de caso para revisar su papel documentado. El '
   )+index+t(' separates named complaint subjects from witnesses, responders and reviewers.',' distingue entre personas señaladas en quejas y testigos, intervinientes o revisores.'),'clarify');
   return result(t(
    'Which officer would you like me to check? Share their **last name** (or **badge number**) and I can look up their reviewed files and findings. You can also browse the ',
    '¿Qué agente le gustaría consultar? Indíqueme su **apellido** (o **número de placa**) para revisar sus expedientes y resultados. También puede consultar el '
   )+index+' · '+lib,'clarify');
  }
  const who=priorOfficer.name;
  const rows=[...priorOfficer.files.values()];
  if(upheldQ.test(current)){
   const refs=comparisonRefs.filter(r=>r.subjects.some(p=>p.name===who));
   if(refs.length)return result(dialogueComparison({people:[who],outcomes:true,individual:true},es,lib));
   return result(t('I can’t verify a sustained complaint count for **','No puedo verificar una cifra de quejas comprobadas para **')+who+t('** from the reviewed final notices. Some files have no final notice in this release, and a mention alone does not establish misconduct.','** con los avisos finales revisados. Algunos archivos no incluyen aviso final en esta entrega y una mención no demuestra falta.'),'catalog');
  }
  if(recentQ.test(current)){
   const dated=rows.filter(r=>r.ref).sort((a,b)=>{
    const yA=+(a.ref.match(/\d{4}/)?.[0]||0),yB=+(b.ref.match(/\d{4}/)?.[0]||0);
    return yB-yA||b.ref.localeCompare(a.ref);
   });
   const top=dated[0];
   if(!top)return result(t('I found '+rows.length+' indexed files for **'+who+'**, without a dated complaint reference number. Check the ',
    'Encontré '+rows.length+' registros para **'+who+'**, sin número de referencia fechado. Consulte el ')+index+' · '+lib,'catalog');
   const link=guideLink(top.ref+' · '+(es?'PDF original':'Original PDF')+(top.page?' · '+(es?'pág. ':'p. ')+top.page:''),top.url+(top.page?'#page='+top.page:''));
   return result(t(
    'The most recent indexed complaint reference listing **'+who+'** is **'+top.ref+'** ('+directoryRoles[top.role][0]+'). Keep in mind that 2025 complaints are still being added and some 2026 packets omit names, so missing results never mean zero later complaints.\n\n'+link+'\n\n'+index+' · '+lib,
    'La referencia de queja indexada más reciente donde figura **'+who+'** es **'+top.ref+'** ('+directoryRoles[top.role][1]+'). Recuerde que 2025 aún se está incorporando y algunos archivos de 2026 omiten nombres, así que la falta de resultados no descarta quejas posteriores.\n\n'+link+'\n\n'+index+' · '+lib
   ),'catalog');
  }
  if(roleQ.test(current)){
   const byRole=new Map();
   for(const f of rows){
    if(!byRole.has(f.role))byRole.set(f.role,[]);
    byRole.get(f.role).push(f);
   }
   const lines=[t(
    'Here is how **'+who+'** appears across **'+rows.length+' indexed '+(rows.length===1?'record':'records')+'** (always check the cited PDF page to see the exact context):',
    'Así figura **'+who+'** en **'+rows.length+(rows.length===1?' registro indexado':' registros indexados')+'** (revise siempre la página del PDF para ver el contexto exacto):'
   )];
   for(const [role,list] of byRole){
    lines.push('**'+directoryRoles[role][+es]+'** ('+list.length+') · '+list.slice(0,4).map(f=>guideLink((f.ref||'PDF')+(f.page?' · '+(es?'pág. ':'p. ')+f.page:''),f.url+(f.page?'#page='+f.page:''))).join(' · '));
   }
   lines.push(index+' · '+lib);
   return result(lines.join('\n\n'),'catalog');
  }
 }

 // Follow-up asking for the exact page with the final decision for a case discussed in the chat.
 if(last&&/\b(?:exact page|which page|show me (?:the )?page|pagina exacta)\b/.test(current)&&/\b(?:final decision|final notice|decision final|aviso final)\b/.test(current)){
  const priorCase=questions.slice(0,last).reverse().find(s=>caseReferences(s).length===1);
  if(priorCase){
   const refKey=caseReferences(priorCase)[0].key;
   const notice=noticeRows.find(n=>caseReferences(n.ref)[0]?.key===refKey);
   if(notice){
    return result(t(
     'Open **'+notice.ref+' · Final notice (p. 1)** below to see the exact final decision page ('+notice.date+'):\n\n'+guideLink(notice.ref+' · Final notice · p. 1',notice.url+'#page=1'),
     'Abra **'+notice.ref+' · Aviso final (pág. 1)** abajo para ver la página exacta con la decisión final ('+notice.date+'):\n\n'+guideLink(notice.ref+' · Aviso final · pág. 1',notice.url+'#page=1')
    ),'catalog');
   }
   const pc=publicComplaints.find(c=>caseReferences(c.ref)[0]?.key===refKey);
   if(pc&&pc.source){
    const doc=library[byId.get(pc.source[0])];
    const lbl=ccLabels[pc.stage][+es];
    const link=doc?guideLink(pc.ref+' · '+lbl+' · '+(es?'pág. ':'p. ')+pc.source[1],originalPDF(doc)+'#page='+pc.source[1]):'';
    if(pc.stage==='adjudication'&&link){
     return result(t(
      'Open the **final notice** for **'+pc.ref+'** on page **'+pc.source[1]+'** below:\n\n'+link,
      'Abra el **aviso final** de **'+pc.ref+'** en la página **'+pc.source[1]+'** abajo:\n\n'+link
     ),'catalog');
    }
    if(link){
     return result(t(
      'Vernon Watch doesn’t have a final notice PDF for **'+pc.ref+'** in this release — the latest reviewed stage here is **'+lbl+'** on page '+pc.source[1]+':\n\n'+link,
      'Vernon Watch no tiene un PDF de aviso final para **'+pc.ref+'** en esta entrega — la etapa más reciente aquí es **'+lbl+'** en la página '+pc.source[1]+':\n\n'+link
     ),'catalog');
    }
   }
   const pkt=packetDB.rows.find(p=>caseReferences(p.ref)[0]?.key===refKey);
   if(pkt){
    const pg=pkt.scan?.review||pkt.page;
    return result(t(
     'Open **'+pkt.ref+'** at page **'+pg+'** for the reviewed assessment/decision page included in the release:\n\n'+guideLink(pkt.ref+' · p. '+pg,pkt.url+(pg?'#page='+pg:'')),
     'Abra **'+pkt.ref+'** en la página **'+pg+'** para ver la evaluación o decisión incluida en esta entrega:\n\n'+guideLink(pkt.ref+' · pág. '+pg,pkt.url+(pg?'#page='+pg:''))
    ),'catalog');
   }
  }
 }

 // A request for originals after a named complaint count must preserve the
 // user's year and any qualifying words. Reconstructing it from a directory
 // name alone can silently substitute the full career or an unrelated file.
 const wantOriginal=/^(?:please |por favor )?(?:(?:can|could|may) i (?:see|read|view|open|get)|(?:can|could) you (?:show|send|give) me|(?:puedo|podria) (?:ver|leer|abrir|consultar)|(?:puede|podria) mostrarme) (?:the |el |la |los |las )?(?:originals?|originales|pdfs?|original (?:files?|records?|documents?|pdfs?)|(?:documentos?|expedientes?|pdfs?) original(?:es)?)(?: please| por favor)?$/;
 if(last&&(wantOriginal.test(current)||originals.test(current))){
  const prior=turns[last-1];
  if(/\b(?:how many|number of|cuantas|numero de)\b/.test(prior)&&/\b(?:complaints?|quejas?|denuncias?)\b/.test(prior)&&
    /\b(?:19|20)\d{2}\b/.test(prior)&&!caseReferences(questions[last-1]).length){
   // Replay only the user's complete query through the same validated routes,
   // including ambiguity and no-match responses. Never trust assistant links.
   return {questions:[questions[last-1]]};
  }
 }

 // Resolve a direct personal follow-up only when a single directory entry
 // supports the referent. Include the exact name in the existing scoped query.
 if(last&&(personal.test(current)||originals.test(current)||sustained.test(current)||comparison.test(current))){
  const base=turns.slice(0,last).reverse().find(q=>!personal.test(q)&&!originals.test(q)&&!sustained.test(q));
  const groups=base?directoryNames(base):[];
  const people=[...new Set(groups.flat())];
  if(comparison.test(current)){
   if(groups.length===2&&people.length===2)return {questions:[people.map(p=>p.name).join(' + ')]};
   return clarify(people.map(p=>p.key));
  }
  if(people.length>1)return clarify(people.map(p=>p.key));
  if(people.length===1&&people[0].full){
   const {name}=people[0];
   if(personal.test(current)){
    const complaints=/\b(?:complaints|quejas|denuncias)\b/.test(current)||/how many does/.test(current)&&/\bcomplaints\b/.test(base);
    return {questions:[(complaints?t('How many complaints against ','¿Cuántas quejas contra '):t('How many records for ','¿Cuántos registros de '))+name+'?']};
   }
   if(originals.test(current)){
    const lookup=/\b(?:complaints?|quejas?|denuncias?)\b/.test(base)?t('How many complaints against ','¿Cuántas quejas contra '):t('Show me records for ','Muestre los registros de ');
    return {questions:[lookup+name]};
   }
   if(sustained.test(current)&&/\b(?:how many|cuantas)\b/.test(current)){
    const refs=comparisonRefs.filter(r=>r.subjects.some(p=>p.name===name));
    if(refs.length)return result(dialogueComparison({people:[name],outcomes:true,individual:true},es,lib));
    return result(t('I can’t verify a sustained complaint count for ','No puedo verificar cuántas quejas se comprobaron contra ')+name+'. '+t('A mention alone does not establish a finding.','La mención por sí sola no demuestra una infracción.')+' '+index);
   }
  }
 }
 if(comparison.test(current)||!last&&(personal.test(current)||sustained.test(current)&&/\b(those|them|esas|estas)\b/.test(current)))return clarify([]);
 return {questions};
}

function dialogueLeaders(year,plural){
 const first=rankSubjects(year);
 const people=first.leaders.map(p=>p.name);
 if(plural&&people.length===1){
  const other=comparisonRefs.map(r=>({...r,subjects:r.subjects.filter(p=>p.name!==people[0])}));
  people.push(...rankSubjects(year,other).leaders.map(p=>p.name));
 }
 return people;
}

function dialogueComparison(scope,es,lib){
 const t=(en,sp)=>es?sp:en;
 const {year,outcomes,displayed}=scope;
 const group=comparisonRefs.filter(r=>!year||r.ref.slice(3,7)===year);
 const people=scope.people.length?scope.people:displayed;
 const names=new Intl.ListFormat(es?'es':'en').format(people);
 const counts=rankSubjects(year);
 const references=new Map(), sizes=[];
 function totals(records){
  const decisions=records.filter(r=>r.url||r.stage==='adjudication');
  return {final:decisions.length,sustained:decisions.filter(r=>r.code==='substantiated'||r.codes?.includes('substantiated')).length};
 }
 const table=[t('| Officer | Complaint references | Final notices | With a sustained finding |','| Agente | Referencias de quejas | Avisos finales | Con alguna acusación comprobada |'),'| --- | --- | --- | --- |'];
 for(const name of people){
  const files=new Map();
  for(const row of group){
   const subject=row.subjects.find(p=>p.name===name);
   if(!subject)continue;
   const status=publicComplaints.find(c=>c.ref===row.ref);
   const record={...row,page:subject.page,stage:status?.stage,codes:status?.codes};
   files.set(row.ref,record);
   references.set(row.ref,record);
  }
  sizes.push(files.size);
  const {final,sustained}=totals([...files.values()]);
  table.push('| '+name+' | '+(files.size||'—')+' | '+(files.size?final:'—')+' | '+(final?sustained:'—')+' |');
 }
 const period=year?t(' in ',' en ')+year:'';
 if(!references.size){
  const lines=[t('I can’t verify a named-subject complaint count','No puedo verificar una cifra de quejas contra agentes identificados')+period+
   (names?t(' for ',' para ')+names:'')+'. '+t('Missing evidence doesn’t mean zero complaints.','La falta de datos no significa que haya cero quejas.')];
  if(scope.files)lines.push(t('I found no matching original PDFs in this review.','No encontré PDF originales que coincidan en esta revisión.'));
  if(scope.compare)lines.push(t('I can’t compare these two officers for that year.','No puedo comparar a esos dos agentes para ese año.'));
  lines.push(t('Try “All years” or browse the reviewed files.','Pruebe «Todos los años» o consulte los documentos revisados.')+' '+lib);
  return lines.join('\n\n');
 }
 const records=[...references.values()], {final,sustained}=totals(records), n=references.size;
 const lines=[];
 if(scope.compare){
  const [a,b]=people;
  lines.push(!sizes.every(Boolean)?
   t('I can’t compare both officers because I lack a matching reference for one of them.','No puedo comparar a ambos agentes porque me falta una referencia para uno de ellos.'):
   t('**'+a+'** and **'+b+'** appear as subjects in **'+sizes[0]+'** and **'+sizes[1]+'** complaint references respectively'+period+'.',
    '**'+a+'** y **'+b+'** figuran como agentes señalados en **'+sizes[0]+'** y **'+sizes[1]+'** referencias de quejas, respectivamente'+period+'.'));
 }
 if(outcomes){
  lines.push(final?t('Of '+n+' distinct complaint references'+period+', '+final+' have a final notice. **'+sustained+' of '+final+'** include a substantiated finding.',
   'De '+n+' referencias distintas a quejas'+period+', '+final+' tienen aviso final. **'+sustained+' de '+final+'** incluyen una acusación comprobada.'):
   t('I can’t verify a sustained count. None of the '+n+' matching references'+period+' has a final notice in this review.','No puedo verificar la cifra de quejas comprobadas. Ninguna de las '+n+' referencias encontradas'+period+' tiene aviso final en esta revisión.'));
  if(n>final)lines.push(t('I excluded letters, recommendations and reviews from that count.','Excluí cartas, recomendaciones y revisiones de esa cifra.'));
 }else if(!scope.compare){
  const first=people[0];
  const firstCount=sizes[0];
  lines.push(t('**'+first+'** appears as a named subject in **'+firstCount+' distinct '+(firstCount===1?'complaint':'complaints')+'**'+period+'.',
   '**'+first+'** figura como agente señalado en **'+firstCount+(firstCount===1?' queja distinta':' quejas distintas')+'**'+period+'.'));
 }
 if(!scope.compare&&people.length>1&&sizes.every(v=>v===sizes[0]))
  lines.push(t('The listed officers are tied in this review.','Los agentes de la lista están empatados en esta revisión.'));
 if(scope.files)lines.push(sourceGroup(records,es));
 lines.push(table.join('\n'));
 lines.push(t('The review identified subjects in '+counts.eligible+' of '+counts.reviewed+' references'+period+'. Each reference counts once per named subject. A dash means evidence is missing.',
  'Se identificó a agentes señalados en '+counts.eligible+' de '+counts.reviewed+' referencias'+period+'. Cada referencia se cuenta una vez por agente señalado. Un guion indica que faltan datos.'));
 lines.push(t('Findings apply to cases and can differ by allegation or officer. They do not establish individual discipline.',
  'Los resultados corresponden al caso y pueden variar según la acusación o el agente. No demuestran que se haya impuesto una sanción individual.'));
 lines.push(rankCaution(es));
 if(!scope.files)lines.push(sourceGroup(records,es));
 lines.push(lib);
 return lines.join('\n\n');
}

// One insertion, deletion, substitution or adjacent transposition. A bounded
// two-pointer check avoids building an edit matrix per name on a Worker.
function dialogueOneEdit(a,b){
 if(Math.abs(a.length-b.length)>1||a===b)return false;
 let i=0;
 while(i<a.length&&a[i]===b[i])i++;
 if(a.length!==b.length)return a.length>b.length?a.slice(i+1)===b.slice(i):a.slice(i)===b.slice(i+1);
 return a.slice(i+1)===b.slice(i+1)||
  (a[i]===b[i+1]&&a[i+1]===b[i]&&a.slice(i+2)===b.slice(i+2));
}
function dialogueSpelling(raw,q){
 if(!q||q.length>160||/[^a-z ]/.test(q)||/[#/@]|\.pdf\b/i.test(raw))return;
 const words=q.split(' ');
 if(words.length>2&&!/\b(?:officer|agente|oficial|records|complaints|quejas|registros|files|documentos)\b/.test(q))return;
 const unknown=words.filter(w=>!directoryWords.has(w));
 if(!unknown.length||unknown.length>2)return;
 const fragment=unknown.join(' ');
 if(!(' '+q+' ').includes(' '+fragment+' ')||directoryIndex.has(fragment)||unknown.some(w=>w.length<3)||fragment.length<4)return;
 if(unknown.length===1&&['hello','help','thanks','joke','name','where','stop','about','news','court','policy','arrest','email','appeal','rules','safety','crime','guide','watch','rights','please','report','police','complain','foia','foil','time','today','gracias','hola','ayuda','bien'].includes(fragment))return;
 const names=new Set();
 for(const [key,people] of directoryIndex){
  if(key.includes(' ')!==fragment.includes(' ')||!dialogueOneEdit(fragment,key))continue;
  for(const person of people)if(person.full)names.add(person.name);
 }
 if(!names.size)return;
 return {names:[...names],query:(' '+q+' ').replace(' '+fragment+' ',' '+[...names][0]+' ').trim()};
}

// Keep existing filters for a request to read the sources of that search.
// Match the entire request, including the optional reference to the results.
function topicSourceFollow(q){
 return /^(?:(?:can|could|would) you |(?:can|may|could) i |let me |where can i )?(?:(?:see|read|find|check|show|share|open|view|link|bring up|send|get|give|download)(?: me)? )?(?:(?:the|those|their|a) )?(?:(?:original|source|scanned) )?(?:paperwork|scans?|documents?|files?|pages?|pdfs?(?: links?)?|links? to (?:the )?pdfs?)(?: (?:for|from|of|to) (?:(?:these|the|those|my) (?:matches|results|files)|(?:that|the same) year|(?:my |the )?(?:last|latest|previous) search))?$/.test(q)||
  /^(?:(?:me )?(?:puedes|podrias) |(?:donde )?puedo |quiero |quisiera |me )?(?:(?:ensena(?:s|r|me)?|muestra(?:s|me)?|mostrar|consultar|leer|ver|revisar|abre|abrir|comparte|compartir|descargar) )?(?:(?:el|la|los|las|un|una) )?(?:pdfs?(?: de origen| original(?:es)?)?|(?:documentos?|archivos?|paginas?) (?:original(?:es)?|fuente|escanead[ao]s?)|enlaces? al pdf|escaneos?)(?: de (?:(?:esas|esos|los|las) (?:resultados|coincidencias)|ese ano|(?:la|mi) (?:ultima|anterior) busqueda))?$/.test(q);
}
// Topic filters are reconstructed only from complete, consecutive user
// requests. Any unrelated request resets the chain. An unknown restriction
// must never silently become a broad search for the original topic.
function topicDialogue(questions){
 let state;
 for(const question of questions){
  const q=tokens(question).join(' ').replace(/^(?:please|por favor) /,'').replace(/ (?:please|por favor)$/,'')
   .replace(/^(?:can you |could you |show me |show |puedes |podrias )(?=(?:narrow|limit|restrict|filter|only|just|filtra\w*|limita\w*|solo) )/,'')
   .replace(/^(?:filter by|search|filtra(?:r)? por|buscar en) (?=\d{4}\b)/,'');
  const current=topicRequest(q);
  if(current.index>=0){
   state={...current,indices:current.indices||[current.index]};
   continue;
  }
  if(!state||state.index<0||current.ref||current.ambiguous){state=current;continue}
  // Year-only instructions replace just the file-year filter. Match the
  // whole utterance so names, additional years and case IDs cannot vanish.
  const year=q.match(/^(?:(?:and|but|now|how about|what about|what if|same(?: search| thing| query| filter| topic| results)?|repeat(?: that| the search| the query)?|try|in|from|for|only|just|show me|those|the ones|during|the year|instead|y|pero|ahora|que tal|que hay|en|de|del|para|solo|solamente|unicamente|durante|el ano|lo mismo|mejor|en cambio|las|los|muestrame|igual) )*(\d{4})(?: instead| only| en cambio| mejor| solamente)?$/)||
   q.match(/^(?:(?:and|now) )?(?:(?:could you|can you|would you) )?(?:(?:check|search|look at|try|run|show|filter)(?: the same (?:query|search|filter)| again)?|(?:do you see|are there|did you find|do you have) (?:any|any records|any matches|any files|any results))(?: only| just)?(?: in| from| for| by)? (?:the year )?(\d{4})(?: instead| only| too)?$/)||
   q.match(/^(?:(?:y|pero|ahora) )?(?:(?:puedes|podrias) )?(?:(?:repite |haz |prueba )?(?:la misma (?:busqueda|consulta)|el mismo (?:tema|filtro))|(?:prueba|intenta|muestra|busca|revisa|consulta|comprueba|probar|intentar|mostrar|buscar|revisar|consultar|comprobar)(?: solo| solamente| unicamente)?|(?:hay|ves|encontraste|tienes) (?:alguno|alguna|algunos|algunas|algun resultado|algun archivo|coincidencias|resultados))(?: en| por| para| de| del)? (?:el ano )?(\d{4})(?: en cambio| mejor| solamente)?$/);
  if(year){state.archiveYear=year[1];continue}
  if(/^(?:all years|any year|remove (?:the )?year filter|todos los anos|sin filtro de ano)$/.test(q)){state.archiveYear=undefined;continue}
  if(topicSourceFollow(q))continue;
  if(/^(?:(?:show|give|send|open|list|can i get|can you show|please|me|the|their|those|muestra|muestrame|dame|ver|abre|los|las|sus|esos|esas|original) )*(?:pdfs?|sources?|originals?|links?|documents?|fuentes?|originales?|enlaces?|documentos?)(?: originales?)?$/.test(q))continue;
  const filter=q.match(/^(?:(?:and|but|y|pero) )?(?:(?:narrow|limit|restrict|filter)(?: it| that| those| these| the results)? (?:down )?(?:to|by)|just|only|of those|among those|which of (?:those|these)|what about|how about|also|with|and|que tal|y que hay de|filtra(?:r|los|las)?(?: por| a)?|limita(?:r|los|las)? a|solo|solamente|unicamente|de esas|de esos|cuales de (?:estas|esas|esos)|tambien|con|y) (.+)$/);
  if(!filter){state=current;continue}
  const clause=filter[1].replace(/^(?:the |los |las )?(?:(?:ones|those|cases|documents|complaints|records|files|pages|casos|documentos|quejas|expedientes|paginas) )?(?:(?:that|which|que) )?(?:also |tambien )?(?:(?:involving|involve|mention|mentions|mentioning|include|with|about|mencionan|mencionen|incluyen|con|sobre|de) )?(?:a |an |the |el |la |los |las )?/,'');
  const change=/^(?:what about|how about|que tal|y que hay de) /.test(q)||/ instead$/.test(q);
  const next=topicRequest('which files mention '+clause.replace(/ instead$/,''));
  if(next.index<0){
   // A new, self-contained question about a different subject should use its
   // own handler. Unsupported narrowing cannot fall back to arbitrary links.
   state=next.ambiguous||/^(?:(?:and|but|y|pero) )?(?:narrow|limit|restrict|filter|just|only|of those|among those|which of|with|filtra\w*|limita\w*|solo|solamente|unicamente|de esas|de esos|cuales de|con)\b/.test(q)?
    {index:-1,clarify:true}:current;
   continue;
  }
  const indices=[...new Set([...(change?[]:state.indices),...(next.indices||[next.index])])];
  state={index:indices[0],indices,archiveYear:next.archiveYear||state.archiveYear};
 }
 return state||{index:-1};
}
