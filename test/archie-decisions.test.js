import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';

const notices=JSON.parse(readFileSync('library-notices.json'));
const summaries=JSON.parse(readFileSync('summaries.json')).notices;
function conversation(es=false){
 const messages=[],origin='https://vernonwatch.com';
 return async content=>{
  messages.push({role:'user',content});
  const res=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})
  }),{});
  assert.equal(res.status,200);
  const {message}=(await res.json()).choices[0];
  messages.push(message);
  return message.content;
 };
}
test('Decision packet follow-ups retain the specific allegation, finding and original PDF pages',async()=>{
 for(const es of [false,true])for(const row of notices){
  const ask=conversation(es),b=summaries[row.ref];
  const follow=es?['¿Cuál fue la acusación?','¿Quiénes participaron?','¿Cuál fue el resultado?','Muéstrame el PDF original']:
   ['What were the allegations?','Who was involved?','What was the outcome?','Show me the original PDF'];
  for(const q of [row.ref,...follow]){
   const answer=(await ask(q)).replace(/\?v=[a-f\d]+(?=#page=)/g,'');
   for(const expected of [row.ref,...row.names,b.what[+es],b.result[+es].replace(/\.$/,''),row.url+'#page='+row.form,row.url+'#page='+row.review]){
    assert.ok(answer.includes(expected),row.ref+' '+q+' '+expected);
   }
  }
 }
});
test('Allegations by officer and year use civilian complaints, not separate departmental incidents',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  const single=await ask(es?'¿Qué se alegó contra Mario Stewart en 2013?':'What was alleged against Mario Stewart in 2013?');
  assert.ok(single.includes(summaries['CC-2013-03'].what[+es]));
  assert.doesNotMatch(single,/93-2013-78|CC-2012-18/);
  const all=await ask(es?'¿Cuáles fueron las acusaciones contra Mario Stewart?':'What were the allegations against Mario Stewart?');
  for(const r of notices)assert.ok(all.includes(summaries[r.ref].what[+es]));
  assert.match(all,/CC-2023-MV-6317/);
  assert.doesNotMatch(all,/93-2013-78|93-2019-71/);
  const unrelated=await ask(es?'¿Qué pasó en 93-2013-78?':'What happened in 93-2013-78?');
  assert.match(unrelated,/93-2013-78/);
  assert.doesNotMatch(unrelated,/CC-2013-03/);
 }
});
test('Compound surnames and packet aliases resolve without assigning a finding to the wrong officer',async()=>{
 for(const q of ['What was alleged against Daniel De Benedictis in CC-2017-18?', 'Show complaints against Daniel Debenedictis','What was Daniel Debendictis accused of?']){
  const reply=await conversation()(q);
  assert.match(reply,/Daniel De Benedictis/);
  assert.match(reply,/CC-2017-18/);
 }
 for(const q of ['What was alleged against Clifford Morrison in CC-2013-03?','What was alleged against John Stewart in CC-2012-18?']){
  assert.match(await conversation()(q),/can’t confirm that name/);
 }
 const ask=conversation();
 assert.match(await ask('How many complaints against Mario Stewart?'),/6 distinct/);
 assert.match(await ask('What were the allegations?'),/CC-2017-18/);
 assert.match(await ask('What was alleged against Clifford Morrison?'),/CC-2012-18/);
 assert.match(await ask('What was alleged against Eugene Wilsea?'),/CC-2013-03/);
});
