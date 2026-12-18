import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';

const packets=new Map(JSON.parse(readFileSync('site/library/packets.js','utf8').replace(/^const packetDB=/,'').trim().slice(0,-1)).rows.map(row=>[row.id,row]));
async function ask(es,...questions){
 const origin='https://mvpdrecords.example';
 const messages=questions.flatMap((content,i)=>[...(i?[{role:'assistant',content:'Archive.'}]:[]),{role:'user',content}]);
 const response=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})
 }),{});
 assert.equal(response.status,200);
 return {kind:response.headers.get('X-Records-Result'),text:(await response.json()).choices[0].message.content};
}
for(const es of [0,1]){
 test('Archie resolves short packet references and verified shield, language '+es,async()=>{
  for(const q of ['023A','cc2026023a','CC 2026 23 A',es?'¿Quién tiene la placa 2183?':'Who is badge #2183?',es?'Edwin Jiménez':'Jimenez #2183']){
   const {text}=await ask(es,q);
   for(const s of ['**Jimenez, Edwin**',es?'**Número de placa:** #2183':'**Badge number:** #2183','CC-2026-023A','439',packets.get('023A').url+'#page=2'])assert.ok(text.includes(s),q+' '+text);
  }
  const {text}=await ask(es,'023D',es?'¿Cuál fue la decisión?':'What were the findings?',es?'¿Me puedes dar el enlace al PDF original?':'Can I have a direct link to the original PDF?');
  assert.ok(text.includes(packets.get('023D').url+'#page=6'),text);
  assert.match(text,/6–7/);
 });
 test('Archie keeps identifiers separate from packet titles and differentiates personnel IDs, language '+es,async()=>{
  const unnamed=es?'**Agente sin identificar**':'**Unidentified Officer**';
  for(const query of ['004','050','052','#2088',es?'Número de placa 9023':'Badge #9023']){
   const {text}=await ask(es,query);
   assert.ok(text.split('\n')[0].includes(unnamed),query+' '+text);
   if(query==='#2088'||query==='050'){
    assert.match(text,/CC-2026-050/);
    assert.match(text,/#2088/);
    assert.match(text,/#2127/);
   }else if(query!=='004')assert.match(text,/#9023/);
  }
  const {text}=await ask(es,es?'Placa 2186':'Shield 2186');
  for(const id of ['013','023C','027'])assert.ok(text.includes(packets.get(id).url));
  assert.ok(text.includes('Patrese Magwood'));
  const unknown=await ask(es,es?'Placa 2058':'Badge 2058');
  assert.match(unknown.text,es?/sin verificar/:/unverified/);
  for(const query of ['5560 BJ','6619 BK',es?'Placa 5560':'Badge #5560']){
   const answer=await ask(es,query);
   assert.match(answer.text,/CC-2026-051/);
   assert.match(answer.text,es?/ID de personal en el informe/:/Report personnel ID/);
   assert.match(answer.text,/5560 · John Beckham/);
   assert.match(answer.text,/6619 · Kyren Braunskill/);
   assert.doesNotMatch(answer.text,/(?:Badge number|Número de placa)\*\* · #(?:5560|6619)/);
  }
 });
 test('Archie distinguishes staff, findings, original pages and unresolved outcomes, language '+es,async()=>{
  const {text}=await ask(es,es?'Queja número 6':'Complaint number 6',es?'¿Quién investigó la queja?':'Who investigated the complaint?');
  for(const s of ['Dandridge','Gonzalez','Tetaj','Damoy Green','106',packets.get('006').result[es],packets.get('006').url+'#page=2'])assert.ok(text.includes(s),text);
  const form=await ask(es,es?'¿Qué pasó en el caso 044?':'What happened in 2026 complaint 044?');
  assert.match(form.text,/2058/);
  assert.match(form.text,/Gregory Basciano/);
  assert.match(form.text,es?/no coinciden/:/spelling differs/);
  assert.ok(form.text.includes(packets.get('044').url+'#page=3'));
  for(const id of ['023A','023D','044','051']){
   const r=packets.get(id);
   const reply=await ask(es,id,es?'¿Cuál fue el resultado y el enlace al PDF original?':'What was the result and the original PDF link?');
   assert.ok(reply.text.includes(r.result[es])&&reply.text.includes(r.what[es])&&reply.text.includes(r.url),reply.text);
   assert.ok(reply.text.indexOf(r.result[es])<reply.text.indexOf(r.what[es]));
  }
 });
 test('Archie does not expose civilian identities or invent missing packets, language '+es,async()=>{
  for(const q of ['CC-2026-019','CC-2026-999','CC-2026-023E']){
   const reply=await ask(es,q);
   assert.equal(reply.kind,'unverified');
   assert.doesNotMatch(reply.text,/2026\/.*\.pdf/);
  }
  const reply=await ask(es,'023A',es?'¿Quién fue el denunciante?':'Who was the complainant?');
  assert.doesNotMatch(reply.text,/Jimenez|023A\.pdf/);
  assert.doesNotMatch((await ask(es,'CC-2025-044')).text,/044\.pdf/);
 });
}
