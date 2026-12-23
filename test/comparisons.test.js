import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const {rows}=JSON.parse(readFileSync('packets.json','utf8'));
async function ask(es,...questions){
 const origin='https://mvpdrecords.example';
 const messages=questions.flatMap((content,i)=>[...(i?[{role:'assistant',content:'CC-2026-051'}]:[]),{role:'user',content}]);
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',
  headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{});
 assert.equal(response.status,200);
 return (await response.json()).choices[0].message.content;
}
for(const es of [false,true]){
 const lang=es?'ES':'EN';
 const pair=es?'¿En qué se diferencian CC-2026-023A y CC-2026-023B?':'How are CC-2026-023A and CC-2026-023B different?';
 const both=es?'¿Puedo ver los dos documentos?':'Can I get both PDFs?';
 test(lang+' lettered comparison and original PDFs preserve both cases and their order',async()=>{
  const text=await ask(es,pair);
  const links=await ask(es,pair,both);
  for(const id of ['023A','023B']){
   const r=rows.find(v=>v.id===id);
   for(const expected of [r.what[+es],r.result[+es]])assert.ok(text.includes(expected));
   for(const reply of [text,links]){
    assert.ok(reply.includes(r.ref)&&reply.replace(/\?v=[a-f0-9]{12}/g,'').includes(r.url+'#page='+r.scan.form),reply);
    assert.doesNotMatch(reply,/023[CD]|051\.pdf/);
   }
  }
  const one=await ask(es,pair,es?'El primer PDF':'Show the first PDF');
  assert.match(one,/023A\.pdf/);assert.doesNotMatch(one,/023B\.pdf/);
  const other=await ask(es,pair,es?'El segundo PDF':'Show the second PDF');
  assert.match(other,/023B\.pdf/);assert.doesNotMatch(other,/023A\.pdf/);
  for(const q of [es?'¿Hubo sanciones?':'Was anyone disciplined?',es?'¿Se apeló?':'Was that appealed?'])
   assert.doesNotMatch(await ask(es,pair,q),/023[AB]\.pdf/);
  assert.doesNotMatch(await ask(es,pair,es?'Hola':'Hello',both),/023[AB]\.pdf/);
 });
 test(lang+' distinct verified earlier cases and packets, with no suffix guessing',async()=>{
  const compare=es?'Compara ':'Compare ',join=es?' y ':' and ';
  for(const id of ['CC-2023-06','CC-2012-18']){
   const mixed=await ask(es,compare+id+join+'CC-2026-023B');
   assert.ok(mixed.includes(id)&&mixed.includes('/library/2026/023B.pdf'));
   assert.match(mixed,/\/library\/(?:originals|decisions)\//);
  }
  for(const id of ['CC-2026-023','CC-2026-023X','CC-2026-023B','CC-2099-099'])
   assert.doesNotMatch(await ask(es,compare+id+join+'CC-2026-023B'),/\.pdf/i);
 });
 test(lang+' yearly comparisons distinguish final notices, missing records and provisional assessments',async()=>{
  const answer=await ask(es,es?'¿Cuántas quejas fueron comprobadas en 2024 en comparación con 2023?':'How many complaints were sustained in 2024 compared with 2023?');
  assert.match(answer,/2024.*2023/s);
  assert.match(answer,es?/datos comparables/:/year-to-year/);
  assert.match(answer,/CC-2023-06/);assert.match(answer,/CC-2023-37/);
  assert.match(answer,es?/alguna alegación comprobada.{1,8}2/:/least one substantiated finding.{1,8}2/);
  assert.doesNotMatch(answer,/\d%/);
  const late=await ask(es,es?'Compara las quejas de 2025 y 2026':'Compare 2025 and 2026 complaints');
  assert.match(late,es?/incompletos/:/incomplete/);
  assert.match(late,/12 (?:of|de) 55/);assert.match(late,/provisional/);
  const named=await ask(es,es?'Compara las quejas contra NOBODYTEST en 2023 y 2024':'Compare complaints against NOBODYTEST in 2023 and 2024');
  assert.doesNotMatch(named,/CC-2023-06|CC-2023-37|\.pdf/);
 });
}
test('Compare literal topic matches by file year without claiming incident counts',async()=>{
 for(const es of [false,true]){
  const body=await ask(es,es?'Compara las quejas sobre uso de la fuerza en 2023 y 2022':'Compare use of force complaints in 2023 and 2022');
  assert.match(body,es?/27 páginas en 8 PDF/:/27 matching pages in 8 PDFs/);
  assert.match(body,es?/1 página en 1 PDF/:/1 matching page in 1 PDF/);
  assert.match(body,/\.pdf(?:\?v=[a-f0-9]+)?#page=/);
  assert.match(body,es?/negaciones/:/denials/);
 }
});
for(const es of [false,true]){
 test((es?'ES':'EN')+' discipline after a comparison stays with a selected file or requests clarification',async()=>{
  const pair=es?'¿Qué diferencias hay entre CC-2026-023B y CC-2026-023A?':'What is the difference between CC-2026-023B and CC-2026-023A?';
  const askPenalty=es?'¿Hubo sanciones?':'Was anyone disciplined?';
  const select=es?'¿Puedo ver el segundo PDF por favor?':'Could I see the second PDF please?';
  const result=await ask(es,pair,select,askPenalty);
  assert.match(result,/023A\.pdf/);
  assert.doesNotMatch(result,/023B\.pdf|31 files|31 expedientes/);
  assert.match(await ask(es,pair,askPenalty),es?/cuál de los dos/i:/which of the two/i);
  assert.match(await ask(es,es?'¿Hay datos completos de 2025?':'Do you have complete numbers for 2025?'),es?/incompletos/:/incomplete/);
 });
}
