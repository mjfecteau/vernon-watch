import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

async function ask(es,...questions){
 const origin='https://vernonwatch.com';
 const messages=questions.map(content=>({role:'user',content}));
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages})
 }),{});
 assert.equal(response.status,200);
 return (await response.json()).choices[0].message.content;
}

for(const es of [false,true]){
 test('Archie distinguishes complaint subjects, personnel and final notice names in '+(es?'Spanish':'English'),async()=>{
  const who=es?'¿Quiénes participaron en ':'Who was involved in ';
  const names=await ask(es,who+'CC-2014-16?');
  assert.match(names,/James Hanlon, Maria Pacino, Frank Lucadamo #2131, Pedro Abreu #2073/);
  assert.match(names,/#page=23\)/);
  const follow=await ask(es,'CC-2012-47',es?'¿Quiénes participaron?':'Who was named?');
  assert.match(follow,/Det\. Jones, Alissa Rhodes/);
  assert.match(follow,/#page=3\)/);
  const notice=await ask(es,who+'CC-2023-37?');
  assert.ok(notice.includes((es?'En el aviso':'Named in the notice')+': Andrew Felix, Sharrika Brent, Gabriel Saladini'));
  assert.ok(notice.includes((es?'También en la investigación':'Also named in the investigation')+': Joseph Lowe'));
  assert.match(notice,/d6c9bc4538af9ef6c975\.pdf#page=2\)/);
  assert.match(notice,/526409e63dbd1d0d5404\.pdf#page=4\)/);
  const report=await ask(es,who+'CC-2013-48?');
  assert.ok(report.includes('Richard Castelhano, Williams #2042\n'+(es?'Otro personal que intervino':'Other personnel involved')+': James Hanlon'));
  assert.match(report,/#page=5\)/);
 });
}
