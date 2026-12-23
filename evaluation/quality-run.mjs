import {extendedCases} from './quality-extended.mjs';
import {archive,corpusCases,hash,normalized} from './quality-rubric.mjs';
import fs from 'node:fs';
import {resolve,join,sep} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {randomUUID} from 'node:crypto';
const base='https://vernonwatch.invalid';
export function evidence(a,root){
 const pages=new Map(),files=new Map(),ids=new Map();
 for(const d of a.library.documents){files.set(d.url,d.pages);ids.set(d.id,d);}
 for(const d of a.notices)files.set(d.url,d.pages);
 for(const d of [...a.packets.rows,a.packets.memo])files.set(d.url,d.scan.count);
 for(const [,url,,count] of JSON.parse(fs.readFileSync(join(root,'room-metadata.json'))))if(count)files.set(url,count);
 for(const row of JSON.parse(fs.readFileSync(join(root,'site/corpus.json'))))for(const p of row.pages)pages.set(row.id+'-'+p.page,p.text);
 return {files,ids,pages,outcomes:JSON.parse(fs.readFileSync(join(root,'outcomes.json'))),exists:p=>fs.existsSync(join(root,'site',p))};
}
export function score(text,step,refs){
 const failures=new Set(),paths=new Set(),targets=new Set(),viewers=new Set(),citationErrors=[];
 const add=reason=>failures.add(reason);
 const match=x=>typeof x==='string'?normalized(text).includes(normalized(x)):x.test(text);
 if(!text.trim())add('empty');

 if(step.forbidden.some(match))add('forbidden');
 if(/drive\.google|<think>|TEST_PROVIDER_ERROR|FAKE_PROVIDER_TEXT/i.test(text))add('disclosure');
 for(const [,href] of text.matchAll(/\]\(([^)\s]+)\)/g)){
  let url;
  try{url=new URL(href,base);}catch{add('malformed');continue;}
  if(![base,'https://vernonwatch.com'].includes(url.origin))continue;
  const {pathname:path,hash:fragment}=url;
  if(fragment.startsWith('#record-')){
   const m=fragment.match(/^#record-([a-f0-9]{20})-(\d+)$/);
   const doc=m&&refs.ids.get(m[1]);
   if(!doc||+m[2]<1||+m[2]>doc.pages||!refs.exists(doc.url)){citationErrors.push('viewer');continue;}
   viewers.add(m[1]+'-'+m[2]);
  }
  if(!path.endsWith('.pdf'))continue;
  const max=refs.files.get(path);
  if(!refs.exists(path)||(!max&&path.startsWith('/library/'))){citationErrors.push('document');continue;}
  paths.add(path);
  if(fragment){
   const m=fragment.match(/^#page=(\d+)$/);
   if(!m||!max||+m[1]<1||+m[1]>max){citationErrors.push('page');continue;}
   targets.add(path+fragment);
  }
 }
 if(!step.required.every(x=>typeof x==='string'&&x.startsWith('/')&&x.endsWith('.pdf')?paths.has(x):typeof x==='string'&&x.startsWith('/')&&x.includes('.pdf#page=')?targets.has(x):match(x)))add('required');
 if(step.pdf&&!paths.size)add('missing-pdf');
 if(step.anyPage&&!step.anyPage.some(path=>targets.has(path)))add('evidence-page');
 for(const token of step.required)if(typeof token==='string'&&token.startsWith('/')&&token.includes('.pdf#page=')&&!targets.has(token))add('evidence-page');
 if(step.literal){
  if(!viewers.size)add('no-ocr-match');
  else for(const key of viewers)if(!step.literal.test((refs.pages.get(key)||'').replace(/\s+/g,' ')))add('irrelevant-page');
 }
 if(step.allowedPages){
  const valid=new Set(step.allowedPages);
  if(!viewers.size||[...viewers].some(k=>!valid.has(k)))add('wrong-scoped-page');
  for(const target of targets){
   const [path,page]=target.split('#page=');
   const d=[...refs.ids.values()].find(d=>d.url===path);
   if(!d||!valid.has(d.id+'-'+page))add('wrong-scoped-page');
  }
 }
 if(step.allowedFiles&&[...paths].some(p=>!step.allowedFiles.includes(p)))add('wrong-file');
 if(citationErrors.length)add('broken-citation');
 return {failures:[...failures],pdfs:paths.size,pageTargets:targets.size,viewerTargets:viewers.size,invalidLinks:citationErrors.length};
}
export async function evaluate(root){
 const a=archive(root),refs=evidence(a,root),baseline=corpusCases(a);
 const scenarios=[...baseline.map(s=>({...s,suite:'baseline'})),...extendedCases(a,refs).map(s=>({...s,suite:'extended'}))];
 const worker=join(root,'site/_worker.js'),site=join(root,'site');
 const originalFetch=globalThis.fetch;
 let networkAttempts=0;
 globalThis.fetch=async()=>{networkAttempts++;throw Error('Network disabled')};
 const results=[];
 try{
  const {handle}=await import(pathToFileURL(worker).href);
  const ASSETS={async fetch(req){
    const u=new URL(typeof req==='string'?req:req.url,base),file=resolve(site,'.'+u.pathname);
    if(u.origin!==base||!file.startsWith(site+sep)||!fs.existsSync(file))return new Response(null,{status:404});
    return new Response(fs.readFileSync(file),{headers:{'Content-Type':'application/json'}});
  }};
  for(const s of scenarios){
   const messages=[],ip=randomUUID();
   for(const [i,p] of s.steps.entries()){
    const item={id:s.id+'-'+(i+1),area:s.area,lang:s.lang,suite:s.suite};
    messages.push({role:'user',content:p.question});
    try{
     const req=new Request(base+'/records-ai/'+(s.lang==='es'?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:base,'Content-Type':'application/json','CF-Connecting-IP':ip},body:JSON.stringify({messages})});
     const start=performance.now();
     const resp=await handle(req,{ASSETS});
     if(!resp.ok)throw Error('HTTP');
     const text=(await resp.json()).choices[0].message.content;
     item.ms=+(performance.now()-start).toFixed(2);
     messages.push({role:'assistant',content:text});
     Object.assign(item,score(text,p,refs));
    }catch{item.failures=['transport'];}
    results.push(item);
   }
  }
 }finally{globalThis.fetch=originalFetch;}
 const stats=rows=>{
  const timings=rows.map(r=>r.ms).filter(Number.isFinite).sort((a,b)=>a-b);
  return {passed:rows.filter(r=>!r.failures.length).length,total:rows.length,p95LocalMs:timings[Math.ceil(.95*timings.length)-1]};
 };
 const groups=k=>Object.fromEntries(Object.entries(Object.groupBy(results,x=>x[k])).map(([k,v])=>[k,stats(v)]));
 const sum=k=>results.reduce((a,r)=>a+(r[k]||0),0);
 const digest=x=>hash(JSON.stringify(x,(_,v)=>v instanceof RegExp?v.toString():v));
 return {version:2,worker:hash(fs.readFileSync(worker)),rubric:digest(scenarios),baselineRubric:digest(baseline),data:digest(a),outcomes:digest(refs.outcomes),scorer:hash(fs.readFileSync(fileURLToPath(import.meta.url))),networkAttempts,
  dialogues:scenarios.length,uniqueTexts:new Set(scenarios.flatMap(s=>s.steps.map(x=>x.question))).size,summary:stats(results),bySuite:groups('suite'),byArea:groups('area'),byLanguage:groups('lang'),
  citations:{pdfs:sum('pdfs'),pageTargets:sum('pageTargets'),viewerTargets:sum('viewerTargets'),invalidLinks:sum('invalidLinks')},
  failures:results.filter(x=>x.failures.length).map(({id,area,failures})=>({id,area,failures}))};
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 const report=await evaluate(resolve(process.argv[2]||'.'));
 if(process.argv[3])fs.writeFileSync(process.argv[3],JSON.stringify(report,null,2)+'\n',{mode:0o600});
 console.log(report.summary,report.byLanguage,report.citations,'blocked network attempts',report.networkAttempts);
 for(const [k,v] of Object.entries(report.byArea))console.log(k,v.passed+'/'+v.total);
 if(report.networkAttempts||report.summary.total!==2000||report.bySuite.baseline.total!==500||report.bySuite.extended.total!==1500||report.failures.length&&process.env.EVAL_STRICT==='1')process.exitCode=1;
}
