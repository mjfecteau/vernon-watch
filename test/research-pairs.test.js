import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const {rows}=JSON.parse(readFileSync('packets.json','utf8'));
async function ask(es,...questions){
 const origin='https://mvpdrecords.example';
 const messages=questions.flatMap((content,i)=>[
  ...(i?[{role:'assistant',content:'CC-2026-051 and CC-2026-050'}]:[]),{role:'user',content}
 ]);
 const res=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages})
 }),{});
 assert.equal(res.status,200);
 return (await res.json()).choices[0].message.content;
}
const pdfs=text=>[...new Set(Array.from(text.matchAll(/\/library\/2026\/(\d{3}[A-D]?)\.pdf\b/g),m=>m[1]))];
for(const es of [false,true]){
 const lang=es?'ES ':'EN ';
 const pair=es?'¿Qué se alegó en CC-2026-023D y CC-2026-023A?':'What was alleged in CC-2026-023D and CC-2026-023A?';
 const both=es?'Quisiera consultar los dos expedientes.':'Please share both source documents.';
 const second=es?'¿Me enseñas el escaneo del segundo?':'Can I check the scan for the latter?';
 const first=es?'Ahora el primero.':'Now the first one.';
 test(lang+'comparison keeps user order across repeated document selections',async()=>{
  const text=await ask(es,pair);
  assert.deepEqual(pdfs(text),['023D','023A']);
  for(const id of ['023D','023A']){
   const row=rows.find(r=>r.id===id);
   assert.ok(text.includes(row.what[+es]));
   assert.ok(text.includes(row.result[+es]));
  }
  assert.deepEqual(pdfs(await ask(es,pair,both)),['023D','023A']);
  assert.deepEqual(pdfs(await ask(es,pair,both,second)),['023A']);
  assert.deepEqual(pdfs(await ask(es,pair,both,second,first)),['023D']);
 });
 test(lang+'ask which file when singular, and accept a bare ordinal answer',async()=>{
  const single=es?'¿Me puedes mostrar el documento fuente?':'Could I check the original document?';
  const reply=await ask(es,pair,single);
  assert.deepEqual(pdfs(reply),[]);
  assert.match(reply,es?/primer.*segundo/:/first.*second/);
  assert.deepEqual(pdfs(await ask(es,pair,single,first)),['023D']);
 });
 test(lang+'unrelated turns, new references and invalid suffixes terminate the previous pair',async()=>{
  for(const intervening of [es?'Hola':'Hello','CC-2026-003',pair.replace('023A','023X'),pair.replace('023A','023D')])
   assert.doesNotMatch(await ask(es,pair,both,intervening,second),/023[AD]\.pdf/);
  const replacement=pair.replace('023D','008').replace('023A','006');
  assert.deepEqual(pdfs(await ask(es,pair,both,replacement,second)),['006']);
 });
}
