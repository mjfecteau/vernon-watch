import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import path from 'node:path';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
const read=f=>fs.readFileSync(f,'utf8');
const references=JSON.parse(read(new URL('./reference-pdfs.json',import.meta.url)));
const keep=new Set(['src','site','test','tools','migrations']);
function regular(p){
 const stat=fs.lstatSync(p);
 if(!stat.isDirectory()&&!stat.isFile())throw Error('Remove symlinks or special files from the build inputs.');
 return stat.isDirectory();
}
function copyInputs(src,dest,filter){
 fs.cpSync(src,dest,{recursive:true,mode:fs.constants.COPYFILE_FICLONE,filter:p=>{
  const parts=path.relative(src,p).split(path.sep);
  if(!parts[0])return true;
  if(parts[0]!=='site'&&parts.some(k=>k.startsWith('.')||k==='node_modules'))return false;
  if(!filter(parts,p))return false;
  regular(p);
  return true;
 }});
}
// The published checkout is redacted. Keep the approved worker, archive and
// editorial inputs separate. Copy only data from optional external sources.
export function stage(root,dest,{archive,news}={}){
 if(!regular(root))throw Error('Use a project directory as the source root.');
 copyInputs(root,dest,([folder,child],p)=>{
  if(folder==='evaluation')return !child||['questions.mjs','quality-rubric.mjs','quality-extended.mjs','quality-run.mjs'].includes(child);
  if(folder==='site'&&(child==='records-index'||(archive&&(child==='corpus.json'||p.endsWith('.pdf')))))return false;
  return keep.has(folder)||(!child&&/\.(?:js|css|html|json|toml)$/.test(folder));
 });
 if(archive){
  if(!regular(archive))throw Error('Use a site directory for the archive.');
  copyInputs(archive,path.join(dest,'site'),(parts,p)=>regular(p)||parts.join('/')==='corpus.json'||p.endsWith('.pdf'));
 }
 if(news){
  if(regular(news))throw Error('Provide a reviewed bilingual news JSON file.');
  fs.copyFileSync(news,path.join(dest,'news.json'));
 }
 if(!fs.existsSync(path.join(dest,'site/corpus.json')))throw Error('Missing private corpus. Select a populated source root or supply --archive with the PDFs and corpus.json.');
}
export function trusted(root){
 const config=read(path.join(root,'wrangler.toml'));
 const owner=read(path.join(root,'src/worker.js')).match(/const OWNER=['"]([^'"]+)['"]/);
 if(!owner||/example\.(com|org|net)$/i.test(owner[1])||/YOUR_|PLACEHOLDER/.test(config)||!/^name\s*=\s*"mvpdrecords"/m.test(config))throw Error('Public template or placeholder configuration detected. Use the private production source.');
}
export function build(root){
 const env={PATH:process.env.PATH,HOME:path.dirname(root),NO_COLOR:'1',LANG:'en_US.UTF-8'};
 const run=(args)=>spawnSync(process.execPath,args,{env,cwd:root,timeout:180000,maxBuffer:16000000,encoding:'utf8'});
 const result=run(['build.js']);
 if(result.status!==0){
  if(result.error?.code==='ETIMEDOUT')throw Error('Build stalled. Check disk space and download cloud-only source files locally.');
  throw Error('Build failed. Check the source audit and run node build.js on an isolated copy for details.');
 }
 const tests=fs.readdirSync(path.join(root,'test')).filter(f=>f.endsWith('.test.js')).sort();
 if(!tests.length)throw Error('Missing release tests.');
 const out=run(['--test','--test-reporter=tap',...tests.map(f=>'test/'+f)]);
 const passed=Number(out.stdout?.match(/^# pass (\d+)/m)?.[1]);
 if(out.status!==0||!passed||!/^# fail 0$/m.test(out.stdout)||!/^# skipped 0$/m.test(out.stdout)||!/^# cancelled 0$/m.test(out.stdout))
  throw Error('Release test failures or skips. Run npm test in a populated checkout and review failures privately.');
 // The release's scored cases are deliberately independent of the test count.
 // The scratch report contains identifiers and failure classes only.
 const report=path.join(path.dirname(root),'score.json');
 if(!fs.existsSync(path.join(root,'evaluation/quality-run.mjs')))throw Error('Missing evaluation/quality-run.mjs. Supply the reviewed benchmark with the build inputs.');
 const evaluation=run(['evaluation/quality-run.mjs',root,report]);
 if(evaluation.status!==0)throw Error('Offline evaluation failed. Check the reviewed archive and question count.');
 const score=JSON.parse(read(report));
 if(score.version!==2||score.summary?.total!==2000||score.summary.passed!==2000||score.bySuite?.baseline?.passed!==500||score.bySuite?.extended?.passed!==1500||score.networkAttempts!==0||score.citations?.invalidLinks!==0||
   !['en','es'].every(k=>score.byLanguage?.[k]?.passed===1000 && score.byLanguage[k].total===1000))
  throw Error('Bilingual evaluation failed. Run npm run evaluate:archie to inspect the failed checks.');
 return passed;
}
export async function manifest(site){
 const {createBLAKE3}=await import('hash-wasm');
 const hash=await createBLAKE3(),files={},digests={};
 for(const rel of fs.readdirSync(site,{recursive:true}).sort()){
  const full=path.join(site,rel);
  if(regular(full))continue;
  const key='/'+rel.split(path.sep).join('/');
  if(key.includes('/.')||/(?:^|\/)(?:wrangler\.|node_modules\/)|\.(?:log|toml|pem|key|bak|sqlite|map|env|zip|gz)$/i.test(key))
   throw Error('Unexpected configuration, hidden file or private artifact in the site.');
  const bytes=fs.readFileSync(full);
  digests[key]=sha(bytes);
  if(key==='/_worker.js'||key==='/_headers')continue;
  files[key]=hash.init().update(bytes.toString('base64')).update(path.extname(key).slice(1)).digest('hex').slice(0,32);
 }
 for(const [k,v] of Object.entries(references))if(digests[k]!==v)throw Error('A reference PDF differs from the reviewed copy. Check guide and Reading Room documents.');
 for(const k of ['/_worker.js','/_headers','/index.html','/es/index.html','/corpus.json'])if(!digests[k])throw Error('Incomplete build output.');
 return {files,digests,digest:sha(JSON.stringify(digests))};
}
export function compare(current,candidate){
 const old=Object.keys(current),next=Object.keys(candidate);
 if(old.length!==next.length||old.some(k=>!Object.hasOwn(candidate,k)))throw Error('File inventory changed. Review additions and removals separately before publishing.');
 const delta=old.filter(k=>current[k]!==candidate[k]).sort();
 if(delta.some(k=>k.endsWith('.pdf')||k==='/corpus.json'||k.startsWith('/records-index/')))throw Error('This release changes the records archive. Review the data update separately.');
 return delta;
}
export function authorize(values,baseline,artifact){
 if(values.expect!==baseline||values.digest!==artifact)throw Error('Plan mismatch. Run plan and check the production ID and exact build digest.');
}
