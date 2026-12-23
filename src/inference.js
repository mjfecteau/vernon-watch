// The only hosted inference transports. No key, provider errors or reasoning fields
// are copied to a visitor response. Quota is shared across both locales.
const groqEndpoint='https://api.groq.com/openai/v1/chat/completions';
const archieBytes=text=>new TextEncoder().encode(text).length;
function inferenceError(status=502,headers){
 return Object.assign(Error('Provider unavailable'),{status,headers});
}
async function archieDeadline(rt,fn){
 const controller=new AbortController();
 let timer,onAbort;
 const stop=new Promise((_,reject)=>{
  onAbort=()=>{controller.abort();reject(inferenceError(rt.signal.aborted?499:408))};
  timer=setTimeout(onAbort,rt.config.timeout);
  rt.signal.addEventListener('abort',onAbort,{once:true});
 });
 try{
  if(rt.signal.aborted)throw inferenceError(499);
  return await Promise.race([stop,fn(controller.signal)]);
 }finally{clearTimeout(timer);rt.signal.removeEventListener('abort',onAbort)}
}
async function readArchieTokens(stream,signal,accept,record){
 if(!stream?.getReader)throw inferenceError();
 const reader=stream.getReader(),decoder=new TextDecoder();
 const stop=()=>reader.cancel().catch(()=>{});
 signal.addEventListener('abort',stop,{once:true});
 let buffer='',bytes=0,done=false,received=false;
 try{
  while(!done){
   const part=await reader.read();
   if(part.done)break;
   if(signal.aborted||(bytes+=part.value.length)>131072)throw inferenceError();
   buffer+=decoder.decode(part.value,{stream:true});
   const events=buffer.split(/\r?\n\r?\n/);buffer=events.pop();
   for(const event of events){
    const data=event.split(/\r?\n/).filter(s=>s.startsWith('data:')).map(s=>s.slice(5).trimStart()).join('\n').trim();
    if(!data)continue;
    if(data==='[DONE]'){done=true;break}
    const item=JSON.parse(data);
    if(item.error||item.choices?.[0]?.finish_reason==='length')throw inferenceError();
    record.usage=item.usage||item.x_groq?.usage||record.usage;
    // Deliberately ignore reasoning, analysis, tool calls, metadata and usage frames.
    const token=item.choices?.[0]?.delta?.content??item.response??(item.type==='response.output_text.delta'?item.delta:null);
    if(typeof token==='string'&&token){
     if(signal.aborted)throw inferenceError(499);
     accept(token);received=true;
    }
   }
  }
  if(!done||!received)throw inferenceError();
 }finally{signal.removeEventListener('abort',stop);stop()}
}
function parseArchieJSON(raw){
 if(typeof raw!=='string')return raw;
 const trimmed=raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,'').trim();
 try{return JSON.parse(trimmed)}catch{}
 const start=trimmed.indexOf('{'),end=trimmed.lastIndexOf('}');
 if(start>=0&&end>start)return JSON.parse(trimmed.slice(start,end+1));
 throw SyntaxError('Invalid JSON');
}
async function invokeArchie(rt,r,messages,signal,record,accept){
 const stream=!!accept;
 let reply;
 if(r.name==='groq'){
  const request={model:generationModels.groq,messages,stream,max_completion_tokens:r.output,
   reasoning_effort:'low',include_reasoning:false,temperature:0};
  if(!stream)request.response_format={type:'json_object'};
  const response=await fetch(groqEndpoint,{method:'POST',redirect:'manual',signal,
   headers:{'Authorization':'Bearer '+rt.env.GROQ_API_KEY.trim(),'Content-Type':'application/json'},
   body:JSON.stringify(request)});
  record.headers=response.headers;
  if(!response.ok){response.body?.cancel().catch(()=>{});throw inferenceError(response.status,response.headers)}
  reply=stream?response.body:await response.json();
 }else{
  reply=await rt.env.AI.run(generationModels.cloudflare,{messages,stream,max_tokens:r.output,temperature:0,reasoning_effort:'low'},{signal});
 }
 if(stream)return readArchieTokens(reply,signal,accept,record);
 record.usage=reply?.usage||reply?.x_groq?.usage;
 const raw=reply?.choices?.[0]?.message?.content??reply?.response??reply?.output_text??
  reply?.output?.find(item=>item.type==='message')?.content?.find(item=>item.type==='output_text')?.text;
 if(raw==null||reply?.choices?.[0]?.finish_reason==='length'||String(raw).length>12000)throw inferenceError();
 const parsed=parseArchieJSON(raw);
 if(!parsed||typeof parsed!=='object'||Array.isArray(parsed))throw inferenceError();
 return {response:parsed};
}
async function archieInfer(rt,opts,guard){
 if(rt.exhausted||rt.signal.aborted)throw inferenceError(503);
 const messages=opts.messages.map(({role,content})=>({role,content:omitContacts(content)}));
 // Reserve an upper bound (UTF-8 bytes plus template overhead), reconcile reported usage.
 const input=Math.ceil(archieBytes(JSON.stringify(messages))/3)+256;
 const desired=Math.min(rt.config.maxOutput,Math.max(128,opts.max_tokens||300));
 const tried=new Set();
 for(let i=0;i<2;i++){
  const r=await reserveArchie(rt,input,desired,tried);
  if(!r)break;
  tried.add(r.name);
  const record={};
  let error,reply;
  try{
   rt.progress('preparing');
   guard?.reset();
   reply=await archieDeadline(rt,signal=>invokeArchie(rt,r,messages,signal,record,guard?.accept));
   if(guard)reply=guard.finish();
   if(opts.validate&&!opts.validate(reply.response)){rt.rejected++;throw inferenceError()}
   rt.provider=r.name;
  }catch(e){error=e}
  await finishArchie(rt,r,record.usage,error,record.headers||error?.headers);
  if(!error)return reply;
  if(guard?.committed()||rt.signal.aborted)break;
  // Try another pool immediately. Never sleep across a server's Retry-After or
  // retry the same model mid-stream. The ledger gates every subsequent request.
 }
 rt.exhausted=true;
 if(guard?.committed())return guard.recover();
 throw inferenceError(503);
}
async function archieSemantic(rt,options){
 const query=omitContacts(options.query).slice(0,600);
 if(rt.signal.aborted||!query||!rt.config.cloudflare.search)return {data:[]};
 const r=await reserveArchie(rt,Math.ceil(archieBytes(query)/3)+64,0,new Set(),true);
 if(!r)return {data:[]};
 let error;
 try{
  const results=await archieDeadline(rt,async()=>{
   if(rt.env.ARCHIE_SEARCH?.search){
    const found=await rt.env.ARCHIE_SEARCH.search({query,ai_search_options:{
     retrieval:{retrieval_type:'hybrid',fusion_method:'rrf',match_threshold:.46,max_num_results:15},
     query_rewrite:{enabled:false},reranking:{enabled:false}}});
    return {data:(found.chunks||[]).map(c=>({filename:c.item?.key,score:c.score,content:[{text:c.text}]}))};
   }
   // Existing Pages project still uses the original indexed corpus.
   return rt.env.AI.autorag('mvpd-records').search({...options,query,rewrite_query:false,
    ranking_options:{score_threshold:.46},reranking:{enabled:false}});
  });
  return {data:(results?.data||[]).filter(f=>Number(f.score)>=.46).slice(0,15)};
 }catch(e){error=e;return {data:[]}}
 finally{await finishArchie(rt,r,null,error,error?.headers)}
}
function archieRuntime(env,request,context){
 const local=new AbortController();
 if(request.signal?.aborted)local.abort();
 else request.signal?.addEventListener('abort',()=>local.abort(),{once:true});
 const config=archieConfig(env);
 const rt={db:env.ARCHIE_DB,env,config,context,signal:local.signal,cancel:()=>local.abort(),
  started:Date.now(),provider:'documents',rejected:0,progress:()=>{},hit:false};
 const ai={routed:true};
 if(config.groq.enabled||config.cloudflare.enabled)ai.run=(_name,opts)=>archieInfer(rt,opts);
 if(config.cloudflare.search)ai.autorag=()=>({search:options=>archieSemantic(rt,options)});
 rt.ai=ai;
 return rt;
}
async function archieMeasure(rt){
 const elapsed=Date.now()-rt.started;
 await updateLedger(rt.db,s=>{
  const bucket=rt.signal.aborted?'interrupted':outcomeKeys.includes(rt.outcome)?rt.outcome:'errors';
  s.results=outcomeTotals(s.results);
  s.results[bucket]++;
  s.requests++;s.latency+=elapsed;s.rejected+=rt.rejected;
  if(rt.first!=null){s.first+=rt.first;s.firstCount++}
  if(rt.hit)s.hits++;
  if(rt.semantic)s.semantic++;
  if(rt.lookup){s.lookups++;if(rt.found)s.found++}
  if(rt.signal.aborted)s.stopped++;
  return true;
 });
}
