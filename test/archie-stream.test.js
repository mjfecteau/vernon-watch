import test from 'node:test';
import assert from 'node:assert/strict';
import {historyFor,readAnswer} from '../site/archie-stream.js';
import {handle} from '../site/_worker.js';

function response(input,open=false,close=()=>{}){
 const bytes=new TextEncoder().encode(input);
 return new Response(new ReadableStream({
  start(controller){
   for(let i=0;i<bytes.length;i+=3)controller.enqueue(bytes.slice(i,i+3));
   if(!open)controller.close();
  },cancel:close
 }),{headers:{'Content-Type':'text/event-stream;charset=UTF-8'}});
}
const frame=obj=>'data: '+JSON.stringify(obj)+'\r\n\r\n';
const text=value=>frame({choices:[{delta:{content:value}}]});
const done='data: [DONE]\n\n';
async function read(res,updates=[]){
 const result=[];
 for await(const part of readAnswer(res,new AbortController().signal,x=>updates.push(x)))result.push(part);
 return result;
}
test('Archie browser decodes fragmented UTF-8, status and verified content only',async()=>{
 const updates=[];
 assert.deepEqual(await read(response(': heartbeat\n\n'+frame({progress:'searching'})+
  frame({choices:[{delta:{reasoning:'internal'}}]})+frame({meta:{lang:'es'}})+text('¿Qué')+text(' pasó?')+
  done+text('duplicate')),updates),['¿Qué',' pasó?']);
 assert.deepEqual(updates,[{progress:'searching'},{meta:{lang:'es'}}]);
 assert.deepEqual(await read(Response.json({choices:[{message:{content:'Ready'}}]})),['Ready']);
});
test('Archie streams long answers with the original words, paragraphs and citations intact',async()=>{
 const origin='https://vernonwatch.com';
 for(const [prefix,question,citation] of [
  ['', 'who has the most complaints?', 'Final notice, p. 1'],
  ['es/', '¿Quién tiene más quejas?', 'Aviso final, pág. 1']
 ]){
  const ask=stream=>handle(new Request(origin+'/records-ai/'+prefix+'chat/completions',{
   method:'POST',
   headers:{Origin:origin,'Content-Type':'application/json','X-Archie-Stream':'1','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages:[{role:'user',content:question}],stream,archieStream:stream})
  }),{});
  const plain=(await (await ask(false)).json()).choices[0].message.content;
  assert.ok(plain.includes(citation));
  const parts=await read(await ask(true));
  assert.ok(parts.length>1);
  assert.equal(parts.join(''),plain);
 }
});
test('Interrupted and empty replies cannot finish as complete',async()=>{
 for(const bad of [text('partial'),text('partial')+frame({error:'failure'})+done,done,text(' ')+done,
  text('a'.repeat(65537))+done,'data: {\n\n'+done]){
  await assert.rejects(read(response(bad)));
 }
});
test('Stop cancels a blocked reader immediately',async()=>{
 const ac=new AbortController();
 let cancelled=false;
 const parts=readAnswer(response(text('part'),true,()=>{cancelled=true}),ac.signal,()=>{});
 assert.equal((await parts.next()).value,'part');
 const reading=parts.next();
 ac.abort();
 await assert.rejects(reading,{name:'AbortError'});
 assert(cancelled);
});
test('Bounded history drops interrupted exchanges and resets after sensitive content',()=>{
 const pair=(i,state={})=>[{role:'user',content:'q'+i},{role:'assistant',content:'a'.repeat(1200),...state}];
 const prior=Array.from({length:53},(_,i)=>pair(i)).flat();
 const rows=historyFor(prior);
 assert.equal(rows.length,18);
 assert.equal(rows[0].content,'q44');
 assert.equal(rows[1].content.length,900);
 assert.equal(prior[1].content.length,1200);
 assert.deepEqual(historyFor([...prior,...pair(54,{boundary:true}),...pair(55),...pair(56,{incomplete:true})]),historyFor(pair(55)));
});
