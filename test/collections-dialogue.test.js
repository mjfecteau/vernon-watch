import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const read=x=>readFileSync(new URL('../site/'+x,import.meta.url),'utf8');
function conversation(es=false,env={}){
 const messages=[],origin='https://mvpdrecords.example',ip=crypto.randomUUID();
 return async content=>{
  messages.push({role:'user',content});
  const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({messages})}),env);
  assert.equal(r.status,200);
  const {message}= (await r.json()).choices[0];
  messages.push(message);
  return [message.content,r.headers.get('X-Archie-Pose')];
 };
}
test('Basic check-ins survive missing or failing AI without calling it',async()=>{
 for(const es of [false,true]){
  let attempts=0;
  const ask=conversation(es,{AI:{run:async()=>{attempts++;throw Error('unavailable')}}});
  assert.match((await ask(es?'Hola':'Hi'))[0],/Hi human|Hola, humano/);
  assert.match((await ask(es?'¿Cómo estás?':'How are you?'))[0],/rounded corners|gafas/);
  assert.match((await ask(es?'Estoy bien, gracias':'I am well'))[0],/best part|lo mejor/);
  assert.match((await ask(es?'mi familia':'my family'))[0],/special|especial/);
  assert.equal(attempts,0);
 }
});
test('Joke requests are declined in each language and never show the laughing pose',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  for(const q of es?['Cuéntame un chiste','Uno más','jajaja']:['Tell me a joke','One more','lol']){
   const [answer,pose]=await ask(q);
   assert.notEqual(pose,'laughing',answer);
   assert.doesNotMatch(answer,/librarian|stand-up|bookmark|chiste de|carpeta/);
  }
  assert.match((await conversation(es)(es?'Cuéntame un chiste':'Tell me a joke'))[0],es?/Solo puedo responder con los registros/:/I can only answer from the complaint records/);
 }
});
test('Case questions, sadness and emergencies keep priority over humor',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  await ask(es?'Cuéntame un chiste':'Tell me a joke');
  for(const q of es?['CC-2026-020','¿Qué pasó después?']:['CC-2026-020','What happened next?']){
   const [answer,pose]=await ask(q);
   assert.match(answer,/\/library\/2026\/020.pdf/);assert.notEqual(pose,'laughing');
  }
  assert.equal((await ask(es?'Cuéntame un chiste':'Tell me a joke'))[1],'empathy');
  assert.equal((await ask(es?'Estoy triste':'I am sad'))[1],'sad');
  assert.equal((await ask(es?'¿Cómo estás?':'How are you?'))[1],'empathy');
  assert.match((await ask(es?'Es una emergencia':'What should I do if it is an emergency?'))[0],/911/);
 }
 assert.equal((await conversation()('Tell me a joke about police brutality'))[1],'empathy');
});
test('All source records stay reachable across the two collections', async()=>{
 const catalog=JSON.parse(read('catalog.json')).documents;
 const ids=new Set(JSON.parse(read('collection-scope.js').match(/\[.*\]/)[0]));
 assert.equal(ids.size,21);
 assert.equal(catalog.filter(d=>!ids.has(d.id)).length,329);
 assert.equal(ids.has('51ffb6e8f755db389776'),false);
 assert.ok(ids.has('93208e3963abea6aba74'));
 for(const es of [false,true]){
  const base=es?'es/':'';
  const room=read(base+'records-room/index.html');
  assert.ok(room.includes('/'+base+'records-room/department/#record-51ffb6e8f755db389776-4'));
  assert.ok(read(base+'records-room/department/index.html').includes('data-collection="department"'));
  assert.ok(read(base+'library/index.html').includes('<h1>'+(es?'Biblioteca de quejas':'Complaint Library')+'</h1>'));
  const [message]=await conversation(es)(es?'¿Qué hay en la biblioteca de quejas?':'What is in the Complaint Library?');
  for(const part of ['21','329','55','2025','/'+base+'records-room/department/'])assert.ok(message.includes(part),message);
 }
});
test('Personal small talk is declined politely, and sadness still gets a kind reply',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es),q=es?'¿Eres mi amigo, Archie?':'are you my friend';
  const [reply,face]=await ask(q);
  assert.match(reply,es?/Solo puedo responder con los registros/:/I can only answer from the complaint records/);
  assert.match(reply,/\/library\//);assert.notEqual(face,'laughing');
  assert.equal((await ask(es?'Estoy triste':'I am sad'))[1],'sad');
  assert.notEqual((await ask(es?'Cuéntame un chiste':'Tell me a joke'))[1],'laughing');
 }
});
test('No public owner link, and mobile privacy and support are available in both languages',()=>{
 for(const base of ['','es/']){
  for(const slug of ['','library/','guide/','records-room/','records-room/department/','app/','news/']){
   assert.doesNotMatch(read(base+slug+'index.html'),/href="\/admin|Owner sign-in|del propietario|Designed by|Diseño de/);
  }
  const app=read(base+'app/index.html');
  assert.match(app,/id="privacy"/);assert.match(app,/mailto:support@914labs.dev/);
 }
});

test('The civilian index covers all reviewed headings and no employee-only or separate discipline files',()=>{
 const [ids,labels]=read('collection-scope.js').trim().split('\n');
 const scope=new Set(JSON.parse(ids.match(/\[.*\]/)[0]));
 const h=JSON.parse(labels.slice(labels.indexOf('=')+1,-1));
 assert.equal(Object.keys(h).length,81);
 for(const key of Object.keys(h)){
  const {ref,names,titles,role,proof}=h[key];
  if(!key.startsWith('CC-'))assert(scope.has(key),key);
  assert(proof.length && titles.length===2);
  for(const t of titles){
   assert.doesNotMatch(t,/\s[\/&\\]\s/);
   assert(t.trim()&&!/#\d+/.test(t)&&!t.includes(ref)&&!t.includes(' · CC-'),t);
   if(role!=='agency')for(const name of names){
    if(name.startsWith('#')){assert(/Unidentified Officer|Agente sin identificar/.test(t));continue}
    if(name==='Steve Dandridge (DPW)'){assert(t.includes('Dandridge, Steve (DPW)'));continue}
    const person=name.replace(/^Det[.] /,'');
    const badge=person.match(/ #\d+$/)?.[0]||'';
    const full=person.slice(0,person.length-badge.length);
    if(full.includes(' ')&&!full.includes('(')){
     const values=full.split(' ');
     const suffix=values.at(-1)==='Jr.'?' '+values.pop():'';
     let last=values.pop();
     if(values.length>1&&values.at(-1)==='De')last=values.pop()+' '+last;
     assert(t.includes(last+', '+values.join(' ')+suffix),t);
    }else assert(t.includes(full),t);
   }
  }
  assert(!names.length===['unknown','response','jurisdiction','referral'].includes(role));
 }
 assert.equal(Object.values(h).filter(r=>r.names.includes('Mario Stewart')).length,6);
 assert.deepEqual(h['CC-2012-18'].names,['Mario Stewart','Clifford Morrison']);
 assert.deepEqual(h['CC-2012-18'].titles,['Stewart, Mario and Morrison, Clifford','Stewart, Mario y Morrison, Clifford']);
 const a=h['CC-2026-023A'];
 assert.deepEqual(a.titles,Array(2).fill('Jimenez, Edwin'));
 assert.deepEqual(a.names,['Edwin Jimenez #2183']);
 assert.equal(a.role,'form');
 assert.deepEqual(a.proof,[[null,412],[null,413]]);
 assert(a.notes.every(t=>t.includes('19')&&t.includes('439')));
 const c=h['CC-2026-051'];
 assert.equal(c.role,'form');
 assert.deepEqual(c.titles,['Det. Khi (?), Det. Rose and Det. Jones','Det. Khi (?), Det. Rose y Det. Jones']);
 assert.deepEqual(c.names,['Det. Khi (?)','Det. Rose','Det. Jones']);
 assert(c.notes.every(x=>x.includes('26-4417')&&x.includes('5560')&&x.includes('6619')));
 assert(!c.names.some(name=>name.includes('Beckham')||name.includes('Braunskill')));
 assert(c.staff.some(([name,role,page])=>name==='John Beckham #5560'&&role==='involved'&&page===863));
 assert.deepEqual(h['CC-2026-001'].names,['Joseph DeCarlo','Edwin Jimenez']);
 assert.equal(h['CC-2026-002'].titles[0],'Florez, Didier and Housen, Cody');
 assert.equal(h['CC-2026-044'].role,'reporting');
 assert.equal(h['CC-2026-044'].titles[0],'Basciano, Gregory');
 for(const lang of [0,1]){
  const topics=Object.values(h).filter(x=>x.role==='unknown').map(x=>x.topics[lang]);
  const anonymous=Object.values(h).filter(x=>['badge','unknown'].includes(x.role));
  assert.equal(anonymous.length,4);
  for(const e of anonymous)assert.equal(e.titles[lang],lang?'Agente sin identificar':'Unidentified Officer');
  assert.equal(new Set(topics).size,2);
  assert.equal(topics.length,2);
 }
 for(const id of ['028','032']){
  const record=h['CC-2026-'+id];
  assert.equal(record.role,'response');
  assert.deepEqual(record.names,[]);
  assert(!record.staff.some(([,kind])=>kind==='subject'));
  assert(!record.titles.some(s=>s.includes('Green')||s.includes('Mitchell')));
 }
 assert.deepEqual(h['CC-2026-028'].titles,['Police response to reports of illegal parking and abandoned vehicles','Respuesta policial a reportes de estacionamiento ilegal y vehículos abandonados']);
 assert.deepEqual(h['CC-2026-032'].titles,['Burglary response and documentation of injuries','Respuesta policial ante un robo y registro de lesiones']);
 assert(h['CC-2026-028'].listedNames.includes("Junior A. O'Connor"));
 assert(h['CC-2026-032'].listedNames.includes('CS Cheryl Smith'));
 assert.deepEqual(h['CC-2026-050'].names,['#2088','#2127']);
 for(const pre of ['15507','8a747','b2815','e06ab','a76a3','6d9ab','f3d2d','a62e5','1de03'])assert(![...scope].some(id=>id.startsWith(pre)));
});
