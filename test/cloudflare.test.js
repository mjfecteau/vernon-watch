import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const origin='https://mvpdrecords.example';
const assets={fetch:async request=>{
 const path=new URL(request.url).pathname;
 if(path!=='/guide/report-pages.json')assert.match(path,/^\/records-index\/[pw]\d+\.json$/);
 return new Response(readFileSync('site'+path));
}};
async function run(inputs,reply,options={}){
 let input,model;
 const r=await handle(new Request(origin+'/records-ai/chat/completions',{method:'POST',headers:{
  Origin:options.origin||origin,'Content-Type':'application/json','CF-Connecting-IP':options.ip||crypto.randomUUID()
 },body:JSON.stringify({stream:!!options.stream,messages:inputs.map(content=>({role:'user',content}))})}),
 {ASSETS:assets,LOOKUPS:options.kv,AI:{autorag:options.autorag,run:async(name,body)=>{
  model=name;
  input=JSON.parse(body.messages.at(-1).content);
  if(reply instanceof Error)throw reply;
  return {choices:[{message:{content:JSON.stringify(reply)}}]};
 }}});
 const body=await r.text();
 const content=r.ok&&!options.stream?JSON.parse(body).choices[0].message.content:body;
 return {r,content,input,model};
}
const lookup={kind:'lookup',answer:'One matching file.',sources:[]};
test('Cloudflare chat module is installed and both legacy scripts and binding are absent',()=>{
 for(const p of ['assistant.js','assistant-transport.js'])assert.equal(existsSync('site/'+p),false);
 assert.match(readFileSync('site/cloudflare-chat.js','utf8'),/search-snippet.chat.es.js/);
 assert.doesNotMatch(readFileSync('wrangler.toml','utf8')+readFileSync('site/_worker.js','utf8'),/mvpdwatch|BROKER|api\/worker/i);
});
test('prior chat requests cannot reach any service',async()=>{
 for(const path of ['bootstrap','session','messages','jobs/example']){
  const r=await handle(new Request(origin+'/api/assistant/'+path),{});
  assert.equal(r.status,410);
 }
});
test('surname resolves to one original and links to the public viewer',async()=>{
 const {content,model,input}=await run(['detz'],lookup);
 assert.equal(input,undefined);
 assert.equal(model,undefined);
 assert.match(content,/1 matching PDF/);
 assert.equal(content.match(/Original PDF/g).length,1);
 assert.match(content,/36 pages/);
 assert.match(content,/\/#record-[a-f0-9]{20}-1/);
});
test('title lookup recognizes a reference with punctuation and a full name',async()=>{
 for(const q of ['CC-2023-MV-5805','Joseph Detz']){
  const {input,content}=await run([q],lookup);
  assert.equal(input,undefined);
  assert.match(content,/1 matching PDF/);
 }
});
test('follow-up receives only the requested page and duplicate refs collapse',async()=>{
 const {input,content}=await run(['detz','What does the first page of that file say?'],{answer:'Page summary',kind:'records',sources:[1,1,2,888]});
 assert.equal(input.excerpts.length,1);
 assert.equal(input.excerpts[0].page,1);
 assert.ok(input.excerpts[0].text.length>100);
 assert.equal(content.match(/Original PDF/g).length,1);
 assert.match(content,/Page 1/);
});
test('topic search uses public OCR and no fabricated links',async()=>{
 const {input,content}=await run(['Which files mention vehicle pursuits?'],{kind:'records',sources:[1],answer:'Summary. [external](https://example.invalid)'});
 assert.equal(input,undefined); assert.match(content,/matching pages/);
 assert.doesNotMatch(content,/example.invalid/);
 assert.match(content,/Original PDF/);
});
test('no source cards on refusal or unverifiable model sources',async()=>{
 for(const reply of [{kind:'unknown',answer:'No.',sources:[1]},{kind:'records',answer:'Some claim.',sources:[9000]}]){
  const {content}=await run(['fire department complaints'],reply);
  assert.doesNotMatch(content,/Original PDF|Some claim/);
 }
});
test('chat component receives a complete SSE event and terminator',async()=>{
 const {content,r}=await run(['detz'],lookup,{stream:true});
 assert.match(r.headers.get('Content-Type'),/text\/event-stream/);
 assert.match(content,/^data: {"choices":\[/);
 assert.ok(content.endsWith('data: [DONE]\n\n'));
});
test('no model fallback or leaked exceptions on unavailability',async()=>{
 const {content,r}=await run(['vehicle pursuit'],Error('failure details'));
 assert.equal(r.headers.get('X-Records-Result'),'unavailable');
 assert.doesNotMatch(content,/failure details/);
 assert.match(content,/Cloudflare AI is temporarily unavailable/);
});
test('empty or excessive messages rejected before inference',async()=>{
 for(const input of ['','a'.repeat(1201)]){
  const {r,model}=await run([input],lookup);
  assert.equal(r.status,400);
  assert.equal(model,undefined);
 }
});
test('chat calls require the records page origin',async()=>{
 assert.equal((await run(['detz'],lookup,{origin:'https://unrelated.example'})).r.status,403);
});
test('Model budget is enforced separately from verified answers in a conversation',async()=>{
 const ip=crypto.randomUUID();
 const input=['How many complaints do you have?'];
 for(let i=0;i<3;i++)assert.ok((await run(input,lookup,{ip})).model);
 const fallback=await run(input,lookup,{ip});
 assert.match(fallback.content,/410 entries/);
 assert.equal(fallback.model,undefined);
 assert.ok(Number(fallback.r.headers.get('Retry-After'))>0);
 const outside=await run(['Could you give me a quick introduction to France?'],lookup,{ip});
 assert.match(outside.content,/I can only answer from the complaint records|rather than general topics outside the site/);
 assert.equal(outside.model,undefined);
 const turn=['What are my rights?','How many complaints were substantiated?'];
 for(const [q,rx] of [['How many complaints were substantiated?',/CC 2023-37/],['What are my rights?',/Freedom of Information Law/],['¿Cuáles son mis derechos?',/Libertad de Información/],['¿Cuántas quejas se comprobaron?',/2023-06/],['detz',/Original PDF/],['What did DOJ find?',/2024/]]){
  turn.push(q);
  const a=await run(turn,lookup,{ip,stream:true});
  assert.match(a.content,rx,q);assert.equal(a.model,undefined);
 }
});
test('Local lookups remain bounded and leave the model budget available',async()=>{
 const ip=crypto.randomUUID();
 for(let i=0;i<39;i++)assert.match((await run(['detz'],lookup,{ip})).content,/Original PDF/);
 assert.ok((await run(['How many complaints do you have?'],lookup,{ip})).model);
 const next=await run(['¿Cuántas quejas hay?'],lookup,{ip});
 assert.equal(next.r.headers.get('X-Records-Result'),'rate-limit');
 assert.match(next.content,/biblioteca/);assert.equal(next.model,undefined);
});
test('Archive complaint questions tolerate punctuation and spelling without inventing a total',async()=>{
 const docs=JSON.parse(readFileSync('site/catalog.json')).documents.filter(d=>d.caseIds.some(c=>c.startsWith('CC-')));
 const ids=new Set(docs.flatMap(d=>d.caseIds.filter(c=>c.startsWith('CC-'))));
 for(const q of ['how. many complants do you contiain','how. many complants do you contain','how. many complants do you contiain?', 'How many complaints do you have?', 'How many civilian complaints are there in this library?', 'What is the total number of complaints?', '¿Cuántas quejas tienen?', 'Cuantas quejas civiles hay en el archivo?']){
  const {content,model}=await run([q],lookup);
  assert.match(content,/410 (entries|entradas)/);assert.match(content,/library/);assert.ok(model?.startsWith('@cf/'),q);assert.match(content,/410 (entries|entradas)/);
 }
 for(const q of ['How many complaints against Officer Garcia?', 'How many complaints were substantiated?', 'How many complaints were filed in 2015?', '¿Cuántas quejas contra García?', 'How many force complaints?', 'How many complaints about Detz?']){
  const {content}=await run([q],lookup);assert.doesNotMatch(content,/case numbers labeled CC|prefijo CC/);
 }
});

const row=(filename,text)=>({filename,content:[{text,type:'text'}]});
const mockSearch=handler=>({autorag:name=>({search:async options=>handler(name,options)})});
const reply={kind:'records',answer:'Page summary.',sources:[1]};
test('Cloudflare AI Search validates page and source and removes the reference header',async()=>{
 const key='c890166677a8aa6267a0-p001.txt';
 let call;
 const s=mockSearch((name,opts)=>{
  call={name,opts};
  return {data:[
   row('c890166677a8aa6267a0-p002.txt','off-page'),
   row('c890166677a8aa6267a0-p001.pdf','wrong source'),
   row('00000000000000000000-p001.txt','unknown source'),
   row(key,'MVPD Records | filename | Page 1 of 36\nCase references in this file: tests\nhttps://mvpdrecords.com/#record-c890166677a8aa6267a0-1\n\nsample page contents'),
   row(key,'duplicate')
  ]};
 });
 const {input,content,r}=await run(['detz','What does the first page of that file say?'],reply,s);
 assert.equal(call.name,'mvpd-records');
 assert.deepEqual(call.opts.filters,{type:'eq',key:'filename',value:key});
 assert.equal(r.headers.get('X-Records-Search'),'cloudflare-ai-search');
 assert.deepEqual(input.excerpts.map(x=>x.text),['sample page contents']);
 assert.match(content,/Original PDF/);
 assert.match(content,/#record-c890166677a8aa6267a0-1/);
});
test('topic matches use Cloudflare scans with OCR warning and safe source links',async()=>{
 const s=mockSearch(()=>({data:[
  row('ed8d46d9eafb273f6c20-p016.pdf','<!-- page 1 -->\nThe department opened the record for review the same day.'),
  row('ed8d46d9eafb273f6c20-p099.pdf','outside document'),
  row('ed8d46d9eafb273f6c20-p016.pdf','duplicate')
 ]}));
 const quote='The department opened the record for review the same day.';
 const {input,content,r}=await run(['vehicle pursuit'],{claims:[{source:1,quote,text:quote}]},s);
 assert.equal(r.headers.get('X-Records-Search'),'cloudflare-ai-search');
 assert.equal(input.excerpts[0].page,16);
 assert.equal(input.excerpts[0].scan,true);
 assert.ok(input.excerpts.length<=6);
 assert.doesNotMatch(JSON.stringify(input),/duplicate|outside document|<!-- page/);
 assert.match(content,/#record-ed8d46d9eafb273f6c20-16/);
 assert.match(content,/Cloudflare read this scan with OCR/);
});
test('unreadable scans and unavailable AI Search cannot displace library evidence',async()=>{
 for(const s of [mockSearch(()=>({data:[row('ed8d46d9eafb273f6c20-p016.pdf','<!-- page 1 -->\nX3')] })),mockSearch(()=>{throw Error('private error')})]){
  const {input,r,content}=await run(['vehicle pursuit'],reply,s);
  assert.equal(r.headers.get('X-Records-Search'),'library');
  assert.ok(input.excerpts.some(x=>/pursuit/i.test(x.text)));
  assert.doesNotMatch(content,/private error|X3/);
 }
});
test('exact catalog matches retain a single reference without another search',async()=>{
 let called=false;
 const {r,content}=await run(['detz'],lookup,mockSearch(()=>{called=true;return {data:[]}}));
 assert.equal(called,false);assert.equal(r.headers.get('X-Records-Search'),'catalog');
 assert.equal(content.match(/Original PDF/g).length,1);
});

test('an exact page stays accessible when the model cannot verify an answer',async()=>{
 const s=mockSearch(()=>({data:[row('32f6fabc4868cb49908f-p010.pdf','Form instructions for the reader with no evidence about the question.')] }));
 const {content,r}=await run(['What does page 10 of 93-2021-97 say?'],{kind:'unknown',answer:'',sources:[]},s);
 assert.equal(r.headers.get('X-Records-Search'),'cloudflare-ai-search');
 assert.match(content,/couldn’t verify/);
 assert.match(content,/Cloudflare OCR/);
 assert.match(content,/#record-32f6fabc4868cb49908f-10/);
});
test('a scan containing repeated noise should direct the reader to the PDF',async()=>{
 const s=mockSearch(()=>({data:[row('32f6fabc4868cb49908f-p010.pdf','noise '.repeat(300))]}));
 const {content,r,model}=await run(['What does page 10 of 93-2021-97 say?'],reply,s);
 assert.equal(r.headers.get('X-Records-Result'),'visual-review');
 assert.equal(model,undefined);
 assert.match(content,/#record-32f6fabc4868cb49908f-10/);
});

test('a precise case number remains authoritative in a longer document question',async()=>{
 let method;
 const s=mockSearch((name,opts)=>{
  method=opts;
  return {data:[row('32f6fabc4868cb49908f-p010.pdf','Form instructions for the reader with no evidence about the question.')]};
 });
 const {input,content}=await run(['What type of document is page 10 of 93-2021-97?'],{kind:'unknown',answer:'',sources:[]},s);
 assert.equal(method.filters.value,'32f6fabc4868cb49908f-p010.pdf');
 assert.equal(input.matchingFiles,1);
 assert.match(content,/#record-32f6fabc4868cb49908f-10/);
});

import {validateClaim} from '../src/evidence.js';
test('Check actual sentence, correct page, quantity, recommendation and denial',()=>{
 const quote='The investigator recommended a forfeiture of 12 hours.';
 const row={source:1,quote,text:quote};
 const page={page:2,text:quote};
 assert.ok(validateClaim(row,[page]));
 for(const bad of [{quote:quote.replace('12','18')},{text:'The investigator recommended a forfeiture of 18 hours.'},{text:'The officer lost 12 hours.'},{source:2}]){
  assert.equal(validateClaim({...row,...bad},[page]),null);
 }
 assert.equal(validateClaim(row,[{...page,physical:'Different page.'}]),null);
 const sentence='The allegation was not sustained.';
 assert.equal(validateClaim({source:1,quote:sentence,text:'The allegation was sustained.'},[{page:2,text:sentence}]),null);
});
test('Six officer count intents use the separately labeled 5,183-transcript roster',async()=>{
 for(const [q,term] of [
 ['How many documents name Jonathan Garcia as the subject officer?','7 documents'],
 ['How many times is Jonathan Garcia mentioned in the records?','31 mentions'],
 ['How many distinct cases name Jonathan Garcia as the subject officer?','5 cases'],
 ['How many documents name Jorge Monge as the subject officer?','9 documents'],
 ['How many documents name Curtis Subryan as the subject officer?','7 documents'],
 ['How many documents name Gregory Addison as the subject officer?','6 documents']
 ]){
  const {content,model}=await run([q]);
  assert.ok(content.includes(term),q+' — '+content.slice(0,120));
  assert.match(content,/roster used 5,183 transcripts/);assert.equal(model,undefined);
 }
});
test('Suspect counts and unknown cases cannot inherit roster counts',async()=>{
 for(const q of ['How many substantiated complaints against Jonathan Garcia?','How many officers never received discipline?','How many complaints are in this library?','How many documents name Garcia as a subject?','How many cases are there against Jonathan Garcia in 93-2099-999?']){
  const {content}=await run([q]);
  assert.doesNotMatch(content,/31 mentions|350 distinct|1,170 distinct|Original PDF/);
 }
});
test('Surname clarification offers real files with choices',async()=>{
 const {content,r}=await run(['Complaints about Officer Garcia']);
 assert.equal(r.headers.get('X-Records-Result'),'clarify');
 assert.ok(content.match(/Original PDF/g).length>=2);
});
test('DOJ summary, referral, identifiers, dates, complaint status and footage request stay separate',async()=>{
 for(const [questions,re] of [
 [['What did DOJ find?'],/retract the constitutional findings/],
 [['What did DOJ find?','What about recommendations?'],/Report p. 33/],
 [['What did DOJ find?','Is it still open?'],/May 21, 2025/],
 [['What is a BWC audit trail?'],/page 9/],
 [['Explain Axon external user ID'],/page 328/],
 [['How do I FOIL BWC footage?'],/recorded deletion events/],
 [['How do I FOIL BWC footage?','How long?'],/five business days/],
 [['How does the complaint process work?'],/flowchart/],
 [['Can I file a civilian complaint anonymously?'],/Police Form Center/],
 [['Who is the mayor of Mount Vernon?'],/Patterson-Howard/],
 [['How do I check my complaint status?'],/assigned investigator/],
 [['Can I use mediation?'],/Both the complainant/],
 [['Does an allegation mean it was substantiated?'],/could not verify/]
 ]){
  const {content,model}=await run(questions);
  assert.match(content,re,questions.join(' / '));assert.equal(model,undefined);
  assert.doesNotMatch(content,/exhibit [_a-z]|nyc\.gov/i);
 }
});
test('Report-specific queries use report pages only',async()=>{
 const {input,content}=await run(['What does the DOJ report say on page 6?'],{claims:[]});
 assert.ok(input.excerpts.every(e=>e.filename.includes('DOJ')&&e.page===6));
 assert.match(content,/May 21, 2025/);
});
test('Deterministic lookups have exact versioned hashed KV keys and fail open to verified data',async()=>{
 const map=new Map();
 const kv={async get(k){return map.get(k)},async put(k,v,opts){assert.equal(opts.expirationTtl,86400);map.set(k,JSON.parse(v))}};
 const ask=(q,stream=false)=>run([q],undefined,{kv,stream});
 const result=await ask('detz');assert.equal(result.r.headers.get('X-Records-Cache'),'miss');
 assert.equal((await ask('detz',true)).r.headers.get('X-Records-Cache'),'hit');
 await ask('Detz');assert.equal(map.size,2);
 for(const k of map.keys())assert.match(k,/^mvpd:v1:[0-9a-f]{24}:catalog:[0-9a-f]{64}$/);
 await run(['Detz','detz'],null,{kv});await ask('detz ');await ask('How do I file my complaint?');
 await ask('How many unverified claims?');await ask('What was the outcome for Detz?');
 assert.equal(map.size,2);
 const offline=await run(['Detz'],null,{kv:{get(){throw Error('outage')},put(){throw Error('outage')}}});
 assert.match(offline.content,/1 matching PDF/);
});
test('Every topic reference resolves to a literal match on its page',async()=>{
 const c=new Map(JSON.parse(readFileSync('site/corpus.json')).map(d=>[d.id,d.pages]));
 for(const [q,re] of [
 ['Find complaints about use of a taser.',/\btasers?\b/i],
 ['What complaints mention use of force?',/\buse of force\b/i],
 ['Find complaints involving vehicle pursuits.',/\bpursuits?\b/i],
 ['Find records about searches of homes or people.',/\bsearch(?:es|ed|ing)?\b/i],
 ['Find complaints about racial bias.',/\b(racial|racism|bias)\b/i],
 ['Find complaints where an officer struck or punched someone.',/\b(struck|punched|punching|striking)\b/i]
 ]){
  const {content,r}=await run([q]);
  assert.equal(r.headers.get('X-Records-Result'),'page-matches',q);
  const links=[...content.matchAll(/#record-([a-f0-9]{20})-(\d+)/g)];
  assert.ok(links.length&&links.length<=5);assert.match(content,/denial/);
  for(const [,id,p] of links)assert.match(c.get(id).find(v=>v.page===Number(p)).text.replace(/\s+/g,' '),re);
 }
});

test('Single clean chat and complaint guide templates',()=>{
 const home=readFileSync('site/index.html','utf8');
 const guide=readFileSync('site/guide/index.html','utf8');
 for(const page of [home,guide]){
  assert.equal(page.match(/<footer/g).length,1);
  assert.doesNotMatch(page,/Designed by 914 Labs/);assert.match(page,/Developed by 914 Labs/);
  assert.doesNotMatch(page,/Powered by Cloudflare|nyc\.gov|CCRB|\bNYPD\b|Exhibit[_ ]/i);
  const ids=Array.from(page.matchAll(/\sid="([^"]+)"/g),m=>m[1]);
  assert.equal(ids.length,new Set(ids).size);
 }
 assert.match(home,/chat-page-snippet/);
 assert.match(guide,/mvpd-complaint-process.pdf/);
});

test('Initials, paired names, alternate labels and hyphens keep their source documents',async()=>{
 for(const [name,expected,label] of [['D. Williams',3,'D. Williams'],['L. Braig',1,'Braig, L'],['D’Angelo Morales',1,'Morales, DAngelo'],['Danielle Long',3,'Long, Danielle'],['Patrick Jean-Jerome',4,'Jean-Jerome, Patrick']]){
  for(const q of ['Records on '+name,'Registros de '+name.split(' ').reverse().join(', ')]){
   const {content,model}=await run([q],lookup);
   const direct=content.split(/\*\*(Unverified OCR|Coincidencias de OCR)/)[0];
   assert.equal(new Set([...direct.matchAll(/#record-([0-9a-f]{20})-/g)].map(m=>m[1])).size,expected,q);
   assert.ok(direct.includes(label),q);assert.equal(model,undefined);
  }
 }
});
test('A first and last name split across different filename segments cannot count as a pair', async()=>{
 const {content}=await run(['records on Joseph Damiano']);
 assert.doesNotMatch(content,/D.Alesandro, Damiano/);
 assert.match(content,/Damiano, Joseph/);
});
