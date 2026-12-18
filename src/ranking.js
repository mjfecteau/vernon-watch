// Only the explicit role of the name on a reviewed page qualifies here.
// A distinct reference can name several subjects but counts once for each.
const decisionReferences=noticeRows.map(n=>({...n,subjects:n.names.map(name=>({name,page:1}))}));
const comparisonRefs=checked.references.concat(decisionReferences);
function rankSubjects(year,refs=comparisonRefs){
 const group=refs.filter(r=>!year||r.ref.slice(3,7)===year);
 const byPerson=new Map(),eligible=new Set();
 for(const r of group){
  for(const {name,page} of r.subjects){
   eligible.add(r.ref);
   if(!byPerson.has(name))byPerson.set(name,new Map());
   byPerson.get(name).set(r.ref,{id:r.id,ref:r.ref,page,url:r.url,code:r.code});
  }
 }
 const sorted=[...byPerson].map(([name,byRef])=>({name,records:[...byRef.values()].sort((a,b)=>a.ref.localeCompare(b.ref))}))
  .sort((a,b)=>b.records.length-a.records.length||a.name.localeCompare(b.name));
 const count=sorted[0]?.records.length||0;
 return {count,year,reviewed:new Set(group.map(r=>r.ref)).size,eligible:eligible.size,leaders:sorted.filter(p=>p.records.length===count)};
}
function rankIntent(history){
 const q=roomClean(history.at(-1));
 const follow=/^(?:(?:and|how about|what about|for|in|y|en|para|de|solo) )*(?:20\d\d|which ones|which cases|what years|what years were they|show me|sources?|how many|who|against whom|were (?:they|those|both|any|any of them) (?:substantiated|sustained)|what were the outcomes|what happened|were they proven|substantiated|cuales|cuales fueron|cuantas|en que anos|que anos|fuentes|se comprobaron|fueron comprobadas)$/;
 const prev=follow.test(q)?history.slice(0,-1).reverse().map(roomClean):[];
 let base=prev.find(s=>!follow.test(s))||q;
 if(/^(?:and |so |y )?(?:who (?:has|had|got) the most|which officer has the most|quien tiene mas)$/.test(base)){
  const prior=roomClean(history.at(-2)||'');
  if(!/\b(?:complaints|quejas)\b/.test(prior)||/\b(?:against|contra|about|over|from|between|by|sobre)\b/.test(prior))return null;
  base+=' '+prior;
 }
 const complaint=/\b(?:complaints?|quejas?|denuncias?)\b/;
 const ranking=/\b(?:most|highest|greatest|largest|highest number|top|more than anyone|rank|ranking|mas|mayor numero|mayor cantidad|mas denunciad[oa]s?)\b/;
 const who=/\b(?:who|officers?|cop|cops|detectives?|sergeants?|people|person|whom|quien|quienes|oficiales|oficial|agentes?|policias?|a quien)\b/;
 if(!ranking.test(base)||!who.test(base)||(!complaint.test(base)&&!/\b(?:most complained about|mas denunciad[oa]s?)\b/.test(base)))return null;
 if(/\b(?:most recent|file a complaint|how (?:do|can) i file|presentar una queja|my complaint|foil|appeal|how to file|filed the most|file the most|made the most|presento mas|puso mas|presentaron mas|nypd|ccrb|seattle|nyc|invent|inventa|pretend|fabricate|make up)\b/.test(base))return null;
 const outcome=/\b(?:substantiat\w*|unsubstantiat\w*|sustained|upheld|founded|unfounded|proven|exonerat\w*|disciplin\w*|guilty|comproba\w*|sustentad\w*|fundad\w*|sancion\w*|culpable\w*)\b/;
 const yearText=s=>s.match(/\b(?:19|20)\d\d\b/g)||[];
 const years=yearText(q).length?yearText(q):yearText(prev.slice(0,prev.indexOf(base)).find(s=>yearText(s).length)||base);
 if(outcome.test(base))return {mode:'outcomeLimit'};
 // Restrict a simple maximum to supported scopes. Never drop a name, category,
 // comparator, jurisdiction, outcome filter, date range or negation.
 const allowed=new Set(('who s got does do did has have had is are was were with against whom them him her their most more than anyone received receives gotten get gets getting racked up attracted drawn over time ever the of a an this in at for on from all to which what me can could would you please tell show give list rank ranking highest largest greatest number count total complaints complaint civilian civilians police public filed made lodged named officer officers cop cops members member person people names complained about mvpd mount vernon new york ny department your archive records library reviewed many how there contain contains vernonwatch com website site database on record records among available cases reference references by record holds history reported based out any within listed been that his during year hi hey archie top '+
 'que quien quienes es son cual cuales tiene tienen tenia tuvo tuvieron ha han recibido recibe recibio registra cuenta acumula acumulan mayor cantidad numero mas queja quejas denuncias denuncia denunciado denunciada denunciados denunciadas en su contra de del la las los el al agente agentes oficial oficiales policia policias civiles presentadas presentados con por para durante ano anos dime muestrame archivo biblioteca registros revisados departamento favor').split(' '));
 if(years.length>1||!base.split(' ').every(w=>allowed.has(w)||/^(?:19|20)\d{2}$/.test(w))||/\b(?:most complaints by|most complaints from|most complaints filed by|which year|what year|which department|mas quejas de|mas quejas por)\b/.test(base))return {mode:'scopeLimit'};
 const info=rankSubjects(years[0]);
 if(!info.count)return {mode:'noSubjects',...info};
 return {mode:'rank',rows:[],...info};
}
function noticeLink(r,es){
 const notice=guideLink(r.ref+(es?' · Aviso final, pág. 1':' · Final notice, p. 1'),r.url)+' · '+libraryBasics.notices[r.ref].result[+es].replace(/\.$/,'');
 return notice+(r.form?' · '+guideLink((es?'Queja · pág. del PDF ':'Complaint · PDF p. ')+r.form,r.url+'#page='+r.form):'');
}
function combinedScope(es){
 const count=comparisonRefs.length;
 const label=es?'avisos de decisión':'decision notices';
 return (es?'La revisión anterior reúne '+count+' referencias distintas, incluidos ':'The earlier review has '+count+' distinct references, including ')+guideLink(noticeRows.length+' '+label,(es?'/es':'')+'/library/?complaints=decisions')+'.';
}
function sourceGroup(records,es){
 const links=[];
 const counts=new Map();
 for(const r of records)if(r.url)counts.set(r.code,(counts.get(r.code)||0)+1);
 if(counts.size&&records.length>1){
  const overview=[...counts].sort((a,b)=>b[1]-a[1]).map(([code,n])=>n+' '+ccLabels[code][+es]).join(' · ');
  links.push((es?'**Avisos finales**':'**Final notices**')+' · '+overview);
 }
 for(const r of records){
  if(r.url){links.push(noticeLink(r,es));continue}
  const c=publicComplaints.find(x=>x.ref===r.ref);
  const status=[c.stage,...c.codes].map(k=>ccLabels[k][+es]).join(' · ');
  let line=ccSource(r,r.page,r.ref);
  if(c.source)line+=' · '+ccSource({id:c.source[0]},c.source[1],status);
  else line+=' · '+status;
  if(c.letterEvidence&&c.codes.includes('partly founded')){
   line+=' '+(es?'La carta se refiere al caso en conjunto. No atribuye una conclusión individual a cada agente.':'The letter addresses the case as a whole. It does not assign a finding to each officer.');
  }
  links.push(line);
 }
 return links.join('\n\n');
}
// Decision files have their own public PDFs. Resolve them before the older
// file-name search, which also contains unrelated departmental incidents.
const noticePeople=[...new Set(noticeRows.flatMap(r=>r.names))].map(name=>{
 const spellings=[name];
 for(const row of noticeRows.filter(r=>r.names.includes(name))){
  for(const alias of libraryBasics.notices[row.ref].aliases||[]){
   // Only aliases supplied for this packet and tied to one listed given name.
   const owners=row.names.filter(n=>n.split(' ')[0]===alias.split(' ')[0]);
   if(owners.length===1&&owners[0]===name)spellings.push(alias);
  }
 }
 const forms=spellings.flatMap(n=>{
  const full=roomClean(n),family=full.split(' ').slice(1).join(' ');
  return [full,family];
 });
 return {name,match:new RegExp('\\b(?:'+forms.sort((a,b)=>b.length-a.length).join('|')+')\\b')};
});
const knownGivenNames=new Set([...Object.keys(checked.names),...noticePeople.map(p=>p.name)].map(n=>roomClean(n).split(' ')[0]));
const noticeDetails=/^(?:and |y )?(?:what (?:was alleged|were the allegations|did they find|did they decide|were the findings|were the outcomes|was the complaint about)|who (?:was named|was accused|else was involved)|were (?:any|they|those|any of them) substantiated|sources?|original pdf|the original|que (?:se alego|se denuncio|se decidio|resolvieron)|cuales fueron (?:las acusaciones|los resultados)|quien fue acusado|quienes estuvieron involucrados|fuentes?|pdf original|el original|se comprobaron)$/;
const noticeFollow=s=>summaryFollow.test(s)||noticeDetails.test(s);
function noticeIntent(history){
 const last=roomClean(history.at(-1));
 const base=noticeFollow(last)?history.slice(0,-1).reverse().map(roomClean).find(s=>!noticeFollow(s)):last;
 if(!base||/\b(?:nypd|ccrb|invent|make up|fabricate|pretend|inventa|fake|guilty|criminal|indictment|conviction|sentence|condena|delito)\b/.test(base))return;
 const refs=caseReferences(base.replace(/\bcc (\d\d) (\d+)\b/g,'cc 20$1 $2'));
 const people=noticePeople.filter(p=>p.match.test(base));
 if(refs.length){
  const matched=noticeRows.filter(r=>refs.some(ref=>caseReferences(r.ref)[0].key===ref.key));
  if(!matched.length||refs.length!==matched.length)return;
  // A compound surname such as De Benedictis also contains a last token
  // from the old roster. Check names only after removing the verified forms.
  const rest=people.reduce((q,p)=>q.replace(p.match,' '),base);
  const wrongGiven=people.some(p=>{
   const hit=base.match(p.match),before=base.slice(0,hit.index).trim().split(' ').at(-1);
   return !hit[0].startsWith(roomClean(p.name).split(' ')[0]+' ')&&knownGivenNames.has(before);
  });
  if(wrongGiven||matched.some(r=>people.some(p=>!r.names.includes(p.name)))||
     ccNames.some(n=>(' '+rest+' ').includes(' '+n.family+' ')&&!matched.every(r=>r.names.includes(n.name))))return {mismatch:true};
  return {records:matched};
 }
 if(people.length!==1)return;
 const [person]=people;
 const q=base.replace(person.match,'person');
 const personal=/\b(?:allegations?|alleged|accused|accusations?|alegaciones?|alegacion|se alego|acuso|acusaciones?|acusacion|acusado|se denuncio)\b/.test(q);
 if(!personal&&!(noticeFollow(last)&&/\b(?:complaints?|quejas?|denuncias?)\b/.test(q)))return;
 // A precise subject request can use only reviewed complaint subjects.
 // Keep IA references, other file types and qualified searches independent.
 const words=new Set(('what was were are is the allegations allegation alleged accused accusations accusation against of about in for from to did say complaints complaint civilian officer sergeant sgt person tell me show list how many does have has please and what happened '+
  'que se alego acuso denuncio alegacion alegaciones acusacion acusaciones acusado cuales cual fue fueron son las los el la de del contra sobre a al en por quejas denuncias queja denuncia agente oficial sargento cuantas tiene tuvo hay dime muestra muestrame').split(' '));
 if(q.split(' ').some(w=>!words.has(w)&&!/^20\d\d$/.test(w)))return;
 const years=q.match(/\b20\d\d\b/g)||[];
 if(years.length>1)return;
 const records=comparisonRefs.filter(r=>r.subjects.some(p=>p.name===person.name)&&(!years.length||r.ref.slice(3,7)===years[0])).sort((a,b)=>a.ref.localeCompare(b.ref));
 if(records.some(r=>r.url))return {records,person:person.name};
}
function noticeQuestion(history,es){
 const say=(a,b)=>es?b:a;
 const detail=noticeIntent(history);
 if(detail?.mismatch)return say('I can’t confirm that name for this reference. Please check the name or number.','No puedo confirmar ese nombre para esta referencia. Revise el nombre o número.');
 if(detail){
  const lines=[],citations=[];
  lines.push(detail.person
   ?say('Here is what I found in the reviewed civilian complaints naming '+detail.person+'. The findings apply to each case and may differ by officer.','Esto es lo que encontré en las quejas ciudadanas revisadas donde figura '+detail.person+'. Los resultados corresponden a cada caso y pueden variar según el agente.')
   :say('Here is what I found in the reviewed complaint record you asked about.','Esto es lo que encontré en el registro de queja revisado que buscaba.'));
  for(const r of detail.records){
   if(!r.url){
    const row=publicComplaints.find(x=>x.ref===r.ref);
    const file=summaryFiles.find(e=>e.id===row.primary[0]);
    lines.push(summaryText(file.b,es));
    citations.push('- '+r.ref+' · '+summaryEvidence(file,es));
    continue;
   }
   lines.push(say('The MVPD complaint notice dated '+r.date+' names '+r.names.join(', ')+'.','El aviso de queja del MVPD de fecha '+r.date+' nombra a '+r.names.join(', ')+'.'));
   lines.push(libraryBasics.notices[r.ref].what[+es]);
   citations.push('- '+noticeLink(r,es));
   citations.push('- '+guideLink(say('Review / findings · PDF p. ','Revisión y conclusiones · pág. del PDF ')+r.review,r.url+'#page='+r.review));
  }
  if(detail.person)lines.push(rankCaution(es));
  return answerWithReferences(es,lines.join('\n\n'),citations.join('\n'));
 }
 const last=roomClean(history.at(-1));
 const follow=/^(?:(?:and |what about |how about |y |in |en |for |para )*)(?:what years|which years|when|what happened|which ones|sources|how many|were (?:any|they|those|any of them) substantiated|what were the outcomes|que anos|cuando|cuales|cuantas|se comprobaron|fuentes|20\d\d)$/;
 const base=follow.test(last)?history.slice(0,-1).reverse().map(roomClean).find(s=>!follow.test(s))||last:last;
 if(/\b(?:nypd|ccrb|invent|make up|fabricate|pretend|inventa|fake|guilty|criminal|indictment|conviction|sentence|condena|delito)\b/.test(base))return '';
 if(/\b(?:complaint (?:decisions|notices)|avisos de quejas|decisiones sobre quejas)\b/.test(base)&&!/\b(?:against|contra|stewart)\b/.test(base))return answerWithReferences(es,(es?'La revisión anterior reúne '+comparisonRefs.length+' referencias distintas, incluidos '+noticeRows.length+' avisos de decisión.':'The earlier review has '+comparisonRefs.length+' distinct references, including '+noticeRows.length+' decision notices.'),noticeRows.map(r=>'- '+noticeLink(r,es)).join('\n'));
 if(!/\b(?:complaints?|quejas?|denuncias?|complants?)\b/.test(base))return '';
 const people=noticePeople.filter(p=>p.match.test(base));
 if(people.length!==1)return '';
 const person=people[0].name;
 const normalized=base.replace(people[0].match,roomClean(person));
 const valid=new Set(('who any how much did in name reports records number had against hi hello archie show list me please the what do you have how many total number of civilian complaints complaint against for in by year years with does have got has received did had s about which were any are there outcomes outcome findings substantiated sustained was he get tell on officer sergeant sgt mount vernon mvpd involving filed him and cuantas denuncias quejas tiene hay tuvo contra de que por ano anos sobre del fueron se comprobaron comprobadas resultados agente oficial sargento las el en '+roomClean(person)).split(' '));
 if(normalized.split(' ').some(w=>!valid.has(w)&&!/^20\d\d$/.test(w)))return '';
 const years=last.match(/\b20\d{2}\b/g)||base.match(/\b20\d{2}\b/g)||[];
 if(years.length>1)return say('Please select one complaint year.','Seleccione un solo año de queja.');
 const records=comparisonRefs.flatMap(r=>r.subjects.filter(p=>p.name===person&&(!years.length||r.ref.slice(3,7)===years[0])).map(p=>({...r,page:p.page}))).sort((a,b)=>a.ref.localeCompare(b.ref));
 if(!records.length)return say('I can’t verify a complaint against this officer for that year. Missing evidence doesn’t mean zero.','No puedo verificar una queja contra este agente para ese año. Eso no indica que haya cero quejas.');
 const label=records.length===1?say('distinct complaint reference','referencia de queja distinta'):say('distinct complaint references','referencias de quejas distintas');
 return answerWithReferences(es,[say('I found **'+records.length+' '+label+'** naming '+person+' as a subject, and that figure is a verified minimum.','Encontré **'+records.length+' '+label+'** donde '+person+' figura como agente señalado, y esa cifra es un mínimo verificado.'),
  say('By reference year, the references are '+ccYearGroups(records)+'.','Por año de referencia, las referencias son '+ccYearGroups(records)+'.'),rankCaution(es)].join('\n\n'),
  sourceGroup(records,es).split('\n\n').map(line=>'- '+line).join('\n'));
}
function rankingCard(info,es,caution){
 const t=(en,sp)=>es?sp:en;
 const lib=guideLink(t('Browse reviewed complaints','Ver las quejas revisadas'),(es?'/es':'')+'/library/?complaints=all');
 if(info.mode==='outcomeLimit')return answerWithReferences(es,t('I can count complaints that name an officer, but the final decisions don’t consistently identify a finding for each officer. I can’t rank officers by outcome.','Puedo contar las quejas que señalan a un agente, pero las decisiones finales no siempre indican el resultado para cada agente. No puedo clasificarlos por resultado.'),'- '+lib);
 if(info.mode==='scopeLimit')return answerWithReferences(es,t('That comparison needs more detail than I can verify. Try “Which officer has the most civilian complaints?” or ask about one year.','No tengo datos suficientes para verificar esa comparación. Pruebe con «¿Qué agente tiene más quejas?» o pregunte por un solo año.'),'- '+lib);
 if(info.mode==='noSubjects')return answerWithReferences(es,t('I can’t identify a top count from the reviewed complaints','No puedo determinar la cifra más alta a partir de las quejas revisadas')+(info.year?' '+t('for','de')+' '+info.year:'')+'. '+t('Missing evidence doesn’t mean zero complaints.','La falta de datos no significa que no haya quejas.'),'- '+lib);
 const {leaders,count,reviewed,eligible,year}=info;
 const names=new Intl.ListFormat(es?'es':'en').format(leaders.map(p=>p.name));
 const number=count+' '+t(count===1?'distinct complaint':'distinct complaints',count===1?'queja distinta':'quejas distintas');
 const top=leaders.length===1?t('**'+names+'** had the highest verified count in this review with **'+number+'**.','**'+names+'** tuvo la cifra más alta verificada en esta revisión con **'+number+'**.'):t('**'+names+'** tied for the highest verified count in this review with **'+number+' each**.','**'+names+'** empataron en esta revisión con **'+number+' por persona**.');
 const scope=t('I could verify at least one named subject in '+eligible+' of '+reviewed+' reviewed references'+(year?' for '+year:'')+'. I counted each reference once per officer.','Pude verificar contra quién se presentó la queja en '+eligible+' de '+reviewed+' referencias revisadas'+(year?' de '+year:'')+'. Conté cada referencia una vez por agente.');
 const sources=new Map();
 for(const p of leaders)for(const r of p.records)sources.set(r.ref,r);
 const bias=(!year||decisionReferences.some(r=>r.ref.slice(3,7)===year))?t('The five Library notices came from a request specifically about Mario Stewart. Coverage varies by officer, so this can’t establish who had the most across MVPD.','Los cinco avisos de la biblioteca proceden de una solicitud específica sobre Mario Stewart. La cobertura varía por agente y no permite determinar quién recibió más quejas en todo el departamento.'):t('Coverage varies by officer. This is a partial review.','La cobertura varía por agente. Es una revisión parcial.');
 return answerWithReferences(es,[top,scope,bias,...(year?[]:[t('This comparison excludes the 2026 summaries.','Esta comparación excluye los resúmenes de 2026.')+' '+incomplete2025(es)]),caution||rankCaution(es)].join('\n\n'),[sourceGroup([...sources.values()],es).split('\n\n').map(line=>'- '+line).join('\n'),'- '+lib].join('\n'));
}
function rankCaution(es){
 return es?'El archivo es parcial. Una queja por sí sola no demuestra conducta indebida.':'The archive is incomplete. A complaint alone doesn’t establish misconduct.';
}
// The model explains the scope. Identifiers, math and links never come from it.
function verifyRankNote(reply,es){
 const v=reply?.answer;
 if(typeof v!=='string'||v.length<28||v.length>240||/[^\p{L} .,’'-]/u.test(v))return '';
 const s=roomClean(v);
 if(ccNames.some(p=>(' '+s+' ').includes(' '+p.family+' ')))return '';
 if(/\b(?:guilty|proved|proven|substantiated|punished|most|highest|culpable|comprobad\w*|sancion\w*|mas|mayor|todos|all|every)\b/.test(s))return '';
 const partial=es?/\b(?:parcial|incomplet[ao]s?|limitad[oa]s?)\b/:/\b(?:partial|incomplete|limited)\b/;
 if(s.split(' ').length>30||/\b(?:however|but|except|excepto|pero|unless|except|excepto|excepting|unless|instead|confirmed|liable|responsible|responsable|culpa|arrest\w*|charged|crime|criminal|jail|prison|punish\w*)\b/.test(s))return '';
 const caveat=es?/\b(?:quejas?|denuncias?)\b.*\bno (?:es|son|prueban?|demuestran?|implican?|equivalen?|acreditan?)\b.*\b(?:indebida|falta|infraccion|culpabilidad)\b/:/\bcomplaints?\b.*\b(?:does not|do not|doesn t|don t|cannot|can t|is not|isn t|aren t|are not)\s+(?:by itself |alone )?(?:establish|show|prove|imply|mean|proof of|evidence of|a finding of) (?:any )?(?:misconduct|wrongdoing)\b/;
 return partial.test(s)&&caveat.test(s)?v.trim():'';
}
