import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';

const origin='https://vernonwatch.com', records=JSON.parse(readFileSync('summaries.json')).records;
function conversation(es){
 const messages=[];
 return async content=>{
  messages.push({role:'user',content});
  const req=new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
   method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
   body:JSON.stringify({messages})
  });
  const res=await handle(req,{});
  assert.equal(res.status,200);
  const {message}=(await res.json()).choices[0];
  messages.push(message);
  return {text:message.content,kind:res.headers.get('X-Records-Result')};
 };
}

for(const es of [false,true]){
 const lang=es?'es':'en';
 test('Named count separates catalog files, repeated numbers and roster measures · '+lang, async()=>{
  const inputs=es?['¿Cuántas quejas contra García?', '¿Cuántas quejas tiene el agente Jonathan García?', '¿Cuántos documentos nombran a Jonathan García?']:
   ['How many complaints against Officer Garcia?','How many complaints does Jonathan Garcia have?','How many documents name Jonathan Garcia?'];
  for(const question of inputs){
   const ask=conversation(es);
   for(const q of [question,es?'¿Son duplicados?':'Are they duplicates?']){
    const {text,kind}=await ask(q);
    assert.equal(kind,'catalog');
    for(const value of ['Jonathan Garcia','350','93-2020-102','93-2021-66','5,183',...(es?
     ['3 documentos','2 asuntos','7 documentos','5 casos','31 menciones','No puedo confirmar']:
     ['3 matching documents','possibly 2 matters','7 documents','5 cases','31 mentions','I can’t verify'])])assert.ok(text.includes(value),q+' → '+value);
    const links=[...text.matchAll(/\/library\/originals\/([a-f0-9]+)\.pdf#page=(\d+)/g)].map(([,id,p])=>[id,+p]);
    assert.deepEqual(links.sort(),[['0ee76daf0d7b3958c43a',4],['885121b268898bc1ba8b',4],['eef684fcc421e0f5c2ea',3]]);
    assert.doesNotMatch(text,/drive\.google|VW-|_Redacted|\/guide\/|3 (?:complaints|quejas)/);
   }
   const outcome=await ask(es?'¿Cuántas se comprobaron?':'How many were substantiated?');
   assert.match(outcome.text,/Jonathan Garcia/);
   assert.doesNotMatch(outcome.text,/31 |CC-2023|28 reviewed/);
  }
 });
 test('Four turns preserve the source and reported role for the same case · '+lang,async()=>{
  for(const [ref,id,page] of [['93-2016-18','ca314e45de5f182ffc67',7],['IA-2020-6','93208e3963abea6aba74',12],['CC-2023-37','526409e63dbd1d0d5404',4]]){
   const ask=conversation(es),summary=records[id];
   const turns=es?['Resumen de '+ref,'¿Qué se alegó?','¿Se comprobó?','Muéstreme el original.']:
    ['Summarize '+ref,'What was alleged?','Was it substantiated?','Show me the original.'];
   for(const [i,q] of turns.entries()){
    const {text}=await ask(q);
    assert.ok(text.includes(ref),q+' → '+ref);
    assert.doesNotMatch(text,/VW-|_Redacted|drive\.google|\/guide\//);
    if(i===1)assert.ok(text.includes(summary.what[+es]));
    if(i===2)assert.ok(text.includes(summary.result[+es]));
    assert.ok(text.includes('/library/originals/'+id+'.pdf#page='+page+')'),q+' → '+ref);
   }
  }
  const names=await conversation(es)(es?'¿Qué ocurrió con Richard Castelhano en IA-2020-6?':'What happened to Richard Castelhano in IA-2020-6?');
  for(const value of ['Patterson','Castelhano','Hylton','Scimia','Sanchez','#page=12','#page=13'])assert.ok(names.text.includes(value),value);
  assert.match(names.text,es?/Exoneró/:/exonerated/);
 });
 test('Catalog scope distinguishes originals, decisions, packets and the shared memo · '+lang,async()=>{
  const q=es?'¿Cuántos archivos hay en la biblioteca?':'How many documents are in the catalogue?';
  const {text}=await conversation(es)(q);
  for(const n of ['355','55 ','410'])assert.ok(text.includes(n),n);
  assert.doesNotMatch(text,/410 (?:complaints|quejas)|355 (?:complaints|quejas)/);
 });
}

test('Unsupported qualifiers cannot silently fall back to catalog or roster counts',async()=>{
 for(const q of ['How many complaints against David Garcia?', 'How many force complaints against Garcia?', 'How many complaints against Jonathan Garcia in 2013?', '¿Cuántas quejas comprobadas contra García?']){
  const {text}=await conversation(false)(q);
  assert.doesNotMatch(text,/5,183|3 matching documents|3 documentos|31 mentions/);
 }
});
