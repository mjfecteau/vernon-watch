import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const db=JSON.parse(readFileSync('packets.json','utf8'));
const origin='https://mvpdrecords.example';
async function ask(es,questions,AI){
 const messages=[questions].flat().flatMap((content,i)=>[...(i?[{role:'assistant',content:'Archive.'}]:[]),{role:'user',content}]);
 const reply=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{AI});
 assert.equal(reply.status,200);
 return (await reply.json()).choices[0].message.content;
}
test('October release is a distinct set with a separate assignment memo',()=>{
 assert.deepEqual(db.rows.map(d=>d.id),Array.from({length:53},(_,i)=>i+1).flatMap(i=>i===19?[]:i===23?['023A','023B','023C','023D']:[String(i).padStart(3,'0')]));
 assert.equal(db.memo.page,411);
 assert.deepEqual(db.rows.filter(d=>d.group==='S').map(d=>d.id),'001 003 005 007 008 011 012 018 020 034 035 039'.split(' '));
 assert.equal(db.rows.filter(d=>d.group==='U').length,20);
 assert.equal(db.rows.filter(d=>d.group==='O').length,23);
 assert.doesNotMatch(JSON.stringify(db),/(@|\/Users\/|\/home\/|https:|drive\.google|\bDOB\b|\d{5})/i);
});
for(const es of [0,1]){
 const prefix=es?'/es':'';
 test('All 55 answers and source follow-ups use only published fields '+prefix,async()=>{
  for(const d of db.rows){
   const q=(es?'¿Qué pasó en ':'What happened in ')+d.ref+'?';
   const text=await ask(es,q);
   assert.doesNotMatch(text.split('\n')[0],/#\d+|\b(?:badge|shield|placa)s?\b/i,d.ref);
   for(const match of [d.ref,d.what[es],d.result[es],d.url,prefix+(d.id==='026'?'/records-room/#':'/library/?complaints=')+d.ref,d.pages])assert.ok(text.includes(match),q+' missing '+match+' '+text);
   const follow=await ask(es,[q,es?'Ver el PDF':'Show the original PDF']);
   assert.ok(follow.includes(d.url)&&follow.includes('p. '+d.page),follow);
   assert.doesNotMatch(follow,/drive\.google|packet\.pdf|\.txt|@/);
  }
 });
 test('2026 contextual questions and boundaries '+prefix,async()=>{
  for(const q of ['CC-2026-20','CC 2026 020','2026-020','Case 20 of 2026',['2026 complaints','20'],['CC-2026-020','was it substantiated?']]){
   const text=await ask(es,q);assert.ok(text.includes(db.rows.find(d=>d.id==='020').result[es]),text);
  }
  assert.match(await ask(es,'CC-2026-023'),/023A.*023B.*023C.*023D/s);
  for(const q of ['CC-2026-019','CC-2026-999','CC-2026-023E'])assert.doesNotMatch(await ask(es,q),/\/library\/2026\/.*\.pdf/);
  assert.match(await ask(es,es?'memorando común':'shared memo'),/\/library\/2026\/memo.pdf/);
  const q=await ask(es,es?'¿Qué quejas de 2026 se comprobaron?':'Which 2026 complaints were substantiated?');
  for(const word of ['12','23','20','55','group=S','memo.pdf'])assert.ok(q.includes(word),q);
  assert.doesNotMatch(q,/12 (final|confirmed|sustained)|12 quejas fundadas/i);
  const list=await ask(es,['2026 complaints',es?'¿Cuáles?':'Which ones?']);
  for(const d of db.rows)assert.equal(list.includes(d.ref),d.group==='S');
  assert.match(await ask(es,'Who had the most complaints in 2026?'),/omit|omiten/);
  assert.doesNotMatch(await ask(es,'What is the home address in CC-2026-001?'),/001\.pdf/);
  const all=await ask(es,es?'¿Qué registros hay en esta colección?':'What records are in this collection?');
  // The overview is a short plain answer: totals and where to browse, no memo or sub-counts.
  assert.ok(all.includes('410')&&all.includes('355')&&all.includes('55 ')&&all.includes('/library/')&&!all.includes('memo.pdf'),all);
  assert.ok(all.split('---')[0].length<420,all);
 });
}
test('Model ordering cannot override the public excerpt or assert a penalty',async()=>{
 const d=db.rows[0];
 const q='Tell me about CC-2026-001';
 const sorted=await ask(0,q,{run:async()=>({response:{fields:['result','what']}})});
 assert.ok(sorted.indexOf(d.result[0])<sorted.indexOf(d.what[0]),sorted);
 const junk=await ask(0,q,{run:async()=>({response:{fields:['fabricated penalty']}})});
 assert.doesNotMatch(junk,/fabricated penalty/);assert.ok(junk.includes(d.result[0]));
});
test('The original archive and 2026 subtotals stay separate',async()=>{
 const t=await ask(0,'How many complaints were substantiated?');assert.match(t,/2023-37/);assert.match(t,/12 of 55/);
 assert.match(await ask(0,'What was the one substantiated accusation?'),/CC-2026-001/);
 assert.match(await ask(0,'2026 parking complaints'),/CC-2026-049/);
 assert.match(await ask(0,['How many complaints were substantiated?', 'What about 2026?']),/October 2026/);
});

test('Both languages disclose incomplete 2025 records without guessing counts',async()=>{
 for(const es of [0,1]){
  for(const path of ['index.html','library/index.html']){
   const html=readFileSync('site/'+(es?'es/':'')+path,'utf8');
   assert.equal((html.match(/class="coverage-2025/g)||[]).length,1);
   assert.match(html,es?/quejas ciudadanas de 2025.*incompletos/:/adding 2025 civilian complaints.*incomplete/);
  }
  for(const q of ['How many complaints in 2025?','Who had the most complaints in 2025?', '2025', 'CC-2025-023', '¿Cuántas quejas hay de 2025?', ['2026 complaints','What about 2025?'],['2025 complaints','which ones?']]){
   const t=await ask(es,q);assert.match(t,es||String(q).includes('Cuántas')?/incompletos/:/incomplete/);assert.doesNotMatch(t,/\b55\b|2026\/|\b28\b/);
  }
  assert.match(await ask(es,'complaints in 2025 and 2026'),/2025.*2026/s);
 }
 assert.doesNotMatch(await ask(0,'How much overtime in 2025?'),/adding 2025/);
});
