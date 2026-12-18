import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const db=JSON.parse(readFileSync('packets.json','utf8'));
const origin='https://mvpdrecords.example';
async function ask(es,questions,AI){
 const messages=[questions].flat().flatMap((content,i)=>[...(i?[{role:'assistant',content:'Archive.'}]:[]),{role:'user',content}]);
 const reply=await handle(new Request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages})}),{AI});
 assert.equal(reply.status,200);
 return (await reply.json()).choices[0].message.content;
}
const email='support@914labs.dev';
test('Public profile and ownership answer different questions',async()=>{
 for(const q of ['What is 914 Labs?','Where is 914Labs based?','Is 914 Labs local?',['Who created Vernon Watch?','Where are they based?']]){
  const t=await ask(0,q);assert.match(t,/914 Labs is a Mount Vernon.based company/);assert.doesNotMatch(t,/resident|owner/);
 }
 for(const q of ['who owns 914 labs','Who is the owner of 914 Labs?', ['Who built this?','Who owns it?']]){
  const t=await ask(0,q);assert.match(t,/Mount Vernon resident/);
 }
 assert.match(await ask(0,['who owns 914 labs','what is their name?']),/name isn.t provided/);
 assert.match(await ask(1,'¿Qué es 914 Labs?'),/empresa con sede en Mount Vernon/);
 assert.match(await ask(1,'¿De quién es 914 Labs?'),/persona que reside en Mount Vernon/);
 assert.match(await ask(0,'Who made this?',{run:async()=>{throw Error('busy')}}),/914 Labs/);
});
test('Publisher support, without mixing website corrections and official filings',async()=>{
 for(const q of ['How do I send feedback?', 'Where can I leave a comment?', '¿Dónde puedo enviar sugerencias?', 'How do I share a concern about this site?', 'Can I send you documents to add to the Library?','I found an error in a record. How can I get it corrected?','How do I contact Vernon Watch?','Who can I contact if a PDF link is broken?','Can I ask for personal information to be removed?','¿Cómo aviso si un resumen tiene un error?','¿Dónde puedo enviar documentos?','¿Cómo eliminar datos personales?']){
  const t=await ask(q.includes('¿'),q);assert.ok(t.includes(email),q+' '+t);assert.doesNotMatch(t,/drive.google/);
 }
 for(const q of ['What is the complaint email address?','How do I file a complaint?','How do I submit a FOIL request?','Who do I contact at Internal Affairs?'])assert.ok(!(await ask(0,q)).includes(email),q);
 assert.match(await ask(0,'Can I send you documents to add to the Library?'),/description or a public link/);
 assert.match(await ask(0,'Can I ask for personal information to be removed?'),/sensitive details/);
});
test('Separate the nonprofit project from tax status, funding and the review board',async()=>{
 assert.match(await ask(0,'Who pays for Vernon Watch?'),/nonprofit endeavor.*don.t have a verified list/);
 assert.match(await ask(1,'¿Quién financia Vernon Watch?'),/iniciativa sin fines de lucro/);
 assert.match(await ask(0,'Is Vernon Watch a registered 501(c)(3)?'),/can.t confirm a legal or tax status/);
 assert.match(await ask(0,['What is the civilian review board?','Is it funded?']),/2018/);
});
test('Schedule, quality checks and unknown 2025 date',async()=>{
 for(const q of ['How often do you add records?','When will the 2025 complaints be complete?','How often do you publish records?'])assert.match(await ask(0,q),/no confirmed completion date/);
 assert.match(await ask(1,'¿Con qué frecuencia se agregan documentos?'),/fecha confirmada/);
 assert.match(await ask(0,'Who checks these summaries for mistakes?'),/AI-assisted.*checked.*support@/);
 assert.match(await ask(1,'¿Quién revisa los resúmenes?'),/ayuda de IA.*support@/);
});
test('Visitor tools and glossary stay useful without model access',async()=>{
 assert.match(await ask(0,['Are my chats saved?','How can I save a copy?']),/Print \/ Save PDF/);
 assert.match(await ask(0,'Is it free to use? Do I need an account?'),/without signing in/);
 assert.match(await ask(0,'What is the difference between the Reading Room and the Library?'),/\/library\/[\s\S]*\/records-room\//);
 assert.match(await ask(0,'How do I search by badge number?'),/Search records/);
 assert.match(await ask(0,'Why is my complaint missing?'),/incomplete/);
 assert.match(await ask(0,'What does BWC mean?'),/body-worn camera/);
 assert.match(await ask(0,'What does MVPD stand for?'),/Mount Vernon Police Department/);
});
test('Complaint retrieval is distinct from filing',async()=>{
 for(const q of ['How do I find a complaint?','Where can I find a complaint against an officer?','How do I find my case?','¿Cómo busco una queja?']){
  const t=await ask(q.startsWith('¿'),q);assert.match(t,/complaints=all[\s\S]*complaints=2026/);assert.doesNotMatch(t,/FormCenter/);
 }
 assert.match(await ask(0,'How do I file a complaint?'),/FormCenter/);
});
test('2026 selected findings include mixed assessments but never guess missing outcomes',async()=>{
 for(const [q,pat] of [['Which 2026 complaints were unsubstantiated?',/\bunsubstantiated\b/i],['Which 2026 complaints were unfounded?',/\bunfounded\b/i],['¿Qué quejas de 2026 no se comprobaron?',/\bunsubstantiated\b/i],['Which 2026 cases were exonerated?',/\bexonerat(ed|ion)\b/i]]){
  const t=await ask(q.startsWith('¿'),q);for(const d of db.rows)assert.equal(t.includes(d.ref),pat.test(d.result[0]),q+' '+d.id);
  assert.doesNotMatch(t,/group=S/);
 }
 for(const q of ['Which complaints have no outcome in 2026?','¿Qué quejas de 2026 no tienen resultado?',['2026 complaints','Which have no finding?']]){
  const t=await ask(0,q);assert.match(t,/20 .*group=U/s);assert.doesNotMatch(t,/group=S/);
 }
 assert.match(await ask(0,'Which 2026 parking complaints were unsubstantiated?'),/014.*031/);
});
test('Follow-ups keep the current year, filter and last case only',async()=>{
 const list=await ask(0,['What about the complaints in 2026?', 'How many were substantiated?','Which ones?']);
 assert.doesNotMatch(list,/2023/);for(const d of db.rows)assert.equal(list.includes(d.ref),d.group==='S');
 assert.match(await ask(0,['2026 complaints','How many were unsubstantiated?','Which ones?']),/7 packets.*013/s);
 assert.match(await ask(0,['CC-2026-020','What about 039?','Can I see the PDF?']),/039\.pdf/);
 assert.match(await ask(1,['CC-2026-020','¿Y 023B?','¿Puedo ver el PDF?']),/023B\.pdf/);
 const ia=await ask(0,['What happened in IA-2020-6?','Can I see the PDF?']);
 const local='/library/originals/93208e3963abea6aba74.pdf';
 const source=existsSync('site'+local)?local:'https://drive.google.com/file/d/12tx3ptqbQHK1DkIZiVfGzowmQNmLyKcQ/view';
 assert.ok(ia.includes('IA-2020-6')&&ia.includes(']('+source+'#page=12)'),ia);
 assert.doesNotMatch(await ask(0,['CC-2026-020','What is 914 Labs?','Show the original PDF']),/020\.pdf/);
 assert.doesNotMatch(await ask(0,['CC-2026-020','What about 2025?','Which ones?']),/020\.pdf|group=S/);
});

test('Every public footer offers a visible, localized mail link and developer credit',()=>{
 for(const base of ['site/','site/es/'])for(const part of ['index.html','404.html',...['app','news','guide','library','records-room','records-room/department','database'].map(p=>p+'/index.html')]){
  const html=readFileSync(base+part,'utf8');
  const footer=html.match(/<footer\b[^>]*>([\s\S]*?)<\/footer>/)[1];
  assert.equal(footer.split('data-site-feedback').length,2,base+part);
  assert.ok(footer.includes('href="mailto:'+email+'">'+email+'</a>'),base+part);
  assert.ok(footer.includes(base==='site/'?'Feedback, comments, submissions or concerns':'Comentarios, sugerencias, envío de documentos o inquietudes'));
  assert.ok(footer.includes(base==='site/'?'Developed by 914 Labs':'Desarrollado por 914 Labs'));
 }
});
