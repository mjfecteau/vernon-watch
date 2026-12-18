import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';
const read=f=>JSON.parse(readFileSync(f));
const hits=read('approved-full-name-hits.json'),roster=read('catalog-counts.json').names;
const catalog=read('site/catalog.json'),corpus=read('site/corpus.json');
const shape=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const origin='https://mvpdrecords.example';
const ask=(path,body,env={})=>handle(new Request(origin+path,{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify(body)}),env);
const lookup=full=>ask('/records-ai/name-matches',{digest:createHash('sha256').update(shape(full)).digest('hex')}).then(r=>r.json());
const question=(q,env={})=>ask('/records-ai/chat/completions',{messages:[{role:'user',content:q}]},env);
test('Only authorized no-text page references accompany the full-name index',()=>{
 assert.equal(hits.length,14);assert.equal(new Set(hits.map(h=>h[0])).size,7);
 assert.equal(new Set(hits.map(h=>h.slice(1).join('-'))).size,13);
 assert.equal(catalog.metadata.searchablePages,5094);
 assert.equal(corpus.flatMap(d=>d.pages).filter(p=>p.text?.trim()).length,5094);
 for(const [i,id,n] of hits){
  assert.ok(roster[i]);assert.ok(!corpus.find(d=>d.id===id).pages[n-1].text?.trim());
 }
 assert(!corpus.some(d=>d.pages.some(p=>p.retrieval_only||p.do_not_train)));
});
test('Full-name results are exact, separately labeled, and go to the catalog only',async()=>{
 for(const i of new Set(hits.map(h=>h[0]))){
  const person=roster[i],name=person.name,parts=name.split(' ');
  const expected=hits.filter(h=>h[0]===i).map(([,id,page])=>({id,page}));
  for(const q of [name,[parts.at(-1),...parts.slice(0,-1)].join(', ')]){
   const data=await lookup(q);
   assert.equal(data.unverified,true);assert.deepEqual(data.pages,expected);
   const r=await question('records on '+q);
   assert.equal(r.headers.get('X-Records-Result'),'name-lookup');
   const answer=(await r.json()).choices[0].message.content;
   assert.match(answer,/Unverified OCR matches/);
   for(const hit of expected)assert(answer.includes('#record-'+hit.id+'-'+hit.page+')'));
   assert.equal(r.headers.get('X-Records-Cache'),null);
  }
  assert.equal((await lookup(parts.at(-1))).pages.length,0);
  const r=await question('How many documents name '+name+' as the subject officer?');
  const count=(await r.json()).choices[0].message.content;
  assert(count.includes('5,183 transcripts'));assert(!count.includes('Unverified OCR'));
 }
});
test('A user can omit personal contact details before the hosted services are called',async()=>{
 let touched=false;
 const r=await question('Please reply to example@example.invalid',{AI:{run(){touched=true},autorag(){touched=true}},LOOKUPS:{get(){touched=true}}});
 assert.equal(r.headers.get('X-Records-Result'),'privacy');assert.equal(touched,false);
});
test('Browser protections apply to HTML, owner routes and public lookup replies',async()=>{
 for(const r of [await handle(new Request(origin+'/'),{ASSETS:{fetch:()=>new Response('page')}}),await handle(new Request(origin+'/admin/'),{}),await question('What records are in this collection?')]){
  assert.match(r.headers.get('content-security-policy'),/script-src 'self'/);
  assert.equal(r.headers.get('Referrer-Policy'),'no-referrer');
  assert.equal(r.headers.get('X-Content-Type-Options'),'nosniff');
  assert.equal(r.headers.get('Cross-Origin-Opener-Policy'),'same-origin');
 }
});
test('Model input is an allowlisted projection, and commentary cannot become an answer',async()=>{
 let keys,opts;
 const r=await question('What does the DOJ report say on page 6?',{ASSETS:{fetch:()=>new Response(readFileSync('site/guide/report-pages.json'))},AI:{run:async (model,body)=>{
   opts=body;keys=Object.keys(JSON.parse(body.messages[1].content));
   return {response:{claims:[],commentary:'The meeting starts at noon.'}};
 }}});
 assert.deepEqual(keys,['collection','scope','priorQuestion','question','exactTitleLookup','matchingFiles','excerpts']);
 assert.equal(opts.tools,undefined);assert.equal(opts.messages.length,2);
 assert.doesNotMatch(await r.text(),/meeting starts/);
});

