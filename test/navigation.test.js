import {readFileSync} from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';
const origin='https://records.example';
const documents=JSON.parse(readFileSync('site/catalog.json')).documents;
async function ask(q){
 const r=await handle(new Request(origin+'/records-ai/chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{});
 return {route:r.headers.get('X-Records-Result'),text:(await r.json()).choices[0].message.content};
}
test('Home banner no longer requires coverage counters',()=>{
 const home=readFileSync('site/index.html','utf8');
 assert.doesNotMatch(home+readFileSync('site/app.js','utf8'),/doc-count|page-count|file-count|class="stats"/);
 assert.doesNotMatch(home,/saved-records|id="library-count"|#saved|ocr-coverage|#method/);
 assert.match(home,/id="officer-form"/);
});
test('Case years come from valid references with the original files preserved',()=>{
 assert.equal(documents.length,350);
 assert.deepEqual(documents.find(d=>d.id==='0d4126ab127299de11b6').caseIds,['93-2011-29']);
 assert.deepEqual([...new Set(documents.flatMap(d=>d.caseIds).map(c=>Number(c.split('-')[1])))].sort(),Array.from({length:15},(_,i)=>2010+i));
});
test('Direct file and page lookup is independent of generative AI',async()=>{
 for(const q of ['93-2011-29','93-2011-029','93–2011–029','Show me the complaint file for 93-2011-029','Open page 3 of 93-2011-029','CC-2017-2','CC-2023-MV-5805']){
  const {text,route}=await ask(q);
  assert.equal(route,'catalog');
  if(q.includes('2011'))assert.ok(text.includes('#record-0d4126ab127299de11b6-'+(q.includes('page 3')?'3':'1')+')'));
 }
});
test('Invalid references do not inherit other cases or page links',async()=>{
 for(const q of ['93-2093-2011','93-2011-MV-29','99-2023-5805','CC-2093-MV-5805','Show me the complaint file for 93-2093-2011']){
  const {text,route}=await ask(q);
  assert.equal(route,'unverified');assert.doesNotMatch(text,/#record-/);
 }
});
test('Filing guidance and complaint records are separate',async()=>{
 for(const q of ['How do I file a complaint?','How do I file a complaint about 93-2011-29?','How do I check the status of a complaint?']){
  assert.equal((await ask(q)).route,'resident-guide');
 }
});
test('Compound surnames work in both orders and queries about two people decline a combined count',async()=>{
 const roster=JSON.parse(readFileSync('catalog-counts.json')).names;
 for(const p of roster.filter(p=>/[-'’]/.test(p.name))){
  const a=p.name.split(' ');
  for(const name of [p.name,[a.at(-1),...a.slice(0,-1)].join(', ')]){
   const {text}=await ask('How many documents name '+name+' as the subject officer?');
   assert.ok(text.includes('**'+p.name+'**')&&text.includes('5,183 transcripts'));
  }
 }
 assert.doesNotMatch((await ask('How many documents name '+roster[0].name+' and '+roster[1].name+' as subjects?')).text,/mentions\*\*|#record-/);
});

test('Shared PDF results display the original reference that matched the name',async()=>{
 const {text}=await ask('Records on Dante Barrera');
 assert.match(text,/Barrera, Dante/);
 assert.doesNotMatch(text,/Keeney, Justin/);
});
