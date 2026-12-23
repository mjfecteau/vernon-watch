// Only two identified records. Never infer case IDs from an assistant reply,
// a surname, or an officer's badge. A lettered packet is its own record.
const compareFileWords=/\b(?:pdfs?|documents?|originals?|sources?|links?|files?|documentos?|originales|fuentes?|enlaces?|archivos?)\b/;
const compareFollowWords=new Set(('please can could may i you see open send give me show get view read download link the for both them two of their these those and first second one each other case complaint packets side by '+
 'y puedo puede puedes ver abrir abre dame muestra muestrame muestreme recibir descargar para de las los el la del ambos ambas dos primer primero primera segundo segunda casos expedientes quejas por favor').split(' '));
function compareFileFollow(q){
 return compareFileWords.test(q)&&q.split(' ').every(w=>compareFileWords.test(w)||compareFollowWords.has(w));
}
function comparisonPair(text){
 // Keep the marker and all suffixes. A packet may be written as 023A vs 023B.
 const q=roomClean(text).replace(/\b(2026 \d{1,3}[a-z]?) (and|or|vs|versus|y|o|con) (0?\d{1,2}[a-z]?)\b/g,'$1 $2 2026 $3');
 const refs=[];
 const rest=q.replace(/\b(?:(?:cc ?)?(20\d\d) (mv )?(\d{1,6})([a-z]?)|(0?23[a-d]))\b/g,(_,year,mv,num,suffix,short)=>{
  const digits=short?short.slice(0,-1):num;
  year=year||'2026';
  refs.push('CC-'+year+'-'+(mv?'MV-':'')+String(Number(digits)).padStart(year==='2026'?3:2,'0')+(short?short.at(-1):suffix).toUpperCase());
  return ' ';
 }).trim().replace(/ +/g,' ');
 if(refs.length!==2)return;
 const valid=/^(?:s|open|abre|abrir|where|como|comparelas|distingue|distinguen|the|are|is|these|those|this|that|two|both|and|or|in|to|of|for|on|by|with|between|from|side|other|each|how|what|versus|vs|can|i|you|me|do|does|tell|please|show|give|get|compare|comparing|comparison|different|differ|differences?|cases?|packets?|complaints?|allegations?|outcomes?|findings?|results?|summaries|summarize|compara|comparar|compareme|comparame|comparacion|diferencias?|diferencian|diferencia|difieren|diferentes|cual|cuales|es|son|se|hay|entre|que|en|de|del|con|y|o|el|la|las|los|dos|ambos|ambas|estos|estas|casos?|expedientes?|quejas?|denuncias?|resultados?|alegaciones?|dame|puedes|puedo|ver|por|favor)$/;
 if(rest&&!rest.split(' ').every(w=>valid.test(w)||compareFileWords.test(w)))return /\b(?:compare|compara|comparar|diferencias?|differ|different|differences?|vs|versus)\b/.test(q)?{unclear:true}:undefined;
 return {refs};
}
function pairedRecord(ref,es){
 const packet=packetDB.rows.find(r=>r.ref===ref);
 if(packet)return {ref,what:packet.what[+es],result:packet.result[+es],links:packetSourceLinks(packet,es)};
 const notice=noticeRows.find(r=>r.ref===ref);
 if(notice){
  const summary=libraryBasics.notices[ref];
  return {ref,what:summary.what[+es],result:summary.result[+es],links:noticeLink(notice,es)};
 }
 const row=publicComplaints.find(r=>r.ref===ref);
 if(!row)return;
 const e=summaryFiles.find(f=>f.id===row.primary[0]&&f.b.refs.length===1&&f.b.refs[0]===ref);
 if(!e)return;
 return {ref,what:e.b.what[+es],result:e.b.result[+es],links:summaryEvidence(e,es)};
}
function comparePairReply(pair,es,files,which){
 const say=(en,sp)=>es?sp:en;
 if(pair.unclear)return say('Please give just the two complaint numbers to compare their allegations and documented results.','Indique solo los dos números de queja para comparar las alegaciones y los resultados documentados.');
 let rows=pair.refs.map(ref=>pairedRecord(ref,es));
 if(rows.some(r=>!r)||new Set(pair.refs).size!==2)
  return say('I need two distinct, verified complaint numbers. Check each year, number and letter suffix.','Necesito dos números de queja distintos y verificados. Compruebe el año, el número y la letra de cada referencia.');
 if(which!==undefined)rows=[rows[which]];
 const links=rows.map(r=>'- **'+r.ref+'** · '+r.links).join('\n');
 if(files)return answerWithReferences(es,say('Original documents for ','Documentos originales de ')+rows.map(r=>r.ref).join(say(' and ',' y '))+'.',links);
 const notes=rows.map(r=>'**'+r.ref+'**\n\n'+say('**Allegation**','**Alegación**')+' · '+r.what+'\n\n'+say('**Recorded result**','**Resultado documentado**')+' · '+r.result);
 notes.push(say('An allegation alone does not establish misconduct. A recommendation alone does not confirm discipline.','Una alegación por sí sola no demuestra una infracción. Una recomendación por sí sola no confirma una sanción.'));
 return answerWithReferences(es,notes.join('\n\n'),links);
}

// Compare reviewed records grouped by reference year. Keep final notices,
// provisional packet assessments and incomplete collections distinct.
const yearComparisonWords=new Set(('compare comparing comparison different difference differences between with in against for to and of versus vs many how what are there were was the number results totals total count counts by year years complaint complaints cases civilian reviewed records references packets allegations decisions outcomes findings substantiated sustained upheld final did more or fewer have than from '+
 'compareme comparame compara comparar comparacion diferencia diferencias entre con en de del y por para mas menos que hay el la las los ano anos cuantas cuantos fueron se hubo numero total totales quejas denuncias casos ciudadanas revisadas expedientes referencias resultados decisiones alegaciones finales comprobaron fundadas comprobadas sustentadas').split(' '));
// Use the discovery index's literal matches, never a count of allegations
// or incidents. Exclude files with mixed or absent reference years.
function compareTopicYears(q,years,es){
 // Use the same topic vocabulary for direct searches and comparisons.
 // Only strip a fully matched pair of years and a recognized request stem.
 const match=q.match(/^(?:please |por favor )?(compare|compara|comparar|how many|cuantas|cuantos|which|what|que) (.+?) (?:in |from |between |for |during |en |de |del |entre |para |durante )?\d{4} (?:versus|vs|and|y|con|compared (?:to|with)) (?:in |from |en |de |del )?\d{4}$/);
 if(!match)return '';
 const words=match[2];
 const phrase=archiveTopicPhrase('which '+words)||archiveTopicPhrase('que '+words)||
  words.replace(/^(?:(?:the|las|los) )?(?:(?:complaints|cases|reports|records|documents|files|pdfs|quejas|casos|registros|denuncias|archivos|expedientes|informes|documentos) (?:about |mentioning |mention |involving |sobre |de |que mencionan |mencionan )?)?/,'').replace(/ (?:complaints|cases|reports|records|files|documents|pdfs)$/,'');
 const index=archiveTopicIndex(phrase);
 if(index<0)return '';
 const refs=[],say=(en,sp)=>es?sp:en;
 // The generic electrical-weapon index is useful for comparisons, but a
 // reference to a stun gun cannot establish a Taser brand or count as a hit.
 const related=index===archiveTopicIndex('taser')&&!/\b(?:mentions?|mentioning|mencion[ae]n?|literal|exact|exacto)\b/.test(words)?archiveTopicIndex('stun gun'):-1;
 const lines=years.map(year=>{
  const sameYear=code=>{
   const keys=library[code>>8]?.cases;
   return keys?.length&&keys.every(key=>key.split(' ')[1]===year);
  };
  const pages=topicPages[index].filter(sameYear);
  const label='**'+year+'** · ';
  if(!pages.length){
   const code=related<0?undefined:topicPages[related].find(sameYear);
   if(code!==undefined){
    const doc=library[code>>8];
    refs.push('- '+ccSource(doc,code&255,year+say(' · Related term · ',' · Término relacionado · ')+doc.title));
    return label+say('No matching pages verified for Taser. A related page mentions an electrical weapon without verifying the brand. It is excluded from the count.','No pude verificar páginas con Taser. Una página relacionada menciona un arma eléctrica sin confirmar la marca. Se excluye del recuento.');
   }
   return label+say('No matching pages verified. This does not mean zero incidents.','No pude verificar páginas coincidentes. Esto no significa que no haya incidentes.');
  }
  const docs=new Set(pages.map(c=>c>>8));
  for(const code of pages.slice(0,3)){
   const doc=library[code>>8],page=code&255;
   refs.push('- '+ccSource(doc,page,year+' · '+doc.title));
  }
  return label+pages.length+say(pages.length===1?' matching page in ':' matching pages in ',pages.length===1?' página en ':' páginas en ')+docs.size+(es||docs.size===1?' PDF.':' PDFs.');
 });
 const note=say('Only files with case numbers from a single year are included. Text matches can include denials and cannot establish incident dates, misconduct or trends.',
  'Solo se incluyen archivos con números de caso de un solo año. Las coincidencias pueden incluir negaciones y no demuestran fechas de incidentes, infracciones ni tendencias.');
 return answerWithReferences(es,[say('Text matches for ','Coincidencias de texto sobre ')+topicDescription([index],es)+'.',...lines,note].join('\n\n'),refs.join('\n'));
}
function compareYears(q,es){
 const years=q.match(/\b(?:19|20)\d\d\b/g)||[];
 if(years.length!==2||years[0]===years[1])return '';
 const topics=compareTopicYears(q,years,es);
 if(topics)return topics;
 if(!q.split(' ').every(w=>years.includes(w)||yearComparisonWords.has(w)||w==='compared'))return '';
 if(!/\b(?:complaints?|cases|references|findings|outcomes|allegations|substantiated|sustained|quejas|denuncias|casos|resultados|comprobaron|comprobadas|fundadas|alegaciones)\b/.test(q))return '';
 const say=(en,sp)=>es?sp:en;
 const links=[];
 const lines=years.map(year=>{
  const label='**'+year+'** · ';
  if(year==='2025')return label+incomplete2025(es);
  if(year==='2026'){
   links.push('- '+guideLink(say('October 2026 review','Revisión de octubre de 2026'),packetLink(es)+'&group=S')+' · '+packetScope(es));
   return label+say('In the provisional October collection, '+packetSupported.length+' of '+packetDB.rows.length+' packets include a substantiated assessment or recommendation. These are not verified final decisions.',
    'En la colección provisional de octubre, '+packetSupported.length+' de '+packetDB.rows.length+' expedientes incluyen una evaluación o recomendación con alguna alegación comprobada. No se han verificado como decisiones finales.');
  }
  const records=publicComplaints.filter(r=>r.ref.slice(3,7)===year);
  const notices=noticeRows.filter(r=>r.ref.slice(3,7)===year);
  const count=records.length+notices.length;
  if(!count)return label+say('No count verified in this review. Missing records do not mean zero complaints.','No pude verificar una cifra en esta revisión. La falta de datos no significa que no haya quejas.');
  const finals=records.filter(r=>r.stage==='adjudication');
  const positive=finals.filter(r=>r.codes.includes('substantiated')).length+notices.filter(r=>r.code==='substantiated').length;
  for(const r of records){
   const [id,p]=r.source||r.primary;
   links.push('- '+ccSource({id},p,r.ref+' · '+ccLabels[r.stage][+es]));
  }
  for(const n of notices)links.push('- '+noticeLink(n,es));
  const lead=say('Distinct reviewed references','Referencias distintas revisadas')+' · '+count+'. ';
  const decisions=say('Verified final notices','Avisos finales verificados')+' · '+(finals.length+notices.length)+'. ';
  return label+lead+(finals.length+notices.length?decisions+say('With at least one substantiated finding','Con alguna alegación comprobada')+' · '+positive+'.':say('No final count verified.','No pude verificar una cifra final.'));
 });
 const note=say('These are reference years. The archive is incomplete, so I can’t calculate citywide totals or a year-to-year trend. Mixed decisions count once.','Son años de referencia. El archivo está incompleto y no hay datos comparables para calcular totales municipales ni tendencias anuales. Cada decisión mixta cuenta una vez.');
 links.push('- '+guideLink(say('Complaint Library','Biblioteca de quejas'),(es?'/es':'')+'/library/'));
 return answerWithReferences(es,[...lines,note].join('\n\n'),links.join('\n'));
}
function archiveComparison(questions,es){
 const q=roomClean(questions.at(-1));
 const results=/^(?:and |y )?(?:what (?:were|are) (?:their|the) (?:outcomes|findings|results|allegations)|results|outcomes|allegations|(?:cuales (?:son|fueron) )?(?:(?:los|sus) resultados|(?:las|sus) alegaciones))$/;
 // Do not turn a question about a previous file into an archive-wide finding.
 const penalty=/^(?:(?:and|then|so|y|entonces) )?(?:(?:was|were|did) (?:anyone|anybody|someone|they|an officer|either officer) (?:ever )?(?:get |face |receive )?(?:disciplined|discipline|punished|suspended|fired|a penalty)|(?:any|were there any) (?:penalties|consequences|sanctions)|hubo (?:alguna |algunas )?sancion(?:es)?|se sanciono a alguien|alguien fue sancionado|sancionaron a alguien)$/;
 if(/^(?:(?:do you have|are there|are the|is there|have you got) (?:the )?(?:complete|full) (?:numbers|counts|data|records|figures|totals)|(?:hay|tienen|tenemos|estan los) (?:datos|registros|numeros|recuentos|totales) completos) (?:for|from|in|de|del|en|para) 2025(?: yet| ya)?$/.test(q))
  return incomplete2025(es)+' '+guideLink(es?'Biblioteca de quejas':'Complaint Library',(es?'/es':'')+'/library/');
 if(results.test(q)||compareFileFollow(q)||penalty.test(q)){
  const prior=questions.slice(0,-1);
  const anchor=prior.slice().reverse().find(s=>!compareFileFollow(roomClean(s))&&!results.test(roomClean(s))&&!penalty.test(roomClean(s)));
  const pair=anchor&&comparisonPair(anchor);
  if(!pair&&penalty.test(q)&&prior.length&&topicDialogue(prior).index>=0)
   return es?'Una coincidencia de texto no verifica una sanción. Indique un número de queja para comprobarlo.':'A text match cannot establish discipline. Please give a complaint number so I can check the outcome.';
  if(pair){
   if(results.test(q))return comparePairReply(pair,es,false);
   const target=penalty.test(q)?roomClean(prior.at(-1)):q;
   const first=/\b(?:first|primer[ao]?)\b/.test(target),second=/\b(?:second|segund[ao])\b/.test(target);
   if(penalty.test(q)){
    if(!pair.unclear&&first!==second&&compareFileFollow(target)&&pair.refs.every(ref=>pairedRecord(ref))){
     const ref=pair.refs[second?1:0];
     const answer=caseFollowAnswer([ref,es?'¿Se sancionó a alguien?':'Was anyone disciplined?'],es);
     if(answer)return answer;
    }
    return es?'¿De cuál de los dos expedientes quiere saber si se impuso una sanción? Indique el número de queja.':'Which of the two cases should I check for discipline? Please give the complaint number.';
   }
   const both=/\b(?:both|two|ambos|ambas|dos|pdfs|documentos|originals|originales|sources|fuentes|links|enlaces|files|archivos)\b/.test(q);
   if(!first&&!second&&!both)return es?'¿Desea el PDF del primer expediente, del segundo o ambos?':'Do you want the first PDF, the second, or both?';
   return comparePairReply(pair,es,true,first===second?undefined:first?0:1);
  }
 }
 const pair=comparisonPair(q);
 if(pair)return comparePairReply(pair,es,compareFileWords.test(q)&&!breakdownQuestion.test(q));
 return compareYears(q,es);
}
