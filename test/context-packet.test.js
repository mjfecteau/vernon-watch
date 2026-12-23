import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';
const origin='https://vernonwatch.invalid';
for(const es of [false,true]){
 test((es?'ES':'EN')+' a jurisdictional packet penalty question never falls into archive-wide statistics',async()=>{
  const questions=es?['¿Cuál fue la decisión en CC-2026-026?','¿Se sancionó a alguien?']:['What was the decision in CC-2026-026?','Was anyone disciplined?'];
  const messages=[{role:'user',content:questions[0]},{role:'assistant',content:'CC-2026-099'},{role:'user',content:questions[1]}];
  const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{origin,'content-type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})}),{});
  assert.equal(response.status,200);
  const text=(await response.json()).choices[0].message.content;
  assert.match(text,/CC-2026-026/);
  assert.match(text,/\/library\/2026\/026\.pdf/);
  assert.match(text,es?/no registra una sanción/:/does not record a penalty/);
  assert.doesNotMatch(text,/31 files|31 expedientes|CC-2026-099|\/library\/originals/);
 });
}
