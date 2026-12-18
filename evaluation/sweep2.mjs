// node evaluation/sweep2.mjs > evaluation/sweep2-20261218.txt  — wider sweep, offline (model answers show as "unavailable")
import {handle} from '../site/_worker.js';
const en=[
 'How many complaints do you have?','How many records are there?','How many PDFs are there?','How many files are in the Reading Room?','How many decision notices are there?',
 'How many complaints were filed in 2024?','How many complaints were filed in 2025?','How many complaints in 2023 were substantiated?','How many officers have complaints?','How many complaints were exonerated?',
 'What is in the Reading Room?','What is the name index?','What is the Complaint Library?','What is a decision notice?','What is a complaint packet?','What is MV-IA-1?',
 'Who is Mario Stewart?','Who is Pedro Abreu?','Who is Jonathan Garcia?','Who is Andrew Felix?','Who is Gregory Addison?','Who is the chief of police?','Who is the deputy chief?',
 'Does Mario Stewart have complaints?','How many complaints against Mario Stewart?','Was Mario Stewart disciplined?','What cases involve Felix?','Records for Castelhano','Tell me about Patterson','Tell me about badge 2034',
 'CC-2023-06','CC-2023-37','IA-2020-6','CC-2014-16','93-2016-18','What happened in IA-2020-6?','Who was involved in CC-2014-16?','Was CC-2023-37 substantiated?','What was the outcome of IA-2020-6?','Show me CC-2026-001',
 'What are the 2026 complaints about?','Which 2026 complaints were substantiated?','Show me complaints from 2023','List the decision notices','Show me the final notices',
 'Where do I file a complaint?','What is the phone number for Internal Affairs?','What is the address of Internal Affairs?','Can I file a complaint online?','Can I file a complaint by email?','Can someone else file a complaint for me?','Is there a deadline to file a complaint?','Do I need a lawyer to file a complaint?','Can I file a complaint in Spanish?','What do I include in a complaint?',
 'How do I get body camera footage?','How long is body camera footage kept?','How do I appeal a FOIL denial?','How much does a FOIL request cost?','How long does a FOIL request take?','What is FOIL?','What is an Article 78?',
 'What did the DOJ say about arrests?','When was the DOJ report released?','Is the DOJ investigation still open?','Where can I read the DOJ report?','What did the DOJ say about use of force?',
 'What are my rights if I am arrested?','Can I record the police?','Do I have to show ID?','Can police search my car?','What should I do at a traffic stop?',
 'Who made this site?','Is this site run by the police?','Is this site free?','Do you save my questions?','Where do the records come from?','How often is the site updated?','Why are names redacted?','Can I trust these summaries?','How do I report an error?',
 'What can I ask you?','Help','Thanks','What is 914 Labs?','Is there a Spanish version?',
 'What is the body camera policy?','What is the handgun policy?','What policies do you have?','Is there a code of conduct?','What is the retention schedule?',
 'What is the most common complaint?','Which year had the most complaints?','Who has the most substantiated complaints?','Has anyone been fired?','What discipline was given in IA-2020-6?',
];
const es=[
 '¿Cuántos registros hay?','¿Cuántas páginas hay?','¿Cuántos agentes se nombran?','¿Qué años cubren los registros?','¿Qué hay en la Sala de lectura?','¿Qué es la Biblioteca de quejas?',
 '¿Quién es Mario Stewart?','¿Quién es Pedro Abreu?','¿Qué pasó en IA-2020-6?','¿Qué pasó en CC-2023-06?','CC-2023-37','¿Se comprobó CC-2023-37?','Muéstreme las decisiones finales',
 '¿Dónde presento una queja?','¿Cuál es el teléfono de Asuntos Internos?','¿Puedo presentar una queja por internet?','¿Qué pasa después de presentar una queja?','¿Cuánto tarda una investigación?','¿Qué incluyo en una queja?',
 '¿Cómo obtengo las grabaciones de cámaras corporales?','¿Cómo apelo una denegación FOIL?','¿Qué es FOIL?','¿Qué dijo el Departamento de Justicia sobre los arrestos?','¿Sigue abierta la investigación del Departamento de Justicia?',
 '¿Cuáles son mis derechos si me arrestan?','¿Puedo grabar a la policía?','¿Quién hizo este sitio?','¿Este sitio es de la policía?','¿Guardan mis preguntas?','¿De dónde vienen los registros?',
 '¿Qué puedo preguntarle?','Gracias','¿Qué políticas tienen?','¿Cuál es la política de uso de la fuerza?','¿Qué significa exonerada?','¿Qué significa infundada?','¿Cuántas quejas hay?','¿Cuántas quejas fueron sustentadas?',
 '¿Quién es el jefe de policía?','¿Cuál es la capital de Francia?','Cuénteme un chiste',
];
const rows=[];
for(const [list,sp] of [[en,false],[es,true]])for(const q of list){
 const r=await handle(new Request('https://vernonwatch.com/records-ai/'+(sp?'es/':'')+'chat/completions',{method:'POST',
  headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
  body:JSON.stringify({messages:[{role:'user',content:q}]})}),{AI:{run(){throw Error('offline')}}});
 const text=(await r.json()).choices[0].message.content;
 const body=text.split(/\n---\n/)[0].replace(/\[([^\]]+)\]\([^)]+\)/g,'$1');
 rows.push({q,sp,kind:r.headers.get('x-records-result'),chars:body.length,sentences:(body.match(/[.!?](?:\s|$)/g)||[]).length,text});
}
console.log('SUMMARY (chars above References | sentences | kind | question)');
for(const r of [...rows].sort((a,b)=>b.chars-a.chars))console.log(String(r.chars).padStart(5),String(r.sentences).padStart(3),' ',(r.kind||'').padEnd(18),(r.sp?'[es] ':'')+r.q);
for(const r of rows)console.log('\n=================\nQ'+(r.sp?' [es]':'')+': '+r.q+'\n['+r.kind+' · '+r.chars+' chars · '+r.sentences+' sentences]\n'+r.text);
