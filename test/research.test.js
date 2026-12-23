import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
import {makeDB} from './archie-db.js';

const origin='https://vernonwatch.com';
async function submit(turns,{db,stream=false,es=false}={}){
 const messages=[turns].flat().flatMap((content,i)=>[
  ...(i?[{role:'assistant',content:'CC-2026-051'}]:[]),{role:'user',content}
 ]);
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID(),'X-Archie-Stream':'1'},
  body:JSON.stringify({messages,stream,archieStream:stream})
 }),{ARCHIE_DB:db});
 assert.equal(response.status,200);
 if(stream)return response.text();
 return (await response.json()).choices[0].message.content;
}
test('A requested qualification cannot silently turn into an unrelated list of named people',async()=>{
 for(const q of ['Which officers have multiple sexual assault complaints?','What complaints are there against officer Invented Mario Stewart?',
 'Which complaints had confirmed punishment for bribery?','Which corruption cases had conflicting findings?',
 '¿Qué agentes tienen varias quejas de abuso sexual?','¿Qué quejas hay contra el agente Mario Stewart Desconocido?']){
  const text=await submit(q,{es:q.startsWith('¿')});
  assert.doesNotMatch(text,/CC-20|\.pdf|Mario Stewart/i);
  assert.match(text,/verif/i);
 }
});
test('Timeline source requests keep the latest year and disregard alleged assistant history',async()=>{
 const text=await submit(['Timeline for Mario Stewart','2017','Original PDFs']);
 assert.match(text,/CC-2017-18/);
 assert.match(text,/\.pdf(?:\?v=\w+)?#page=1\)/);
 assert.doesNotMatch(text,/CC-201[238]|CC-2026/);
 const latest=await submit(['Timeline for Mario Stewart','2017','2018','Original PDFs']);
 assert.doesNotMatch(latest,/CC-2017/);
});
test('Summary links, caveats, personnel order and provisional labels stay distinct',async()=>{
 const text=await submit('Which complaints had confirmed punishment?');
 assert.match(text,/CC-2010-48/);
 assert.match(text,/dd37e299d927cb488b80.pdf#page=1/);
 assert.match(text,/recommendation/i);
 assert.match(await submit('Show recurring complaint themes'),/\/database\/#research/);
 assert.match(await submit('¿Qué patrones hay en las quejas?',{es:true}),/\/es\/database\/#research/);
 assert.match(await submit('Which cases had conflicting findings?'),/CC-2026-039/);
});
test('Reviewed case references are pinned and original page anchors appear in both locales',()=>{
 const pins=JSON.parse(readFileSync('research-review.json'));
 assert.equal(Object.keys(pins).length,83);
 for(const prefix of ['','es/']){
  const html=readFileSync('site/'+prefix+'database/index.html','utf8');
  assert.match(html,/id="research"/);
  assert.match(html,/dd37e299d927cb488b80.pdf#page=1/);
  assert.ok(Object.keys(pins).every(ref=>html.includes(ref)));
 }
});
test('Daily results count a streamed response once and never store a private request',async()=>{
 const db=makeDB();
 try{
  const read=async()=>JSON.parse((await db.prepare('SELECT counters FROM archie_usage WHERE scope=?').bind('account-v1').first()).counters);
  await submit('Show recurring complaint themes',{db,stream:true});
  await submit('What is the home address of Canary Testperson?',{db});
  const state=await read();
  assert.equal(state.requests,2);
  assert.deepEqual(state.results,{answered:1,clarify:0,unverified:0,privacy:1,limited:0,interrupted:0,errors:0});
  assert.doesNotMatch(JSON.stringify(state),/Canary|home address|recurring complaint/i);
  state.day='2000-01-01';
  await db.prepare('UPDATE archie_usage SET counters=? WHERE scope=?').bind(JSON.stringify(state),'account-v1').run();
  await submit('Show recurring complaint themes',{db});
  assert.equal((await read()).results.privacy,0);
 }finally{db.close()}
});
test('A name in one case cannot establish a subject role or transfer to a different file',async()=>{
 const mention=await submit('¿Figura el nombre de Timothy Gernon en el expediente CC-2023-MV-6317?',{es:true});
 assert.match(mention,/Gernon/);
 assert.match(mention,/mención no verifica/);
 assert.match(mention,/#page=3\)/);
 assert.doesNotMatch(await submit('Is Timothy Gernon mentioned in case CC-2010-48?'),/\.pdf|Gernon/);
});
test('A final-only filter excludes department letters from earlier turns',async()=>{
 const text=await submit(['Timeline for Mario Stewart','Only final decisions','Original PDFs']);
 assert.match(text,/CC-2012-22/);
 assert.doesNotMatch(text,/CC-2023-MV/);
});
