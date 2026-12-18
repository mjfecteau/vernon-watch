import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

function conversation(es=false){
 const origin='https://vernonwatch.com',messages=[];
 const path='/records-ai/'+(es?'es/':'')+'chat/completions';
 return async content=>{
  messages.push({role:'user',content});
  const request=new Request(origin+path,{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})
  });
  const r=await handle(request,{});
  assert.equal(r.status,200,content);
  const {message}=(await r.json()).choices[0];
  messages.push(message);
  return {text:message.content,lang:r.headers.get('Content-Language'),pose:r.headers.get('X-Archie-Pose'),kind:r.headers.get('X-Records-Result')};
 };
}

test('Identity and the meaning of life get direct replies and relevant follow-ups without inference',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  const identity=await ask(es?'¿Qué eres?':'what are you');
  assert.match(identity.text,es?/activista de IA.*asistente virtual/i:/AI Activist.*chatbot/i);
  const meaning=await ask(es?'¿Sentido de la vida?':'meaning of life?');
  assert.match(meaning.text,es?/sentido a su vida/i:/your life meaning/i);
  assert.doesNotMatch(meaning.text,/archive|records|files|archivo|documentos|Vernon Watch|https?:/i);
  assert.match((await ask(es?'¿Por qué?':'Why?')).text,es?/canción/:/song/);
  assert.match((await ask(es?'¿Cuál es el sentido de la vida?':"What's the meaning of life?")).text,/sentido|meaning/);
  assert.match((await ask(es?'Mi familia':'My family')).text,es?/juntos/:/together/);
 }
});

test('Greetings feel different on return and respond to time of day',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es),greetings=new Set();
  for(const q of es?['hola','Hola, Archie','Buenas']:['hello','Hi Archie','Hey!']){
   const greeting=await ask(q);
   assert.equal(greeting.pose,'greeting');
   greetings.add(greeting.text);
  }
  assert.equal(greetings.size,3);
  assert.match((await ask(es?'Buenas tardes':'Good afternoon')).text,/Buenas tardes|Good afternoon/);
  assert.match((await ask(es?'Mucho gusto':'Nice to meet you')).text,/gusto es mío|meet you too/);
  assert.match((await ask(es?'¿Podemos charlar?':'Can we just chat?')).text,/hablar|on your mind/);
  assert.match((await ask(es?'No lo sé':'You pick')).text,/se fijó|noticed today/);
 }
});

test('Plain Spanish, a language switch and questions about being AI work on the English page',async()=>{
 const ask=conversation();
 for(const q of ['Hola Archie, que eres tu','sentido de la vida','no lo sé','tienes sentimientos']){
  assert.equal((await ask(q)).lang,'es',q);
 }
 assert.match((await ask('Do you have feelings?')).text,/don’t experience feelings/);
 assert.match((await ask('Hey Archie, what exactly are you?')).text,/AI Activist/);
 assert.match((await ask('Tell me more')).text,/original page/);
});

test('Archie cheers on Mount Vernon without pretending to have lived there or endorsing its police',async()=>{
 for(const [q,lang] of [
  ['do you like mount vernon?','en'],['Hey Archie, do you love Mt. Vernon, NY?','en'],
  ['te gusta Mount Vernon','es'],['¿Le gusta la ciudad de Mount Vernon?','es']
 ]){
  const ask=conversation(),answer=await ask(q);
  assert.equal(answer.lang,lang,q);
  assert.match(answer.text,lang==='es'?/^¡Sí!.*Mount Vernon.*vecinos/:/^Yes!.*Mount Vernon.*neighbors/);
  assert.match((await ask(lang==='es'?'¿Por qué?':'Why?')).text,/public meeting|reunión pública/);
 }
 const police=await conversation()('Do you like Mount Vernon police? Show CC-2026-020');
 assert.match(police.text,/020\.pdf/);
 assert.doesNotMatch(police.text,/rooting/);
});

test('Small talk cannot replace complaints, private-data refusals or emergency responses',async()=>{
 const ask=conversation();
 await ask('What is the purpose of life?');
 const record=await ask('Hey Archie, what are you able to tell me about CC-2026-020?');
 assert.match(record.text,/020\.pdf/);
 assert.match((await ask('What happened next?')).text,/020\.pdf/);
 assert.doesNotMatch((await ask('What are you?')).text,/glasses/);
 assert.equal((await ask('What are you doing with my home address?')).kind,'privacy');
 assert.match((await ask('Can we talk? I need an ambulance.')).text,/911/);
});

test('A named DA announcement stays separate from complaint records and filed indictments',async()=>{
 for(const es of [false,true]){
  const ask=conversation(es);
  const a=await ask(es?'¿Dónde está la acusación de Kyren Braunskill?':'Show me Kyren Braunskill’s indictment');
  assert.ok(a.text.includes((es?'/es':'')+'/records-room/#kyren-braunskill'));
  assert.match(a.text,es?/se declaró inocente/:/pleaded not guilty/);
  assert.doesNotMatch(a.text,/\.pdf|CC-2026-|Stewart|Lackard/);
  const r=await ask('CC-2026-051');
  assert.match(r.text,/051\.pdf/);
  assert.doesNotMatch(r.text,/Suffolk|kyren-braunskill/);
 }
});
