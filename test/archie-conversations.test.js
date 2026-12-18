import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

function conversation(es=false){
 const messages=[],origin='https://vernonwatch.com';
 return async content=>{
  messages.push({role:'user',content});
  const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})
  }),{});
  assert.equal(r.status,200);
  const {message}=(await r.json()).choices[0];
  messages.push(message);
  return {text:message.content,lang:r.headers.get('Content-Language'),kind:r.headers.get('X-Records-Result')};
 };
}
test('Search guidance includes the actual tab, the advanced badge field and the localized officer index',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  const link=es?'/es/database/?view=people':'/database/?view=people';
  const initial=await ask(es?'¿Cómo busco por nombre?':'How can I search by last name?');
  assert.ok(initial.text.includes(link));
  for(const q of es?['¿Y por placa?','¿Cómo buscar por número de placa?']:['And by badge?','By shield','How do I search by badge number?']){
   const a=await ask(q);
   assert.equal(a.lang,es?'es':'en');
   for(const label of es?['Buscar registros','Búsqueda avanzada','Número de placa']:['Search records','Advanced search','Badge (shield) number']){
    assert.ok(a.text.includes(label),q+' '+a.text);
   }
   assert.ok(a.text.includes(link));
  }
  const result=await ask(es?'¿Quién tiene la placa 2183?':'Who is badge #2183?');
  assert.match(result.text,/CC-2026-023A/);
  assert.doesNotMatch(result.text,/view=people/);
 }
});
test('Spanish shortcuts and explicit language requests work on the English site',async()=>{
 const ask=conversation();
 for(const q of ['por nombre','por apellido','índice de agentes','How do I search by badge in Spanish?']){
  const result=await ask(q);
  assert.equal(result.lang,'es');
  assert.ok(result.text.includes('/es/database/?view=people'));
 }
 assert.match((await ask('By badge')).text,/Search records/);
});
test('After a private question an unrelated search starts fresh',async()=>{
 const ask=conversation();
 await ask('CC-2026-023A');
 const blocked=await ask('What is the home address?');
 assert.equal(blocked.kind,'privacy');
 const later=await ask('How can I search by badge?');
 assert.match(later.text,/Search records/);
 assert.doesNotMatch(later.text,/023A|home address/);
});
