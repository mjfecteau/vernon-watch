import {readFileSync,readdirSync} from 'node:fs';
import {tokens,stem,bucket} from './src/terms.js';
import {handle} from './site/_worker.js';
import assert from 'node:assert/strict';
const read=f=>JSON.parse(readFileSync(f)), {documents:ds,metadata:m}=read('site/catalog.json'),rows=read('site/corpus.json'), roster=read("catalog-counts.json").names;
const corpus=new Map(rows.map(r=>[r.id,r.pages])), docs=new Map(ds.map(r=>[r.id,r])), files=new Set(),expected=new Map(),post=new Map(),cases=new Map(),future=[],pad=new Set();
let pages=0,refs=0,review=0,links=0;
assert.equal(corpus.size,rows.length);assert.equal(docs.size,ds.length);assert.equal(ds.length,corpus.size);
for(const [i,d] of ds.entries()){
 const ps=corpus.get(d.id);
 assert.equal(ps.length,d.pages);assert.equal(d.aliases,d.references.length);
 assert.equal(d.searchablePages,ps.filter(p=>p.text?.trim()).length);
 assert.equal(d.reviewPages,d.pages-d.searchablePages);
 for(const ref of d.references){
  assert.equal(new URL(ref.url).origin,'https://drive.google.com');assert.ok(ref.url.includes(ref.sourceId));
  files.add(ref.sourceId);refs++;
 }
 for(const c of d.caseIds){
  if(Number(c.split('-')[1])>2026)future.push(c);
  if(!cases.has(c))cases.set(c,[]);
  cases.get(c).push(d.id);
 }
 for(const [k,p] of ps.entries()){
  pages++;assert.equal(p.page,k+1);assert.ok(!p.retrieval_only&&!p.do_not_train);
  if(!p.text?.trim()){review++;continue}
  const code=i*256+p.page;
  expected.set(code,p.text);
  const tally=new Map();
  for(const word of tokens(p.text).filter(t=>t.length>=3&&t.length<=44)){
   const key=stem(word);tally.set(key,(tally.get(key)||0)+1);
  }
  for(const [key,n] of tally){
   if(!post.has(key))post.set(key,[]);
   post.get(key).push(code*8+Math.min(n,7));
  }
  for(const hit of p.text.matchAll(/\b(93|CC|IA|UOF)-(\d{4})-(0\d+)\b/ig)){
   const [raw,prefix,y,n]=hit;
   if(d.caseIds.includes(prefix.toUpperCase()+'-'+y+'-'+Number(n)))pad.add(raw.toUpperCase());
  }
 }
}
for(const p of roster)for(const [id,page] of p.links){assert.ok(page>=1&&page<=docs.get(id).pages);links++}
assert.deepEqual([docs.size,refs,pages,expected.size,review],[m.documents,m.sourceFiles,m.pages,m.searchablePages,m.reviewPages]);
const data={pdfs:ds.length,refs,sourceIds:files.size,pages,searchable:expected.size,review,rosterLinks:links,words:post.size,groups:0,shards:0,postings:0};
for(const f of readdirSync('site/records-index')){
 const a=read('site/records-index/'+f);
 if(f[0]==='p'){
  data.groups++;
  for(const [key,v] of Object.entries(a)){
   assert.equal(f,'p'+(Number(key)>>5)+'.json');assert.ok(v===expected.get(+key));expected.delete(+key);
  }
 }else if(f[0]==='w'){
  data.shards++;
  for(const [key,v] of Object.entries(a)){
   assert.equal(f,'w'+bucket(key)+'.json');assert.deepEqual(v,post.get(key));data.postings+=v.length;post.delete(key);
  }
 }else assert.fail('unknown index type');
}
assert.equal(post.size,0);assert.equal(expected.size,0);
console.log(JSON.stringify({integrity:data,future}));
const origin='https://records.example',ASSETS={fetch:async r=>new Response(readFileSync('site'+new URL(r.url).pathname))};
async function ask(q){
 const r=await handle(new Request(origin+'/records-ai/chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{ASSETS});
 assert.equal(r.status,200);
 const text=(await r.json()).choices[0].message.content;
 const ids=[...text.matchAll(/#record-([0-9a-f]{20})-(\d+)/g)].map(([,id,p])=>{assert.ok(docs.has(id)&&+p>=1&&+p<=docs.get(id).pages);return id});
 return {text,ids,route:r.headers.get('X-Records-Result')};
}
assert.equal(future.length,0);assert.equal(cases.size,221);assert.equal(pad.size,102);
for(const order of ['forward','reversed']){
 const fail=[];
 for(const [i,p] of roster.entries()){
  const a=p.name.split(' '), name=order==='forward'?p.name:[a.at(-1),...a.slice(0,-1)].join(' ');
  const {text,route}=await ask('How many documents name '+name+' as the subject officer?');
  const numbers=[...text.split('The earlier roster')[0].replaceAll(',','').matchAll(/\*\*(\d+) /g)].map(m=>Number(m[1]));
  if(!text.includes('roster used 5,183')||!text.includes('**'+p.name+'**')||JSON.stringify(numbers)!==JSON.stringify(p.counts))fail.push({i,route});
 }
 console.log(JSON.stringify({order,total:roster.length,failed:fail.length,sample:fail.slice(0,5)}));assert.equal(fail.length,0);
}
for(const mode of ['bare','padded','file','page']){
 const fail=[],ids=mode==='padded'?[...pad]:[...cases.keys()];
 for(const id of ids){
  const expected=cases.get(id.replace(/-0+(\d+)$/,'-$1'));
  const q=mode==='file'?'Show me the complaint file for '+id:mode==='page'?'Open page 1 of '+id:id;
  const r=await ask(q);
  if(!r.ids.length||r.ids.some(x=>!expected.includes(x))||(mode!=='page'&&r.ids.length!==Math.min(expected.length,8)))fail.push([id,r.route]);
 }
 const groups={};for(const [,route] of fail)groups[route]=(groups[route]||0)+1;
 console.log(JSON.stringify({mode,total:ids.length,failed:fail.length,groups,sample:fail.slice(0,4)}));assert.equal(fail.length,0);
}
const civic=['How do I file a complaint?','How do I check the status of a complaint?','How does the complaint process work?','Who is the mayor of Mount Vernon?','How do I request BWC footage through FOIL?','How do I request the audit trail for footage?','What is an Axon external user ID?','What was the DOJ report about?'];
console.log(JSON.stringify({guidance:await Promise.all(civic.map(async q=>(await ask(q)).route))}));
for(const id of ['93-2093-2011','93-2011-029','93-2011-29']){const r=await ask(id);console.log(id,r.route,r.ids.length)}

