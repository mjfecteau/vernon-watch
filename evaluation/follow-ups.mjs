// Case follow-ups: how each is answered, and how many model calls it needs.
import {handle} from '../site/_worker.js';
const C=process.argv[2]||'CC-2023-06';
const en=['Who was the detective?','Who was the lieutenant?','Who was involved?','Which officer did it?','Was it substantiated?','What was the outcome?','What was the punishment?','Was anyone disciplined?','Who complained?','When did it happen?','Who investigated it?','Can I see the file?','What was alleged?','Why?'];
const sp=['¿Quién era el detective?','¿Quiénes participaron?','¿Cuál fue el resultado?','¿Hubo sanción?','¿Cuándo ocurrió?','¿Quién investigó?'];
for(const [es,qs] of [[false,en],[true,sp]])for(const q of qs){
 let calls=0;
 const r=await handle(new Request('https://vernonwatch.com/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:es?'¿Qué pasó en '+C+'?':'What happened in '+C+'?'},{role:'user',content:q}]})}),{AI:{run(){calls++;throw Error('offline')}}});
 const t=(await r.json()).choices[0].message.content.split('\n---\n')[0].trim();
 console.log('\n# '+q+' [calls '+calls+', '+t.length+']\n'+t.slice(0,330));
}
