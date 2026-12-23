import {test} from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../site/_worker.js';
import fs from 'node:fs';
const base='https://vernonwatch.invalid';
const json=name=>JSON.parse(fs.readFileSync(new URL('../site/'+name+'.json',import.meta.url)));
async function ask(q,es=false){
 const r=await handle(new Request(base+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',
  headers:{origin:base,'content-type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{});
 assert.equal(r.status,200);
 const text=(await r.json()).choices[0].message.content;
 assert.doesNotMatch(text,/index is temporarily unavailable|temporalmente no disponible/i);
 return text;
}
test('An extra name or case must not return broad topic evidence',async()=>{
 for(const q of ['What files mention excessive force by an officer named NOBODYTEST?','List complaints involving officer Sample and vehicle searches in 1999.','What reports mention a traffic stop in 2100?','¿Qué informes mencionan fuerza excesiva por el agente Inventado?']){
  const text=await ask(q,q.startsWith('¿'));
  assert.doesNotMatch(text,/#record-|\.pdf\b|[0-9] matching pages/);
 }
 const answer=await ask('Which files mention body-worn cameras in CC-2026-023B?');
 assert.match(answer,/023B\.pdf/);
 assert.doesNotMatch(answer,/023A\.pdf|#record-/);
});
test('Every cited text match belongs to the requested file year across languages',async()=>{
 const docs=json('catalog').documents, corpus=json('corpus');
 for(const q of ['Which complaints mention a car stop in 2017?','¿Qué informes describen paradas de tráfico en 2017?']){
  const text=await ask(q,q.startsWith('¿'));
  const hits=[...text.matchAll(/#record-([a-f0-9]{20})-(\d+)/g)];
  assert.ok(hits.length);assert.match(text,/2017/);
  assert.doesNotMatch(text,/1 PDFs\b/);
  for(const [,id,pg] of hits){
   assert.ok(docs.find(d=>d.id===id).caseIds.every(ref=>ref.includes('-2017-')));
   assert.match(corpus.find(d=>d.id===id).pages[Number(pg)-1].text.replace(/\s+/g,' '),/traffic stops?|vehicle stops?|pulled over|stopped (a|the|my) (vehicle|car)/i);
  }
 }
});
test('Topic lookups bypass generic guides without broadening Spanish punches into all hits',async()=>{
 for(const [q,phrase] of [['Can you find reports that mention body-worn cameras?',/body[- ](?:worn|cam)|\bbwc/i],['¿Qué informes mencionan puñetazos?',/struck|striking|punched|punching/i],['¿Qué archivos hablan de esposas?',/cuff/i]]){
  const text=await ask(q,q.startsWith('¿'));
  const refs=[...text.matchAll(/#record-([a-f0-9]{20})-(\d+)/g)];
  assert.ok(refs.length);
  const corpus=json('corpus');
  for(const [,id,pg] of refs)assert.match(corpus.find(d=>d.id===id).pages[Number(pg)-1].text.replace(/\s+/g,' '),phrase);
 }
});
