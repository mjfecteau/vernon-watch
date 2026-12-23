import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

async function ask(es,...questions){
 const origin='https://mvpdrecords.example';
 const messages=questions.flatMap((content,i)=>[
  ...(i?[{role:'assistant',content:'CC-2026-051'}]:[]),{role:'user',content}
 ]);
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages})
 }),{});
 assert.equal(response.status,200);
 return (await response.json()).choices[0].message.content;
}
const pdfs=text=>[...new Set(Array.from(text.matchAll(/\((\/library\/[^)]+?\.pdf)\b/g),m=>m[1]))];

for(const es of [false,true]){
 const language=es?'ES ':'EN ';
 const pair=es?'¿Cuáles fueron los resultados de CC-2026-023B y CC-2026-023A?':'What were the results in CC-2026-023B and CC-2026-023A?';
 test(language+'preserves order and letter suffixes in comparisons and file requests',async()=>{
  assert.deepEqual(pdfs(await ask(es,pair)),['/library/2026/023B.pdf','/library/2026/023A.pdf']);
  const first=es?'¿Dónde está el archivo original de la primera queja?':'Where is the original file for the first complaint?';
  const second=es?'¿Puedes localizar el PDF de origen de la segunda queja?':'Can you locate the source PDF for the second complaint?';
  assert.deepEqual(pdfs(await ask(es,pair,first)),['/library/2026/023B.pdf']);
  assert.deepEqual(pdfs(await ask(es,pair,second)),['/library/2026/023A.pdf']);
  assert.deepEqual(pdfs(await ask(es,pair,es?'¿Puedo consultar el archivo original?':'May I have the original file?')),[]);
 });
 test(language+'file requests stay with the reviewed case and page',async()=>{
  const question=es?'¿Cómo terminó la revisión de 93-2020-37?':'How did the review end in 93-2020-37?';
  const result=await ask(es,question);
  assert.match(result,/40 (?:horas|hours)/);
  assert.match(result,/\.pdf(?:\?v=\w+)?#page=3/);
  const request=es?'Necesito el documento original de ese caso.':'Let me see the original file for that case.';
  assert.deepEqual(pdfs(await ask(es,question,request)),pdfs(result));
 });
 test(language+'older complaint results retain the correct original',async()=>{
  const question=es?'¿Cuál es la resolución de CC-2017-02?':'How did the investigation conclude in CC-2017-02?';
  const result=await ask(es,question);
  assert.match(result,es?/amonestación verbal/:/verbal reprimand/i);
  const request=es?'¿Podrías enlazar el archivo original de aquella queja?':'Can you link the original file for that complaint?';
  assert.deepEqual(pdfs(await ask(es,question,request)),pdfs(result));
 });
 test(language+'scopes allegations and results to one packet',async()=>{
  for(const q of es?['¿Qué conducta se alegó en CC-2026-009?','¿Qué resultado figura en CC-2026-009?']:['What conduct was alleged in CC-2026-009?','What outcome is on file for CC-2026-009?']){
   assert.deepEqual(pdfs(await ask(es,q)),['/library/2026/009.pdf']);
  }
 });
 test(language+'does not turn a recommendation into a confirmed penalty or match an unknown officer',async()=>{
  const question=es?'¿Demuestra CC-2026-001 que se sancionó a algún agente?':'Does CC-2026-001 prove an officer was disciplined?';
  const result=await ask(es,question);
  assert.match(result,es?/no confirma/:/does not confirm/);
  assert.deepEqual(pdfs(result),['/library/2026/001.pdf']);
  const named=es?'¿Se sancionó al agente SinCoincidencia en CC-2026-001?':'Does CC-2026-001 prove officer NoSuchPerson was disciplined?';
  assert.deepEqual(pdfs(await ask(es,named)),[]);
 });
}

for(const es of [false,true]){
 const language=es?'ES ':'EN ';
 test(language+'keeps original pages when moving from incident to finding or scan',async()=>{
  const question=es?'Describe el incidente de 93-2012-109.':'Describe the incident in 93-2012-109.';
  const first=await ask(es,question);
  assert.equal(pdfs(first).length,1);
  const review=await ask(es,question,es?'¿Puedes aclarar el dictamen de este expediente?':'Could you clarify the recorded outcome for this matter?');
  const copy=await ask(es,question,es?'Quisiera consultar el escaneo de ese mismo caso.':'Could you share the original paperwork for this same case?');
  for(const answer of [review,copy]){
   assert.deepEqual(pdfs(answer),pdfs(first));
   assert.match(answer,/#page=\d/);
  }
  assert.match(review,es?/8 horas/:/8 hours/);
 });
 test(language+'switches between packet result and allegation without importing related records',async()=>{
  const question=es?'¿Cuál es el resultado de la queja CC-2026-009?':'What outcome is on file for CC-2026-009?';
  const reply=await ask(es,question,es?'¿Me describes el hecho denunciado en el mismo expediente?':'What did the file say about the original allegation in that case?');
  assert.match(reply,es?/ambulancia/i:/ambulance/i);
  assert.deepEqual(pdfs(reply),['/library/2026/009.pdf']);
  assert.match(reply,/#page=3/);
 });
 test(language+'distinguishes confirmed personnel orders from provisional proposals',async()=>{
  const order=await ask(es,es?'¿Qué medida disciplinaria consta en 93-2011-89?':'Which disciplinary action was documented in 93-2011-89?');
  assert.match(order,es?/16 horas/:/16 hours/);
  assert.equal(pdfs(order).length,1);
  const packet=await ask(es,es?'¿Se confirmó una sanción definitiva en CC-2026-034?':'Was a final penalty confirmed in CC-2026-034?');
  assert.match(packet,es?/no confirma/:/does not confirm/);
  assert.deepEqual(pdfs(packet),['/library/2026/034.pdf']);
 });
}
