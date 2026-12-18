import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
import {moreTranslations} from './extras.js';
const translations={...JSON.parse(readFileSync('es.json')),...moreTranslations};
const widget={
 chatTitle:'Archie',chatPlaceholder:'Pregunte por los registros…',chatInputAriaLabel:'Escriba una pregunta sobre los registros',chatEmptyTitle:'¡Hola! Soy Archie.',chatEmptyDescription:'Me encanta seguir la pista a los documentos. Pregúnteme por Vernon Watch, un agente o un caso.',sendButtonLabel:'Enviar',sendButtonAriaLabel:'Enviar mensaje',userAvatar:'Usted',assistantAvatar:'Archie',clearChatButton:'Borrar',yesterday:'Ayer',justNow:'Ahora',minuteAgo:'Hace {n} minuto',minutesAgo:'Hace {n} minutos',hourAgo:'Hace {n} hora',hoursAgo:'Hace {n} horas',unknownError:'Error desconocido',loadingMessages:['Buscando registros…','Verificando las fuentes…'],errorPrefix:'No se pudo completar la respuesta.',openChatAriaLabel:'Abrir chat',minimizeAriaLabel:'Minimizar',closeAriaLabel:'Cerrar'
};
const attrs={'Find a record':'Buscar un registro','Search or chat':'Buscar o conversar','Main navigation':'Navegación principal','Toggle navigation':'Mostrar u ocultar el menú','Library view':'Vista de la biblioteca','Document filters':'Filtros de documentos','Cloudflare records chat':'Chat de registros de Cloudflare','Complaint process and possible paths':'Proceso de quejas y posibles vías','On this page':'En esta página','Enter first name':'Escriba el nombre','Enter last name':'Escriba el apellido','Enter up to eight digits':'Hasta ocho dígitos','Ask about the records…':'Pregunte por los registros…','Search scanned text':'Buscar en el texto','Start with a name or case reference':'Nombre o número de caso','e.g. CC-2023-MV-5805':'Ej. CC-2023-MV-5805'};
function page(file){
 const s=readFileSync('site/'+file,'utf8').replace('<html lang="en"','<html lang="es"')
 .replace(/>([^<>]+)</g,(_,s)=>{
  const t=s.trim();
  if(!/[a-z]/i.test(t))return _;
  assert(Object.hasOwn(translations,t),'Missing Spanish text for '+t.slice(0,40));
  return '>'+s.replace(t,()=>translations[t])+'<';
 }).replace(/(placeholder|aria-label|title)="([^"]+)"/g,(_,k,v)=>{
  assert(attrs[v],'Missing Spanish attribute '+v);return k+'="'+attrs[v]+'"';
 }).replace(/<meta name="description" content="[^"]+">/,'<meta name="description" content="Archivo independiente de registros policiales de Mount Vernon, Nueva York. Consulte los PDF, presente una queja o solicite grabaciones a la Ciudad.">')
 .replace(/ translations="[^"]+"/,' translations="'+JSON.stringify(widget).replaceAll('"','&quot;')+'"')
 .replace('href="/manifest.webmanifest"','href="/es/manifest.webmanifest"').replace('href="/news/feed.xml"','href="/es/news/feed.xml"')
 .replace('alt="QR code for vernonwatch.com"','alt="Código QR para vernonwatch.com"')
 .replace('api-url="/records-ai"','api-url="/records-ai/es"')
 .replace(/(<a\s[^>]*?href=")\/(?=#|"|(?:library|news|app)\/)/g,'$1/es/')
 .replaceAll('href="/records-room/"','href="/es/records-room/"')
 .replaceAll('href="/guide/"','href="/es/guide/"').replaceAll('href="/guide/#','href="/es/guide/#')
 .replace('hreflang="en" href="/es/guide/"','hreflang="en" href="/guide/"')
 .replace('href="/guide/mvpd-complaint-process.pdf"','href="/es/guide/mvpd-complaint-process.pdf"')
 .replace('class="locale" lang="es" hreflang="es" href="/es/','class="locale" lang="en" hreflang="en" href="/')
 .replace(/src="\/(app|library|officers|cloudflare-chat|guide\/guide)\.js/g,'src="/es/$1.js')
 .replace('>Diseño de 914 Labs<',' lang="en">Designed by 914 Labs<').replace('>Desarrollado por 914 Labs<',' lang="en">Developed by 914 Labs<');
 writeFileSync('site/es/'+file,s);
}
const labels={
 'Possible matches in scanned pages':'Posibles coincidencias en las páginas escaneadas',
 'Check the possible matches in scanned pages below.':'Revise las posibles coincidencias en las páginas escaneadas que aparecen más abajo.',
 'I couldn’t check the scanned pages. Matches by file name are still available.':'No se pudieron consultar las páginas escaneadas. Los resultados por nombre siguen disponibles.',

 'The page-text collection could not be loaded.':'No se pudo cargar el texto de las páginas.',
 'Loading searchable page text…':'Cargando el texto disponible…','Loading OCR once for this visit.':'Cargando el texto digitalizado para esta visita.',
 'Try again or use titles & case references.':'Inténtelo de nuevo o busque por título y número de caso.','Retry search':'Volver a buscar','Page text unavailable':'Texto no disponible',
 "' document'":"' documento'","' matching your search'":"' que coinciden con la búsqueda'",
 'All words must appear on the same readable page. Additional full-name matches appear separately.':'Todas las palabras deben aparecer en la misma página. Las coincidencias de nombres completos se muestran por separado. Busque en el idioma del documento.',
 'Search by file title, case reference or listed name.':'Busque por título, número de caso o nombre.',
 'SOURCE PDF':'PDF ORIGINAL',' PAGES':' PÁGINAS',' FILE REFERENCES':' REFERENCIAS','Case references:':'Números de caso:','No case reference extracted':'Sin número de caso identificado',' searchable pages':' páginas con texto',' need visual review':' por revisar',' matching page':' página coincidente','First match: page':'Primera coincidencia en la página','Read this page':'Leer esta página','Open original PDF':'Abrir PDF original','View record & pages':'Ver registro y páginas','No matching documents in this search scope.':'No hay documentos que coincidan en esta categoría.','Try fewer words, another spelling, or a different search scope. No match does not establish that an incident did not occur.':'Pruebe con menos palabras, otra ortografía o una categoría distinta. La falta de resultados no descarta un incidente.','Clear search & filters':'Borrar búsqueda y filtros',
 'Additional name matches are temporarily unavailable.':'Las coincidencias adicionales no están disponibles por ahora.',
 'Explore the records':'Explorar los registros',
 ' original file reference':' referencia original','None extracted':'No se identificaron','This is a source-file label, not a finding of misconduct. Read the original for allegations, responses, investigation details and any recorded outcome. OCR may contain errors.':'El nombre del archivo no demuestra una infracción. Consulte el original para leer las alegaciones, respuestas, investigación y resultados. El texto digitalizado puede contener errores.',
 'Copy source citation':'Copiar cita','Original filename & provenance':'Nombre de archivo y procedencia','Google Drive source ID:':'ID de origen en Google Drive:','Byte-identical source references are grouped under this PDF.':'Las copias idénticas están agrupadas en este PDF.',
 'View summary':'Ver resumen','Previous page':'Página anterior','Next page':'Página siguiente','Loading page text…':'Cargando texto…','Machine-transcribed OCR, not a verified quotation.':'Transcripción automática (OCR) sin verificar.',' needs visual review.':' requiere revisión visual.','This viewer has no reliable transcript for the page. Chat may find partial text using Cloudflare OCR. Open the original PDF to check the scan.':'No hay una transcripción fiable para esta página. El chat puede encontrar texto parcial. Consulte la imagen en el PDF original.','Open the source document':'Abrir el original','Try again':'Volver a intentar','Citation copied':'Cita copiada','Select the source URL to copy it':'Seleccione el enlace de origen para copiarlo',' — page ':' — página ','. Source: ':'. Fuente: ','OCR must be checked against original':'compare el texto con el original',
 ' pages searchable · ':' páginas con texto · ',' pages marked for visual review.':' páginas por revisar.','Collection unavailable':'Colección no disponible','The record index could not be loaded. Please reload this page.':'No se pudo cargar el índice. Vuelva a cargar la página.',
 'Unverified OCR matches':'Coincidencias de OCR sin verificar','Check these additional full-name matches in the original scans. They do not establish identity, role, misconduct or discipline and do not change roster counts.':'Verifique estas coincidencias de nombres completos en los originales. No demuestran la identidad, el papel, una infracción ni una sanción. No cambian los totales de la lista de agentes.',
 'Original PDF':'PDF original',' pages':' páginas',' searchable':' con texto',' need review':' por revisar','Page ':'Página ','> of ':'> de ',
 'Shield or badge text on ':'Mención de placa en ',' page(s)':' página(s)','Enter a name or reference using letters or numbers.':'Escriba un nombre o referencia con letras o números.','Checking shield and badge mentions on scanned pages…':'Buscando el número de placa en las páginas…','Page text is unavailable. Please retry or remove the shield number.':'Texto no disponible. Vuelva a intentar sin el número de placa.',
 "count+' matching PDF'+(count===1?'':'s')":"count+' PDF'+(count===1?' encontrado':' encontrados')",
 'No matching PDFs. Try a different spelling or fewer filters.':'No se encontró ningún PDF. Pruebe otra ortografía o use menos filtros.',
 'A number on a scanned page may refer to someone else. Check the original.':'El número puede corresponder a otra persona. Verifique el original.',
 'The name filter uses file labels. Other names may appear in the page text.':'Se busca en los nombres de los archivos. El texto puede incluir otros nombres.',
 "count+' PDF filename match'+(count===1?'':'es')":"count+(count===1?' archivo por nombre':' archivos por nombre')",
 'Additional unverified OCR matches are listed separately.':'Las coincidencias de OCR sin verificar aparecen por separado.',
 'Additional OCR matches are temporarily unavailable. Filename results remain available.':'No se pudieron cargar las coincidencias adicionales. Los resultados por nombre siguen disponibles.',
 'Template copied. Replace the bracketed details before sending.':'Modelo copiado. Reemplace los campos entre corchetes antes de enviarlo.',
 'The template is selected. Use your device’s Copy command.':'Se seleccionó el modelo. Use la opción de copiar de su dispositivo.',
 'Records conversation':'Conversación sobre registros'
};
export function localize(){
 mkdirSync('site/es/guide',{recursive:true});
 mkdirSync('site/es/library',{recursive:true});
 for(const f of ['index.html','guide/index.html','library/index.html','news/index.html','app/index.html','404.html'])page(f);
 for(const f of ['app.js','library.js','officers.js','cloudflare-chat.js','guide/guide.js']){
  let s=readFileSync('site/'+f,'utf8');
  for(const key of Object.keys(labels).sort((a,b)=>b.length-a.length)){
   s=s.replaceAll(key,()=>labels[key]);
  }
  s=s.replace("location.replace('/library/')","location.replace('/es/library/')").replace("import './cloudflare/","import '../cloudflare/").replaceAll("'/guide/#complaints'","'/es/guide/#complaints'").replaceAll('a[href^="/#"]','a[href^="/es/#"]');
  writeFileSync('site/es/'+f,s);
 }
}
