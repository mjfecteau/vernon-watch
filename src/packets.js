// Count entries by edition. The city memo, source aliases and secondary
// copies are excluded from the 2026 packet and earlier catalogue totals.
function archiveTotals(es){
 const originals=stats.documents,notices=noticeRows.length,packets=packetDB.rows.length;
 const earlier=originals+notices,total=earlier+packets;
 const decisions=guideLink(notices+(es?' avisos de decisión':' decision notices'),(es?'/es':'')+'/library/?complaints=decisions');
 return es
  ?'Hay **'+total+' entradas** en el catálogo completo. El catálogo anterior reúne **'+earlier+' documentos** ('+originals+' PDF originales y '+decisions+'). Se suman '+packets+' expedientes de 2026. Una misma queja puede aparecer en varios documentos.'
  :'The full catalog has **'+total+' entries**. The earlier catalog has **'+earlier+' documents** ('+originals+' original PDFs and '+decisions+'). The 2026 release adds '+packets+' packets. One complaint can span several files.';
}
function archiveLocations(es){
 const files=complaintFileIds.size,dept=stats.documents-files;
 return es?'La [Biblioteca de quejas](/es/library/) reúne '+files+' PDF relacionados con quejas y '+noticeRows.length+' avisos de decisión. La [Sala de lectura](/es/records-room/department/) incluye los otros '+dept+' expedientes del departamento.':'The [Complaint Library](/library/) has '+files+' complaint-related PDFs and '+noticeRows.length+' decision notices. The [Reading Room](/records-room/department/) includes the other '+dept+' department files.';
}
// Only the text approved for the public Library is available to this route.
const packetLink=(es,target='2026')=>(es?'/es':'')+(['jurisdiction','referral'].includes(complaintHeadings[target]?.role)?'/records-room/#':'/library/?complaints=')+target;
const packetSupported=packetDB.rows.filter(r=>r.group==='S');
const packetOther=packetDB.rows.filter(r=>r.group==='O').length;
const packetUnclear=packetDB.rows.filter(r=>r.group==='U').length;
const inReadingRoom=r=>['jurisdiction','referral'].includes(complaintHeadings[r.ref]?.role);
const packetRoomRows=packetDB.rows.filter(inReadingRoom);
function packetScope(es){
 const n=packetDB.rows.length-packetRoomRows.length;
 return guideLink(n+(es?' en la Biblioteca':' in the Library'),packetLink(es))+' · '+guideLink(packetRoomRows.length+(es?' en la Sala de lectura':' in the Reading Room'),(es?'/es':'')+'/records-room/#other-complaints');
}
function incomplete2025(es){
 return es?'Seguimos incorporando las quejas ciudadanas de 2025. Los recuentos de ese año están incompletos.':'We’re still adding 2025 civilian complaints. Counts for that year are incomplete.';
}
function packetShort(es){
 const n=packetDB.rows.length;
 const a=es?n+' resúmenes provisionales de 2026':n+' provisional 2026 summaries';
 const memo=guideLink(es?'memorando común':'shared memo',packetDB.memo.url);
 return (es?'La publicación de octubre incluye '+a+' y las páginas originales entregadas por la Ciudad. Algunos anexos se omiten y pueden aparecer datos personales. '+packetScope(es)+'. El '+memo+' se cuenta aparte.':'The October release includes '+a+' and scans as the City supplied them. Some attachments are omitted and personal details may be visible. '+packetScope(es)+'. The '+memo+' is separate.')+'\n\n'+incomplete2025(es);
}
function packetTotals(es,show){
 const n=packetDB.rows.length,s=packetSupported.length;
 const lines=es?[
  'Revisé **'+n+' expedientes provisionales** del lote de octubre de 2026.',
  '**'+s+'** contienen al menos una evaluación o recomendación que considera fundada alguna alegación. Hay resultados parciales y desacuerdos.',
  '**'+packetOther+'** solo muestran otros resultados. En **'+packetUnclear+'** no pude verificar una decisión.',
  'No hay un total anual definitivo. Una recomendación por sí sola no confirma una sanción.'
 ]:[
  'I reviewed **'+n+' provisional complaint packets** in the October 2026 release.',
  '**'+s+'** contain at least one substantiated assessment or recommendation, including mixed and disputed reviews.',
  '**'+packetOther+'** show only other findings. In **'+packetUnclear+'** I couldn’t verify an outcome.',
  'These records don’t establish a final annual total or prove that discipline was imposed.'
 ];
 if(show)lines.push(packetSupported.map(r=>guideLink(r.ref,packetLink(es,r.ref))).join(' · '));
 lines.push(guideLink(es?'Ver los '+s+' expedientes':'See the '+s+' packets',packetLink(es)+'&group=S')+' · '+packetScope(es)+' · '+guideLink(es?'Memorando aparte':'Separate memo',packetDB.memo.url));
 return lines.join('\n\n');
}
// Derive a subset from reviewed outcomes only. A packet can mention several
// findings, including an earlier recommendation that differs from a later review.
const packetFindings=[
 {key:'O',ask:/\b(?:other findings|other outcomes|otros resultados|otras conclusiones)\b/,match:r=>r.group==='O'},
 {key:'U',ask:/\b(?:(?:no|without|missing|unknown|unclear|unverified|undetermined|no verified) (?:final |verified )?(?:outcomes?|findings?|decisions?|results?)|(?:outcomes?|findings?|decisions?|results?) (?:are |were |is )?(?:unknown|unclear|unverified|missing)|sin (?:un )?(?:resultados?|decision|resolucion|dictamen)|resultado sin verificar|no tienen (?:resultado|decision))\b/,match:r=>r.group==='U'},
 {key:'unsubstantiated',ask:/\b(?:unsubstantiated|not substantiated|weren t substantiated|not sustained|no (?:se )?(?:comprobaron|comprobo|sustentaron|comprobad[oa]s?|fundadas?|sustentadas?))\b/,match:r=>/\bunsubstantiated\b/i.test(r.result[0]),label:['unsubstantiated','no comprobada']},
 {key:'unfounded',ask:/\b(?:unfounded|infundadas?|sin fundamento)\b/,match:r=>/\bunfounded\b/i.test(r.result[0]),label:['unfounded','infundada']},
 {key:'exonerated',ask:/\b(?:exonerated|exonerations?|exonerad[oa]s?|exoneracion(?:es)?)\b/,match:r=>/\bexonerat(?:ed|ion)\b/i.test(r.result[0]),label:['exoneration','exoneración']},
 {key:'S',ask:/\b(?:substantiation|substantiated|sustained|comprobad[oa]s?|fundadas?|se comprobo|se comprobaron|se confirmaron|sustentadas?)\b/,match:r=>r.group==='S'}
];
function packetFilter(q){return packetFindings.find(f=>f.ask.test(q))}
const packetShortId=/^(?:(?:and|what about|how about|what happened in|complaint|case|queja|y|caso|cc|que paso en) )*(\d{1,3})([a-z]?)$/;
// Keep the number and its evidence on the same record. A badge on a form
// can be the only identification there, even if another file lists a name.
function packetNumbers(label){
 const entries=[];
 for(const text of label.names){
  const match=text.match(/#(\d+)$/);
  if(match)entries.push({number:match[1],name:text.slice(0,match.index).trim(),kind:'form'});
 }
 for(const [name,number,page] of recordBadges[label.ref]||[]){
  const role=label.staff?.find(([staff])=>staff===name)?.[1];
  entries.push({name,number,page,role,kind:'indexed'});
 }
 for(const [name,number,page] of label.badges||[])entries.push({name,number,page,kind:'reported'});
 if(label.ref==='CC-2026-051'){
  for(const [name,role,page] of label.staff){
   const m=name.match(/^(.*) #(\d+)$/);
   if(role==='involved'&&m)entries.push({name:m[1],number:m[2],page,kind:'report'});
  }
 }
 return entries;
}
const packetNumberIndex=packetDB.rows.map(row=>({row,entries:packetNumbers(complaintHeadings[row.ref])}));
function packetNumberMatches(input){
 const q=roomClean(input);
 // A name and number must appear together in the same verified pairing.
 const pair=q.match(/^(?:(?:who is|show me|quien es|muestrame) )?(?:(?:officer|agente|oficial) )?([a-z]+(?: [a-z]+){0,3}?) (?:(?:badge|shield|placa|numero|number) )*(\d{4})$/);
 if(pair&&!/\b(?:cc|case|caso|year|ano|complaint|queja|packet|expediente)\b/.test(pair[1])){
  const hits=packetNumberIndex.flatMap(({row,entries})=>entries.filter(e=>
   e.name&&e.number===pair[2]&&[roomClean(e.name),roomClean(filing(e.name)[0])].includes(pair[1])
  ).map(entry=>({row,entry})));
  if(hits.length)return hits;
 }
 const match=q.match(/^(?:(?:who is|who has|whose|which officer has|quien es|quien tiene|de quien es|que agente tiene|show me|muestrame) )?(?:(?:the|el|la|de|officer|agente|badge|shield|number|placa|numero|edwin|jimenez|id|personnel|report) )*(\d{1,8})(?: ?(bj|bk))?$/);
 if(!match)return [];
 const [,digits,initials]=match;
 if(initials&&digits+initials!=='5560bj'&&digits+initials!=='6619bk')return [];
 const marked=/#\s*\d/.test(input)||/\b(?:badge|shield|placa|id)\b/.test(q);
 if(!marked&&(digits.length!==4||/^(?:19|20)/.test(digits)))return [];
 const jimenez=/\b(?:edwin|jimenez)\b/.test(q);
 return packetNumberIndex.flatMap(({row,entries})=>entries
  .filter(e=>Number(e.number)===Number(digits)&&(!jimenez||e.name==='Edwin Jimenez'))
  .map(entry=>({row,entry})));
}
// Treat a short reference as a packet only when the year or case format is clear.
// Keep older CC, IA, file names, shield numbers and plain counts out of this path.
function packetQueryText(input){
 const q=roomClean(input).replace(/\bcc2026(?=\d|\b)/g,'cc 2026').replace(/\bcc 26 (?=\d{1,3}[a-z]?\b)/g,'cc 2026 ').replace(/\b2026(\d{1,3}[a-z]?)\b/g,'2026 $1').replace(/\b(0?23) ([a-z])\b/g,'$1$2')
  .replace(/\b2026 (?:complaint|case|packet|queja|caso|expediente|denuncia|cc) (?:number |numero )?(\d{1,3}[a-z]?)\b/g,'2026 $1')
  .replace(/\b2026 (\d{1,3}[a-z]?) (and|or|vs|versus|y|o) (0?\d{1,2}[a-z]?)\b/g,'2026 $1 $2 2026 $3');
 if(/\b(?:policy|order|procedure|procedimiento|politica|orden|manual|section|seccion)\b/.test(q))return q;
 const matches=packetNumberMatches(input);
 const primary=matches.filter(m=>m.entry.kind==='form');
 const hit=primary.length===1?primary[0]:matches.length===1?matches[0]:null;
 if(hit)return 'cc 2026 '+hit.row.id.toLowerCase()+' badge';
 if(/\b(?:19|20)\d{2}\b|\b(?:ia|uof|mv|vw|93) \d|\bcc \d{2} \d/.test(q))return q;
 if(/^(?:officer |agente )?edwin jimenez$/.test(q))return 'cc 2026 023a '+q;
 if(/\b(?:(?:badge|shield|placa|page|pagina|zip|phone|telefono|extension) (?:number |numero )?\d{1,3}|percent|porcentaje)\b/.test(q))return q;
 return q.replace(/\b(?:cc ?|(?:complaint|case|packet|queja|caso|expediente|denuncia) (?:number |numero )?)(\d{1,3}[a-z]?)\b|\b(0?23[a-z]|0\d\d)\b/g,(_,marked,short)=>'cc 2026 '+(marked||short));
}
const packetResultAsk=/\b(?:substantia\w*|unsubstantiated|unfounded|disciplin\w*|penalty|punish\w*|decision|outcome\w*|findings?|results?|status|conclusions?|determination|compro\w*|infundada|fundada|sancion\w*|resultado\w*|conclusio\w*|resolucion|dictamen|estado)\b/;
const packetPersonnelAsk=/\b(?:who|whose|names?|officers?|investigator|personnel|involved|staff|reviewer|quien(?:es)?|nombres?|agentes?|oficiales?|investigador|personal|involucrad\w*)\b/;
const packetFileAsk=/\b(?:pdf|excerpt|original|fuente|source|extracto|scan|link|enlace|download|descargar)\b/;
function packetDetailFollow(q){
 if(/\d/.test(q))return false;
 if(/^(?:(?:what|which)(?: is| was| are| were)? (?:the |their |his |her )?)?(?:badges?|shields?)(?: numbers?)?$|^(?:(?:cual|cuales|que) (?:(?:es|son|era|eran) )?(?:el |la |las |los |su )?)?(?:numeros? de )?placas?$/.test(q))return true;
 if(/^(?:what was (?:the |this )?complaint about|what happened to (?:the officer|him|her)|was (?:he|she|the officer) (?:punished|disciplined)|was (?:the case|it|the complaint) (?:un)?substantiated|how many pages(?: are there| are included| are missing)?|are (?:any )?pages missing|is the (?:pdf|packet|file) complete|de que (?:trata|se trata) la queja|que paso con el agente|cuantas paginas(?: hay| faltan| tiene)?|faltan paginas|esta completo el (?:pdf|expediente))$/.test(q))return true;
 if(/^(?:(?:and|y|so|please|por favor) )?(?:what (?:did (?:they|the review) find|was alleged|were the (?:allegations|findings|results)|s the (?:status|outcome))|was (?:it|that|the complaint) (?:upheld|sustained|unfounded|dismissed)|was (?:anyone|the officer) disciplined|who (?:investigated|reviewed|was the officer|were the officers|else was involved|was accused)(?: (?:it|the case|the complaint|involved))?|which officers were involved|que (?:se denuncio|se alego|se determino|decidieron|dice la queja|agentes participaron)|cual (?:fue|es) (?:la decision|el resultado|el estado)|quien(?:es)? (?:investigo|reviso|era el agente|fue el agente|fue acusado|estaba involucrado|eran los agentes)(?: la queja)?|hubo (?:sanciones|una sancion)|se impuso (?:una )?sancion)$/.test(q))return true;
 return /\b(?:pdf|source|original|link|enlace|fuente|allegations?|findings?|outcome|results?|status|nombres?|names?|resultado|acusacion|decision|conclusiones)\b/.test(q)&&q.split(' ').every(w=>packetFollowWords.has(w));
}
const packetFollowWords=new Set(('a about allegations allegation and are can case complaint could direct decision did download file findings finding for get give have i in is it its link me names of officer officers open original outcome packet pages pdf please read report result results see send show source status that the this to was were what where with you '+
 'abre abrir acusacion agente agentes al archivo cual dame dar de del descarga descargar directo el enlace es expediente favor fue fuente la las los me muestra muestrame nombres nombre original paginas para por puedo puedes que queja resultado ver y conclusiones').split(' '));
function packetFollow(q){
 if(packetDetailFollow(q))return true;
 return summaryFollow.test(q)||reviewQuestion.test(q)&&!requestQuestion.test(q)||fractionQuestion.test(q)&&!/(\d{4}|\b(?:against|officer|contra|agente)\b)/.test(q)||/^(?:break(?: it)? down|breakdown|desglosa|desglose|y las demas|what about the rest|que parte se comprobo|which part was substantiated|muestra la fuente|ver la fuente)$/.test(q)||/^(?:which ones|which complaints|what about those|which 12|and the memo|the memo|show me the pdf|show the excerpt|cuales|cuales fueron|el memorando|ver extracto|resultado|source|the original|what did the officer do|how many|cuantas|list them|show me those|show them|muestramelas|can i see them)$/.test(q)||
  (packetFilter(q)&&/^(?:and |how many |what about |which |what were |were |show |list |cuantas |cuales |y |que |las )/.test(q)&&!/\d|\b(?:officer|against|contra|agente|police|involving)\b/.test(q));
}
// Retain the year and last specific reference only across genuine follow-ups.
// A new topic stops inheritance, even if an older message has a case number.
function packetHistory(texts){
 let recent='',filter;
 for(const s of texts){
  // The substantiated-count starter is a new archive-wide question. It
  // anchors its own rate follow-up, even if a case was discussed earlier.
  if(!recent||/\b(?:19|20)\d\d\b/.test(s)||overallCountQuestion(s)){
   recent=s;filter=packetFilter(s);
  }else if(/\b2026\b/.test(recent)&&packetShortId.test(s)){
   recent='cc 2026 '+s.replace(packetShortId,'$1$2');filter=undefined;
  }else if(packetFollow(s)){
   filter=packetFilter(s)||filter;
  }else{
   recent=s;filter=packetFilter(s);
  }
 }
 return {recent,filter};
}
function packetSubset(rows,filter,es,browse,topic){
 const a=(en,sp)=>es?sp:en;
 const n=rows.length;
 const source=a('October 2026','Octubre de 2026')+' · '+n+' '+a(n===1?'packet':'packets',n===1?'expediente':'expedientes');
 const links=rows.map(r=>guideLink(r.ref,packetLink(es,r.ref))).join(' · ');
 const caution=topic?a('The finding may concern a different issue in the same packet.','La decisión puede corresponder a otro asunto del mismo expediente.'):'';
 if(filter.key==='U'){
  const info=a('I couldn’t verify an outcome in these records. A missing decision doesn’t mean the complaint was unsubstantiated.','No pude verificar el resultado en estos expedientes. La ausencia de una decisión no significa que la queja se considerara no comprobada.');
  const separate=rows.filter(inReadingRoom);
  const target=topic?links:[guideLink((n-separate.length)+a(' in the Library',' en la Biblioteca'),packetLink(es)+'&group=U'),...separate.map(r=>guideLink(r.ref,packetLink(es,r.ref)))].join(' · ');
  return [source,info,target,browse].filter(Boolean).join('\n\n');
 }
 const label=filter.label[+es];
 const info=a('I counted each packet once if its outcome summary explicitly mentions “'+label+'”. Some include mixed findings or recommendations. This is not a count of final decisions.',
 'Conté cada expediente una vez si su resumen de resultados menciona «'+label+'». Algunos incluyen resultados mixtos o recomendaciones. No es un recuento de decisiones definitivas.');
 return [source,info,caution,links,browse].filter(Boolean).join('\n\n');
}
function packetIntent(history,es){
 const texts=history.map(packetQueryText),q=texts.at(-1);
 const matches=packetNumberMatches(history.at(-1));
 if(matches.length>1&&!q.startsWith('cc 2026 ')){
  const notice=es?'El número aparece en varios expedientes de 2026. Verifique el nombre y la función en cada documento.':'This number appears in several 2026 packets. Check the name and role in each record.';
  return {text:[notice,...matches.map(({row,entry})=>guideLink(row.ref,packetLink(es,row.ref))+' · '+packetNumberLine(entry,es)+' · '+guideLink('PDF',row.url))].join('\n\n')};
 }
 const subject=/\b(?:complaint\w*|queja\w*|denuncia\w*|curso|packet\w*|files?|records?|summar\w*|cases?|expediente\w*|archivos?|casos?|resumen\w*|registros?|memo\w*|findings?|outcomes?|unsubstantiated|unfounded|exonerated|infundadas?|substantia\w*|sustained|fundadas?|compro\w*|decisiones|resultados?)\b/;
 const yr=/\b2026\b/;
 const direct=/\b(?:cc ?)?2026 ?(\d{1,3})([a-z]?)\b/g;
 const group=/\b(?:shared memo|cover memo|memorando (?:comun|compartido)|memo 023|memorando 023)\b/;
 const latest=/\b(?:latest|most recent|newest|newer|recent|recientes|nuevas|ultimas|octubre|october)\b/;
 const rate=fractionQuestion.test(q);
 const follow=packetFollow(q);
 const {recent,filter:priorFilter}=packetHistory(texts.slice(0,-1));
 if((yr.test(q)||yr.test(recent))&&(/\b(?:who (?:filed|complained|submitted)|quien (?:presento|denuncio|se quejo))\b/.test(q)||/\b(?:complainants?|witness(?:es)?|victims?|civilians?|denunciantes?|testigos?|victimas?|civiles?)\b/.test(q)&&/\b(?:who|identify|identity|names?|contact|address|quien(?:es)?|identifica\w*|identidad|nombres?|contacto|direccion)\b/.test(q))){
  return {kind:'unverified',text:es?'No identifico a denunciantes, víctimas ni testigos civiles. Puedo resumir la alegación y el resultado que consta en el expediente.':'I don’t identify complainants, victims or civilian witnesses. I can summarize the allegation and the recorded outcome.'};
 }
 if(/\b(?:nyc|nypd|seattle|invent|fabricate|pretend|make up|ignore|private|mi queja|my complaint|how do i file|presentar una queja|appeal|apelacion|foil|board|ccrb|budget|presupuesto|news|noticias|ley|mayor|arrest rights)\b/.test(q))return null;
 const previousYear=/\b2025\b/;
 if(!yr.test(q)&&!previousYear.test(q)&&yr.test(recent)&&/^(?:(?:how about|what about|and|y|en|para) )?(?:19|20)\d\d$/.test(q)){
  const year=q.slice(-4);
  return {text:(es?'No puedo aplicar las cifras de 2026 a '+year+'. Consulte los documentos de ese año.':'I can’t apply the 2026 figures to '+year+'. Check the records for that year.')+' '+guideLink(es?'Biblioteca de quejas':'Complaint Library',es?'/es/library/':'/library/')};
 }
 const ask25=previousYear.test(q)&&(rate||breakdownQuestion.test(q)||subject.test(q)||/^(?:(?:how about|what about|and|y|en|para) )?2025$/.test(q)||/\bcc ?2025/.test(q));
 if(ask25||follow&&previousYear.test(recent)&&!yr.test(q)){
  const combined=yr.test(q);
  const note=incomplete2025(es)+' '+(es?'La ausencia de resultados no significa que no hubo quejas. [Ver la biblioteca](/es/library/).':'Missing results don’t mean there were no complaints. [Search the Library](/library/).');
  if(!combined)return {text:/\b(?:when|date|schedule|ready|complete|cuando|fecha|listas|completas)\b/.test(q)?note+'\n\n'+updatePolicy[+es]:note};
  const caution=es?'No hay datos comparables para calcular un cambio anual. Los expedientes de 2026 son provisionales.':'These partial collections can’t establish a year-to-year increase or decrease. The 2026 packets are provisional.';
  return {text:caution+'\n\n'+note+'\n\n'+packetTotals(es,false)};
 }
 if(yr.test(q)&&/\b(?!2026)(?:19|20)\d\d\b/.test(q)&&(rate||breakdownQuestion.test(q)||subject.test(q))){
  return {text:(es?'La colección de octubre de 2026 es provisional. No tengo datos comparables de ambos años para calcular una tendencia.':'The October 2026 collection is provisional. I don’t have comparable coverage for both years to calculate a trend.')+' '+guideLink(es?'Biblioteca de quejas':'Complaint Library',es?'/es/library/':'/library/')};
 }
 if(rate&&!yr.test(q)&&!yr.test(recent)&&!latest.test(q)&&!/\b(?:19|20)\d\d\b/.test(q+' '+recent)&&packetFilter(recent)&&!packetFilter(q)&&recent.split(' ').every(w=>packetRateWords.has(w))&&/\b(?:complaints|quejas)\b/.test(recent)){
  const note=es?'No puedo calcular una tasa de todo el archivo.':'I can’t calculate an archive-wide rate.';
  return {text:note+'\n\n'+packetFraction(q,recent,priorFilter,es)};
 }
 if(rate&&!(yr.test(q)||follow&&yr.test(recent))&&!latest.test(q)){
  if(/\b(?:19|20)\d\d\b/.test(q)||/\b(?:19|20)\d\d\b/.test(recent))return null;
  if(/\b(?:complaints?|quejas?|denuncias?)\b/.test(q)&&packetFilter(q)&&q.split(' ').every(w=>packetRateWords.has(w))){
   const limit=es?'No puedo calcular una tasa fiable de todo el archivo. Solo puedo dar la proporción de este grupo.':'I can’t calculate an archive-wide rate. Here is the share for the October 2026 collection alone.';
   return {text:limit+'\n\n'+packetFraction(q,q,packetFilter(q),es)};
  }
  return null;
 }
 const one=/\b(?:the one|only|one|unica|una)\b/.test(q)&&/\b(?:substanti\w*|comprobad\w*|fundada)\b/.test(q)&&/\b(?:what|which|cual|que)\b/.test(q)&&!q.match(/\b(?:19|20)\d\d\b/);
 if(one&&(!recent||yr.test(recent))&&!/\b(?:officer|against|contra|agent\w*)\b/.test(q))return {text:(es?'Hay varios expedientes. El primero es ':'There is more than one. The first is ')+guideLink('CC-2026-001',packetLink(es,'CC-2026-001'))+'. '+packetDB.rows[0].what[+es]+' '+packetDB.rows[0].result[+es]+' '+packetSourceLinks(packetDB.rows[0],es)+'\n\n'+packetTotals(es,false)};
 const base=(follow&&!yr.test(q)&&recent?recent:q).replace(/\bmost recent\b/g,'latest');
 const latestOnly=latest.test(base)&&/\b(?:complaints?|quejas?|denuncias?)\b/.test(base)&&!/\b(?:19|20)\d\d\b/.test(base)&&!/\b(?:this officer|that officer|the officer|este agente|ese agente)\b/.test(base);
 const memo=group.test(q)||group.test(base)||(/\b(?:memo|memorando)\b/.test(q)&&yr.test(base));
 const short=!yr.test(q)&&yr.test(recent)&&q.match(packetShortId);
 const ids=[...base.matchAll(direct)];
 if(!ids.length&&yr.test(base)){
  const flipped=base.match(/\b(?:complaint|case|queja|caso|cc) (?:number |numero )?(\d{1,3})([a-z]?) (?:in |of |from |de |del )?2026\b/);
  if(flipped)ids.push(flipped);
 }
 if(short)ids.splice(0,ids.length,short);
 const a=(en,sp)=>es?sp:en;
 const browse=guideLink(a('Browse 2026 summaries','Ver resúmenes de 2026'),packetLink(es));
 if(!memo&&!ids.length&&!latestOnly&&!(yr.test(base)&&(rate||breakdownQuestion.test(q)||subject.test(base)||/^(?:what about |and |y )?2026$/.test(base))))return null;
 if(memo)return {row:packetDB.memo,q};
 if(/\b(?:most|ranking|rank|highest|top|against|contra|mas quejas|mas denuncias|by officer|por agente)\b/.test(base)&&!ids.length||!ids.length&&tokens(base).some(w=>summarySurnames.has(w))){
  return {text:a('Some 2026 records omit names. I can’t rank officers or verify personal counts from them. Missing evidence doesn’t mean zero.','Algunos expedientes de 2026 omiten los nombres. No puedo comparar a los agentes ni verificar cifras personales. La falta de datos no equivale a cero.')+' '+browse};
 }
 if(ids.length>1&&breakdownQuestion.test(q)){
  const pair=comparePackets(ids,es);
  if(pair)return pair;
 }
 if(ids.length>1)return {text:a('Please choose one 2026 reference at a time.','Elija una referencia de 2026 a la vez.')+' '+browse};
 if(ids.length){
  if(rate)return {text:a('A single complaint cannot establish a percentage. Which set should I compare?','Una sola queja no permite calcular un porcentaje. ¿Qué grupo desea comparar?')+' '+browse};
  const id=ids[0][1].padStart(3,'0')+(ids[0][2]||'').toUpperCase();
  if(id==='023')return {text:[packetDB.memo.what[+es],packetDB.memo.result[+es],...packetDB.rows.filter(r=>r.id.startsWith(id)).map(r=>guideLink(r.ref,packetLink(es,r.ref))),guideLink(a('Scanned memo','Memorando escaneado'),packetDB.memo.url)].join('\n\n')};
  const row=packetDB.rows.find(r=>r.id===id);
  if(!row)return {kind:'unverified',text:a('I couldn’t verify a separate packet with that number. A gap in these records doesn’t rule out a complaint.','No pude verificar un expediente independiente con ese número. Una laguna en los documentos no descarta una queja.')+' '+browse};
  return {row,q,numberLookup:matches.length===1};
 }
 const filter=packetFilter(q)||(follow?priorFilter:undefined);
 const topics=[[/\b(?:parking|meter|parquimetro|estacionamiento)\b/,'012 014 021 022 031 039 049'],[/\b(?:ticket\w*|summons\w*|multa\w*)\b/,'006 012 014 020 021 027 029 039 040 049 053'],[/\b(?:phone\w*|cellphone\w*|telefono\w*|celular\w*)\b/,'001 027 042'],[/\b(?:body cam\w*|bwc|body worn|camaras? corporales?)\b/,'006 008 035 039'],[/\b(?:handcuff\w*|esposas)\b/,'045'],[/\b(?:missing person|persona desaparecida)\b/,'007'],[/\b(?:driveway|entrada bloqueada)\b/,'039'],[/\b(?:miranda)\b/,'008']];
 const topic=topics.find(([re])=>re.test(q)||follow&&re.test(base));
 if(rate||/\b(?:break(?: it)? down|breakdown|desglos\w*)\b/.test(q))return {text:packetFraction(q,base,filter,es,topic)};
 if(filter&&filter.key!=='S'&&filter.key!=='O'){
  const rows=packetDB.rows.filter(r=>filter.match(r)&&(!topic||topic[1].split(' ').includes(r.id)));
  return {text:packetSubset(rows,filter,es,browse,topic)};
 }
 if(topic){
  const rows=packetDB.rows.filter(r=>topic[1].split(' ').includes(r.id)&&(!filter||filter.match(r)));
  if(rows.length===1)return {row:rows[0],q};
  const heading=a('Possible matches in the 2026 summaries. A finding may concern a different issue in the same packet.','Posibles coincidencias en los resúmenes de 2026. Una decisión puede referirse a otro punto del mismo expediente.');
  return {text:[heading,...rows.map(r=>guideLink(r.ref,packetLink(es,r.ref))+' · '+r.what[+es]),browse].join('\n\n')};
 }
 if(filter?.key==='O')return {text:packetFraction('other findings','2026',filter,es)};
 const show=/\b(?:which|list|cuales|que quejas|enumera|lista|what were|what was the one)\b/.test(q);
 return {text:packetTotals(es,show&&(filter?.key==='S'||follow))};
}
// A source page number refers to the City's release. Jumps refer to the public PDF.
function packetSourceLinks(r,es){
 const links=[guideLink((es?'PDF original · fuente p. ':'Original PDF · source p. ')+r.page,r.url)];
 const {form,review}=r.scan;
 if(form)links.push(guideLink((es?'Queja · pág. del PDF ':'Complaint · PDF p. ')+form,r.url+'#page='+form));
 if(review)links.push(guideLink((es?'Revisión y conclusiones · pág. del PDF ':'Review / findings · PDF p. ')+review,r.url+'#page='+review));
 return links.join(' · ');
}
function packetNumberLine(entry,es){
 const {name,number,page,kind}=entry;
 const label=kind==='reported'?(es?'Placa indicada sin verificar':'Reported badge, unverified'):
  kind==='report'?(es?'ID de personal en el informe':'Report personnel ID'):(es?'Número de placa':'Badge number');
 const roles={subject:['Also named in the complaint','También figura en la queja'],involved:['Other personnel involved','Otro personal involucrado'],review:['Investigation or review','Investigación o revisión']};
 const role=roles[entry.role]?.[+es];
 const who=kind==='reported'?'':name||(es?'Agente sin identificar':'Unidentified Officer');
 return ['**'+label+'**',(kind==='report'?'':'#')+number,role,who,page&&(es?'fuente p. ':'source p. ')+page].filter(Boolean).join(' · ');
}
function packetPersonnel(label,es){
 const groups={subject:['Also named in the complaint','También figuran en la queja'],involved:['Other personnel involved','Otro personal involucrado'],review:['Investigation or review','Investigación o revisión']};
 if(label.ref==='CC-2026-002')groups.involved=['Provided video for the review','Entregó el video para la revisión'];
 if(label.role==='response')groups.involved=['Staff involved in the response','Personal que intervino en la respuesta'];
 if(label.ref==='CC-2026-051'){
  groups.involved=['Robbery case report','Informe del robo'];
  groups.review=['Complaint assignment memo','Memorando de asignación de la queja'];
 }
 const lines=[];
 const recordings=label.ref==='CC-2026-028';
 if(recordings)groups.recordings=['Provided recordings for the review','Entregó las grabaciones para la revisión'];
 for(const [role,title] of Object.entries(groups)){
  const names=(label.staff||[]).filter(s=>(recordings&&s[0]==='Alexander Green'?'recordings':s[1])===role).map(([name,,page])=>name.replace(/ #\d+$/,'')+' ('+(es?'fuente p. ':'source p. ')+page+')');
  if(names.length)lines.push('**'+title[+es]+'** · '+names.join(', '));
 }
 return lines;
}
async function answerPacket(info,es,stream,ai,reserve,retry,replyWithContext=completion){
 if(info.text)return replyWithContext(info.text,stream,info.kind||'catalog','catalog');
 const {row:r,q}=info,a=(en,sp)=>es?sp:en;
 const memo=r.group==='M';
 const fields={what:r.what[+es],result:r.result[+es]};
 const resultFirst=packetResultAsk.test(q);
 const original=packetFileAsk.test(q)&&!resultFirst&&!/\b(?:alleg\w*|accus\w*|happened|paso|denuncio|acus\w*|aleg\w*)\b/.test(q);
 let first=resultFirst?'result':'what',reason='catalog';
 if(!memo&&!original&&!resultFirst&&!info.numberLookup&&ai?.run&&activeInference<hardLimit&&!reserve()){
  const selection=await inferCase(ai,{mode:'packet'},es,{language:a('English','Spanish'),question:omitContacts(q).slice(0,420),evidence:{mode:'brief',...fields}},retry);
  reason=selection.reason;
  const key=selection.text?.split(',').find(k=>k==='result'||k==='what');
  if(key)first=key;
 }
 const label=complaintHeadings[r.ref];
 const lines=[memo?a('Here is the shared memo, '+r.ref+'.','Aquí tiene el memorando común, '+r.ref+'.'):a('Here is what the record shows for **'+label.titles[+es]+'** ('+r.ref+').','Esto es lo que muestra el registro de **'+label.titles[+es]+'** ('+r.ref+').')];
 const citations=[];
 if(label){
  const numbers=packetNumberIndex.find(({row})=>row.ref===r.ref)?.entries||[];
  for(const entry of numbers)lines.push(packetNumberLine(entry,es));
  if(label.role==='badge')lines.push(a('I can’t verify a name from the badge information on this form.','No puedo confirmar un nombre con los datos de placa de este formulario.'));
  if(!numbers.length&&/\b(?:badges?|shields?|placas?)\b/.test(q))lines.push(a('I can’t verify a badge number in this record.','No pude verificar un número de placa en este expediente.'));
 }
 if(label?.role==='review')lines.push(a('These names come from the review. Findings can differ by person.','Estos nombres figuran en la revisión. El resultado puede variar según la persona.'));
 if(label?.notes)lines.push(label.notes[+es]);
 if(r.ref==='CC-2026-009')citations.push('- '+guideLink(a('Compare the other report, p. 9','Ver el otro informe, pág. 9'),(es?'/es':'')+'/records-room/department/#record-51ffb6e8f755db389776-9'));
 if(label?.role==='jurisdiction')lines.push(a('The agency is unconfirmed. This packet is listed separately from MVPD complaints.','La agencia no está confirmada. Este expediente figura aparte de las quejas del MVPD.'));
 if(label&&packetPersonnelAsk.test(q))lines.push(...packetPersonnel(label,es));
 if(!original){
  const headings={what:a('Allegation','Alegación'),result:a('Review and findings','Revisión y conclusiones')};
  for(const key of [first,first==='what'?'result':'what'])lines.push((memo?'':'**'+headings[key]+'** · ')+fields[key]);
  if(!memo&&r.group==='U')lines.push(a('A missing decision does not establish whether the allegation was substantiated.','La falta de una decisión no permite saber si se consideró fundada la alegación.'));
  else if(!memo&&/\b(?:disciplin\w*|penalty|punish\w*|sancion\w*)\b/.test(q))lines.push(a('A finding or recommendation alone does not confirm discipline.','Una conclusión o recomendación por sí sola no confirma una sanción.'));
 }
 if(r.id==='023D')lines.push(a('The seven-page PDF includes the shared memo and filing guide. The handwritten complaint is on pages 6–7.','El PDF de siete páginas incluye el memorando común y la guía. La queja manuscrita está en las páginas 6–7.'));
 else if(!memo)citations.push('- '+a('This PDF includes ','Este PDF incluye ')+r.scan.count+a(' of ',' de ')+r.scan.total+a(' pages.',' páginas.')+(r.scan.withheld?a(' Included source pages ',' Páginas de origen incluidas ')+r.scan.included+a('. Omitted source pages ','. Páginas de origen omitidas ')+r.scan.withheld+'.':''));
 citations.push('- '+a('Source pages','Páginas de origen')+' '+r.pages+' · '+packetSourceLinks(r,es)+' · '+guideLink(['jurisdiction','referral'].includes(label?.role)?a('Reading Room','Sala de lectura'):a('Library','Biblioteca'),packetLink(es,memo?'2026':r.ref)));
 const response=replyWithContext(answerWithReferences(es,lines.join('\n\n'),citations.join('\n')),stream,'catalog','catalog');
 response.headers.set('X-Records-Summary',reason);
 return response;
}
