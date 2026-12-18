import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const summaries=JSON.parse(readFileSync('summaries.json'));
const files=JSON.parse(readFileSync('site/catalog.json')).documents;
function expectedPDF(source){
 if(source.id==='c890166677a8aa6267a0')return '/library/originals/CC-2023-MV-5805.pdf';
 const path='/library/originals/'+source.id+'.pdf';
 return existsSync('site'+path)?path:'https://drive.google.com/file/d/'+source.sourceId.replaceAll('_','%5F')+'/view';
}
const cc=JSON.parse(readFileSync('site/complaint-index.js','utf8').split('=')[1].trim().slice(0,-1));
const host='https://vernonwatch.com';
async function ask(q,es=false,AI){
 const res=await handle(new Request(host+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:host,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[q].flat().map(content=>({role:'user',content}))})}),{AI});
 assert.equal(res.status,200);
 return (await res.json()).choices[0].message.content;
}
test('Every Library ID yields the same bilingual fields and the right page links without inference',async()=>{
 assert.equal(Object.keys(summaries.records).length,350);
 for(const es of [false,true])for(const d of files){
  const x=summaries.records[d.id];
  const ref='VW-'+d.id.slice(0,8);
  const response=(await Promise.all((es?['Resumen de ','¿Quiénes participaron en ','¿Cuál fue el resultado de ']:['Summarize ','Who was involved in ','What was the outcome of ']).map(q=>ask(q+ref,es)))).join('\n');
  for(const text of [x.what[+es],x.result[+es],...x.who])assert.ok(response.includes(text),d.id+' '+text);
  assert.ok(response.includes('#record-'+d.id+'-1'));
  for(const [id,page] of x.sources){
   const source=files.find(s=>s.id===id);
   assert.ok(source&&page>0&&page<=source.pages);
   assert.ok(response.includes(']('+expectedPDF(source)+'#page='+page+')'),id);
  }
 }
});
test('Guide outcome examples cite the same originals and page numbers as the catalog',async()=>{
 for(const [question,id,page] of [
  ['How many complaints were substantiated?','5813605af975864b9d5e',2],
  ['How many complaints were substantiated?','d6c9bc4538af9ef6c975',2],
  ['How many were substantiated in 2015?','5de95cc056e1a679891b',7]
 ]){
  const expected=expectedPDF(files.find(x=>x.id===id))+'#page='+page;
  assert.ok((await ask(question)).includes(']('+expected+')'),expected);
 }
});
test('All reviewed CC files and notices answer who, what, outcome and source in each language',async()=>{
 for(const es of [false,true]){
  for(const {ref,primary} of cc){
   const x=summaries.records[primary[0]];
   for(const q of (es?['¿Quiénes participaron en ','¿Cuál fue la acusación en ','¿Qué pasó en ']:['Who was involved in ','What was the accusation in ','What happened in '])){
    const text=await ask(q+ref+'?',es);
    const who=/^(?:Who|¿Quiénes)/.test(q),happened=/^(?:What happened|¿Qué pasó)/.test(q);
    if(happened)assert.ok(text.includes(x.what[+es].split(' ').slice(0,8).join(' '))&&text.includes(x.result[+es].split(' ').slice(0,4).join(' ')),q+ref+' '+text);
    else assert.ok((who||text.includes(x.what[+es]))&&text.includes(x.result[+es]),q+ref+' '+text);
   }
  }
  for(const x of Object.values(summaries.notices)){
   const ref=x.refs[0];
   const text=await ask((es?'¿Cuál fue la acusación en ':'What was the accusation in ')+ref+'?',es);
   assert.ok(text.includes(x.what[+es])&&text.includes(x.sources[0][0]),ref);
  }
 }
});
test('Abreu record and the multi-officer investigation stay distinct, including follow-ups',async()=>{
 const ia='What happened in IA-20-06?';
 const t=await ask(ia);
 assert.match(t,/Mixed findings/);assert.match(t,/four other officers/);assert.match(t,/#page=13/);
 const u=await ask([ia,'Who was involved?','Show me the original complaint']);
 assert.match(u,/Original PDF/);assert.match(u,/#page=12/);assert.doesNotMatch(u,/2016-18/);
 const v=await ask('What was Pedro Abreu accused of in 2016?');
 assert.match(v,/written reprimand/);assert.match(v,/delay/);assert.match(v,/#page=2/);assert.doesNotMatch(v,/IA-2020/);
 const w=await ask('What was Pedro Abreu accused of?');
 assert.match(w,/Which file/);assert.match(w,/93-2016-18/);assert.match(w,/IA-2020-6/);
 const wrong=await ask('What happened to Detz in IA-2020-6?');
 assert.doesNotMatch(wrong,/Mixed findings/);
});
test('Model receives a single file and cannot replace the verified result',async()=>{
 let input;
 const t=await ask('What did the report say and decide in 93-2016-18?',false,{run:async(m,b)=>{
  input=JSON.parse(b.messages.at(-1).content);
  return {response:{fields:['result','what','who'],answer:'Fabricated penalty'}};
 }});
 assert.match(input.evidence.what,/delay/);assert.match(input.evidence.result,/written reprimand/);
 assert.ok(t.indexOf('Outcome')<t.indexOf('What was reported'));assert.doesNotMatch(t,/Fabricated/);
 const s=await ask('What did the report say and decide in IA-2020-6?',false,{run:async()=>({response:{fields:['bad'],answer:'Fabricated penalty'}})});
 assert.match(s,/Mixed findings/);assert.doesNotMatch(s,/Fabricated/);
});


test('All five decisions cite allegations in their own packets and preserve the notice disposition',async()=>{
 const cases={
  'CC-2012-18':[/Morrison.*tow/,/Morrison.*remolcar/,13,'Unfounded.'],
  'CC-2012-22':[/harassed.*ticket/,/acosaba.*multara/,4,'Exonerated.'],
  'CC-2013-03':[/Wilsea.*collar.*gun/,/Wilsea.*cuello.*arma/,7,'Exonerated.'],
  'CC-2017-18':[/De Benedictis.*harassed.*Petrillo Plaza.*Stewart/,/De Benedictis.*acosaba.*Petrillo Plaza.*Stewart/,3,'Exonerated.'],
  'CC-2018-11':[/yelled.*swore.*parking/,/gritó.*groserías.*estacionamiento/,3,'Unsubstantiated.']
 };
 const rows=JSON.parse(readFileSync('library-notices.json'));
 assert.equal(rows.length,Object.keys(cases).length);
 for(const {ref,url,review,form} of rows){
  const b=summaries.notices[ref],pair=cases[ref];
  assert.equal(b.result[0],pair[3]);
  for(const p of [1,form,review,pair[2]])assert(b.sources.some(([path,page])=>path===url&&page===p),ref+' p. '+p);
  for(const es of [false,true]){
   assert.match(b.what[+es],pair[+es]);
   const reply=await ask((es?'¿Cuál fue la acusación en ':'What was the accusation in ')+ref+'?',es);
   assert.ok(reply.includes(b.what[+es])&&reply.includes('#page='+review)&&reply.includes('#page='+form),ref);
  }
 }
});
