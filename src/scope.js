// Archie scope and answer shape (2026-12-18).
//
// 1. Sources. Archie answers only from the complaint records and pages
//    published on Vernon Watch and from the City of Mount Vernon website.
//    Links to any other site are removed from every reply (the wording
//    stays, the outside destination does not).
// 2. Shape. The direct answer comes first, in complete sentences with no
//    links in it. Every link sits underneath, in a References section.
// 3. No model knowledge. A question that matches nothing in the records is
//    answered with a fixed "not found" or "out of scope" reply, never with
//    free model text. Jokes, poems and other off-task requests are refused.
//
// Rules 1 and 2 are applied to every reply in completion() (chat.js).
const archieSites=/(?:^|\.)(?:vernonwatch\.com|mountvernonny\.gov)$/i;
const archieLink=/\[([^\]\n]+)\]\(([^)\s]+)\)/g;
function inScopeUrl(url){
 if(/^(?:mailto|tel):/i.test(url))return true;
 if(!/^[a-z][a-z0-9+.-]*:/i.test(url))return true; // relative: this site
 try{
  if(archieSites.test(new URL(url).hostname))return true;
  // An outside address is allowed only when that exact address is already
  // published on a Vernon Watch page (build.js collects the list).
  return archiePublished.has(publishedKey(url));
 }catch{return false}
}
function publishedKey(url){return url.replace(/#.*$/,'').replace(/\/$/,'').toLowerCase()}
function scopeLinks(text){
 // A paragraph that is nothing but outside links goes away whole, so no orphan label is left behind.
 text=text.split(/\n{2,}/).filter(para=>{
  const links=[...para.matchAll(archieLink)];
  return !(links.length&&links.every(m=>!inScopeUrl(m[2]))&&!para.replace(archieLink,'').replace(/[\s·•|,;:.\-–—*]/g,''));
 }).join('\n\n');
 return text.replace(archieLink,(all,label,url)=>inScopeUrl(url)?all:label)
  // A bare outside URL (not a Markdown target) is dropped.
  .replace(/(^|[\s<])(https?:\/\/[^\s)>\]]+)/g,(all,lead,url)=>inScopeUrl(url)?all:lead);
}
// Move every link out of the answer and into a References section.
// Replies that already carry one (answerWithReferences) are left alone.
function referencesUnderneath(text,es){
 if(!text.includes('](')||/(?:^|\n)---\n/.test(text))return text;
 const paras=text.split(/\n{2,}/);
 // A sectioned listing (stand-alone bold headings over groups of rows, such
 // as "Filename matches" and "Unverified OCR matches") keeps its structure:
 // flattening it would hide which group a row belongs to.
 if(paras.some(p=>/^\*\*[^*\n]+\*\*$/.test(p.trim())))return text;
 const refs=[],seen=new Set(),body=[];
 const add=line=>{if(!seen.has(line)){seen.add(line);refs.push(line)}};
 for(const para of paras){
  const links=[...para.matchAll(archieLink)],t=para.trim();
  // Sentences without links, and tables (linked cells stay in place).
  if(!links.length||t.startsWith('|')){body.push(para);continue}
  const rest=para.replace(archieLink,'').replace(/[\s·•|]+/g,' ').trim();
  // A row made only of links stays together as one reference line.
  if(!rest){add('- '+t.replace(/\s*\n\s*/g,' · '));continue}
  // So does a row that starts with a link or with a bold label over links,
  // and a labelled row ("Role · [file](…) · [file](…)"), with any note.
  if(/^(?:\*\*[^*\n]+\*\*\s*)?\[/.test(t)||(/\)\s+·\s|\s·\s+\[/.test(t)&&!/[.!?…]["”’)]?$/.test(t)&&!/[.!?]\s/.test(rest))){add('- '+t.replace(/\s*\n\s*/g,' '));continue}
  // A sentence paragraph: keep the words, move the links underneath.
  let out='',at=0;
  for(const m of links){
   const before=para.slice(at,m.index),after=para.slice(m.index+m[0].length);
   out+=before;
   const startsSentence=!(out.trim())||/[.!?…:]["”’)]?\s*$/.test(out);
   const endsSentence=!after.trim()||/^\s*(?:·|\n|\[|[A-ZÁÉÍÓÚÑ¿¡])/.test(after);
   // A link standing alone between sentences is a pure reference.
   if(!(startsSentence&&endsSentence))out+=m[1];
   add('- '+m[0]);
   at=m.index+m[0].length;
  }
  out=(out+para.slice(at)).replace(/\*\*\s*\*\*/g,'').replace(/[ \t]*·[ \t]*(?=·|$)/gm,'')
   .replace(/^[ \t]*·[ \t]*/gm,'').replace(/[ \t]{2,}/g,' ').replace(/[ \t]+([.,;:!?])/g,'$1').trim();
  if(out)body.push(out);
 }
 if(!refs.length)return text;
 if(!body.length)body.push(es?'Estos son los registros y enlaces relacionados.':'Here are the related records and links.');
 return answerWithReferences(es,body.join('\n\n'),refs.join('\n'));
}
// In the answer itself (above References) a "**Label** · text" fragment
// reads as "**Label:** text"; a short plain "Label · names" line likewise.
function labelSentences(text){
 const cut=text.search(/(?:^|\n)---\n/);
 const lead=cut<0?text:text.slice(0,cut),rest=cut<0?'':text.slice(cut);
 return lead.replace(/^\*\*([^*\n]{2,60})\*\* · (?=\S)/gm,'**$1:** ')
  .replace(/^([A-ZÁÉÍÓÚÑ][^·:.\n*\[\]]{2,48}) · (?=[^·\n]+$)/gm,'$1: ')+rest;
}
function archieShape(text){
 if(typeof text!=='string'||!text)return text;
 const scoped=scopeLinks(text),es=wrongArchiveLanguage(scoped,false)||/[¿¡ñ]|\b(?:para|según|también|página|puede|usted|queja)\b/i.test(scoped);
 let shaped=labelSentences(referencesUnderneath(scoped,es));
 // A listing that opens on a heading gets one plain sentence first.
 if(/^\*\*[^*\n]+\*\*\n/.test(shaped)&&/\/library\/|\/records-room\/|#record-/.test(shaped))shaped=(es?'Estos son los registros que coinciden.':'Here are the matching records.')+'\n\n'+shaped;
 // When an outside link was removed, point to the Vernon Watch page that
 // lists the official sources instead.
 if(scoped!==text&&!shaped.includes('/resources/)')){
  const more='- '+(es?'[Las fuentes oficiales están enlazadas en la página de Recursos de Vernon Watch](/es/resources/)':'[Official sources are linked from the Vernon Watch Resources page](/resources/)');
  shaped=/(?:^|\n)---\n/.test(shaped)?shaped+'\n'+more:answerWithReferences(es,shaped,more);
 }
 return referencesLast(shaped);
}
// Nothing but reference lines may follow the References heading: any other
// paragraph found there moves up to the end of the answer.
function referencesLast(text){
 const at=text.search(/(?:^|\n)---\n/);
 if(at<0)return text;
 const body=text.slice(0,at),parts=text.slice(at).replace(/^\n?---\n+/,'').split(/\n{2,}/),keep=[],up=[];
 for(const part of parts){
  const t=part.trim();
  if(!t)continue;
  if(/^\*\*(?:References|Referencias)\*\*$/.test(t)||t.split('\n').every(line=>/^\s*[-*] /.test(line)))keep.push(t);else up.push(t);
 }
 if(!up.length)return text;
 const head=keep.find(k=>/^\*\*(?:References|Referencias)\*\*$/.test(k)),lines=keep.filter(k=>k!==head).join('\n');
 return [body.trimEnd(),...up].filter(Boolean).join('\n\n')+(lines?'\n\n---\n\n'+(head?head+'\n\n':'')+lines:'');
}
function scopeRefusal(es){
 return es
  ?'Solo puedo responder con los registros de quejas y las páginas publicadas en Vernon Watch y en el sitio web de la Ciudad de Mount Vernon, así que no puedo ayudarle con eso. Sí puedo describir una queja, decirle qué muestran los registros sobre un agente o un número de caso, o explicarle cómo presentar una queja.\n\n[Biblioteca de quejas](/es/library/) · [Índice por nombre](/es/database/?view=people) · [Guía de quejas](/es/guide/#complaints)'
  :'I can only answer from the complaint records and pages published on Vernon Watch and on the City of Mount Vernon website, so I can’t help with that. I can describe a complaint, tell you what the records show for an officer or a case number, or explain how to file a complaint.\n\n[Complaint Library](/library/) · [Name index](/database/?view=people) · [Complaint guide](/guide/#complaints)';
}
function notFoundReply(es){
 return es
  ?'No pude verificar eso en los registros consultables de Vernon Watch, así que no puedo responderlo. Solo respondo con los registros de quejas y las páginas publicadas aquí y en el sitio web de la Ciudad de Mount Vernon. Pruebe con un apellido o un número de caso.\n\n[Biblioteca de quejas](/es/library/) · [Índice por nombre](/es/database/?view=people)'
  :'I couldn’t verify that in the searchable records on Vernon Watch, so I can’t answer it. I only answer from the complaint records and pages published here and on the City of Mount Vernon website. Please try a last name or a case number.\n\n[Complaint Library](/library/) · [Name index](/database/?view=people)';
}
// Requests for entertainment or writing, as opposed to a question that
// quotes a joke or a story from a complaint.
const offTaskWork='poems?|haikus?|limericks?|songs?|lyrics|raps?|stor(?:y|ies)|jokes?|puns?|riddles?|essays?|recipes?|poemas?|canci(?:o|ó)n(?:es)?|cuentos?|chistes?|adivinanzas?|ensayos?|recetas?';
const offTaskAsk=new RegExp('^(?:(?:please|can you|could you|will you|would you|puedes|puede|podrias|podria|por favor|archie|hey|hi|hola) )*(?:tell|give|write|sing|compose|make|say|read|cuenta\\w*|dime|diga\\w*|escrib\\w*|haz\\w*|haga\\w*|cant\\w*|compon\\w*) (?:(?:me|us|nos|a|an|another|some|one|una?|otro|otra|algun\\w*|short|funny|little|good|corto|corta|gracios\\w*) )*(?:'+offTaskWork+')\\b');
// Requests for a personal judgement ("should I sue?") are not in the records either.
const adviceAsk=/\b(?:should|can|could) (?:i|we) (?:sue|press charges|get a lawyer|hire a lawyer|take legal action)\b|\bdo i (?:have a case|need a lawyer)\b|\b(?:debo|deberia|puedo) (?:demandar|contratar (?:a )?un abogado)\b|\btengo un caso\b/;
function offTaskRequest(clean){return offTaskAsk.test(clean)||adviceAsk.test(clean)}
// Words that mark a question as being about the records, the department or
// the City. Anything else is out of scope before any search or model call.
const archieTopic=/\b(?:fault|blame\w*|punish\w*|responsible|complain\w*|officers?|police\w*|cops?|detectives?|sergeants?|sgt|lieutenants?|captains?|commissioner|chief|mvpd|department|internal affairs|cases?|records?|files?|documents?|pdfs?|reports?|investigat\w*|allegation\w*|accus\w*|findings?|outcomes?|decisions?|notices?|substantiat\w*|unfounded|exonerat\w*|sustained|disciplin\w*|misconduct|force|arrest\w*|search\w*|stops?|stopped|pulled over|foil|footage|body ?cam\w*|cameras?|rights|doj|justice department|civilian|review board|ccrb|mount vernon|vernon watch|archive|library|reading room|city hall|city of|quej\w*|denunci\w*|agentes?|oficial\w*|policia\w*|expedientes?|registros?|archivos?|documentos?|informes?|investigaci\w*|hallazgos?|resultados?|decision\w*|avisos?|disciplina\w*|fuerza|detenci\w*|detuv\w*|derechos|grabaci\w*|camaras?|ciudad|biblioteca|sala de lectura|vehicles?|pursuits?|chase|tasers?|strip|handcuff\w*|injur\w*|overtime|traffic|tickets?|summons|warrants?|evidence|property|harass\w*|profil\w*|racial|discriminat\w*|firearms?|guns?|weapons?|crash\w*|collisions?|accidents?|dwi|drugs?|narcotic\w*|theft|assault\w*|domestic|shooting|custody|jail|booking|supervis\w*|training|polic(?:y|ies)|suspen\w*|terminat\w*|fired|reprimand\w*|penalt\w*|charges?|hearings?|arbitration|union|lawsuits?|settlements?|court|badges?|shield|patrol|dispatch\w*|witness\w*|victim\w*|incidents?|interview\w*|statements?|video|audio|recording\w*|placa|testigos?|victimas?|incidentes?|vehiculos?|persecuci\w*|armas?|sancion\w*|audiencias?|tribunal)\b/;
function inArchieScope(raw){
 const q=roomClean(raw);
 if(archieTopic.test(q)||/\b(?:cc|ia|uof|93) ?\d{2,4}\b/.test(q)||tokens(q).some(w=>w.length>3&&surnameSet.has(w)))return true;
 // A short keyword search is a search of the records, not a question
 // about the world; the records search answers it or says "not found".
 return q.split(' ').filter(Boolean).length<=3&&!/^(?:and|or|but|y|o|pero|what|who|whom|when|where|why|how|is|are|was|were|do|does|did|can|could|should|would|will|tell|give|write|que|quien|cuando|donde|por que|como|cual|es|son|puede|debo)\b/.test(q);
}
// "…against Officer First Last" where no part of the name is in the index.
const archieRank='officer|detective|det|sergeant|sgt|lieutenant|lt|captain|capt|po|chief|commissioner|deputy|inspector|oficial|agente|sargento|teniente|capitan|capitán|jefe';
const notAName=new Set(('mount vernon watch archie doj mvpd internal affairs city department justice new york police the this that these those i my me you your civilian complaint complaints review board hall court county westchester state federal library reading room guide foil la el los las ciudad departamento policia policía biblioteca '+archieRank.replace(/\|/g,' ')).split(' '));
function unknownPerson(raw,es){
 const m=String(raw).match(new RegExp('(?:\\b(?:'+archieRank+')\\.?|\\b(?:against|about|on|for|contra|sobre|de))\\s+((?:[A-ZÁÉÍÓÚÑ][\\p{L}\'’.-]*\\s+){0,3}[A-ZÁÉÍÓÚÑ][\\p{L}\'’-]+)','iu'));
 if(!m)return '';
 // Capital letters matter for the name itself, so re-read it case-sensitively.
 const words=m[1].split(/\s+/).filter(w=>/^[A-ZÁÉÍÓÚÑ]/.test(w)&&!notAName.has(w.toLowerCase().replace(/\.$/,'')));
 if(words.length<2)return '';
 if(words.some(w=>tokens(w).some(t=>surnameSet.has(t))))return '';
 const name=words.join(' ');
 return es
  ?'No encontré a nadie llamado **'+name+'** en el índice por nombre de Vernon Watch, así que no tengo registros de quejas que describir para ese nombre. Eso solo significa que el nombre no aparece en los registros publicados aquí. Revise la ortografía o pruebe con un apellido o un número de caso.\n\n[Índice por nombre](/es/database/?view=people) · [Biblioteca de quejas](/es/library/)'
  :'I couldn’t find anyone named **'+name+'** in the Vernon Watch name index, so I have no complaint records to describe for that name. That only means the name does not appear in the records published here. Please check the spelling, or try a last name or a case number.\n\n[Name index](/database/?view=people) · [Complaint Library](/library/)';
}
// Short fixed answers to simple questions about the site itself.
const findingWords=[
 ['unsubstantiated',/\b(?:unsubstantiated|not sustained|no comprobad\w*|sin comprobar|no fundamentad\w*)\b/,'Unsubstantiated means investigators could not verify the complaint.','“No sustentada” (unsubstantiated) significa que los investigadores no pudieron verificar la queja.'],
 ['substantiated',/\b(?:substantiated|sustained|comprobad\w*|fundamentad\w*|sustentad\w*)\b/,'Substantiated means the evidence supported the complaint.','“Sustentada” (substantiated) significa que las pruebas respaldaron la queja.'],
 ['exonerated',/\b(?:exonerated|exonerad\w*)\b/,'Exonerated means the conduct occurred but the department found no wrongdoing.','“Exonerada” (exonerated) significa que la conducta ocurrió, pero el departamento no encontró ninguna falta.'],
 ['unfounded',/\b(?:unfounded|infundad\w*)\b/,'Unfounded means the department found the event did not occur.','“Infundada” (unfounded) significa que el departamento concluyó que el hecho no ocurrió.']
 ,['procedural',/\b(?:procedural|de procedimiento|procesal)\b/,'Procedural means the finding concerns a policy or technique.','“De procedimiento” (procedural) significa que el resultado se refiere a una política o técnica.']
];
// One sentence for each finding the question names; with none named, the list of five.
function findingAnswer(q,es){
 let hits=findingWords.filter(w=>w[1].test(q));
 if(hits.some(w=>w[0]==='unsubstantiated')&&!/\b(?:substantiated|comprobad\w*)\b.*\b(?:unsubstantiated|no comprobad\w*)\b|\b(?:unsubstantiated|no comprobad\w*)\b.*\b(?:substantiated|comprobad\w*)\b/.test(q))hits=hits.filter(w=>w[0]!=='substantiated');
 if(hits.length)return hits.map(w=>w[es?3:2]).join(' ');
 return es?'Hay cinco resultados posibles: sustentada, no sustentada, exonerada, infundada y de procedimiento. Pregúnteme qué significa cualquiera de ellos.'
  :'There are five possible findings: substantiated, unsubstantiated, exonerated, unfounded and procedural. Ask me what any one of them means.';
}
function plainAnswer(question,es){
 const q=roomClean(question),base=es?'/es':'';
 if(caseReferences(question).length)return null;
 const guide=guideLink(es?'Guía de quejas':'Complaint guide',base+'/guide/');
 if(/\b(?:what does|what is|meaning of|define|que significa|que es|que quiere decir|significado de)\b/.test(q)&&!/\b(?:officer|against|how many|cuantas|agente|contra|final notice)\b/.test(q)&&q.split(' ').length<9){
  if(findingWords.some(w=>w[1].test(q)))return {kind:'resident-guide',text:findingAnswer(q,es)+'\n\n'+guide};
 }
 if(/\b(?:complaint|queja|denuncia)\b/.test(q)&&/\b(?:mean|means|prove|proves|proof|significa|demuestra|prueba)\b/.test(q)&&/\b(?:wrong|guilty|misconduct|bad|malo|mal|culpable|falta|indebida)\b/.test(q)&&!/\b(?:file|filing|presentar|presento)\b/.test(q))
  return {kind:'resident-guide',text:(es
   ?'No. Una queja es una acusación y por sí sola no demuestra una falta. El resultado de la investigación indica qué concluyó el departamento.'
   :'No. A complaint is an allegation, and a complaint alone does not prove misconduct. The finding at the end of the investigation says what the department concluded.')+'\n\n'+guide};
 // What happens after filing, and how long it takes: the department guide's own two facts.
 const filed=/\b(?:complaints?|quejas?|denuncias?|investigations?|investigacion\w*)\b/.test(q);
 const after=/\b(?:what happens (?:after|once|when|next)|happens after|after i (?:file|filed|submit|complain)|what comes next|que pasa (?:despues|luego|cuando)|despues de presentar)\b/.test(q);
 const howLong=/\b(?:how long|cuanto (?:tarda|tiempo|dura))\b/.test(q)&&/\b(?:investigation|investigacion|take|takes|tarda|dura)\b/.test(q)&&!/\b(?:do i have|deadline|foil|records?|footage|video|tengo|plazo)\b/.test(q);
 if(filed&&(after||howLong)){
  const time=es?'La guía del departamento prevé un primer contacto en dos días hábiles y, normalmente, entre 30 y 90 días de investigación.':'The department’s guide describes contact within two business days and a typical investigation of 30–90 days.';
  const text=howLong&&!after?time+(es?' Los plazos pueden variar.':' Timing can vary.')
   :(es?'Asuntos Internos o un supervisor revisa la queja, reúne pruebas, entrevista a testigos y redacta un informe. ':'Internal Affairs or a supervisor reviews the complaint, gathers evidence, interviews witnesses and writes a report. ')+time+(es?' Si la Ciudad puede comunicarse con usted, le enviará por escrito los resultados, y usted tiene derecho a solicitar el expediente completo de la queja.':' If the City can reach you, it sends a written statement of its findings, and you have the right to request the entire complaint file.');
  return {kind:'resident-guide',text:text+'\n\n'+guideLink(es?'Cómo funciona el proceso':'How the process works',base+'/guide/#process')};
 }
 const say=(en,sp,...links)=>({kind:'resident-guide',text:(es?sp:en)+(links.length?'\n\n'+links.join(' · '):'')});
 if(/\banonym\w*|\banonim\w*/.test(q)&&q.split(' ').length<13&&/\b(?:file|filing|complain\w*|report|present\w+|quejas?|denuncia\w*)\b/.test(q)&&!/\b(?:how|como|foil|records?|tips?|phone|number|telefono|numero|name|nombre)\b/.test(q))
  return say('Yes. Anyone can file a complaint, including anonymously. Include the date, the location and what happened. If you want follow-up, leave your name and phone number.','Sí. Cualquier persona puede presentar una queja, incluso de forma anónima. Indique la fecha, el lugar y lo que ocurrió. Si desea seguimiento, deje su nombre y teléfono.',guideLink(es?'Cómo presentar una queja':'How to file a complaint',base+'/guide/#complaints'),guideLink(es?'Formularios de la Policía':'Police Form Center',official.filing));
 const words=q.split(' ').length,ia=/\b(?:internal affairs|iab|iau|asuntos internos)\b/.test(q);
 const iaLink=guideLink(es?'Asuntos Internos':'Internal Affairs',official.ia),forms=guideLink(es?'Formularios de la Policía':'Police Form Center',official.filing);
 // Phone number and address of Internal Affairs.
 if(words<12&&(ia||/\b(?:complain|complaint|queja)\b/.test(q))&&/\b(?:phone|number|call|telefono|numero|llamar|llamo)\b/.test(q)&&!/\b(?:case|complaint|badge|caso|placa) number\b|\bnumero de (?:caso|queja|placa)\b/.test(q)&&!/\b(?:how many|cuant\w+)\b/.test(q))
  return say('MVPD Internal Affairs is at 914-665-2599. After hours, call 914-665-2521 and ask for a supervisor.','El teléfono de Asuntos Internos del MVPD es 914-665-2599. Fuera del horario de oficina, llame al 914-665-2521 y pida un supervisor.',iaLink);
 if(words<12&&ia&&/\b(?:address|where is|located|location|direccion|donde (?:esta|queda))\b/.test(q))
  return say('MVPD Internal Affairs is at 2 Roosevelt Square North, Mount Vernon, NY 10550. You can also call 914-665-2599.','Asuntos Internos del MVPD está en 2 Roosevelt Square North, Mount Vernon, NY 10550. También puede llamar al 914-665-2599.',iaLink);
 // FOIL: appeal and response time.
 const foil=/\b(?:foil|freedom of information|libertad de informacion|records request|solicitud de (?:registros|documentos|informacion))\b/.test(q);
 if(foil&&words<12&&/\b(?:how (?:do|can|should) i appeal|how to appeal|como (?:apelo|apelar|puedo apelar))\b/.test(q)&&!/\b(?:article 78|articulo 78|court|tribunal|after|despues)\b/.test(q))
  return say('Appeal in writing within 30 days of the denial to Brian G. Johnson, Corporation Counsel, One Roosevelt Square, Room 111, Mount Vernon, NY 10550. The City then has 10 business days to give access or explain the denial in writing. A missed response deadline also counts as a denial.',
   'Apele por escrito dentro de los 30 días de la denegación ante Brian G. Johnson, Corporation Counsel, One Roosevelt Square, Room 111, Mount Vernon, NY 10550. La Ciudad tiene entonces 10 días hábiles para dar acceso o explicar la denegación por escrito. No responder a tiempo también cuenta como denegación.',
   guideLink(es?'Pasos y modelos FOIL':'FOIL steps and sample letters',base+'/resources/#foil'));
 if(foil&&words<12&&/\b(?:how long|how soon|how many days|when|cuanto (?:tarda|tiempo)|cuantos dias)\b/.test(q)&&!/\b(?:appeal|apel\w+|denied|deneg\w+|keep|kept|retain\w*|footage|bwc|body|camera|video|do i have|grabaciones|camaras?|tengo)\b/.test(q))
  return say('The City must answer within five business days of a written request: it gives access, denies it in writing, or acknowledges the request with an estimated date.',
   'La Ciudad debe responder dentro de cinco días hábiles desde la solicitud escrita: da acceso, lo deniega por escrito o acusa recibo con una fecha estimada.',
   guideLink(es?'Pasos y modelos FOIL':'FOIL steps and sample letters',base+'/resources/#foil'));
 // Body-camera footage: how to get it and how long it is kept.
 const bodycam=/\b(?:body ?cam\w*|body worn|bwc|camaras? corporal\w*)\b/.test(q)&&/\b(?:videos?|footage|recordings?|grabaciones)\b/.test(q);
 const footage=guideLink(es?'Solicitar grabaciones':'Request footage',base+'/guide/#footage');
 if(bodycam&&words<12&&/\b(?:how long|cuanto tiempo)\b/.test(q)&&/\b(?:kept|keep|keeps|retain\w*|stored|conserv\w+|guard\w+)\b/.test(q)&&!/\b(?:foil|request|do i have|solicit\w+|tengo)\b/.test(q))
  return say('MVPD’s published policy lists 180 days for routine traffic stops, 730 days for misdemeanor reports and 3,650 days for felony and DWI reports. New York’s schedule sets a six-month minimum, which is not an automatic deletion date, so you can still request older footage.',
   'La política publicada del MVPD indica 180 días para controles de tránsito rutinarios, 730 días para informes de delitos menores y 3.650 días para delitos graves y casos de conducción bajo los efectos del alcohol. El calendario de Nueva York fija un mínimo de seis meses, que no es una fecha de borrado automático, así que aún puede solicitar grabaciones más antiguas.',footage);
 if(bodycam&&words<12&&/\b(?:how (?:do|can) i (?:get|request|obtain|see)|request|get|obtain|como (?:obtengo|solicito|pido|consigo)|solicitar|pedir)\b/.test(q)&&!/\b(?:every|all|each|who|access log|audit|todos|quien|how long|deadline|do i have|after|cuanto tiempo|plazo|tengo)\b/.test(q))
  return say('Right after the encounter, file a Freedom of Information Law (FOIL) request with the City of Mount Vernon for all responding officers’ body-worn camera (BWC) footage, including audio. Ask the City to preserve the recordings and give the date, time and location.',
   'Justo después del encuentro, presente a la Ciudad de Mount Vernon una solicitud FOIL de las grabaciones de las cámaras corporales de todos los agentes que acudieron, incluido el audio. Pida a la Ciudad que conserve las grabaciones e indique la fecha, la hora y el lugar.',footage);
 // Simple catalog counts.
 if(words<10&&/\b(?:how many|cuant\w+)\b/.test(q)&&/\b(?:decision notices?|final notices?|notices|avisos|decisiones finales)\b/.test(q)&&!/\b(?:substantiated|sustained|exonerated|unfounded|comprobad\w*|sustentad\w*|20\d\d)\b/.test(q))
  return {kind:'catalog',text:(es?'Hay **'+noticeRows.length+' decisiones finales** en la biblioteca.':'There are **'+noticeRows.length+' decision notices** in the library.')+'\n\n'+guideLink(es?'Decisiones finales':'Decision notices',base+'/library/?complaints=decisions')};
 if(words<11&&/\b(?:how many|cuant\w+)\b/.test(q)&&/\b(?:reading room|sala de lectura)\b/.test(q))
  return {kind:'catalog',text:(es?'La Sala de lectura tiene **'+(stats.documents-complaintFileIds.size)+' documentos del departamento**.':'The Reading Room has **'+(stats.documents-complaintFileIds.size)+' department files**.')+'\n\n'+guideLink(es?'Sala de lectura':'Reading Room',base+'/records-room/department/')};
 if(words<8&&/\b(?:article|articulo) 78\b/.test(q)&&/^(?:what (?:is|s)|explain|define|que es|explique)\b/.test(q))
  return say('Article 78 is how you ask New York State Supreme Court to review a City decision, such as a denied records request. You must first appeal to the City in writing within 30 days. After that, the usual court deadline is four months from the final decision.',
   'El artículo 78 permite pedir a la Corte Suprema del Estado de Nueva York que revise una decisión de la Ciudad, como la denegación de una solicitud de documentos. Primero debe apelar por escrito ante la Ciudad dentro de 30 días. Después, el plazo judicial habitual es de cuatro meses desde la decisión definitiva.',
   guideLink(es?'Pasos del artículo 78':'Article 78 steps',base+'/resources/#article-78'),guideLink(es?'Formularios del artículo 78':'Fillable Article 78 packet','/resources/mount-vernon-article-78.pdf'));
 if(words<8&&/\b(?:complaint (?:packet|file)s?|expediente de (?:la |una )?queja)\b/.test(q)&&/^(?:what (?:is|s|are)|define|que es)\b/.test(q))
  return say('A complaint packet is the set of papers the City released for one complaint, such as the complaint form, the review and the findings. The library has 55 of them from 2026, and some pages are omitted or redacted.',
   'Un expediente de queja es el conjunto de documentos que la Ciudad entregó sobre una queja, como el formulario, la revisión y las conclusiones. La biblioteca tiene 55 de 2026, y algunas páginas están omitidas o tachadas.',
   guideLink(es?'Expedientes de 2026':'2026 complaint files',base+'/library/?complaints=2026'));
 // The complaint form and the handgun policy by name.
 if(words<8&&/\bmv ia 1\b/.test(q)&&/\b(?:what|que)\b/.test(q))
  return say('MV-IA-1 is the MVPD employee complaint form. It starts on page 5 of the City’s complaint packet.','MV-IA-1 es el formulario de quejas contra empleados del MVPD. Empieza en la página 5 del paquete de quejas de la Ciudad.',
   guideLink(es?'Formulario MV-IA-1':'Fillable MV-IA-1 form','/guide/mvpd-complaint-en.pdf#page=5'),guideLink(es?'Formulario en español':'Spanish form','/guide/mvpd-complaint-es.pdf'));
 if(words<9&&/\b(?:handgun|firearms?|gun|pistola|arma corta|armas? de fuego)\b/.test(q)&&/\b(?:policy|policies|procedure|politica\w*|procedimiento)\b/.test(q))
  return say('MVPD’s handgun policy is procedure 2.044-7, and it is in the Reading Room.','La política del MVPD sobre armas cortas es el procedimiento 2.044-7, y está en la Sala de lectura.',
   guideLink(es?'2.044-7 · Armas cortas':'2.044-7 · Handgun policy','/records-room/c4a368ee7f2a159ab001.pdf'));
 // The collection has no policy titled use of force; say so and point to the two related ones.
 if(/\b(?:use of force|uso de (?:la )?fuerza)\b/.test(q)&&/\b(?:policy|policies|procedure|rules?|politica\w*|procedimiento|normas?)\b/.test(q)&&q.split(' ').length<11)
  return {kind:'resident-guide',text:(es
   ?'No encontré en la colección una política titulada “uso de la fuerza”. La Sala de lectura sí tiene dos políticas relacionadas del MVPD: la 2.043-3, sobre armas menos letales autorizadas, y la 2.044-7, sobre armas cortas.'
   :'I couldn’t find a policy titled “use of force” in the collection. The Reading Room does have two related MVPD policies: 2.043-3 on authorized less-lethal weapons and 2.044-7 on handguns.')
   +'\n\n'+guideLink(es?'2.043-3 · Armas menos letales':'2.043-3 · Less-lethal weapons','/records-room/d679d47490e8e309b392.pdf')+' · '+guideLink(es?'2.044-7 · Armas cortas':'2.044-7 · Handgun policy','/records-room/c4a368ee7f2a159ab001.pdf')+' · '+guideLink(es?'Sala de lectura':'Reading Room',base+'/records-room/')};
 const cam=/\b(?:body ?cam\w*|body worn|bwc|camaras? corporal\w*)\b/,video=/\b(?:videos?|footage|recordings?|grabaciones)\b/,here=/\b(?:collection|archive|library|site|here|vernon watch|coleccion|archivo|biblioteca|sitio|aqui)\b/;
 if(cam.test(q)&&video.test(q)&&(here.test(q)||/^(?:are there|do you have|hay|tienen|tiene)\b/.test(q))&&!/\b(?:request|get|obtain|how|solicit\w*|pedir|como|policy|politica)\b/.test(q))
  return {kind:'resident-guide',text:(es
   ?'No. Vernon Watch publica documentos, no videos. La colección sí incluye las políticas del MVPD sobre cámaras corporales, y la guía explica cómo solicitar las grabaciones a la Ciudad.'
   :'No. Vernon Watch publishes documents, not video. The collection does include MVPD’s body-camera policies, and the guide explains how to request footage from the City.')
   +'\n\n'+guideLink(es?'Solicitar grabaciones':'Request footage',base+'/guide/#footage')+' · '+guideLink(es?'Recursos':'Resources',base+'/resources/')};
 if(/\b(?:what|which|que|cuales)\b/.test(q)&&/\b(?:policies|politicas)\b/.test(q)&&(here.test(q)||/\b(?:do you have|are there|tienen|tiene|hay)\b/.test(q))&&q.split(' ').length<10)
  return {kind:'resident-guide',text:(es
   ?'La colección incluye las políticas y el manual del MVPD, incluidas las políticas sobre cámaras corporales. Están en la página de Recursos y en la Sala de lectura.'
   :'The collection includes MVPD department policies and the department manual, including the body-camera policies. You can find them on the Resources page and in the Reading Room.')
   +'\n\n'+guideLink(es?'Recursos':'Resources',base+'/resources/')+' · '+guideLink(es?'Sala de lectura':'Reading Room',base+'/records-room/')};
 if(/\b(?:drivers?|driver s|driving|de conducir)\b/.test(q)&&/\b(?:licen[sc]e|licencia)\b/.test(q)&&/\b(?:get|renew|apply|obtain|replace|obtener|renovar|sacar|solicitar)\b/.test(q))
  return {kind:'unverified',text:scopeRefusal(es)};
 return null;
}
function sentenceList(text){
 const parts=[];
 for(const piece of String(text||'').split(/(?<=[.!?])\s+(?=[A-ZÁÉÍÓÚÑ¿¡“"])/)){
  if(parts.length&&/\b(?:Sgt|Lt|Det|Capt|Mr|Mrs|Ms|Dr|No|Ofc|Sr|Sra|P\.O)\.$/.test(parts.at(-1)))parts[parts.length-1]+=' '+piece;
  else parts.push(piece);
 }
 return parts;
}
const firstSentences=(text,n)=>sentenceList(text).slice(0,n).join(' ');
// What the published library summary says about each file, in sentences.
// When a name is given, the outcome is the part that concerns that person.
function recordDescriptions(items,es,person='',limit=3){
 const rows=[],surname=person.replace(/ #\d+$/,'').split(' ').at(-1);
 const outcome=text=>{
  const parts=sentenceList(text);
  const own=surname.length>3?parts.filter(p=>p.includes(surname)&&!/spells the surname|apellido/.test(p)):[];
  return (own.length?own:parts).slice(0,2).join(' ').replace(/^It exonerated/,'Internal Affairs exonerated').replace(/^Exoneró/,'Asuntos Internos exoneró');
 };
 for(const item of items){
  const id=libraryBasics.records[item.id]?item.id:String(item.url||'').match(/\/([0-9a-f]{20})\.pdf/)?.[1];
  const b=id&&libraryBasics.records[id];
  if(!b||!b.what?.[+es]||rows.some(r=>r.ids.includes(id)))continue;
  const ref=(b.refs||[]).join(', '),text=[b.what[+es],b.result?.[+es]].filter(Boolean).join(' ');
  const twin=rows.find(r=>r.ref===ref&&r.text===text);
  if(twin)twin.ids.push(id);else rows.push({ids:[id],role:item.role,silent:surname.length>3&&b.who.length>1&&!text.includes(surname)&&!/^(?:Investigation or|Investigación o)/.test(item.role||''),ref,text,what:b.what[+es],result:b.result?.[+es]||''});
 }
 if(!rows.length)return [];
 // One entry per case, numbered cases first, even when a case has several PDFs.
 const groups=[];
 for(const r of rows){
  const same=r.ref&&groups.find(g=>g.ref===r.ref);
  if(same)same.ids.push(...r.ids);else groups.push({...r,ids:[...r.ids]});
 }
 groups.sort((x,y)=>Number(!!y.ref)-Number(!!x.ref));
 const out=groups.slice(0,limit).map(r=>'**'+[...new Set([r.ref||(es?'Documento interno':'Department file'),r.role].filter(Boolean))].join(' · ')+':** '+[firstSentences(r.what,1),outcome(r.result),r.silent?(es?'El resumen no menciona a '+surname+' por su nombre.':'The summary does not mention '+surname+' by name.'):''].filter(Boolean).join(' '));
 if(groups.slice(0,limit).reduce((n,g)=>n+g.ids.length,0)<items.length)out.push(es?'Hay más registros enlazados abajo.':'More records are linked below.');
 return out;
}

// "What did you mean?", "huh?" — ask the visitor to rephrase instead of refusing.
function vagueRequest(raw){
 const q=roomClean(raw);
 return q.split(' ').filter(Boolean).length<=6&&/^(?:(?:hmm+|um+|uh+|eh|mmm+|ok|okay|so|and|y|pues|bueno) )*(?:huh|what|que|como|what did you mean|what do you mean|what does that mean|i don t understand|i dont understand|i don t get it|no entiendo|no entendi|que quieres decir|que quiere decir|que significa eso|say that again|come again|repite|repita|otra vez)$/.test(q);
}

// "What happened in CC-2023-37?" then "Who was found at fault?": a short follow-up
// with no case number of its own is asked about the case just discussed.
const caseFollowWords=/\b(?:fault|blame\w*|found|findings?|outcome|results?|happen\w*|decid\w*|decision|disciplin\w*|punish\w*|penalt\w*|officers?|complain\w*|allegation\w*|alleged|investigat\w*|charged|named|involved|responsible|substantiated|sustained|exonerated|unfounded|he|she|they|him|her|them|culpa|culpable|resultado|paso|sancion\w*|agentes?|alegacion\w*|investig\w*|implicad\w*|ella|ellos)\b/;
// "How many complaints were substantiated?" is a question about the whole
// archive. It gets the overall count even when the visitor has just asked
// about one officer or case, unless the question itself points at someone.
function overallCountQuestion(question){
 const q=roomClean(question);
 if(!/\b(?:how many|cuantas|cuantos)\b/.test(q)||!/\b(?:complaints?|quejas?|denuncias?)\b/.test(q))return false;
 if(!/\b(?:substantiated|sustained|upheld|comprobad\w*|comprobaron|fundad\w*|sustentad\w*|sustanciad\w*|sostenid\w*)\b/.test(q))return false;
 if(/\b(?:against|him|her|his|hers|he|she|they|them|their|this|that|these|those|officer|officers|contra|ella|ellos|su|sus|este|esta|estos|estas|ese|esa|esos|esas|aquell\w*|agente|agentes)\b/.test(q))return false;
 if(caseReferences(question).length||tokens(q).some(w=>w.length>3&&surnameSet.has(w)))return false;
 return true;
}
function caseFollowUp(questions){
 if(questions.length<2)return null;
 const now=questions.at(-1),before=questions.at(-2),refs=caseReferences(before);
 if(refs.length!==1||caseReferences(now).length)return null;
 const q=roomClean(now),words=q.split(' ').filter(Boolean);
 if(words.length>9||!caseFollowWords.test(q)||offTaskRequest(q)||inferTaskOffline(questions,false).matched)return null;
 if(tokens(q).some(w=>w.length>3&&surnameSet.has(w)))return null;
 // "How do I file a complaint?" is a new question, not a follow-up about the case.
 if(/\b(?:how (?:do|can|to|should)|file|filing|request|foil|como|presentar|solicitar)\b/.test(q))return null;
 return [...questions.slice(0,-1),now.replace(/[?¿\s]+$/,'')+' in '+refs[0].raw+'?'];
}
