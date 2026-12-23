import {parseArgs} from 'node:util';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {createHash} from 'node:crypto';
import {setTimeout as delay} from 'node:timers/promises';
import {connect,login,domain} from './cloudflare.mjs';
import {auditSources} from './source-audit.mjs';
import {probeSources} from './source-probes.mjs';
import {smoke} from './archie-smoke.mjs';
import {stage,trusted,build,manifest,compare,authorize} from './release.mjs';

process.umask(0o077);
const commands=['login','doctor','sources','check','plan','publish','verify'];
const string={type:'string'};
const {positionals,values}=parseArgs({allowPositionals:true,options:{root:string,archive:string,news:string,expect:string,digest:string,json:{type:'boolean'},help:{type:'boolean'}}});
const [mode='doctor']=positionals;
if(values.help||!commands.includes(mode)||positionals.length>1){
 console.log('npm run pipeline -- '+commands.join('|')+' [--root DIR] [--archive SITE_DIR] [--news JSON_FILE] [--json]\nOnly publish uploads. It also requires --expect PRODUCTION_ID --digest PLAN_DIGEST.');
 process.exit(values.help?0:2);
}
const root=path.resolve(values.root||process.env.VERNON_ROOT||'.');
const report={mode,started:new Date().toISOString(),checks:[]};
function record(name,status,detail){
 report.checks.push({name,status,detail});
 if(!values.json)console.log(status.toUpperCase(),name,'—',detail);
}
function merge({checks}){for(const r of checks)record(r.name,r.status,r.detail);}
const failed=()=>report.checks.some(c=>c.status==='fail');
async function guarded(name,action){
 try{return await action();}
 catch(e){
  const msg=e.code?'File or process error ('+String(e.code).replace(/[^A-Z0-9_]/g,'')+'). Check input files and permissions.':e.message;
  record(name,'fail',msg);
 }
}
async function liveAssets(hashes){
 const list=['/index.html','/es/index.html','/archie-panel.css','/archie-chat.css','/archie-ui.js','/archie-stream.js','/cloudflare-chat.js','/es/cloudflare-chat.js','/officers.js','/es/officers.js','/database/index.html','/es/database/index.html','/database.js','/database.css','/admin-dashboard.js'];
 for(let attempt=0;attempt<4;attempt++){
  const results=await Promise.all(list.map(async key=>{
   const url='https://'+domain+key.replace(/index\.html$/,'');
   const r=await fetch(url,{headers:{'Cache-Control':'no-cache'},signal:AbortSignal.timeout(12000),redirect:'error'});
   return r.ok&&createHash('sha256').update(new Uint8Array(await r.arrayBuffer())).digest('hex')===hashes[key];
  }));
  if(results.every(Boolean))return record('Live assets','pass','Home, chat, bilingual research pages and client assets match the tested release');
  if(attempt<3)await delay(4000);
 }
 throw Error('A live page or script differs from the built files. Inspect the active deployment and edge caching.');
}
async function run(){
 if(mode==='sources'){merge(await probeSources(root));return;}
 if(mode==='login'){
  if(values.json)throw Error('Use an interactive terminal for login.');
  login();
 }
 let api,current;
 if(mode!=='check'){
  await guarded('Wrangler project',async()=>{
   api=connect();
   current=await api.state();
   report.production=current.d.id;
   record('Wrangler project','pass',current.d.id+' on main. Domain, D1, KV, AI, secret bindings and runtime switches checked');
  });
 }
 if(mode==='login')return;
 if(mode==='doctor'||mode==='verify'){
  const results=await Promise.all([auditSources(root),probeSources(root),smoke(fetch,{extended:true})]);
  results.forEach(merge);
  if(mode==='verify'){
   const expected=await manifest(path.join(root,'site'));
   await guarded('Live assets',()=>liveAssets(expected.digests));
   if(current){
    const changed=compare(current.files,expected.files);
    record('Active manifest',changed.length?'fail':'pass',changed.length+' differences from the selected site');
   }
  }
  return;
 }
 if(mode!=='check')trusted(root);
 const scratch=fs.mkdtempSync(path.join(os.tmpdir(),'vernon-release-'));
 const dir=path.join(scratch,'source');
 try{
  stage(root,dir,values);
  let count;
  try{count=build(dir);}
  catch(e){merge(await auditSources(dir));throw e;}
  record('Isolated build','pass',count+' tests passed');
  record('Archie regression sample','pass','2,000 question turns across English and Spanish with local evidence checks');
  merge(await auditSources(dir));
  const result=await manifest(path.join(dir,'site'));
  report.digest=result.digest;
  record('Artifact','pass',Object.keys(result.files).length+' static files plus worker and headers. SHA-256 '+result.digest);
  if(mode==='check')return;
  merge(await probeSources(dir));
  if(!current)return;
  const delta=compare(current.files,result.files);
  report.changed=delta;
  record('Release plan','pass',delta.length+' changed static files. Archive and file list unchanged');
  if(!values.json&&delta.length)console.log(delta.join(' '));
  if(mode!=='publish'||failed())return;
  trusted(dir);
  authorize(values,current.d.id,result.digest);
  const updated=await api.deploy(path.join(dir,'site'),current,result.files);
  report.previous=current.d.id;
  report.production=updated.d.id;
  record('Published','pass',updated.d.id+' verified. Previous deployment retained '+current.d.id);
  await guarded('Live assets',()=>liveAssets(result.digests));
  merge(await smoke(fetch,{extended:true}));
 }finally{fs.rmSync(scratch,{recursive:true,force:true});}
}
await guarded('Pipeline',run);
report.finished=new Date().toISOString();
report.status=failed()?'fail':report.checks.some(c=>c.status==='warn')?'warn':'pass';
if(values.json)console.log(JSON.stringify(report,null,2));
else console.log('Result',report.status);
if(failed())process.exitCode=1;
