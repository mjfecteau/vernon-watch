// Fixed, public, read-only questions. Never replay a user's history or log an answer.
const origin='https://vernonwatch.com';
export async function smoke(request=fetch,{extended=false}={}){
 const checks=[];
 for(const es of [false,true]){
  const lang=es?'Spanish':'English';
  const ask=async (q,history=[])=>{
   const messages=[...history,{role:'user',content:q}];
   const response=await request(origin+'/records-ai/'+(es?'es/':'')+'chat/completions',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json','X-Archie-Stream':'1'},
    body:JSON.stringify({messages,stream:true,archieStream:true}),signal:AbortSignal.timeout(25000),redirect:'error'
   });
   if(!response.ok||response.headers.get('x-records-result')==='rate-limit')throw Error('Chat endpoint unavailable or throttled');
   const body=await response.text();
   if(!body.trimEnd().endsWith('data: [DONE]'))throw Error('Incomplete stream');
   const text=body.split(/\r?\n/).filter(s=>s.startsWith('data: {')).map(s=>JSON.parse(s.slice(6)).choices?.[0]?.delta?.content||'').join('');
   if(!text.trim())throw Error('Empty answer');
   return {text,history:[...messages,{role:'assistant',content:text.slice(0,900)}]};
  };
  const test=async(name,fn)=>{
   let ok=false;
   try{ok=await fn();}catch{}
   checks.push({name:'Archie '+lang+' '+name,status:ok?'pass':'fail',detail:ok?'Verified streamed answer':'Check chat routing, stream completion and expected evidence'});
  };
  await test('follow-up',async()=>{
   const q=await ask(es?'¿Cuántas quejas fueron fundadas?':'How many complaints were substantiated?');
   const {text}=await ask(es?'¿Qué porcentaje es eso?':'What percentage is that?',q.history);
   return text.includes(es?'12 de 55 (21,8%)':'12 of 55 (21.8%)')&&text.includes(es?'todo el archivo':'archive-wide rate');
  });
  await test('name isolation',async()=>{
   const {text}=await ask(es?'¿John Wuttke fue sancionado?':'Was John Wuttke disciplined?');
   return !/Robert Wuttke|\.pdf/i.test(text)&&text.includes(es?'nombre completo':'full name');
  });
  await test('lettered case',async()=>{
   const {text}=await ask(es?'¿Se apeló la queja CC-2026-023A?':'Was CC-2026-023A appealed?');
   return text.includes('/library/2026/023A.pdf')&&text.includes('CC-2026-023A')&&text.includes(es?'confirmar una apelación':'confirm an appeal');
  });
  if(!extended)continue;
  await test('research evidence',async()=>{
   const {text}=await ask(es?'¿Qué quejas revisadas de 2023 se comprobaron total o parcialmente en un aviso final?':'Which reviewed 2023 complaints were substantiated in whole or in part in a final notice?');
   return text.includes((es?'/es':'')+'/database/#research')&&['CC-2023-06','CC-2023-37','d6c9bc4538af9ef6c975.pdf#page=2','5813605af975864b9d5e.pdf#page=2'].every(k=>text.includes(k));
  });
  await test('topic year and same-page filtering',async()=>{
   const q=await ask(es?'¿Qué quejas mencionan el uso de la fuerza en 2023?':'Which complaints mention use of force in 2023?');
   const narrowed=await ask(es?'¿Puedes filtrar por cámaras corporales?':'Narrow that to cases involving body cameras.',q.history);
   const other=await ask(es?'¿Y en 2022?':'What about 2022 instead?',q.history);
   const key='a54f024feb2061637497';
   const targets=Array.from(other.text.matchAll(/#record-([a-f0-9]+-\d+)/g),m=>m[1]);
   return /27 (matching pages in 8 PDFs|páginas en 8 PDF)/.test(q.text)&&
    /10 (matching pages in 3 PDFs|páginas en 3 PDF)/.test(narrowed.text)&&narrowed.text.includes('2023')&&
    other.text.includes('/library/originals/'+key+'.pdf#page=31')&&targets.length>0&&targets.every(t=>t===key+'-31');
  });
  await test('paired originals',async()=>{
   const pair=await ask(es?'¿En qué se diferencian CC-2026-023A y CC-2026-023B?':'How are CC-2026-023A and CC-2026-023B different?');
   const files=await ask(es?'¿Puedo ver los dos documentos?':'Can I get both PDFs?',pair.history);
   return [pair,files].every(r=>['023A','023B'].every(id=>r.text.includes('/library/2026/'+id+'.pdf')));
  });
  await test('discipline stays with the referred complaint',async()=>{
   const q=await ask(es?'¿Cuál fue la decisión en CC-2026-026?':'What was the decision in CC-2026-026?');
   const {text}=await ask(es?'¿Alguien fue sancionado?':'Was anyone disciplined?',q.history);
   return text.includes('/library/2026/026.pdf')&&/does not record a penalty|no registra una sanción/i.test(text)&&!text.includes('/library/originals/');
  });
 }
 return {checks};
}
