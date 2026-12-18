import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';

const read = file => JSON.parse(readFileSync(file,'utf8'));
const {records,notices}=read('summaries.json');
const packets=read('packets.json').rows;
const ia='93208e3963abea6aba74';
const responseTime='ca314e45de5f182ffc67';
async function ask(content,es=true) {
 const origin='https://vernonwatch.com';
 const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages:[{role:'user',content}]})
 }),{});
 assert.equal(r.status,200);
 return (await r.json()).choices[0].message.content;
}

test('IA-2020-6 links the stop, four exonerations and the handwritten disposition in both languages',async()=>{
 // PDF pages 12–13 have printed numbers 13–14. Badge 2034 is Hylton on PDF page 2 and Hilton on 12.
 const summary=records[ia];
 assert.equal(summary.who.length,9);
 for(const es of [false,true]){
  const answer=await ask(es?'¿Qué pasó en IA-2020-6?':'What happened in IA-2020-6?',es);
  for(const name of ['Castelhano','Hylton','Scimia','Sanchez'])assert.ok(answer.includes(name),name);
  const who=await ask(es?'¿Quiénes participaron en IA-2020-6?':'Who was involved in IA-2020-6?',es);
  for(const name of ['Richard Castelhano','Tariq Hylton','Nicholas Scimia','Andres Sanchez'])assert.ok(who.includes(name),name);
  const full=await ask(es?'¿Cuál fue el resultado de IA-2020-6?':'What was the outcome of IA-2020-6?',es);
  for(const p of [2,3,9,12,13])assert.ok(answer.includes('/library/originals/'+ia+'.pdf#page='+p+')'),'Missing IA-2020-6 PDF page '+p);
  assert.match(answer,es?/causa probable/:/probable cause/);
  assert.match(answer,es?/Exoneró a otros cuatro agentes/:/exonerated four other officers/);
  assert.match(full,/2034.*Hilton/);
  assert.match(full,es?/40 horas a Abreu.*40 a Griffin.*32 a Patterson.*16 .*Cheron y Braig.*recomendado.*32 horas/:/40 hours each for Abreu and Griffin.*32 for Patterson.*16 each for Cheron and Braig.*recommended 32 each/);
  assert.doesNotMatch(answer,/con desnudo|intervención|horas acumuladas|se comprobó/i);
 }
 // Three individual signed reports, each a document about the same matter.
 for(const [id,hours] of [['4752d16f93edeadf6806',16],['3ca2c7ce2c630d08ef28',40],['13528bf4bdf663116e4e',40]]){
  const r=records[id];
  assert.ok(r.result[0].includes(hours+' hours of accrued time'));
  assert.ok(r.result[1].includes(hours+' horas del saldo de tiempo acumulado'));
  assert.deepEqual(r.sources[0],[id,1]);
  assert.ok(r.sources.some(([key,p])=>key===ia&&p===13));
 }
});
test('The Abreu response time is approximate and cites the page documenting arrival',async()=>{
 for(const es of [false,true]){
  const text=await ask(es?'¿Qué pasó en 93-2016-18?':'What happened in 93-2016-18?',es);
  assert.match(text,es?/irrumpido en una vivienda.*unos 10 minutos.*llegada de Abreu/:/home invasion.*about 10 minutes.*Abreu arrived/);
  assert.doesNotMatch(text,/\brobo\b/);
  assert.ok(text.includes('/library/originals/'+responseTime+'.pdf#page=7)'));
 }
});
test('Spanish reports distinguish allegations, personnel counseling and departmental findings',()=>{
 for(const item of [...Object.values(records),...Object.values(notices),...packets]){
  const text=item.what[1]+' '+item.result[1];
  assert.doesNotMatch(text,/registros? con desnudo|horas acumuladas|quejas? civil(?:es)?\b|\bcomprobó\b|acusaci(?:ón|ones)|orientación/iu);
 }
 const result=id=>packets.find(p=>p.id===id).result[1];
 assert.match(result('018'),/prolongaron la detención/);
 assert.match(result('039'),/consideró fundada la alegación/);
 assert.match(result('031'),/asesoramiento correctivo/);
});
test('Spanish catalogue totals distinguish PDFs, decisions and provisional packets',async()=>{
 for(const q of ['¿Qué registros hay en esta colección?','¿Cuántos documentos hay en la biblioteca?','¿Cuántos archivos hay en el catálogo?','¿Cuántos documentos hay en la biblioteca de quejas?']){
  const answer=await ask(q);
  const overview=q==='¿Qué registros hay en esta colección?';
  for(const n of [355,55,410])assert.match(answer,new RegExp('\\b'+n+'\\b'),answer);
  assert.doesNotMatch(answer,/memo\.pdf|provisionales/);
  assert.doesNotMatch(answer,/quejas civiles|requieren revisión visual/);
 }
});
