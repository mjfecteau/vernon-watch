import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const base='https://mvpdrecords.example';
async function ask(...inputs){
 const r=await handle(new Request(base+'/records-ai/chat/completions',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:inputs.flatMap((content,i)=>[...(i?[{role:'assistant',content:'See the guide.'}]:[]),{role:'user',content}])})}),{});
 return {text:(await r.json()).choices[0].message.content,route:r.headers.get('X-Records-Result')};
}
test('Rights answers start with a prompt FOIL request and distinguish retention rules',async()=>{
 for(const q of ['What are my rights?','What rights do I have when stopped by MVPD?','Explain my constitutional rights','What are their rights after a traffic stop?','What are my rights if I am pulled over?']){
  const {text,route}=await ask(q);
  assert.equal(route,'resident-guide',q);
  assert.ok(text.startsWith('**Immediately after the encounter**, file a Freedom of Information Law (FOIL) request'));
  for(const t of ['body-worn camera (BWC) footage','audit trails','six-month minimum','unrelated to a specific case investigation','180 days','longer retention','remain silent','a lawyer','without interfering','judge or jury','warrant','FOIL-Request-Online-Form-77','/guide/#rights','/guide/#footage','#page=11'])assert.ok(text.includes(t),t);
 }
});
test('Retention, release and FOIL response deadlines are distinct',async()=>{
 for(const inputs of [['How long is BWC footage kept?'],['How long do I have to request BWC footage under FOIL?'],['How long does MVPD keep body cam footage?'],['Is BWC footage deleted after 6 months?'],['How long does MVPD retain BWC footage after a FOIL request?'],['What are my rights?','Do they keep it for six months?']]){
  const {text}=await ask(...inputs);
  assert.match(text,/180 days/);assert.match(text,/730 days/);assert.match(text,/3,650 days/);
  assert.doesNotMatch(text,/five business days/);
 }
 for(const q of ['What is the deadline for a FOIL response?','How long does the City have to respond to a FOIL request for BWC footage?']){
  const {text}=await ask(q);assert.match(text,/five business days/);
 }
 const {text}=await ask('What are my rights?','Show me the template');
 assert.match(text,/preserve the recordings and the related logs/);
});
test('A rights question does not displace the DOJ report, a case or an appeal',async()=>{
 for(const q of ['What did the DOJ civil rights report find?','What are my rights under FOIL if the City denied my request?','CC-2023-MV-5805','How do I file a complaint?']){
  const {text}=await ask(q);assert.doesNotMatch(text,/Fifth Amendment/);
 }
});
test('The single credit links to 914 Labs and the rights section has authoritative sources',()=>{
 for(const file of ['site/index.html','site/guide/index.html']){
  const s=readFileSync(file,'utf8');
  assert.equal(s.split('<a href="https://914labs.dev/">Developed by 914 Labs</a>').length,2);
  assert.ok(!s.includes('Designed by 914 Labs'));
 }
 const guide=readFileSync('site/guide/index.html','utf8');
 for(const t of ['id="rights"','item 1280','914-665-2366','City’s printable FOIL form','nysenate.gov/legislation/laws/CVR/79-P','archives.gov/founding-docs/bill-of-rights-transcript','mvpd-body-camera-policy.pdf#page=11'])assert.ok(guide.includes(t));
});
test('The guide and short answers distinguish an arrest, charges and a trial',async()=>{
 const guidance=readFileSync('site/guide/index.html','utf8');
 const spanish=readFileSync('site/es/guide/index.html','utf8');
 for(const g of [guidance,spanish])for(const src of ['CPL/690.50','CPL/140.10','criminal-trial','mount-vernon-city-court','CVR/79-P'])assert.ok(g.includes(src),src);
 for(const [q,terms] of [
  ['Can I demand a warrant?', ['Fourth Amendment','show it or a copy','without a warrant','Don’t|Do not physically']],
  ['Can I refuse a search?',['don’t consent','exceptions']],
  ['Can I record a police officer?',['without interfering','safe and lawful']],
  ['Do I have to answer police questions?',['remain silent','Fifth Amendment','a lawyer','registration']],
  ['Who decides guilt or innocence?',['jury','judge','executive branch','reasonable doubt','not guilty']],
  ['Is a ticket proof I am guilty?',['ticket alleges','judge','jury','guilt']],
  ['I got arrested',['lawyer','court|trial']],
  ['Police stopped me',['free to leave','silent','warrant','without interfering']],
  ['¿Quién decide si soy culpable?',['jurado','juez','inocencia']],
  ['¿Puedo exigir una orden judicial?',['orden de registro','excepciones','resista']],
  ['¿Debo guardar silencio?',['abogado','Quinta Enmienda']],
  ['¿Puedo grabar a la policía?',['grabación continua','sin interferir']],
  ['Me dieron una multa',['citación','poder ejecutivo','jurado']]
 ]){
  const {text,route}=await ask(q);
  assert.equal(route,'resident-guide',q);
  for(const term of terms)assert.match(text,new RegExp(term,'i'),q+' '+term);
  assert.ok(text.includes('#rights'));
  if(!/stopped me|got arrested/.test(q))assert.ok(text.length<1060,q+' length '+text.length);
 }
 assert.match((await ask('Can I demand a warrant?','What if they don’t have one?')).text,/without a warrant/);
 assert.match((await ask('¿Puedo ver la orden judicial?','¿Y si no tienen una?')).text,/sin orden/);
 for(const q of ['Which files mention warrants?','What did the DOJ find about searches?','Show me the complaint file for CC-2023-MV-5805','How do I request BWC footage?'])assert.doesNotMatch((await ask(q)).text,/I don’t consent to a search/);
});
