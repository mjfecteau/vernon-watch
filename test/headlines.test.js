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

test('Justice Department search results become headlines, for Mount Vernon, New York police only',async t=>{
 const {handle}=await import('../site/_worker.js?releaseSearch');
 const day=n=>String(Math.floor(Date.now()/1000)-n*86400);
 const row=(title,url,body,age)=>({title,url,body,date:day(age)});
 t.mock.method(globalThis,'fetch',async url=>String(url).includes('justice.gov')?new Response(JSON.stringify({results:[
  row('Former Officer Sentenced & Fined ','https://www.justice.gov/usao-sdny/pr/a','<p>a former Mount Vernon&nbsp;Police officer</p>',2),
  row('Iowa case','https://www.justice.gov/usao-ndia/pr/b','<p>Mount Vernon Police</p>',3),
  row('Unrelated fraud','https://www.justice.gov/usao-sdny/pr/c','<p>a Mount Vernon man</p>',4),
  row('Old case','https://www.justice.gov/usao-sdny/pr/d','<p>Mount Vernon Police</p>',400)]})):new Response('<rss><channel></channel></rss>'));
 const data=await (await handle(request(),{})).json();
 assert.equal(data.available,3);
 assert.deepEqual(data.items.map(r=>r.title),['Former Officer Sentenced & Fined']);
});

test('Publisher requests use a redirect mode Cloudflare accepts',async t=>{
 const {handle}=await import('../site/_worker.js?redirectMode');
 const modes=[];
 t.mock.method(globalThis,'fetch',async(url,init)=>{modes.push(init.redirect);return new Response('<rss><channel></channel></rss>')});
 await handle(request(),{});
 assert.equal(modes.length,3);
 assert(modes.every(m=>m==='manual'));
});

test('The general City feed contributes police headlines only',async t=>{
 const {handle}=await import('../site/_worker.js?cityFeed');
 const when=new Date(Date.now()-86400000).toUTCString();
 const item=(title,id)=>'<item><title>'+title+'</title><link>https://www.mountvernonny.gov/CivicAlerts.aspx?aid='+id+'</link><pubDate>'+when+'</pubDate><description>police</description></item>';
 t.mock.method(globalThis,'fetch',async url=>new Response('<rss><channel>'+(String(url).includes('All-newsflash')?item('Six Police Officers Graduate',1)+item('Sanitation schedule',2):'')+'</channel></rss>'));
 const data=await (await handle(request(),{})).json();
 assert.deepEqual(data.items.map(r=>r.title),['Six Police Officers Graduate']);
});
