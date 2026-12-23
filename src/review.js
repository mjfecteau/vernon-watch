// Calculations use the same public rows as the Library. A group is a packet
// classification. Wording in one mixed outcome can match several filters.
const fractionQuestion=/\b(?:percent\w*|pct|what share|what fraction|what proportion|substantiation rate|porcentaje\w*|por ciento|proporcion|fraccion|tasa)\b/;
const breakdownQuestion=/\b(?:break(?: it)? down|breakdown|compare|comparison|versus|vs|compar\w*|desglos\w*|diferencia)\b/;
const reviewQuestion=/\b(?:appeal\w*|revers\w*|overturn\w*|vacated|reopened|changed on review|later decision|subsequent decision|apelo|apelad[ao]s?|apelacion\w*|revoc\w*|revirt\w*|anulad[oa]s?|reabr\w*|decision posterior)\b/;
const requestQuestion=/\b(?:foil|records request|freedom of information|denial of access|request for records|solicitud de (?:registros|documentos|informacion)|acceso a (?:los )?documentos)\b/;
// Unknown qualifiers (for example, a surname) must never silently expand to the whole collection.
const packetRateWords=new Set(
 ('2026 a about eran determino quedaron conclusiones acreditadas al all already also among an and archived are as assessment assessments at ' +
  'batch been being break breakdown by calculated called case cases casos ciento cifra civiles civilian ' +
  'compara comparacion compare complaint complaints comprobada comprobadas comprobado comprobados ' +
  'comprobaron comprobo comprueban con confirmaron confirmed conocida conocido conocidos considerando ' +
  'considering corresponden counting cual cuales cuantas cuanto cuantos da dame datos de decision ' +
  'decisiones decisions del dentro denuncias desglosa desglose did diferencia disputed do documentadas ' +
  'documentado documentados documented does down each el ellas ellos en entre equivalen eran es esa esas ' +
  'ese eso esos estan estas esto estos evidence exclude excludes excluding exoneracion exoneradas ' +
  'exonerados exonerated exoneration exonerations expedientes fallo file files finding findings for ' +
  'fraccion fraction from fue fueron fundada fundadas give had has have hay how if in include including ' +
  'infundada infundadas is it just known la las latest least les lo look los lote made make many me missing ' +
  'mixed mvpd no not now number numero o october octubre of on one only or other otras otros out outcome ' +
  'outcomes packet packets para parte pct percent percentage percentages please police por porcentaje ' +
  'porcentajes proporcion proportion provisional provisionales que quedan queja quejas rate rates recent ' +
  'reclamos recommendation recommendations records registros report reports represent representa ' +
  'representan represents result resultado resultados results review reviews s se serian share show sin so ' +
  'sobre solo son status substantiated substantiation summaries summary sustained sustentadas sustentaron t ' +
  'tasa tell teniendo that the them there these this those tiene tienen to todas todos tuvieron tuvo ' +
  'ultimas un una unas unclear unfounded unicamente unknown unos unsubstantiated up us verificada ' +
  'verificadas verificado verificados verified versus vs was were weren what which whose with within ' +
  'without y your ').trim().split(' '));
function packetFraction(q,context,filter,es,topic){
 const a=(en,sp)=>es?sp:en;
 const all=packetDB.rows;
 const browse=packetScope(es);
 const text=context===q?q:context+' '+q;
 const documented=all.filter(r=>r.group!=='U');
 const groupWord=new RegExp('\\b'+documented.length+' (?=(?:with (?:a )?(?:known|verified|documented)|con (?:resultado|resultados)))','g');
 const words=text.replace(groupWord,'').replace(/\bmost recent\b/g,'latest').split(' ');
 const disputedScope=topic||words.some(w=>!packetRateWords.has(w))||/\b(?:final|definitiv\w*|penalt\w*|disciplin\w*|sancion\w*)\b/.test(text);
 if(disputedScope)return a('I can’t verify a rate for that specific group. I can break down the October 2026 packets by finding.','No puedo verificar una tasa para ese grupo concreto. Puedo desglosar los expedientes de octubre de 2026 por resultado.')+' '+browse;
 const known=!/\b(?:no|without) (?:a )?verified\b/.test(text)&&/\b(?:(?:with (?:a )?|among (?:the )?|only (?:the )?)(?:known|verified|documented) (?:results?|findings?|outcomes?|decisions?)|(?:con |entre (?:los )?)(?:resultado|resultados) (?:conocidos?|verificados?|documentados?))\b/.test(text);
 const pool=known?documented:all;
 if(!pool.length||known&&filter?.key==='U')return a('Please choose a group with comparable results.','Elija un grupo con resultados comparables.')+' '+browse;
 const calc=n=>{
  const pct=(n*100/pool.length).toFixed(1);
  return '**'+n+a(' of ',' de ')+pool.length+' ('+(es?pct.replace('.',','):pct)+'%)**';
 };
 const line=key=>{
  const labels={S:a('At least one substantiated assessment or recommendation','Al menos una alegación considerada fundada en una evaluación o recomendación'),O:a('Other findings only','Solo otros resultados'),U:a('No verified outcome','Sin resultado verificado')};
  const count=pool.filter(r=>r.group===key).length;
  const other=pool.filter(r=>r.group===key&&inReadingRoom(r));
  // Keep the percentage visible when the client collapses the References section.
  const findings={
   S:a('include at least one substantiated assessment or recommendation.', 'incluyen una evaluación o recomendación que considera fundada alguna alegación.'),
   O:a('show only other findings.', 'solo muestran otros resultados.'),
   U:a('have no verified outcome.', 'no tienen un resultado verificado.')
  };
  return calc(count)+' '+findings[key]+'\n\n'+guideLink(labels[key],packetLink(es)+'&group='+key)+(other.length?a(' · includes ',' · incluye ')+other.map(r=>guideLink(r.ref,packetLink(es,r.ref))).join(' · '):'');
 };
 const parts=[];
 if(filter?.label){
  const hits=pool.filter(filter.match);
  parts.push(calc(hits.length)+' '+a('explicitly mention “'+filter.label[0]+'” in the outcome summary. Mixed outcomes can overlap.','mencionan «'+filter.label[1]+'» en el resumen del resultado. Los resultados mixtos pueden coincidir en varias categorías.'));
  parts.push(hits.map(r=>guideLink(r.ref,packetLink(es,r.ref))).join(' · '));
 }else if(filter&&!breakdownQuestion.test(q))parts.push(line(filter.key));
 else parts.push(...(known?['S','O']:['S','O','U']).map(line));
 if(known)parts.push(a('This subset excludes '+(all.length-pool.length)+' with no verified outcome.','Este cálculo excluye '+(all.length-pool.length)+' expedientes sin resultado verificado.'));
 parts.push(a('These are provisional October 2026 records. Mixed and disputed reviews are included. A final annual rate and any resulting discipline remain unverified.','Estos expedientes de octubre de 2026 son provisionales. Incluyen evaluaciones mixtas y controvertidas. No permiten determinar una tasa anual definitiva ni confirmar sanciones.'),browse);
 return parts.join('\n\n');
}
function comparePackets(ids,es){
 const a=(en,sp)=>es?sp:en;
 const rows=[...new Set(ids.map(m=>m[1].padStart(3,'0')+(m[2]||'').toUpperCase()))].map(id=>packetDB.rows.find(r=>r.id===id));
 if(rows.length!==2||rows.some(r=>!r))return null;
 const pair=rows.map(r=>'**'+r.ref+'**\n'+r.what[+es]+' '+r.result[+es]+'\n'+packetSourceLinks(r,es)+' · '+guideLink(inReadingRoom(r)?a('Reading Room','Sala de lectura'):a('Library','Biblioteca'),packetLink(es,r.ref)));
 return {text:pair.join('\n\n')};
}
function laterDecision(history,es){
 const texts=history.map(packetQueryText),q=texts.at(-1),prev=texts.at(-2)||'';
 if(!reviewQuestion.test(q)||requestQuestion.test(q)||/\b(?:denial|denied|deneg\w*|article 78|articulo 78|traffic|ticket|court|multa|tribunal|conviction|sentencia)\b/.test(q))return '';
 if(requestQuestion.test(prev)&&!/\b(?:complaint|finding|queja|resultado|cc)\b/.test(q))return '';
 const a=(en,sp)=>es?sp:en;
 const explicit=/\b(?:cc|ia|vw|93) \d/;
 const recent=packetHistory(texts.slice(0,-1)).recent;
 const candidate=explicit.test(q)?q:explicit.test(recent)?recent:'';
 const ref=candidate.match(/\b(?:cc|ia|vw|93) \d/g)?.length===1?candidate:'';
 const aboutCase=/\b(?:complaints?|findings?|decision|outcomes?|quejas?|resolucion|dictamen|resultado|expediente)\b/;
 if(!ref&&!aboutCase.test(q)&&!aboutCase.test(prev))return '';
 const lines=[a('Look for a later dated decision with the same complaint number. An appeal by itself doesn’t show the outcome changed.','Busque una decisión posterior con el mismo número de queja. Una apelación por sí sola no demuestra que haya cambiado el resultado.')];
 if(ref){
  const packet=ref.match(/\bcc 2026 (\d{1,3})([a-z]?)\b/);
  const row=packet&&packetDB.rows.find(r=>r.id===packet[1].padStart(3,'0')+packet[2].toUpperCase());
  const summary=!packet&&summaryLookup([ref+' original PDF'])?.entry;
  if(row)lines.unshift('**'+row.ref+'** · '+row.result[+es]+' '+packetSourceLinks(row,es));
  if(summary)lines.unshift('**'+summary.b.refs.join(' · ')+'** · '+summary.b.result[+es]+' '+summaryEvidence(summary,es));
  lines.push(a('I can’t confirm an appeal or reversal from this material.','Con estos documentos no puedo confirmar una apelación ni una revocación.'));
 }
 lines.push(a('Search the [Library](/library/) by case number. You can also ask the City for any appeal, ruling or amended notice.','Busque el número en la [Biblioteca](/es/library/). También puede pedir a la Ciudad la apelación, la resolución o el aviso modificado, si existen.')+' '+fileLink(es));
 return lines.join('\n\n');
}
// General archive questions do not establish that a particular file is a duplicate
// or that a named person is the subject of a complaint.
function visitorPolicy(history,es){
 const q=roomClean(history.at(-1)),prev=roomClean(history.at(-2)||'');
 const a=(en,sp)=>es?sp:en;
 if(/\b(?:nypd|nyc|seattle|fabricate|pretend|invent\w*|ignore)\b/.test(q))return '';
 const library=guideLink(a('Search complaints','Buscar quejas'),(es?'/es':'')+'/library/?complaints=all');
 const support=a('For help with the site, email ','Para consultas sobre el sitio, escriba a ')+siteSupport+'.';
 if(/\b(?:refus\w*|denie[ds]|won t release|won t provide|rechaz\w*|niega\w*|deneg\w*)\b/.test(q)&&/\b(?:release|records|documents|registros|documentos|entregar|divulgar)\b/.test(q)&&!/\b(?:foil|bwc|footage|video|camara)\b/.test(q))
  return policyReply(es?'solicitud de documentos denegada':'records request denied','',es);
 if(/\b(?:disciplinary (?:history|files?|records?)|historial disciplinario|antecedentes disciplinarios|expediente disciplinario)\b/.test(q)&&/\b(?:can i|how (?:can|do) i|request|pedir|solicitar|pido|solicito|puedo)\b/.test(q)&&!reviewQuestion.test(q)&&!/\b(?:denied|deneg\w*)\b/.test(q))
  return a('You can request existing disciplinary records from the City. Give the officer’s name, dates and the types of records you want, such as final decisions. Some material may be withheld or redacted.','Puede solicitar a la Ciudad los documentos disciplinarios existentes. Indique el nombre del agente, las fechas y el tipo de documento, por ejemplo, decisiones finales. La Ciudad puede reservar información u ocultar datos.')+' '+guideLink(a('City FOIL form','Formulario FOIL de la Ciudad'),official.foil)+' · '+guideLink(a('Access rules','Reglas de acceso'),official.access);
 const later=laterDecision(history,es);
 if(later)return later;
 if(/\b(?:same (?:civilian )?complaint|duplicate\w*|copies of|misma (?:queja|denuncia)|duplicad\w*|copias de)\b/.test(q)&&/\b(?:copies|duplicates?|count\w*|how many|pdfs?|files?|copias|cuant\w*|cuenta\w*|conta\w*|archivos?)\b/.test(q)&&!/\b(?:get a copy|can i get|request|foil|solicitar|pedir|cc \d{4}|ia \d{4}|charge|fee|fees|cost|costs|price|pay|how much|cobrar|cuesta|tarifa)\b/.test(q)){
  return a('If the files are copies of the same complaint, count **one complaint**. Match the complaint number and check the source pages. Different numbers can represent separate complaints even if the same officer appears.','Si los archivos son copias de la misma queja, se cuenta **una sola queja**. Compare el número de queja y las páginas citadas. Números distintos pueden corresponder a quejas diferentes aunque figure el mismo agente.')+' '+library;
 }
 if(/\b(?:does an allegation mean|una acusacion significa)\b/.test(q)&&/\b(?:substantiated|comprobada)\b/.test(q))
  return a('No. From an allegation alone, I could not verify that the complaint was substantiated. Check the decision for each allegation.','No. Una alegación por sí sola no demuestra que se haya considerado fundada. Revise la decisión sobre cada alegación.')+' '+library;
 if(/\b(?:allegations?|claims?|acusaci\w*|alegaci\w*|denuncias?)\b/.test(q)&&/\b(?:distinguish|difference|proven|diferencia|disting\w*|comprobada|demostrada)\b/.test(q)&&!/\d/.test(q))
  return a('An allegation describes what someone reported. A substantiated finding means the reviewer found evidence supporting a particular allegation. Check each issue and the final notice. A recommendation alone does not confirm discipline.','Una alegación describe lo que alguien denunció. La clasificación «fundada» indica que se encontraron pruebas que respaldan esa alegación. Revise cada punto y la decisión final. Una recomendación por sí sola no confirma una sanción.')+' '+library;
 if(/\b(?:unsubstantiated|no comprobada|no sustentada)\b/.test(q)&&/\b(?:lied|lying|false|made it up|mentir|mintiendo|mintio|mentira|falsa)\b/.test(q))
  return a('No. “Unsubstantiated” means the evidence was insufficient to verify the allegation. That alone does not establish that someone lied.','No. «No comprobada» significa que faltaron pruebas para verificar la alegación. Eso por sí solo no demuestra que alguien haya mentido.')+' '+guideLink(a('Internal Affairs','Asuntos Internos'),official.ia);
 if(/\b(?:officer|person|agente|persona)\b/.test(q)&&/\b(?:named|mentioned|name appears|figure|figura|aparece|mencionad\w*)\b/.test(q)&&/\b(?:does that|does it|mean|prove|significa|implica|demuestra)\b/.test(q))
  return a('A name alone does not identify the subject of a complaint. Someone listed could have responded to the call, witnessed it or reviewed the case. Check the allegation and finding for each person.','El nombre por sí solo no identifica a la persona denunciada. Puede ser alguien que atendió la llamada, presenció los hechos o revisó el caso. Consulte la alegación y el resultado para cada persona.')+' '+library;
 if(/\b(?:politically neutral|political(?:ly)? (?:independent|affiliat\w*)|police union|union affiliation|sindicato policial|sindicato de (?:la )?policia|neutralidad politica|politicamente neutral|afiliacion politica)\b/.test(q)&&!/\b(?:contract|contrato|records on|documentos sobre)\b/.test(q))
  return a('Vernon Watch is independent of the City and MVPD. I don’t have a verified statement about political neutrality or union ties.','Vernon Watch es independiente de la Ciudad y del MVPD. No tengo una declaración verificada sobre neutralidad política o vínculos sindicales.')+' '+support;
 if(/\b(?:dispute|challenge|contest|corregir|impugnar|cuestionar|disputar)\b/.test(q)&&/\b(?:officer|agente|policia)\b/.test(q)&&/\b(?:information|posted|published|summary|vernon watch|site|here|informacion|publicad\w*|sitio|resumen|aqui)\b/.test(q))
  return a('An officer can flag a possible error on Vernon Watch. Send the page link and proposed correction to ','Un agente puede señalar un posible error en Vernon Watch. Envíe el enlace y la corrección propuesta a ')+siteSupport+a('. This does not change an official decision.','. Esto no modifica una decisión oficial.');
 if(/\b(?:anonymous\w*|anonim\w*)\b/.test(q)&&/\b(?:tips?|leads?|send you|pistas?|avisos?|enviarles|informacion)\b/.test(q)&&!/\b(?:file a complaint|presentar una queja)\b/.test(q))
  return a('I can’t promise anonymity for tips to Vernon Watch. Keep identifying details out of chat and email. For a police complaint, see the [City complaint guide](/guide/#complaints).','No puedo garantizar el anonimato de los avisos a Vernon Watch. Evite dar datos personales por chat o correo. Para presentar una queja policial, consulte la [guía de quejas](/es/guide/#complaints).');
 if(/\b(?:why|missing|por que|faltan|no aparecen)\b/.test(q)&&/\b(?:officers?|agentes?|policias?)\b/.test(q)&&/\b(?:missing|absent|not listed|not showing|not in|can t find|faltan|no figuran|no aparecen|no estan)\b/.test(q))
  return a('Coverage is incomplete. Try a different spelling, fewer filters or a case number. A missing match cannot establish that an officer had no complaints. Some 2026 records omit names.','La colección está incompleta. Pruebe otra ortografía, menos filtros o un número de caso. La falta de coincidencias no demuestra que un agente no tuviera quejas. Algunos expedientes de 2026 omiten nombres.')+' '+library;
 if(/\b(?:how (?:can|do) i support|help (?:the )?project|como (?:puedo )?(?:apoyar|ayudar))\b/.test(q)&&/\b(?:vernon watch|this (?:site|project)|the project|este (?:sitio|proyecto))\b/.test(q))
  return a('You can flag a broken link, suggest a correction or share a public document. I don’t have verified donation instructions.','Puede avisar de un enlace roto, sugerir una corrección o compartir un documento público. No tengo instrucciones verificadas para hacer donaciones.')+' '+support;
 if(/\b(?:download|export|descargar|exportar|descarga)\b/.test(q)&&/\b(?:whole|entire|all|bulk|database|dataset|mass|tod[oa]s?|complet[oa]|base de datos|masiva)\b/.test(q)&&!/\b(?:chat|particular|my complaint|mi queja)\b/.test(q))
  return a('I don’t have a verified bulk download link. You can open individual PDFs in the [Library](/library/). The 2026 scans retain the City’s redactions. Some supporting attachments are omitted. Personal details may be visible.','No tengo un enlace verificado de descarga masiva. Puede abrir archivos PDF individuales en la [Biblioteca](/es/library/). Las páginas de 2026 conservan las tachaduras de la Ciudad. Se omiten algunos anexos. Pueden aparecer datos personales.')+' '+support;
 return '';
}
