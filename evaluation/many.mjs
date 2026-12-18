// node evaluation/many.mjs [--es] "q1" "q2" ... — each question asked on its own, in one process
import {handle} from "../site/_worker.js";
let es=false;
for(const q of process.argv.slice(2)){
 if(q==="--es"){es=true;continue}
 const r=await handle(new Request("https://vernonwatch.com/records-ai/"+(es?"es/":"")+"chat/completions",{method:"POST",headers:{Origin:"https://vernonwatch.com","Content-Type":"application/json","CF-Connecting-IP":crypto.randomUUID()},body:JSON.stringify({messages:[{role:"user",content:q}]})}),{AI:{run(){throw Error("offline")}}});
 const t=(await r.json()).choices[0].message.content.split(/\n---\n/)[0].trim();
 console.log("\n## "+q+"  ["+t.length+"]\n"+t);
}
