// Dated official guidance is separate from both complaint files and officer counts.
const official={
 repeal:'https://www.nycourts.gov/reporter/3dseries/2025/2025_01009.htm',
 notice:'https://www.mountvernonny.gov/DocumentCenter/View/11138/ORG-7-8-INTERNAL-AFFAIRS#page=3',
 generalNotice:'https://www.mountvernonny.gov/DocumentCenter/View/11191/2061-2-Civilian-Complaints#page=2',
 disciplinary:'https://www.nysenate.gov/legislation/laws/PBO/86',
 filing:'https://www.mountvernonny.gov/FormCenter/Police-6',
 ia:'https://www.mountvernonny.gov/530/Internal-Affairs',
 procedure:'https://www.mountvernonny.gov/DocumentCenter/View/11191/2061-2-Civilian-Complaints',
 booklet:'https://www.mountvernonny.gov/DocumentCenter/View/1248/Civilian-Complaint-Form-English---Fillable',
 mayor:'https://www.mountvernonny.gov/200/Mayors-Office',
 foil:'https://www.mountvernonny.gov/FormCenter/Law-23/FOIL-Request-Online-Form-77',
 rules:'https://opengovernment.ny.gov/freedom-information-law',
 deadlines:'https://www.nysenate.gov/legislation/laws/PBO/89',
 access:'https://www.nysenate.gov/legislation/laws/PBO/87',
 policy:'https://www.mountvernonny.gov/DocumentCenter/View/11291/3170-USE-OF-BODY-WORN-CAMERAS',
 report:'https://www.justice.gov/crt/case-document/findings-report-investigation-mount-vernon-police-department',
 update:'https://www.justice.gov/opa/pr/us-department-justices-civil-rights-division-dismisses-biden-era-police-investigations-and'
};
const footageRequest='Under New York’s Freedom of Information Law, I request electronic copies of all available MVPD body-worn camera video and audio for the incident on [date] between [start and end time, time zone] at [location]. The incident or report number is [number, if known]. Please preserve the recordings and the related logs while you process this request. Please include every responding officer, including [names or shield numbers, if known].\n\nFor each recording, please also provide the existing evidence audit trail or electronic chain-of-custody log from creation through the date of this request. Please include any recorded evidence and device IDs, timestamps with time zones, user or system identifiers, uploads, access, playback, exports, sharing, changes to retention or status, and any recorded deletion events. Please include existing records identifying the applicable retention category and any holds.\n\nIf a recording is unavailable, please provide any remaining logs or records documenting its disposition. Please release all disclosable portions, explain the legal basis for any withholding, and include appeal instructions. Please notify me before incurring fees.';
const historyNote='On May 21, 2025, DOJ announced it would close the investigation and retract the constitutional findings. Please read the 2024 report as a historical document. [DOJ report and May 2025 update in the Vernon Watch guide](/guide/#report)';
const reportPath='/guide/doj-mount-vernon-2024.pdf';
const reportSummary='In its December 12, 2024 report, the Justice Department found excessive force, unlawful arrests and unlawful strip and body cavity searches. It also raised concerns about vehicle stops, evidence handling and racial discrimination. The report discussed gaps in supervision, training and accountability.';
const camExplanation='MVPD Procedure 3.170, revised February 1, 2019, describes an automatic access log for each body-camera evidence file on page 9. The log can show events such as upload, access, playback or export, with timestamps and user or system identifiers. Ask for it separately from the video. An access event alone does not show how much someone watched. A status change alone cannot prove deletion or intent.';
const idsExplanation='The June 2022 Axon Evidence guide distinguishes the external user ID from the badge number. The external ID identifies an account and is fixed after creation. An agency assigns the badge value separately. Ask for existing records that explain the identifiers before attributing an event to a person.';
const mayorInfo='Mount Vernon, New York’s mayor is Shawyn Patterson-Howard, according to the City’s directory checked December 13, 2026.';
const filingSteps='Choose “Mount Vernon Police Department Civilian Complaint Form” in the City’s Police Form Center, or call Internal Affairs at 914-665-2599. Give the date, time, location, what happened, and any known officer or witness information. You can file anonymously, though follow-up may be limited. Submit personal details directly to the City. This archive cannot file a complaint for you.';
const processInfo='Internal Affairs or a supervisor reviews the complaint, gathers evidence, interviews witnesses and writes a report. The department’s guide describes contact within two business days and a typical investigation of 30–90 days. Procedure 2.061-2 separately describes a 15-day report requirement. Timing can vary. The Chief reviews the report.';
const findingInfo='An allegation is a claim. A substantiated complaint was supported. Unsubstantiated means the department could not verify it. Exonerated means the conduct occurred and the department found no wrongdoing. Unfounded means it determined the reported event did not occur. Procedural concerns a policy or technique. A recommendation does not establish the final action.';

const guideLink=(label,href)=>'['+label+']('+href+')';
const auditLinks=guideLink('Camera policy, page 9','/guide/mvpd-body-camera-policy.pdf#page=9')+' · '+guideLink('Request template','/guide/#footage');
const reportQuestion=q=>/\b(doj|justice department|department of justice|federal investigation|federal (findings|report)|civil rights (report|investigation)|2024 (investigation|report))\b/i.test(q);
// Fixed, sourced guidance. Do not ask the model to decide whether a stop was lawful.
const rightsLead='Immediately after the encounter, file a Freedom of Information Law (FOIL) request with the City of Mount Vernon for all responding officers’ body-worn camera (BWC) footage, including audio. Ask the City to preserve the recordings and provide the audit trails. Include the date, time and location on the City’s form.';
const retentionNote='New York’s retention schedule sets a six-month minimum for recordings unrelated to a specific case investigation. MVPD’s published policy lists 180 days for routine traffic stops. Investigation records and holds can require longer retention. Six months is neither a filing deadline nor an automatic deletion date. You can still request older footage. The City may redact or withhold some material.';
const encounterParts={
 "stop": [
  "If police stop you",
  "Stay calm and keep your hands visible. Ask “Am I free to leave?” If the officer says yes, walk away calmly. Otherwise, stay where you are. Avoid sudden movements and follow lawful directions."
 ],
 "silence": [
  "You can remain silent",
  "The Fifth Amendment protects you from being forced to incriminate yourself. Say “I’m exercising my right to remain silent. I want a lawyer.” Then stop answering questions about what happened. If arrested, ask to speak with a lawyer before answering questions or signing a statement."
 ],
 "arrest": [
  "If you are arrested",
  "Do not resist. Say “I’m exercising my right to remain silent. I want a lawyer.” Wait for legal advice before discussing the incident or signing a statement. If you cannot afford a lawyer, ask the court for appointed counsel."
 ],
 "driver": [
  "If you are driving",
  "Pull over safely. Keep your hands visible and tell the officer before reaching for documents. Show your driver’s license, registration and proof of insurance when asked. You can still remain silent about what happened."
 ],
 "passenger": [
  "If you are a passenger",
  "Keep your hands where the officer can see them. You can remain silent. Ask “Am I free to leave?” If the officer says yes, leave calmly. Otherwise stay and follow lawful instructions."
 ],
 "warrant": [
  "Ask to see the search warrant",
  "Say “I don’t consent to a search. Do you have a warrant? May I see it?” The Fourth Amendment protects against unreasonable searches. Under New York law, police executing a search warrant generally must show it or a copy on request, with exceptions. Check the address and what it covers."
 ],
 "limits": [
  "If there is no warrant",
  "Police can sometimes search or arrest without a warrant. For example, an emergency may allow entry into a home. Do not physically interfere or resist. Tell a lawyer what happened so you can discuss a challenge in court."
 ],
 "film": [
  "Recording police",
  "In New York, if you are not under arrest or in police custody, you may record police activity without interfering. If safe and lawful, start right away and aim for one continuous recording. Keep a safe distance. If interrupted, save all original clips unedited and note any gaps."
 ],
 "ticket": [
  "A ticket or arrest does not establish guilt",
  "A ticket alleges a violation. An arrest places you in custody and may happen before formal charges. Police enforce the law and prosecutors bring criminal charges. These are executive branch functions. The officer does not decide guilt. Check your paperwork for where and when to respond or appear."
 ],
 "trial": [
  "Who decides the case?",
  "In a criminal case, you are presumed innocent. At trial, the judge decides in a bench trial and the jury decides in a jury trial. The prosecutor must prove guilt beyond a reasonable doubt. Otherwise the verdict must be “not guilty.” You do not have to prove your innocence. Some cases end earlier through a dismissal or plea."
 ],
 "documentStop": [
  "What to save afterward",
  "When safe, write down the time, location, officer badge numbers, patrol car numbers and what you remember. Ask witnesses how to contact them. Keep original recordings. If injured, get medical care promptly and document the injuries."
 ]
};
const rightsSteps=Object.values(encounterParts);
const legalNote='This is general information for New York. A lawyer can advise you about your encounter.';
const cameraLinks=()=>guideLink('Footage request guide','/guide/#footage')+' · '+guideLink('MVPD policy, pp. 11–12','/guide/mvpd-body-camera-policy.pdf#page=11')+' · '+guideLink('State retention schedule and rights sources','/guide/#rights');
// Give one short answer to a specific question. Use the same reviewed sections on the guide.
function rightsAnswer(es=false,duringStop=false){
 const blocks=es?[
  '**Inmediatamente después del encuentro**, solicite a la Ciudad de Mount Vernon el video y audio de las cámaras corporales (BWC) de todos los agentes mediante la Ley de Libertad de Información (FOIL). Indique fecha, hora y lugar. Pida preservar las grabaciones y entregar los registros de auditoría.',
  guideLink('Formulario de la Ciudad',official.foil)+' · [Modelo de solicitud](/es/guide/#footage)',
  '**Durante la parada** · «¿Puedo irme?». Si conduce, muestre los documentos obligatorios cuando se los pidan.',
  '**Puede guardar silencio** · «Ejerzo mi derecho a guardar silencio. Quiero un abogado».',
  '**Registro** · «No doy mi consentimiento. ¿Puedo ver la orden?». Hay excepciones. No se resista.',
  '**Grabación** · Si es seguro y legal, grabe de forma continua sin interferir.',
  '**Citación o arresto** · El agente no decide su culpabilidad. En un juicio penal decide el juez o el jurado. Revise las fechas de su citación.',
  '**Plazos** · El mínimo estatal es de seis meses para grabaciones ajenas a una investigación específica. El MVPD indica 180 días para controles de tránsito rutinarios. Una orden de conservación puede ampliar el plazo. Puede solicitar videos anteriores.',
  '[Guía de Nueva York y fuentes](/es/guide/#rights) · [Política del MVPD](/guide/mvpd-body-camera-policy.pdf#page=11)'
 ]:[
  '**Immediately after the encounter**, file a Freedom of Information Law (FOIL) request with Mount Vernon for every responding officer’s body-worn camera (BWC) footage and audio. Include the date, time and location. Ask the City to preserve the recordings and provide the audit trails.',
  guideLink('File with the City',official.foil)+' · [Request template](/guide/#footage)',
  '**During a stop** · Ask “Am I free to leave?” Drivers should show required documents when asked.',
  '**You can remain silent** · “I’m exercising my right to remain silent. I want a lawyer.”',
  '**Searches** · “I don’t consent. May I see the warrant?” Exceptions apply. Don’t resist.',
  '**Recording** · If safe and lawful, record continuously without interfering.',
  '**Ticket or arrest** · The officer doesn’t decide guilt. At a criminal trial, the judge or jury does. Check your paperwork for deadlines.',
  '**Timing** · New York sets a six-month minimum for footage unrelated to a specific case investigation. MVPD lists 180 days for routine traffic stops. Holds may require longer retention. You can still request older footage.',
  '[New York guide and sources](/guide/#rights) · [MVPD policy](/guide/mvpd-body-camera-policy.pdf#page=11)'
 ];
 // For the stop/arrest starter, present the existing encounter guidance first.
 if(duringStop)blocks.splice(5,0,...blocks.splice(0,2));
 return blocks.join('\n\n');
}
function encounterTopic(input,prior=''){
 const q=roomClean(input);
 if(!q||reportQuestion(q)||caseReferences(input).length||/\.pdf\b/i.test(input)||/\b(?:records on|records for|find records|which files|how many|cuantos|cuantas|officer records|library|investigation|investigacion|denied|complaint|queja|foil|retention|body cam|bodycams?|bwc|case number|records request|expediente|grabaciones|camara corporal|departamento de justicia|immigration|derechos de autor|appeals?|apelaciones|housing|empleo|landlord|nypd|ccrb|seattle|archive|archivo|arrest records|disciplinary|disciplinario|page \d+|policy|manual|\.pdf)\b/.test(q))return '';
 if(/\b(?:stopped or arrested by (?:the )?police|police stop or arrest me|policia me para o me arresta|me para o me arresta la policia|parada o arresto policial)\b/.test(q))return 'overview';
 if(/\b(?:passengers?|pasajer[ao]s?)\b/.test(q)&&/\b(?:rights|i|car|ride|stop|passenger|derechos|pasajer[oa]|polic[iy]a)\b/.test(q))return 'passenger';
 if(/\b(?:document (?:a |an |the |my )?(?:police |traffic )?(?:stop|encounter|arrest|interaction)|what (?:should|can|do) i (?:save|write down|document|keep)|police violated my rights|documentar (?:una |un |el )?(?:parada|encuentro|arresto)|que (?:debo )?(?:guardar|anotar)|violaron mis derechos)\b/.test(q))return 'documentStop';
 if(/\b(?:record (?:the |a |an |my )?(?:police|officer|cop|encounter|interaction|stop|mvpd)|film (?:the |a |an )?(?:police|officer|cop)|stop recording|continuous recording|grabar (?:a |el |un )?(?:la policia|un agente|encuentro|policia)|grabacion continua|dejar de grabar)\b/.test(q))return 'film';
 if(/\b(?:puedo pedir una orden|puedo exigir una orden|puedo ver la orden|puedo negarme a un registro|warrants?|search my|search me|refuse (?:a |the )?search|consent to (?:a )?search|police (?:search|enter)|cops (?:search|enter)|orden (?:judicial|de (?:registro|cateo|allanamiento|arresto))|sin orden|pueden registrarme|entrar en mi casa)\b/.test(q)&&!/\b(?:warrant officers?|my warrant status|who has a warrant|how to get a warrant|bench warrant|outstanding warrant|arrest warrant for)\b/.test(q))return 'warrant';
 if(/\b(?:remain silent|stay silent|right to silence|keep quiet|right to a lawyer|ask for a lawyer|have to (?:speak|talk|answer)|must i answer|guardar silencio|tengo que responder|pedir un abogado|hablar con la policia|quedarme callad[oa])\b/.test(q))return 'silence';
 if(/\b(?:who (?:will )?(?:decides?|determines?) (?:if i|whether|guilt|my guilt|innocence|the verdict|guilty)|guilt or innocence|innocence or guilt|presumed innocent|innocent until|prove (?:my )?innocence|does (?:the |a )?(?:judge|jury|officer|police) (?:decide|determine)|who finds me guilty|quien decide|presuncion de inocencia|probar mi inocencia|quien determina|el juez decide|el jurado decide)\b/.test(q))return 'trial';
 if(/\b(?:ticket|tickets|summons|citation|una multa|citacion|infraccion)\b/.test(q)&&!/\b(?:parking|estacionamiento|concert|source|sources|document|support|airline|pay|paying|pagar|parking lot|refund|tax|citation link|cite|download)\b/.test(q))return 'ticket';
 if(/\b(?:arrested by (?:the )?(?:police|cops|mvpd)|police arrested me|i (?:ve been|have been|was|am|get|got|am being) arrested|i m being arrested|i cannot afford a lawyer|i can t afford a lawyer|if i m arrested|me arresto la policia|si me arrestan|me arresta|no puedo pagar un abogado|i m (?:under arrest|arrested)|if (?:the )?(?:police|they) arrest me|does (?:an |my )?arrest|being arrested|me arrestaron|me arrestan|me detuvieron|un arresto)\b/.test(q))return 'arrest';
 if(/\b(?:pulled over|traffic stop|when driving|stopped (?:in|while driving) my car|me paran en el auto|control de transito|al conducir)\b/.test(q)&&!/\b(?:rights|derechos)\b/.test(q))return 'driver';
 if(/\b(?:what (?:do|should) i do|what to do|stopped by police|police stop me|police stopped me|stopped by the police|police encounter|encounter with (?:the )?police|what if|que hago|que debo hacer|me para la policia|encuentro con la policia)\b/.test(q)&&/\b(?:police|cop|cops|policia|mvpd)\b/.test(q)&&!/\b(?:rights|derechos|report|reportar|arrests|allegation)\b/.test(q))return 'stop';
 if(prior&&/^(?:what if they don t have one|what if they refuse|can i see it|what if they say no|what about the judge|who decides|and the jury|y si no tienen una|y el juez|y el jurado|puedo verla)$/.test(q)){
  const prev=encounterTopic(prior);
  if(prev==='warrant')return prev;
  if(['trial','ticket','arrest'].includes(prev))return 'trial';
 }
 return '';
}
function encounterHelp(questions,es){
 const topic=encounterTopic(questions.at(-1),questions.at(-2));
 if(!topic)return '';
 if(topic==='overview')return rightsAnswer(es,/stopped or arrested|police stop or arrest|para o me arresta|parada o arresto/.test(roomClean(questions.at(-1))));
 const parts={passenger:['passenger'],documentStop:['documentStop'],warrant:['warrant','limits'],ticket:['ticket','trial'],trial:['trial','ticket'],silence:['silence','driver'],driver:['driver'],arrest:['arrest'],film:['film'],stop:['stop']}[topic];
 const lines=parts.map(k=>{
  const [heading,text]=es?[esInfo[k+'Title'],esInfo[k]]:encounterParts[k];
  return parts.length===1&&topic!=='passenger'?text:'**'+heading+'**\n\n'+text;
 });
 const note=es?'Después, solicite enseguida el video y audio de las cámaras corporales y los registros de auditoría.':'Afterward, promptly request body-camera video, audio and audit trails.';
 const base=es?'/es/guide/':'/guide/';
 const links=guideLink(es?'Solicitar grabaciones':'Request footage',base+'#footage')+' · '+guideLink(es?'Guía y fuentes de Nueva York':'New York guide and sources',base+'#rights');
 if(topic==='stop')lines.push(es?'Puede decir «Ejerzo mi derecho a guardar silencio. Quiero un abogado». Puede negarse a un registro y pedir ver la orden. Hay excepciones. No se resista. Si está en libertad y es seguro y legal, puede grabar sin interferir.':'You can say “I’m exercising my right to remain silent. I want a lawyer.” You may withhold consent to a search and ask to see the warrant. Exceptions apply. Don’t resist. If safe and lawful and you are outside custody and not arrested, you may record without interfering.');
 if(!['trial','ticket'].includes(topic))lines.push(note);
 if(topic==='documentStop')lines.push(guideLink(es?'Cómo presentar una queja':'How to file a complaint',base+'#complaints'));
 return [...lines,links].join('\n\n');
}


function encounterQuestion(q){
 if(reportQuestion(q)||/\b(tenant|housing|employment|custody dispute|landlord|eviction|copyright|voting|medical|insurance claim|immigration|workplace|appeal rights|foil rights|rights under foil|rights as (?:a |an )?(?:police )?officer)\b/.test(q))return false;
 if(/\b(?:what|which|show|find|list)\s+(?:files|cases|records|documents|complaints)\b|(?:\b(?:93|cc|ia|uof) \d{4} )|\b(?:findings|page \d+)\b/.test(q))return false;
 return /\b(?:(?:my|our|your|their|constitutional|miranda|basic|civil|legal) rights|what rights (?:do|does|did|can|have)|rights (?:when|if|during|after|at|in a|with police)|fourth amendment|fifth amendment|4th amendment|5th amendment|right to (?:remain silent|a lawyer|record (?:the )?(?:police|cops?))|(?:can|may|should) i (?:film|record) (?:a |the |an )?(?:police|officer|cop|mvpd)|(?:can|may) i (?:refuse|decline) (?:a |the )?search|(?:can|may) i (?:stay|remain) silent|(?:do i have to|must i) (?:answer (?:police|an officer)|consent to a search))\b/.test(q)||/^rights[?!. ]*$/.test(q);
}


const complaintText={
 "resultNotice": "The City says the Mount Vernon Police Department (MVPD) will send correspondence explaining its findings if it can reach you. For Internal Affairs cases, after the Police Commissioner’s final endorsement, the Commissioner or a designee must send a written statement confirming the investigation and stating the complaint’s classification. Keep that notice and your complaint number.",
 "fileRight": "You have the right to request the entire civilian complaint and investigation file under New York’s Freedom of Information Law (FOIL). Send a separate written request to the City of Mount Vernon. Describe the existing records so the City can locate them. The City may redact or withhold exempt information. A complete, unredacted copy is not guaranteed.",
 "fileSample": "Under New York’s Freedom of Information Law, I request electronic copies of the entire Mount Vernon Police Department civilian complaint file for [complaint number, if known], filed on [date], concerning the incident on [date and time] at [location]. Please include the complaint and attachments, statements, interview records, investigative reports, evidence and related logs, recommendations, findings, final decision, any disciplinary records and the notice sent to the complainant. Please release all portions available by law. For any denial or redaction, please explain the legal basis in writing and provide appeal instructions.",
 "fileLink": "Request the complete complaint file",
 "fileSend": "Replace the brackets on the City’s form. Do not put your personal details in this chat.",
 "fileBodyCam": "For body-worn camera footage, request the recordings and audit trails immediately after the encounter. Do not wait for the investigation to end.",
 "fileShort": "Keep your complaint number. You can request the complete file under New York’s Freedom of Information Law (FOIL).",
 "noticeCaveat": "The older general procedure allows the Chief or a designee to give results in person or by phone, as well as in writing. If you receive only an oral update, ask for the written classification. The booklet says the notice indicates whether corrective action was taken without specifying the penalty. Older language, including a reference to repealed Civil Rights Law §50-a, does not decide what records the City must release today.",
 "fileTiming": "Within five business days of receiving a written request that reasonably describes the records, the City must grant access, deny it in writing or acknowledge receipt in writing with an approximate decision date. If it grants access in whole or in part but cannot produce the records within 20 business days of acknowledgment, it must give a written reason and a specific date for delivery within a reasonable time. There is no automatic 20-day deadline for delivery.",
 "fileRedactions": "Under Public Officers Law §87(2), the City must give a specific justification for each withholding or redaction. A category label alone is insufficient. Exemptions may cover information protected by statute, unwarranted invasions of privacy, interference with an investigation, danger to someone’s safety or certain internal deliberations. Ask for all releasable portions. Some personal details in disciplinary records must be removed under §89.",
 "fileAppeal": "A missed response deadline counts as a denial. Appeal a full or partial denial in writing within 30 days to the designated appeals officer, agency head or governing body. Attach the request, any reply and the dates. Within 10 business days of receiving the appeal, the agency must provide access or fully explain a continued denial in writing. Silence counts as denial of the appeal. You may then seek judicial review under Article 78 of New York’s Civil Practice Law and Rules. The agency must prove any §87(2) exemption it relies on.",
 "fileInclude": "You can file anonymously. Include the incident date, time, location, what happened and any known officer names or badge numbers. For follow-up, give the City your name and phone number. Without contact details, the investigator may be unable to ask questions or send you the findings.",
 "fileOutcomes": "The five findings have different meanings. Substantiated means evidence supported the complaint. Unsubstantiated means investigators could not verify it. Exonerated means the conduct occurred but the department found no wrongdoing. Unfounded means the department found the event did not occur. Procedural concerns a policy or technique. A finding alone does not establish a specific penalty.",
 "fileContact": "The City’s Internal Affairs page lists IAB@MountVernonNYpd.gov. Its Police Form Center and printed booklet list IAB@pd.cmvny.com. The sources differ. Call 914-665-2599 to confirm the address and filing method before sending documents.",
 "fileLaw": "New York’s Freedom of Information Law (FOIL) governs requests for City records."
};
const foilTime=complaintText.fileTiming+' '+complaintText.fileAppeal;
function fileLink(es=false){
 const t=es?esInfo:complaintText;
 return guideLink(t.fileLink,(es?'/es':'')+'/guide/#complaint-file');
}
// Use the same verified text for both sites. Keep file requests out of evidence lookups.
function policyReply(q,prior,es){
 const t=es?esInfo:complaintText;
 if(/\b(?:bwc|footage|camara|camera|recordings?|grabaciones|video)\b/.test(q)&&/\b(?:retain\w*|keep|kept|retention|delete\w*|retencion|conserv\w*|guard\w*|how long do i have|cuanto tiempo tengo)\b/.test(q))return '';
 const contact=guideLink(es?'Asuntos Internos':'Internal Affairs',official.ia);
 const legal=[fileLink(es),guideLink(es?'Formulario de la Ciudad':'City request form',official.foil),guideLink('§86',official.disciplinary),guideLink('§87',official.access),guideLink('§89',official.deadlines),guideLink(es?'Guía estatal':'State guidance',official.rules)].join(' · ');
 const context=/\b(?:complaints?|complainant|internal affairs|quejas?|denuncia|asuntos internos|civilian|filed)\b/;
 const record=/\b(?:foil|libertad de informacion|freedom of information|records? request|complaint (?:packet|file|records?)|complete file|entire (?:file|packet)|expediente|solicitud de (?:informacion|documentos))\b/;
 const complain=context.test(q), related=complain||context.test(prior);
 const foil=record.test(q)||record.test(prior);
 if(/\b(?:multa|ticket|citation|mediation|mediacion)\b/.test(q))return '';
 if(related&&/\b(?:what (?:do i|should i|must i) include|what information|que (?:incluyo|debo incluir|datos|informacion))\b/.test(q)&&!record.test(q)&&!/\b(?:form|formulario)\b/.test(q))return t.fileInclude+'\n\n'+contact;
 if((related||/\b(?:report|officer|police|mvpd|denunciar|agente)\b/.test(q))&&/\b(?:anonymous\w*|without (?:giving|sharing|using) (?:my|your|a) name|anonim\w*|sin dar mi nombre)\b/.test(q))return t.fileInclude+'\n\n'+contact+' · '+guideLink(es?'Formularios de la Policía':'Police Form Center',official.filing);
 if(related&&/(?:e ?mail|correo electronico|correo de|iab@)/.test(q))return t.fileContact+'\n\n'+contact+' · '+guideLink(es?'Formularios municipales':'Police Form Center',official.filing);
 if((related||/\b(?:complaint|queja|findings?|dispositions?|substantiated|sustentada|clasificaciones|clasificacion|exonerated|unfounded|infundada)\b/.test(q))&&/\b(?:classifications?|dispositions?|possible findings|types of findings|substantiated|unsubstantiated|exonerated|unfounded|procedural|clasificaci\w*|posibles resultados|sustentada|fundamentada|exonerada|infundada)\b/.test(q)&&!/\b(?:officer|against|agent[e]|contra|count|find files)\b/.test(q))return findingAnswer(q,es)+'\n\n'+contact;
 const redactions=/\b(?:redact\w*|withhold\w*|withheld|unredacted|exempt\w*|tach\w*|reten\w*|omiti\w*|exenc\w*|censur\w*)\b/.test(q);
 const denial=/\b(?:deni\w*|refuse\w*|appeal\w*|no (?:response|reply|answer)|ignor\w*|silence|article 78|articulo 78|silencio|deneg\w*|apel\w*|rechaz\w*|no (?:me )?(?:contest\w*|respond\w*)|sin respuesta)\b/.test(q);
 const deadlines=/\b(?:delay\w*|time limit|deadlines?|how long|how soon|when (?:must|will|should)|business days?|20 days|plazos?|dias habiles|cuanto (?:tarda\w*|tiempo)|demora\w*)\b/.test(q);
 if((foil||related&&redactions||/\b(?:article 78|articulo 78)\b/.test(q))&&(redactions||denial||deadlines)){
  const paragraphs=[t.fileLaw];
  if(redactions||denial)paragraphs.push(t.fileRedactions);
  if(deadlines||denial)paragraphs.push(t.fileTiming);
  paragraphs.push(t.fileAppeal,legal);
  return paragraphs.join('\n\n');
 }
 return '';
}
function complaintFollowup(questions,es=false){
 const clean=s=>esClean(s).replace(/[-‐‑–]/g,' ').replace(/\b(?:complant|complint|compaint)\b/g,'complaint');
 const q=clean(questions.at(-1)), prior=clean(questions.at(-2)||'');
 if(reportQuestion(q)||caseReferences(q).length||/\b(?:how many|cuantas?|cuantos?|officer records|mentions?|page \d+|pagina \d+|complaints? (?:against|involving|mentioning)|quejas? (?:contra|que mencionan))\b/.test(q))return '';
 const policy=policyReply(q,prior,es);
 if(policy)return policy;
 const topic=/\b(?:complaints?|complainant|internal affairs|quejas?|denuncia|asuntos internos)\b/;
 const file=/\b(?:entire|whole|full|complete|completed|closed|investigative|investigation|civilian|complaint|case|my) (?:civilian |complaint |case |investigation )?(?:file|packet|records?|documents?|report|folder)\b|\b(?:expediente|paquete|carpeta|archivo) (?:de (?:la |mi )?queja|complet[oa])\b/;
 const direct=file.test(q)||/\b(?:complete|completed|closed) (?:civilian )?complaint\b/.test(q)&&!/\b(?:complete (?:a |my |the )?|fill|submit|file )\b.*\bform\b/.test(q);
 const records=/\b(?:foil|freedom of information|libertad de informacion|copy of|copia de|expediente|all the (?:records|documents)|all of it|full copy|all records|template|modelo|entire packet|whole packet|entire file|whole file|full file|todo el paquete)\b/.test(q);
 const outcome=/\b(?:notifi\w*|outcome|result\w*|finding|decision|disposition|letter|written response|statement|in writing|will they tell|outcome notice|closed|finished|concluded|(?:is|are|was|were|be) over|hear back|completada|cerrad[ao]|aviso|carta|conclusion|por escrito|termin\w*|finaliz\w*|dictamen|clasificacion)\b/.test(q);
 const camera=/\b(?:body ?cam\w*|body worn|bwc|camera|camaras?|footage|video|grabaciones|audit trails?|auditoria)\b/;
 const priorTopic=(topic.test(prior)||file.test(prior))&&!camera.test(prior);
 const appeal=/\b(?:denied|denial|appeal|deadline|deneg\w*|apelar|plazo|how long|cuanto tarda)\b/.test(q);
 if(camera.test(q)&&!direct)return '';
 if(/\b(?:complaint form|formulario de queja)\b/.test(q)&&!/\b(?:completed|closed|filled|submitted|signed|firmado|presentado)\b/.test(q))return '';
 if(/\b(?:i (?:submit|write|give|provide|add|attach|include)|giving|writing|submitting)\b.*\bstatement\b/.test(q)&&!direct)return '';
 if(/\b(?:declaracion|testimonio)\b/.test(q)&&!records)return '';
 if(/\b(?:show|list|find|search|which|open)\b/.test(q)&&/\b(?:records?|documents?|pdf|reports?|files?)\b/.test(q)&&!records&&!/\b(?:my|entire|whole|full)\b/.test(q))return '';
 if(!(direct&&(/\b(?:complaint|packet|civilian|expediente|paquete|queja|investigation|entire file|whole file)\b/.test(q)||topic.test(q)||priorTopic||records)||
   (topic.test(q)||priorTopic)&&(outcome||records||/\b(?:i filed|i have filed|just filed|already filed|presente una queja|ya presente|my complaint is complete|after the investigation|after my investigation)\b/.test(q))||
   priorTopic&&appeal&&/\b(?:foil|request|file|packet|solicitud|expediente)\b/.test(prior)))return '';
 if(/\b(?:form|formulario|how (?:do|can) i complete)\b/.test(q)&&!file.test(q)&&!records)return '';
 const t=es?esInfo:complaintText;
 const links=[fileLink(es),guideLink(es?'Asuntos Internos':'Internal Affairs',official.ia),guideLink(es?'Formulario de la Ciudad':'City request form',official.foil),guideLink(es?'Política de Asuntos Internos':'Internal Affairs policy',official.notice),guideLink(es?'Procedimiento general':'General procedure',official.generalNotice),guideLink(es?'Ley de Nueva York, art. 87':'New York Public Officers Law §87',official.access)];
 if(outcome&&!records&&!appeal&&!camera.test(q)&&(/^(?:will|do|does|am|are|is|can)\b/.test(q)||/\b(?:me (?:avisan|informan|notifican|diran|avisaran|informaran)|me van a)\b/.test(q)))
  return (es?'Sí. ':'Yes. ')+t.resultNotice+' '+firstSentences(t.fileRight,1)+'\n\n'+links.slice(0,2).join(' · ');
 const parts=[t.resultNotice,t.noticeCaveat,t.fileRight];
 if(appeal&&(records||direct||priorTopic&&!topic.test(q))){
   parts.unshift(t.fileTiming,t.fileAppeal);
   links.push(guideLink(es?'Plazos y apelaciones':'Response times and appeals',official.deadlines));
 }else if(records||file.test(q)){
   parts.push(t.fileSend,t.fileSample);
 }
 if(camera.test(q)){parts.unshift(t.fileBodyCam);links.push(guideLink(es?'Cámaras corporales':'Camera request',(es?'/es':'')+'/guide/#footage'))}
 return parts.join('\n\n')+'\n\n'+links.join(' · ');
}
function civicAnswer(questions){
 const q=questions.at(-1).toLowerCase().replace(/[-‐‑–]/g,' ').replace(/\bf\.o\.i\.l\.?/g,'foil').replace(/\bcompaint\b/g,'complaint');
 const prior=questions.at(-2)||'';
 const priorRights=encounterQuestion(prior.toLowerCase())||!!encounterTopic(prior);
 if(/\b(?:status of|what happened to) (?:the |my )?complaint\b/.test(q)&&!/\b(?:cc|ia|93)\b/.test(q))return 'Ask the assigned investigator for an update or call Internal Affairs at 914-665-2599 (or 914-665-2521 after hours for a supervisor). This archive cannot see private complaint status. '+guideLink('Contact options','/guide/#status')+'\n\n'+complaintText.resultNotice+'\n\n'+complaintText.fileShort+' '+fileLink();
 const followup=complaintFollowup(questions);
 if(followup)return followup;
 if(encounterQuestion(q))return rightsAnswer();
 const formAnswer=packetAnswer(q,prior);
 if(formAnswer)return formAnswer+(/\b(file|filing|fill|complete|submit|make a complaint|civilian complaint form)\b/.test(q)?'\n\n'+complaintText.fileShort+' '+fileLink():'');
 const follows=/\b(it|that|this|those|their|them|there|they|what about|how long|what else|and the)\b/.test(q);
 if(/\b(mayor|mayor's office)\b/.test(q)&&!/\b(was|former|previous|\d{4}|complaint|doj)\b/.test(q)){
  if(/\bmayor (?:of|in) (?!the city|this city|mount vernon|mt\.? vernon)/.test(q))return 'This guide covers Mount Vernon, New York only.';
  return mayorInfo+' '+guideLink('Mayor’s Office',official.mayor);
 }
 if(/\b(mediation|mediate|mediated)\b/.test(q)&&!reportQuestion(q))return 'For eligible complaints, the investigator can discuss confidential mediation. Both the complainant and officer must agree. A professional mediator facilitates the discussion. Completing it resolves and closes the complaint. '+guideLink('Complaint booklet, page 4',official.booklet+'#page=4');
 if(/\b(status|follow up|track|check on|called me back|call back|call me back|haven t heard|hasn t called|hasnt called)\b/.test(q)&&(/complaint|internal affairs|iab/.test(q)||/complaint|internal affairs/i.test(prior)))return 'Ask the assigned investigator for an update or call Internal Affairs at 914-665-2599 (or 914-665-2521 after hours for a supervisor). This archive cannot see private complaint status. '+guideLink('Contact options','/guide/#status')+'\n\n'+complaintText.fileShort+' '+fileLink();
 if(/\b(flow ?chart|complaint process|how (?:does|do) (?:the )?(?:mvpd )?complaints? work)\b/.test(q)&&!reportQuestion(q))return processInfo+'\n\n'+complaintText.resultNotice+'\n\n'+complaintText.noticeCaveat+'\n\n'+complaintText.fileRight+' '+fileLink()+'\n\nFor eligible cases, both sides can agree to mediation. Completing it closes the complaint. '+guideLink('Mount Vernon complaint flowchart','/guide/#process')+' · '+guideLink('Procedure 2.061-2',official.procedure);
 const cameras=/\b(bwc|bwcs|body ?(?:worn )?cam(?:era)?s?|audit (?:trails?|logs?)|chain of custody|evidence (?:access|audit) log|camera footage)\b|(?:who|anyone) (?:viewed|watched|downloaded|accessed) (?:the |a |my )?(?:video|footage)|(?:get|request|obtain|need|want|pull|foil) (?:the |a |my )?(?:[a-z]+ ){0,3}(?:video|footage|recording) (?:from|of) (?:my |the |a )?(?:stop|traffic stop|arrest)/i;
 const request=/\b(foil|freedom of information|public records request|request|obtain|get (?:a |the |my )?(?:(?:[a-z]+ ){0,3})(?:copy|video|footage|recording))\b/;
 const recordingQuestion=cameras.test(q)||/\b(?:recordings?|footage|videos?)\b/.test(q)||((priorRights||cameras.test(prior)||/footage/i.test(prior))&&/\b(?:they|it|those|that|these|them|six months|6 months|180 days)\b/.test(q));
 if(recordingQuestion&&!reportQuestion(q)&&!/\b(denied|appeal|respond|answer|response time|deadline for a response)\b/.test(q)&&
  /\b(retention|retain\w*|stored|kept|keep\w*|delet\w*|erase\w*|preserve\w*|six months|6 months|180 days|how long (?:do i have to (?:request|file)|does (?:the )?(?:bwc|body|camera|video|footage)|is (?:the )?(?:bwc|body|camera|video|footage)|before))\b/.test(q)){
  return rightsLead+'\n\n'+guideLink('File with the City',official.foil)+' · '+guideLink('Request template','/guide/#footage')+'\n\n'+retentionNote+' MVPD lists 730 days for misdemeanor offense reports and 3,650 days for felony and DWI reports. Its policy calls for a hold on recordings in an internal investigation until no longer needed. Ask which category and holds apply to the recording.\n\n'+cameraLinks();
 }
 if(/\b(axon|external (?:user )?id|badge (?:id|number) field)\b/.test(q)&&!request.test(q))return idsExplanation+'\n\n'+guideLink('Axon guide, page 328','/guide/axon-user-identifiers.pdf')+' · '+auditLinks;
 if((cameras.test(q)&&request.test(q))||/\bfoil\b/.test(q)||(/\b(template|request|appeal|how long|deadline)\b/.test(q)&&(cameras.test(prior)||/foil/i.test(prior)||priorRights))){
  if(/\b(how long|deadline|denied|appeal|days|time limit)\b/.test(q))return foilTime+'\n\n'+guideLink('New York Public Officers Law §89',official.deadlines)+' · '+guideLink('FOIL guidance',official.rules);
  if(/\bfoil\b/.test(q)&&!cameras.test(q)&&!cameras.test(prior)&&!/\b(video|footage|audit)\b/.test(q))return 'Under New York’s Freedom of Information Law (FOIL), describe the existing records, date range and location on the '+guideLink('City’s FOIL form',official.foil)+'. Choose electronic delivery if available. '+foilTime+' '+guideLink('State guidance',official.rules)+' · '+guideLink('Body-camera request template','/guide/#footage')+' · '+fileLink();
  return rightsLead+'\n\n'+retentionNote+' '+cameraLinks()+'\n\nUse the '+guideLink('City’s FOIL form',official.foil)+' and request electronic delivery. Copy this wording and fill in the brackets on the City’s form. Nothing is submitted here.\n\n'+footageRequest+'\n\nAvailability and redactions depend on the records. '+auditLinks;
 }
 if(cameras.test(q)&&!reportQuestion(q)&&!/\b(complaints? (?:mention|involving)|cases? (?:mention|involving)|turn .* on|supposed to turn|activat\w*|mute|muting|never turns|didn t turn|fail(?:s|ed)? to turn|every officer|all (?:responding )?officers|halfway|missing part)\b/.test(q)&&!(follows&&reportQuestion(prior))){
  if(/\bhow long\b/.test(q))return rightsLead+'\n\n'+retentionNote+'\n\n'+cameraLinks()+' · '+guideLink('City FOIL form',official.foil);
  return camExplanation+'\n\n'+auditLinks+' · '+guideLink('How to read Axon IDs','/guide/#audit');
 }
 if(!reportQuestion(q)&&!/\b(case|report) (?:no\.? )?\d/i.test(q)){
  if(/\b(what (?:does|is)|mean|difference|definition|does an allegation)\b/.test(q)&&/\b(substantiated|unsubstantiated|unfounded|exonerated|procedural|allegation)\b/.test(q))return findingInfo+' '+guideLink('Internal Affairs dispositions',official.ia);
  if((/\bcomplaints?\b/.test(q)&&/\b(process|work|works|investigated|investigates|after|steps|next|how long|what happens)\b/.test(q)&&!/\b(?:how long do i have|deadline|file a complaint|most often|gone up or down|over the years|what happened to (?:the |my )?complaint)\b/.test(q))||(/complaint/i.test(prior)&&/\b(what happens|how long|next|process)\b/.test(q)))
   return processInfo+'\n\n'+complaintText.resultNotice+'\n\n'+complaintText.noticeCaveat+'\n\n'+complaintText.fileRight+' '+fileLink()+'\n\n'+findingInfo+'\n\n'+guideLink('Department complaint guide',official.booklet)+' · '+guideLink('Internal Affairs',official.ia);
  if((/\bcomplaints?\b/.test(q)&&/\b(fil(?:e|ing)|mak(?:e|ing)|submit|anonymous\w*|lodge|register|contact|intake|how do i|form|can i)\b/.test(q)&&!/\b(page \d+|records (?:about|mention)|find out if|check if|look up|has (?:any )?complaints|count as filing|already filed|add (?:a )?(?:video|witness)|refused to give|how long do i have|most often|gone up or down|over the years|still open|final paperwork|in spanish|lost my complaint|two officers|named together|substantiated.*automatic|doesn t come up|this officer|what happened to (?:the |my )?complaint|status of)\b/.test(q))||/\b(internal affairs|iab)\b/.test(q)&&/\b(call|phone|number|contact|reach|email)\b/.test(q)||/complaint/i.test(prior)&&/anonymous/.test(q))
   return filingSteps+'\n\n'+complaintText.fileShort+' '+fileLink()+'\n\n'+guideLink('Police Form Center',official.filing)+' · '+guideLink('Internal Affairs',official.ia)+' · '+guideLink('What happens next','/guide/#process');
 }
 return '';
}
// BEGIN RECORDS ROOM
const stateAnnual="https://criminaljustice.ny.gov/2024-law-enforcement-agency-accreditation-council-annual-report#page=12";
const residentBasics=[["State accreditation process", "Proceso estatal de acreditación", "https://criminaljustice.ny.gov/accreditation", "How does police accreditation work?", "New York’s program is voluntary. A department applies, checks its policies against state standards and collects examples showing how staff follow them. Independent assessors visit the department and check the files. The state Law Enforcement Accreditation Council reviews their report and votes. Accreditation lasts five years. The department reports on compliance each year and undergoes another review for renewal. A compliance audit can examine a sample of standards. Accreditation evaluates the agency and does not resolve individual complaints. The state lists Mount Vernon’s first accreditation on March 9, 1995, renewal on March 7, 2024, and next review year as 2029.", "El programa de Nueva York es voluntario. El departamento presenta una solicitud, compara sus políticas con las normas estatales y reúne ejemplos de cómo las aplica su personal. Evaluadores independientes visitan el departamento y revisan los expedientes. El Consejo Estatal de Acreditación Policial analiza el informe y vota. La acreditación dura cinco años. El departamento informa cada año sobre el cumplimiento de las normas y se somete a otra evaluación para renovar la acreditación. Una auditoría puede revisar una muestra de las normas. La acreditación evalúa a la institución y no resuelve quejas individuales. Según el estado, Mount Vernon obtuvo su primera acreditación el 9 de marzo de 1995 y la renovó el 7 de marzo de 2024. La próxima revisión está prevista para 2029.", [52], "¿Cómo funciona la acreditación policial?"], ["Incident reporting, p. 1", "Registro de incidentes, pág. 1", "https://www.mountvernonny.gov/DocumentCenter/View/11202/2085-3-Incident-Reporting#page=1", "What is a blotter event?", "It is the department’s starting record for an incident, except for internal investigations. One incident can generate several reports. When requesting records, include the event number if you have it, the date and the location.", "Es el primer asiento en el libro de novedades de la policía, salvo en las investigaciones internas. Un solo incidente puede generar varios informes. Al pedir los documentos, indique el número del suceso si lo tiene, la fecha y el lugar.", [29], "¿Qué es un asiento en el libro de novedades?"], ["Police reports and accident report link", "Informes policiales y enlace para accidentes", "https://www.mountvernonny.gov/283/Support-Services-Division", "How do I get a police report?", "For a crash report, use the accident report link on the City’s Support Services page. If the report names a suspect, the City directs you to submit a Freedom of Information Law (FOIL) request to its Law Department. Ask Support Services in person for other police reports. An ongoing prosecution can limit access.", "Para obtener un informe de accidente, use el enlace de la página municipal de Servicios de Apoyo. Si el informe identifica a una persona sospechosa, la Ciudad indica que debe presentar una solicitud al Departamento Jurídico conforme a la Ley de Libertad de Información (FOIL, por sus siglas en inglés). Pida los demás informes policiales en persona en Servicios de Apoyo. Un proceso penal en curso puede limitar el acceso.", null, "¿Cómo consigo un informe policial?"], ["Desk officer, p. 2", "Oficial de guardia, pág. 2", "https://www.mountvernonny.gov/DocumentCenter/View/11146/ORG-14-1-DESK-OFFICER#page=2", "What does a desk officer do?", "The desk officer receives complaints from the public and reports from department members. Keep any reference number you receive so you can follow up.", "El oficial de guardia recibe quejas del público e informes del personal del departamento. Conserve cualquier número de referencia que le den para hacer el seguimiento.", null, "¿Qué hace el oficial de guardia?"], ["Commissioner appointment, p. 1", "Nombramiento del comisionado, pág. 1", "https://www.mountvernonny.gov/DocumentCenter/View/11134/ORG-2-Commissioner-of-Public-Safety#page=1", "Who appoints the Commissioner of Public Safety?", "The mayor of Mount Vernon appoints the Commissioner of Public Safety.", "La persona que ocupa la alcaldía de Mount Vernon nombra al comisionado de Seguridad Pública.", null, "¿Quién nombra al comisionado de Seguridad Pública?"], ["Department manual", "Manual del departamento", "https://www.mountvernonny.gov/462/Department-Manual", "Who keeps police records?", "Procedure 3.420 assigns the Records Unit primary responsibility for storing and distributing department records. For a full civilian complaint file, send the City a separate records request.", "El procedimiento 3.420 asigna a la Unidad de Registros la responsabilidad principal de conservar y distribuir los documentos del departamento. Para obtener el expediente completo de una queja ciudadana, envíe una solicitud de acceso por separado a la Ciudad.", [47], "¿Quién guarda los registros policiales?"]];
const roomDocs=[["Code of Conduct · Index", "/records-room/901ac73732bd037a861a.pdf", "índice del código de conducta|Code of Conduct Index", 2, 0, "Código de conducta · Índice"], ["Code of Conduct", "/records-room/a473939ea554d5423247.pdf", "código de conducta|Code of Conduct", 30, 0, "Código de conducta"], ["Code of Ethics", "/records-room/84631f9c888f304e2950.pdf", "código de ética|ethics code|Code of Ethics", 3, 0, "Código de ética"], ["MVPD Department Manual · Cover", "/records-room/c956f095a4f6b72adc12.pdf", "portada del manual|manual cover|Department Manual Cover", 1, 0, "Manual del MVPD · Portada"], ["MVPD Department Manual · Introduction", "/records-room/2a0a9e60c62382b7fcab.pdf", "introducción al manual|Introduction", 1, 0, "Manual del MVPD · Introducción"], ["MVPD Mission Statement", "/records-room/3eeff9a927eb256e0f5b.pdf", "misión del departamento|mission statement|MVPD Mission Statement", 1, 0, "Misión del MVPD"], ["Administrative Guide · Table of contents", "/records-room/9fbd7e8a16993c3d9a77.pdf", "índice de la guía administrativa|admin guide|1- ADMIN GUIDE - Table Of Contents", 3, 0, "Guía administrativa · Índice"], ["2.000 · Personal information of department members", "/records-room/5be4fcfe27d2de955ce4.pdf", "datos del personal|2.000 (Members Personal Data)", 1, 0, "2.000 · Datos personales de los miembros del departamento"], ["2.001-2 · Recruitment", "/records-room/64afa8dae5df729fb404.pdf", "reclutamiento|contratación|2.001-2 (Recruitment)", 3, 0, "2.001-2 · Reclutamiento"], ["2.002-1 · Personnel performance evaluations", "/records-room/8a03f6c222a6d6d93470.pdf", "evaluaciones de desempeño|2.002-1 (Personnel Performance Evaluations)", 5, 0, "2.002-1 · Evaluaciones de desempeño del personal"], ["2.003 · Vacation scheduling", "/records-room/e1e5b5dab41d4299c6cf.pdf", "vacaciones|2.003 (Vacation Assignments)", 1, 0, "2.003 · Programación de vacaciones"], ["2.004 · Personal leave days", "/records-room/5ba6c60dde5322094e4f.pdf", "licencia personal|2.004 (Personal Leave Days)", 2, 0, "2.004 · Días de permiso personal"], ["2.005 · Reporting compensatory time and overtime", "/records-room/dbb85652ff40e79fd7e2.pdf", "horas extra|overtime|2.005 (Compensatory and Overtime Reports Procedures)", 3, 0, "2.005 · Informes de tiempo compensatorio y horas extra"], ["2.006 · Off-duty employment", "/records-room/4b875de6e28464b4b6ba.pdf", "empleo fuera de servicio|2.006 (Off Duty Employment)", 3, 0, "2.006 · Empleo fuera de servicio"], ["2.007-1 · Promotions", "/records-room/44b668181d5bf6b3e357.pdf", "ascensos|2.007-1 (Promotion)", 1, 0, "2.007-1 · Ascensos"], ["2.008 · Physical agility testing", "/records-room/0f5d8928684d5c869560.pdf", "prueba de agilidad|2.008 (Physical Agility Testing)", 2, 0, "2.008 · Pruebas de agilidad física"], ["2.020 · Sick leave forms MVS-1, MVS-2, MVS-4 and MVS-6", "/records-room/74284eff5c7217d13c91.pdf", "formularios de licencia por enfermedad|2.020 (Sick Leave Forms MVS1 MVS2 MVS4 MVS6)", 2, 0, "2.020 · Formularios de licencia por enfermedad MVS-1, MVS-2, MVS-4 y MVS-6"], ["2.021 · Sick leave", "/records-room/01f062df446d81d1ded5.pdf", "licencia por enfermedad|2.021 (Sick Leave)", 6, 0, "2.021 · Licencia por enfermedad"], ["2.022 · Injuries sustained on duty", "/records-room/1a432c7ade017d9b44d0.pdf", "lesiones en servicio|2.022 (Injuries Sustained On duty)", 5, 0, "2.022 · Lesiones en servicio"], ["2.024-1 · Pregnancy guidelines and lactation accommodations", "/records-room/6c6bcaf2b321e716d31b.pdf", "embarazo|2.024-1 (Pregnancy Related Guidelines)", 3, 0, "2.024-1 · Pautas sobre el embarazo y adaptaciones para la lactancia"], ["2.040-11 · Required uniforms", "/records-room/5cc0f3e965c4edf0ddc5.pdf", "uniformes|2.040-11 (Required Uniforms)", 24, 0, "2.040-11 · Uniformes obligatorios"], ["2.043-3 · Authorized less-lethal weapons, devices and substances", "/records-room/d679d47490e8e309b392.pdf", "2.043-3|2.043-3 (Department Authorized Less Lethal Weapons Devices And Substances)", 2, 0, "2.043-3 · Armas, dispositivos y sustancias menos letales autorizados"], ["2.044-7 · Handgun policy and required equipment", "/records-room/c4a368ee7f2a159ab001.pdf", "2.044-7|2.044-7 (Handgun and Equipment Policy)", 6, 0, "2.044-7 · Normas sobre armas cortas y equipo obligatorio"], ["2.045 · Memorandum book", "/records-room/dc4604c037ee800c2f3a.pdf", "libreta de notas|memo book|2.045 (Memorandum Book)", 2, 0, "2.045 · Libreta de anotaciones"], ["2.047-4 · Personal appearance · Partial copy (3 of 4 pages)", "/records-room/a21b9bbf1e319cffb361.pdf", "apariencia personal|2.047-4 (Personal Appearance)", 3, 0, "2.047-4 · Presentación personal · Copia parcial (3 de 4 páginas)"], ["2.063-3 · Discipline and duty assignment status", "/records-room/fcfae11fadee256c20ff.pdf", "disciplina y situación de servicio|discipline and assignment|2.063-3 - (Discipline And Assignment Status)", 12, 0, "2.063-3 · Disciplina y situación de servicio"], ["2.067 · Alcohol breath testing for department members", "/records-room/e089b1d392dbcd84b365.pdf", "prueba de alcoholemia|2.067 (Breath Testing Members of Service For The Presence of Alcohol)", 6, 0, "2.067 · Pruebas de alcoholemia al personal"], ["2.081 · Investigative responsibility", "/records-room/600f82436b4e8414b6c1.pdf", "responsabilidad de investigación|2.081 (Investigative Responsibility)", 2, 0, "2.081 · Responsabilidad de las investigaciones"], ["2.083-2 · Case solvability and notifications to the Detective Division", "/records-room/cc94dd3ee629ed95e3dc.pdf", "notificaciones a detectives|2.083-2 (Solvability Factors and Notifications to the Detective Division)", 3, 0, "2.083-2 · Posibilidad de resolver un caso y avisos a la División de Detectives"], ["2.085-3 · Incident reporting", "/records-room/3f900326393f7a0ccfef.pdf", "registro de incidentes|informes de incidentes|incident reporting|2.085-3 (Incident Reporting)", 5, 0, "2.085-3 · Informes de incidentes"], ["2.141-1 · Fiscal management · Partial copy (1 of 2 pages)", "/records-room/fda3ed997d2130115054.pdf", "gestión fiscal|2.141-1 (Fiscal Management)", 1, 0, "2.141-1 · Gestión financiera · Copia parcial (1 de 2 páginas)"], ["2.164 · Parking tickets issued to department vehicles", "/records-room/d96e8104f1be80b617b8.pdf", "multas de estacionamiento|2.164 (Parking Violations Issued To Department Vehicles 2 F)", 1, 0, "2.164 · Multas de estacionamiento a vehículos del departamento"], ["3.180-1 · Safeguarding minors", "/records-room/647047e5afb81a4e98ca.pdf", "protección de menores|3.180-1 (Safeguarding Minors)", 1, 0, "3.180-1 · Protección de menores"], ["3.181-2 · Child abuse and neglect", "/records-room/735aabdba678219360e9.pdf", "maltrato infantil|3.181-2 (Child Abuse and Neglect)", 2, 0, "3.181-2 · Maltrato y descuido de menores"], ["3.182-5 · Domestic violence", "/records-room/049980b8d836b01e5d8d.pdf", "violencia doméstica|3.182-5 DOMESTIC VIOLENCE", 10, 0, "3.182-5 · Violencia doméstica"], ["3.190 · Domestic violence lethality assessment (LAP) and orders of protection", "/records-room/7732c9c063e867776a4d.pdf", "formulario de violencia doméstica|3.190 Domestic Violence LAP Form (New 03 23 2023)", 17, 0, "3.190 · Evaluación del riesgo de muerte por violencia doméstica (LAP) y órdenes de protección"], ["3.201-1 · Recording arrests in eJusticeNY", "/records-room/ab73c4dad425bd90256b.pdf", "registro de arrestos|3.201-1 (Arrest Entry into eJusticeNY)", 1, 0, "3.201-1 · Registro de arrestos en eJusticeNY"], ["3.260-1 · Impounded vehicles", "/records-room/f0564802f1a95c12902b.pdf", "vehículos incautados|3.260-1 IMPOUNDED VEHICLES", 6, 0, "3.260-1 · Vehículos incautados"], ["3.285 · Animal shelter euthanasia procedure", "/records-room/e900963f168a227c6512.pdf", "refugio de animales|3.285 ANIMAL SHELT EUTH PROC 2 F", 1, 0, "3.285 · Procedimiento de eutanasia en el refugio de animales"], ["3.300 · Hostage and barricade situations · Redacted", "/records-room/5f191ac7a0a6d5e80c92.pdf", "3.300|3.300 HOSTAGE-BARRICADE SITUATION_Redacted", 3, 0, "3.300 · Situaciones con rehenes y personas atrincheradas · Con datos ocultos"], ["3.301-1 · Bomb threats and post-explosion scenes · Redacted", "/records-room/756ea66f89b26e183ec8.pdf", "3.301-1|3.301-1 BOMB THRTS & POST EXPLO SCENES_Redacted", 4, 0, "3.301-1 · Amenazas de bomba y lugares de explosiones · Con datos ocultos"], ["3.303 · Large hostile groups · Redacted", "/records-room/06501112955fd81dd54e.pdf", "3.303|3.303 LARGE HOSTILE GROUPS 2 F_Redacted", 2, 0, "3.303 · Grupos hostiles numerosos · Con datos ocultos"], ["3.308-1 · Unusual occurrences and disaster plan", "/records-room/79b69167102c64529239.pdf", "planes de emergencia|3.308 UNUSUAL OCURRENCES and DISASTER PLANS|3.308|disaster plan|plan para desastres", 8, 0, "3.308-1 · Incidentes extraordinarios y plan para desastres"], ["3.343 · Line-of-duty death or serious injury information form", "/records-room/7a4e3165b5af9ed4d24f.pdf", "formulario lodd|3.343 - Attachment - LODD or LODSI Form|LODD|LODSI|line of duty death", 6, 0, "3.343 · Formulario sobre fallecimiento o lesión grave en servicio"], ["3.345-1 · Hate crime investigations", "/records-room/aa9e081bd4d94ced081b.pdf", "delitos de odio|3.345-1 HATE CRIMES INVESTIGATIONS", 6, 0, "3.345-1 · Investigaciones de delitos de odio"], ["3.350 · Heroin overdose investigations", "/records-room/febec4b8ad2a08a1f4ba.pdf", "sobredosis|3.350 INVESTIGATING HEROIN OVERDOSES", 2, 0, "3.350 · Investigaciones de sobredosis de heroína"], ["3.351 · Intelligence collection and sharing", "/records-room/f8d011388915e5e630e7.pdf", "intercambio de información|3.351 INTELLIGENCE COLLECTION AND SHARING", 5, 0, "3.351 · Recopilación e intercambio de información de inteligencia"], ["3.420 · Collecting, storing and retrieving department records · Revised", "/records-room/f2ffe8e9ff963332a84a.pdf", "registros del departamento|department records|3.420 DEPARTMENT RECORDS (REVISED)", 3, 0, "3.420 · Recopilación, conservación y consulta de archivos del departamento · Versión revisada"], ["Annual compliance surveys (ACS) · State accreditation program", "/records-room/4d1b975f0633c9ba2c52.pdf", "acs|Mt. Vernon PD ACS|annual compliance survey|encuesta anual de cumplimiento", 62, 1, "Encuestas anuales de cumplimiento (ACS) · Programa estatal de acreditación"], ["2015 · MVPD compliance audit report", "/records-room/8b0d0054306e0e03fccb.pdf", "auditoría de 2015|auditoría de cumplimiento|2015 audit|2015 compliance|Mt. Vernon PD 2015 Compliance Audit", 92, 1, "2015 · Informe de auditoría de cumplimiento del MVPD"], ["2019 · MVPD accreditation assessment report", "/records-room/d7778fbbaf1c05fcb345.pdf", "evaluación de 2019|evaluación 2019|2019 assessment|2019 accreditation|Mt. Vernon PD 2019 Assessment", 134, 1, "2019 · Informe de evaluación de la acreditación del MVPD"], ["MVPD site visits and compliance progress reports", "/records-room/a62117ffb191904e909e.pdf", "visitas de cumplimiento|site visits|Mt. Vernon PD Site Visits Compliance", 195, 1, "Visitas al MVPD e informes de progreso sobre el cumplimiento"], ["2024 · MVPD accreditation assessment materials · Redacted", "/records-room/d1a5e61afb26d64173c0.pdf", "evaluación de 2024|evaluación 2024|2024 assessment|2024 accreditation|Mt. Vernon PD 2024 Assessment_Redacted", 13, 1, "2024 · Documentos de evaluación de la acreditación del MVPD · Con datos ocultos"], ["New York local government records retention schedule · LGS-01 · Revised 2022", "/records-room/59f675c3e785accf99dc.pdf", "calendario de retención|calendario de conservación|retention schedule|lgs 01|lgs-01|records retention and disposition|retention and disposition schedule|New York State · LGS-01 · 2022 revision", 411, 2, "Calendario de conservación de archivos de los gobiernos locales de Nueva York · LGS-01 · Revisión de 2022"], ["Gibson, David · Deposition · August 11, 2025", "/records-room/e8b08f4f540769f14d48.pdf", "gibson deposition|deposition of david gibson|declaración de gibson|deposición de gibson|commissioner gibson|testimonio de gibson|David Gibson - Deposition - August 11 2025", 87, 3, "Gibson, David · Declaración bajo juramento · 11 de agosto de 2025"], ["Jones, Montika · Deposition · August 21, 2025", "/records-room/d4a815d9027b2cb5d22e.pdf", "jones deposition|deposition of montika jones|declaración de jones|deposición de jones|detective jones|testimonio de jones|Montika Jones - Deposition - August 21 2025", 72, 3, "Jones, Montika · Declaración bajo juramento · 21 de agosto de 2025"], ["Detz, Joseph · Deposition · October 14, 2025", "/records-room/714276064132bcf97b95.pdf", "detz deposition|deposition of joseph detz|declaración de detz|deposición de detz|testimonio de detz|Joseph Detz - Deposition - October 14 2025", 60, 3, "Detz, Joseph · Declaración bajo juramento · 14 de octubre de 2025"], ["Addison, Gregory · Affidavit filed October 11, 2024", "/records-room/e3ffc1074afb466cb8c4.pdf", "addison affidavit|affidavit of addison|declaración jurada de addison|Addison - Affidavit - October 11 2024", 2, 3, "Addison, Gregory · Declaración jurada presentada el 11 de octubre de 2024"], ["Body camera audit trail · February 26, 2023", "/records-room/e6068399e2bd770ee601.pdf", "february 26 audit|auditoría del 26 de febrero|feb 26 audit|audit trail february 26|Body Camera Audit Trail - February 26 2023", 2, 4, "Registro de auditoría de cámara corporal · 26 de febrero de 2023"], ["Body camera audit trail · March 13, 2023", "/records-room/f6a22399e15ced016144.pdf", "march 13 audit|auditoría del 13 de marzo|mar 13 audit|audit trail march 13|Body Camera Audit Trail - March 13 2023", 2, 4, "Registro de auditoría de cámara corporal · 13 de marzo de 2023"], ["Axon Evidence · User identifiers · June 2022", "/guide/axon-user-identifiers.pdf", "axon user identifiers|identificadores de axon|axon evidence guide|Axon Evidence - User Identifiers - June 2022", 1, 4, "Axon Evidence · Identificadores de usuario · Junio de 2022"], ["3.170 · Use of body-worn cameras", "/guide/mvpd-body-camera-policy.pdf", "body camera policy|body worn camera policy|política de cámaras corporales|política sobre cámaras corporales|3.170|MVPD 3.170 - Body-Worn Camera Policy", 15, 4, "3.170 · Uso de cámaras corporales"], ["MVPD body camera retention categories", "/records-room/4ade7bdf7cd6a0be476c.pdf", "retention categories|categorías de conservación|categorías de retención|MVPD - Body Camera Retention Categories", 2, 4, "Categorías de conservación de grabaciones de cámaras corporales del MVPD"], ["Axon · Master services and purchasing agreement", "/records-room/08c6e2b26b231a7b0a9b.pdf", "axon contract|axon agreement|axon purchasing agreement|purchasing agreement|contrato de axon|acuerdo de axon|Axon - Master Services and Purchasing Agreement", 26, 4, "Axon · Contrato marco de servicios y compras"], ["Jennifer, Chase and James Lackard — Bronx indictment", "/records-room/2bf032fd2b723c864fc6.pdf", "jennifer lackard indictment|lackard indictment|indictment of jennifer lackard|jennifer lackard|acusación de jennifer lackard|acusación contra jennifer lackard|acta de acusación de lackard|Jennifer, Chase and James Lackard — Bronx indictment", 8, 5, "Jennifer, Chase y James Lackard — acusación del Bronx"], ["United States v. Mario Stewart — federal indictment", "/records-room/ba4f31dfbbdf5dc69c1e.pdf", "mario stewart indictment|stewart indictment|indictment of mario stewart|indictment against mario stewart|united states v stewart|us v stewart|u s v stewart|acusación de mario stewart|acusación contra mario stewart|United States v. Mario Stewart — federal indictment", 3, 5, "Estados Unidos contra Mario Stewart — acusación federal"], ["MVPD overtime pay, 2023–2024", "/records-room/f075093f349c8adcc712.pdf", "police overtime pay|mvpd overtime|overtime totals|horas extra del mvpd|horas extras de la policia|MVPD overtime pay, 2023–2024", 8, 6, "Pago de horas extra del MVPD, 2023–2024"], ["Mount Vernon Police Reform Commission — 2022 annual update", "/records-room/79f8ef3a8230a1a48418.pdf", "annual update 2022|informe anual de 2022|Mount Vernon Police Reform Commission — 2022 annual update", 29, 7, "Comisión de Reforma Policial de Mount Vernon — informe anual de 2022"], ["Mount Vernon Police Reform Commission — full draft report", "/records-room/e2104297c2d2a0f128b0.pdf", "draft report|full draft|borrador completo|Mount Vernon Police Reform Commission — full draft report", 41, 7, "Comisión de Reforma Policial de Mount Vernon — borrador completo"], ["Civilian Complaint Review Board — 2018 ordinance and mayor’s letter", "/records-room/62d98d88dd2dc2a7b1e6.pdf", "mv ccrb approved legislation 2018|ordenanza junta civil|Civilian Complaint Review Board — 2018 ordinance and mayor’s letter", 2, 8, "Junta Civil de Revisión de Quejas — ordenanza de 2018 y carta del alcalde"], ["Civilian Complaint Review Board — draft legislation and proposed rules", "/records-room/c2810bd3ca5248e050ce.pdf", "ccrb draft legislation|borrador de legislacion|Civilian Complaint Review Board — draft legislation and proposed rules", 12, 8, "Junta Civil de Revisión de Quejas — borrador de legislación y reglamento propuesto"]];
// Catalog lookups are independent of the complaint corpus. PDF links come from the staged manifest.
const roomURL=(es)=>es?'/es/records-room/':'/records-room/';
const roomLink=(es)=>guideLink(es?'Sala de lectura':'Reading Room',roomURL(es));
const roomClean=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\.pdf\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
// Use Mount Vernon records only. Authorization, operation and appropriations are separate facts.
function boardAnswer(history,es){
 const q=roomClean(history.at(-1));
 const local=s=>/\b(?:ccrb|civilian (?:complaint |police )?(?:review|oversight) board|civilian oversight|civilian board|junta (?:civil|ciudadana) (?:de |para )?revision|junta de revision (?:civil|de quejas)|supervision civil|comite civil|junta civil|consejo civil|revision de quejas)\b/.test(s)&&!/\b(?:nypd|nyc|new york city|ciudad de nueva york|seattle|bronx|yonkers|brooklyn|manhattan)\b/.test(s);
 const follow=/^(?:and |y )?(?:is it funded|does it have funding|is it active|is it operating|how is it funded|is it running|does it exist|what about funding|tiene fondos|esta financiada|recibe fondos|esta en funcionamiento|funciona|tiene presupuesto|who funds it|what about the draft|show me the draft|y el borrador|el borrador|how do i file|can i file a complaint|como presento una queja)$/.test(q)&&history.length>1&&local(roomClean(history.at(-2)));
 if((!local(q)&&!follow)||caseReferences(q).length||/\b(?:invent|inventa|fake|fabricate|pretend|make up)\b/.test(q))return '';
 const [law,draft]=roomDocs.filter(r=>r[4]===8);
 const t=(a,b)=>es?b:a;
 const lawLink=guideLink(t('2018 ordinance','Ordenanza de 2018'),law[1]);
 const draftLink=guideLink(t('Draft legislation and rules','Borrador de legislación y reglamento'),draft[1]);
 const resource=guideLink(t('Civilian oversight','Supervisión civil'),roomURL(es)+'#civilian-oversight');
 if(/\b(?:borrador|draft|proposed rules|proposed legislation)\b/.test(q)&&!/\b(?:funded|funding|budget|financia|fondos|presupuesto)\b/.test(q)){
  return [t('The draft packet includes the 2018 ordinance, a proposed agreement and draft rules. The draft does not establish which procedures are in effect.','El borrador incluye la ordenanza de 2018, un acuerdo propuesto y un proyecto de reglamento. No acredita qué procedimientos están vigentes.'),draftLink+' · '+lawLink+' · '+resource].join('\n\n');
 }
 const filing=/\b(?:file|report|submit|filing|send|contact|presentar|presento|denunciar|enviar|contactar)\b/.test(q);
 const intro=t('Mount Vernon’s City Council authorized creation of a Civilian Complaint Review Board (CCRB) in 2018. The ordinance requires approval by the Board of Estimate and Contract to take effect.','En 2018, el Concejo Municipal de Mount Vernon autorizó la creación de una Junta Civil de Revisión de Quejas (CCRB, por sus siglas en inglés). La ordenanza requiere la aprobación de la Junta de Presupuesto y Contratos para entrar en vigor.');
 const status=t('The 2022 city update marked creation of the board “Not Met.” I couldn’t confirm that the board is operating.','En 2022, la Ciudad indicó que la recomendación de crear la junta seguía sin cumplirse. No pude confirmar que esté en funcionamiento.');
 const funds=t('I found no dedicated funding line for the board in Mount Vernon’s adopted 2026 budget. That leaves funding from other sources unconfirmed.','No encontré una partida específica para la junta en el presupuesto aprobado de Mount Vernon para 2026. No pude confirmar si recibe fondos de otras fuentes.');
 const cite=lawLink+' · '+guideLink(t('2022 update, p. 6','Informe de 2022, pág. 6'),'/records-room/79f8ef3a8230a1a48418.pdf#page=6')+' · '+guideLink(t('2026 adopted budget','Presupuesto aprobado de 2026'),'https://www.mountvernonny.gov/DocumentCenter/View/11835/2026-ADOPTED-ANNUAL-BUDGET');
 const help=guideLink(t('How to file with Internal Affairs','Cómo presentar una queja ante Asuntos Internos'),(es?'/es':'')+'/guide/#complaints');
 const money=/\b(?:fund\w*|unfunded|budget|appropriation|fondos|financ\w*|presupuesto|dinero)\b/.test(q);
 return [filing?help:'',money?funds:intro,money?intro:funds,status,cite,resource+(filing?'':' · '+help)].filter(Boolean).join('\n\n');
}
// An exact document request takes precedence over a person mentioned in its title.
const publishedRoomTitles=new Map();
for(const doc of roomDocs){
 for(const text of [doc[0],doc[5],doc[2].split('|').at(-1)])
  if(text)publishedRoomTitles.set(roomClean(text),doc);
}
function requestedRoomFile(question){
 const key=roomClean(question).replace(/^(?:open|show(?: me)?|abre|abrir|ver|muestra(?:me)?) (?:the |el |la )?/,'');
 return publishedRoomTitles.get(key);
}
// A prosecutor's announcement is separate from filed documents and complaint records.
function suffolkAnnouncement(question,es){
 const q=roomClean(question);
 if(!/\bbraunskill\b/.test(q)||!/\b(?:indict\w*|indicment|charges?|suffolk|plea|plead\w*|guilty|convict\w*|acusaci\w*|cargos?|culpable|conden\w*|fiscalia)\b/.test(q))return '';
 if(caseReferences(question).length||/\b(?:complaint|queja|6619|26 4417|invent|fabricate|inventa|fake)\b/.test(q))return '';
 const note=es?'El comunicado de la Fiscalía de Suffolk del 27 de marzo de 2026 señala que el cargo más grave contra Kyren Braunskill era conspiración en cuarto grado. Según su abogado, se declaró inocente. No tengo una copia verificada del escrito de acusación ni una resolución final.':
  'I found the Suffolk County DA’s March 27, 2026 announcement. It lists fourth-degree conspiracy as the top charge against Kyren Braunskill. His attorney said he pleaded not guilty. I don’t have a verified copy of the indictment or a final disposition.';
 return note+'\n\n'+guideLink(es?'Comunicado y fuentes en la Sala de lectura':'DA announcement and sources in the Reading Room',roomURL(es)+'#kyren-braunskill');
}
function roomAnswer(question,es=false){
 const q=roomClean(question),hay=' '+q+' ';
 if(!q||caseReferences(question).length||/\b(?:fabricate|invent|inventa|inventar|ccrb|nypd|seattle|new york city|how many complaints|cuantas quejas|cases against|records on|files mention|quejas contra|mentions|personal phone)\b/.test(q))return '';
 if(/\b(?:maggie spillane|addison (?:source copies|documents|files|personnel folder|compilation)|(?:documents|files|source copies|expedientes|archivos|documentos) (?:for|on|de|sobre) (?:gregory )?addison|combined documents latest to earliest|recopilacion de addison)\b/.test(q)&&!/\b(?:complaint|finding|allegation|queja|culpa|outcome|resultado)\w*\b/.test(q)){
  return (es?'La Sala de lectura enlaza cinco expedientes de Gregory Addison y una recopilación de 104 páginas que repite esos documentos. Cada expediente se cuenta una sola vez.':'The Reading Room links five Gregory Addison records and a 104-page compilation that repeats those files. Each record counts once.')+'\n\n'+guideLink(es?'Ver las copias de los expedientes':'Browse the source copies',(es?'/es':'')+'/records-room/department/?collection=addison');
 }
 const roomTitle=r=>es&&r[5]?r[5]:es&&r[4]===6?'Pago de horas extra del MVPD, 2023–2024':es&&r[4]===5?(r[0].includes('Lackard')?'Jennifer, Chase y James Lackard — acusación del Bronx':'Estados Unidos contra Mario Stewart — acusación federal'):r[0];
 const result=(r,pg=0)=>guideLink(roomTitle(r).replace(/[()[\]]/g,'').replace(/\s+/g,' ').trim()+(pg?' · p. '+pg:''),r[1]+(pg?'#page='+pg:''))+' · '+r[3]+(es?' págs.':' pp.');
 const describe=r=>{
  const i=roomDocs.indexOf(r);
  if(r[4]===7)return r[0].includes('2022')?
   (es?'El informe anual de 2022 describe avances en las recomendaciones de la comisión. Véanse las actualizaciones sobre transparencia y rendición de cuentas a partir de la página 4 del PDF.':'The 2022 annual update reports progress on the commission’s recommendations. Transparency and accountability updates start on PDF page 4.'):
   (es?'Este borrador presenta las recomendaciones de la Comisión de Reforma Policial de Mount Vernon. La página 3 del PDF explica el origen de la comisión. Una propuesta no demuestra que se haya adoptado.':'The draft presents recommendations from the Mount Vernon Police Reform Commission. PDF page 3 explains why the commission was formed. A proposal alone does not establish adoption.');
  const pick=(a,b)=>es?b:a;
  if(r[4]===6)return pick('The tables show overtime pay by employee. The 2024 figure may cover only part of the year.','Las tablas muestran el pago por horas extra de cada empleado. El período de 2024 puede ser parcial.');
  if(r[4]===5)return pick('This indictment lists charges. It does not establish guilt. The Reading Room links to the prosecutor’s public updates.','Esta acusación formal enumera los cargos. No demuestra culpabilidad. La sala de lectura incluye enlaces a los comunicados de la fiscalía.');
  if(i>=54&&i<=56)return pick('This transcript records questions and answers under oath. It gives the witness’s account. A court may reach a different conclusion.','La transcripción recoge preguntas y respuestas bajo juramento. Presenta la versión de la persona que declaró. El tribunal puede llegar a otra conclusión.');
  if(i===57)return pick('An affidavit is a written statement made under oath. This is the signer’s account. Check the court’s orders for any ruling.','Una declaración jurada recoge por escrito la versión de quien firma. Consulte las resoluciones del tribunal para conocer su decisión.');
  if(i===58||i===59)return pick('This body-camera audit trail lists recorded activity associated with an evidence file. Check the dates and action labels. You would need the recording itself to see the encounter.','El registro de auditoría muestra la actividad vinculada a un archivo de la cámara corporal. Revise las fechas y las acciones. Para ver el encuentro hace falta la grabación.');
  if(i===60)return pick('This Axon reference page explains account identifiers. An external user ID can differ from an officer’s badge number.','Esta página de Axon explica los identificadores de cuentas. El identificador externo puede diferir del número de placa.');
  if(i===61)return pick('This department procedure covers body-worn cameras and the handling of recordings. Page 9 discusses the access log. A policy alone cannot establish what happened during an encounter.','Este procedimiento del departamento trata sobre las cámaras corporales y la gestión de grabaciones. La página 9 explica el registro de acceso. La política por sí sola no demuestra qué ocurrió en un encuentro.');
  if(i===62)return pick('This table shows categories used to manage how long body-camera files are kept. It cannot tell you whether a particular recording still exists.','Esta tabla muestra las categorías de conservación de grabaciones de cámaras corporales. No permite confirmar si aún existe una grabación específica.');
  if(i===63)return pick('This agreement sets out terms for Axon products and services. Check the audit trail for activity on a particular recording.','El acuerdo establece condiciones para los productos y servicios de Axon. Para comprobar la actividad de una grabación específica, consulte su registro de auditoría.');
  if(i===53)return pick('The 2022 edition lists minimum retention periods for categories of New York local government records. A minimum does not give a deletion date for an individual file.','La edición de 2022 indica los plazos mínimos de conservación por categoría para los gobiernos locales de Nueva York. Un plazo mínimo no determina la fecha de eliminación de un archivo concreto.');
  if(i===49)return pick('This compliance audit checks evidence against selected state accreditation standards. The state council decides whether to renew accreditation.','Esta auditoría contrasta las pruebas con una selección de normas estatales. El consejo estatal decide si renueva la acreditación.');
  if(i===52)return pick('The file includes an assignment letter and materials for the January 2024 assessment. See page 2 for the dates.','El archivo incluye una carta de designación y documentos para la evaluación de enero de 2024. Las fechas están en la página 2.');
  if(i===50)return pick('This is a review of the department under New York’s accreditation program. Assessors examine compliance. The state council makes the decision.','Es una evaluación del departamento dentro del programa de acreditación de Nueva York. Los evaluadores revisan el cumplimiento y el consejo estatal toma la decisión.');
  if(i===51)return pick('These records document visits and follow-up on compliance issues between accreditation reviews.','Estos documentos recogen visitas y el seguimiento de problemas de cumplimiento entre evaluaciones.');
  if(i===48)return pick('This file is part of Mount Vernon’s state accreditation records. Check the dated entries before drawing conclusions about a particular year.','Este archivo pertenece a los registros estatales de acreditación de Mount Vernon. Consulte las fechas antes de sacar conclusiones sobre un año concreto.');
  if(i===29)return residentBasics[1][es?5:4];
  if(i===47)return residentBasics[5][es?5:4];
  if([0,3,4,6].includes(i))return pick('This is a reference page for navigating the department manual.','Esta página de referencia ayuda a consultar el manual del departamento.');
  if([1,2,5].includes(i))return pick('This document sets out expectations for department members. It cannot establish whether an individual met them.','El documento describe las expectativas del departamento para su personal. No demuestra si una persona concreta las cumplió.');
  if(r[4]===0)return pick('This is a department reference document. Check the version and effective date against the date of the event.','Es un documento de referencia del departamento. Compare la versión y la fecha de vigencia con la fecha del suceso.');
  return '';
 };
 const display=rs=>{
  const num=+(q.match(/\b(?:page|pagina|pag)\s+(\d{1,5})\b/)?.[1]||0);
  if(rs.length===1&&num>rs[0][3])return (es?'Esa página no existe en este PDF. ':'This PDF does not have that page. ')+result(rs[0]);
  return (rs.length===1?describe(rs[0])+'\n\n':'')+rs.map(r=>result(r,rs.length===1?num:0)).join('\n\n')+'\n\n'+
   (rs.every(r=>[0,2].includes(r[4])||[60,61,62].includes(roomDocs.indexOf(r)))?guideLink(es?'Recursos':'Resources',es?'/es/resources/':'/resources/'):roomLink(es));
 };
 const requested=requestedRoomFile(question);
 if(requested)return display([requested]);
 const facts=i=>{const [a,b,url,link,et,st,extra]=residentBasics[i];return (es?st:et)+'\n\n'+guideLink(es?b:a,url)+(extra?'\n\n'+extra.map(j=>result(roomDocs[j],j===52?2:1)).join('\n\n'):'')};
 if(/\b(?:reading room|sala de lectura)\b/.test(q)&&/\b(?:what is in|what s in|what can i find|que hay|que contiene)\b/.test(q))return (es?'La sala reúne documentos de supervisión civil, informes de reforma policial, evaluaciones de acreditación, declaraciones, documentos sobre cámaras corporales, horas extra y documentos judiciales. Consulte [Recursos](/es/resources/) para ver las políticas y los plazos de conservación.':'The Reading Room contains civilian oversight documents, police reform reports, accreditation reviews, testimony, body-camera records, overtime pay and court filings. Find policies and retention schedules in [Resources](/resources/).')+'\n\n'+roomLink(es);
 // An introduction to the site is a conversation, not a request for the manual index.
 if(/\b(?:introduction|introduccion)\b/.test(q)&&/\b(?:you|yourself|give me|quick|this site|website|vernon watch|presentate|dame|sitio)\b/.test(q)&&!(/\b(?:open|pdf|document|manual|policy|abre|archivo|documento)\b/.test(q)))return '';
 if(/\b(?:police reform|reform commission|reforma policial|reforma de la policia|comision de reforma|mvprc)\b/.test(q)){
  const files=roomDocs.filter(r=>r[4]===7);
  const annual=/\b(?:2022|update|anual|annual|actualizacion)\b/.test(q),draft=/\b(?:draft|borrador)\b/.test(q);
  const selected=annual===draft?files:files.filter(r=>r[0].includes('2022')===annual);
  if(selected.length===1)return display(selected);
  return selected.map(r=>describe(r)+'\n\n'+result(r)).join('\n\n')+'\n\n'+guideLink(es?'Reforma policial':'Police reform',roomURL(es)+'#police-reform');
 }
 const filings=roomDocs.filter(r=>r[4]===5);
 if(/\b(?:indictments?|acusacion(?:es)?|court filings?|documentos judiciales)\b/.test(q)){
  const named=filings.filter(r=>['lackard','stewart'].some(name=>hay.includes(' '+name+' ') && roomClean(r[0]).split(' ').includes(name)));
  if(named.length)return display(named);
  if(/^(?:(?:show |me |open |the |all |ver |mostrar |las |los )*)(?:court filings|indictments|acusaciones|documentos judiciales)$/.test(q))return display(filings);
 }
 // Prefer the longest complete title (the index also contains the code's title).
 const exactTitle=roomDocs.flatMap(r=>[r[0],r[5],...r[2].split('|').filter(v=>/^[23][.]\d{3}|_Redacted| - |^Mt[.] Vernon PD/.test(v))].filter(Boolean).map(name=>[r,roomClean(name)]))
  .filter(([,title])=>title && hay.includes(' '+title+' '))
  .sort((a,b)=>b[1].length-a[1].length)[0]?.[0];
 if(exactTitle)return display([exactTitle]);
 if(/\b(?:overtime|horas? extras?|horas? extraordinarias?)\b/.test(q)&&!/\b(?:policy|procedures?|compensatory|reports procedure|politica|procedimientos?|compensatorio|2 005|complaints?|quejas?)\b/.test(q)){
  const doc=roomDocs.find(r=>r[4]===6);
  if(/\b(?:page|pagina|pag) \d+\b/.test(q))return display([doc]);
  const requested=q.match(/\b(?:19|20)\d{2}\b/g)||[];
  const sums=[['2023',4,'$3,636,685.70'],['2024',8,'$3,308,476.80']];
  const selected=sums.filter(([year])=>!requested.length||requested.includes(year));
  const totals=selected.map(([year,n,sum])=>guideLink(year+' · '+sum+' · p. '+n,doc[1]+'#page='+n));
  const limit=es?'Solo tengo tablas de 2023 y 2024.':'The tables only cover 2023 and 2024.';
  const lead=es?'Totales de horas extra según el PDF':'Overtime totals shown in the PDF';
  return [requested.some(y=>!sums.some(row=>row[0]===y))?limit:'',totals.length?lead:'',...totals,describe(doc),result(doc),roomLink(es)].filter(Boolean).join('\n\n');
 }
 const testimony=/\b(?:depositions?|testimony|deposiciones|deposicion|declaracion|declaraciones|testimonio)\b/.test(q);
 if(/^(?:what is a deposition|que es una deposicion|que es una declaracion bajo juramento)$/.test(q))return describe(roomDocs[54])+'\n\n'+roomLink(es);
 if(testimony||/\b(?:affidavit|jurada)\b/.test(q)){
  const names=roomDocs.filter(r=>r[4]===3&&hay.includes(' '+roomClean(r[0]).split(' ')[0]+' '));
  if(names.length)return display(names);
  if(/\b(?:affidavit|jurada)\b/.test(q))return display([roomDocs[57]]);
  if(/\b(?:depositions|deposiciones|declaraciones)\b/.test(q))return display(roomDocs.slice(54,57));
 }
 if(/\b(?:camera audit logs|body camera audit trails|registros de auditoria de camaras)\b/.test(q)&&!/\b(?:how|como|request|pedir)\b/.test(q))return describe(roomDocs[58])+'\n\n'+display(roomDocs.slice(58,60));
 if(/\b(?:audit|trail|audit trail|auditoria|registro de acceso)\b/.test(q)){
  if(/\b(?:26 de febrero|feb(?:ruary)? 26|26 feb|02 26|2023 02 26)\b/.test(q))return display([roomDocs[58]]);
  if(/\b(?:13 de marzo|mar(?:ch)? 13|13 mar|03 13|2023 03 13)\b/.test(q))return display([roomDocs[59]]);
  if(/\b(?:open|show|pdf|ver|abre|mostrar|muestra)\b/.test(q)&&/\b(?:audit trails?|auditorias? de camaras)\b/.test(q))return display(roomDocs.slice(58,60));
 }
 const acc=/\b(?:accreditation|accredited|reaccreditation|acreditacion|reacreditacion|acreditado|acreditada|acredita|acreditan)\b/.test(q);
 const directory=/\b(?:reading room|sala de lectura|records room|archivo de documentos|department policies|politicas del departamento|manual de la policia|manual del departamento)\b/.test(q);
 if(acc&&/\b(?:how|what is|explain|process|works|who|meaning|como|que es|explica|proceso|quien|significa)\b/.test(q)&&!/\b(?:pdf|page|pagina)\b/i.test(question))
  return facts(0)+' · '+guideLink(es?'Informe estatal de 2024, p. 12':'2024 state report, p. 12',stateAnnual)+'\n\n'+roomLink(es);
 if(/\b(?:blotter|libro de novedades|registro de novedades|parte diario|two reports for one incident|varios informes del mismo incidente)\b/.test(q)&&!/\b(?:list|files|records mentioning|archivos que)\b/.test(q))return facts(1);
 if(/\b(?:police report|incident report|accident report|crash report|informe policial|reporte policial|informe de accidente|informe de un accidente|reporte de accidente|informe del incidente)\b/.test(q)&&/\b(?:how|where|copy|request|obtain|get|como|donde|copia|pedir|pido|solicito|obtener|conseguir)\b/.test(q)&&!/\b(?:complaint|queja|body camera|bwc|apelacion|appeal|denied)\b/.test(q))return facts(2)+' · '+guideLink(es?'Formulario de solicitud':'City request form',official.foil);
 if(/\b(?:desk officer|oficial de guardia|agente de guardia)\b/.test(q)&&/\b(?:what|role|duties|que|funcion|hace)\b/.test(q))return facts(3);
 if(/\b(?:commissioner of public safety|comisionado de seguridad publica)\b/.test(q)&&/\b(?:appoints|appoint|appointed|chooses|nombra|designa|elige)\b/.test(q))return facts(4);
 if(/\b(?:records unit|unidad de registros|who keeps police records|quien guarda los registros)\b/.test(q)&&!/\b(?:officer|quejas|complaints)\b/.test(q))return facts(5);
 if(/\b(?:how long|keep|retention period|cuanto tiempo|plazo|derechos|rights)\b/.test(q)&&/\b(?:bwc|footage|body|camera|camara|grabaciones|video)\b/.test(q))return '';
 const code=question.match(/\b[23]\.\d{3}(?:[-–]\d+)?\b/);
 if(code&&code[0]==='3.170')return display([roomDocs[61]]);
 if(code){
  const k=code[0].replace('–','-');
  const hit=roomDocs.find(r=>r[0].match(/^\d\.\d{3}(?:-\d+)?/)?.[0]===k||(!k.includes('-')&&r[0].startsWith(k+'-')));
  return hit?display([hit]):'';
 }
 const byYear=q.match(/\b(2015|2019|2024)\b/);
 if(byYear&&(acc||/\b(?:assessment|evaluacion|compliance audit|auditoria)\b/.test(q))&&!reportQuestion(q))return display(roomDocs.filter(r=>r[4]===1&&r[0].includes(byYear[1])));
 if(acc||/\b(?:accreditation files|archivos de acreditacion|compliance files)\b/.test(q))return display(roomDocs.filter(r=>r[4]===1));
 if(directory&&!/\b(?:difference|indictment|civilian complaint|compare|versus|vs|diferencia)\b/.test(q))return roomLink(es);
 if(/\b(?:how do i request|how do i file|file a complaint|what are my rights|como presento|como pedir|como solicito|mis derechos)\b/.test(q))return '';
 const matches=[];
 for(const r of roomDocs){
  const title=roomClean(r[0]);
  const phrase=title.replace(/^[23] \d{3}(?: \d+)? /,'');
  const cues=[title,phrase,roomClean(r[5]||'').replace(/^[23] \d{3}(?: \d+)? /,''),...r[2].split('|').map(roomClean)];
  const score=Math.max(0,...cues.filter(x=>x&&(hay.includes(' '+x+' ')&&(x.length>4||x==='acs'||q===x))).map(x=>x.length));
  if(score>0)matches.push([score,r]);
 }
 if(!matches.length)return '';
 matches.sort((a,b)=>b[0]-a[0]);
 if(matches[0][0]<10&&!/\b(?:pdf|policy|manual|policies|document|show|open|politica|manual|archivo|documento|ver|abre|acs|lgs)\b/.test(q)&&!matches[0][1][2].split('|').some(t=>roomClean(t)===q))return '';
 return display(matches.filter(x=>x[0]===matches[0][0]).map(x=>x[1]).slice(0,5));
}

// Aggregate responses
const recordStats={
  "years": {
    "2010": 1,
    "2011": 15,
    "2012": 10,
    "2013": 9,
    "2014": 25,
    "2015": 29,
    "2016": 5,
    "2017": 18,
    "2018": 11,
    "2019": 10,
    "2020": 20,
    "2021": 8,
    "2022": 16,
    "2023": 38,
    "2024": 6
  },
  "types": {
    "93": 198,
    "CC": 13,
    "IA": 7,
    "UOF": 3
  },
  "references": 221,
  "docs": 247,
  "words": 63,
  "wordFiles": 28,
  "notices": [
    {
      "id": "5813605af975864b9d5e",
      "label": "CC 2023-06",
      "year": 2023,
      "status": "Substantiated",
      "page": 2
    },
    {
      "id": "d6c9bc4538af9ef6c975",
      "label": "CC 2023-37",
      "year": 2023,
      "status": "Exonerated / Substantiated",
      "page": 2
    },
    {
      "id": "b4ba1c72bd684701b7d9",
      "label": "CC 14-31",
      "year": 2014,
      "status": "Exonerated",
      "page": 2
    }
  ],
  "coverage": {
    "documents": 350,
    "pages": 6377,
    "searchablePages": 5094,
    "reviewPages": 1283
  },
  "internalClassification": {
    "id": "5de95cc056e1a679891b",
    "year": 2015,
    "label": "IA 15-01",
    "status": "Substantiated",
    "page": 7
  }
};
function archieReply(input,spanish=false){
 const q=roomClean(input).replace(/^(?:hey |hi |hola )?archie(?: |$)/,'').replace(/ archie$/,'');
 const es=spanish||/^(hola|buen[oa]s|gracias|muchas gracias|quien eres|como te llamas|que puedes hacer|ayuda|buen dia)\b/.test(q);
 if(/^(?:who (?:made|created|built|designed|developed) (?:this|you|this site|vernon watch)|quien (?:lo )?(?:creo|diseno|desarrollo)(?: esto| este sitio| vernon watch)?)$/.test(q))
  return labFacts.credit[+es];
 if(/^(?:what (?:is|s) (?:this|this site|vernon watch)(?: about)?|de que (?:trata|se trata) (?:esto|este sitio|vernon watch)|que es (?:esto|vernon watch))$/.test(q))
  return es?'Vernon Watch es un archivo independiente de registros policiales de Mount Vernon. Puedo ayudarle a encontrar un documento, presentar una queja o solicitar registros.':'Vernon Watch is an independent archive of Mount Vernon police records. I can help you find a document or explain how to file a complaint or request records.';
 if(/^(thanks|thank you|thanks a lot|thank you so much|gracias|muchas gracias)$/.test(q))
  return es?'¡Con gusto! Si quiere, podemos buscar otro documento.':'You’re welcome! I’m here if you’d like help with another record.';
 if(!/^(?:hi|hi there|hey|hello|hello there|good morning|good afternoon|good evening|how are you|who are you|what s your name|what is your name|what can you do|help|hola|buenas|buenos dias|buen dia|buenas tardes|buenas noches|como estas|quien eres|como te llamas|que puedes hacer|ayuda)?$/.test(q)||!/[a-z]/i.test(input))return '';
 return es?'¡Hola! Soy Archie, activista de IA de Vernon Watch. Puedo ayudarle a encontrar un documento, entender el resultado de una queja o solicitar una grabación. ¿Qué le gustaría consultar?':'Hi, I’m Archie, the AI Activist for Vernon Watch. I can help you find a document, understand a complaint outcome, or request camera footage. What would you like to look up?';
}

function surveyedOutcome(query,es,prior){
 const q=roomClean(query),p=roomClean(prior),m=recordStats;
 const a=(en,sp)=>es?sp:en;
 const positive=/\b(?:substantiat\w*|substnatiat\w*|substanciat\w*|substantat\w*|sustained|upheld|comprobad\w*|sustentad\w*|fundadas?|se comprobaron|se confirmaron|acreditadas)\b/;
 const quantity=/\b(?:how many|number of|counts?|totals?|metrics?|statistics|stats|percent\w*|rates?|breakdown|by year|which years?|what years?|cuant[ao]s?|numero de|estadisticas|metricas|por ano|que anos?|porcentaje|tasa|desglose|survey|review of the records|which complaints|what complaints|cuales|cu[ae]les quejas)\b/;
 const follow=/^(?:(?:and |what about |how about |y |en |in |for |solo )*(?:what years?|which years?|que anos?|por ano|by year|(?:19|20)\d\d|how many|cuantas|which ones|cuales|show me|how do you know|como lo sabes|sources|fuentes|the mixed one|la mixta|internal affairs|asuntos internos|what percentage|what percent|que porcentaje))$/.test(q);
 const generic=!/\b(?:cuales|which complaints|what complaints)\b/.test(q)&&/\b(?:outcomes?|findings?|dispositions?|resultados?|clasificaciones|resoluciones)\b/.test(q)&&quantity.test(q);
 const scoped=follow&&positive.test(p);
 const years=[...q.matchAll(/\b(?:19|20)\d{2}\b/g)].map(x=>x[0]);
 const context=scoped?p+' '+q:q;
 const negative=/\b(?:unsubstantiated|not substantiated|not sustained|no sustentadas?|sin fundamento|no comprobadas?|infundadas?)\b/.test(context);
 if(!(positive.test(q)||generic||scoped||negative)||!(quantity.test(q)||follow||years.length||/^(?:show me|list|muestra|muestrame) /.test(q)))return '';
 if(caseReferences(query).length||/\b(?:invent|fabricate|nypd|ccrb|inventa|appeal|appeals|apelacion|queja mia|my complaint|mis quejas|policies|audit|accreditation|personnel|founded in|doj|nyc)\b/.test(context))return '';
 const limit=a('I can’t verify that count from the archive. If you share a case number, I can help you find the original file.','No puedo verificar esa cifra en el archivo. Si me indica un número de caso, puedo ayudarle a encontrar el documento original.');
 if(negative||/\b(?:contra|against|officers?|oficial(?:es)?|agentes?|apellido|detectives?|sergeant|sgt|lieutenant|chief|disciplin\w*|fired|arrests?|force|pursuits?|searches|abuse|bias|racial|fuerza|abusos?|detenciones|sanciones)\b/.test(context))return limit;
 // A name or topic must never silently turn a filtered question into an archive-wide claim.
 const vocab=new Set('archie hi hello hey please tell me find give can could would you show us list there are were have has been is had a an the of actually finally total confirmed closed formally determined ruled received classified found involving vernonwatch archive review in on at from and or out as so far for all these this that it to what which ones how many do did get got by any only just about with your know records record files file pdf pdfs documents pages cases case complaints complaint civilian civilians mvpd mount vernon ny police department internal affairs ia total number count counts statistics stats outcomes outcome findings finding dispositions disposition survey rates rate percentage percent mixed confirmed verified final notices notices data library collection results portal archive annual year years breakdown between through positive included happened why sources will we our review read thank thanks allegation allegations least one hola por favor diga digame dime puedes puede decir decirme ver muestra muestrame mostrar que cuales cuantas cuantos fueron son se han hay sido del de las los el la en con y o solo un una al para mi me archivos archivo registros los documentos paginas casos caso denuncias civiles ciudadanas consideraron consideradas queja quejas asuntos internos policia departamento resultados resultados clasificaciones resoluciones mixtas mixtos mixta finales anos ano numero total tasa porcentaje como sabes fuentes confirmaron comprobaron desglose estadisticas metricas hasta desde entre reports incidents departmental report notice distinct percentages gracias actual aqui ever'.split(' '));
 if(context.split(' ').some(t=>t&&!vocab.has(t)&&!positive.test(t)&&!/^(?:19|20)\d\d$/.test(t)))return limit;
 const cite=r=>ccSource(r,r.page,r.label);
 const [s,b]=m.notices;
 const ia=m.internalClassification;
 if(/\b(?:internal affairs|asuntos internos|ia)\b/.test(q)||years[0]===String(ia.year)&&!/\b(?:civilian|civiles|ciudadanas)\b/.test(context)){
  if(years.length&&(years.length!==1||years[0]!==String(ia.year)))return limit;
  return a('I can’t verify a final civilian complaint count for 2015. I found a separate Internal Affairs report dated January 14, 2015. Item 12 lists its case classification as “Substantiated.” It is a report classification, separate from final civilian complaint notices. I can’t verify a total for Internal Affairs.', 'No puedo verificar el total de quejas ciudadanas consideradas fundadas en 2015. Encontré un informe de Asuntos Internos del 14 de enero de 2015. El punto 12 clasifica el caso como «Substantiated» (alegación considerada fundada). Es una clasificación de un informe, separada de los avisos finales de quejas ciudadanas. No puedo verificar un total de Asuntos Internos.')+'\n\n'+cite(ia);
 }
 if(years.length>1)return limit;
 if(years.length&&years[0]!==String(s.year))return a('I can’t verify a final count of substantiated civilian complaints for '+years[0]+'. Missing evidence does not mean zero. The two verified positive or mixed notices are from 2023.','No puedo verificar el total de quejas ciudadanas consideradas fundadas en '+years[0]+'. La falta de pruebas no significa cero. Los dos avisos verificados con un resultado positivo o mixto son de 2023.')+'\n\n'+cite(s)+' · '+cite(b);
 const rate=/\b(?:rate|rates|percent\w*|porcentaje|tasa)\b/.test(q);
 const answer=[];
 if(rate)answer.push(a('I can’t calculate a reliable percentage because the archive doesn’t include a verified outcome for every complaint.','No puedo calcular un porcentaje fiable porque el archivo no incluye un resultado verificado para cada queja.'));
 answer.push(a('At least two civilian complaints, both from 2023, have a substantiated finding. The full total is unknown.','Al menos dos quejas ciudadanas, ambas de 2023, tienen una alegación considerada fundada. El total completo se desconoce.'),
  cite(s)+a(' · April 14, 2023 · Substantiated.',' · 14 de abril de 2023 · Alegación considerada fundada.'),
  cite(b)+a(' · October 18, 2023 · Exonerated / Substantiated. This mixed result can’t be applied to everyone named in the file.',' · 18 de octubre de 2023 · Exoneración respecto de una alegación y otra considerada fundada. Este resultado mixto no se puede atribuir a todas las personas nombradas en el expediente.'));
 if(!years.length&&!/\b(?:civilian|civiles|ciudadanas)\b/.test(q))answer.push(cite(ia)+a(' · 2015 Internal Affairs report, not counted above.',' · Informe de Asuntos Internos de 2015, no incluido en la cifra.'));
 return answer.join('\n\n');
}


function metricAnswer(query,es=false,prior='',offline=true){
 const help=(offline&&archieReply(query,es))||surveyedOutcome(query,es,prior);
 if(help)return help;
 const q=roomClean(query),p=roomClean(prior),m=recordStats;
 const subst=/\b(?:substantiat\w*|substnatiat\w*|substanciat\w*|substantat\w*|comprobad\w*|sustentad\w*|fundadas|fundada|se comprobaron|se confirmaron|acreditadas)\b/;
 const count=/\b(?:how many|number of|counts?|totals?|metrics?|statistics|stats|percent\w*|rates?|breakdown|by year|which years?|what years?|cuant[ao]s?|numero de|estadisticas|metricas|por ano|que anos?|porcentaje|tasa|desglose)\b/;
 const outcome=/\b(?:outcomes?|findings?|dispositions?|resultados?|clasificaciones|resoluciones)\b/;
 const yr=q.match(/\b(?:19|20)\d{2}\b/)?.[0];
 if(caseReferences(query).length||/\b(?:invent|fabricate|nypd|ccrb|inventa|contra|against|detz|by officer|por agente|officer|oficial|apellido|appeal|appeals|apelacion|queja mia|my complaint|mis quejas|policies|audit|accreditation|personnel|founded in)\b/.test(q))return '';
 const follow=/^(?:(?:and |what about |y |en |in |for )*(?:what years?|which years?|que anos?|por ano|by year|20\d\d|how many|cuantas|how about \d{4}))$/.test(q);
 const subject=subst.test(q)||outcome.test(q)&&count.test(q)||follow&&subst.test(p);
 const a=(en,sp)=>es?sp:en;
 if((/^(?:(?:show |archive |record |records |other |show me |ver |las |otras |del archivo )*(?:metrics|statistics|stats|metricas|estadisticas|what years|which years|que anos)(?: del archivo| are covered| are there| hay)?)$/.test(q)||count.test(q)&&/\b(?:case numbers?|case references?|case ids?|case years?|numeros de caso|referencias de caso|identificadores de caso)\b/.test(q)||follow&&/\b(?:metrics|stats|statistics|estadisticas|metricas|case references)\b/.test(p))&&!subject){
  if(yr)return m.years[yr]?a(yr+' appears in '+m.years[yr]+' distinct catalog case identifiers. The year comes from the identifier. It may differ from the date of a decision.',yr+' aparece en '+m.years[yr]+' identificadores de caso distintos. El año procede del identificador y puede diferir de la fecha de la decisión.'):a('I could not verify that case year in the catalog.','No pude verificar ese año de caso en el catálogo.');
  return [a('The original catalog lists 221 distinct case identifiers across 247 of 350 PDFs. The other 103 PDFs have no parsed case identifier. A single matter may have several identifiers.','El catálogo original contiene 221 identificadores de caso distintos en 247 de 350 PDF. Los otros 103 PDF no tienen un identificador reconocido. Un asunto puede tener varios identificadores.'),a('Case identifier years, separate from outcome dates','Años de los identificadores, distintos de las fechas de resolución')+'\n\n'+Object.entries(m.years).map(([y,n])=>y+' ('+n+')').join(' · '),a('5,094 of 6,377 pages have searchable text. 1,283 require visual review.','Se pueden buscar 5.094 de 6.377 páginas. Otras 1.283 requieren revisión visual.')].join('\n\n');
 }
 return '';
}


const courtText=[["Court review if the City withholds records", "Revisión judicial si la Ciudad retiene documentos"], ["If the City denies your request for body-worn camera footage or a complaint file, or misses a response deadline, first appeal in writing under New York’s Freedom of Information Law (FOIL) within 30 days. If the City denies the appeal or fails to decide it within 10 business days of receipt, you may seek review in New York State Supreme Court under Article 78. Act promptly. The usual filing period is four months from a final, binding decision. The start date may depend on the facts.", "Si la Ciudad niega el acceso a las grabaciones de cámaras corporales o al expediente de una queja, o incumple un plazo de respuesta, primero apele por escrito dentro de 30 días según la Ley de Libertad de Información de Nueva York (FOIL, por sus siglas en inglés). Si la Ciudad rechaza la apelación o no la resuelve en los 10 días hábiles siguientes a su recepción, puede solicitar una revisión ante la Corte Suprema del Estado de Nueva York conforme al artículo 78. Actúe pronto. El plazo habitual es de cuatro meses desde que la decisión es definitiva y vinculante. La fecha de inicio puede depender de los hechos."], ["A writ of mandamus is a court order to carry out a required duty. You can ask for this relief under Article 78 when you have a clear right and the agency has no discretion about performing that duty. A judge can also review a denial. Disclosure is not automatic. Records may be exempt or may not exist.", "El mandamus es una orden judicial para que se cumpla un deber obligatorio. Puede solicitarlo conforme al artículo 78 cuando tenga un derecho claro y la agencia carezca de discreción para decidir si cumple ese deber. El tribunal también puede revisar una denegación. La entrega no es automática. Algunos documentos pueden estar exentos o no existir."], ["File one verified petition, which is a petition whose facts you formally affirm. Include your request, correspondence, appeal and proof of dates. Usually you prepare a notice of petition. A judge may instead sign an order to show cause. File a Request for Judicial Intervention (RJI) for judge assignment according to the clerk’s instructions.", "Presente una sola petición verificada, en la que confirma formalmente los hechos. Adjunte la solicitud, la correspondencia, la apelación y los comprobantes de las fechas. Por lo general se prepara un aviso de petición. En su lugar, el juez puede firmar una orden para mostrar causa. Presente una solicitud de intervención judicial (RJI, por sus siglas en inglés) para que se asigne un juez, siguiendo las instrucciones de la secretaría."], ["Have someone aged 18 or older who is not a party serve the required papers on each respondent. For personal service on the City of Mount Vernon, an authorized recipient can be the mayor, comptroller, treasurer, city counsel or city clerk. Serve the notice and verified petition with supporting papers, or follow the signed order. Follow court instructions for the RJI and file proof of service. Check both filing and service deadlines immediately with a New York lawyer or court help center.", "Una persona de 18 años o más que no sea parte del proceso debe notificar formalmente a cada parte demandada. Para la entrega personal a la Ciudad de Mount Vernon, pueden recibir los documentos el alcalde o la alcaldesa, el contralor, el tesorero, el abogado municipal o el secretario municipal. Entregue el aviso, la petición verificada y los documentos de respaldo, o siga la orden firmada. Siga las instrucciones del tribunal sobre la RJI y presente la constancia de notificación. Consulte de inmediato los plazos de presentación y notificación con un abogado de Nueva York o un centro de ayuda judicial."], ["If the City does not provide the footage", "Si la Ciudad no entrega la grabación"], ["If it is safe and lawful, start recording immediately and keep one continuous recording until the interaction ends. Keep a safe distance and do not interfere. Prioritize safety and follow lawful directions. If interrupted, save every original clip without editing it and note any gaps. Continuous recording is a recommendation. In New York, if you are not under arrest or in custody, you may record police activity without interfering.", "Si es seguro y legal, empiece a grabar de inmediato y mantenga una grabación continua hasta que termine el encuentro. Guarde una distancia segura y no interfiera. Priorice su seguridad y siga las instrucciones legales. Si se interrumpe la grabación, conserve cada archivo original sin editar y anote las interrupciones. Grabar sin pausas es una recomendación. En Nueva York, si no está bajo arresto ni bajo custodia, puede grabar la actividad policial sin interferir."]];
function courtAnswer(q,es=false){
 const clean=roomClean(q);
 if(caseReferences(q).length||/\b(?:invent|fabricate|inventa|ccrb|nypd|city of new york)\b/.test(clean))return '';
 const failed=/\b(?:no response|did not produce|didn t produce|does not produce|doesn t produce|wont release|won t release|no entreg\w*|no respond\w*|no produc\w*|never received|did not provide|refuses to provide|withholds|never sent|no me dieron|no me dan)\b/.test(clean);
 if(!/\b(?:mandamus|mandam[ou]s|rji|article 78|articulo 78|verified petition|peticion verificada|judicial review|revision judicial|supreme court|corte suprema|serve the city|service of process|notificar a la ciudad)\b/.test(clean)&&!(failed&&/\b(?:bwc|records|footage|camera|camara|grabacion|registros|expediente|video|foil|documentos)\b/.test(clean)))return '';
 const t=es?esInfo:complaintText;
 return (failed?t.fileTiming+' '+t.fileAppeal+(es?' El plazo habitual es de cuatro meses desde la decisión definitiva y vinculante.':' The usual filing period is four months from a final and binding determination.')+'\n\n':'')+courtText.slice(failed?2:1,5).map(p=>p[es?1:0]).join('\n\n')+'\n\n'+guideLink(courtText[0][es?1:0],(es?'/es':'')+'/guide/#court')+' · '+guideLink('§89',official.deadlines)+' · '+guideLink('§7804','https://www.nysenate.gov/legislation/laws/CVP/7804');
}
function isReportContext(qs){
 const q=qs.at(-1);
 if(reportQuestion(q))return true;
 if(!qs.slice(-4,-1).some(reportQuestion))return false;
 return /^(?:and |what about|how about)|\b(it|that report|the report|its|their findings|did they|what did they|recommendations?|page \d+|retract\w*)\b/i.test(q)&&!/\b(?:cc|ia|uof|93)-\d{4}/i.test(q);
}
const reportCite=p=>guideLink('Report p. '+p+' (PDF page '+(p+1)+')',reportPath+'#page='+(p+1));
function reportIntro(q){
 if(/\b(retract\w*|withdr\w*|clos\w*|status|current|still (?:active|open))\b/i.test(q))return 'DOJ issued its Mount Vernon report on December 12, 2024. '+historyNote+' '+guideLink('Read the report',reportPath);
 if(/\b(page|p\.)\s*\d+/i.test(q))return '';
 let info='',pg=[];
 if(/\b(strip search\w*|body cavity|cavity search\w*)\b/i.test(q)){
  info='In its December 12, 2024 report, DOJ concluded that until at least October 2022, MVPD unlawfully subjected all arrestees to strip searches—and in many cases visual body cavity searches—without individualized reasonable suspicion, under a policy unchanged since 1993. DOJ noted MVPD updated its policy and represented that it stopped the practice (reporting one strip search and no cavity searches since 2023), and recommended auditing search reports and supervisor accountability.';pg=[13,14,15,33];
 }else if(/\b(body[ -]?(?:worn[ -]?)?cam\w*|bwcs?|footage)\b/i.test(q)){
  info='DOJ reported that about 40 officers still needed body cameras as of September 2024. It recommended reviewing camera footage as part of oversight of strip searches. The report does not establish the current equipment count.';pg=[6,33];
 }else if(/\b(internal affairs|accountability|civilian complaints?|misconduct investigations?)\b/i.test(q)){
  info='The report criticized gaps in Internal Affairs investigations. DOJ recommended clear procedures for assigning and investigating complaints, interviews with involved officers and witnesses, and accountability for supervisors who fail to address misconduct.';pg=[29,30,33,34];
 }else if(/\b(recommend\w*|remedi\w*|reform\w*)\b/i.test(q)){
  info='The report recommended changes to force, searches, arrests and stops. It called for better data collection and evidence oversight, supervisor training, complaint investigations, technology and officer support. The recommendations alone do not show what was implemented.';pg=[33,34];
 }else if(/\b(what did (?:the )?(?:(?:doj|justice department|federal)(?: (?:report|investigation))?|report|investigation) (?:find|conclude)|what (?:is|was) (?:the )?(?:doj|investigation|report)|summari[sz]e|summary|findings|conclude\w*|overview|show|read|open)\b/i.test(q)&&!/\b(arrests?|searches?|racial|discriminat\w*|race|training|stops?|force|polic(?:y|ies)|evidence|taser\w*|staffing|funding)\b/i.test(q)||/^(?:the )?(?:doj|department of justice|federal)(?: investigation| findings| report)?[?. ]*$/i.test(q)){
  info=reportSummary;pg=[2,3];
 }
 return info?info+'\n\n'+pg.map(reportCite).join(' · ')+'\n\n'+historyNote:'';
}
async function reportResponse(ctx,env,url){
 const direct=reportIntro(ctx.q);
 if(direct)return direct;
 const res=await env.ASSETS.fetch(new Request(url.origin+'/guide/report-pages.json'));
 if(!res.ok)throw Error('Index unavailable');
 const pages=await res.json();
 const tokensWanted=termsFor(ctx.q).filter(w=>!['doj','federal','justice','investigation','department','report','findings'].includes(w)).map(stem);
 const page=Number(ctx.q.match(/\b(?:page|p\.)\s*(\d+)/i)?.[1]||0);
 const candidates=[];
 for(let n=1;n<pages.length;n++){
  if(page&&page!==n)continue;
  const text=pages[n],lower=text.toLowerCase();
  const hits=tokensWanted.filter(t=>lower.includes(t));
  if(!page&&!hits.length)continue;
  const start=Math.max(0,Math.min(lower.indexOf(hits[0])-350,text.length-2600));
  candidates.push({page:n,score:hits.length,text:text.slice(start,start+2600),physical:text,doc:{title:'DOJ Mount Vernon investigation, December 2024',report:true}});
 }
 const sources=candidates.sort((a,b)=>b.score-a.score).slice(0,4);
 let result='I couldn’t verify that in the report. '+guideLink('Read the full report',reportPath);
 if(sources.length){
  try{
   const obj=await generate({...ctx,lookup:false,hits:[]},sources,env);
   const valid=obj.claims.map(c=>validateClaim(c,sources)).filter(Boolean).slice(0,2);
   if(valid.length)result=valid.map(m=>'“'+m.quote+'”\n\n'+reportCite(m.source.page)).join('\n\n');
   else if(page)result='I couldn’t verify the answer on that page. '+reportCite(page);
  }catch{result+=' The excerpt check is unavailable.'}
 }
 return result+'\n\n'+historyNote;
}
export {residentBasics,stateAnnual,complaintText,rightsLead,retentionNote,rightsSteps,legalNote,official,footageRequest,reportSummary,camExplanation,idsExplanation,mayorInfo,filingSteps,processInfo,findingInfo,foilTime};
