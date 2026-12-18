// Application-controlled restrictions. There is no model tool executor.

const contactPattern=/(?:\b[\w.+-]+@[\w.-]+\.[a-z]{2,}\b|\b\d{3}[-.) ]+\d{3}[-. ]+\d{4}\b|\b\d{3}-\d\d-\d{4}\b|\b\d{1,5} [a-z ]{2,40}\b(?:st|street|ave|avenue|road|rd|drive|dr|lane|ln|place|pl)\b)/gi;
const omitContacts=text=>text.replace(contactPattern,'[contact omitted]');
function sameSitePost(request,url){
 const site=request.headers.get('Sec-Fetch-Site');
 return request.headers.get('Origin')===url.origin&&(!site||site==='same-origin');
}
const jsonType=request=>/^\s*application\/json\s*(?:;\s*charset\s*=\s*"?utf-8"?)?\s*$/i.test(request.headers.get('Content-Type')||'');
function validHistory(body){
 if(!Array.isArray(body?.messages)||body.messages.length>80||body.messages.at(-1)?.role!=='user')return false;
 return body.messages.every(m=>m&&['user','assistant'].includes(m.role)&&typeof m.content==='string'&&
  (m.role!=='user'||m.content.length<=1200&&!controlText.test(m.content)));
}
function pageEligible(source){
 if(!source?.doc||source.unreadable||!Number.isInteger(source.page)||source.page<1)return false;
 if(source.doc.report)return source.page<=34;
 const doc=library[byId.get(source.doc.id)];
 return !!doc&&source.page<=doc.pages&&!doc.retrievalOnly.includes(source.page)&&!doc.reviewOnly.includes(source.page);
}
function contextExcerpt(source){
 if(!pageEligible(source))throw Error('not available');
 const text=String(source.text).slice(0,2600);
 return omitContacts(text.replace(/https?:\/\/[^\s]+/gi,'[link omitted]').replace(/[\u202a-\u202e\u2066-\u2069]/gu,''));
}
function cleanClaims(obj){
 if(!Array.isArray(obj?.claims)||obj.claims.length>3)return {claims:[]};
 const claims=[];
 for(const c of obj.claims){
  if(!c||!Number.isInteger(c.source)||c.source<1||c.source>6||typeof c.quote!=='string'||typeof c.text!=='string')continue;
  if(c.quote.length>660||c.text.length>550||controlText.test(c.quote)||controlText.test(c.text))continue;
  claims.push({source:c.source,text:c.text,quote:c.quote});
 }
 return {claims};
}
const hardLimit=8;
let activeInference=0;
async function choosePassages(ai,context){
 if(!ai?.run)throw Error('unavailable');
 if(activeInference>=hardLimit)throw Error('capacity');
 activeInference++;
 let timeout;
 try{
  const completion=Promise.resolve(ai.run(model,{messages:[{role:'system',content:evidencePrompt},{role:'user',content:JSON.stringify(context)}],
   temperature:0,max_tokens:550,response_format:{type:'json_object'},chat_template_kwargs:{enable_thinking:false}}));
  const response=await Promise.race([completion,new Promise((_,reject)=>{timeout=setTimeout(()=>reject(Error('timeout')),18000)})]);
  const payload=response?.choices?.[0]?.message?.content??response?.response;
  if(typeof payload==='string'&&payload.length>12000)return {claims:[]};
  return cleanClaims(typeof payload==='string'?JSON.parse(payload.trim()):payload);
 }finally{clearTimeout(timeout);activeInference--}
}
// Only publish the exact paths selected by the catalog build. The supplied 5805
// packet is a distinct edition and must never use a Drive copy as a fallback.
const suppliedPacketId='c890166677a8aa6267a0';
const originalPackets=new Map();
for(const doc of library){
 const expected=doc.id===suppliedPacketId?'/library/originals/CC-2023-MV-5805.pdf':'/library/originals/'+doc.id+'.pdf';
 if(/^[a-f0-9]{20}$/.test(doc.id)&&doc.packetUrl===expected)originalPackets.set(expected,doc);
}
function originalPDF(doc){
 if(originalPackets.get(doc.packetUrl)?.id===doc.id)return doc.packetUrl;
 return '';
}
function knownOriginal(href){
 const [path,fragment,...rest]=href.split('#');
 const doc=originalPackets.get(path);
 return !!doc&&!rest.length&&(fragment===undefined||(/^page=[1-9]\d*$/.test(fragment)&&Number(fragment.slice(5))<=doc.pages));
}
// No prompts, addresses or account data are written to the lookup cache.
function trustedReply(record){
 if(typeof record?.text!=='string'||record.text.length>18000||controlText.test(record.text))return false;
 if(!['library','catalog','cloudflare-ai-search','doj-report','city-guide'].includes(record.search))return false;
 const targets=[...record.text.matchAll(/\]\(([^)\s]+)\)/g)].map(m=>m[1]);
 return targets.every(href=>knownOriginal(href)||/^\/(?:es\/)?#(?:collection|assistant|record-[a-f0-9]{20}-[1-9]\d{0,3})$/.test(href)||
  /^\/(?:es\/)?guide\/(?:#[a-z-]+|[a-z0-9-]+\.pdf(?:#page=\d+)?)?$/.test(href)||
  Object.values(official).some(known=>href===known||href.split('#')[0]===known));
}
