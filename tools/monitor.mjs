// Only static public probes. No credentials, uploaded artifacts or user history.
import {probeSources} from './source-probes.mjs';
import {smoke} from './archie-smoke.mjs';
import {fileURLToPath} from 'node:url';
import {appendFileSync} from 'node:fs';
const root=fileURLToPath(new URL('../',import.meta.url));
const responses=await Promise.all([probeSources(root,{timeoutMs:10000}),smoke(fetch,{extended:true})]);
const checks=responses.flatMap(r=>r.checks);
const issues=checks.filter(c=>c.status!=='pass');
for(const check of checks)console.log(check.status,check.name,check.detail);
if(process.env.GITHUB_STEP_SUMMARY)appendFileSync(process.env.GITHUB_STEP_SUMMARY,
 '# Vernon Watch live checks\n\n'+checks.map(c=>'- '+c.name+' — '+c.status+' · '+c.detail).join('\n')+'\n');
for(const c of issues)console.log('::error title='+c.name+'::'+c.detail);
if(issues.length||checks.length!==25)process.exitCode=1;
