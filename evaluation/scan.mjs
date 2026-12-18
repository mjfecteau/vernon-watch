// Ask about every name and every numbered case; flag cut-off sentences, missing outcomes and the longest answers.
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const src=readFileSync('site/_worker.js','utf8');
const names=new Set(),refs=new Set();
for(const f of ['library-basics.json','basics.json'])try{const j=JSON.parse(readFileSync(f));for(const r of Object.values(j.records||{})){r.who.forEach(n=>names.add(n));r.refs.forEach(x=>refs.add(x))}}catch{}
if(!names.size){const m=src.match(/(?:const|let|var) libraryBasics\s*=\s*(\{.*?\});?\n/s);const j=JSON.parse(m[1]);for(const r of Object.values(j.records)){r.who.forEach(n=>names.add(n));r.refs.forEach(x=>refs.add(x))}}
const ask=async(q,es)=>{const r=await handle(new Request('https://vernonwatch.com/records-ai/'+(es?'es/':'')+'chat/completions',{method:'POST',headers:{Origin:'https://vernonwatch.com','Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{AI:{run(){throw Error('offline')}}});return (await r.json()).choices[0].message.content.split(/\n---\n/)[0].trim()};
const out=[],bad=[];
const full=[...names].filter(n=>/^[A-Z][\w'.-]+ [A-Z]/.test(n)).map(n=>n.replace(/ #\d+$/,''));
for(const es of [false,true]){
 const qs=[...full.flatMap(n=>es?['¿Quién es '+n+'?','¿Qué casos involucran a '+n+'?']:['Who is '+n+'?','What cases involve '+n+'?']),...[...refs].map(r=>(es?'¿Qué pasó en ':'What happened in ')+r+'?')];
 for(const q of qs){const t=await ask(q,es);out.push([t.length,q]);
  if(/\b(?:Sgt|Lt|Det|Capt|Mr|Mrs|Ms|Dr|Ofc|P\.O|No|Sr|Sra|Agte|Tte)\.(?:\s*\n|$)|undefined|\bnull\b|:\*\* *(?:\n|$)|: It exonerated|In undefined|\.\s+\.|\.\.(?!\.)/.test(t))bad.push(q+' => '+t.slice(0,500));}
}
out.sort((a,b)=>b[0]-a[0]);
console.log('names',full.length,'cases',refs.size,'answers',out.length,'median',out[out.length>>1][0],'over 900:',out.filter(x=>x[0]>900).length);
console.log(out.slice(0,14).map(x=>x.join('  ')).join('\n'));
console.log('FLAGGED',bad.length);console.log(bad.slice(0,8).join('\n\n'));
