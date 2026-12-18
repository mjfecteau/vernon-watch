import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {recordsHelp as help} from './records-help.js';

export function splitRoom(lang) {
 const es=lang==='es', t=(a,b)=>es?b:a, read=file=>readFileSync(file,'utf8');
 let room=read('reading-room-'+lang+'.html');
 // Preserve original document paths and bookmark IDs while separating reference material.
 function move(id){
  const part=room.match(new RegExp('<section id="'+id+'">[\\s\\S]*?</section>'))[0];
  room=room.replace(part,'').replace(new RegExp('<a href="#'+id+'">[^<]+</a>'),'');
  return part;
 }
 const manual=move('s0'), schedules=move('s2');
 const cameraFiles=['/guide/axon-user-identifiers.pdf','/guide/mvpd-body-camera-policy.pdf','/records-room/4ade7bdf7cd6a0be476c.pdf'];
 const cameras=[];
 room=room.replace(/<a class="doc" href="([^"]+)"[^>]*>[\s\S]*?<\/a>/g,(doc,url)=>{
  if(!cameraFiles.includes(url))return doc;
  cameras.push(doc);return '';
 });
 assert.equal(cameras.length,3);
 const urls=help.urls;
 const link=(key,en,sp)=>'<a href="'+urls[key]+'">'+t(en,sp)+'</a>';
 const p=key=>'<p>'+help[key][+es]+'</p>';
 const details=(a,b,content)=>'<details><summary>'+t(a,b)+'</summary>'+content+'</details>';
 const card=(title,body,id='')=>'<article class="resource-card"'+(id?' id="'+id+'"':'')+'><h3>'+title+'</h3>'+body+'</article>';
 const tools=link('toolkit','FOIL Toolkit for requests and appeals','FOIL Toolkit para solicitudes y apelaciones');
 const form=link('city','Open Mount Vernon’s FOIL form','Abrir el formulario FOIL de Mount Vernon');
 const committee=link('state','Committee on Open Government','Comité de Gobierno Abierto');
 const contact=key=>p(key).replace('coog@dos.ny.gov','<a href="mailto:coog@dos.ny.gov">coog@dos.ny.gov</a>').replace('518-474-2518','<a href="tel:+15184742518">518-474-2518</a>');
 const foil='<section id="foil"><h2>'+t('Request Mount Vernon police records under FOIL','Solicitar documentos policiales de Mount Vernon por FOIL')+'</h2><div class="resource-steps">'+
  card(t('1. Describe the records','1. Describa los documentos'),p('start')+'<p class="fw-semibold">'+form+'</p><p>'+tools+' · '+t('The New York Coalition for Open Government helps you draft a letter. Send the finished letter to the City yourself.','La Coalición de Nueva York para el Gobierno Abierto le ayuda a redactar la carta. Envíela usted a la Ciudad.')+'</p>'+
  details('Sample request','Modelo de solicitud',p('sample')))+
  card(t('2. Track the response','2. Lleve un registro de la respuesta'),p('response')+details('Copying fees','Costos de reproducción',p('fees')+link('copies','Public Officers Law §87','Ley de Funcionarios Públicos, §87')))+
  card(t('3. Appeal a denial or missed deadline','3. Apele una denegación o el incumplimiento del plazo'),p('appeal')+p('decision')+
   '<p>'+link('counsel','City Law Department','Departamento Jurídico municipal')+' · '+link('deadline','FOIL §89','FOIL §89')+' · <a href="#article-78">'+t('Go to court review','Ver revisión judicial')+'</a></p>'+
   details('Sample appeal','Modelo de apelación',p('appealSample')),'appeal')+
  card(t('State FOIL assistance','Orientación estatal sobre FOIL'),contact('committee')+'<p>'+committee+' · '+link('sample','Sample request by email','Modelo por correo electrónico')+'</p>'+
  details('The Committee’s own records, inspections and appeals','Documentos, consultas y apelaciones del propio Comité',contact('albany')+link('list','Subject list and retention schedule (PDF)','Lista de temas y plazos de conservación (PDF)')),'committee')+'</div></section>';
 const statutes=['506','217','304','7804','403','311','306-B','306','2106'].map(n=>'<a href="https://www.nysenate.gov/legislation/laws/CVP/'+n+'">§'+n.toLowerCase()+'</a>').join(' · ');
 const court='<section id="article-78"><h2>'+t('Article 78 in Westchester County','Artículo 78 en el condado de Westchester')+'</h2><div class="resource-steps">'+
  card(t('Before you file','Antes de presentar la petición'),p('court')+
   '<p class="fw-bold">'+link('pack','Download the fillable Article 78 packet (PDF)','Descargar el paquete rellenable del artículo 78 (PDF)')+'</p><p>'+
   t('English court templates with a bilingual checklist. Save a copy and fill it in a PDF reader. These independent templates require review before use. A proposed order needs a judge’s signature before service as an order.','Formularios judiciales en inglés con una lista de verificación bilingüe. Guarde una copia y complétela en un lector de PDF. Revise estos modelos independientes antes de usarlos. El juez debe firmar el proyecto antes de que se notifique como orden.')+'</p>'+
   '<p>'+link('rji','Official RJI form','Formulario oficial RJI')+' · '+link('local','Westchester’s sample notice and petition','Modelo de aviso y petición de Westchester')+' · '+link('fees','Court fees','Tasas judiciales')+'</p>','forms')+
  card(t('Filing and service checklist','Pasos para presentar y notificar'),p('petition')+p('file')+
   details('Which pages to use and how to verify the petition','Qué páginas usar y cómo verificar la petición',p('pages')+p('verification'))+
   details('Notice of petition and return date','Aviso de petición y fecha de presentación',p('notice')+link('motion','Westchester Motion Support','Oficina de mociones de Westchester'))+
   details('When to request an order to show cause (OSC)','Cuándo pedir una orden para mostrar causa (OSC)',p('osc'))+
   details('How to serve the City and file proof','Cómo notificar a la Ciudad y presentar la constancia',p('service')+p('limit')+'<p>CPLR '+statutes+'</p>')+
   '<p class="mt-3">'+link('help','Westchester Supreme Court Help Center','Centro de Ayuda de la Corte Suprema de Westchester')+'</p>'+p('help'))+'</div></section>';
 const cameraTitle=t('Body camera policies and references','Políticas y guías de cámaras corporales');
 const camera='<section id="camera-policy"><h2>'+cameraTitle+'</h2><div class="listing">'+cameras.join('\n')+'</div></section>';
 const parts=[read('police-resources-'+lang+'.html'),foil,court,manual,camera,schedules];
 const labels=[t('Report police misconduct','Denunciar conducta policial indebida'),t('FOIL requests and appeals','Solicitudes y apelaciones FOIL'),t('Article 78 forms','Formularios del artículo 78'),t('Department policies','Políticas del departamento'),t('Body cameras','Cámaras corporales'),t('State retention schedule','Plazos de conservación del estado')];
 const nav='<nav class="room-topics" id="room-topics" tabindex="-1" aria-label="'+t('Resource topics','Temas de recursos')+'">'+parts.map((s,i)=>'<a href="#'+s.match(/<section id="([^"]+)"/)[1]+'">'+labels[i]+'</a>').join('')+'</nav>';
 const back='<a class="small d-inline-block py-2" href="#room-topics">↑ '+t('Back to topics','Volver a los temas')+'</a>';
 const resources=nav+parts.join('\n').replaceAll('</section>',back+'</section>');
 return {room,resources};
}
