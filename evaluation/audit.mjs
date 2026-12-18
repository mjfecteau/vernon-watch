// node evaluation/audit.mjs > evaluation/audit-20261218.txt
// Runs common resident questions offline and prints each answer with the
// length of the part above References, so long or indirect answers stand out.
import {handle} from '../site/_worker.js';
const en=[
 'What is Vernon Watch?','Who are you?','What can you do?','Hello',
 'How many complaints are there?','How many documents are in the library?','How many pages are there?','How many officers are named?',
 'How many complaints were filed in 2023?','How many complaints in 2026?','What years do the records cover?',
 'How many complaints were substantiated?','How many complaints were unfounded?','How many were exonerated?',
 'What does substantiated mean?','What does exonerated mean?','What does unfounded mean?','What is a final notice?',
 'Which officers have the most complaints?','Who is the police commissioner?','Who is the mayor?',
 'Tell me about Garcia','Tell me about Pedro Abreu','Tell me about Mario Stewart','Badge 2101','Show me records for Sgt. Felix',
 'What happened in CC-2023-37?','What happened in CC-2026-020?','Was CC-2023-06 substantiated?','Show me the 2026 complaints',
 'How do I file a complaint?','Can I file a complaint anonymously?','What happens after I file a complaint?','How long does an investigation take?',
 'How do I request records?','How do I file a FOIL request?','Where did these records come from?','Are these records complete?',
 'What did the DOJ find?','What is the DOJ report?','What did the DOJ say about strip searches?',
 'What is the use of force policy?','What is the body camera policy?','Is there a civilian complaint review board?',
 'What is the Reading Room?','What is the Complaint Library?','How do I search?','Can I download the PDFs?',
 'Does a complaint mean the officer did something wrong?','Why are some names missing in 2026?','Who runs this site?','How do I contact you?',
 'Is this an official city website?','Can you speak Spanish?','What is internal affairs?','What discipline did officers receive?',
];
const es=[
 '¿Qué es Vernon Watch?','¿Cuántas quejas hay?','¿Cuántos documentos hay en la biblioteca?','¿Cuántas quejas fueron comprobadas?',
 '¿Qué significa comprobada?','¿Cómo presento una queja?','¿Puedo presentar una queja anónima?','¿Cómo solicito registros?',
 '¿Qué encontró el Departamento de Justicia?','Hábleme de Pedro Abreu','¿Qué pasó en CC-2023-37?','¿Qué agentes tienen más quejas?',
 '¿De dónde vienen estos registros?','¿Quién es el comisionado de policía?','¿Una queja significa que el agente hizo algo malo?','Muéstreme las quejas de 2026',
];
const rows=[];
for(const [list,sp] of [[en,false],[es,true]])for(const q of list){
 const r=await handle(new Request('https://vernonwatch.com/records-ai/'+(sp?'es/':'')+'chat/completions',{method:'POST',
  headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages:[{role:'user',content:q}]})}),{AI:{run(){throw Error('offline')}}});
 const text=(await r.json()).choices[0].message.content;
 const body=text.split(/\n---\n/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
 const sentences=(body.match(/[.!?](?:\s|$)/g)||[]).length,numbers=(body.match(/\b\d[\d,.]*\b/g)||[]).length;
 rows.push({q,sp,kind:r.headers.get('x-records-result'),chars:body.length,sentences,numbers,text});
}
console.log('SUMMARY (chars above References | sentences | numbers | kind | question)');
for(const r of [...rows].sort((a,b)=>b.chars-a.chars))console.log(String(r.chars).padStart(5),String(r.sentences).padStart(3),String(r.numbers).padStart(3),' ',(r.kind||'').padEnd(18),(r.sp?'[es] ':'')+r.q);
for(const r of rows)console.log('\n=================\nQ'+(r.sp?' [es]':'')+': '+r.q+'\n['+r.kind+' · '+r.chars+' chars · '+r.sentences+' sentences]\n'+r.text);
