import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

const host='https://vernonwatch.com';
const typo='how. many complants do you contiain';
const summary='I found 28 reviewed complaint references. The full total is unknown.';
const count={answer:summary};
const notices={answer:'At least 2 reviewed complaints had a substantiated finding. One had a mixed finding.',refs:['CC-2023-06','CC-2023-37']};
const generated='workers-ai-complaints';
const sources='complaint-sources';
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));

async function send(question,outputs,{ip=crypto.randomUUID(),es=false,stream=false}={}){
 const calls=[];
 const url=host+'/records-ai/'+(es?'es/':'')+'chat/completions';
 const r=await handle(new Request(url,{method:'POST',headers:{Origin:host,'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({messages:[question].flat().map(content=>({role:'user',content})),stream})}),{AI:{run:async(_,body)=>{
  const ix=calls.length;
  calls.push({prompt:body.messages[0].content,...JSON.parse(body.messages.at(-1).content)});
  const next=outputs[ix]??outputs.at(-1);
  if(next instanceof Error)throw next;
  const answer=typeof next==='function'?await next():next;
  return {response:typeof answer==='string'?answer:JSON.stringify(answer)};
 }}});
 const text=stream?(await r.text()):(await r.json()).choices[0].message.content;
 return {calls,status:r.status,route:r.headers.get('X-Records-Result'),summary:r.headers.get('X-Records-Summary'),text,wait:r.headers.get('Retry-After')};
}
test('Misspelled and clean count questions produce identical model requests without file totals',async()=>{
 const normal=await send('How many complaints do you contain?',[count]);
 for(const question of [typo,'howmany complaitns do you contian?', 'How many compalints do you conatin?']){
  const x=await send(question,[count]);
  assert.equal(x.route,generated);assert.equal(x.calls.length,1);
  assert.deepEqual(x.calls,normal.calls);assert.equal(x.calls[0].question,'how many complaints do you contain');
  assert.equal(x.calls[0].evidence.reviewedComplaintReferences,28);
  assert.doesNotMatch(JSON.stringify(x.calls),/distinctCCFileLabels|filesWithCCLabels|contiain|complants/);
  assert.ok(x.text.startsWith('The full catalog has **410 entries**.'));assert.doesNotMatch(x.text,/13 distinct case numbers/);
 }
});
test('Malformed citations trigger at most one checked retry. The invalid answer is never shown.',async()=>{
 const bad={answer:'I have reviewed 28 complaint references. This is invalid.',refs:['reviewedComplaintReferences: 28']};
 const ok=await send(typo,[bad,count],{stream:true});
 assert.equal(ok.calls.length,2);assert.equal(ok.route,generated);assert.equal(ok.summary,'retry');
 assert.match(ok.text,/410 entries/);assert.doesNotMatch(ok.text,/This is invalid/);
 assert.deepEqual(ok.calls[1].evidence,ok.calls[0].evidence);
 for(const wrong of [{answer:'I reviewed 99 complaints.'},{answer:'I reviewed 28 substantiated complaints.'},{answer:'I reviewed exactly 28 complaints in total.'},bad]){
  const x=await send(typo,[bad,wrong]);assert.equal(x.calls.length,2);assert.equal(x.route,sources);
  assert.equal(x.summary,'verification');assert.match(x.text,/410 entries/);assert.ok(!x.text.includes(wrong.answer));
 }
});
test('Case IDs, scope and full names are not guessed',async()=>{
 for(const q of ['How many complants against John Detz?','How many complants does Detz have in 2022?', 'How many force complants?', 'How many complants were not substantiated?', 'How many complants were unsubstnatiated?', 'How many complants against Dtez?', 'How many complants in 2026?','What happened in CC-2023-MV-5804?']){
  const x=await send(q,[count]);assert.ok(!x.calls.some(c=>c.evidence?.mode),q);assert.doesNotMatch(x.text,/CC-2023-MV-5805|28 reviewed complaint references|CC 2023-37/);
 }
 const x=await send(['How many complants does Detz have?', 'Was it substnatiated?'],[{answer:'The department letter found no evidence of misconduct or policy violations.',refs:['CC-2023-MV-5805']}]);
 assert.equal(x.route,generated);assert.match(x.text,/#page=1\b/);assert.doesNotMatch(x.text,/#page=2\b/);
 assert.equal(x.calls[0].evidence.records.length,1);
});
test('Spanish typo corrections retain Spanish sources and output',async()=>{
 const x=await send('¿Cuántas queajs hay en el archivo?',[{answer:'Hay 28 referencias de quejas revisadas. Se desconoce el total.'}],{es:true});
 assert.equal(x.route,generated);assert.equal(x.calls[0].question,'cuantas quejas hay en el archivo');
 assert.match(x.text,/\/es\/library\/\?complaints=all/);
});
test('Both notice citations and the mixed outcome are still mandatory on retry',async()=>{
 const q='How many complants were substnatiated?';
 const x=await send(q,['{',notices]);assert.equal(x.route,generated);assert.equal(x.summary,'retry');
 assert.equal(x.calls[0].evidence.minimumComplaintsWithSubstantiatedFinding,2);assert.equal(x.calls.length,2);
 for(const invalid of [{...notices,refs:['CC-2023-06']},{...notices,answer:'At least 2 reviewed complaints were substantiated.'},{...notices,answer:'At least 3 reviewed complaints were substantiated. One was mixed.'}]){
  const y=await send(q,[invalid,invalid]);assert.equal(y.route,sources);assert.equal(y.calls.length,2);assert.doesNotMatch(y.text,/At least 3/);assert.match(y.text,/2023-37/);
 }
});
test('Temporary provider errors can recover. Provider quota errors and ordinary failures cannot loop.',async()=>{
 const failure=status=>Object.assign(Error('provider'),{status});
 const fresh=await send(typo,[failure(503),count]);assert.equal(fresh.route,generated);assert.equal(fresh.calls.length,2);
 for(const code of [401,403,429]){
  const x=await send(typo,[failure(code),count]);assert.equal(x.route,sources);assert.equal(x.calls.length,1);
 }
});
test('A retry is accounted for and cannot exceed the normal model budget',async()=>{
 const ip=crypto.randomUUID();
 for(let i=0;i<2;i++)assert.equal((await send(typo,['{',count],{ip})).summary,'retry');
 const last=await send(typo,['{',count],{ip});assert.equal(last.calls.length,1);assert.equal(last.route,sources);
 const capped=await send(typo,[count],{ip});assert.equal(capped.calls.length,0);assert.equal(capped.summary,'budget');
 assert.match(capped.text,/410 entries/);assert.ok(Number(capped.wait)>0);
});
test('The first valid reply wins and two slow calls release capacity at the deadline',async t=>{
 const real=setTimeout;
 t.mock.method(globalThis,'setTimeout',(cb,ms,...args)=>real(cb,ms===5000?10:ms===11000?70:ms,...args));
 const late=async()=>{await sleep(25);return count};
 const pending=()=>new Promise(()=>{});
 const quick=await send(typo,[pending,count]);assert.equal(quick.summary,'retry');assert.equal(quick.calls.length,2);
 const recovered=await send(typo,[late,'{']);assert.equal(recovered.summary,'generated');assert.equal(recovered.calls.length,2);
 for(let i=0;i<5;i++){
  const timeout=await send(typo,[pending,pending]);assert.equal(timeout.summary,'timeout');assert.equal(timeout.route,sources);
  assert.equal(timeout.calls.length,2);
 }
 assert.equal((await send(typo,[count])).route,generated);
});

