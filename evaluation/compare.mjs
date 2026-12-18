import {readFileSync,writeFileSync} from 'node:fs';
import {strict as assert} from 'node:assert';

const [beforeFile,afterFile,markdownFile]=process.argv.slice(2);
if(!beforeFile||!afterFile)throw Error('Usage: node evaluation/compare.mjs <before.json> <after.json> [report.md]');
const [before,after]=[beforeFile,afterFile].map(path=>JSON.parse(readFileSync(path,'utf8')));
for(const key of ['node','platform','arch','dataHash','runnerHash','rubricHash','repetitions','uniqueQuestions','dialogues']){
  assert.deepEqual(before[key],after[key],key+' changed. Re-run the benchmarks on the same fixtures with the same runner.');
}
for(const report of [before,after]){
  assert.equal(report.networkAttempts,0,'A network call was attempted');
  assert.equal(report.results.length,report.summary.questions);
  assert.ok(report.uniqueQuestions>=100,'Fewer than 100 distinct prompts');
}
assert.deepEqual(before.results.map(r=>[r.key,r.question]),after.results.map(r=>[r.key,r.question]),'Cases do not align');
const changed=after.results.map((r,i)=>({...r,previous:before.results[i].pass}));
const fixed=changed.filter(r=>r.pass&&!r.previous),regressed=changed.filter(r=>r.previous&&!r.pass);
const failures=changed.filter(r=>!r.pass);
const {summary:a}=before,{summary:b}=after;
const pc=r=>(100*r.passed/r.questions).toFixed(1)+'%';
const score=r=>r.passed+'/'+r.questions;
const changes=(x,y)=>((y>x?'+':'')+(y-x));
const row=(label,x,y)=>'| '+[label,score(x),score(y),changes(x.passed,y.passed)].join(' | ')+' |';
const ease=s=>s.replace(/[|\n\r]/g,' ');
const pageRate=d=>d.pageLinks+' page links among '+d.pdfLinks+' PDF links';
const runNote=r=>r.results.find(x=>x.area==='fault'&&x.key.startsWith('interrupted'))?.modelStream?'a truncated SSE response':'a transport error from a non-streaming binding';
const parts=[
  '# Archie evaluation',
  '',
  'The original worker passed **'+score(a)+'** checks ('+pc(a)+'). The candidate passed **'+score(b)+'** ('+pc(b)+'). Of the paired turns, '+fixed.length+' improved and '+regressed.length+' regressed.',
  '',
  'The suite sent '+before.uniqueQuestions+' distinct English and Spanish questions across '+before.dialogues+' scenarios. Some questions recur after different prompts so the answer depends on the conversation. Each turn had to pass in all '+before.repetitions+' runs.',
  '',
  '| Scope | Original | Candidate | Change in passes |',
  '|---|---:|---:|---:|',
  ...Object.entries({officer:'Officer counts and role distinctions',statistics:'Collection and outcome totals',history:'Complaint histories and notices',dialogue:'Rankings and follow-ups',ambiguity:'Ambiguous names',typo:'Misspellings',unsupported:'Unsupported requests and privacy',guide:'Guidance and operator',year:'Year filters',packet:'Packet findings and original pages',citation:'Specific citations',fault:'Provider faults'}).map(([k,label])=>row(label,before.byArea[k],after.byArea[k])),
  row('All turns',a,b),
  row('English',before.byLanguage.en,after.byLanguage.en),
  row('Spanish',before.byLanguage.es,after.byLanguage.es),
  '',
  '## Local latency',
  '',
  '| Full worker response | Original | Candidate |',
  '|---|---:|---:|',
  '| Median | '+a.medianMs+' ms | '+b.medianMs+' ms |',
  '| 95th percentile | '+a.p95Ms+' ms | '+b.p95Ms+' ms |',
  '| Responses timed | '+a.timed+' | '+b.timed+' |',
  '',
  'Timing starts immediately before the local worker call and ends when the response body has been read. It includes archive access and the worker’s database operations against in-memory SQLite. It excludes setup, network and browser rendering. These measurements cannot establish production latency, hosted model accuracy, time to first token, costs or capacity. The provider tests inject errors immediately and do not wait through a real outage.',
  '',
  '## Evidence and limitations',
  '',
  'Each dialogue passed its actual preceding replies to the next turn. The checks use the reviewed catalog, complaint references, outcomes in bilingual summaries, original PDF paths, document page limits and selected explicit source pages. The original returned '+pageRate(a)+'. The candidate returned '+pageRate(b)+'. Link totals count repeated links once per appearance in the final repetition. Link volume does not measure accuracy.',
  '',
  'The suite verifies required facts and citations and rejects specific contradictions. A pass does not certify every possible claim, the historical accuracy of a source, or the accuracy of untested language. Packet and summary checks intentionally require the reviewed text in deterministic mode. No live service or production user data was used.',
  '',
  'The four fault scenarios simulate unavailability, a rate limit, timeout and interrupted transport on a Cloudflare binding. For the interruption the original encountered '+runNote(before)+' and the candidate encountered '+runNote(after)+'. The fault scenarios require a provider attempt, safe completion and a link to an original file. Separate router tests cover failover between providers.',
  '',
  '## Reproducibility',
  '',
  '- Node '+before.node+' on '+before.platform+' '+before.arch,
  '- Original worker SHA-256 '+before.workerHash,
  '- Candidate worker SHA-256 '+after.workerHash,
  '- Archive fixtures SHA-256 '+before.dataHash,
  '- Question rubric SHA-256 '+before.rubricHash,
  '- Evaluation runner SHA-256 '+before.runnerHash,
];
if(failures.length){
  parts.push('','## Unmet checks','');
  for(const r of failures)parts.push('- '+r.key+' — '+ease(r.question)+' ('+ease(r.failures.join(', '))+')');
}
const report=parts.join('\n')+'\n';
if(markdownFile)writeFileSync(markdownFile,report);
console.log(report);
if(regressed.length || (failures.length&&process.env.EVAL_STRICT==='1'))process.exitCode=1;

