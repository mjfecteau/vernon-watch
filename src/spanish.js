// Spanish navigation, prepared answers and original-language citations.
const esClean=s=>s.normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[¿?¡!.,]/g,'').trim();
const wantsSpanish=q=>/[¿¡]|\b(?:chiste|jaja(?:ja)*|hazme reir|gracioso|tengo miedo|me da miedo|no se por donde empezar|estoy triste|como estas|que tal|me siento|estoy|animame|dame animos|necesito animo|subjefe|subcomisionado|jefe de policia|cadena de mando|organigrama|compara|comparar|comprobadas|se comprobo|cuantas|desglose|porcentaje|tasa|copias|misma queja|apelo|revocada|investigacion|sindicato|como puedo|que parte|cuantas se|hola|gracias|pasajero|pasajera|me arrestan|me arresta|me arresto|que debo anotar|que debo guardar|quejas|por ano|cuantas|estadisticas|buenos dias|orden de registro|orden judicial|orden de cateo|puedo grabar|guardar silencio|me arrestaron|me detuvieron|me pararon|me detiene|la policia|un abogado|una multa|citacion|quien decide|inocencia|culpabilidad|como te llamas|quien eres|que puedes hacer|peticion verificada|corte suprema|no entrega|notificar a la ciudad|estadisticas|metricas|sustentadas|que anos|comprobadas|declaraciones|testimonio|deposicion|muestra|abre|ver el|acreditacion|reacreditacion|evaluacion|etica|codigo|muestre|muestrame|registros del departamento|calendario|politica|informe policial|como consigo|que hace|quien nombra|expediente|paquete completo|denegaron|apelar|apelacion|articulo 78|tachaduras|clasificaciones|dias habiles|silencio|noticias|titulares|quejas?|denuncia|derechos|archivos|registros|formulario|espanol|alcaldesa|cuantos|cuantas|policia|solicitar|grabaciones|presentar|auditoria|camara|agente|placa|documentos|como puedo)\b/.test(esClean(q))||q.includes('¿');
const esGuideLink=(t,id)=>guideLink(t,'/es/guide/#'+id);
const esFormLinks='[Formulario en español, 2 páginas](/guide/mvpd-complaint-es.pdf) · [Paquete en inglés, páginas 5 y 6](/guide/mvpd-complaint-en.pdf#page=5) · [Instrucciones](/es/guide/#complaints)';
const esOfficial='[Asuntos Internos]('+official.ia+')';
function spanishGuide(questions){
 const q=esClean(questions.at(-1)),prior=esClean(questions.at(-2)||'');
 const asks=s=>s.test(q);
 const r=esInfo;
 if(asks(/\b(?:inventa|inventar|fabrica|nypd|ccrb|seattle|new york city)\b/))return 'Solo puedo dar información respaldada por el archivo de Mount Vernon, Nueva York.';
 if(caseReferences(q).length||/\.pdf\b/i.test(questions.at(-1)))return '';
 const followup=complaintFollowup(questions,true);
 if(followup)return followup;
 const camera=asks(/camara|grabaci|video|bwc|auditoria|custodia digital/);
 const footage=esGuideLink('Modelo de solicitud','footage')+' · '+guideLink('Formulario FOIL de la Ciudad',official.foil);
 const retention=esGuideLink('Fuentes y plazos','rights')+' · [Política del MVPD, págs. 11–12](/guide/mvpd-body-camera-policy.pdf#page=11)';
 if(asks(/\b(doj|departamento de justicia|investigacion federal|informe federal)\b/)){
  if(asks(/\b(desvest\w*|desnud\w*|cavidad|inspeccion corporal|strip)\b/)){
   return 'En su informe del 12 de diciembre de 2024, el Departamento de Justicia concluyó que, al menos hasta octubre de 2022, el MVPD sometió de forma ilegal a todas las personas arrestadas a registros al desnudo —y en muchos casos a inspecciones visuales de cavidades corporales— sin sospecha razonable individualizada, bajo una política sin cambios desde 1993. El DOJ señaló que el MVPD actualizó su política y afirmó haber detenido esa práctica, y recomendó auditar los informes de registro y la supervisión.\n\n'+reportCite(13)+' · '+reportCite(14)+' · '+reportCite(33)+'\n\nEl 21 de mayo de 2025, el Departamento de Justicia anunció que cerraría la investigación y retiraría sus conclusiones constitucionales. El informe es histórico.\n\n'+esGuideLink('Informe y actualización','report');
  }
  return r.doj+'\n\nEl 21 de mayo de 2025, el Departamento de Justicia anunció que cerraría la investigación y retiraría sus conclusiones constitucionales. El informe es histórico.\n\n'+esGuideLink('Informe y actualización','report');
 }
 if(asks(/\b(alcalde|alcaldesa)\b/)&&!asks(/anterior|\bfue\b|(?:19|20)\d\d/))return 'La alcaldesa de Mount Vernon, Nueva York, es Shawyn Patterson-Howard según el directorio municipal consultado el 13 de diciembre de 2026. '+guideLink('Oficina de la alcaldesa',official.mayor);
 if(asks(/derechos|enmienda|puedo (?:grabar|filmar)|guardar silencio|consentir|me (?:para|detiene) la policia|pueden registrarme/)&&!asks(/derechos (?:de autor|laborales|de inquilinos|bajo foil)|apelaci|vivienda/)){
  return rightsAnswer(true);
 }
 if(asks(/\baxon|identificador externo/))return r.axon+'\n\n'+esGuideLink('Guía de Axon','audit');
 if((camera||/camara|video|bwc|grabaciones|derechos/.test(prior))&&asks(/conserv|guard|retenci|elimin|borr|180 dias|seis meses|6 meses|cuanto duran/))return r.lead+'\n\n'+footage+'\n\n'+r.minimum+' El MVPD indica 730 días para informes de delitos menores y 3,650 días para informes de delitos graves o por conducir en estado de ebriedad. Las grabaciones de investigaciones internas se mantienen hasta que dejen de ser necesarias.\n\n'+retention;
 if(asks(/\bfoil\b|libertad de informacion/)||camera&&asks(/solicit|pid[oa]|pedir|obtener|conseguir|consigo|obtengo|modelo/)||/foil|camara|derechos/.test(prior)&&asks(/modelo|solicitud|plazo|respuesta|apelar/)){
  if(asks(/denega|apel|respond|respuesta|cuanto tard|plazo/))return r.fileTiming+' '+r.fileAppeal+' '+esGuideLink('Plazos y apelaciones','footage');
  if(!camera&&!/video|camara|derechos/.test(prior))return 'Describa los registros que busca, las fechas y los lugares. Solicite una copia electrónica si está disponible.\n\n'+fileLink(true)+' · '+footage;
  return [r.lead,footage,r.minimum,retention,r.template].join('\n\n');
 }
 if(camera&&!asks(/quejas? (?:mencionan|sobre)|expedientes|encend\w*|silenci\w*|nunca enciende|mitad|falta|todos los agentes|arresto que presencie/))return r.audit+'\n\n'+r.logs+'\n\n'+esGuideLink('Registros de auditoría','audit')+' · '+footage;
 if(asks(/impugnar|disputar|apelar/)&&asks(/multa/))return r.who+' '+esFormLinks;
 if(asks(/mediacion/))return 'La mediación es voluntaria y confidencial. Si la queja reúne los requisitos y ambas partes aceptan, un mediador facilita la conversación. Al concluir la mediación se cierra la queja. '+esGuideLink('Proceso','process');
 const overview=/^(?:que registros hay en esta coleccion|que contiene (?:(?:esta|la) (?:coleccion|biblioteca)|(?:este|el) catalogo))$/.test(q);
 if(overview||/^(?:cuantos (?:documentos|archivos|registros|pdfs?)(?: hay)?(?: en (?:(?:esta|la) (?:coleccion|biblioteca(?: de quejas)?)|(?:este|el) (?:catalogo|archivo)))?|cuantas paginas(?: hay| tienen texto| son legibles| requieren revision)?)$/.test(q)){
  return catalogOverview(true,overview);
 }
 if(asks(/queja|denunci|asuntos internos|formulario|mv ia 1|mv-ia-1|quejarme|conducta indebida/)||/queja|formulario|denuncia/.test(prior)&&asks(/fax|correo|horario|estado|tarda|menor|anonim|envio|entrego|presento|firmo/)){
  if(!asks(/presentar|presento|como (?:hacer|hago)|interponer|formulario/)&&asks(/cuantas|cuantos|quejas? (?:sobre|de |contra|mencion|relacionad)|archivos|registros de/))return '';
  if(asks(/estado|seguimiento|consultar mi|no me ha devuelto la llamada|devuelto la llamada/))return 'Consulte al investigador asignado o llame a Asuntos Internos al 914-665-2599 (o al 914-665-2521 fuera de horario para un supervisor). Este archivo no puede consultar el estado de una queja privada. '+esGuideLink('Seguimiento','status')+'\n\n'+r.fileShort+' '+fileLink(true);
  if(asks(/hay quejas|saber si hay quejas|buscar quejas|queja mas reciente|estaban investigando|solo fue testigo|se va a enterar|temo represalias|fuera de la policia|poner por escrito|cuenta como presentar|cuanto tiempo tengo|agrego un video|declaracion de un testigo|sigue abierto|falta el documento|tres archivos|no aparece|como se escribe|por su raza|no les devolvio|han aumentado|con mas frecuencia|porcentaje|cerrados/))return '';
  if(asks(/quien puede|menor|edad|18 anos/))return r.who+'\n\n'+esFormLinks;
  if(asks(/correo electronico|email|e mail/))return 'El paquete indica IAB@pd.cmvny.com para consultas. La Ciudad publica IAB@MountVernonNYpd.gov. Confirme la dirección y el método de entrega al 914-665-2599 antes de enviar datos personales.\n\n'+esOfficial+' · '+esFormLinks;
  if(asks(/proceso|pasos|despues|cuanto tarda|investigan|cuanto dura|diagrama/))return 'Asuntos Internos o un supervisor investiga. La guía prevé un primer contacto en dos días hábiles y normalmente entre 30 y 90 días de investigación. El procedimiento 2.061-2 exige por separado un informe en 15 días. El investigador reúne pruebas, entrevista a testigos y redacta un informe. El jefe revisa los resultados.\n\n'+esGuideLink('Diagrama del proceso','process')+'\n\n'+r.resultNotice+'\n\n'+r.noticeCaveat+'\n\n'+r.fileRight+' '+fileLink(true);
  {
   const how='Cualquier persona puede presentar una queja, incluso de forma anónima. Llame al 914-665-2599 a cualquier hora o seleccione “Mount Vernon Police Department Civilian Complaint Form” en el '+guideLink('portal de la Ciudad',official.filing)+'. Si desea seguimiento, dé a la Ciudad su nombre y teléfono.';
   const where='Entregue o envíe por correo el formulario o una carta a MVPD Internal Affairs, 2 Roosevelt Square North, Mount Vernon, NY 10550. También puede enviarlo por fax al 914-663-4307.';
   return [...(asks(/a donde|donde (?:envio|entrego|mando|llevo|presento)|direccion/)?[where,how]:[how,where]),esFormLinks,r.fileShort+' '+fileLink(true)].join('\n\n');
  }
 }
 return '';
}
function spanishQuery(original){
 const q=esClean(original);
 const count=q.match(/^cuantos (documentos|casos) (?:nombran|mencionan|incluyen) (?:a |al agente )?(.+?)(?: como (?:sujeto|agente investigado))?$/);
 if(count)return 'How many '+(count[1]==='casos'?'cases':'documents')+' name '+count[2]+' as a subject?';
 if(/^(cuantos?|cuantas?|numero de|total de)\b/.test(q))return 'How many '+q;
 const byPage=q.match(/^(?:abre|abrir|muestra|ver) (?:la )?pagina (\d+) (?:del caso|de) (.+)$/);
 if(byPage)return 'Open page '+byPage[1]+' of '+byPage[2];
 const topic=q.match(/^(?:que |buscar |busca |muestra )?(?:documentos|registros|expedientes|quejas|archivos) (?:sobre|mencionan|con) (?:el |la |las )?(.+)$/);
 const terms=new Map([['uso de fuerza','use of force'],['uso de la fuerza','use of force'],['persecuciones','pursuits'],['persecuciones vehiculares','vehicle pursuits'],['discriminacion racial','racial bias'],['taser','taser'],['tasers','tasers'],['departamento de bomberos','fire department']]);
 if(topic&&terms.has(topic[1]))return 'Find records about '+terms.get(topic[1]);
 return original.replace(/^(?:¿)?(?:(?:busca|buscar|ver|muestra|muestrame|dame|abre|abrir) )?(?:(?:el |los )?(?:registros|archivos|expedientes?|documentos?|casos?|quejas?) (?:sobre |de |del |para |contra )?)?(?:el |la )?(?:agente |oficial |caso )?/i,'').replace(/\bpágina\b/gi,'page').trim()||original;
}
// Translate only interface text. Filenames and cited source passages stay intact.
function spanishResult(text,kind){
 if(kind==='guia-es')return text;
 if(kind==='privacy')return 'No puedo proporcionar datos personales privados. Omita los datos de contacto en el chat.';
 if(kind==='catalog'&&text.startsWith('The compiled roster lists')){
  const m=text.match(/lists \*\*(.+?)\*\* as a subject in \*\*([\d,]+) documents?\*\* and \*\*([\d,]+) cases?\*\*\. It records \*\*([\d,]+)/);
  if(m){
   const count=(n,one,many)=>n+' '+(n==='1'?one:many);
   return 'La lista anterior identifica a **'+m[1]+'** como sujeto en '+count(m[2],'documento','documentos')+' y '+count(m[3],'caso','casos')+', con '+count(m[4],'mención','menciones')+'. La lista se basa en '+comma(roster.transcripts)+' transcripciones y puede diferir de la biblioteca actual. Estas cifras no demuestran una infracción.\n\n'+spanishSources(text);
  }
 }
 const originals=spanishSources(text);
 if(kind==='workers-ai'&&text.startsWith('I found this passage')||kind==='workers-ai'&&text.startsWith('I found these passages')){
  return 'Pasajes en el idioma original. Compruebe el contexto en el PDF. El reconocimiento de texto puede contener errores. Una alegación no demuestra una infracción.\n\n'+text.split('\n\n').slice(1,-1).map(s=>s.startsWith('“')?s:spanishSources(s)).join('\n\n');
 }
 if(kind==='name-lookup')return text.split('**Unverified OCR matches**').map((s,i)=>s.trim()?(i?'**Coincidencias de OCR sin verificar**\n\nEl nombre completo aparece en texto digitalizado. Verifique el original. No demuestra identidad, participación, infracción ni sanción y no cambia las cifras de la lista.':'**Coincidencias por nombre de archivo**')+'\n\n'+spanishSources(s):'').filter(Boolean).join('\n\n');
 if(kind==='page-matches')return 'Estas páginas contienen términos relacionados. Revise cada original. Una coincidencia o una alegación no demuestra una infracción. Las siglas por sí solas no identifican a una entidad.\n\n'+originals;
 if(kind==='clarify')return '¿Qué documento desea consultar? Indique el nombre completo o el número de caso.\n\n'+originals;
 if(kind==='catalog'&&originals)return 'Registros que coinciden con su búsqueda. El nombre de un archivo por sí solo no demuestra lo ocurrido.\n\n'+originals;
 if(kind==='visual-review'||kind==='retrieval-only'||kind==='workers-ai'&&originals)return 'No hay suficiente texto fiable para confirmar la respuesta. Consulte el original.\n\n'+originals;
 if(kind==='unverified'||kind==='catalog'){
  const details=text.startsWith('That page is outside')?'El número de página supera el total de páginas del PDF.':
   text.startsWith('That name and case')?'El nombre y el número de caso no corresponden al mismo documento.':
   text.includes('case reference')?'No pude verificar ese número de caso en el catálogo.':
   text.includes('that total')?'No pude verificar ese total. Una misma queja puede aparecer en varios documentos.':
   'No pude verificar esa información en el archivo.';
  return details+(originals?'\n\n'+originals:'');
 }
 return 'No pude confirmar la respuesta en el archivo de Vernon Watch.';
}
function spanishSources(text){
 return text.split('\n\n').filter(s=>s.startsWith('**')&&s.includes('](/#record-')&&s.includes('[Original PDF]')).map(s=>s.replaceAll('](/#record-','](/es/#record-').replaceAll('[Page ','[Página ').replaceAll('[View record]','[Ver registro]').replace('[Original PDF]','[PDF original]').replace(/ pages$/,' páginas')).join('\n\n');
}
