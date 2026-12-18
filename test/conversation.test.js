import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const host='https://vernonwatch.com';
const facts=JSON.parse(readFileSync('site/complaint-index.js','utf8').trim().slice('const publicComplaints='.length,-1));
async function ask(q,answer,options={}){
 let input,attempts=0;
 const r=await handle(new Request(host+'/records-ai/'+(options.es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:host,'Content-Type':'application/json','CF-Connecting-IP':options.ip||crypto.randomUUID()},body:JSON.stringify({messages:[q].flat().map(content=>({role:'user',content}))})}),{AI:{run:async(name,body)=>{
  attempts++;
  input=JSON.parse(body.messages.at(-1).content);
  if(answer instanceof Error)throw answer;
  return {response:JSON.stringify({answer,refs:options.refs||input.evidence.records?.map(r=>r.ref)||[]})};
 }}});
 const text=(await r.json()).choices[0].message.content;
 return {text,input,attempts,route:r.headers.get('x-records-result')};
}
const generated='workers-ai-complaints',fallback='complaint-sources';
const detz='How many complaints does Detz have?';
test('The generated explanation can vary with the model, while references stay exact',async()=>{
 for(const a of ['I found 1 complaint mentioning this person. The department letter found no evidence of misconduct.','The letter reports no evidence of misconduct. I can verify 1 complaint reference here.']){
  const {text,route,input,attempts}=await ask(detz,a);
  assert.equal(attempts,1);assert.equal(route,generated);assert.ok(text.startsWith(a));
  assert.equal(input.evidence.distinctReferences,1);assert.equal(input.evidence.records.length,1);
  assert.doesNotMatch(JSON.stringify(input),/Detz|@|https?:|6317/i);
  assert.match(text,/library\/\?complaints=CC-2023-MV-5805/);
  for(const x of [1,3,5,14])assert.ok(text.includes('#page='+x+')'));
  assert.doesNotMatch(text,/#page=2\b/);
 }
});
test('Specific complaints use their own evidence even when a PDF contains two letters',async()=>{
 const q=[detz,'Was it substantiated?','What about 6317?'];
 const x=await ask(q,'The department letter says part of the complaint was founded. It describes a partial finding.');
 assert.equal(x.route,generated);
 assert.match(x.text,/CC-2023-MV-6317/);assert.match(x.text,/#page=2\b/);// The second letter in the shared PDF is about 6317. Only its URL contains 5805.
 assert.match(x.text,/CC-2023-MV-5805[.]pdf#page=2\)/);
 assert.doesNotMatch(x.text.replaceAll('/library/originals/CC-2023-MV-5805.pdf#page=2)',''),/5805|Joseph Detz/);
 const y=await ask([detz,'What years?','Was it substantiated?'],'The letter found no evidence of misconduct or policy violations.');
 assert.equal(y.route,generated);assert.doesNotMatch(y.text,/#page=2\b/);
});
test('The public complaint index and the AI evidence agree for every reference',async()=>{
 assert.equal(new Set(facts.map(r=>r.ref)).size,23);
 assert.equal(facts.filter(r=>r.stage==='unclear').length,5);
 for(const r of facts){
  const x=await ask('What was the outcome of '+r.ref+'?',new Error('unavailable'));
  assert.equal(x.route,fallback,r.ref);assert.equal(x.attempts,1);assert.equal(x.input.evidence.records[0].ref,r.ref);
  assert.equal(x.input.evidence.records.length,1);assert.ok(x.text.includes('/library/?complaints='+r.ref));
  if(r.source)assert.ok(x.text.includes('#page='+r.source[1]+')'));
  assert.ok(x.text.includes('#page='+r.primary[1]+')'));
 }
});
test('Mixed final findings require both outcomes and a matching reference',async()=>{
 const q='What happened in CC-2023-37?';
 const both='The final notice records a mixed result. It lists both exoneration and a substantiated finding.';
 assert.equal((await ask(q,both)).route,generated);
 for(const a of ['The complaint was substantiated.','The final notice says it was exonerated.',both+' The final decision is unknown.',both+' The officer was suspended.',both+' See page 37.',both+' In CC-2023-06.',both+' See https://example.com'])assert.equal((await ask(q,a)).route,fallback,a);
 assert.equal((await ask(q,both,{refs:['CC-2023-06']})).route,fallback);
});
test('Recommendations, reports, conflicting reviews and unknown dispositions stay qualified',async()=>{
 const q='What was the outcome of CC-2014-18?';
 const good='The reviewer recommended a substantiated classification. The final decision is unknown.';
 assert.equal((await ask(q,good)).route,generated);
 for(const a of ['The complaint was substantiated. The final decision is unknown.','The reviewer recommended a substantiated classification.',good+' It was substantiated.',good+' There was no police report.'])assert.equal((await ask(q,a)).route,fallback,a);
 assert.equal((await ask('What happened in CC-2023-10?','The internal review called it substantiated. The final outcome is unknown.')).route,generated);
 assert.equal((await ask('What happened in CC-2019-33?','The case was unfounded.')).route,fallback);
 assert.equal((await ask('What happened in CC-2015-45?','The outcome is unclear. I cannot verify a final decision here.')).route,generated);
 assert.equal((await ask('What happened in CC-2015-45?','It was unsubstantiated.')).route,fallback);
});
test('An evidence-only response replaces invented numbers, identities and outcomes',async()=>{
 for(const a of ['The letter found no evidence of misconduct. I found 3 complaints.','The letter found no evidence of misconduct. The complaint was unsubstantiated.','The letter shows no evidence of misconduct by Detz.','The letter found no evidence of misconduct. He was exonerated.','The letter found no evidence or sin pruebas of misconduct.']){
  const x=await ask(detz,a);
  assert.equal(x.route,fallback,a);assert.ok(!x.text.includes(a));assert.match(x.text,/CC-2023-MV-5805/);
 }
});
test('Minimum is for reviewed final notices only and includes the mixed complaint once',async()=>{
 const q='How many complaints were substantiated?';
 const {route,input,text}=await ask(q,'At least 2 reviewed complaints had a substantiated finding. One was mixed and included exoneration.');
 assert.equal(route,generated);assert.equal(input.evidence.minimumComplaintsWithSubstantiatedFinding,2);
 assert.equal(input.evidence.includingMixed,1);assert.match(text,/2023-37/);assert.match(text,/2023-06/);
 assert.equal((await ask(q,'At least 1 complaint was substantiated. The other had a mixed finding.')).route,fallback);
});
test('Spanish generation and links use the same public cases',async()=>{
 const q='¿Se comprobó la queja CC-2023-06?';
 const x=await ask(q,'Sí, el aviso final indica que la queja fue comprobada.',{es:true});
 assert.equal(x.route,generated);assert.equal(x.input.language,'Spanish');assert.match(x.text,/\/es\/library\/\?complaints=CC-2023-06/);
 assert.equal((await ask(q,'The final notice shows a substantiated finding.',{es:true})).route,fallback);
});
test('Unmatched years and private requests do not feed a complaint case to generation',async()=>{
 for(const q of ['How many complaints in 2026?', 'How many complaints against Detz in 2022?', 'What was the decision in my complaint?', 'What is the home address for Detz?']){
  const x=await ask(q,'');
  assert.notEqual(x.input?.evidence?.mode,'cases',q);assert.doesNotMatch(x.text,/CC-2026-|library\/\?complaints=CC-/);
 }
});


test('A partial finding applies to the investigation, never the department',async()=>{
 const q='What happened in CC-2023-MV-6317?';
 const x=await ask(q,'The department letter says the department was founded in part.');
 assert.equal(x.route,fallback);
 assert.equal(x.input.evidence.records[0].letterEvidence,'a portion of the investigation has been deemed founded');
 assert.equal((await ask(q,'The department letter says a portion of the investigation was deemed founded.')).route,generated);
});
test('Source links remain accessible when the model budget is exhausted',async()=>{
 const ip=crypto.randomUUID();
 const a='The department letter found no evidence of misconduct.';
 for(let i=0;i<5;i++)assert.equal((await ask(detz,a,{ip})).route,generated);
 const x=await ask(detz,a,{ip});
 assert.equal(x.attempts,0);assert.equal(x.route,fallback);
 // The deterministic answer leads; no unavailable-summary fragment, and
 // citations sit underneath the separated References heading.
 assert.ok(x.text.startsWith('I found **1 distinct civilian complaint reference**'));
 assert.doesNotMatch(x.text,/AI summary unavailable|Library sources ·/);
 const split=x.text.indexOf('\n---\n');assert.ok(split>0);
 assert.doesNotMatch(x.text.slice(0,split),/\]\(\//);
 assert.match(x.text.slice(split),/\*\*References\*\*[\s\S]*#page=1\b/);
});

test('Substantiated answer leads with the count and puts the fragment list underneath',async()=>{
 const q='How many complaints were substantiated?';
 const generatedAnswer='At least 2 reviewed complaints had a substantiated finding. One was mixed and included exoneration.';
 for(const answer of [generatedAnswer,new Error('unavailable')]){
  const {text,route}=await ask(q,answer);
  assert.equal(route,answer instanceof Error?fallback:generated);
  assert.ok(text.startsWith(answer instanceof Error?'At least 2 final notices have a substantiated finding':generatedAnswer),text);
  assert.doesNotMatch(text,/Library sources · AI summary unavailable|Final notices · verified minimum/);
  const split=text.indexOf('\n---\n');assert.ok(split>0);
  const lead=text.slice(0,split),refs=text.slice(split);
  assert.doesNotMatch(lead,/\]\(\//);
  assert.match(lead,/12 of 55 complaint files/);
  assert.match(refs,/\*\*References\*\*/);
  assert.match(refs,/Final notice · Exonerated · Substantiated · \[CC 2023-37\]/);
  assert.match(refs,/Final notice · Substantiated · \[CC 2023-06\]/);
  assert.equal((text.match(/At least 2 final notices/g)||[]).length,answer instanceof Error?1:0);
 }
});
