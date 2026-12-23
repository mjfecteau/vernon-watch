import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync,mkdirSync,rmSync,readFileSync,symlinkSync,existsSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {connect,diagnose,validateRuntime} from '../tools/cloudflare.mjs';
import {stage,compare,authorize,trusted} from '../tools/release.mjs';
import {smoke} from '../tools/archie-smoke.mjs';

function fixture(){
 const secrets=['MVPD_ADMIN_PASSWORD_VERIFIER','MVPD_ADMIN_SESSION_KEY','GROQ_API_KEY'];
 const switches=['ARCHIE_ENABLED','ARCHIE_SEARCH_FREE','ARCHIE_CF_FREE','ARCHIE_GROQ_FREE'];
 const config={kv_namespaces:{LOOKUPS:{}},d1_databases:{ARCHIE_DB:{}},ai_bindings:{AI:{}},
  env_vars:Object.fromEntries([...secrets.map(k=>[k,{type:'secret_text'}]),...switches.map(k=>[k,{value:'true'}])])};
 const d={...structuredClone(config),id:'11111111-old',uses_functions:true,project_name:'mvpdrecords',environment:'production',latest_stage:{status:'success'}};
 const p={canonical_deployment:d,name:'mvpdrecords',production_branch:'main',domains:['vernonwatch.com'],deployment_configs:{production:config}};
 return {p,d};
}
function cloud({fail=false}={}){
 const {p,d}=fixture(),files={'/index.html':'a','/es/index.html':'b'},goal={...files,'/index.html':'c'};
 const uploads=[];
 function run(args){
  if(args[0]==='auth')return JSON.stringify({token:'synthetic'});
  if(args[1]==='deployment')return JSON.stringify([{Environment:'Production',Build:'https://dash.cloudflare.com/'+'a'.repeat(32)+'/pages/view/mvpdrecords/example'}]);
  uploads.push(args);
  if(fail)throw Error('Timeout');
  p.canonical_deployment={...d,id:'22222222-new'};
  return 'https://22222222.mvpdrecords.pages.dev';
 }
 const request=async(url,opts)=>{
  assert.equal(new URL(url).origin,'https://api.cloudflare.com');
  assert.equal(opts.redirect,'error');
  const result=url.includes('/deployments/')?{files:url.endsWith('22222222-new')?goal:files,latest_stage:d.latest_stage}:p;
  return Response.json({success:true,result});
 };
 return {api:connect(run,request),p,d,uploads,files,goal};
}
test('Cloudflare release requires the target domain, bindings and unchanged production configuration',()=>{
 for(const change of [({p})=>p.domains=[],({p})=>p.production_branch='preview',({d})=>d.environment='preview',({d})=>delete d.d1_databases.ARCHIE_DB,({d})=>delete d.env_vars.GROQ_API_KEY,({d})=>d.env_vars.ARCHIE_CF_FREE.value='false']){
  const f=fixture();change(f);assert.throws(()=>validateRuntime(f.p,f.d));
 }
});
test('An intervening release stops the upload',async()=>{
 const {api,p,uploads,goal}=cloud(),before=await api.state();
 p.canonical_deployment.id='intervening';
 await assert.rejects(api.deploy('/example/site',before,goal),/changed production/);
 assert.equal(uploads.length,0);
});
test('A successful upload verifies the resulting files and prior release. An uncertain upload never retries',async()=>{
 for(const fail of [true,false]){
  const {api,uploads,goal}=cloud({fail}),before=await api.state();
  const result=api.deploy('/example/site',before,goal);
  if(fail)await assert.rejects(result,/uncertain/);
  else assert.equal((await result).d.id,'22222222-new');
  assert.equal(uploads.length,1);
 }
 const {api}=cloud();
 await assert.rejects(api.deploy('/example/site',await api.state(),{}),/differs/);
});
test('The plan ties an exact build to its live base, rejects archive changes and blocks sanitized code',()=>{
 const values={expect:'a',digest:'b'};
 assert.doesNotThrow(()=>authorize(values,'a','b'));
 assert.throws(()=>authorize(values,'c','b'));assert.throws(()=>authorize(values,'a','c'));
 for(const key of ['/records-index/w1.json','/corpus.json','/file.pdf'])assert.throws(()=>compare({[key]:'1'},{[key]:'2'}));
 assert.throws(()=>compare({'/x':'1'},{}));
 assert.deepEqual(compare({'/x':'1'},{'/x':'2'}),['/x']);
});
test('Offline inputs stay isolated and archive overlays cannot inject executable code',t=>{
 const tmp=mkdtempSync(join(tmpdir(),'vw-sources-'));t.after(()=>rmSync(tmp,{force:true,recursive:true}));
 const root=join(tmp,'root'),archive=join(tmp,'archive'),dest=join(tmp,'dest');
 for(const d of [root,archive,join(root,'src'),join(root,'site')])mkdirSync(d);
 writeFileSync(join(root,'src/worker.js'),"const OWNER='owner@example.com';");
 writeFileSync(join(root,'wrangler.toml'),'name = "mvpdrecords"');
 assert.throws(()=>trusted(root),/placeholder/);
 writeFileSync(join(archive,'corpus.json'),'[]');
 writeFileSync(join(archive,'_worker.js'),'untrusted');
 writeFileSync(join(archive,'a.pdf'),'sample');
 writeFileSync(join(root,'site/a.pdf'),'old');
 writeFileSync(join(root,'.env'),'private');
 const news=join(tmp,'news.json');writeFileSync(news,'[]');
 stage(root,dest,{archive,news});
 assert.equal(readFileSync(join(dest,'site/a.pdf'),'utf8'),'sample');
 assert.equal(readFileSync(join(root,'site/a.pdf'),'utf8'),'old');
 assert.equal(readFileSync(join(dest,'news.json'),'utf8'),'[]');
 assert.equal(existsSync(join(dest,'site/_worker.js')),false);
 assert.equal(existsSync(join(dest,'.env')),false);
 symlinkSync(news,join(archive,'foreign.pdf'));
 assert.throws(()=>stage(root,join(tmp,'bad'),{archive,news}),/symlinks/);
});
test('Diagnostics and failed chat checks never echo CLI output or conversation text',async()=>{
 assert.match(diagnose('login failed private123'),/session/);
 assert.doesNotMatch(diagnose('EPERM private123'),/private123/);
 const {checks}=await smoke(async()=>new Response('private123'));
 assert.equal(checks.length,6);
 assert.ok(checks.every(c=>c.status==='fail'));
 assert.doesNotMatch(JSON.stringify(checks),/private123/);
});

test('Bilingual streamed regressions pass against the built Worker with no external providers',async()=>{
 const {handle}=await import('../site/_worker.js?pipelineChecks');
 const {checks}=await smoke((url,options)=>handle(new Request(url,options),{}));
 assert.equal(checks.length,6);
 assert.ok(checks.every(c=>c.status==='pass'),JSON.stringify(checks));
});

test('Extended public checks reject unrelated or incomplete replies without retaining text',async()=>{
 const {checks}=await smoke(async()=>new Response('private123'),{extended:true});
 assert.equal(checks.length,14);
 assert.ok(checks.every(c=>c.status==='fail'));
 assert.doesNotMatch(JSON.stringify(checks),/private123/);
});
