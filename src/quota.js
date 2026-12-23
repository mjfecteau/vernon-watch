// Shared by every Pages isolate. Never store messages, user identifiers or API keys.
// A successful atomic D1 compare-and-swap is required BEFORE any billable operation.
const generationModels={groq:'openai/gpt-oss-120b',cloudflare:'@cf/openai/gpt-oss-120b'};
const usageDay=now=>new Date(now).toISOString().slice(0,10);
function archieConfig(env){
 const n=(name,def,max=def)=>{
  const v=Number(env['ARCHIE_'+name]??def);
  return Number.isSafeInteger(v)&&v>=0?Math.min(v,max):0;
 };
 const shared=(name,max)=>{
  const v=Number(env['ARCHIE_'+name]??0);
  return Number.isSafeInteger(v)&&v>=0?v:max;
 };
 const cf=env.ARCHIE_CF_FREE==='true',groq=env.ARCHIE_GROQ_FREE==='true';
 // These switches attest to hard free plans, never authorize paid overage.
 const enabled=env.ARCHIE_ENABLED!=='false'&&!!env.ARCHIE_DB?.prepare;
 const order=env.ARCHIE_PRIORITY==='cloudflare'?['cloudflare','groq']:['groq','cloudflare'];
 return {order,enabled,strict:true,timeout:Math.max(100,n('TIMEOUT_MS',6500,15000)),
  threshold:Math.max(1,n('BREAKER_FAILURES',3,10)),backoff:Math.max(100,n('BACKOFF_MS',1200,60000)),
  maxOutput:Math.max(64,n('OUTPUT_TOKENS',512,1000)),
  groq:{enabled:enabled&&groq&&!!env.GROQ_API_KEY?.trim(),rpm:n('GROQ_RPM',10),rpd:n('GROQ_RPD',100),tpm:n('GROQ_TPM',8000),tpd:n('GROQ_TPD',200000),
   sharedRequests:shared('GROQ_SHARED_REQUESTS',100),sharedTokens:shared('GROQ_SHARED_TOKENS',200000)},
  cloudflare:{enabled:enabled&&cf&&typeof env.AI?.run==='function',rpm:n('CF_RPM',300),rpd:n('CF_RPD',800,5000),
   limit:n('CF_NEURONS',9000,10000),shared:shared('CF_SHARED_NEURONS',10000),
   search:enabled&&cf&&env.ARCHIE_SEARCH_FREE==='true'&&!!(env.ARCHIE_SEARCH?.search||env.AI?.autorag),
   embeddingRate:Math.max(18582,n('EMBEDDING_NEURONS_PER_M',18582,1000000))}};
}
function emptyProvider(){
 return {requests:0,faults:0,failures:0,until:0,input:0,output:0,estimated:0,neurons:0,
  embeddings:0,embeddingTokens:0,embeddingNeurons:0,window:[],latency:0,completed:0,last:'idle'};
}
// Fixed buckets only. Never persist free text, identities or per-user events.
const outcomeKeys=['answered','clarify','unverified','privacy','limited','interrupted','errors'];
function outcomeTotals(saved){
 return Object.fromEntries(outcomeKeys.map(k=>[k,Number.isSafeInteger(saved?.[k])&&saved[k]>=0?saved[k]:0]));
}
function archieFresh(now,old={}){
 const state={day:usageDay(now),groq:emptyProvider(),cloudflare:emptyProvider(),active:'documents',
  results:outcomeTotals(),requests:0,hits:0,semantic:0,lookups:0,found:0,rejected:0,failovers:0,latency:0,first:0,firstCount:0,stopped:0};
 for(const name of ['groq','cloudflare']){
  const p=old[name];
  if(p)for(const k of ['until','failures','window','requestsLeft','requestsReset','tokensLeft','tokensReset'])
   if(p[k]!==undefined)state[name][k]=p[k];
 }
 return state;
}
async function readLedger(db){
 const row=await db.prepare('SELECT revision,counters FROM archie_usage WHERE scope=?').bind('account-v1').first();
 const now=Date.now(),saved=row?JSON.parse(row.counters):null;
 if(row&&(!Number.isSafeInteger(row.revision)||!saved?.day))throw Error('Ledger unavailable');
 const state=saved?.day===usageDay(now)?saved:archieFresh(now,saved||{});
 for(const name of ['groq','cloudflare']){
  const p=state[name];
  p.window=p.window.filter(([at])=>at>now-60000);
  for(const key of ['requests','tokens'])if(p[key+'Reset']<=now){delete p[key+'Left'];delete p[key+'Reset']}
 }
 return {state,revision:row?.revision||0};
}
async function updateLedger(db,edit){
 if(!db?.prepare)return null;
 try{
  for(let tries=0;tries<7;tries++){
   const {state,revision}=await readLedger(db);
   const result=edit(state);
   if(!result)return null;
   const stmt=revision?
    db.prepare('UPDATE archie_usage SET counters=?,revision=revision+1 WHERE scope=? AND revision=?').bind(JSON.stringify(state),'account-v1',revision):
    db.prepare('INSERT OR IGNORE INTO archie_usage(scope,revision,counters) VALUES (?,1,?)').bind('account-v1',JSON.stringify(state));
   if((await stmt.run()).meta.changes===1)return result;
  }
 }catch{} // Fail closed on missing schema, stale reads or unavailable storage.
 return null;
}
const cfUnits=(input,output)=>Math.ceil((input*31818+output*68182)/1e6);
function capacityOf(name,p,c){
 const rpm=Math.max(0,c.rpm-p.window.length);
 if(name==='cloudflare'){
  const neurons=Math.max(0,Math.min(c.limit,10000-c.shared)-p.neurons);
  const requests=Math.max(0,c.rpd-p.requests);
  return {rpm,requests,neurons,fraction:Math.min(rpm/(c.rpm||1),neurons/(c.limit||1),requests/(c.rpd||1))};
 }
 const requests=Math.max(0,Math.min(c.rpd-c.sharedRequests-p.requests,p.requestsLeft??Infinity));
 const minute=Math.max(0,Math.min(c.tpm-p.window.reduce((s,r)=>s+r[1],0),p.tokensLeft??Infinity));
 const day=Math.max(0,c.tpd-c.sharedTokens-p.input-p.output);
 return {requests,rpm,minute,day,fraction:Math.min(rpm/(c.rpm||1),minute/(c.tpm||1),day/(c.tpd||1),requests/(c.rpd||1))};
}
async function reserveArchie(rt,input,desired,tried,embedding=false){
 const cfg=rt.config;
 if(!cfg.enabled||rt.signal.aborted)return null;
 return updateLedger(rt.db,state=>{
  const candidates=[];
  for(const name of cfg.order){
   const p=state[name],c=cfg[name];
   if(tried.has(name)||p.until>Date.now()||(embedding?name!=='cloudflare'||!c.search:!c.enabled))continue;
   const left=capacityOf(name,p,c);
   if(!left.rpm||!left.requests)continue;
   const remaining=name==='groq'?Math.min(left.minute,left.day)-input:Math.floor((left.neurons*1e6-31818*input)/68182);
   const output=embedding?0:Math.min(desired,cfg.maxOutput,remaining);
   const neurons=embedding?Math.ceil(input*c.embeddingRate/1e6):name==='groq'?0:cfUnits(input,output);
   if(embedding?neurons>left.neurons:output<64)continue;
   candidates.push({name,input,output,neurons,embedding,day:state.day,at:Date.now(),fraction:left.fraction});
  }
  if(!candidates.length)return null;
  // Keep the configured order until the preferred pool gets tight.
  const pick=candidates.length===2&&candidates[0].fraction<.15&&candidates[1].fraction>.35?candidates[1]:candidates[0];
  const p=state[pick.name];
  p.requests++;p.input+=input;p.output+=pick.output;p.neurons+=pick.neurons;
  if(embedding){p.embeddings++;p.embeddingTokens+=input;p.embeddingNeurons+=pick.neurons}
  p.window.push([pick.at,input+pick.output]);
  if(p.requestsLeft!=null)p.requestsLeft--;
  if(p.tokensLeft!=null)p.tokensLeft=Math.max(0,p.tokensLeft-input-pick.output);
  if(tried.size)state.failovers++;
  return pick;
 });
}
function retryDuration(value,now){
 if(!value)return 0;
 if(/^\d+(?:\.\d+)?$/.test(value))return Math.ceil(Number(value)*1000);
 if(/^(?:\d+(?:\.\d+)?(?:ms|s|m|h|d))+$/.test(value))
  return [...value.matchAll(/(\d+(?:\.\d+)?)(ms|s|m|h|d)/g)].reduce((total,[,n,k])=>total+Math.ceil(n*({ms:1,s:1000,m:60000,h:3600000,d:86400000})[k]),0);
 return Math.max(0,(Date.parse(value)||0)-now);
}
async function finishArchie(rt,r,usage,error,headers){
 const now=Date.now();
 await updateLedger(rt.db,state=>{
  const p=state[r.name],sameDay=state.day===r.day;
  const input=usage?.prompt_tokens??usage?.input_tokens,output=usage?.completion_tokens??usage?.output_tokens;
  if(sameDay){
   p.latency+=now-r.at;p.completed++;
   if(!error&&Number.isSafeInteger(input)&&input>0&&Number.isSafeInteger(output)&&output>=0&&!r.embedding){
    p.input+=input-r.input;p.output+=output-r.output;
    if(r.name==='cloudflare')p.neurons+=cfUnits(input,output)-r.neurons;
   }else p.estimated++;
  }
  // Never refund unknown usage, cancellations or timeouts. Keep the per-minute upper bound.
  for(const key of ['requests','tokens']){
   const left=headers?.get?.('x-ratelimit-remaining-'+key);
   if(r.name==='groq'&&left!=null&&/^\d+$/.test(left)){
    p[key+'Left']=Math.min(Number(left),p[key+'Left']??Infinity);
    p[key+'Reset']=now+(retryDuration(headers.get('x-ratelimit-reset-'+key),now)||60000);
   }
  }
  if(error&&!rt.signal.aborted){
   const code=Number(error.status||error.statusCode)||0;
   p.failures++;p.faults++;
   const delay=Math.min(300000,rt.config.backoff*2**Math.min(p.failures-1,9));
   const retry=retryDuration(headers?.get?.('retry-after')||String(error.retryAfter||''),now);
   p.until=Math.max(p.until,now+Math.max(delay,retry,p.failures>=rt.config.threshold?60000:0,code===429&&!retry?60000:0,code===401||code===403?300000:0));
   p.last=code===429?'rate limited':code===408?'timeout':code===401||code===403?'access denied':'failed';
  }else if(!error&&p.until<=now){
   p.failures=0;p.last='healthy';if(!r.embedding)state.active=r.name;
  }
  return true;
 });
}
async function archieStatus(env){
 const c=archieConfig(env),now=Date.now();
 let state;
 try{state=(await readLedger(env.ARCHIE_DB)).state}catch{return {strict:true,ledger:false,active:'documents',priority:c.order}}
 const {groq,cloudflare,...metrics}=state;
 const providers=c.order.map(name=>{
  const p=state[name],remaining=capacityOf(name,p,c[name]);
  const status=!c[name].enabled?'disabled':p.until>now?'cooldown':!remaining.fraction?'budget exhausted':p.last;
  return {name,model:generationModels[name],status,enabled:c[name].enabled,remaining,
   retryAt:p.until>now?new Date(p.until).toISOString():null,requests:p.requests,failures:p.faults,
   input:p.input,output:p.output,estimated:p.estimated,neurons:p.neurons,embeddings:p.embeddings,
   embeddingNeurons:p.embeddingNeurons,embeddingTokens:p.embeddingTokens,averageMs:p.completed?Math.round(p.latency/p.completed):null};
 });
 return {...metrics,strict:true,ledger:true,priority:c.order,providers,estimatedSpendUSD:0,
  cfEquivalentUSD:Number((cloudflare.neurons*.011/1000).toFixed(5)),
  cfSharedReserve:c.cloudflare.shared,groqSharedTokens:c.groq.sharedTokens,groqSharedRequests:c.groq.sharedRequests};
}
