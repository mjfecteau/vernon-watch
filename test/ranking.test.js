import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {handle} from '../site/_worker.js';
const question='who has the most complaints against them';
async function ask(input,es=false,AI){
 const origin='https://vernonwatch.com';
 const messages=[input].flat().flatMap((content,i)=>[...(i?[{role:'assistant',content:'Previous reply'}]:[]),{role:'user',content}]);
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{AI});
 assert.equal(response.status,200);
 return (await response.json()).choices[0].message.content;
}
test('Count reviewed named subjects, never mere appearances, in the screenshot and paraphrases',async()=>{
 for(const q of [question,'who does have the most complaints against them?','Who has the most complants?','Which officer has received the most civilian complaints?','Which MVPD officer had the highest number of complaints filed against him?','Who is the most complained about officer?',['How many complaints are there?', 'Who has the most?']]){
  const t=await ask(q);assert.match(t,/Mario Stewart.*6 distinct complaints/i,JSON.stringify(q));
  assert.match(t,/18 of 28/);assert.match(t,/CC-2013-03.*Exonerated/);assert.match(t,/CC-2023-MV-6317 · p\. 4.*#page=4/);
  assert.match(t,/incomplete/);assert.doesNotMatch(t,/Hanlon|Altema|Mann|Monge|Saladini|Lee|6 substantiated|AI summary unavailable/i);
 }
});
test('Spanish rankings do not trigger the complaint form',async()=>{
 for(const q of ['¿Qué agente tiene más quejas en su contra?','¿Quién tiene más denuncias?','¿Cuál es el policía con más quejas?']){
  const t=await ask(q);assert.match(t,/Mario Stewart.*6 quejas distintas/);assert.match(t,/18 de 28/);assert.match(t,/\/es\/library/);assert.doesNotMatch(t,/formulario|llame/i);
 }
});
test('Tie, single year, unavailable year and unsupported scope',async()=>{
 const t=await ask([question,'what about 2023?']);
 assert.match(t,/tied/);assert.match(t,/1 distinct complaint each/);assert.doesNotMatch(t,/Castelhano/);
 assert.match(await ask('Who has the most complaints in 2019?'),/Castelhano.*1 distinct complaint/);
 assert.match(await ask('Who has the most complaints in 2026?'),/doesn’t mean zero/);
 for(const q of ['Who has the most use of force complaints?','Who had the most complaints from 2013 to 2019?','Who had the most complaints in 2015?','Who has the most complaints before 2016?'])assert.doesNotMatch(await ask(q),/Castelhano/);
});
test('Outcomes and complaints are different metrics',async()=>{
 assert.match(await ask('Who has the most substantiated complaints?'),/can’t rank officers by outcome/);
 assert.match(await ask('¿Quién tiene más quejas comprobadas?',true),/clasificarlos por resultado/);
 const t=await ask([question,'were they substantiated?']);
 assert.match(t,/3 Exonerated/);assert.match(t,/Founded in part/);
});
test('A failed or incorrect model response cannot change counts, links or name',async()=>{
 for(const answer of ['A different officer had 80 complaints.','The archive is incomplete. A complaint does not prove misconduct.']){
  let called=false;
  const t=await ask(question,false,{run:async(m,p)=>{called=true;assert.doesNotMatch(JSON.stringify(p),/Stewart|Castelhano|Hanlon/);return {response:{answer}}}});
  assert.ok(called);assert.match(t,/Mario Stewart.*6 distinct/);assert.doesNotMatch(t,/80 complaints/);assert.match(t,/#page=4/);
  if(answer.startsWith('The archive'))assert.ok(t.includes(answer));
 }
});
test('Overtime scan and bilingual room link are unique, totals cite pages, no 2025 estimate',async()=>{
 const href='/records-room/f075093f349c8adcc712.pdf';
 assert.equal(createHash('sha256').update(readFileSync('site'+href)).digest('hex'),'f075093f349c8adcc712f4078841c528905d9de865e0f8db35c4e3592e48e2f8');
 for(const root of ['site/','site/es/']){
  const h=readFileSync(root+'records-room/index.html','utf8');assert.equal(h.split('class="doc" href="'+href+'"').length,2);assert.match(h,/#overtime/);
 }
 const a=await ask('How much overtime did MVPD pay in 2023?');assert.match(a,/3,636,685.70.*#page=4/);assert.doesNotMatch(a,/3,308,476/);
 const b=await ask('¿Cuánto pagó el MVPD en horas extra en 2024?',true);assert.match(b,/3,308,476.80.*#page=8/);assert.match(b,/parcial/);
 assert.doesNotMatch(await ask('How much overtime in 2025?'),/\$3,/);
});

test('Every notice can be retrieved by number and is separate from the underlying packet',async()=>{
 const rows=JSON.parse(readFileSync('library-notices.json'));
 const library=JSON.parse(readFileSync('stats.json')).references;
 assert.equal(new Set([...library,...rows].map(r=>r.ref)).size,28);
 for(const r of rows){
  const text=await ask('What happened in '+r.ref+'?');
  assert.ok(text.includes(r.url)&&text.toLowerCase().includes(r.code));
  assert.ok((await ask('¿Qué pasó en '+r.ref+'?',true)).includes(r.url));
  assert.ok((await ask('CC '+r.ref.slice(5))).includes(r.url));
 }
 const a=await ask('How many complaints does Stewart have?');
 assert.match(a,/6 distinct.*minimum/);assert.match(a,/2012 \(2\)/);assert.doesNotMatch(a,/CC-2013-13/);
 assert.match(await ask('Who had the most complaints in 2012?'),/Mario Stewart.*2 distinct/);
 assert.match(await ask('Who had the most complaints in 2013?'),/Stewart.*Castelhano.*Williams.*tied/);
 assert.match(await ask(['Who has the most complaints?','Were they substantiated?']),/does not assign a finding/);
 assert.match(await ask('How many complaints are there?'),/410 entries/);
});
test('Local oversight separates authorization, implementation and dedicated funding',async()=>{
 for(const [q,es] of [['Does CMVNY have a civilian review board?',false],['¿Está financiada la junta civil de revisión de quejas?',true], [['What is the Mount Vernon CCRB?','Is it funded?'],false]]){
  const s=await ask(q,es);assert.match(s,/2018/);assert.match(s,/2022/);assert.match(s,/2026-ADOPTED-ANNUAL-BUDGET/);assert.match(s,/79f8ef3a8230a1a48418.pdf#page=6/);
  assert.match(s,/unconfirmed|No pude confirmar/);
 }
 assert.doesNotMatch(await ask('Is the NYC CCRB funded?'),/2026-ADOPTED/);
 assert.match(await ask('How do I file with the civilian review board?'),/guide\/#complaints/);
});
test('Reform reports and board documents have separate original PDFs',async()=>{
 const a=await ask('Show me the Police Reform Commission reports');assert.match(a,/79f8ef3a8230a1a48418/);assert.match(a,/e2104297c2d2a0f128b0/);
 assert.match(await ask('Open CCRB draft legislation'),/c2810bd3ca5248e050ce/);
 assert.match(await ask('Show me the Addison files'),/collection=addison/);
});
test('Library decisions have working legacy redirects, independent counts and notice links',async()=>{
 for(const r of JSON.parse(readFileSync('library-notices.json'))){
  const old=r.url.replace('/library/decisions/','/records-room/');
  const resp=await handle(new Request('https://vernonwatch.com'+old),{});
  assert.equal(resp.status,301);assert.equal(resp.headers.get('location'),'https://vernonwatch.com'+r.url);
 }
 const q=await ask(question);
 assert.match(q,/library\/decisions/);assert.doesNotMatch(q,/Reading Room/);
});
