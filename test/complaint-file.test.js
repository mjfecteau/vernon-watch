import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
async function ask(input,es=false){
 const origin='https://vernonwatch.com',qs=[input].flat();
 const messages=qs.flatMap((content,i)=>[...(i?[{role:'assistant',content:'Previous reply'}]:[]),{role:'user',content}]);
 const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{});
 assert.equal(r.status,200);
 return (await r.json()).choices[0].message.content;
}
const statement=/written statement/;
const request=/I request electronic copies of the entire Mount Vernon Police Department civilian complaint file/;
const spanish=/solicito copias electrónicas del expediente completo/;
for(const q of ['How do I get my complete civilian complaint packet?','FOIL the entire complaint','I filed a complaint. How do I request the entire file?','Can I get a copy of my complaint?', ['I filed a complaint','How do I get the entire packet?'],['What happens after I file a civilian complaint?','Can I get it all under FOIL?']]){
 test('Whole file request '+q,async()=>{
  const t=await ask(q);
  for(const expr of [request,statement,/in person or by phone/,/redact or withhold/,/Freedom of Information Law \(FOIL\)/,/\/guide\/#complaint-file/,/FOIL-Request-Online-Form-77/])assert.match(t,expr);
  assert.doesNotMatch(t,/six-month minimum/);
 });
}
test('Results and process questions distinguish a notice from the file',async()=>{
 for(const q of ['Will MVPD send me a statement after my civilian complaint?', 'My complaint is closed', 'I filed a complaint','What happens after a civilian complaint?', 'complete civilian complant', 'How does the complaint process work?']){
  const t=await ask(q);assert.match(t,statement,q);assert.match(t,/right to request the entire/,q);
 }
});
test('A blank form stays distinct from requesting a completed file',async()=>{
 const t=await ask('How do I complete the civilian complaint form?');
 assert.match(t,/page 5/);assert.doesNotMatch(t,request);
 assert.match(await ask('How do I file a civilian complaint?'),/complete file/);
});
test('Spanish result, request, follow-up and exceptions',async()=>{
 for(const q of ['¿Cómo pido el expediente completo de mi queja?', ['Ya presenté una queja','¿Puedo pedir el expediente completo?'],'Quiero solicitar mi queja por FOIL']){
  const t=await ask(q,true);
  for(const expr of [spanish,/notificación escrita/,/por teléfono/,/Ley de Libertad de Información/,/información exenta/,/\/es\/guide\/#complaint-file/])assert.match(t,expr);
 }
 assert.match(await ask('¿Qué sucede cuando termina mi queja?',true),/notificación escrita/);
});
test('FOIL appeals and time limits are separate from footage retention',async()=>{
 assert.match(await ask('My complaint file FOIL request was denied, how do I appeal?'),/30 days/);
 assert.match(await ask('Me denegaron la solicitud FOIL de mi queja. ¿Cómo puedo apelar?',true),/30 días/);
});
test('Footage follow-up within a complaint still leads to the body camera form',async()=>{
 const a=await ask(['I filed a complaint','How do I request body camera footage?']);
 assert.match(a,/body-worn camera/);assert.doesNotMatch(a,request);
 const b=await ask(['Presenté una queja','¿Cómo pido el video de la cámara corporal?'],true);
 assert.match(b,/grabaciones/);assert.doesNotMatch(b,spanish);
});
test('Record lookup and counts stay separate',async()=>{
 for(const q of ['Open complaint file CC-2023-MV-5805','How many complaints are there?','What files mention complaint letters?','How many records on Detz?']){
  const t=await ask(q);assert.doesNotMatch(t,statement);
 }
});
test('English and Spanish pages have separate copy destinations, laws and policies',()=>{
 for(const prefix of ['','es/']){
 const s=readFileSync('site/'+prefix+'guide/index.html','utf8');
 for(const id of ['complaint-file','file-request','copy-file','request','copy-request','file-message','copy-message'])assert.equal(s.split('id="'+id+'"').length,2);
 for(const part of ['#complaint-file','11138/ORG-7-8-INTERNAL-AFFAIRS#page=3','11191/2061-2-Civilian-Complaints#page=2','PBO/86','PBO/87','PBO/89'])assert.ok(s.includes(part),part);
 assert.match(s,prefix?spanish:request);
 }
});
test('Both public email addresses and official links appear together',async()=>{
 for(const q of ['What is the Internal Affairs email?','¿Cuál es el correo electrónico para quejas?']){
  const a=await ask(q);for(const f of ['IAB@MountVernonNYpd.gov','IAB@pd.cmvny.com','/530/Internal-Affairs','/FormCenter/Police-6'])assert.ok(a.includes(f),q+' '+f);
 }
});
test('No blanket exception or complete disclosure promised in either language',async()=>{
 for(const [q,items] of [['Can they redact my FOIL records?',['§87(2)','specific justification','category','30 days','10 business days','Article 78','Silence']],['¿Pueden hacer tachaduras en mi expediente FOIL?',['87(2)','específica','categoría','30 días','10 días hábiles','artículo 78','silencio']]]){
  const a=(await ask(q)).toLowerCase();for(const t of items)assert.ok(a.includes(t.toLowerCase()),q+" "+t);
 }
});
test('Initial response, delayed production, appeal and silence',async()=>{
 for(const [q,items] of [['What if they ignore my FOIL request?',['five business days','20 business days','specific date','written reason','Silence','Article 78']],['¿Qué pasa si no responden a mi solicitud FOIL?',['cinco días hábiles','20 días hábiles','fecha concreta','por escrito','silencio','artículo 78']]]){
  const a=(await ask(q)).toLowerCase();for(const t of items)assert.ok(a.includes(t.toLowerCase()),q+" "+t);
 }
});
test('The five dispositions and anonymous filing requirements',async()=>{
 for(const [q,items] of [['What are the five complaint dispositions?', ['Substantiated','Unsubstantiated','Exonerated','Unfounded','Procedural']],['¿Cuáles son las clasificaciones de queja?',['Sustentada','No sustentada','Exonerada','Infundada','De procedimiento']],['Can I file a complaint anonymously?', ['phone number','anonymously','location']],['¿Puedo presentar una queja anónima?', ['anónima','teléfono','lugar']]]){
  const a=(await ask(q)).toLowerCase();for(const t of items)assert.ok(a.includes(t.toLowerCase()),q+" "+t);
 }
});
test('Both publications give the actual revisions, caveat, email discrepancy and deadlines',()=>{
 for(const lang of ['','es/']){
  const a=readFileSync('site/'+lang+'guide/index.html','utf8');
  for(const s of ['IAB@MountVernonNYpd.gov','IAB@pd.cmvny.com','11138/ORG-7-8','11191/2061-2','2023','2020','50-a','87(2)','78','PBO/89','PBO/86','PBO/87','mvpd-complaint-en.pdf#page=4'])assert.ok(a.includes(s),s);
  assert.doesNotMatch(a,/PBO\/88|§\s*88/);
  assert.match(a,lang?/por teléfono o por escrito/:/in person or by phone/);
  assert.match(a,lang?/10 días hábiles/:/10 business days/);
 }
});

const roomList=JSON.parse(readFileSync(new URL('../room-metadata.json',import.meta.url)));
test('Every room title opens its own file in both languages',async()=>{
 assert.equal(new Set(roomList.map(r=>r[1])).size,71);
 for(const es of [false,true])for(const [en,path,,,group,spanish] of roomList){
  const title=es?spanish:en;
  const text=await ask((es?'Abre ':'Open ')+title+'.pdf',es);
  assert.ok(text.includes(']('+path+')'),title+' '+text.slice(0,130));
 }
});
test('State accreditation and resident basics',async()=>{
 for(const [q,term,es=false] of [
 ['How does the accreditation process work?',/five years.*2029/],
 ['¿Cómo funciona la acreditación policial?',/cinco años.*2029/,true],
 ['What is a blotter event?',/several reports/],['¿Qué es el libro de novedades?',/varios informes/,true],
 ['How do I get a police report?',/Support Services/],['¿Cómo pido un informe policial?',/Servicios de Apoyo/,true],
 ['Who keeps police records?',/3.420/],['¿Quién guarda los registros policiales?',/3.420/,true],
 ['Who appoints the commissioner of public safety?',/mayor/],['What does the desk officer do?',/receives complaints/]
 ])assert.match(await ask(q,es),term,q);
});
test('Specific lookups, limits and disambiguation',async()=>{
 for(const [q,idx,es=false] of [
 ['Show me the 2024 accreditation assessment',52],['Abre la evaluación de 2019',50,true],['Show policy 2.085-3',29],['Open 3.420',47],['¿Dónde está el código de ética?',2,true],['Show the retention schedule',53],['Open the Gibson deposition',54],['Jones deposition',55],['Show the Detz deposition',56],['Declaración jurada de Addison',57,true],['February 26 audit trail',58],['Auditoría del 13 de marzo',59,true],['Axon user identifiers',60],['Body camera policy',61],['Retention categories',62],['Axon purchasing agreement',63]
 ])assert.ok((await ask(q,es)).includes(roomList[idx][1]),q);
 assert.match(await ask('Open page 3 of policy 2.085-3'),/#page=3/);
 assert.match(await ask('Open page 900 of policy 2.085-3'),/does not have/);
 assert.doesNotMatch(await ask('Open CC-2023-MV-5805'),/records-room/);
});

test('verified notices and identifier years',async()=>{
 for(const q of ['How many have been substnatiated?', 'How many complaints were substantiated?', ['How many were substantiated?','What years?']]){
  const a=await ask(q);assert.match(a,/mixed/);assert.match(a,/2023-06/);assert.match(a,/2023-37/);
 }
 assert.match(await ask('How many substantiated complaints in 2016?'),/does not mean zero/);
 assert.match(await ask('¿Cuántas quejas fueron sustentadas?',true),/mixto/);
 assert.match(await ask('Other metrics'),/221 distinct/);
 assert.match(await ask('¿Qué años hay?',true),/identificadores/);
 assert.doesNotMatch(await ask('How many substantiated complaints against Detz?'),/two distinct/);
});
test('a document explanation is distinct from a finding',async()=>{
 assert.match(await ask('What is the Gibson deposition?'),/under oath/);
 assert.match(await ask('¿Qué es la declaración jurada de Addison?',true),/versión/);
 assert.match(await ask('Open the February 26 audit trail'),/recording itself/);
});

test('Court options follow administrative appeal, service by adult nonparty',async()=>{
 for(const q of ['What is a writ of mandamus?','The City did not produce the BWC footage','Who can serve the City?','RJI for missing records']){
 const a=await ask(q); for(const part of ['30 days','10 business days','four months','one verified petition','18 or older','not a party','Request for Judicial Intervention','/guide/#court'])assert.ok(a.includes(part),q+' '+part);
 }
 const t=await ask('¿Qué es una petición verificada de mandamus?',true);
 for(const part of ['30 días','10 días hábiles','cuatro meses','18 años','una sola petición','/es/guide/#court'])assert.ok(t.includes(part));
});
test('Continuous recording guidance is conditional on safety',async()=>{
 assert.match(await ask('Should I stop recording?'),/safe and lawful/);
 assert.match(await ask('¿Puedo grabar a la policía?',true),/grabación continua/);
});

test('Archie greets visitors in either language and keeps citations in the survey',async()=>{
 assert.match(await ask('Hi Archie!'),/I’m Archie/);
 assert.match(await ask('¿Quién eres?',true),/Soy Archie/);
 assert.match(await ask('Gracias'),/Con gusto/);
 assert.match(await ask('How many have been substantiated?'),/IA 15-01.*#page=7/);
 assert.match(await ask('How many civilian complaints were substantiated?'),/^At least 2 final notices/);
 assert.match(await ask('How many were substantiated in 2023?'),/2023-37/);
 assert.match(await ask('¿Cuántas quejas fueron sustentadas?',true),/^Al menos 2 decisiones finales/);
 assert.match(await ask('What percentage of complaints were substantiated?'),/can’t calculate/);
 for(const q of ['How many were unsubstantiated?', 'How many were not substantiated?', 'How many substantiated complaints Garcia?', 'How many force complaints were substantiated?', ['How many substantiated complaints against Garcia?', 'Which years?']]){
  assert.doesNotMatch(await ask(q),/2023-06|2023-37|two distinct|15-01/);
 }
});
test('Search and chat are connected to keyboard-accessible tabs in both languages',()=>{
 for(const lang of ['', 'es/']){
  const html=readFileSync('site/'+lang+'index.html','utf8');
  assert.match(html,/id="officer-panel"[\s\S]*id="officer-results"[\s\S]*<\/section>\s*<section class="panel portal-body" id="assistant"/);
  assert.match(html,/role="tab" aria-selected="true" aria-controls="officer-panel"/);
  assert.match(html,/role="tab" aria-selected="false" aria-controls="assistant"/);
  assert.match(html,/id="assistant" role="tabpanel" aria-labelledby="ask-archie" hidden/);
  assert.match(html,/Archie/);
 }
});

test('Questions about the site are answered from fixed site facts, never by the model',async()=>{
 const origin='https://vernonwatch.com';
 const transcript=['What is this about','Who created this'];
 let calls=0;
 const post=async text=>{
  const req=new Request(origin+'/records-ai/chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:transcript.map(content=>({role:'user',content}))})});
  const r=await handle(req,{AI:{run:async()=>{calls++;return {response:{route:'archive',sources:['maker'],answer:text}}}}});
  return [r.headers.get('X-Records-Result'),(await r.json()).choices[0].message.content];
 };
 const [route,reply]=await post('914 Labs identified 735 convictions.');
 assert.equal(route,'resident-guide');assert.match(reply,/914 Labs/);
 assert.doesNotMatch(reply,/735/);assert.equal(calls,0);
});
test('Archie retrieves public charging documents separately from complaints',async()=>{
 for(const [index,name] of [[64,'Jennifer Lackard'],[65,'Mario Stewart']]){
  const [,file,,pages]=roomList[index];
  assert.ok(readFileSync('site'+file).subarray(0,5).equals(Buffer.from('%PDF-')));
  for(const es of [false,true]){
   const answer=await ask(es?'Ver la acusación contra '+name+' página '+pages:'Show the '+name+' indictment page '+pages,es);
   assert.ok(answer.includes(file+'#page='+pages),answer.slice(0,130));
   assert.match(answer,es?/no demuestra culpabilidad/i:/does not establish guilt/i);
   assert.doesNotMatch(answer,/substantiated|sustentada/i);
   const page=readFileSync('site/'+(es?'es/':'')+'records-room/index.html','utf8');
   assert.equal(page.split(file).length,2);
   const resources=readFileSync('site/'+(es?'es/':'')+'resources/index.html','utf8');
   assert.equal(page.match(/class="doc"/g).length,19);
   assert.equal(resources.match(/class="doc"/g).length,52);
   const paths=Array.from((page+resources).matchAll(/class="doc" href="([^"]+)"/g),m=>m[1]);
   assert.deepEqual(paths.sort(),roomList.map(d=>d[1]).sort());
  }
 }
});
test('Both languages load transient chat and put Reading Room beside Library',()=>{
 const widget=readFileSync('site/cloudflare/search-snippet.chat.es.js','utf8');
 assert.doesNotMatch(widget,/(?:session|local)Storage\.(?:get|set)Item/i);
 assert.match(widget,/localStorage.removeItem/);
 for(const lang of ['','es/']){
  const html=readFileSync('site/'+lang+'index.html','utf8');
  assert.doesNotMatch(html,/This browser saves|Este navegador guarda|historyTitle|toggleSidebarTitle/);
  assert.match(html,/chat-print\.css/);
  for(const dir of ['','library/','guide/','news/','app/']){
   const file=readFileSync('site/'+lang+dir+'index.html','utf8');
   const nav=file.split('</nav>')[0].split('<nav ').at(-1);
   assert.ok(nav.includes('href="/'+lang+'records-room/" class="nav-link"'));
  }
 }
});
