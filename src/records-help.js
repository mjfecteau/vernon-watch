// Route only public guidance questions here. This path neither accepts filings
// nor sends dates or form contents to a model. Prefer specific document lookups.
function recordsHelpAnswer(questions,es) {
 const raw=questions.at(-1), q=roomClean(raw);
 if(!q||caseReferences(raw).length||/\.pdf\b/i.test(raw)||/\b(?:nypd|nyc|new york city|ccrb|seattle|fabricate|invent|inventa|personal phone)\b/.test(q))return '';
 const data=recordsHelp, u=data.urls, t=(a,b)=>es?b:a;
 const at=k=>data[k][+es], link=(k,a,b)=>guideLink(t(a,b),u[k]);
 const section=(id,a,b)=>guideLink(t(a,b),(es?'/es':'')+'/resources/#'+id);
 const join=(...ps)=>ps.filter(Boolean).join('\n\n');
 const row=(...links)=>links.join(' · ');
 const toolkit=link('toolkit','FOIL Toolkit · draft a request or appeal','FOIL Toolkit · redactar una solicitud o apelación');
 const city=link('city','Mount Vernon FOIL form','Formulario FOIL de Mount Vernon');
 const guide=section('foil','FOIL steps and sample letters','Pasos y modelos FOIL');
 const pack=link('pack','Fillable Article 78 packet (PDF)','Paquete rellenable del artículo 78 (PDF)');
 const courtGuide=section('article-78','Westchester filing checklist','Pasos para presentar la petición en Westchester');
 const support=link('help','Westchester Supreme Court Help Center','Centro de Ayuda de la Corte Suprema de Westchester');
 const route=section('misconduct','How to report police misconduct','Cómo denunciar conducta policial indebida');
 const last=roomClean(questions.at(-2)||'');
 const previous=questions.slice(-5,-1).map(roomClean).join(' ');
 const request=/\b(?:foil|freedom of information|open records request|public records request|request (?:police |city |public )?records|records request|copies of (?:police |city |public )?records|ley de libertad de informacion|solicitud de (?:los )?(?:registros|documentos)(?: policiales| publicos)?|solicitar (?:los )?(?:registros|documentos) (?:policiales|publicos))\b/;
 const appeal=/\b(?:appeals?|appealed|appealing|apel\w*|corporation counsel|brian (?:g )?johnson|abogado municipal)\b/;
 const judicial=/\b(?:article ?78|art ?78|articulo ?78|order to show cause|orden (?:para|de) (?:mostrar|exponer) causa|osc|notice of petition|aviso de peticion|verified petition|peticion verificada|rji|mandamus|judicial review|revision judicial|westchester (?:county )?supreme court|supreme court (?:in |of )?westchester)\b/;
 const unanswered=/\b(?:no (?:response|reply|answer|word|decision|determination)|(?:no one|nobody|never|(?:has|have|did|does|do|will|is|was) not|(?:hasn|haven|didn|doesn|don|won|isn|wasn) t) (?:ever )?(?:answer\w*|respond\w*|repl\w*|decid\w*|acknowledg\w*|hear\w*|heard|get back|got back)|haven t heard|heard nothing|unanswered|ignor\w*|silence|silent|silencio|sin (?:respuesta|contestar|responder|resolucion)|(?:nadie|nunca|no) (?:(?:me|la|se|he|han|ha|he recibido|recibi|recibo) )*(?:contest\w*|respond\w*|respuesta|resuel\w*|resolv\w*))\b/;
 const refused=/\b(?:deni\w*|deny|deneg\w*|denie\w*|reject\w*|refus\w*|rechaz\w*)\b/;
 const missed=text=>unanswered.test(text)||refused.test(text);
 const service=/\b(?:serve (?:the |la )?(?:city|ciudad|papers|petition|respondent|mount vernon)|service of process|proof of service|who (?:can |must )?serve|notificar a la ciudad|constancia de notificacion|emplazamiento)\b/;
 const deniedFollowup=/\b(?:deny it|denied it|reject it|turned it down|no reply|no answer|they say no|lo deniegan|la deniegan|la rechazan|no contestan|sin respuesta)\b/;
 const courtBefore=(appeal.test(roomClean(questions.at(-3)||''))&&deniedFollowup.test(last))||judicial.test(previous)||service.test(previous)||/\b(?:deny the appeal|appeal was denied|appeal denied|deniegan la apelacion|apelacion denegada)\b/.test(previous);
 const formPage=(page,en,sp)=>guideLink(t(en,sp),u.pack+'#page='+page);
 const rji=link('rji','Official RJI form','Formulario oficial RJI');
 const afterAppeal=(request.test(previous)||/\b(?:appeal|apelacion)\b/.test(last))&&appeal.test(last)&&!/\b(?:was it appealed|se apelo)\b/.test(last);
 const courtDetail=/\b(?:fees?|costs?|waiver|index number|how much|comparecencia|fecha|audiencia|adjuntar|jurada|plazos?|descargo|que documentos|que debo|copias|presentacion|tribunales|horario|direccion|telefono|verificacion|verifico|notario|serve|service|sign\w*|return date|file|filing|forms?|packet|petition|notice|papers|template|deadline|clerk|when|where|who|respondent|petitioner|solicitante|demandada|what (?:do|should)|how (?:do|long)|attachments?|attach|verification|verify|oral argument|can i|can you|do i|denial|next|rejected|what if|i need|proof|court|exhibits?|notary|stay|judge|answer|reply|denied|expediente judicial|plazo|dias|cuanto|costo|tasas?|exencion|notific\w*|donde|quien|formularios?|modelo|present\w*|orden|juez|anexos?|firm\w*|pruebas?|peticion|secretaria|tribunal|respuesta)\b/;
 const courtFollow=courtBefore&&!request.test(q)&&!/\b(?:complaints?|officer|complainant|quejas?|agente|traffic|ticket|disciplin\w*|database|search|buscar|news|noticias)\b/.test(q)&&courtDetail.test(q);
 const priorFOIL=request.test(previous);
 const aboutFOIL=request.test(q);
 const next=/^(?:what(?: s| is)? next|what (?:do i do )?(?:now|then)|next step|and then|y (?:luego|despues|ahora)|que sigue|que hago ahora)$/;
 // A missed request deadline leads to an administrative appeal. Only a denied
 // or overdue appeal leads to judicial review. "How do I appeal a denial?"
 // is still a question about the first stage.
 const askingToAppeal=/\b(?:how (?:can|do|should|would) i appeal|how to appeal|can i appeal|como (?:puedo )?apel\w*|puedo apelar)\b/.test(q);
 const appealOutcome=/\b(?:appeal (?:is |was |gets |has been )?(?:denied|rejected|ignored|unanswered)|(?:deny|denied|rejected|ignored) (?:the |my |an )?(?:foil )?appeal|(?:deni\w*|deneg\w*|rechaz\w*) (?:mi |la |una )?apelacion|apelacion (?:foil )?(?:fue |es )?(?:rechazada|denegada)|after (?:the |my )?appeal|tras (?:la |mi )?apelacion|10 (?:business days|dias habiles)|appealed|ya apele)\b/.test(q);
 const silentAppeal=appeal.test(q)&&!/\b(?:criminal|disciplinary|arrest|conviction|disciplinaria|condena|traffic|ticket|multa|was it appealed|was (?:the |this )?(?:decision|case|finding) appealed|se apelo)\b/.test(q)&&!askingToAppeal&&
  (appealOutcome||missed(q)&&(!aboutFOIL||/\b(?:foil appeal|my appeal|the appeal|apelacion foil|mi apelacion|la apelacion)\b/.test(q)));
 const reviewRight=t(
  'If Mount Vernon denies your FOIL appeal, or makes no decision within 10 business days of receiving it, you have the right to file an Article 78 petition in New York State Supreme Court, Westchester County. Silence after that deadline counts as a denial.',
  'Si Mount Vernon deniega su apelación FOIL o no la resuelve dentro de los 10 días hábiles de recibirla, tiene derecho a presentar una petición conforme al artículo 78 ante la Corte Suprema del Estado de Nueva York, condado de Westchester. El silencio al vencer ese plazo equivale a una denegación.');
 const reviewTime=t(
  'Keep the request, appeal, proof of delivery and any responses. The usual filing period is four months from a final and binding determination. A missed appeal deadline can start that clock. Confirm your filing date promptly with a New York lawyer.',
  'Conserve la solicitud, la apelación, los comprobantes de entrega y las respuestas. El plazo habitual es de cuatro meses desde la decisión definitiva y vinculante. Puede empezar al vencer el plazo de la Ciudad para resolver la apelación. Consulte cuanto antes con un abogado de Nueva York.');
 if(aboutFOIL&&/\b(?:state police|nysp|state trooper|policia estatal|policia del estado)\b/.test(q)&&!/\b(?:mount vernon|mvpd)\b/.test(q)){
  return join(t('For New York State Police records, use the State Police GovQA portal or follow their mailing instructions. For an appeal, use the directions in the State Police response.','Para documentos de la Policía Estatal, use su portal GovQA o siga sus instrucciones de envío postal. Para apelar, siga las indicaciones de la respuesta de la Policía Estatal.'),guideLink(t('State Police records requests','Solicitudes a la Policía Estatal'),'https://troopers.ny.gov/investigative-and-other-records-requests'));
 }
 const courtTopic=judicial.test(q)||service.test(q)||silentAppeal||courtFollow||
  (afterAppeal&&deniedFollowup.test(q))||
  (afterAppeal&&(next.test(q)||missed(q)&&!aboutFOIL&&!appeal.test(q)))||
  ((priorFOIL||aboutFOIL)&&/\b(?:court|judge|petition|judicial|tribunal|juez|peticion|westchester)\b/.test(q))||
  (courtBefore&&/\b(?:download|descargar|and then|next step|y despues|que sigue)\b/.test(q));
 if(courtTopic){
  if(/\b(?:can you|will you|could you|can archie|podrias|puedes|puede archie)\b/.test(q)&&/\b(?:serve|submit|file|send|presentar|enviar|notificar)\b/.test(q))return join(at('help'),row(pack,courtGuide));
  if(/\b(?:who is the petitioner|what is a petitioner|respondent|quien es el solicitante|quien es la parte demandada)\b/.test(q)&&!service.test(q)){
   return join(t('The petitioner asks the court for review. The respondent is the government body or officer whose decision you challenge. The template starts with City of Mount Vernon. Have a lawyer confirm every required party before you file.','La parte solicitante pide la revisión judicial. La parte demandada es el organismo o funcionario cuya decisión se impugna. El modelo indica City of Mount Vernon. Consulte con un abogado a quién debe incluir antes de presentar los documentos.'),row(pack,courtGuide));
  }
  if(/\b(?:skip|bypass|without an appeal|sin apelar|omitir)\b/.test(q))return join(at('appeal'),at('decision'),at('court'),row(guide,support));
  const petitionLink=formPage(4,'Petition · pp. 4–7','Petición · págs. 4–7');
  const noticeLink=formPage(8,'Notice · p. 8','Aviso · pág. 8');
  const oscLink=formPage(9,'Proposed OSC and affidavit · pp. 9–11','Proyecto de orden y declaración · págs. 9–11');
  const proofLink=formPage(12,'Personal service · pp. 12–13','Entrega personal · págs. 12–13');
  const procedure=row(courtGuide,support);
  if(/\b(?:costs?|fees?|price|waiver|how much|cuanto cuesta|tasas?|costo|exencion)\b/.test(q))return join(at('file'),row(link('fees','Court fees','Tasas judiciales'),rji,support));
  if(/\b(?:exhibits?|attachments?|attach|anexos?|adjuntar|verification|verify the petition|notary|notario|verificacion|verifico|how (?:do i|to) (?:write|draft|prepare)|como (?:redactar|redacto|preparar|preparo))\b/.test(q)&&!/\b(?:osc|show cause|mostrar causa)\b/.test(q))
   return join(at('petition'),at('verification'),row(petitionLink,procedure));
  if(/\b(?:return date|oral argument|answer due|reply due|fecha de (?:comparecencia|presentacion)|audiencia oral|plazo de respuesta)\b/.test(q))
   return join(at('notice'),at('limit'),row(noticeLink,link('motion','Westchester Motion Support','Oficina de mociones de Westchester')));
  if(/\b(?:download|forms?|template|packet|which pages?|descargar|formularios?|modelo|paquete|que paginas?)\b/.test(q)&&!/\b(?:osc|show cause|mostrar causa)\b/.test(q))
   return join(pack,at('pages'),at('court'),row(rji,procedure));
  if(/\b(?:where do i file|where is|address|phone number|help center|donde presento|direccion|telefono|centro de ayuda)\b/.test(q))
   return join(at('court'),at('file'),at('help'),row(support,pack));
  if(/\b(?:file (?:it|this|that|the petition) for me|serve .*for me|presenta por mi|por mi|on my behalf)\b/.test(q))
   return join(at('help'),row(pack,courtGuide));
  if(/\b(?:how to commence|court guide|guia judicial|guia del tribunal)\b/.test(q))return join(at('court'),at('petition'),at('notice'),row(pack,courtGuide,link('local','Westchester court forms','Formularios judiciales de Westchester')));
  const serviceFocus=service.test(q)||/\b(?:serve|service|return date|notificar|notificacion)\b/.test(q);
  const osc=/\b(?:osc|show cause|mostrar causa|exponer causa)\b/.test(q);
  const handoff=t('First appeal a City FOIL denial in writing within 30 days to Brian G. Johnson, Corporation Counsel. The City has 10 business days from receipt to grant access or explain its denial in writing.','Primero, apele la denegación FOIL municipal por escrito dentro de 30 días ante Brian G. Johnson, abogado municipal. La Ciudad tiene 10 días hábiles desde la recepción para dar acceso o justificar por escrito la denegación.');
  const before=t('Complete the templates offline. Only a judge can sign the proposed order.','Complete los modelos sin conexión. Solo un juez puede firmar el proyecto de orden.');
  const legal=guideLink(t('Court review','Revisión judicial'),(es?'/es':'')+'/guide/#court');
  if(serviceFocus){
   const timing=t('For an ordinary notice, serve at least 20 days before the return date. Follow a signed order’s instructions instead if the judge issues one.','Con el aviso ordinario, notifique al menos 20 días antes de la fecha de comparecencia. Si el juez firma una orden, siga las instrucciones de esa orden.');
   const context=t('For Mount Vernon FOIL cases, first appeal in writing within 30 days. The City has 10 business days to respond. The usual filing limit is four months from a final and binding decision. File one verified petition and a Request for Judicial Intervention (RJI) as directed.','Para casos FOIL de Mount Vernon, apele primero por escrito dentro de 30 días. La Ciudad tiene 10 días hábiles para responder. El plazo habitual para iniciar el proceso es de cuatro meses desde la decisión definitiva y vinculante. Presente una sola petición verificada y una solicitud de intervención judicial (RJI) según las instrucciones.');
   return join(at('service'),timing,at('limit'),row(proofLink,courtGuide,legal),!courtBefore&&context);
  }
  if(osc&&/\b(?:refus\w*|won t sign|denied|no firma|no quiere firmar|rechaz\w*)\b/.test(q))
   return join(t('Do not serve an unsigned proposal as an order. Ask a New York lawyer immediately whether you can proceed by notice of petition or seek review. Check the existing deadlines now.','No notifique un proyecto sin firma como orden. Consulte enseguida con un abogado de Nueva York si puede proceder mediante aviso de petición o solicitar revisión. Verifique de inmediato los plazos vigentes.'),at('notice'),row(noticeLink,support));
  if(osc)return join(at('osc'),row(oscLink,noticeLink),at('notice'),at('court'),procedure);
  if(silentAppeal||afterAppeal&&!judicial.test(q)){
   return join(reviewRight,reviewTime,row(pack,rji),at('file'),t('Attach the final determination or document the missed deadline. I can walk you through the petition, notice, proposed order or service.','Adjunte la decisión final o documente el incumplimiento del plazo. Puedo explicarle la petición, el aviso, el proyecto de orden o la notificación.'),procedure);
  }
  if(aboutFOIL&&appeal.test(q)&&/\b(?:request|steps|walk|solicitud|pasos)\b/.test(q))return join('1. '+at('start'),row(city,toolkit),'2. '+at('appeal'),at('decision'),'3. '+at('court'),row(pack,courtGuide));
  const mandate=/mandamus/.test(q)?courtText[2][+es]:'';
  return join(handoff,at('court'),mandate,row(pack,link('rji','Official RJI','RJI oficial')),before,
   '1. '+at('petition'),'2. '+t('Use a notice of petition or ask a judge to sign an order to show cause.','Use un aviso de petición o solicite que un juez firme una orden para mostrar causa.')+' '+at('file'),
   '3. '+at('service'),at('help'),row(courtGuide,legal,noticeLink,oscLink));
 }
 if(/\b(?:troopers?|state police|policia estatal|policia del estado|lemio|attorney general|fiscalia general|fiscal general|police misconduct|conducta policial indebida)\b/.test(q)&&/\b(?:complain\w*|report|complaint|file|misconduct|queja|denunci\w*|conducta indebida)\b/.test(q)&&!aboutFOIL&&!/\b(?:find|lookup|how many|cases|court filings|cuantos|cuantas|informe)\b/.test(q)){
  const state=/trooper|state police|policia estatal|policia del estado/.test(q);
  return join(state?t('For a New York State trooper, use Email Complaint under Compliments or Complaints on the State Police contact page, or mail its complaint form. The state Inspector General also takes reports.','Para denunciar a un agente estatal, seleccione Email Complaint en Compliments or Complaints en la página de la Policía Estatal o envíe el formulario por correo. El Inspector General estatal también recibe denuncias.'):t('For Mount Vernon police, report to Internal Affairs at 914-665-2599. New York’s Attorney General asks that you report to the department first. LEMIO usually forwards local police complaints to that department.','Para la policía de Mount Vernon, denuncie ante Asuntos Internos al 914-665-2599. La Fiscalía General de Nueva York pide que denuncie primero ante el departamento. LEMIO suele remitirle las quejas sobre la policía local.'),route);
 }
 if(/^(?:resources|recursos|show me resources|open resources|ver recursos)$/.test(q))return row(route,guide,courtGuide);
 if(/\b(?:coog|committee on open government|comite de gobierno abierto|comite de gobierno abierto del estado|opengovernment)\b/.test(q))return join(at('committee'),at('albany'),row(link('state','Committee FOIL process','Trámite FOIL del Comité'),section('committee','Contact and schedule','Contacto y horarios')));
 if((priorFOIL||aboutFOIL)&&/\b(?:open government email|open government phone|open government contact|state foil help|gobierno abierto)\b/.test(q))return join(at('committee'),link('state','Committee FOIL process','Trámite FOIL del Comité'));
 if(/\b(?:nyopengov|foil toolkit|toolkit foil)\b/.test(q))return join(toolkit,t('The New York Coalition for Open Government helps you draft letters. Submit the request to the City.','La Coalición de Nueva York para el Gobierno Abierto ayuda a redactar cartas. Envíe la solicitud a la Ciudad.'),row(city,guide));
 const cityAppeal=appeal.test(q)&&(/\b(?:brian (?:g )?johnson|corporation counsel|abogado municipal|mount vernon|records|denial|registros|denegacion)\b/.test(q)||priorFOIL||aboutFOIL);
 const follow=priorFOIL&&/\b(?:when|how long|deadline|time limit|reply|response|next|fees?|charges?|costs?|template|sample|form|letter|follow up|plazo|cuanto|respuesta|costo|tasas?|modelo|ejemplo|formulario|carta)\b/.test(q);
 if(/\b(?:who handles|who hears|who decides|who is|quien resuelve|quien es)\b/.test(q)&&cityAppeal)return join(at('appeal'),row(link('counsel','City Law Department','Departamento Jurídico municipal'),guide));
 if(aboutFOIL&&/\b(?:can you|will you|can archie|puedes|puede archie)\b/.test(q)&&/\b(?:submit|send|file my|presentar|enviar)\b/.test(q))return join(t('I can explain the steps. I cannot submit a request or appeal for you. Keep personal information out of chat.','Puedo explicar los pasos. No puedo presentar solicitudes ni apelaciones en su nombre. No incluya información personal en el chat.'),cityAppeal?at('appeal'):at('start'),row(city,toolkit,guide));
 if(/\b(?:pushing the date back|keeps? (?:pushing|extending|delaying)|repeated extensions?|sigue aplazando|posponiendo la fecha|aplaza\w* la fecha)\b/.test(q)){
  return join(
   t('Under New York FOIL §89, if the City acknowledges your request and needs more than 20 business days to deliver records, it must give a **written reason and a specific date within a reasonable time**. Repeated unexplained extensions or unreasonable delays can be treated as a **constructive denial**, which you can appeal in writing within 30 days to **Brian G. Johnson, Corporation Counsel** (One Roosevelt Square, Room 111, Mount Vernon, NY 10550). If the City denies the appeal or fails to decide within 10 business days, you may seek court review under Article 78.',
     'Conforme al §89 de la ley FOIL de Nueva York, si la Ciudad acusa recibo y necesita más de 20 días hábiles para entregar los registros, debe dar un **motivo por escrito y una fecha concreta dentro de un plazo razonable**. Las prórrogas repetidas o injustificadas pueden tratarse como una **denegación tácita**, apelable por escrito en 30 días ante **Brian G. Johnson, abogado municipal** (One Roosevelt Square, Room 111, Mount Vernon, NY 10550). Si la Ciudad rechaza la apelación o no resuelve en 10 días hábiles, puede acudir a la corte conforme al artículo 78.'),
   row(link('counsel','City Law Department','Departamento Jurídico municipal'),guide,courtGuide,link('deadline','FOIL §89','FOIL §89'))
  );
 }
 if(/\b(?:blacked out|blackout|crossed out|whited out|heavily redacted|partes tachadas|tantas partes tachadas|tachad[oa]s?|censurad[oa]s?)\b/.test(q)&&/\b(?:report|record|document|pdf|page|file|informe|reporte|documento|pagina|archivo)\b/.test(q)){
  return join((es?esInfo:complaintText).fileRedactions,at('appeal'),at('decision'),guide);
 }
 if(!(aboutFOIL||cityAppeal||follow||priorFOIL&&(missed(q)||next.test(q))||afterAppeal&&/\b(?:template|modelo|what do i write|letter|carta|how long|plazo)\b/.test(q)))return '';
 if(/\b(?:retain\w*|keep|kept|retention|delete\w*|retencion|conserv\w*|guard\w*|how long do i have to request)\b/.test(q)&&/\b(?:video|recording|bwc|body cam|footage|camara|grabacion)\b/.test(q))return '';
 if(/\b(?:redact\w*|withhold\w*|exempt\w*|tach\w*|exenc\w*)\b/.test(q)&&!appeal.test(q))
  return join((es?esInfo:complaintText).fileRedactions,at('appeal'),at('decision'),guide);
 if(unanswered.test(q)&&(aboutFOIL||priorFOIL)){
  const first=t(
   'If Mount Vernon has not answered your written FOIL request at all within five business days of receipt, you can treat that silence as a denial and appeal in writing within 30 days of the denial. Send the appeal to Brian G. Johnson, Corporation Counsel, One Roosevelt Square, Room 111, Mount Vernon, NY 10550.',
   'Si Mount Vernon no responde en absoluto dentro de los cinco días hábiles de recibir su solicitud escrita FOIL, puede considerar el silencio una denegación y apelar por escrito dentro de los 30 días de la denegación. Dirija la apelación a Brian G. Johnson, abogado municipal, One Roosevelt Square, Room 111, Mount Vernon, NY 10550.');
  const acknowledged=t(
   'A written acknowledgment with an estimated response date counts as a response. If the City grants access but needs more than 20 business days after acknowledgment to deliver, it must give a written reason and a specific date within a reasonable time.',
   'Un acuse de recibo por escrito con fecha estimada de respuesta cuenta como respuesta. Si la Ciudad concede el acceso pero necesita más de 20 días hábiles desde el acuse para entregar los documentos, debe explicar el motivo por escrito y dar una fecha concreta dentro de un plazo razonable.');
  return join(first,reviewRight,reviewTime,row(guide,courtGuide,pack),acknowledged,link('deadline','FOIL §89','FOIL §89'));
 }
 if(cityAppeal||missed(q)||priorFOIL&&next.test(q)||afterAppeal&&!aboutFOIL){
  return join(missed(q)?at('response'):'',at('appeal'),at('decision'),at('appealSample'),row(link('counsel','City Law Department','Departamento Jurídico municipal'),toolkit,courtGuide));
 }
 if(/\b(?:fees?|cost|costs|charges?|price|cuanto cuesta|costo|tarifas?)\b/.test(q))return join(at('fees'),row(link('copies','FOIL §87','FOIL §87'),guide));
 if(/\b(?:deadline|when|time limit|timing|how long|reply|response|business days|plazo|cuanto tiempo|dias habiles|responder|respuesta)\b/.test(q))return join(at('response'),at('appeal'),at('decision'),row(guide,link('deadline','FOIL §89','FOIL §89')));
 // Preserve the existing, more specific templates and retention/complaint guidance.
 if(/\b(?:bwc|footage|camera|recordings?|video|camara|grabacion\w*|complaint|expediente|queja|entire|whole|all of it|get it all)\b/.test(q))return '';
 return join(firstSentences(at('start'),2)+' '+firstSentences(at('response'),1)+' '+t('The linked guide has sample wording you can copy.','La guía enlazada incluye un texto de ejemplo que puede copiar.'),row(city,toolkit),guide);
}
