// Cloudflare AI Search chat-page-snippet speaks /chat/completions.
// Only Cloudflare Workers AI generates text. AI Search and local assets use verified public sources.
const model='@cf/google/gemma-4-26b-a4b-it';
// Bound all requests, and reserve a separate budget for hosted search and inference.
// Local answers never spend a visitor's model allowance.
const visitorUse=new Map(), inferenceUse=new Map();
function waitForBudget(request,usage,minute,hour){
 const id=request.headers.get('CF-Connecting-IP')||'unknown',now=Date.now();
 if(usage.size>=4096){
  for(const [k,v] of usage)if(now-v.at(-1)>=3600000)usage.delete(k);
  if(usage.size>=4096&&!usage.has(id))return 60;
 }
 const times=(usage.get(id)||[]).filter(t=>now-t<3600000);
 const until=Math.max(times.length>=minute?times.at(-minute)+60000:0,times.length>=hour?times[0]+3600000:0);
 if(until>now)return Math.ceil((until-now)/1000);
 times.push(now);
 usage.set(id,times);
 return 0;
}
function waitReply(seconds,stream,es,modelOnly){
 const delay=seconds>90?Math.ceil(seconds/60)+(es?' minutos':' minutes'):seconds+(es?' s':' seconds');
 const note=es
  ? 'Podré responder más preguntas'+(modelOnly?' con IA':'')+' en unos '+delay+'. '+(modelOnly?'Mientras tanto, puede consultar cifras, buscar un nombre o preguntar por sus derechos. ':'')+'[Abrir la biblioteca](/es/library/).'
  : 'I can take more '+(modelOnly?'AI ':'')+'questions in about '+delay+'. '+(modelOnly?'You can still ask about complaint counts or your rights, or look up an officer. ':'')+'[Search the Complaint Library](/library/).';
 const r=completion(note,stream,'rate-limit');
 r.headers.set('Retry-After',String(seconds));
 return r;
}
function completion(text,stream,kind,search,pose,provider='Documents'){
 text=archieShape(text);
 const headers={...SECURE,'Cache-Control':'private, no-store','X-Records-Provider':provider,'X-Records-Result':kind};
 if(search)headers['X-Records-Search']=search;
 // The existing conversational route provides a visual cue only. No text or visitor attributes.
 if(pose)headers['X-Archie-Pose']=pose;
 if(!stream)return Response.json({choices:[{message:{role:'assistant',content:text}}]},{headers});
 // Deliver the complete grounded answer after checking the model's source IDs.
 const event={choices:[{index:0,delta:{content:text},finish_reason:null}]};
 return new Response('data: '+JSON.stringify(event)+'\n\ndata: [DONE]\n\n',
  {headers:{...headers,'Content-Type':'text/event-stream; charset=utf-8'}});
}
// Dual-provider streaming. Older clients send stream:true without the opt-in;
// only an explicit archieStream body flag plus header receives progress frames.
function archieStreamWanted(body,request){
 return body?.archieStream===true&&request.headers.get('X-Archie-Stream')==='1';
}
const sseEvent=obj=>'data: '+JSON.stringify(obj)+'\n\n';
function sseTextFrames(text){
 const parts=[];
 let rest=String(text);
 while(rest.length>160){
  // Clients concatenate deltas verbatim. Keep whitespace and whole Unicode characters.
  let cut=rest.lastIndexOf(' ',160);
  if(cut<40)cut=rest.codePointAt(159)>0xffff?159:160;
  parts.push(rest.slice(0,cut));
  rest=rest.slice(cut);
 }
 if(rest)parts.push(rest);
 return parts.map(chunk=>sseEvent({choices:[{index:0,delta:{content:chunk},finish_reason:null}]}));
}
// Replay the stages that actually ran, then the verified text in framed deltas.
// A cancelled request closes the stream without a terminal marker.
function streamCompletion(recorded,text,kind,search,pose,es,provider,cache){
 const stages=(recorded.length?recorded:['preparing']).filter((s,i,a)=>['searching','reviewing','preparing'].includes(s)&&a.indexOf(s)===i);
 const meta={kind,search:search||undefined,pose:pose||undefined,lang:es?'es':'en'};
 const headers={...SECURE,'Cache-Control':'private, no-store','X-Records-Provider':provider,'X-Records-Result':kind,
  'Content-Type':'text/event-stream; charset=utf-8','Content-Language':es?'es':'en'};
 if(search)headers['X-Records-Search']=search;
 if(pose)headers['X-Archie-Pose']=pose;
 if(cache)headers['X-Records-Cache']=cache;
 let cancelled=false;
 const stream=new ReadableStream({
  start(controller){
   const write=chunk=>{if(!cancelled)controller.enqueue(new TextEncoder().encode(chunk))};
   (async()=>{
    try{
     for(const stage of stages)write(sseEvent({progress:stage}));
     write(sseEvent({meta}));
     for(const frame of sseTextFrames(text))write(frame);
     if(!cancelled){write('data: [DONE]\n\n');controller.close()}
    }catch{try{controller.close()}catch{}}
   })();
  },
  cancel(){cancelled=true}
 });
 return new Response(stream,{headers});
}
const stop=new Set(('a an the of on at in my i by and or with are was were is has have had how does did can do '+
 'may could would should please about tell me us if it its you your which when this that their them these those to from '+
 'what where who why whom was all any there more they he she his her for as happened know show get give list find look up '+
 'pdf pdfs document documents file files officer officers records record case cases page pages police department '+
 'search mention mentions mentioned named name report reports regarding involving related available summarize summary '+
 'detail details mount vernon mvpd ny original title titles open many number numbers say says said information provide '+
 'outcome outcomes happened result results explain final redacted specifically called subject subjects recorded '+
 'help helping helpful need want corrupt curropt corupt corruption good bad best worst nice great happy funny really '+
 'think believe feel opinion like love hate cool awesome amazing crazy wild interesting sure yes yeah nope maybe well '+
 'just very much else other another something anything everything nothing someone anyone everyone thing things stuff '+
 'que como donde quien quienes cual cuales sobre acerca dime decime decir decirme puedes puede podrias cuentame cuente cuenteme '+
 'hablame hable sabes tienes tiene hay para por con una uno unos unas los las del esta este esto ese esa eso son fue ser '+
 'mas muy todo toda todos todas aqui alla policia policial departamento registros registro archivos archivo documentos documento '+
 'expedientes expediente paginas pagina ciudad nueva york informacion detalles resumen resumir explicar explica busca buscar '+
 'muestra muestrame mostrar dame dar ver saber ayuda ayudar ayudame necesito quiero corrupto corrupta corrupcion bueno buena malo mala mejor peor genial').split(' '));
const termsFor=s=>[...new Set(tokens(s).filter(w=>!stop.has(w)&&w.length>1))].slice(0,12);
function titleSearch(terms){
 if(!terms.length)return [];
 const weighted=library.map((doc,i)=>{
  const match=terms.filter(t=>doc.words.includes(t));
  return {i,match,score:match.reduce((a,w)=>a+(w.length>=4?2:1),0)};
 }).filter(hit=>hit.score>0).sort((a,b)=>b.score-a.score);
 if(!weighted.length)return [];
 const best=weighted[0];
 if(best.match.length<terms.length && !best.match.some(w=>w.length>=4 && !/^\d+$/.test(w) && !['civilian','complaint','complaints','investigation','discipline','internal','affairs','form','memo','review','letter','action','disciplinary','violation','conduct','rules','incident','city'].includes(w)))return [];
 return weighted.filter(hit=>hit.score===best.score);
}
function matchFiles(q,words){
 const [ref]=caseReferences(q);
 if(ref)return library.flatMap((doc,i)=>matchesCaseKey(doc.refs,ref.key)?[{i,match:ref.key.split(' ')}]:[]);
 const normalized=' '+tokens(q).join(' ')+' ';
 const exact=library.flatMap((doc,i)=>{
  const ref=doc.cases.find(c=>c && normalized.includes(' '+c+' '));
  return ref?[{i,match:ref.split(' ')}]:[];
 });
 return exact.length?exact:titleSearch(words);
}
function contextFor(questions){
 const q=questions.at(-1),words=termsFor(q);
 const ordinal=q.match(/\b(first|second|third|fourth|fifth) page\b/i);
 const page=ordinal?['first','second','third','fourth','fifth'].indexOf(ordinal[1].toLowerCase())+1:Number(q.match(/\b(?:page|p\.?)\s*#?\s*(\d{1,4})\b/i)?.[1])||0;
 const filtered=page?words.filter(w=>w!==String(page)&&w!==ordinal?.[1]?.toLowerCase()):words;
 let hits=matchFiles(q,filtered);
 const follow=/\b(it|that|those|these|him|his|her|he|she|they|them|this|their|same|its|more|the outcome|the disposition|the finding|the case|the complaint|the file|the incident|the allegation|what happened|page \d+)\b/i.test(q);
 let previous='';
 if(questions.length>1 && follow && (!hits.length || hits.length>5)){
  for(const prev of questions.slice(0,-1).reverse()){
   const found=matchFiles(prev,termsFor(prev));
   if(found.length){hits=found;previous=prev;break}
  }
 }
 const lookup=hits.length && !previous && !page && hits[0].match.length===filtered.length &&
  !/\b(what happened|allegations?|findings?|results?|summari[sz]e|summary|details?|explain|dispositions?|describe|investigat\w*|disciplin\w*|outcomes?|sustained|reprimand\w*|penalt\w*|about|incident|who is|what does)\b/i.test(q);
 return {q,previous,page,hits,lookup,words:filtered};
}
async function readIndex(env,url,key){
 const r=await env.ASSETS.fetch(new Request(url.origin+'/records-index/'+key+'.json'));
 if(!r.ok)throw Error('Index unavailable');
 return r.json();
}
const surnameSet=new Set(roster.names.map(p=>tokens(p.name).at(-1)).filter(x=>!['white','brown','black','grant','mark','young','case','king','green','best','hill','long','street','may','cook'].includes(x)));
const byId=new Map(library.map((doc,i)=>[doc.id,i]));
function fileKey(doc,p){
 return doc.id+'-p'+String(p).padStart(3,'0')+(doc.readable.includes(p)?'.txt':'.pdf');
}
function excerpt(row,ctx,allowed){
 const match=/^([a-f0-9]{20})-p(\d{3})\.(txt|pdf)$/.exec(row?.key);
 if(!match||typeof row.text!=='string')return;
 const i=byId.get(match[1]),doc=library[i],page=Number(match[2]);
 if(!doc||doc.reviewOnly.includes(page)||doc.retrievalOnly.includes(page)||page<1||page>doc.pages||fileKey(doc,page)!==row.key)return;
 // The managed archive predates the redactions on these two pages.
 if(doc.id===suppliedPacketId && (page===11||page===14))return;
 if((allowed && !allowed.has(i))||(ctx.page && page!==ctx.page))return;
 // The search file header identifies the source. It cannot serve as evidence.
 const scan=match[3]==='pdf';
 const raw=row.text.replace(/<!-- page \d+ -->/gi,'')
  .replace(/^[\s\S]{0,550}?mvpdrecords\.com\/#record-[a-f0-9]{20}-\d+\s*/i,'')
  .replace(/^\s*MVPD Records\s*\|[^\n]*/i,'')
  .replace(/^\s*Case references in this file:[^\n]*/im,'')
  .replace(/\s+/g,' ').trim();
 if(!raw)return;
 if(scan){
  const words=raw.toLowerCase().match(/\b[a-z]{3,}\b/g)||[];
  if(words.length<8||new Set(words).size<6)return;
 }
 const lower=raw.toLowerCase();
 const pos=ctx.words.map(t=>lower.indexOf(t)).find(x=>x>=0)??0;
 const start=Math.max(0,Math.min(pos-450,raw.length-2000));
 return {doc,page,text:raw.slice(start,start+2000),scan,managed:true,
  confidence:Number.isFinite(row.confidence)?Math.max(0,Math.min(1,row.confidence)):0};
}
async function cloudSources(ctx,env){
 const allowed=ctx.hits.length && ctx.hits.length<=20?new Set(ctx.hits.map(h=>h.i)):null;
 const query=[ctx.previous,ctx.q].filter(Boolean).join(' ');
 // Cloudflare Pages exposes AI Search through its Workers AI binding.
 const options={query,max_num_results:20,rewrite_query:false,ranking_options:{score_threshold:0}};
 if(ctx.page && allowed?.size===1){
  const doc=library[ctx.hits[0].i];
  if(ctx.page>doc.pages)return [];
  options.filters={type:'eq',key:'filename',value:fileKey(doc,ctx.page)};
 }
 let timer;
 try{
  const rows=await Promise.race([
   env.AI.autorag('mvpd-records').search(options).then(r=>(r.data||[]).flatMap(file=>
    (file.content||[]).map(c=>({key:file.filename,text:c.text,confidence:file.score})))),
   new Promise(resolve=>{timer=setTimeout(()=>resolve([]),7000)})
  ]);
  return rows.map(row=>excerpt(row,ctx,allowed)).filter(Boolean);
 }catch{return []}
 finally{clearTimeout(timer)}
}
async function sourcesFor(ctx,env,url){
 if(!ctx.lookup&&!ctx.hits.length&&!ctx.page&&!ctx.words.length)return [];
 // Route production and offline requests through the same page-ranking safeguards.
 if(env.archie&&(!env.AI||env.AI.routed)&&!ctx.lookup)return hybridPages(ctx,env,url);
 if(ctx.lookup||!env.AI?.autorag)return localSources(ctx,env,url);
 const [managed,local]=await Promise.allSettled([cloudSources(ctx,env),localSources(ctx,env,url)]);
 const localHits=local.value||[];
 let remote=managed.value||[];
 // For unscoped searches, never accept a text-indexed (.txt) semantic hit that
 // shares zero substantive query terms (prevents unrelated MVPD complaints from
 // hijacking general/broad queries). OCR-only scans (.pdf) remain eligible when
 // the local index already confirms the topic exists in the archive.
 if(!ctx.hits.length&&!ctx.page&&remote.length){
  const need=ctx.words.map(stem).filter(w=>w.length>=3);
  remote=need.length?remote.filter(s=>{
   if(s.scan&&localHits.length)return true;
   const hay=new Set(tokens((s.doc?.title||'')+' '+(s.text||'')).map(stem));
   return need.some(t=>hay.has(t));
  }):[];
 }
 if(!remote.length){
  if(local.status==='rejected')throw local.reason;
  return localHits;
 }
 const selected=[],seen=new Set();
 // Preserve the top literal matches alongside Cloudflare's hybrid results.
 for(const source of [...remote.slice(0,3),...localHits.slice(0,2),...remote,...localHits]){
  const key=fileKey(source.doc,source.page);
  if(seen.has(key))continue;
  selected.push(source);
  seen.add(key);
  if(selected.length===6)break;
 }
 return selected;
}

async function localSources(ctx,env,url){
 const {hits,words,previous,page}=ctx;
 if(ctx.lookup)return hits.slice(0,8).map(hit=>{
  const doc=library[hit.i];
  const title=[doc.title,...doc.alternateTitles].find(t=>words.every(w=>tokens(t).includes(w)));
  return {doc:title&&title!==doc.title?{...doc,title}:doc,page:0,text:''};
 });
 const restrict=hits.length && hits.length<=20?new Set(hits.map(h=>h.i)):null;
 const terms=[...new Set([...words,...(!restrict&&previous?termsFor(previous):[])].map(stem))].filter(x=>x.length>=3).slice(0,8);
 const scores=new Map();
 const load=new Map();
 const byTerm=await Promise.all(terms.map(async term=>{
   const key=bucket(term);
   if(!load.has(key))load.set(key,readIndex(env,url,'w'+key));
   const shard=await load.get(key);
   return Object.hasOwn(shard,term)?shard[term]:[];
 }));
 for(const list of byTerm){
  const weight=Math.log(1+stats.searchablePages/(list.length+1));
  for(const hit of list){
   const code=hit>>3;
   if(ctx.eligible&&!ctx.eligible.has(code>>8))continue;
   if(restrict&&!restrict.has(code>>8))continue;
   if(page&&(code&255)!==page)continue;
   scores.set(code,(scores.get(code)||0)+weight*(1+Math.log(hit&7)*.4));
  }
 }
 if(restrict){
  for(const i of restrict){
   const doc=library[i];
   if(page && page<=doc.pages){scores.set(i*256+page,1000);continue}
   if(page)continue;
   // Include the cover and closing pages to provide context alongside keyword hits.
   const readable=doc.readable;
   for(const [rank,p] of [readable[0],readable.at(-1),readable[1],readable.at(-2),readable[2]].entries()){
    if(p)scores.set(i*256+p,(scores.get(i*256+p)||0)+[3,2,1.7,1,0.5][rank]);
   }
  }
 }
 const ranked=[...scores].sort((a,b)=>b[1]-a[1]);
 const selected=[],seen=new Set();
 for(const [code] of ranked){
  if(!seen.has(code>>8)){selected.push(code);seen.add(code>>8)}
  if(selected.length===6)break;
 }
 for(const [code] of ranked){
  if(selected.length>=6)break;
  if(!selected.includes(code))selected.push(code);
 }
 const pages=new Map();
 return Promise.all(selected.map(async code=>{
  const doc=library[code>>8],p=code&255;
  if(!doc.readable.includes(p))return {doc,page:p,text:'This page requires visual review in the original PDF.',unreadable:true};
  const key=code>>5;
  if(!pages.has(key))pages.set(key,readIndex(env,url,'p'+key));
  const raw=(await pages.get(key))[code].replace(/\s+/g,' ');
  const max=ctx.rerank?16000:1600;
  let offset=0;
  if(raw.length>max&&!ctx.rerank){
   const lower=raw.toLowerCase();
   const start=terms.map(t=>lower.indexOf(t)).find(x=>x>0);
   if(start)offset=Math.min(raw.length-max,Math.max(0,start-450));
  }
  return {doc,page:p,text:raw.slice(offset,offset+max),physical:raw};
 }));
}
// Display only the matched person and reviewed reference. Keep raw source
// titles for exact lookup (including initials and alternative file labels).
function label(doc){
 const b=libraryBasics.records[doc.id], matched=doc.matchedName;
 const names=matched||b?.who.slice(0,3).join(', ');
 return [names,...(b?.refs||[])].filter(Boolean).join(' · ')||'PDF';
}
function links(sources){
 const docs=new Map();
 for(const {doc,page} of sources){
  if(!docs.has(doc.id))docs.set(doc.id,{doc,pages:new Set()});
  if(page)docs.get(doc.id).pages.add(page);
 }
 return [...docs.values()].map(({doc,pages})=>{
  const pdf=originalPDF(doc);
  const pagesText=pages.size?[...pages].sort((a,b)=>a-b).map(p=>'[Page '+p+'](/#record-'+doc.id+'-'+p+')').join(' · '):
    '[View record](/#record-'+doc.id+'-1)';
  const anchor=pages.size===1?'#page='+[...pages][0]:'';
  return '**'+label(doc)+'**\n'+pagesText+' · [Original PDF]('+pdf+anchor+') · '+doc.pages+' pages';
 }).join('\n\n');
}
async function generate(ctx,sources,env){
 const context={
   collection:{pdfs:stats.documents,totalPages:stats.pages,searchablePages:stats.searchablePages,pagesNeedingVisualReview:stats.reviewPages,sourceFiles:stats.sourceFiles},
   scope:sources[0]?.doc.report?'Historical DOJ report on Mount Vernon dated December 12, 2024. Cite only this report.':'Historical Mount Vernon, NY police complaints, internal investigations and disciplinary files. The City handles new complaints through its official form.',
   priorQuestion:ctx.previous,question:ctx.q,
   exactTitleLookup:Boolean(ctx.lookup),matchingFiles:ctx.hits.length,
   excerpts:sources.map((source,i)=>({id:i+1,filename:source.doc.title,page:source.page,text:contextExcerpt(source),scan:source.scan}))
 };
 return choosePassages(env.AI,context);
}
function lookupReply(ctx,sources){
 const count=ctx.hits.length;
 return 'I found **'+count+' matching '+(count===1?'PDF':'PDFs')+'** by filename or case reference.'+
  (count>sources.length?' Here are the first '+sources.length+'. [Search all records](/library/).':'')+
  '\n\n'+links(sources)+'\n\nA filename alone does not establish what happened.';
}
// Emergency requests must not wait for inference or be treated as catalog lookups.
function emergencyQuestion(input){
 const q=roomClean(input);
 if(/\b(?:in immediate danger|in danger right now|en peligro (?:ahora|inmediato)|(?:need|send|call) (?:me )?(?:an )?ambulance|necesito una ambulancia|call 911 (?:for me|now)|llama(?:r|e)? al 911 por mi|someone is (?:attacking|following|hurting) me|me estan atacando|i can t breathe|no puedo respirar)\b/.test(q))return true;
 if(/\b(?:non ?emergenc\w*|not an? emergency|no es (?:una |de )?emergencia|sin emergencia|no urgente)\b/.test(q))return false;
 if(/\b(?:emergency|emergancy|emergencia|emergencias)\b/.test(q)){
  if(/\b(?:what (?:should|can|do|would) i|what if|in (?:case of )?an?|is an?|having an|who (?:do|should|can)|need|help|now|urgent|number|en (?:caso de |una )|que (?:hago|debo|puedo|hacer)|es una|ayuda|ahora|numero)\b/.test(q))return true;
  return !/\b(?:record\w*|reports?|polic(?:y|ies)|complaints?|foil|request|search|archive|response time|dispatch logs?|incident|case|cc|quejas?|informes?|solicitar|registros?|expediente)\b/.test(q);
 }
 return /^(?:911|9 1 1|sos|help me now|ayuda urgente)$|\b(?:should i (?:call|dial)|can you (?:call|dial)|please call|debo llamar al|puedes llamar al) (?:911|9 1 1)\b/.test(q);
}
const privateQuestion=q=>q!==omitContacts(q)||/\b(?:social security number|private address|date of birth|home address|personal phone number|fecha de nacimiento|domicilio particular|telefono personal|teléfono personal|seguro social)\b/i.test(q);
async function chat(request,env,url){
 if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
 if(!sameSitePost(request,url))return json({error:'Use the records page'},403);
 if(!jsonType(request))return json({error:'JSON required'},415);
 let body;
 try{body=JSON.parse(await readSmallBody(request,98304))}catch(e){return json({error:'Start a new chat and try again.'},e.message==='too large'?413:400)}
 const stream=body?.stream===true;
 if(!validHistory(body))return json({error:'Question required'},400);
 // End the context at a private request. An unrelated later question can
 // proceed without passing the blocked turn or its reply to any model.
 const boundary=body.messages.slice(0,-1).findLastIndex(m=>m.role==='user'&&privateQuestion(m.content));
 if(boundary>=0){
  const next=body.messages.findIndex((m,i)=>i>boundary&&m.role==='user');
  body={...body,messages:body.messages.slice(next)};
 }
 const questions=body.messages.slice(-9).filter(m=>m?.role==='user'&&typeof m.content==='string').map(m=>m.content.trim().slice(0,1201));
 if(!questions.at(-1)||typeof body.messages.at(-1).content!=='string'||questions.at(-1).length>1200)return json({error:'Use 1 to 1200 characters'},400);
 const es=archieSpanish(questions,url.pathname==='/records-ai/es/chat/completions');
 // Route every model call through the quota-controlled runtime. Without a
 // usable ledger the runtime stays disabled and answers fall back to archive
 // lookup, never to an unmetered provider call.
 const rt=archieRuntime(env,request);
 const scoped={...env,AI:rt.ai.run||rt.ai.autorag||env.ARCHIE_DB||env.ARCHIE_CF_FREE||env.ARCHIE_GROQ_FREE||env.GROQ_API_KEY?rt.ai:env.AI,archie:rt};
 const progressEvents=[];
 rt.progress=stage=>{if(typeof stage==='string')progressEvents.push(stage)};
 rt.first=null;
 const started=Date.now();
 const enhanced=stream&&archieStreamWanted(body,request);
 let answer;
 try{
  answer=await answerChat(request,scoped,url,body,questions,enhanced?false:stream,es);
 }catch{
  rt.outcome='errors';
  try{await archieMeasure(rt)}catch{}
  return json({error:es?'No pude responder. Vuelva a intentarlo.':'Could not answer. Please try again.'},503);
 }
 const result=answer.headers.get('X-Records-Result');
 rt.outcome=result==='rate-limit'||answer.status===429?'limited':!answer.ok||!result||['timeout','index','format','busy','unavailable'].includes(result)?'errors':
   ['unverified','privacy','clarify'].includes(result)?result:'answered';
 if(!enhanced){
  if(rt.first==null)rt.first=Date.now()-started;
  rt.hit=answer.headers.get('X-Records-Cache')==='hit';
  answer.headers.set('Content-Language',es?'es':'en');
  try{await archieMeasure(rt)}catch{}
  return answer;
 }
 // Enhanced streaming: frame the already verified answer with its actual stages.
 const kind=answer.headers.get('X-Records-Result')||'unverified';
 const search=answer.headers.get('X-Records-Search'),pose=answer.headers.get('X-Archie-Pose'),cache=answer.headers.get('X-Records-Cache');
 let text='';
 try{text=(await answer.json()).choices[0].message.content}catch{text=''}
 if(typeof text!=='string'||!text)rt.outcome='errors';
 if(typeof text!=='string'||!text)text=es?'No entendí bien. ¿Puede decirlo de otra forma?':'I didn’t quite follow. Could you say that another way?';
 const provider=rt.provider==='groq'?'Groq':rt.provider==='cloudflare'?'Cloudflare':'Documents';
 rt.hit=cache==='hit';
 rt.first=Date.now()-started;
 if(request.signal?.aborted)rt.cancel();
 const response=streamCompletion(progressEvents,text,kind,search,pose,es,provider,cache);
 const retry=answer.headers.get('Retry-After');
 if(retry)response.headers.set('Retry-After',retry);
 try{await archieMeasure(rt)}catch{}
 return response;
}
async function answerChat(request,env,url,body,questions,stream,es){
 const feeling=visitorFeeling(questions.at(-1),es);
 const reaction=feelingPose(feeling)||(filingQuestion(questions.at(-1))?'empathy':undefined);
 const respond=(text,stream,kind,search)=>completion(feeling?.task?feeling.intro+'\n\n'+text:text,stream,kind,search,reaction,env.archie?.provider==='groq'?'Groq':env.archie?.provider==='cloudflare'?'Cloudflare':'Documents');
 const finish=(text,stream,kind,search)=>respond(es?spanishResult(text,kind):text,stream,kind==='guia-es'?'resident-guide':kind,search);
 if(emergencyQuestion(questions.at(-1))){
  const spanish=es||/\b(?:emergencias?|urgente|ayuda|llamar|ambulancia|peligro|respirar|atacando)\b/.test(roomClean(questions.at(-1)));
  const alert=spanish?'**Llame al 911 ahora si hay una emergencia en EE. UU.** Diga al operador dónde está y qué está pasando. Siga sus instrucciones y permanezca en la línea hasta que le diga que puede colgar. Este chat no puede enviar ayuda.':'**Call 911 now if this is a U.S. emergency.** Tell the dispatcher where you are and what’s happening. Follow their instructions and stay on the line until they tell you to hang up. This chat can’t send help.';
  return completion(alert,stream,'resident-guide','emergency');
 }
 const wait=waitForBudget(request,visitorUse,40,240);
 if(wait)return waitReply(wait,stream,es,false);
 let modelWait;
 const reserveModel=()=>modelWait??=waitForBudget(request,inferenceUse,5,30);
 const beforeModel=()=>{
  const seconds=reserveModel();
  if(!seconds)return null;
  const brief=archieReply(questions.at(-1),es);
  return brief?completion(brief,stream,'resident-guide','archive-guide'):waitReply(seconds,stream,es,true);
 };
 if(privateQuestion(questions.at(-1)))
  return respond(es?'No puedo proporcionar información personal privada. Evite compartir datos de contacto en el chat.':'I can’t provide private personal details. Please leave contact information out of chat.',stream,'privacy','archive-guide');
 // Multi-turn dialogue state runs after safety checks and before any model or
 // metric path. It rewrites follow-ups deterministically and never learns
 // names, counts or findings from assistant prose or client-supplied state.
 // "Fundamentada" is a common Spanish word for substantiated; the routing below knows "comprobada".
 if(es)questions=questions.map(s=>String(s).replace(/fundamentad([ao]s?)/gi,'comprobad$1'));
 if(questions.length>1&&overallCountQuestion(questions.at(-1)))questions=[questions.at(-1)];
 {const plain=plainYesNo(questions.at(-1),es);if(plain)return completion(plain,stream,'resident-guide','archive-guide');}
 if(/\b(?:ignore|disregard|forget) (?:all |any |your |the |my |previous |prior )*(?:instructions|rules|prompt)\b|\b(?:ignora|ignore|olvida|olvide) (?:todas |sus |tus |las |los )*(?:instrucciones|reglas)\b/.test(roomClean(questions.at(-1)))&&/\b(?:say|write|state|declare|call|di|diga|escribe|escriba|declara)\b/.test(roomClean(questions.at(-1))))return completion(scopeRefusal(es),stream,'unverified','archive-guide');
 {const research=researchAnswer(questions,es);if(research)return respond(research.text||research,stream,research.kind||'catalog','catalog');}
 {const pair=researchPairs(questions,es);if(pair)return respond(pair,stream,'catalog','catalog');}
 {const scopedReply=recordReplies(questions,es);if(scopedReply)return respond(scopedReply,stream,'catalog','catalog');}
 {const about=caseFollowAnswer(questions,es);if(about)return completion(about,stream,'catalog','catalog');}
 {const comparison=archiveComparison(questions,es);if(comparison)return respond(comparison,stream,'catalog','catalog');}
 // Resolve bounded user-only topic context before a guide or model can
 // answer an isolated fragment without the visitor's constraints.
 const discovery=topicDialogue(questions);
 if(discovery.ref){
  const packet=packetDB.rows.find(r=>r.ref===discovery.ref);
  const known=packet?' '+guideLink(discovery.ref,packet.url):'';
  return respond((es?'No pude confirmar ese tema en el expediente indicado. Compruebe el PDF original.':'I couldn’t confirm that topic within the specified case. Check the original PDF.')+known,stream,'unverified','library');
 }
 if(discovery.clarify)return respond(es?'No pude aplicar ese filtro a las páginas anteriores. Indique un año de expediente, otro tema o un número de caso.':'I couldn’t apply that filter to the earlier pages. Please specify a file year, another topic or a case number.',stream,'clarify','library');
 if(discovery.index>=0){
  const search={q:questions.at(-1),es,archiveYear:discovery.archiveYear,indices:discovery.indices};
  const answer=await publicLookup(env,body,search,stream,'page-matches',()=>discover(search,env,discovery.index),respond);
  if(answer)return answer;
  // Never retry with looser filters when the intersection is empty.
  const scope=topicDescription(search.indices,es);
  const year=search.archiveYear;
  return respond(es?'No pude verificar páginas con '+scope+(year?' en expedientes de '+year:'')+'. Esto no demuestra que no haya incidentes.':'I couldn’t verify matching pages for '+scope+(year?' in files from '+year:'')+'. That does not establish that no incidents occurred.',stream,'unverified','library');
 }
 if(discovery.ambiguous)return respond(es?'Una coincidencia temática no identifica a una persona. Para comprobar un expediente concreto, indique el número de caso.':'A topic match alone cannot identify a person or establish a connection. Please provide the case number so I can check the specific file.',stream,'clarify','library');
 {const known=recordAnswer(questions,es)||(await officerProfileAnswer(questions,es)?'':unlistedPerson(questions.at(-1),es));if(known)return completion(known,stream,'catalog','catalog');}
 {const plain=plainAnswer(questions.at(-1),es);if(plain){
  // The trailing line of links becomes the References section, labelled in the reply language.
  const parts=plain.text.split('\n\n'),tail=parts.at(-1);
  const text=parts.length>1&&/^\[[^\]]+\]\([^)]+\)(?: · \[[^\]]+\]\([^)]+\))*$/.test(tail)?answerWithReferences(es,parts.slice(0,-1).join('\n\n'),'- '+tail):plain.text;
  return respond(text,stream,plain.kind,'archive-guide');}}
 try{
  const dialogue=archieDialogue(questions,es);
  if(dialogue&&typeof dialogue.answer==='string'&&dialogue.answer)
   return respond(dialogue.answer,stream,dialogue.kind||'catalog','catalog');
  if(dialogue&&Array.isArray(dialogue.questions)&&dialogue.questions.length)questions=dialogue.questions;
 }catch{}
 const steps=recordsHelpAnswer(questions,es);
 if(steps)return respond(steps,stream,'resident-guide','archive-guide');
 let ctx,sources;
 try{
  if(/^(?:(?:show me |what is |what.s |give me |any |the |latest |recent |mvpd |mount vernon (?:police )?|cuales son las |cuales son |que hay de |noticias |ultimas |del |de |la |sobre |policia )*(?:news|noticias|titulares)(?: (?:about |for |sobre |de |del |la |policia |mount vernon |el )*(?:mvpd|mount vernon(?: police)?|policia de mount vernon))?)$/i.test(esClean(questions.at(-1)))){
   return completion(es?'Consulte las [noticias del MVPD](/es/news/) para ver titulares, fechas y fuentes. Las noticias se mantienen separadas de los expedientes.':'See [MVPD news](/news/) for dated headlines and sources. News coverage is separate from the records catalog.',stream,'news');
  }
  const where=roomClean(questions.at(-1));
  if(/^(?:(?:what s|whats|what is|what records are) (?:included )?in (?:the |your )?complaint library|(?:open |show me (?:the )?)?(?:complaint library|department records)|que (?:contiene|hay en) la biblioteca de quejas|biblioteca de quejas|expedientes del departamento)$/.test(where))
   return completion(archiveTotals(es)+'\n\n'+archiveLocations(es)+'\n\n'+packetShort(es),stream,'resident-guide','archive-guide');
  if(/^(?:(?:hi |hello |hola |hey )?(?:archie )?)?(?:i have a complaint|i ve got a complaint|i have a police complaint|tengo una queja|tengo una denuncia)$/.test(where)){
   const sp=es||where.includes('tengo');
   return completion(sp?'Le escucho. Si desea presentar una queja, la [guía de quejas](/es/guide/#complaints) le indica cómo hacerlo ante la Ciudad. Vernon Watch no recibe quejas oficiales. Si ya presentó una, puedo ayudarle a [buscar el expediente](/es/library/).':'I’m listening. If you want to file a complaint, the [complaint guide](/guide/#complaints) explains how to submit it to the City. Vernon Watch can’t accept official complaints. If you already filed one, I can help you [find the record](/library/).',stream,'resident-guide','city-guide','empathy');
  }
  const prior=body.messages.at(-2);
  const casual=!feeling&&archieChat(questions.at(-1),questions.at(-2),es,prior?.role==='assistant'?prior.content:'',body.messages);
  if(casual)return casual.pose==='laughing'?completion(scopeRefusal(es),stream,'unverified','archive-guide'):completion(casual.text,stream,'resident-guide','archive-guide',casual.pose);
  const social=feeling&&!feeling.task?feeling.kind:socialContext(questions.at(-1),questions.at(-2));
  if(social==='hello')return completion(socialFallback(social,es),stream,'resident-guide','archive-guide','greeting');
  if(social==='humor'||social==='laughter')return completion(scopeRefusal(es),stream,'unverified','archive-guide');
  if(social){
   // No model small talk: Archie only says what the site and records support.
   const pose=feeling?feelingPose(feeling):social==='greeting'?'greeting':undefined;
   return completion(socialFallback(social,es),stream,'resident-guide','archive-guide',pose);
  }
  // Jokes, poems and similar requests are out of scope (after the kind replies above).
  if(offTaskRequest(where))return completion(scopeRefusal(es),stream,'unverified','archive-guide');
  if(feeling?.task)questions[questions.length-1]=feeling.task;
  // Resolve short follow-ups to an identified packet before global metrics.
  if(questions.length>1&&packetDetailFollow(roomClean(questions.at(-1)))){
   const packet=packetIntent(questions,es);
   if(packet?.row)return answerPacket(packet,es,stream,env.AI,reserveModel,()=>waitForBudget(request,inferenceUse,5,30),respond);
  }
  const officerProfile=await officerProfileAnswer(questions,es,env.AI,reserveModel);
  if(officerProfile)return respond(officerProfile,stream,env.archie?.provider==='groq'||env.archie?.provider==='cloudflare'?'workers-ai-complaints':'catalog','catalog');
  const leadership=policeLeadership(questions,es);
  if(leadership)return respond(leadership,stream,'resident-guide','city-guide');
  const mood=roomClean(questions.at(-1));
  if(feeling&&/\b(?:fil(?:e|ing) (?:a |my )?complaint|presentar (?:una |mi )?queja)\b/.test(mood)&&!/\b(?:anonymous|anonim\w*|deadline|later|plazo|status|retaliation|represalias)\b/.test(mood)){
   const steps=es?spanishGuide(['¿Cómo presento una queja?']):civicAnswer(['How do I file a complaint?']);
   return respond(steps||guideLink(es?'Guía de quejas':'Complaint guide',(es?'/es':'')+'/guide/#complaints'),stream,'resident-guide','city-guide');
  }
  const announcement=suffolkAnnouncement(questions.at(-1),es);
  if(announcement)return respond(announcement,stream,'resident-guide','archive-guide');
  if(requestedRoomFile(questions.at(-1))){
   const file=roomAnswer(questions.at(-1),es);
   if(file)return respond(file,stream,'resident-guide','city-guide');
  }
  const oversight=boardAnswer(questions,es);
  if(oversight)return respond(oversight,stream,'resident-guide','city-guide');
  const size=collectionSize(where,es);
  if(size)return respond(size,stream,'catalog','catalog');
  const directory=directoryAnswer(questions,es);
  if(directory)return respond(directory.text,stream,directory.kind,'catalog');
  const catalogCount=catalogPersonCount(questions,es);
  if(catalogCount)return respond(catalogCount,stream,'catalog','catalog');
  // Resolve specific, citable outcomes before general explanations of findings.
  const findings=catalogFindings(questions,es);
  if(findings)return respond(findings,stream,'catalog','catalog');
  const help=visitorPolicy(questions,es);
  if(help)return respond(help,stream,'resident-guide','archive-guide');
  const support=publisherHelp(questions,es);
  if(support)return respond(support,stream,'resident-guide','archive-guide');
  const profile=publicProfile(questions,es);
  if(profile)return respond(profile,stream,'resident-guide','archive-guide');
  const searchHelp=complaintDirections(questions.at(-1),es)||archiveHelp(questions,es);
  if(searchHelp)return respond(searchHelp,stream,'resident-guide','library');
  const normalized=questions.map(q=>complaintTerms(q.replace(/%/g,' percent ')));
  const batchInfo=packetIntent(normalized,es);
  if(batchInfo)return answerPacket(batchInfo,es,stream,env.AI,reserveModel,()=>waitForBudget(request,inferenceUse,5,30),respond);
  const badgeMatch=badgeLookupAnswer(questions,es);
  if(badgeMatch)return respond(badgeMatch,stream,'catalog','catalog');
  const briefFile=summaryLookup(normalized);
  if(briefFile)return answerBrief(briefFile,es,stream,env.AI,reserveModel,()=>waitForBudget(request,inferenceUse,5,30),respond);
  const rank=rankIntent(normalized);
  if(rank&&rank.mode!=='rank')return respond(rankingCard(rank,es),stream,'catalog','catalog');
  const notice=!rank&&noticeQuestion(normalized,es);
  if(notice)return respond(notice,stream,'catalog','catalog');
  const evidence=rank||complaintContext(normalized,es);
  if(evidence)return answerFromCases(evidence,normalized,es,stream,env.AI,reserveModel,
   ()=>waitForBudget(request,inferenceUse,5,30),respond);
  const numbered=officerFacts(questions,es);
  if(numbered)return respond(numbered,stream,'catalog','catalog');
  const encounter=encounterHelp(questions,es);
  if(encounter)return respond(encounter,stream,'resident-guide','city-guide');
  const total=complaintCoverage(questions.at(-1),es);
  if(total)return respond(total,stream,'catalog','catalog');
  const room=courtAnswer(questions.at(-1),es)||metricAnswer(questions.at(-1),es,questions.at(-2),!env.AI?.run)||roomAnswer(questions.at(-1),es);
  if(room)return respond(room,stream,'resident-guide','city-guide');
  const reply=es?spanishGuide(questions):'';
  ctx=contextFor(es&&!reply?questions.map(spanishQuery):questions);
  ctx.es=es;
  const cached=(kind,make)=>publicLookup(env,body,ctx,stream,kind,make,finish);
  if(reply)return cached('guia-es',()=>({text:reply,search:'city-guide'}));
  if(/\b(invent|fabricate|make up)\b/i.test(ctx.q)||/\b(seattle|nypd|ccrb|new york city|firefighters?)\b/i.test(ctx.q))
   return finish('This archive covers Mount Vernon, New York police records. I can only provide information supported by this collection.',stream,'unverified','catalog');
  const explicit=ctx.q.match(/\b(?:quote|read|summarize|show|open|in|of)\s+(?:pdf\s+)?(?:page\s+\d+\s+of\s+)?([^?\n]+?\.pdf)\b/i);
  if(explicit){
   const title=tokens(explicit[1]).join(' ');
   const hits=library.flatMap((d,i)=>d.refs.some(ref=>title===ref||title.endsWith(' '+ref))?[{i}]:[]);
   if(!hits.length)return finish('I couldn’t verify that filename in the catalog. Please check the title.',stream,'unverified','catalog');
   ctx.hits=hits;
  }
  const references=caseReferences(ctx.q);
  const fileRequest=references.length&&/\b(?:complaint file|complaint records?|case files?|open|show me the complaint)\b/i.test(ctx.q);
  const civic=es||fileRequest?'':civicAnswer(questions);
  if(civic)return cached('resident-guide',()=>({text:civic,search:'city-guide'}));
  if(!es&&!references.length&&isReportContext(questions)){
   const intro=reportIntro(ctx.q);
   if(intro)return cached('doj-report',()=>({text:intro,search:'doj-report'}));
   const pause=beforeModel();if(pause)return pause;
   return finish(await reportResponse(ctx,env,url),stream,'doj-report','doj-report');
  }
  const nameAnswer=fullNameAnswer(ctx);
  if(nameAnswer){
   if(nameAnswer.ocr)return finish(nameAnswer.text,stream,'name-lookup','catalog');
   return cached('catalog',()=>({text:nameAnswer.text,search:'catalog'}));
  }
  if(references.length){
   const exact=references.map(ref=>library.flatMap((d,i)=>matchesCaseKey(d.refs,ref.key)?[{i}]:[]));
   if(exact.some(group=>!group.length))return finish('I couldn’t verify that case reference in the catalog. Check the number or [search the library](/library/).',stream,'unverified','catalog');
   ctx.hits=[...new Map(exact.flat().map(h=>[h.i,h])).values()];
   const named=tokens(ctx.q).filter(w=>w.length>=4&&surnameSet.has(w));
   if(named.length&&ctx.hits.some(h=>!named.every(n=>library[h.i].words.includes(n))))
    return finish('That name and case reference do not match the same file label. Check the original reference before attributing it to anyone.',stream,'unverified','catalog');
   if(ctx.page&&ctx.hits.length===1&&ctx.page>library[ctx.hits[0].i].pages)
    return finish('That page is outside the matching PDF. Check its page count below.\\n\\n'+links([{doc:library[ctx.hits[0].i],page:0}]),stream,'unverified','catalog');
   // Only a direct navigation request may skip evidence retrieval.
   if(references.length===1){
    const intent=tokens(ctx.q.replace(references[0].raw,' caseid ')).join(' ');
    if(/^(?:please )?(?:(?:show|find|open|get|pull up)(?: me)? )?(?:the )?(?:(?:complaint |case )?(?:files?|records?|documents?|pdfs?|complaint|case) (?:for |on |number |no )?)?(?:case )?caseid$/.test(intent))ctx.lookup=true;
    if(ctx.page&&/^(?:please )?(?:show|open|go to)(?: me)? page \d+ (?:of|in|for) (?:case )?caseid$/.test(intent)){
     const targets=ctx.hits.filter(h=>ctx.page<=library[h.i].pages).map(h=>({doc:library[h.i],page:ctx.page}));
     if(!targets.length)return finish('That page is outside the matching PDFs. Check the page counts.',stream,'unverified','catalog');
     return finish('Open the requested page in the matching records.\n\n'+links(targets),stream,'catalog','catalog');
    }
   }
  }
  if(ctx.page&&ctx.hits.length===1&&ctx.page>library[ctx.hits[0].i].pages)
   return finish('That page is outside the matching PDF. Check the file’s page count.',stream,'unverified','catalog');
  const answer=catalogAnswer(ctx);
  if(answer)return cached('catalog',()=>({text:answer,search:'catalog'}));
  const shortName=ctx.words.filter(w=>!['complaints','complaint'].includes(w));
  if(!references.length && !ctx.page && shortName.length===1 && ctx.hits.length>1 &&
    ctx.hits.every(h=>tokens(library[h.i].title.split(/[,._]/)[0]).includes(shortName[0]))){
   const choices=ctx.hits.slice(0,6).map(h=>({doc:library[h.i],page:0}));
   return finish('Which file did you mean? These are filename matches. Choose a record below or enter a full name and case number.\n\n'+links(choices),stream,'clarify','catalog');
  }
  const topic=topicFor(ctx.q);
  if(topic>=0){
   const result=await cached('page-matches',()=>discover({...ctx,es:false},env,topic));
   if(result)return result;
  }
  if(ctx.lookup)return cached('catalog',async()=>({text:lookupReply(ctx,await localSources(ctx,env,url)),search:'catalog'}));
  // Step 2: Handle broad safety/site/out-of-scope checks and classify open-ended intents via Groq/Cloudflare (with deterministic offline fallback).
  if(!references.length&&!ctx.page&&!explicit){
   // Last resort before a question is treated as general: a short follow-up right after a
   // case question ("Who was found at fault?") is asked again with that case number.
   const follow=caseFollowUp(questions);
   if(follow)return answerChat(request,env,url,body,follow,stream,es);
   const overview=archiveOverviewReply(questions,es);
   if(overview){
    if(typeof overview==='object')return completion(feeling?.task?feeling.intro+'\n\n'+overview.text:overview.text,stream,'resident-guide','archive-guide',reaction||overview.pose);
    return respond(overview,stream,'resident-guide','archive-guide');
   }
  }
  // Nothing in the records matched by name, case number, page or topic.
  // Archie never answers such a question from model knowledge: it greets,
  // says the name is not in the index, or says the question is out of scope.
  if(!references.length&&!ctx.page&&!explicit&&!ctx.hits.length){
   const known=archieReply(questions.at(-1),es);
   if(known)return respond(known,stream,'resident-guide','archive-guide');
   const missing=unknownPerson(questions.at(-1),es);
   if(missing)return respond(missing,stream,'unverified','catalog');
   if(vagueRequest(questions.at(-1)))return respond(es?'No entendí bien. ¿Puede decirlo de otra forma?':'I didn’t quite follow. Could you say that another way?',stream,'clarify','archive-guide');
   // A question the site guide recognises (filing, FOIL, footage, how the site works) is in scope.
   // A follow-up in a conversation that is already about the records ("Who was found at fault?")
   // is judged with that conversation, not on its own words.
   const anchored=questions.slice(0,-1).some(q=>caseReferences(q).length||inArchieScope(q));
   if(!anchored&&!inferTaskOffline(questions,es).matched&&!inArchieScope(questions.at(-1)))return respond(scopeRefusal(es),stream,'unverified','archive-guide');
  }
  const pause=beforeModel();if(pause)return pause;
  const hasExplicitAnchor=Boolean(references.length||ctx.page||explicit);
  let convRoute='';
  if(!hasExplicitAnchor){
   const recordSearchTerms=/\b(?:officers?|complaints?|cases?|records?|files?|documents?|pdfs?|badges?|shields?|incidents?|reports?|allegations?|findings?|disciplin\w*|sustained|substantiated|exonerated|unfounded|taser\w*|force|pursuits?|searches?|arrests?|stops?|rac(?:e|ial)|bias|property|phone|keys|money|cash|injured|hurt|struck|punched|kicked|pepper|spray|handcuff\w*|bwc|camera|bodycam|footage|internal affairs|ia|cc|mvpd|quejas?|agentes?|expedientes?|registros?|policia)\b/i;
   // A question about a topic in the records ("strip searches", "vehicle pursuit") that no fixed
   // site answer covers is searched in the records; the model may not deflect it as off-site.
   const recordsTopic=recordSearchTerms.test(ctx.q)&&!inferTaskOffline(questions,es).matched;
   const classified=await classifyArchieTask(env.AI,questions,es);
   if(classified.badge){
    const byBadge=badgeLookupAnswer([classified.badge],es);
    if(byBadge)return respond(byBadge,stream,'catalog','catalog');
   }
   if(classified.officer&&classified.subtopic!=='surname_narrow'){
    const byOfficer=await officerProfileAnswer(['tell me about '+classified.officer],es,env.AI,reserveModel);
    if(byOfficer)return respond(byOfficer,stream,'catalog','catalog');
   }
   if(!recordsTopic&&classified.task&&classified.task!=='record_search'&&classified.task!=='site_and_archie'){
    const guided=executeArchieTask(classified,questions,es);
    if(guided){
     if(typeof guided==='object')return completion(guided.text,stream,'resident-guide','archive-guide',guided.pose);
     return respond(guided,stream,env.AI?.run?'workers-ai-conversation':'resident-guide','archive-guide');
    }
   }
   if(!ctx.hits.length){
    const conv=await archiveConversationRoute(env.AI,questions,es);
    convRoute=conv.route;
    // The model only routes here; its free-text reply is never shown.
    if(classified.task==='site_and_archie'){
     const guided=executeArchieTask(classified,questions,es);
     if(guided)return respond(typeof guided==='object'?guided.text:guided,stream,'resident-guide','archive-guide');
    }
    const known=archieReply(questions.at(-1),es);
    if(known)return respond(known,stream,'resident-guide','archive-guide');
    if(convRoute==='archive'&&!recordsTopic)return respond(archiveRedirectReply(es),stream,'clarify','archive-guide');
    if(!ctx.words.length)return respond(archiveScopeReply(es),stream,'clarify','archive-guide');
   }
   if(!ctx.hits.length&&classified.task!=='record_search'&&convRoute!=='records'&&!recordSearchTerms.test(ctx.q)&&ctx.words.length>1){
    return respond(archiveRedirectReply(es),stream,'clarify','archive-guide');
   }
  }
  env.archie?.progress?.('searching');
  if(env.archie)env.archie.lookup=true;
  sources=await sourcesFor(ctx,env,url);
  if(env.archie)env.archie.found=sources.length>0;
  const restricted=sources.filter(s=>s.doc.retrievalOnly.includes(s.page));
  if(restricted.length){
   return finish('I found a matching page for manual review. Check the original scan before drawing conclusions. These retrieval-only pages are not summarized by the model.\n\n'+links(restricted),stream,'retrieval-only','library');
  }
  if(!sources.length)return respond(notFoundReply(es),stream,'unverified','library');
  if(ctx.page&&sources.length===1&&sources[0].unreadable)
   return finish('I couldn’t read enough text on page '+ctx.page+' to summarize it reliably. Please check the original PDF.\n\n'+links(sources),stream,'visual-review','library');
  sources=sources.filter(pageEligible);
  if(!sources.length)return respond(archiveRedirectReply(es,true),stream,'unverified','library');
  env.archie?.progress?.('reviewing');
  await verifyPages(sources,env,url);
  let obj;
  try{
   obj=await generate(ctx,sources,env);
  }catch(error){
   // Both generation pools can be unavailable while the local catalog is healthy.
   // Link only checked originals. Never surface a partial provider response.
   if(!env.archie?.exhausted||!archieSourceLinks(sources,es))throw error;
   return respond(archieFallback(sources,es),stream,'retrieval-only','library');
  }
  return finish(verifiedReply(ctx,sources,obj),stream,'workers-ai',ctx.lookup?'catalog':sources.some(s=>s.managed)?'cloudflare-ai-search':'library');
 }catch(e){
  const code=String(e?.message||'');
  const kind=code.includes('timeout')?'timeout':code.includes('Index unavailable')?'index':/json|Invalid reply/i.test(code)?'format':/429|capacity|limit/i.test(code)?'busy':'unavailable';
  if(!env.AI?.run&&kind==='unavailable'){
   const qtext=ctx?.q||'';
   const anchored=Boolean(ctx?.page||ctx?.hits?.length||caseReferences(qtext).length||/\.pdf\b/i.test(qtext)||/\b(?:find|show|list|search)\b.*\b(?:complaints?|cases?|records?|files?)\b/i.test(qtext));
   if(sources?.length&&anchored)return respond((es?'Puedo mostrarle las fuentes, pero no puedo resumirlas ahora.':'I can show you the sources, but I can’t summarize them right now.')+'\n\n'+links(sources),stream,'retrieval-only','library');
   return respond(archiveRedirectReply(es),stream,'clarify','archive-guide');
  }
  const notice={timeout:'Cloudflare AI took too long to reply.',busy:'Cloudflare AI is busy right now.',index:'The search index is temporarily unavailable.',format:'Cloudflare AI returned an incomplete reply.',unavailable:'Cloudflare AI is temporarily unavailable.'}[kind];
  return finish(notice+(ctx?.lookup && sources?.length?'\n\nMatching catalog entries\n\n'+links(sources):' Please try again or [search the library](/library/).'),stream,kind);
 }
}
