import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {isDeepStrictEqual} from 'node:util';

export const project='mvpdrecords', domain='vernonwatch.com';
const wrangler=fileURLToPath(new URL('../node_modules/wrangler/bin/wrangler.js',import.meta.url));
const fields=['compatibility_date','compatibility_flags','build_image_major_version','usage_model','kv_namespaces','d1_databases','ai_bindings','env_vars'];
export function diagnose(output){
 if(/authorization timed out|expired_token|code expired/i.test(output)) return 'The device code expired. Run login again and use the latest code.';
 if(/EPERM|EACCES|permission denied/i.test(output)) return 'Wrangler cannot write its session. Set VERNON_WRANGLER_HOME to a private writable directory outside the site.';
 if(/not logged in|authentication error|token expired|refresh token|invalid_grant|login|400 Bad Request|10000|9109/i.test(output)) return 'Wrangler has no working session. Run login and verify the project with doctor.';
 if(/ENOTFOUND|ETIMEDOUT|fetch failed|ECONNRESET|network|certificate/i.test(output)) return 'Cloudflare is unreachable. Check DNS, TLS and network connectivity before retrying.';
 if(/not authorized|forbidden|project not found|8000007/i.test(output)) return 'Check the Cloudflare account and Pages access for mvpdrecords.';
 return 'Wrangler failed. Verify the pinned CLI installation and run doctor before retrying.';
}

// Run away from any project wrangler.toml. The live Pages settings are authoritative.
// Suppress captured CLI output because auth and errors can include credentials.
export function cli(args,{interactive=false,timeout=90000}={}){
 const temp=fs.mkdtempSync(path.join(os.tmpdir(),'vernon-cf-'));
 try{
  for(let dir=temp;;dir=path.dirname(dir)){
   if(['wrangler.toml','wrangler.json','wrangler.jsonc','.env','.dev.vars'].some(f=>fs.existsSync(path.join(dir,f))))
    throw Error('Use a clean temporary directory outside a Wrangler project.');
   if(path.dirname(dir)===dir)break;
  }
  const env={};
  for(const key of ['HOME','USER','PATH','TMPDIR','LANG','LC_ALL','CLOUDFLARE_ACCOUNT_ID','CLOUDFLARE_API_TOKEN'])if(process.env[key])env[key]=process.env[key];
  if(process.env.VERNON_WRANGLER_HOME){
   env.HOME=path.resolve(process.env.VERNON_WRANGLER_HOME);
   fs.mkdirSync(env.HOME,{recursive:true,mode:0o700});
   if(fs.lstatSync(env.HOME).isSymbolicLink()||(fs.statSync(env.HOME).mode&0o077))throw Error('Use a private Wrangler home with permissions 0700.');
  }
  Object.assign(env,{CI:'true',NO_COLOR:'1',WRANGLER_HIDE_BANNER:'true',WRANGLER_SEND_METRICS:'false',WRANGLER_LOG_SANITIZE:'true',WRANGLER_LOG_PATH:path.join(temp,'logs')});
  const r=spawnSync(process.execPath,[wrangler,...args],{env,cwd:temp,timeout,encoding:'utf8',stdio:interactive?'inherit':'pipe',maxBuffer:8000000});
  if(r.error?.code==='ETIMEDOUT')throw Error('Wrangler timed out. Check local CLI files, cloud storage availability and network access.');
  if(r.status!==0)throw Error(diagnose([r.error?.code,r.stdout,r.stderr].join(' ')));
  return r.stdout;
 }finally{fs.rmSync(temp,{force:true,recursive:true});}
}
export function login(){
 cli(['login','--device','--scopes','account:read','user:read','pages:write','--browser=false'],{interactive:true,timeout:325000});
}
export function validateRuntime(p,d,prior){
 if(p.name!==project||p.production_branch!=='main'||!p.domains?.includes(domain)||d?.project_name!==project||d.environment!=='production'||d.latest_stage?.status!=='success'||!d.uses_functions)
  throw Error('The active deployment, domain or main branch does not match Vernon Watch.');
 for(const k of fields){
  if(!isDeepStrictEqual(p.deployment_configs?.production?.[k],d[k])||(prior&&!isDeepStrictEqual(prior[k],d[k])))throw Error('Cloudflare configuration changed. Review '+k+' before releasing.');
 }
 if(!d.d1_databases?.ARCHIE_DB||!d.kv_namespaces?.LOOKUPS||!d.ai_bindings?.AI)throw Error('Missing D1, KV or Workers AI binding.');
 for(const k of ['GROQ_API_KEY','MVPD_ADMIN_PASSWORD_VERIFIER','MVPD_ADMIN_SESSION_KEY'])if(d.env_vars?.[k]?.type!=='secret_text')throw Error('Missing required secret binding '+k+'.');
 for(const k of ['ARCHIE_ENABLED','ARCHIE_GROQ_FREE','ARCHIE_CF_FREE','ARCHIE_SEARCH_FREE'])if(d.env_vars?.[k]?.value!=='true')throw Error('Check the production switch '+k+'.');
}
export function connect(run=cli,request=fetch){
 let rows,token;
 try{
  rows=JSON.parse(run(['pages','deployment','list','--project-name',project,'--environment','production','--json']));
  token=JSON.parse(run(['auth','token','--json'])).token;
 }catch(e){if(e instanceof SyntaxError)throw Error('Wrangler returned invalid JSON. Verify the pinned version and session.');throw e;}
 const account=rows?.[0]?.Build?.match(/^https:\/\/dash\.cloudflare\.com\/([a-f0-9]{32})\/pages\/view\/mvpdrecords\//)?.[1];
 if(!account||typeof token!=='string'||!token||rows[0].Environment!=='Production')throw Error('Cannot identify the production project. Confirm the account and Pages permissions.');
 const base='https://api.cloudflare.com/client/v4/accounts/'+account+'/pages/projects/'+project;
 async function read(suffix=''){
  for(let i=0;i<3;i++){
   let response;
   try{response=await request(base+suffix,{redirect:'error',headers:{Authorization:'Bearer '+token},signal:AbortSignal.timeout(20000)});}
   catch{if(i===2)throw Error('Cloudflare project read timed out or failed. Check connectivity.');}
   if(response?.ok){
    const body=await response.json().catch(()=>null);
    if(!body?.success||!body.result)throw Error('Cloudflare returned incomplete project information.');
    return body.result;
   }
   if(response&&response.status<500)throw Error('Cloudflare project read failed with HTTP '+response.status+'. Check Wrangler authorization and Pages access.');
   await new Promise(resolve=>setTimeout(resolve,500*(i+1)));
  }
  throw Error('Cloudflare project reads failed after three attempts.');
 }
 async function state(prior){
  const p=await read(), d=p.canonical_deployment;
  validateRuntime(p,d,prior);
  const files=(await read('/deployments/'+d.id)).files;
  if(!files||!files['/index.html']||!files['/es/index.html'])throw Error('The active release is missing the bilingual manifest.');
  return {d,files};
 }
 return {state,async deploy(site,previous,goal){
  const current=await state(previous.d);
  if(current.d.id!==previous.d.id||!isDeepStrictEqual(current.files,previous.files))throw Error('Another deployment changed production. Rebuild the plan.');
  // A timed-out upload can still have been accepted. Never retry a write automatically.
  let prefix;
  try{
   const output=run(['pages','deploy',site,'--project-name',project,'--branch','main','--commit-message','Vernon Watch verified archive and Archie release'],{timeout:240000});
   prefix=[...output.matchAll(/https:\/\/([0-9a-f]{8})\.mvpdrecords\.pages\.dev/g)].at(-1)?.[1];
  }catch(e){throw Error(e.message+' Upload outcome uncertain. Check the active deployment before retrying.');}
  if(!prefix)throw Error('Upload outcome uncertain. Inspect the active deployment before retrying.');
  for(let i=0;i<25;i++){
   const active=await state(previous.d);
   if(active.d.id===previous.d.id){await new Promise(r=>setTimeout(r,2000));continue;}
   if(!active.d.id.startsWith(prefix)||!isDeepStrictEqual(active.files,goal))throw Error('Production differs from the submitted release. Inspect Pages immediately.');
   if((await read('/deployments/'+previous.d.id)).latest_stage?.status!=='success')throw Error('Previous deployment requires a manual rollback check.');
   return active;
  }
  throw Error('Cloudflare deployment pending. Run doctor before another upload.');
 }};
}
