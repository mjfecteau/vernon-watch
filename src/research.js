// Cite only the reviewed, pinned case rows. User history supplies filters,
// never a claim, identity, finding, citation or a decision date.
const researchCore=researchData.rows.filter(r=>!r.provisional);
const researchSubjects=[...new Set(researchCore.flatMap(r=>Object.keys(r.subjects)))].sort();
const researchNames=[...new Set([...researchSubjects,...researchCore.flatMap(r=>Object.keys(r.mentions))])];
function researchAnswer(questions,es){
 const q=roomClean(questions.at(-1)),say=(a,b)=>es?b:a;
 const lang=Number(es);
 const link=guideLink(say('Research charts and downloadable reports','Gráficos e informes descargables'),(es?'/es':'')+'/database/#research');
 const cases=ids=>ids.map(id=>researchData.rows.find(r=>r.ref==='CC-'+id)).filter(Boolean);
 const timeline=/\b(?:timeline|chronology|chronological|linea de tiempo|cronologia|historial de quejas|orden cronologico)\b/;
 const repeated=/\b(?:repeat(?:ed)?|recurring|multiple|more than one|at least two|varias|multiples|repetidas|recurrentes|mas de una)\b/;
 const patterns=/\b(?:patterns?|trends?|recurring (?:complaint |case )?(?:issues|allegations|themes|complaints)|common (?:complaint )?(?:allegations|themes)|repeated allegations|patron(?:es)?|tendencias?|temas recurrentes|alegaciones (?:repetidas|recurrentes)|quejas recurrentes)\b/;
 const report=/\b(?:download|export|charts?|graphs?|research reports?|descargar|exportar|graficos?|informes? de investigacion)\b/;
 const integrity=/\b(?:discrepanc\w*|inconsisten\w*|conflicting|contradict\w*|reviewers disagree|missing documents|mislabel\w*|documentos faltantes|desacuerdos)\b/;
 const scope=say('The archive is incomplete. Counts refer to distinct complaint numbers, not incidents or proven misconduct.','El archivo está incompleto. Se cuentan números de queja distintos, no incidentes ni faltas probadas.');
 const levels=say('A recommendation, a final finding and a disciplinary order are separate records.','Una recomendación, una conclusión final y una orden disciplinaria son documentos distintos.');
 const finish=(lines,rows=[],person='')=>{
  const notes=[...new Set(rows)].map(r=>{
   const cited=[...new Set([r.subjects[person],r.mentions[person],r.outcome,r.order,...r.pages].filter(Boolean))];
   const pages=cited.map((u,i)=>guideLink((i? '':r.ref+' · ')+say('p. ','pág. ')+u.split('#page=')[1],u));
   return '- '+pages.join(' · ');
  });
  return answerWithReferences(es,lines.join('\n\n'),[...notes,'- '+link].join('\n'));
 };
 const explain=r=>'**'+r.ref+'** · '+researchData.stage[r.stage][lang]+(r.date?' ('+r.date+')':'')+'\n\n'+
  say('Allegation','Alegación')+' · '+r.what[lang]+'\n\n'+say('Record','Expediente')+' · '+r.result[lang];
 // Treat only exact, reviewed subject names as timeline keys. Unrecognized
 // names cannot inherit a different officer's cases, including via follow-up.
 const namesFor=s=>researchNames.filter(n=>(' '+s+' ').includes(' '+roomClean(n)+' '));
 const more=/^(?:(?:and|the|show|me|what|about|their|original|only|just|please|y|los|las|muestra|muestrame|sus|solo|por favor) )*(?:pdfs?|sources?|originals?|outcomes?|final decisions?|discipline|penalties|fuentes?|originales|resultados?|decisiones finales|sanciones|20\d\d)$/;
 let anchor=q, trail=[];
 for(let index=questions.length-2;index>=0&&more.test(anchor);index--){
  trail.unshift(anchor);
  anchor=roomClean(questions[index]);
 }
 if(!timeline.test(anchor)){anchor=q;trail=[]}
 // A full name absent from both rosters must not fall through to a generic search.
 const personQuery=q.match(/^(?:(?:que (?:quejas|denuncias) (?:hay|existen)|hay (?:quejas|denuncias)) contra (?:el |la )?(?:agente|oficial)|(?:what complaints (?:are there|exist)|are there (?:any )?complaints) against (?:the )?officer|constan (?:quejas|denuncias)(?: civiles)? a nombre de|que (?:denuncias|quejas) mencionan a|puedo ver la (?:queja|denuncia) original de|figura (?:el |la )?(?:agente|oficial)) ([a-z]+(?: [a-z]+){1,4}?)(?: en el indice de (?:quejas|denuncias))?$/);
 const unknown=()=>({kind:'unverified',text:say('I could not verify that full name in the index. Please check the spelling or provide a case number.','No pude verificar ese nombre completo en el índice. Compruebe la ortografía o indique el número de expediente.')});
 if(personQuery&&!researchNames.some(n=>roomClean(n)===personQuery[1])&&!roster.names.some(p=>roomClean(p.name)===personQuery[1])&&!ccNames.some(p=>roomClean(p.name)===personQuery[1]))
  return unknown();
 // Use the reviewed name page for membership questions, even if a separate
 // record page shows an allegation against someone else.
 const member=q.match(/^(?:se menciona a|aparece|figura|is|does) (?:el nombre de )?([a-z]+(?: [a-z]+){1,4}?) (?:appear |mentioned )?(?:en|in) (?:(?:la|el|the) )?(?:(?:denuncia|queja|expediente|complaint|case) )?(cc 20\d\d (?:mv )?\d+[a-d]?)$/);
 if(member){
  const n=researchNames.find(n=>roomClean(n)===member[1]);
  const r=researchCore.find(r=>roomClean(r.ref)===member[2]);
  if(!n||!r||!(r.subjects[n]||r.mentions[n]))return {kind:'unverified',text:say('I could not verify that name in that case.','No pude verificar ese nombre en ese expediente.')};
  return finish(['**'+n+'** · '+r.ref+' · '+(r.subjects[n]?say('Listed as a complaint subject. This alone does not establish a finding.','Figura como agente señalado. Esto por sí solo no demuestra una conclusión en su contra.'):say('The name appears in the file. I cannot verify a subject role from that mention.','El nombre aparece en el expediente. Esa mención no verifica que sea un agente señalado.'))],[r],n);
 }
 const related=/\b(?:recorded outcomes|recorded results|what (?:were|are) the outcomes|que resultados|resultados de|appears? in more than one|aparece en mas de una)\b/.test(anchor)&&namesFor(anchor).length;
 if(timeline.test(anchor)||related){
  const names=namesFor(anchor);
  const known=names.length===1?names[0]:'';
  const rest=known?anchor.replace(roomClean(known),' '):'';
  if(!known||!rest.split(' ').every(w=>!w||/^(?:me|show|civil|civilian|civiles|mentions?|mentioning|mencionan|is|es|cual|appear|does|more|than|one|reviewed|what|were|are|recorded|results|involving|aparece|mas|una|que|constan|revisada|revisadas|relacionadas|en|please|give|create|build|a|the|can|i|you|see|of|for|by|only|final|decisions?|decisiones|finales|solo|penalties|officer|detective|sgt|lt|s|his|her|complaint|complaints|cases|case|records|timeline|chronology|chronological|order|in|list|and|discipline|outcomes|with|sources|citations|cronologia|historial|de|del|las|los|quejas|linea|tiempo|agente|oficial|muestra|muestrame|ver|por|favor|para|el|la|una|y|sanciones|resultados|con|fuentes|20\d\d)$/.test(w)))
   return finish([say('Please give one full officer name as it appears in the reviewed subject index. A surname, an incidental mention or a reviewer role cannot establish identity.','Indique un nombre completo del índice de agentes señalados. Un apellido, una mención o la función de revisor no permite confirmar la identidad.')]);
  const year=[anchor,...trail].reverse().map(v=>v.match(/\b20\d\d\b/g)).find(Boolean);
  const finalOnly=[anchor,...trail].some(v=>/\b(?:final decisions?|decisiones finales)\b/.test(v));
  const sanctions=[anchor,...trail].some(v=>/\b(?:penalties|discipline|sanciones)\b/.test(v));
  if(year?.length>1)return finish([say('Please specify a single case year.','Indique un solo año de expediente.')]);
  const rows=researchCore.filter(r=>(r.subjects[known]||r.mentions[known])&&(!year||r.year===+year[0])&&(!finalOnly||r.stage==='adjudication')&&(!sanctions||!!r.action));
  if(!rows.length)return finish([say('No verified entry matches these filters.','No pude verificar una entrada con esos filtros.'),scope]);
  const description=r=>(explain(r)+(r.action?'\n\n'+say('Action in file','Medida en el expediente')+' · '+r.action[lang+1]:'')).replace('**'+r.ref+'**','**'+r.ref+'** · '+(r.subjects[known]?say('Documented subject','Agente señalado'):say('Name appears · subject role not verified','Nombre mencionado · función sin verificar')));
  return finish(['**'+known+'** · '+say('Timeline by case year. Dates in parentheses are notice dates. A case outcome may apply to another person in the same file.','Cronología por año de expediente. Las fechas entre paréntesis son las de los avisos. El resultado puede corresponder a otra persona del expediente.'),...rows.map(description),scope],rows,known);
 }
 if(/\b(?:cc |ia |93 |uof |badge|shield|placa|most|worst|peor|ranking|rank|mas quejas)\b/.test(q)||namesFor(q).length)return '';
 const people=/\b(?:officers?|agents?|personnel|names|agentes?|policias?|nombres)\b/;
 // Multi-case examples are never an answer to a narrower allegation or
 // person-specific question. Reject unsupported qualifiers before listing names.
 const unsupported=()=>({kind:'unverified',text:say('I cannot verify that combination of conditions. Please provide a specific case number or use the research filters.','No puedo verificar esa combinación de condiciones. Indique un número de expediente o use los filtros de investigación.')});
 const neutral=allowed=>q.split(' ').every(w=>/^(?:a|an|the|of|to|are|is|do|does|what|which|where|why|were|was|did|any|there|me|show|find|give|some|please|can|you|list|tell|identify|had|have|has|with|for|in|by|and|or|on|about|their|that|from|across|among|examples?|reviewed|records?|files?|civilian|cases?|complaints?|archive|originals?|pages?|sources?|links?|citations?|la|las|los|el|de|del|en|un|una|al|a|por|hay|que|cual|cuales|puedes|da|dame|muestra|muestrame|ejemplos?|son|fueron|tienen|tenian|entre|con|y|o|expedientes?|quejas?|denuncias?|casos?|revisad[ao]s?|archivo|fuentes?|paginas?|citas?|civiles|registros?)$/.test(w)||allowed.test(w));
 if(repeated.test(q)&&people.test(q)&&/\b(?:complaints?|references|files|quejas|denuncias|expedientes)\b/.test(q)){
  if(!neutral(/^(?:officers|names|appear|listed|named|as|subjects|under|multiple|more|than|one|at|least|two|references|repeat|repeated|recurring|distinct|agentes|policias|nombres|quienes|aparecen|figuran|como|senalados|varias|multiples|repetidas|recurrentes|mas|dos|referencias|distintas)$/))return unsupported();
  const groups=researchSubjects.map(name=>[name,researchCore.filter(r=>r.subjects[name])]).filter(([,rs])=>rs.length>=2);
  return finish([say('These full names are listed as complaint subjects under more than one distinct reference in the reviewed records. Separate references do not establish independent incidents.','Estos nombres completos figuran como agentes señalados en más de una queja revisada. Los números distintos no demuestran que los incidentes sean independientes.'),
   ...groups.map(([name,rs])=>'**'+name+'** · '+rs.map(r=>r.ref+' ('+researchData.stage[r.stage][lang]+' · '+r.result[lang]+')').join(' ')),scope],groups.flatMap(([,rs])=>rs));
 }
 if(/\b2025\b/.test(q)&&/\b(?:full count|total count|recuento completo|fully covered|completeness|complete|coverage|limitations|limitations|gaps|limitaciones|complet[oa]s?|cobertura)\b/.test(q)&&
    !/\b(?:against|named|officer|agent|contra|agente|20(?:[01]\d|2[0-46-9]))\b/.test(q))
  return finish([incomplete2025(es),updatePolicy[lang],scope]);
 if(/\b(?:substantiated|sustained|supported|upheld|fundad[oa]s?|comprobad[oa]s?|comprobaron)\b/.test(q)&&
    /\b(?:decisions?|decisiones?|decision definitiva|conclusion(?:es)? final(?:es)?|final (?:adjudications?|notices?|decisions?|findings?|substantiated|outcomes?)|decisiones finales|decision final|notificaci\w+ final\w*|avisos? final(?:es)?|determinacion\w* final\w*|resolucion\w* final\w*)\b/.test(q)&&
    /\b2023\b/.test(q)&&!people.test(q)&&! /\b(?:against|named|contra|llamado|discipline|penalt\w*|sancion\w*)\b/.test(q)&&
    q.split(' ').every(w=>/^(?:2023|are|were|can|you|did|any|give|confirmed|name|references?|two|case|numbers?|whole|part|upheld|alguna|declaradas|referencias?|definitivas?|dos|numeros?|caso|total|parcialmente|o|comprobaron|supported|civilian|civil|complaint|source|pages?|cite|with|or|provide|please|original|civiles|paginas?|origen|conclusiones?|fuentes?|muestrame|dame|se|han|son|fueron|a|the|of|from|in|an|and|at|one|least|by|for|reviewed|which|what|identify|show|list|me|files|contain|complaints|cases|include|with|had|that|have|recommendations|excluding|decisions?|notices?|outcomes?|adjudications?|allegations?|findings?|final|sustained|substantiated|de|del|en|con|la|las|los|que|al|un|una|menos|cuales|expedientes|archivos|revisad[oa]s|incluy\w*|contienen|identifica|muestra|quejas|casos|tienen|comprobad\w*|fundad\w*|avisos?|decisi\w+|determinaci\w+|resoluci\w+|finales|notificaci\w+|alegaci\w+|excluyendo|recomendaciones)$/.test(w))){
   const rows=researchCore.filter(r=>r.year===2023&&r.stage==='adjudication'&&r.codes.includes('substantiated'));
   return finish([say('Two reviewed final notices from 2023 have a substantiated finding. One is mixed.','Dos avisos finales revisados de 2023 contienen una conclusión fundada. Uno es mixto.'),...rows.map(explain),levels,scope],rows);
 }
 if(people.test(q)||/\b(?:against|named|contra|llamado|officer|agente)\b/.test(q))return '';
 if(/\b(?:body cameras?|body worn cameras?|bodycam\w*|bwc|camaras? corporales?|videocamaras?)\b/.test(q)&&/\b(?:missing|no footage|not activated|failed to activate|lack of|unavailable|faltan|faltantes?|ausencia|sin grabacion\w*|no activaron)\b/.test(q)&&!/\b20\d\d\b/.test(q)){
  if(!neutral(/^(?:body|camera[s]?|worn|bodycams?|bwc|footage|missing|no|not|failed|activated?|activation|lack|unavailable|video|videos|camaras?|corporales?|videocamaras?|faltan|faltantes?|ausencia|sin|grabaciones?|activaron|se|no)$/))return unsupported();
  const rows=cases(['2026-015','2019-33','2026-006']);
  return finish([say('A reported gap in released footage differs from a finding that a camera was not activated. None of these entries alone proves deletion.','La falta de imágenes entregadas difiere de una conclusión sobre la activación de la cámara. Ninguna de estas entradas demuestra por sí sola que se borraran imágenes.'),...rows.map(explain),scope],rows);
 }
 if(/\b20\d\d\b/.test(q))return '';
 if(integrity.test(q)||(/\b(?:differ\w*|difer\w*|cambi\w*|changed?|overturned)\b/.test(q)&&/\b(?:recommendations?|recomendaciones?|decisions?|decisiones|findings?)\b/.test(q))){
  if(!neutral(/^(?:discrepanc\w*|inconsisten\w*|conflicting|contradict\w*|reviewers?|disagree|missing|documents?|mislabel\w*|documentos?|faltantes?|desacuerdos?|differ\w*|difer\w*|cambi\w*|changed?|overturned|recommendations?|recomendaciones?|decisions?|decisiones|findings?|outcomes?|dates?|fechas?|resultados?|conclusiones?|identifiers?|numbers?|numeros?|initial|final|original|vs|versus|later|reviews?|orders?|penalties|discipline|penalty|sanciones|finales|iniciales)$/))return unsupported();
  const rows=cases(['2012-47','2019-18','2019-33','2026-039']);
  return finish([say('These files need separate readings of the initial report, later review and any final order. The 2026 packet is provisional.','Conviene distinguir el informe inicial, la revisión posterior y cualquier orden final. El expediente de 2026 es provisional.'),...rows.map(r=>'**'+r.ref+'** · '+r.issue[lang]+' '+r.result[lang]),scope],rows);
 }
 if(/\b(?:complaints?|cases|findings|quejas|casos)\b/.test(q)&&/\b(?:substantiated|sustained|confirmed|fundadas|comprobadas|confirmadas)\b/.test(q)&&/\b(?:discipline|disciplinary|penalties|punishment|sanctions|sanciones|disciplinarias?|castigos)\b/.test(q)){
  if(!neutral(/^(?:findings?|outcomes?|substantiated|sustained|confirmed|fundadas|comprobadas|confirmadas|discipline|disciplinary|penalties|punishment|sanctions|sanciones|disciplinarias?|castigos|action|resulted|led|actual|documented|orders?|final|personnel|imposed|medidas|ordenes|documentadas|finales|disciplinaria)$/))return unsupported();
  const rows=cases(['2010-48','2019-18','2023-06','2023-37','2023-10']);
  return finish([say('I verified a linked personnel order for CC-2010-48. The review was mixed. The order records a departmental plea and a 16-hour loss. CC-2019-18 has a written endorsement. The two substantiated final notices from 2023 do not by themselves prove a penalty.','Verifiqué una orden de personal vinculada a CC-2010-48. La revisión fue mixta. La orden registra una declaración de culpabilidad interna y la pérdida de 16 horas. CC-2019-18 tiene un aval escrito. Los dos avisos finales con conclusiones fundadas de 2023 no prueban por sí solos una sanción.'),...rows.map(r=>'**'+r.ref+'** · '+r.result[lang]),levels,scope],rows);
 }
 if(patterns.test(q)&&/\b(?:allegations?|complaints?|cases|themes|records|years|quejas|denuncias|casos|alegaciones|anos|temas|expedientes)\b/.test(q)){
  if(!neutral(/^(?:patterns?|trends?|recurring|common|frequent|repeated|allegations?|themes?|issues?|years?|emerge|seen|see|over|time|patron(?:es)?|tendencias?|temas?|recurrentes|alegaciones|repetidas|anos|aparecen|comunes|frecuentes|observan|se)$/))return unsupported();
  const buckets=Object.entries(researchData.themes).map(([k,label])=>[label[lang],researchCore.filter(r=>r.themes.includes(k))])
    .filter(([,rs])=>new Set(rs.map(r=>r.year)).size>1);
  const selected=buckets.filter(([,rs])=>rs.length>=3).slice(0,4);
  return finish([say('Examples of recurring allegations across case years in the reviewed files. One complaint can have several themes.','Ejemplos de alegaciones recurrentes en varios años de expediente. Una queja puede tener varios temas.'),
   ...selected.map(([theme,rs])=>'**'+theme+'** · '+rs.map(r=>r.ref).join(', ')),
   scope+' '+say('This sample cannot establish a citywide trend.','La muestra no permite determinar una tendencia municipal.')],selected.flatMap(([,rs])=>rs));
 }
 if(report.test(q)&&/\b(?:research|reports?|charts?|graphs?|investigacion|informes?|graficos?)\b/.test(q)&&!/\b(?:police report|accident|collision|FOIL|informe policial)\b/i.test(q))
  return finish([say('Open Research, choose a year, subject or theme, then download the report with its source pages.','Abra Investigación, elija el año, el agente o el tema y descargue el informe con sus páginas de origen.'),scope]);
 return '';
}
