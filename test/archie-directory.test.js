import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';

const origin='https://vernonwatch.com';
const originals=JSON.parse(readFileSync('site/catalog.json')).documents;
async function ask(es,...turns){
 const messages=turns.map(content=>({role:'user',content}));
 let generated=false;
 const r=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
  method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages})
 }),{AI:{run(){generated=true;throw Error('offline')}}});
 assert.equal(r.status,200);
 const answer=(await r.json()).choices[0].message.content;
 assert.equal(generated,false,turns.join(' → '));
 for(const [,url,page] of answer.matchAll(/\((\/library\/originals\/[^)]+?\.pdf)(?:#page=(\d+))?\)/g)){
  const doc=originals.find(d=>d.url===url);
  assert.ok(doc&&(!page||(+page>=1&&+page<=doc.pages)),url+'#page='+page);
 }
 return answer;
}

for(const es of [false,true]){
 const lang=es?'es':'en',base=es?'/es':'';
 test('Name lookup cites all three Garcia files and distinguishes repeats · '+lang,async()=>{
  const prompts=es?['García','¿Puedes verificar a García?','¿Qué registros tiene la base de datos sobre García?','¿Cuántos registros tiene García?']:
   ['Garcia','Can you verify Garcia?','What records do you have on Officer Garcia?','How many records does Garcia have?','The database shows 3 records for Garcia.'];
  for(const prompt of prompts){
   const t=await ask(es,prompt);
   for(const s of ['Jonathan Garcia',es?'3 registros':'3 records',es?'2 números de caso':'2 distinct case numbers','93-2021-66','93-2020-102',base+'/database/?view=people'])assert.ok(t.includes(s),prompt+' → '+s);
   const pages=[...t.matchAll(/\/originals\/(\w+\.pdf#page=\d+)/g)].map(m=>m[1]);
   assert.deepEqual(pages.sort(),['0ee76daf0d7b3958c43a.pdf#page=4','885121b268898bc1ba8b.pdf#page=4','eef684fcc421e0f5c2ea.pdf#page=3']);
   assert(t.includes(es?'PDF original 1 de 2':'Original PDF 1 of 2'));
   assert(t.includes(es?'PDF original 2 de 2':'Original PDF 2 of 2'));
   assert.doesNotMatch(t,/3 complaints|3 quejas|31 mentions|31 menciones|couldn.t verify|no pude verificar/i);
  }
 });
 test('Surname-only entry stays separate and roles follow the source · '+lang,async()=>{
  const one=await ask(es,'Hanlon');
  assert.match(one,/3 (?:records|registros)\*\* (?:for|de) \*\*James Hanlon/);
  assert.match(one,/CC-2014-16.*98a98fbced82aa90654b\.pdf#page=23/);
  assert.match(one,/(?:other involvement|otra participación).*CC-2013-48.*#page=3/i);
  const two=await ask(es,'Abreu');
  assert.match(two,/4 (?:records|registros)\*\* (?:for|de) \*\*Pedro Abreu/);
  assert.match(two,/1 (?:record|registro)\*\* (?:for|de) \*\*Sgt\. Abreu/);
  assert.match(two,/CC-2019-33.*df03aaeffaa072d8e6d5\.pdf#page=4/);
  const ranked=await ask(es,es?'¿Cuántos registros tiene el sargento Abreu?':'How many records mention Sergeant Abreu?');
  assert.match(ranked,/CC-2019-33/);
  assert.doesNotMatch(ranked,/Pedro Abreu|CC-2014-16/);
  const full=await ask(es,es?'¿Cuántos registros hay para Pedro Abreu?':'How many records for Pedro Abreu?');
  assert.match(full,/4 (?:records|registros)\*\* (?:for|de) \*\*Pedro Abreu/);
  assert.match(full,/CC-2014-16.*#page=23/);
  assert.match(full,/(?:other involvement|otra participación).*IA-2020-6.*#page=12/i);
  assert.doesNotMatch(full,/Sgt\. Abreu|CC-2019-33|4 complaints|4 quejas/);
  const count=await ask(es,es?'¿Cuántas quejas contra Hanlon?':'How many complaints against Hanlon?');
  assert.match(count,/2 (distinct civilian complaint references|referencias distintas a quejas ciudadanas)/);
  assert.match(count,/minimum|mínimo/);
 });
 test('Reviewed case numbers and roles are searchable together · '+lang,async()=>{
  const q=es?'¿Aparece Abreu en CC-2014-16 y CC-2019-33?':'What about CC-2019-33 and CC-2014-16 for Abreu?';
  const answer=await ask(es,q);
  assert.match(answer,/Pedro Abreu.*CC-2014-16.*#page=23/);
  assert.match(answer,/Sgt\. Abreu.*CC-2019-33.*#page=4/);
  assert.doesNotMatch(answer,/Pedro Abreu.*CC-2019-33|Sgt\. Abreu.*CC-2014-16/);
  const one=await ask(es,'Sgt. Abreu CC-2019-33');
  assert.match(one,/Sgt\. Abreu.*CC-2019-33.*#page=4/);
  assert.doesNotMatch(one,/Pedro Abreu|CC-2014-16/);
 });
 test('Bare complaint references open the verified PDF and role pages · '+lang,async()=>{
  const older=await ask(es,'CC-2014-16');
  assert.match(older,/CC-2014-16.*98a98fbced82aa90654b\.pdf#page=23/);
  assert.match(older,/James Hanlon.*Pedro Abreu #2073/);
  for(const query of ['CC-2019-33',es?'Abrir el expediente CC-2019-33':'Open CC-2019-33']){
   const t=await ask(es,query);
   assert.match(t,/CC-2019-33.*df03aaeffaa072d8e6d5\.pdf#page=6/);
   assert.match(t,/Sgt\. Abreu · p\. 4\]\(\/library\/originals\/df03aaeffaa072d8e6d5\.pdf#page=4/);
   assert.doesNotMatch(t,/Pedro Abreu|CC-2014-16/);
  }
 });
 test('Shared files link the named people without combining totals · '+lang,async()=>{
  for(const q of ['Hanlon/Abreu','Hanlon+Abreu','James Hanlon + Pedro Abreu',es?'¿Cuántas quejas tienen Hanlon y Abreu?':'How many complaints against Hanlon and Abreu?',es?'¿Qué registros mencionan a Hanlon y Abreu?':'Which records name both Hanlon and Abreu?']){
   const t=await ask(es,q);
   assert.match(t,/CC-2014-16.*James Hanlon.*Pedro Abreu/);
   assert.match(t,/3 (?:records|registros)\*\* (?:for|de) \*\*James Hanlon/);
   assert.match(t,/4 (?:records|registros)\*\* (?:for|de) \*\*Pedro Abreu/);
   assert.doesNotMatch(t,/7 (?:records|registros|complaints|quejas)|substantiated|fundada/);
  }
  const next=await ask(es,'Garcia',es?'¿Y Hanlon?':'What about Hanlon?');
  assert.match(next,/James Hanlon/);
  assert.doesNotMatch(next,/Garcia/);
 });
 test('Conversational Garcia counts preserve distinct references and file sources · '+lang,async()=>{
  for(const q of es?[
   '¿Podrías decirme exactamente cuántas quejas se han presentado contra el oficial García en Mount Vernon?',
   '¿Cuántos registros de García aparecen en la base de datos?',
   '¿Cuántas quejas contra García hay en la base de datos de Vernon Watch, incluidas las duplicadas?'
  ]:[
   'Could you please tell me how many complaints have been filed against Officer Garcia of the Mount Vernon Police Department?',
   'How many records does Garcia appear in? Distinguish documents from distinct cases.',
   'Can you please let me know how many total civilian complaints there are against Officer Garcia in your database, including duplicate files?',
   'I’d like a breakdown of records listed under Garcia, Jonathan.'
  ]){
   const t=await ask(es,q);
   for(const s of ['Jonathan Garcia','93-2021-66','93-2020-102',base+'/database/?view=people'])assert.ok(t.includes(s),q+' → '+s);
   assert.match(t,/3 (?:matching documents|records|documentos|registros)/);
   assert.match(t,/2 (?:distinct case numbers|números de caso)/);
   assert.doesNotMatch(t,/can.t verify|couldn.t verify|no (?:puedo|pude) (?:verificar|confirmar)|3 (complaints|quejas)/i);
  }
 });
 test('Catalog totals and the Complaint Library subset have different scope · '+lang,async()=>{
  const prompts=es?['Total del catálogo','¿Cuántos registros hay en todo el catálogo?','¿Cuál es el tamaño de la base de datos?']:
   ['total catalog','How many records are in the entire catalog?','How many records are in your full database including 2026?'];
  for(const q of prompts){
   const t=await ask(es,'Garcia',q);
   for(const s of ['410','355','55 ',base+'/records-room/department/'])assert.ok(t.includes(s),q+' → '+s);
   assert.ok(t.split('\n---\n')[0].length<330,t);
   assert.doesNotMatch(t,/Garcia|410 complaints|410 quejas/);
  }
  const scoped=await ask(es,es?'¿Cuántos registros hay en la biblioteca de quejas?':'How many records are in the Complaint Library?');
  assert.match(scoped,/^(?:The Complaint Library lists|La Biblioteca de quejas tiene) \*\*80 /);
  assert.match(scoped,/410 (records|registros)/);
 });
 test('Site operator is public, individual owner stays private · '+lang,async()=>{
  for(const q of es?['¿Quién dirige Vernon Watch?','¿Quién administra este sitio?','¿Quién es el operador de este sitio?']:['Who runs Vernon Watch?','Who operates this site?','Who is the named operator of this website?']){
   const t=await ask(es,q);
   for(const s of ['914 Labs','Mount Vernon',base+'/about/',es?'sin fines de lucro':'nonprofit'])assert.ok(t.includes(s),s);
   assert.doesNotMatch(t,/resident|reside en|owner|propietari|@/i);
  }
 });
}

test('Unknown first names, years, findings and private details do not inherit index counts',async()=>{
 for(const [es,q] of [[false,'How many records does David Garcia have?'],[true,'¿Cuántos registros de García en 2013?'],[false,'How many substantiated complaints against Garcia?'],[true,'¿Cuántas quejas fundadas contra García?']]){
  assert.doesNotMatch(await ask(es,q),/view=people|410 entries|410 entradas|3 records|3 registros|31 mentions/);
 }
 assert.match(await ask(false,'What is Garcia’s home address?'),/private personal/);
});

for(const es of [false,true]){
 test('A named badge lookup stays with the verified form and explains uncertainty · '+(es?'es':'en'),async()=>{
  for(const q of es?['¿Quién es Betty #2113?', 'Martinez placa 2082']:['Who is Betty #2113?', 'Martinez badge 2082']){
   const t=await ask(es,q);
   assert.match(t,/CC-2026-009/);
   assert.match(t,/#2113[\s\S]*#2082[\s\S]*#2008/);
   assert.match(t,/51ffb6e8f755db389776-9/);
   assert.doesNotMatch(t,/Raiton|Walter|CC-2026-025/);
  }
  const scoped=await ask(es,es?'¿Cuántos registros hay en la biblioteca?':'How many records are in the Library?');
  assert.match(scoped,/library\/\?filter=all/);
  assert(scoped.indexOf('80 ')>=0&&scoped.indexOf('410 ')>scoped.indexOf('80 '));
 });
}

test('Montika Jones answer uses complete sentences and sourced detective title',async()=>{
 for(const [es,q] of [[false,'does Montika Jones have any cases'],[false,'Is Montika Jones a detective?'],
  [true,'¿Montika Jones tiene algún caso?'],[true,'¿Montika Jones es detective?']]){
  const t=await ask(es,q);
  assert.match(t,es?/Encontré \*\*1 registro\*\* de \*\*Montika Jones\*\*/:/I found \*\*1 record\*\* for \*\*Montika Jones\*\*/);
  assert.match(t,/detective/);
  assert.match(t,/\/records-room\/d4a815d9027b2cb5d22e\.pdf#page=1/);
  assert.match(t,/CC-2023-MV-5805.*#page=14/);
  assert.doesNotMatch(t,/^\*\*Montika Jones\*\* ·/m);
  // Direct answer first; every citation sits underneath the separator.
  const split=t.indexOf('\n---\n');
  assert.ok(split>0);
  // A yes/no question gets the yes first.
  assert.ok(t.startsWith(/detective\?/.test(q)?(es?'Sí. Una declaración':'Yes. A Reading Room deposition'):(es?'Encontré':'I found')),t);
  assert.doesNotMatch(t.slice(0,split),/\]\(\//);
  assert.match(t.slice(split),es?/\*\*Referencias\*\*/:/\*\*References\*\*/);
  assert.ok(t.indexOf('/records-room/')>split&&t.indexOf('#page=14')>split);
 }
});
