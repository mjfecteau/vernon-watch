import test from 'node:test';
import assert from 'node:assert/strict';

const request=()=>new Request('https://vernonwatch.com/news/headlines.json');
test('A malformed saved feed and offline publishers still return usable JSON',async t=>{
 const {handle}=await import('../site/_worker.js?offlineNews');
 t.mock.method(globalThis,'fetch',async()=>{throw Error('offline')});
 const res=await handle(request(),{LOOKUPS:{get:async()=>({items:[null],next:1})}});
 assert.equal(res.status,200);
 const data=await res.json();
 assert.deepEqual(data.items,[]);
 assert.equal(data.available,0);
 assert.equal(data.lastSuccess,null);
 assert.equal(data.sources,3);
});
test('A second news request can finish even if the first refresh is still pending',async t=>{
 const {handle}=await import('../site/_worker.js?overlappingNews');
 let unblock;
 const waiting=new Promise(resolve=>{unblock=resolve});
 let started;
 const ready=new Promise(resolve=>{started=resolve});
 t.mock.method(globalThis,'fetch',async()=>new Response('<rss><channel></channel></rss>'));
 const first=handle(request(),{LOOKUPS:{get:()=>{started();return waiting}}});
 await ready;
 let timer;
 try{
  const second=await Promise.race([handle(request(),{}),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Blocked by the first refresh')),2000)})]);
  assert.equal((await second.json()).available,3);
 }finally{unblock(null);clearTimeout(timer)}
 assert.equal((await first).status,200);
});
