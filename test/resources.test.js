import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {handle} from '../site/_worker.js';
import {recordsHelp as data} from '../records-help.js';

const hash=p=>createHash('sha256').update(readFileSync('site'+p)).digest('hex');
test('Only the verified Westchester packet is hosted',()=>{
 assert.equal(hash(data.urls.pack),'f44f9be82f1960fd46b7d249b61aea69e932cc734bbce6fc63e1764c5f60b4fc');
 assert(!existsSync('site/resources/how-to-commence-an-article-78.pdf'));
 // The worker keeps a single server-side path check for old bookmarks.
 const worker=readFileSync('site/_worker.js','utf8');
 assert.equal(worker.split('how-to-commence-an-article-78.pdf').length,2);
 assert.doesNotMatch(worker.replace("path==='/resources/how-to-commence-an-article-78.pdf'",''),/onondaga|how-to-commence-an-article-78|commence_an_article_78/i);
 for(const file of ['cloudflare-chat.js','es/cloudflare-chat.js'])assert.doesNotMatch(readFileSync('site/'+file,'utf8'),/onondaga|how-to-commence-an-article-78|commence_an_article_78/i);
});
test('Retired PDF never reaches stale upstream files, including for range requests',async()=>{
 const url='https://vernonwatch.com/resources/how-to-commence-an-article-78.pdf';
 let hits=0;
 const env={ASSETS:{fetch:async()=>{hits++;return new Response(null,{headers:{'Content-Type':'application/pdf'}})}}};
 for(const [target,init] of [[url,{}],[url,{method:'HEAD'}],[url+'?download=1',{headers:{Range:'bytes=0-4'}}],[url.replace('how','%68ow'),{}]]){
  const res=await handle(new Request(target,init),env);
  assert.equal(res.status,410);
  assert.equal(res.headers.get('Cache-Control'),'no-store');
  assert.equal(res.headers.get('Cloudflare-CDN-Cache-Control'),'no-store');
  assert.equal(res.body,null);
 }
 assert.equal(hits,0);
 const packet=await handle(new Request(new URL(data.urls.pack,url)),env);
 assert.equal(packet.status,200);
 assert.equal(hits,1);
});
for(const es of [false,true]){
 const base=es?'/es/':'/', t=(a,b)=>es?b:a;
 const read=part=>readFileSync('site'+base+part+'index.html','utf8');
 test('Navigation, agency separation, forms, deadlines and topic parity '+base,()=>{
  for(const part of ['','guide/','database/','library/','records-room/','records-room/department/','resources/','news/','app/','terms/','privacy/','contact/']){
   assert(read(part).includes('href="'+base+'resources/" class="nav-link"'),part);
  }
  const s=read('resources/');
  for(const id of ['misconduct','foil','article-78','camera-policy','s0','s2']){
   assert.equal(s.split('id="'+id+'"').length,2);
   assert(s.includes('href="#'+id+'"'));
  }
  for(const part of ['misconduct','foil','article-78'])assert(read('guide/').includes(base+'resources/#'+part));
  for(const [key,url] of Object.entries(data.urls))assert(s.includes('href="'+url+'"'),key);
  for(const x of ['tel:+15184742518','mailto:coog@dos.ny.gov','Brian G. Johnson','111','Westchester','914-824-5457','914-824-5343','/OAGLEMIOHome','troopers.ny.gov','ig.ny.gov','tips.fbi.gov','$210','$95','$305','FOIL Appeal Officer','306-b'])assert(s.includes(x),x);
  assert.doesNotMatch(s,/onondaga|how-to-commence-an-article-78|commence_an_article_78/i);
  assert(!read('records-room/').includes('id="s0"'));
 });
 async function ask(...questions){
  const origin='https://vernonwatch.com';
  const messages=questions.flatMap((content,i)=>[...(i?[{role:'assistant',content:'…'}]:[]),{role:'user',content}]);
  const r=await handle(new Request(origin+'/records-ai'+base+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{});
  assert.equal(r.status,200);
  return (await r.json()).choices[0].message.content;
 }
 const initial=t('How do I file a FOIL request in Mount Vernon?','¿Cómo presento una solicitud FOIL en Mount Vernon?');
 const appeal=t('How do I appeal?','¿Cómo apelo?');
 const refused=t('What if they deny it?','¿Y si la deniegan?');
 const court=t('Walk me through an Article 78 petition','Explícame cómo presentar una petición del artículo 78');
 const unanswered=t('what if no one answers my foil request','¿Qué pasa si nadie responde a mi solicitud FOIL?');
 const review=[t('10 business days','10 días hábiles'),t('right to file an Article 78 petition','derecho a presentar una petición conforme al artículo 78'),'Westchester',data.urls.pack];
 const noRequest=[t('five business days','cinco días hábiles'),t('30 days','30 días'),'Brian G. Johnson',...review];
 const probes=[
  [[unanswered],noRequest],
  [[initial,t("They didn't answer","No me han contestado")],noRequest],
  [[t("My FOIL request went unanswered","Mi solicitud FOIL quedó sin respuesta")],noRequest],
  [[unanswered,t("what if they ignore my appeal?","¿Y si ignoran mi apelación?")],review],
  [[t('What if nobody responds to my FOIL appeal?','¿Y si nadie responde a mi apelación FOIL?')],review],
  [[t('My FOIL appeal was denied','Denegaron mi apelación FOIL')],review],
  [[t('How do I appeal a denied FOIL request?','¿Cómo apelo una solicitud FOIL denegada?')],['Brian G. Johnson',t('30 days','30 días')]],
  [[initial,appeal,refused,t('How much does that cost?','¿Cuánto cuesta?')],['$210','$95']],
  [[court,t('Can you file this for me?','¿Puedes presentar esto por mí?')],['Vernon Watch',data.urls.pack]],
  [[t('Walk me through a FOIL request, appeal and Article 78','Dame los pasos de solicitud FOIL, apelación y artículo 78')],[data.urls.city,'Brian G. Johnson','Westchester',data.urls.pack]],
  [[t('What if the judge refuses to sign my OSC?','¿Qué pasa si el juez no firma mi OSC?')],['#page=8',data.urls.help]],
  [[court,t('Who is the respondent?','¿Quién es la parte demandada?')],['City of Mount Vernon',data.urls.pack]],
  [[initial],[data.urls.city,data.urls.toolkit,t('five business days','cinco días hábiles')]],
  [[initial,appeal],['Brian G. Johnson','Room 111',t('10 business days','10 días hábiles'),t('30 days','30 días')]],
  [[initial,appeal,refused],['Westchester','$210','$95',data.urls.pack]],
  [[court],['Westchester',data.urls.pack,data.urls.rji,'914-824-5457',t('final determination','decisión final')]],
  [[court,t('What exhibits do I attach?','¿Qué anexos debo adjuntar?')],['#page=4',t('notary','notario')]],
  [[court,t('How much are the filing fees?','¿Cuánto cuesta?')],['$210','$95','$305',data.urls.fees]],
  [[court,t('What is a return date?','¿Qué es la fecha de comparecencia?')],['914-824-5343','#page=8',t('20 days','20 días')]],
  [[court,t('Who can serve the City?','¿Quién puede notificar a la Ciudad?')],['306-b','#page=12',t('18 or older','18 años'),t('15 days','15 días')]],
  [[t('I need an order to show cause','Necesito una orden para mostrar causa')],['#page=9',t('unsigned','sin firma'),t('judge','juez')]],
  [[t('Where is the Article 78 form packet?','¿Dónde están los formularios del artículo 78?')],[data.urls.pack,'4–7','9–11','12–13']],
  [[t('How to commence an Article 78','Guía judicial del artículo 78')],[data.urls.pack,data.urls.local,'Westchester']],
  [[t('What does COOG do?','¿Qué hace COOG?')],['coog@dos.ny.gov','518-474-2518','Albany',data.urls.state]],
  [[t('What are FOIL fees?','¿Cuál es el costo de FOIL?')],['25','14',data.urls.copies]],
  [[t('How to file a complaint about a state trooper?','¿Cómo denuncio a la Policía Estatal?')],[base+'resources/#misconduct','Inspector General']],
  [[t('Report local police misconduct to the Attorney General','Denunciar conducta policial indebida a la Fiscalía General')],['LEMIO',base+'resources/#misconduct']],
  [[t('FOIL records from the State Police','Solicitud FOIL a la Policía Estatal')],[base+'resources/)','GovQA']],
 ];
 for(const [questions,terms] of probes)test('Archie '+base+' '+questions.join(' → '),async()=>{
  const text=await ask(...questions);
  assert.doesNotMatch(text,/onondaga|how-to-commence-an-article-78|commence_an_article_78/i);
  for(const term of terms)assert(text.includes(term),term+' missing in '+text.slice(0,180));
 });
}
