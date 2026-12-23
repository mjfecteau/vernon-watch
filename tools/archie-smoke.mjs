// Fixed, public, read-only questions. Never replay a user's history or log an answer.
const origin='https://vernonwatch.com';
export async function smoke(request=fetch){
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
 }
 return {checks};
}
