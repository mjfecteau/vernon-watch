import {handle} from './site/_worker.js';
import {readFileSync} from 'node:fs';
const read=p=>JSON.parse(readFileSync(p));
const qs=read('smoke.json'),c=new Map(read('site/corpus.json').map(d=>[d.id,d.pages]));
const m=read('site/catalog.json').metadata;
const tests=[[350,385,6377],[1170,311],[7,5,31],[7,6,52],[m.searchablePages],[m.reviewPages]];
const topics=[/\buse of force\b/i,/\btasers?\b/i,/\bpursuits?\b/i,/\bsearch(?:es|ed|ing)?\b/i,/\b(?:racial|racism|bias)\b/i,/\bfire dept|\bfire department/i];
const origin='https://records.example',result=[];
for(const [i,q] of qs.entries()){
 const r=await handle(new Request(origin+'/records-ai/chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{});
 const text=(await r.json()).choices[0].message.content;
 const route=r.headers.get('X-Records-Result');
 if(i<6){
  const nums=[...text.split('Original PDF')[0].replaceAll(',','').matchAll(/\b\d+\b/g)].map(s=>Number(s[0]));
  result.push({i,route,expected:tests[i],allExpected:tests[i].every(v=>nums.includes(v))});
 }else{
  const links=[...text.matchAll(/#record-([a-f0-9]{20})-(\d+)/g)];
  const ms=links.filter(([,id,p])=>topics[i-6].test(c.get(id)[Number(p)-1].text.replace(/\s+/g,' ')));
  result.push({i,route,pages:links.length,literalMatches:ms.length,allCitationsMatched:links.length>0&&ms.length===links.length});
 }
}
console.log(JSON.stringify(result,null,1));
