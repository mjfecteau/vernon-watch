import {readFileSync} from 'node:fs';import {handle} from '../site/_worker.js';
const R=Object.values(JSON.parse(readFileSync('summaries.json')).records);
const names=[...new Set(R.flatMap(r=>r.who).map(n=>n.replace(/ #\d+$/,'')).filter(n=>/^[A-Z][\w'’-]+ [A-Z]/.test(n)))];
let yes=0,c={};const m=new Map();
for(const n of names){const r=await handle(new Request('https://vernonwatch.com/records-ai/chat/completions',{method:'POST',headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:'Was '+n+' disciplined?'}]})}),{});
 const t=(await r.json()).choices[0].message.content.split('\n---\n')[0].trim();const k=t.split(/[ .]/).slice(0,6).join(' ').replace(n,'X');c[k]=(c[k]||0)+1;
 if(t.startsWith('Yes')){yes++;for(const l of t.split('\n\n').slice(1)){const s=l.replace(/^\*\*.*?:\*\* /,'');if(!m.has(s))m.set(s,[]);m.get(s).push(n)}}}
console.log(names.length,'names; yes',yes,c);for(const [s,n] of m)console.log('-',s,'|',n.join(', ').slice(0,150));
