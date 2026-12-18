// Only pre-approved public lookups qualify. Never persist a raw question, a conversation,
// a generated passage, an abstention or a recovered transcript in Workers KV.
async function publicLookup(env,body,ctx,stream,kind,make,finish=completion){
 const q=body.messages[0]?.content;
 const single=body.messages.length===1 && q===ctx.q && q.length<=160 &&
  !/[\r\n@]|https?:|www\.|\b\d{7,}\b|\b(?:i|me|my|mine|address|email|phone|personal|private|password|home|account)\b/i.test(q);
 const kv=single&&env.LOOKUPS;
 let key,record;
 if(kv)try{
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(q));
  key='mvpd:v1:'+lookupVersion+(ctx.es?':es:':':')+kind+':'+Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
  const cached=await kv.get(key,'json');
  if(trustedReply(cached)&&cached.kind===kind&&cached.version===lookupVersion)
   record=cached;
 }catch{}
 const hit=!!record;
 if(!record){
  const result=await make();
  if(!result)return null;
  record={kind,version:lookupVersion,...result};
  if(key&&trustedReply(record)&&!/I can’t verify|couldn’t verify|review only/i.test(record.text)){
   try{await kv.put(key,JSON.stringify(record),{expirationTtl:86400})}catch{}
  }
 }
 const response=finish(record.text,stream,kind,record.search);
 response.headers.set('X-Records-Cache',hit?'hit':key?'miss':'bypass');
 return response;
}
