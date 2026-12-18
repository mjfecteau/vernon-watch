import test from 'node:test';

import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const base='https://mvpdrecords.example';
async function ask(...inputs){
 const r=await handle(new Request(base+'/records-ai/chat/completions',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:inputs.flatMap((content,i)=>[...(i?[{role:'assistant',content:'See the guide.'}]:[]),{role:'user',content}])})}),{});
 return {text:(await r.json()).choices[0].message.content,route:r.headers.get('X-Records-Result')};
}

const checked=JSON.parse(readFileSync('stats.json','utf8'));
test('One case in two labels, role and case proof and separate letter',async()=>{
 for(const q of ['how many complaints does detz have','How many complaints does Joseph Detz have in 2023?', '¿Cuántas quejas tiene Detz?', 'How many complants against Officer Detz?']){
  const {text,route}=await ask(q);
  assert.equal(route,'complaint-sources',q);
  for(const word of ['1 ','Joseph Detz','2023 (1)','CC-2023-MV-5805','#page=3','#page=5','#page=14'])assert.ok(text.includes(word),q+' '+word+' '+text);
  assert.doesNotMatch(text,/31 mentions|substantiated|2 distinct/);
 }
 assert.match((await ask('how many complaints does detz have','what years?')).text,/2023 \(1\)/);
 for(const q of [['how many complaints does detz have','what years?','was it substantiated?'],['What did they find in CC-2023-MV-5805?']]){
  const {text}=await ask(...q);assert.match(text,/no evidence of misconduct/i);assert.match(text,/#page=1\b/);assert.doesNotMatch(text,/exonerated|#page=2\b/i);
 }
 assert.match((await ask('¿Cuántas quejas tiene Detz?','¿Se comprobó?')).text,/sin pruebas de conducta indebida/i);
});
test('One count per reference and no assignment to unclear people',async()=>{
 const byName=new Map();
 for(const r of checked.references){
  for(const name of Object.keys(r.people)){
   if(!byName.has(name))byName.set(name,new Set());
   byName.get(name).add(r.ref);
  }
 }
 assert.equal(byName.size,37);
 const notices=JSON.parse(readFileSync('library-notices.json','utf8'));
 for(const notice of notices)for(const person of notice.names){
  if(!byName.has(person))byName.set(person,new Set());
  byName.get(person).add(notice.ref);
 }
 assert.equal(byName.get('Mario Stewart').size,6);
 for(const [name,ids] of byName){
  for(const q of ['How many complaints does '+name+' have?', '¿Cuántas quejas tiene '+name+'?']){
   const {text}=await ask(q);
   assert.ok(text.includes('**'+ids.size+' '),q+' '+text);
   for(const id of ids)assert.ok(text.includes(id),q+' '+id);
   assert.match(text,/minimum|mínimo/);
  }
 }
 assert.equal(checked.references.length,23);
 assert.match((await ask('How many complaints by year?')).text,/2023 \(7\)/);
 assert.match((await ask('How many complaints does Jorge Monge have in 2010?')).text,/CC-2010-48/);
 assert.doesNotMatch((await ask('How many complaints does Jorge Monge have in 2010?')).text,/2015/);
 assert.match((await ask('How many complaints against Lee?')).text,/Which name/);
 assert.match((await ask('Stats for Jonathan Garcia')).text,/5,183 transcripts/);
});
test('Evidence boundaries for personal totals, years, fabricated names and outcomes',async()=>{
 for(const q of ['How many complaints against John Detz?','How many complaints does Detz have in 2022?', 'How many force complaints against Detz?', 'How many substantiated complaints against Garcia?','How many complaints about Detz in 2017 and 2018?']){
  const {text}=await ask(q);assert.match(text,/can’t verify/);assert.doesNotMatch(text,/Joseph Detz|2 distinct|31 mentions/);
 }
 for(const q of ['what about the complaints in 2026','How many were substantiated in 2026?', '¿Cuántas quejas se comprobaron en 2026?']){
  const {text}=await ask(q);assert.match(text,/2026/);for(const n of ['55','12','23','20','complaints=2026'])assert.ok(text.includes(n),q);assert.match(text,/disputed|desacuerdos/);assert.doesNotMatch(text,/CC-2026-|#page=2\b/);
 }
 assert.match((await ask('does the newer complaints say whether they were substantiated or not')).text,/October 2026/);
});
test('English and Spanish stop and arrest guide and starter',async()=>{
 for(const [lang,heading,starter] of [['','Stopped or arrested by police','What if I’m stopped or arrested by police?'],['es/','Si la policía lo para o lo arresta','¿Qué hago si la policía me para o me arresta?']]){
  const page=readFileSync('site/'+lang+'guide/index.html','utf8');
  assert.ok(page.includes(heading)&&page.includes('www.aclu.org/know-your-rights/stopped-by-police'));
  assert.ok(readFileSync('site/'+lang+'index.html','utf8').includes(starter));
  const {text}=await ask(starter);
  assert.match(text,/Freedom of Information Law|Libertad de Información/);
 }
 for(const [q,term] of [['What if I am a passenger?',/passenger/],['¿Y si soy pasajero?',/pasajero/],['I have been arrested by police',/appointed counsel/],['¿Qué hago si me arrestan?',/tribunal/],['How can I document a police stop?',/witnesses/],['¿Qué debo anotar?',/testigos/]]){
  const {text,route}=await ask(q);
  assert.equal(route,'resident-guide',q);assert.match(text,term);assert.match(text,/#rights/);
 }
});

