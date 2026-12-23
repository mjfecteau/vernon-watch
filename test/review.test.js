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
test('2026 fractions are based on distinct public packets and carry through follow-ups',async()=>{
 const s=db.rows.filter(r=>r.group==='S'),known=db.rows.filter(r=>r.group!=='U');
 assert.deepEqual([s.length,known.length,db.rows.length],[12,35,55]);
 for(const es of [false,true]){
  const h=es?['Cuantas quejas se comprobaron en 2026','Que porcentaje es eso']:['How many substantiated complaints were there in 2026?','What percentage is that?'];
  const answer=await ask(es,h);
  assert.ok(answer.includes(es?'12 de 55 (21,8%)':'12 of 55 (21.8%)'),answer);
  assert.match(answer,/group=S/);
  assert.match(answer,es?/provisionales/:/provisional/);
  for(const q of es?['¿Y qué porcentaje con resultados verificados?', '¿Y qué porcentaje de los 35 con resultados conocidos?']:['What percentage of those with known outcomes?', 'What percentage among the 35 with known outcomes?']){
   const reply=await ask(es,[...h,q]);
   assert.ok(reply.includes(es?'12 de 35 (34,3%)':'12 of 35 (34.3%)'),reply);
   assert.match(reply,/20/);
  }
  const list=await ask(es,[...h,es?'¿Cuáles?':'Which ones?']);
  for(const r of s) assert.ok(list.includes('complaints='+r.ref),r.ref);
 }
});
test('Breakdowns separate provisional assessments, other outcomes and unavailable decisions',async()=>{
 for(const es of [true,false]){
  const a=await ask(es,es?'Desglosa las quejas de 2026':'Break down 2026 complaints');
  for(const key of ['S','O','U']){
   const n=db.rows.filter(r=>r.group===key).length;
   assert.ok(a.includes('group='+key)&&a.includes((n*100/db.rows.length).toFixed(1).replace('.',es?',':'.')+'%'),a);
  }
 }
});
test('No outcome and explicitly unsubstantiated are separate searches',async()=>{
 for(const [es,q,w] of [[true,'Que porcentaje de las quejas de 2026 no se comprobaron','7 de 55 (12,7%)'],[true,'¿Qué porcentaje de las quejas de 2026 quedaron sin resultado?','20 de 55 (36,4%)'],[false,'What % of 2026 complaints had no verified outcome?','20 of 55 (36.4%)'],[false,'What percentage of 2026 complaints were unsubstantiated?','7 of 55 (12.7%)']]){
  const a=await ask(es,q);assert.ok(a.includes(w),a);
 }
});
test('Refuse unsupported populations and avoid attributing an archive-wide or final rate',async()=>{
 for(const q of ['What percentage of 2026 complaints about parking were substantiated?', 'What percentage of 2026 complaints resulted in final discipline?', 'What percentage of those 500 complaints in 2026 were substantiated?', 'What percentage were substantiated for Detz in 2026?', 'Compare 2023 and 2026 complaints', 'What percentage of CC-2026-020 was substantiated?']){
  assert.doesNotMatch(await ask(false,q),/\d%/,q);
 }
 assert.match(await ask(false,'What percentage of complaints were substantiated?'),/can’t calculate an archive-wide rate/);
 assert.match(await ask(true,'¿Qué porcentaje de las quejas se comprobaron?'),/todo el archivo/);
});
test('An incomplete year and a change of year cannot inherit a percentage',async()=>{
 for(const es of [true,false]){
  const h=es?['Que porcentaje de las quejas de 2026 fueron comprobadas']:['What percentage of the 2026 complaints were substantiated?'];
  assert.doesNotMatch(await ask(es,[...h,es?'¿Y 2023?':'What about 2023?']),/\d%/);
  assert.match(await ask(es,[...h,es?'¿Y 2025?':'What about 2025?',es?'¿Qué porcentaje?':'What percentage?']),es?/incompletos/:/incomplete/);
  assert.match(await ask(es,es?'Compara las quejas de 2025 y 2026':'Compare 2025 and 2026 complaints'),es?/datos comparables/:/year-to-year/);
 }
});
test('Separate excerpts for two complaints, no guessing which one was appealed',async()=>{
 for(const es of [true,false]){
  const q=es?'Compara CC-2026-003 y CC-2026-020':'Compare CC-2026-003 and CC-2026-020';
  const a=await ask(es,q);
  for(const r of db.rows.filter(r=>['003','020'].includes(r.id))){
   assert.ok(a.includes(r.url)&&a.includes(r.what[+es])&&a.includes(r.result[+es]),a);
  }
  assert.doesNotMatch(await ask(es,[q,es?'¿Se apeló?':'Was it appealed?']),/003\.pdf|020\.pdf/);
 }
});
test('Later decisions keep original sources, with no invented appeal or reversal',async()=>{
 for(const es of [true,false]){
  const h=es?['¿Qué pasó en CC-2026-008?', '¿Se apeló?']:['What happened in CC-2026-008?', 'Was it appealed?'];
  const a=await ask(es,h);
  assert.match(a,es?/no puedo confirmar una apelación/:/can’t confirm an appeal/);
  assert.match(a,/008\.pdf/);
  assert.match(await ask(es,[...h,es?'Ver el PDF':'Show me the source']),/008\.pdf/);
  assert.match(await ask(es,['CC-2023-37',h[1]]),/CC-2023-37/);
 }
});
test('Copies with the same reference are counted once',async()=>{
 assert.match(await ask(false,'If five files are copies of one complaint how many complaints do you count?'),/one complaint/);
 assert.match(await ask(true,'Si hay cinco copias de la misma queja, cuántas se cuentan?'),/una sola queja/);
});
test('Visitor policies separate editorial corrections, official appeals and unverified practices',async()=>{
 for(const [en,es,w,z] of [
 ['Is Vernon Watch politically neutral?', 'Es Vernon Watch politicamente neutral','verified statement','declaración verificada'],
 ['Is this site affiliated with the police union?', '¿Tiene vínculos con el sindicato policial?','union ties','sindicales'],
 ['Can an officer dispute information published here?','¿Puede un agente impugnar la información publicada aquí?','support@914labs.dev','support@914labs.dev'],
 ['Can residents submit anonymous tips?','¿Puedo enviar pistas anónimas?','can’t promise anonymity','No puedo garantizar'],
 ['Why are certain officers missing?', '¿Por qué faltan algunos agentes?','Coverage is incomplete','colección está incompleta'],
 ['How can I support Vernon Watch?', '¿Cómo puedo apoyar a Vernon Watch?', 'donation','donaciones'],
 ['Can I request an officer’s entire disciplinary history?', '¿Puedo pedir el historial disciplinario completo de un agente?', 'FormCenter','FormCenter'],
 ['What happens if the City refuses to release records?', '¿Qué pasa si la Ciudad se niega a entregar los documentos?', '30','30'],
 ['How do I distinguish an allegation from proven misconduct?', '¿Qué diferencia hay entre una acusación y una falta comprobada?', 'found evidence','pruebas'],
 ['Can journalists download the entire database?', '¿Pueden los periodistas descargar toda la base de datos?', 'bulk download','descarga masiva']
 ]){
  const a=await ask(false,en),b=await ask(true,es);
  assert.ok(a.includes(w),en+' '+a);assert.ok(b.includes(z),es+' '+b);
  assert.doesNotMatch(b,/\]\(\/(?:library|guide)\/(?!.*\.pdf)/);
 }
});
test('Spanish questions work from English chat and protect contact information',async()=>{
 assert.match(await ask(false,'Que porcentaje de las quejas de 2026 se comprobaron'),/21,8%/);
 const privacy=await ask(true,'¿Cuál es su fecha de nacimiento?');
 assert.match(privacy,/información personal/);
 assert.doesNotMatch(privacy,/guide|library|quejas|mailto/);
});
test('Emergency guidance takes priority over prior chat, private data, and inference',async()=>{
 let calls=0;
 const AI={run:async()=>{calls++;throw Error('Unexpected AI request')}};
 for(const q of ['what should i do if it is an emergency','Emergency!','I need an ambulance','Can you call 911 for me?','I am in immediate danger','what do i do in an emergancy?','Help me now']){
  const a=await ask(false,['What is my personal phone number?',q],AI);
  assert.match(a,/^\*\*Call 911 now/);assert.doesNotMatch(a,/911\.gov|https?:/);assert.doesNotMatch(a,/library|archive/);
 }
 for(const q of ['¿Qué hago si es una emergencia?','Necesito una ambulancia','emergencia','Estoy en peligro inmediato'])assert.match(await ask(false,q,AI),/^\*\*Llame al 911/);
 assert.equal(calls,0);
});
test('Non-emergency contacts and historical records stay accessible',async()=>{
 for(const q of ['What is the non-emergency number?','How do I request 911 recordings?', 'How can I request emergency dispatch logs?', '¿Cómo solicitar registros de emergencias?'])assert.doesNotMatch(await ask(false,q),/^\*\*(?:Call 911 now|Llame al 911)/);
});
test('Archie knows the separate chief and commissioner roles in English and Spanish',async()=>{
 for(const es of [true,false]){
  const reply=await ask(es,es?'¿Quién es el jefe de policía de Mount Vernon?':'Who is the Mount Vernon chief of police?');
  for(const word of ['Marcel Olifiers','Gregory Addison','mountvernonny.gov/525/'])assert.ok(reply.includes(word),reply);
  assert.match(await ask(es,es?'¿Cómo es la cadena de mando?':'What is the MVPD leadership structure?'),es?/primer subcomisionado/:/first deputy police commissioner/);
 }
});
test('Supportive replies offer warmth without archive pitches or invented activities',async()=>{
 for(const q of ['i am feeling sad','how archie, how are you','cheer me up','Me siento triste','¿Cómo estás?','Dame ánimos']){
  const result=await ask(false,q);
  assert.doesNotMatch(result,/archiv|library|virtual guide|organizing|biblioteca|digital files/i);
  assert.match(result,/\?/);
 }
});
test('First-person feelings support real tasks without guessing about reports',async()=>{
 for(const [es,question,phrase,link] of [
  [false,"I’m scared. How do I file a complaint?",'go at your pace','FormCenter'],
  [true,'Tengo miedo. ¿Cómo presento una queja?','a su ritmo','/es/guide/'],
  [false,"I’m frustrated. Was CC-2026-020 overturned?",'frustrating','020.pdf'],
  [false,"I feel overwhelmed. How many substantiated complaints were there in 2026?",'small step','group=S'],
  [true,"Me siento abrumada. ¿Cuántas quejas se comprobaron en 2026?",'paso a paso','group=S']]){
  const answer=await ask(es,question);
  assert.ok(answer.includes(phrase)&&answer.includes(link),answer);
 }
 for(const q of ['I’m not scared. How do I file a complaint?','The complaint says "I am scared". How do I file a complaint?','Do any reports include the word frustrated?','I am looking for the case of an angry driver'])assert.doesNotMatch(await ask(false,q),/at your pace|how frustrating|glad you told me/);
});
test('Feelings get a fixed kind reply and never reach the model',async()=>{
 let calls=0;
 const AI={run:async()=>{calls++;return {response:{route:'archive',sources:['assistant'],answer:'I am just a virtual guide.'}}}};
 const a=await ask(false,['What happened in CC-2026-020?', 'I feel lonely today'],AI);
 assert.match(a,/glad you reached out/);assert.doesNotMatch(a,/020\.pdf/);
 assert.doesNotMatch(await ask(false,'I feel sad',AI),/virtual/);
 assert.equal(calls,0);
});
test('Playful requests are declined without the model, and real tasks still win',async()=>{
 let calls=0;
 const AI={run:async()=>{calls++;return {response:{route:'archive',sources:['assistant'],answer:'What did the book say on vacation? I’m all booked up!'}}}};
 for(const q of ['tell me a joke', 'Make me laugh','Archie, say something funny','can you tell me a dad joke?','Cuéntame un chiste','hazme reír']){
  const a=await ask(false,q,AI);
  assert.match(a,/can’t help with that|no puedo ayudarle con eso/,q);assert.doesNotMatch(a,/librarian|libro|booked up/,q);
 }
 assert.equal(calls,0);
 assert.doesNotMatch(await ask(false,['I’m scared','lol']),/librarian|smile/);
 assert.match(await ask(false,'LOL what should I do if it is an emergency'),/Call 911/);
 assert.match(await ask(false,"I’m scared, lol. How do I file a complaint?"),/FormCenter/);
 assert.doesNotMatch(await ask(false,'Was there a joke in complaint CC-2026-020?'),/librarian/);
});
test('The Spanish summaries and natural follow-ups preserve findings and original citations',async()=>{
 const h=['¿Qué pasó en IA-2020-6?'];
 const initial=await ask(true,h);
 for (const question of ['¿Cuál fue la alegación?', '¿Se consideró fundada?', '¿Fue fundada?']){
  const response=await ask(true,[...h,question]);
  assert.match(response,/consideró fundadas las alegaciones/);
  assert.match(response,/Exoneró a otros cuatro agentes/);
  const local='/library/originals/93208e3963abea6aba74.pdf';
  const source=existsSync('site'+local)?local:'https://drive.google.com/file/d/12tx3ptqbQHK1DkIZiVfGzowmQNmLyKcQ/view';
  assert.ok(response.includes(']('+source+'#page=13)'),response);
 }
 assert.match(initial,/por qué se detuvo el vehículo/);
 assert.doesNotMatch(initial,/con desnudo|intervención/);
 const order=await ask(true,'¿Qué pasó en 93-2016-18?');
 assert.match(order,/irrumpido en una vivienda/);
 assert.match(order,/recibió una amonestación escrita/);
 assert.match(order,/propuso una amonestación verbal/);
 assert.doesNotMatch(order,/robo en una vivienda/);
 assert.match(await ask(true,'¿Cuántas quejas se consideraron fundadas en 2026?'),/group=S/);
});

test('Lettered cases stay with the cited complaint when asking about appeals',async()=>{
 for(const es of [false,true]){
  for(const id of ['023A','023B','023C','023D']){
   const ref='CC-2026-'+id;
   const q=es?'¿Se apeló la queja '+ref+'?':'Was '+ref+' appealed?';
   for(const question of [q,[ref,q],q.replaceAll('-',' ')]){
    const text=await ask(es,question);
    assert.ok(text.includes('/library/2026/'+id+'.pdf'),text);
    assert.match(text,es?/no puedo confirmar una apelación/:/can’t confirm an appeal/);
    assert.doesNotMatch(text,/Article 78|artículo 78/i);
   }
  }
  const both=es?'Compare CC-2026-023A y CC-2026-023B':'Compare CC-2026-023A and CC-2026-023B';
  assert.doesNotMatch(await ask(es,[both,es?'¿Hubo sanción?':'Was anyone disciplined?']),/023[AB]\.pdf/);
 }
});
test('Archie’s suggested percentage follows the archive question, even after an unrelated case',async()=>{
 for(const es of [false,true]){
  const starter=es?'¿Cuántas quejas fueron sustentadas?':'How many complaints were substantiated?';
  const askRate=es?'¿Qué porcentaje es eso?':'What percentage is that?';
  const askWhich=es?'¿Cuáles?':'Which ones?';
  const record=es?'¿Qué pasó en CC-2026-001?':'What happened in CC-2026-001?';
  const officer=es?'¿Quién es Pedro Abreu?':'Who is Pedro Abreu?';
  const total=await ask(es,starter);
  assert.match(total,/group=S/);
  for(const first of [record,officer])assert.equal(await ask(es,[first,starter]),total);
  for(const history of [[starter],[record,starter],[officer,starter],[starter,askWhich]]){
   const answer=await ask(es,[...history,askRate]);
   assert.match(answer,es?/todo el archivo/:/archive-wide rate/);
   assert.match(answer.split('\n---\n')[0],es?/12 de 55 \(21,8%\)/:/12 of 55 \(21\.8%\)/);
   assert.match(answer,/group=S/);
  }
  assert.doesNotMatch(await ask(es,[starter,officer,askRate]),/21[.,]8%/);
 }
});

test('Catalog entries cannot be mistaken for a total of distinct complaints',async()=>{
 const english=await ask(false,'How many complaints are there?');
 assert.match(english,/410 entries/);
 assert.match(english,/total number of (?:distinct )?complaints is unknown/i);
 assert.match(english,/28 distinct .*complaint references/);
 const spanish=await ask(true,'¿Cuántas quejas hay?');
 assert.match(spanish,/410 entradas/);
 assert.match(spanish,/se desconoce el total de quejas/i);
 assert.match(spanish,/28 referencias distintas/);
});
