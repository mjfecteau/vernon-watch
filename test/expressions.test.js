import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';
async function pose(content,es=false){
 const origin='https://mvpdrecords.example';
 const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content}]})}),{});
 assert.equal(r.status,200);
 return [r.headers.get('X-Archie-Pose'),(await r.json()).choices[0].message.content];
}
test('A direct hello always uses the requested greeting',async()=>{
 for(const [q,es,text] of [['hi',false,'Hi human, I’m Archie!'],['Hello, Archie!',false,'Hi human, I’m Archie!'],['Hola',true,'¡Hola, humano! Soy Archie.']]){
  const [p,a]=await pose(q,es);assert.equal(p,'greeting');assert.ok(a.startsWith(text));
 }
});
test('Sadness, grief and worry have appropriate reactions in both languages',async()=>{
 for(const q of ['Hi, I am sad','I’m feeling very sad','This is so sad','My mother died','😢','Hola, estoy triste','Qué triste','Mi padre falleció','Me siento triste'])assert.equal((await pose(q))[0],'sad',q);
 for(const q of ['I’m scared','Estoy preocupado'])assert.equal((await pose(q))[0],'empathy',q);
 for(const q of ['I am not sad','No estoy triste','"I am sad"','How do I file a complaint?','Tell me a joke'])assert.notEqual((await pose(q))[0],'sad',q);
});
test('A sad comment cannot erase a real record, a hello never hides emergency routing',async()=>{
 for(const q of ['This is sad. Show CC-2026-020','Qué triste. Muéstrame CC-2026-020.']){
  const [p,a]=await pose(q);assert.equal(p,'sad');assert.match(a,/020\.pdf/);
 }
 assert.match((await pose('Hi, what should I do if it is an emergency?'))[1],/911/);
});
test('A complaint gets a concerned expression, a case search keeps its results',async()=>{
 for (const [prompt,es] of [['i have a complaint',false],['Tengo una queja',true],['How do I file a complaint?',false],['¿Cómo puedo presentar una queja?',true]]){
  const [state,answer]=await pose(prompt,es);
  assert.equal(state,'empathy',prompt);
  assert.match(answer,/guide\/#complaints|mountvernonny|cmvny|914-665/);
 }
 const [state,answer]=await pose('Open CC-2026-023D');
 assert.notEqual(state,'empathy');assert.match(answer,/023D\.pdf/);
});
