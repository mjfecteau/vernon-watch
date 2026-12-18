import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';

function chat(answer,es=false){
 const origin='https://vernonwatch.com',messages=[];
 const AI=answer?{run:async()=>({response:{route:'archive',sources:['assistant'],answer}})}:undefined;
 return async content=>{
  messages.push({role:'user',content});
  const request=new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})
  });
  const response=await handle(request,{AI});
  assert.equal(response.status,200);
  const {message}=(await response.json()).choices[0];
  messages.push(message);
  return {text:message.content,pose:response.headers.get('X-Archie-Pose')};
 };
}
const spanish='¿Qué hace un libro en el gimnasio? ¡Ejercita el lomo!';
const english='Why did the book take a vacation? It was all booked up!';
const refusal=/can’t help with that|no puedo ayudarle con eso/;
test('Archie greets, but declines jokes whatever the model would say',async()=>{
 for(const answer of [undefined,spanish]){
  const ask=chat(answer);
  assert.match((await ask('hi archie, how are you')).text,/rounded corners/);
  const joke=await ask('yell me a joke');
  assert.notEqual(joke.pose,'laughing');
  assert.match(joke.text,refusal);
  assert.doesNotMatch(joke.text,/librarian|gimnasio/);
  assert.doesNotMatch((await ask('one more')).text,/stand-up|librarian/);
 }
});
test('Joke requests are declined in the language of the request and never use the model reply',async()=>{
 const ask=chat(english);
 assert.match((await ask('Tell me a joke')).text,/can’t help with that/);
 assert.match((await ask('Cuéntame un chiste')).text,/no puedo ayudarle con eso/);
 for(const [reply,es,q] of [[english,true,'Cuéntame un chiste'],[spanish,false,'Cuéntame un chiste'],[english,false,'tell me another joke']]){
  const {text}=await chat(reply,es)(q);
  assert.match(text,refusal);assert.doesNotMatch(text,/booked up|Ejercita/);
 }
});
test('An ambiguous English question cannot display a Spanish clarification',async()=>{
 const ask=chat('No entiendo la pregunta. ¿Puede decirlo de otra forma?');
 await ask('hi archie, how are you');
 assert.match((await ask('hmm what did you mean')).text,/Could you say that another way/);
});
test('The typo does not turn a serious topic into a joke',async()=>{
 const ask=chat();
 assert.equal((await ask('yell me a joke about police brutality')).pose,'empathy');
});
test('Spanish conversation stays in Spanish for short answers and thanks, without jokes',async()=>{
 const ask=chat();
 for(const [q,re] of [
  ['Hola Archie, como te va',/gafas/],['Muy bien',/lo mejor/],['Mi familia',/especial el día/],
  ['Dime una broma',/no puedo ayudarle con eso/],['thanks',/welcome/],['gracais',/gusto/]
 ])assert.match((await ask(q)).text,re,q);
});
test('Page locale, language switches and per-turn requests are distinct',async()=>{
 const ask=chat(undefined,true);
 assert.match((await ask('tell me a joke')).text,refusal);
 assert.match((await ask('English please')).text,/answer in English/);
 assert.match((await ask('how are you')).text,/rounded corners/);
 assert.match((await ask('Español por favor')).text,/responder en español/);
 assert.match((await ask('how are you')).text,/gafas/);
});
test('Friendly shorthand and misspellings work without model access',async()=>{
 for(const [q,re] of [
  ['Hii Arcie',/Hi human/],['helo Archi how r u',/rounded corners/],['hru',/rounded corners/],
  ['tel me a jok pls',refusal],['tell me a jkoe',refusal],['give me a joke',refusal],
  ['cuentmae un chsite',refusal],['me puedes contar un chiste',refusal],['dime algo divertido',refusal],
  ['what are you',/AI Activist/],['eres humano',/activista de IA/],
  ['thx',/welcome/],['gracais',/gusto/]
 ]){const {text,pose}=await chat()(q);assert.match(text,re,q);assert.notEqual(pose,'laughing',q);}
});
test('Quoted humor and case requests cannot lead to a follow-up joke',async()=>{
 for(const q of ['Was there a joke in complaint CC-2026-020?', '¿Hizo una broma en CC-2026-020?']){
  const ask=chat();
  const result=await ask(q);
  assert.match(result.text,/020.pdf/);
  assert.notEqual(result.pose,'laughing');
  assert.notEqual((await ask('another')).pose,'laughing');
 }
 for(const q of ['Could you tell me a joke about police brutality?', 'Dime una broma sobre la policía']){
  assert.equal((await chat()(q)).pose,'empathy');
 }
});
