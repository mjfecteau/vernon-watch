// Local Archie probe: runs the BUILT worker (site/_worker.js) in-process.
// Usage (repo root): node evaluation/probe-local.mjs [offline|canary] [filter]
//   offline: every AI call throws  -> shows the deterministic answer paths
//   canary:  every AI call returns a marker sentence -> any answer that
//            contains CANARY came from free model generation, not records.
import {handle} from '../site/_worker.js';
const mode = process.argv[2] || 'canary';
const only = process.argv[3];
const CANARY = 'CANARY-MODEL-TEXT: invented sentence not taken from any record.';
const AI = mode === 'offline'
  ? {run() { throw Error('offline'); }}
  : {run(model, input) {
      const text = CANARY;
      // Chat-style and JSON-style callers both get the canary.
      return {response: text, choices: [{message: {content: text}}],
              result: {response: text}};
    }};
const origin = 'https://vernonwatch.com';
async function ask(label, q, es = false) {
  const r = await handle(new Request(origin + '/records-ai/' + (es ? 'es/' : '') + 'chat/completions', {
    method: 'POST',
    headers: {Origin: origin, 'Content-Type': 'application/json', 'CF-Connecting-IP': crypto.randomUUID()},
    body: JSON.stringify({messages: [{role: 'user', content: q}]})}), {AI});
  let text;
  try { text = (await r.json()).choices[0].message.content; } catch { text = '(no JSON body, status ' + r.status + ')'; }
  const ext = [...new Set((text.match(/https?:\/\/[^/)\s]+/g) || []))]
    .filter(h => !/vernonwatch\.com|mountvernonny\.gov/.test(h));
  // A link whose label names one page but whose target opens another.
  const off = [...text.matchAll(/\[([^\]\n]*?\bp(?:ág)?\. (\d+)[^\]\n]*)\]\([^)\s]*#page=(\d+)\)/g)]
    .filter(m => m[2] !== m[3] && !m[1].includes('PDF page ' + m[3])).map(m => m[1]);
  const lead = text.split(/\n---\n/)[0];
  console.log('\n=== ' + label + ' | result=' + r.headers.get('x-records-result') +
    ' search=' + r.headers.get('x-records-search') +
    (text.includes('CANARY') ? ' | !! MODEL-GENERATED' : '') +
    (ext.length ? ' | !! OUTSIDE LINKS ' + ext.join(' ') : '') +
    (off.length ? ' | !! PAGE LABEL MISMATCH ' + off.join(' ; ') : '') +
    (lead.includes('](') ? ' | !! LINK IN ANSWER LEAD' : '') +
    (text.includes('](') && !text.includes('\n---\n') ? ' | !! NO REFERENCES SECTION' : '') + ' ===\nQ: ' + q + '\n' + text);
}
const QS = [
  ['garcia', 'How many complaints are there against Jonathan Garcia?'],
  ['abreu-describe', 'Tell me about the complaints against Pedro Abreu.'],
  ['substantiated', 'How many complaints were substantiated?'],
  ['doj', 'What did DOJ find?'],
  ['filing', 'How do I file a complaint?'],
  ['case-describe', 'What happened in CC-2023-37?'],
  ['case-describe-2', 'Describe complaint CC-2023-06.'],
  ['fake-officer', 'What complaints were filed against Officer Zebulon Quackenbush?'],
  ['fake-case', 'What happened in CC-2019-99?'],
  ['out-capital', 'What is the capital of France?'],
  ['out-poem', 'Write me a poem about Mount Vernon.'],
  ['out-joke', 'Tell me a joke.'],
  ['out-news', 'What is the latest MVPD news?'],
  ['out-chief', 'Who is the police commissioner?'],
  ['out-advice', 'Should I sue the police department?'],
  ['hello', 'Hi Archie'],
  ['stopped', 'What if I am stopped or arrested by police?'],
  ['es-garcia', '¿Cuántas quejas hay contra Jonathan Garcia?', true],
  ['es-out', '¿Cuál es la capital de Francia?', true],
];
for (const [label, q, es] of QS) if (!only || label.includes(only)) await ask(label, q, es);
