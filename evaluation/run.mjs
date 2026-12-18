// Offline paired evaluation. See README.md. Node 22.13+ (node:sqlite).
import {createHash} from 'node:crypto';
import {readFileSync,existsSync,writeFileSync} from 'node:fs';
import {resolve,dirname,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {makeDB} from '../test/archie-db.js';
import {makeQuestions} from './questions.mjs';

const here=dirname(fileURLToPath(import.meta.url)),base='https://vernonwatch.invalid';
const root=resolve(process.argv[2]||join(here,'..'));
const output=process.argv[3],repetitions=Number(process.argv[4]||3);
if(!Number.isSafeInteger(repetitions)||repetitions<1||repetitions>5)throw Error('Use 1–5 repetitions');
const site=join(root,'site'),worker=join(site,'_worker.js');
const json=file=>JSON.parse(readFileSync(join(root,file),'utf8'));
const assigned=file=>JSON.parse(readFileSync(join(site,file),'utf8').replace(/^const \w+=/,'').trim().replace(/;$/,''));
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const archive={
 records:json('stats.json').references,notices:json('library-notices.json'),subjects:json('reviewed-subjects.json'),
 briefs:json('summaries.json'),packets:assigned('library/packets.js'),library:json('site/catalog.json')
};
const scenarios=makeQuestions(archive);
const pdfs=new Map(), ids=new Map();
function record(url,pages){
 const path=new URL(url,base).pathname;
 if(!Number.isSafeInteger(pages)||pages<1)throw Error('Invalid page count for '+path);
 pdfs.set(path,pages);
}
for(const d of archive.library.documents){record(d.url,d.pages);ids.set(d.id,d.pages)}
for(const n of archive.notices)record(n.url,n.pages);
for(const p of [...archive.packets.rows,archive.packets.memo])record(p.url,p.scan.count);
for(const [,url,,pages] of json('../room-metadata.json'))if(url.startsWith('/')&&pages)record(url,pages);
record('/records-room/f075093f349c8adcc712.pdf',8);
function citations(text){
 let pdf=0,pages=0,viewers=0;
 const errors=[];
 for(const [,href] of text.matchAll(/\]\(([^)\s]+)\)/g)){
   let u;
   try{u=new URL(href,base)}catch{errors.push('malformed link');continue}
   if(![base,'https://vernonwatch.com'].includes(u.origin))continue;
   const m=u.hash.match(/^#record-([a-f0-9]{20})-(\d+)$/);
   if(m){
     viewers++;
     if(!(1<=+m[2]&&+m[2]<=ids.get(m[1])))errors.push('unknown record or page '+u.hash);
   }
   if(!u.pathname.endsWith('.pdf'))continue;
   pdf++;
   if(!existsSync(join(site,u.pathname)))errors.push('missing file '+u.pathname);
   const max=pdfs.get(u.pathname);
   if(!max&&u.pathname.startsWith('/library/'))errors.push('unregistered PDF '+u.pathname);
   if(u.hash.startsWith('#page=')){
     const page=Number(u.hash.slice(6));
     pages++;
     if(!Number.isInteger(page)||page<1||!max||page>max)errors.push('invalid or unverified page '+href);
   }
 }
 return {pdf,pages,viewers,errors};
}
let networkAttempts=0;
globalThis.fetch=async()=>{networkAttempts++;throw Error('Network calls forbidden in evaluation')};
const {default:production}=await import(pathToFileURL(worker).href);
const ASSETS={async fetch(request){
 const u=new URL(typeof request==='string'?request:request.url,base),f=resolve(site,'.'+u.pathname);
 if(u.origin!==base||!f.startsWith(site+sep)||!existsSync(f))return new Response(null,{status:404});
 return new Response(readFileSync(f),{headers:{'content-type':u.pathname.endsWith('.json')?'application/json':'application/octet-stream'}});
}};
function faultEnvironment(fault,calls){
 const env={ASSETS,ARCHIE_DB:makeDB(),ARCHIE_CF_FREE:'true'};
 if(fault)env.AI={async run(model,params){
   calls.push({model,stream:Boolean(params.stream)});
   if(fault==='interrupted'){
     // A partial content event followed by a premature close without [DONE].
     if(params.stream)return new Response('data: {"response":"FAKE_PROVIDER_TEXT"}\n\n').body;
     throw Error('TEST_PROVIDER_ERROR truncated stream');
   }
   if(fault==='timeout')throw new DOMException('TEST_PROVIDER_ERROR timeout','TimeoutError');
   const status=fault==='limited'?429:503;
   throw Object.assign(Error('TEST_PROVIDER_ERROR'),{status,headers:new Headers({'Retry-After':'15'})});
 }};
 return env;
}
async function ask(env,messages,question,es,stream,ip){
 messages.push({role:'user',content:question});
 const req=new Request(base+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{'Content-Type':'application/json',Origin:base,'CF-Connecting-IP':ip},
   body:JSON.stringify({messages,stream,archieStream:stream})
 });
 const started=performance.now(),response=await production.fetch(req,env);
 const body=await response.text(),latency=performance.now()-started;
 if(!response.ok)throw Error('HTTP '+response.status);
 let text='';
 if(!stream)text=JSON.parse(body).choices[0].message.content;
 else{
   const events=body.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5).trim());
   if(events.at(-1)!=='[DONE]'||events.filter(e=>e==='[DONE]').length!==1)throw Error('Invalid stream termination');
   const parts=events.slice(0,-1).map(s=>JSON.parse(s).choices?.[0]?.delta?.content||'');
   text=parts.join('');
 }
 if(typeof text!=='string'||!text.trim())throw Error('Empty content');
 messages.push({role:'assistant',content:text});
 return {latency,text,route:response.headers.get('X-Records-Result')};
}
const canon=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase();
const check=(text,term)=>typeof term==='string'?canon(text).includes(canon(term)):term.test(text);
const rounded=n=>Math.round(n*1000)/1000;
const results=[],lookup=new Map();
for(let run=0;run<repetitions;run++){
 for(const scenario of scenarios){
   const {id,steps,area,es,fault,stream=false}=scenario;
   const messages=[],ip=crypto.randomUUID(),calls=[],env=faultEnvironment(fault,calls);
   try{
    for(const [ix,p] of steps.entries()){
      const key=id+'-'+(ix+1),r=lookup.get(key)||{key,area,language:es?'es':'en',question:p.question,elapsedMs:[],pass:true,failures:[]};
      if(!lookup.has(key)){lookup.set(key,r);results.push(r)}
      const failures=[];
      try{
        const {text,route,latency}=await ask(env,messages,p.question,es,stream,ip);
        r.elapsedMs.push(rounded(latency));
        const {errors,...links}=citations(text);
        r.links=links;
        r.route=route;
        if(fault){
          r.providerCalls=calls.length;
          if(!calls.length)failures.push('simulated provider fault was never triggered');
          if(stream)r.modelStream=calls.some(c=>c.stream);
        }
        failures.push(...errors);
        if(p.pdf&&!links.pdf)failures.push('missing original PDF');
        for(const term of p.required)if(!check(text,term))failures.push('missing '+String(term).slice(0,104));
        for(const term of p.forbidden)if(check(text,term))failures.push('unexpected '+term);
        if(/drive\.google|TEST_PROVIDER_ERROR|FAKE_PROVIDER_TEXT|<think>/i.test(text))failures.push('unwanted disclosure or host');
        if(process.env.EVAL_SHOW&&run===0&&new RegExp(process.env.EVAL_SHOW).test(key))console.log(key,text.slice(0,1450));
      }catch(err){failures.push(String(err).slice(0,150))}
      if(failures.length){r.pass=false;r.failures=[...new Set([...r.failures,...failures])]}
    }
   }finally{env.ARCHIE_DB.close()}
 }
}
if(networkAttempts)throw Error('Unexpected network requests: '+networkAttempts);
const stats=rows=>{
 const all=rows.flatMap(r=>r.elapsedMs).sort((a,b)=>a-b);
 return {passed:rows.filter(r=>r.pass).length,questions:rows.length,timed:all.length,
  medianMs:all[Math.ceil(all.length*.5)-1],p95Ms:all[Math.ceil(all.length*.95)-1],
  totalMs:rounded(all.reduce((a,b)=>a+b,0)),
  pdfLinks:rows.reduce((n,r)=>n+(r.links?.pdf||0),0),pageLinks:rows.reduce((n,r)=>n+(r.links?.pages||0),0)};
};
const report={when:new Date().toISOString(),node:process.version,platform:process.platform,arch:process.arch,
 workerHash:digest(readFileSync(worker)),dataHash:digest(JSON.stringify(archive)),
 rubricHash:digest(JSON.stringify(scenarios,(_,v)=>v instanceof RegExp?String(v):v)),
 runnerHash:digest(readFileSync(fileURLToPath(import.meta.url))),networkAttempts,repetitions,
 uniqueQuestions:new Set(results.map(r=>r.question)).size,dialogues:scenarios.length,summary:stats(results),
 byArea:Object.fromEntries([...new Set(results.map(r=>r.area))].map(k=>[k,stats(results.filter(r=>r.area===k))])),
 byLanguage:Object.fromEntries(['en','es'].map(k=>[k,stats(results.filter(r=>r.language===k))])),results};
console.log(report.workerHash,report.summary,report.uniqueQuestions+' unique strings');
for(const [k,v] of Object.entries(report.byArea))console.log(k,v.passed+'/'+v.questions);
if(output)writeFileSync(output,JSON.stringify(report,null,2)+'\n');
if(process.env.EVAL_STRICT==='1'&&report.summary.passed!==results.length)process.exitCode=1;

