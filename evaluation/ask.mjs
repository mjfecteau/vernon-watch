// node evaluation/ask.mjs "question" ["earlier question" ...]  (last arg is the newest turn; add --es for Spanish)
import {handle} from '../site/_worker.js';
const args=process.argv.slice(2),es=args.includes('--es'),qs=args.filter(a=>a!=='--es');
const r=await handle(new Request('https://vernonwatch.com/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',
 headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},
 body:JSON.stringify({messages:qs.map(content=>({role:'user',content}))})}),{AI:{run(){throw Error('offline')}}});
console.log('result='+r.headers.get('x-records-result')+' search='+r.headers.get('x-records-search')+' pose='+r.headers.get('x-archie-pose'));
console.log((await r.json()).choices[0].message.content);
