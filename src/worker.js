const COOKIE='__Host-mvpd_admin';
const OWNER='owner@example.com';
const TTL=3600;
const attempts=new Map();
const encoder=new TextEncoder();
const SECURE={'Strict-Transport-Security':'max-age=15552000','Cross-Origin-Opener-Policy':'same-origin','Cross-Origin-Resource-Policy':'same-origin','Origin-Agent-Cluster':'?1','X-Permitted-Cross-Domain-Policies':'none','X-Content-Type-Options':'nosniff','X-Frame-Options':'DENY','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(), microphone=(), geolocation=()','Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; object-src 'none'; base-uri 'none'; frame-src 'none'; worker-src 'none'; form-action 'self'; frame-ancestors 'none'"};
const ADMIN_HEADERS={...SECURE,'Cache-Control':'no-store, private','X-Robots-Tag':'noindex, nofollow'};
function json(data,status=200,headers={}){return new Response(JSON.stringify(data),{status,headers:{...ADMIN_HEADERS,'Content-Type':'application/json; charset=utf-8',...headers}})}
function html(body,status=200,headers={}){return new Response(body,{status,headers:{...ADMIN_HEADERS,'Content-Type':'text/html; charset=utf-8',...headers}})}
const b64=bytes=>btoa(String.fromCharCode(...new Uint8Array(bytes))).replaceAll('+','-').replaceAll('/','_').replaceAll('=','');
function un64(s){if(typeof s!=='string'||!/^[A-Za-z0-9_-]+$/.test(s))throw Error('invalid encoding');return Uint8Array.from(atob(s.replaceAll('-','+').replaceAll('_','/')+'='.repeat((4-s.length%4)%4)),c=>c.charCodeAt(0))}
function cookie(value,age=TTL){return `${COOKIE}=${value}; Max-Age=${age}; Path=/; HttpOnly; Secure; SameSite=Strict`}
async function key(secret){return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])}
function configured(env){return typeof env.MVPD_ADMIN_PASSWORD_VERIFIER==='string'&&env.MVPD_ADMIN_PASSWORD_VERIFIER.length>30&&typeof env.MVPD_ADMIN_SESSION_KEY==='string'&&env.MVPD_ADMIN_SESSION_KEY.length>=40}
export async function issueSession(env,now=Date.now()){
 const body=b64(encoder.encode(JSON.stringify({v:1,sub:OWNER,iat:Math.floor(now/1000),exp:Math.floor(now/1000)+TTL,nonce:crypto.randomUUID()})));
 return body+'.'+b64(await crypto.subtle.sign('HMAC',await key(env.MVPD_ADMIN_SESSION_KEY),encoder.encode(body)));
}
export async function validateSession(request,env,now=Date.now()){
 if(!configured(env))return false;
 try{
  const values=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+'='));if(values.length!==1)return false;
  const token=values[0].slice(COOKIE.length+1);if(token.length>2048)return false;const parts=token.split('.');if(parts.length!==2)return false;
  if(!await crypto.subtle.verify('HMAC',await key(env.MVPD_ADMIN_SESSION_KEY),un64(parts[1]),encoder.encode(parts[0])))return false;
  const claim=JSON.parse(new TextDecoder().decode(un64(parts[0]))),seconds=Math.floor(now/1000);
  return claim.v===1&&claim.sub===OWNER&&Number.isInteger(claim.exp)&&Number.isInteger(claim.iat)&&claim.exp>seconds&&claim.iat<=seconds+30&&claim.exp-claim.iat===TTL&&typeof claim.nonce==='string';
 }catch{return false}
}
async function verifyPassword(input,env){
 try{
  const v=JSON.parse(env.MVPD_ADMIN_PASSWORD_VERIFIER);if(v.version!==1||v.iterations!==100000)return false;
  const raw=await crypto.subtle.importKey('raw',encoder.encode(input),{name:'PBKDF2'},false,['deriveBits']);
  const actual=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:un64(v.salt),iterations:v.iterations},raw,256)),expected=un64(v.hash);
  if(expected.length!==actual.length)return false;let difference=0;for(let i=0;i<actual.length;i++)difference|=actual[i]^expected[i];return difference===0;
 }catch{return false}
}
async function readSmallBody(request,limit=2048){
 if(Number(request.headers.get('Content-Length')||0)>limit)throw Error('too large');
 const reader=request.body?.getReader();if(!reader)return '';
 const chunks=[];let total=0;
 while(true){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>limit){await reader.cancel();throw Error('too large')}chunks.push(value)}
 const body=new Uint8Array(total);let offset=0;for(const chunk of chunks){body.set(chunk,offset);offset+=chunk.byteLength}return new TextDecoder().decode(body);
}

function allowedAttempt(request){
 const now=Date.now(),ip=request.headers.get('CF-Connecting-IP')||'unknown';
 for(const [id,v] of attempts){if(v.until<=now)attempts.delete(id)}
 if(!attempts.has(ip)){if(attempts.size>=4096)return false;attempts.set(ip,{count:0,until:now+15*60*1000})}
 const row=attempts.get(ip);return ++row.count<=5;
}
const head=title=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>${title} | Vernon Watch</title><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/bootstrap.min.css"><link rel="stylesheet" href="/site.css"></head><body class="admin-body">`;
const credit='<footer class="container py-4 text-center small"><a href="https://914labs.dev/">Designed by 914 Labs</a></footer></body></html>';
const LOGIN=head('Owner sign-in')+`<main class="container py-4"><div class="login-card"><a class="d-inline-flex align-items-center gap-2 text-decoration-none fw-bold mb-4" href="/"><span class="brand-mark">VW</span> Vernon Watch</a><div class="card shadow-sm border-0"><div class="card-body p-4 p-md-5"><p class="eyebrow">Private administration</p><h1 class="h3 mb-3">Owner sign-in</h1><p class="text-secondary small mb-4">Use your Mount Vernon administrator credentials. The public records and chatbot are available without an account.</p><form id="login-form" method="post" action="/admin/login"><div class="mb-3"><label class="form-label" for="email">Email</label><input id="email" name="email" class="form-control" type="email" autocomplete="username" required></div><div class="mb-4"><label class="form-label" for="password">Password</label><input id="password" name="password" class="form-control" type="password" autocomplete="current-password" required maxlength="256"></div><p id="login-error" class="alert alert-danger small" role="alert" hidden></p><button id="login-submit" class="btn btn-primary w-100" type="submit" disabled>Sign in</button></form><a class="d-block small mt-4" href="/">Back to public records</a></div></div></div></main><script src="/admin-login.js" defer></script>`+credit;
const DASHBOARD=head('Administration')+`<nav class="navbar bg-white border-bottom"><div class="container py-2"><a class="navbar-brand fw-bold" href="/">Vernon Watch <span class="badge text-bg-light border ms-2">Admin</span></a><button id="admin-logout" class="btn btn-outline-secondary btn-sm">Sign out</button></div></nav><main class="container py-5"><p class="eyebrow">Owner workspace</p><h1 class="h2 mb-4">Records assistant administration</h1><div class="row g-3 mb-4"><div class="col-md-4"><div class="card border-0 p-4"><h2 class="h6 text-secondary">Chat provider</h2><p id="admin-worker" class="admin-value mb-0">Checking…</p><small id="admin-active" class="text-secondary"></small></div></div><div class="col-md-4"><div class="card border-0 p-4"><h2 class="h6 text-secondary">Public document catalog</h2><p id="admin-count" class="admin-value mb-0">Checking…</p></div></div><div class="col-md-4"><div class="card border-0 p-4"><h2 class="h6 text-secondary">Owner session</h2><p class="admin-value mb-0">Protected</p><small class="text-secondary">Expires after one hour</small></div></div></div><div class="row g-3 mb-4"><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Requests today</h2><p id="admin-requests" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Cache hits</h2><p id="admin-hits" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Failovers</h2><p id="admin-failovers" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Avg latency</h2><p id="admin-latency" class="admin-value mb-0">—</p></div></div></div><div class="row g-3 mb-4"><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Time to first token</h2><p id="admin-first" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Retrieval success</h2><p id="admin-retrieval" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Citation rejections</h2><p id="admin-rejected" class="admin-value mb-0">—</p></div></div><div class="col-md-3"><div class="card border-0 p-3"><h2 class="h6 text-secondary">Est. inference cost</h2><p id="admin-cost" class="admin-value mb-0">—</p></div></div></div><section class="card border-0 p-3 mt-3"><h2 class="h6 text-secondary">Archie responses today (UTC)</h2><p class="mb-1" id="admin-results">—</p><small>Aggregate response types only. Answer counts do not measure correctness.</small></section><p id="admin-error" class="alert alert-danger" hidden role="alert"></p><div class="card border-0 p-4"><h2 class="h5">Hosting and service controls</h2><p class="text-secondary">View deployments in your Cloudflare account. Chat uses Groq and Cloudflare Workers AI under a strict free-tier quota, with the public document catalog as fallback. Aggregate usage only; no credentials or conversation content appear here.</p><div class="d-flex flex-wrap gap-3"><a class="btn btn-primary" href="/">Open records chat</a><a id="hosting-link" class="btn btn-outline-primary" href="https://dash.cloudflare.com/7e979ecdd475e7fd26a2a4afe75a7001/workers-and-pages">Manage deployments</a><button id="admin-refresh" class="btn btn-outline-secondary">Refresh service status</button></div></div></main><script src="/admin-dashboard.js" defer></script>`+credit;
function redirect(path,headers={}){return new Response(null,{status:303,headers:{...ADMIN_HEADERS,Location:path,...headers}})}
// A citation may have been saved before the City scans replaced earlier editions.
// The fragment stays in the browser, so a redirect preserves the original page jump.
const currentPDFs=new Map([...packetDB.rows,packetDB.memo,...noticeRows].map(({url})=>[url.split('?')[0].toLowerCase(),url]));
export async function handle(request,env){
 const url=new URL(request.url);let path;
 try{path=decodeURIComponent(url.pathname).replace(/\/{2,}/g,'/').toLowerCase()}catch{return json({error:'Invalid URL'},400)}
 const admin=path==='/admin'||path.startsWith('/admin/');
 if(admin){
  if(!configured(env))return html(head('Admin unavailable')+'<main class="container py-5"><h1 class="h3">Admin sign-in is not configured</h1><p>Access is closed until the owner credentials are configured.</p><a href="/">Return to public records</a></main>'+credit,503);
  if(path==='/admin/login'){
   if(request.method==='GET')return await validateSession(request,env)?redirect('/admin/'):html(LOGIN);
   if(request.method!=='POST')return json({error:'Method not allowed'},405,{Allow:'GET, POST'});
   if(!sameSitePost(request,url))return json({error:'Request origin rejected'},403);
   if(!jsonType(request))return json({error:'JSON required'},415);
   if(!allowedAttempt(request))return json({error:'Too many sign-in attempts. Try again in 15 minutes.'},429,{'Retry-After':'900'});
   let input;try{input=JSON.parse(await readSmallBody(request))}catch(e){return json({error:e.message==='too large'?'Request too large':'Invalid request'},e.message==='too large'?413:400)}
   if(!input||typeof input.password!=='string'||input.password.length>256||typeof input.email!=='string'||input.email.length>254)return json({error:'Invalid credentials'},401);
   const valid=await verifyPassword(input.password,env);if(input.email.trim().toLowerCase()!==OWNER||!valid)return json({error:'Email or password is incorrect.'},401);
   return json({ok:true,next:'/admin/'},200,{'Set-Cookie':cookie(await issueSession(env))});
  }
  if(!await validateSession(request,env))return path==='/admin/status'||request.method!=='GET'?json({error:'Owner sign-in required'},401):redirect('/admin/login');
  if(path==='/admin/logout'){
   if(request.method!=='POST')return json({error:'Method not allowed'},405,{Allow:'POST'});
   if(!sameSitePost(request,url))return json({error:'Request origin rejected'},403);
   return json({ok:true},200,{'Set-Cookie':cookie('',0)});
  }
  if(path==='/admin/status'){
   if(request.method!=='GET')return json({error:'Method not allowed'},405);
   try{
    const catalog=await env.ASSETS.fetch(new Request(url.origin+'/catalog.json'));
    if(!catalog.ok)throw Error();
    // Authenticated aggregate metrics from the quota ledger. No API keys or
    // conversation content is exposed. Missing storage reports ledger:false.
    let usage=null;
    try{usage=await archieStatus(env)}catch{usage=null}
    return json({provider:'Cloudflare Workers AI',configured:typeof env.AI?.run==='function',catalog:(await catalog.json()).metadata,hosting_project:'mvpdrecords',checked_at:new Date().toISOString(),
     active:usage?.active||'documents',ledger:!!usage?.ledger,priority:usage?.priority||['groq','cloudflare'],
     providers:usage?.providers||[],requests:usage?.requests||0,hits:usage?.hits||0,semantic:usage?.semantic||0,
     results:outcomeTotals(usage?.results),
     lookups:usage?.lookups||0,found:usage?.found||0,rejected:usage?.rejected||0,failovers:usage?.failovers||0,
     latencyMs:usage?.latency||0,firstMs:usage?.first||0,firstCount:usage?.firstCount||0,
     cfEquivalentUSD:usage?.cfEquivalentUSD||0,estimatedSpendUSD:0,
     groqSharedRequests:usage?.groqSharedRequests||0,groqSharedTokens:usage?.groqSharedTokens||0,cfSharedReserve:usage?.cfSharedReserve||0});
   }catch{return json({error:'The public catalog is unavailable.'},502)}
  }
  if((path==='/admin'||path==='/admin/')&&request.method==='GET')return html(DASHBOARD);
  return json({error:'Admin route not found'},404);
 }
 if(path==='/records-ai/name-matches')return matchHandler(request,url);
 if(path==='/records-ai/chat/completions'||path==='/records-ai/es/chat/completions'){
  const services={ASSETS:env.ASSETS,AI:env.AI,LOOKUPS:env.LOOKUPS,ARCHIE_DB:env.ARCHIE_DB,
   GROQ_API_KEY:env.GROQ_API_KEY,ARCHIE_SEARCH:env.ARCHIE_SEARCH,
   ARCHIE_ENABLED:env.ARCHIE_ENABLED,ARCHIE_PRIORITY:env.ARCHIE_PRIORITY,
   ARCHIE_TIMEOUT_MS:env.ARCHIE_TIMEOUT_MS,ARCHIE_BREAKER_FAILURES:env.ARCHIE_BREAKER_FAILURES,
   ARCHIE_BACKOFF_MS:env.ARCHIE_BACKOFF_MS,ARCHIE_OUTPUT_TOKENS:env.ARCHIE_OUTPUT_TOKENS,
   ARCHIE_GROQ_FREE:env.ARCHIE_GROQ_FREE,ARCHIE_CF_FREE:env.ARCHIE_CF_FREE,
   ARCHIE_SEARCH_FREE:env.ARCHIE_SEARCH_FREE,ARCHIE_GROQ_RPM:env.ARCHIE_GROQ_RPM,
   ARCHIE_GROQ_RPD:env.ARCHIE_GROQ_RPD,ARCHIE_GROQ_TPM:env.ARCHIE_GROQ_TPM,ARCHIE_GROQ_TPD:env.ARCHIE_GROQ_TPD,
   ARCHIE_CF_RPM:env.ARCHIE_CF_RPM,ARCHIE_CF_RPD:env.ARCHIE_CF_RPD,ARCHIE_CF_NEURONS:env.ARCHIE_CF_NEURONS,
   ARCHIE_GROQ_SHARED_REQUESTS:env.ARCHIE_GROQ_SHARED_REQUESTS,ARCHIE_GROQ_SHARED_TOKENS:env.ARCHIE_GROQ_SHARED_TOKENS,
   ARCHIE_CF_SHARED_NEURONS:env.ARCHIE_CF_SHARED_NEURONS,ARCHIE_EMBEDDING_NEURONS_PER_M:env.ARCHIE_EMBEDDING_NEURONS_PER_M};
  return chat(request,services,url);
 }
 if(path.startsWith('/records-ai/')||path.startsWith('/records-index/')||path.startsWith('/_worker'))return json({error:'Not found'},404);
 if(path==='/assistant.js'||path==='/assistant-transport.js')return new Response(null,{status:410,headers:{...SECURE,'Cache-Control':'no-store'}});
 if(path.startsWith('/api/assistant/'))return json({error:'The previous chat service has been retired. Reload the records page.'},410);
 if(path.startsWith('/api/'))return json({error:'Unauthorized'},401);
 if(!['GET','HEAD'].includes(request.method))return json({error:'Method not allowed'},405);
 // A deleted handout can still be served by the upstream Pages asset cache.
 if(path==='/resources/how-to-commence-an-article-78.pdf'){
  return new Response(null,{status:410,headers:{...SECURE,'Cache-Control':'no-store','Cloudflare-CDN-Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
 }
 const original=originalPackets.get(url.pathname);
 if(path.startsWith('/library/originals/')&&!original)return json({error:'Not found'},404);
 // Old bookmarks to the five individual notices remain usable.
 if(path.startsWith('/records-room/')){
  const notice=noticeRows.find(r=>path==='/records-room/'+r.legacyId+'.pdf');
  if(notice)return Response.redirect(new URL(notice.url.split('?')[0],url),301);
 }
 const currentPDF=currentPDFs.get(path);
 if(currentPDF&&url.pathname+url.search!==currentPDF){
  return new Response(null,{status:307,headers:{Location:new URL(currentPDF,url).href,'Cache-Control':'no-store'}});
 }
 if(path==='/news/headlines.json')return newsEndpoint(request,env);
 let result;
 try{result=await env.ASSETS.fetch(request)}
 catch(error){
  if(!original)throw error;
  return json({error:'PDF unavailable'},503);
 }
 // Do not redirect a public record to another host when its asset is unavailable.
 // Preserve 206, 304 and 416 responses for partial and conditional PDF requests.
 if(original && (result.status>=500 || (result.status>=300 && result.status<400 && result.status!==304) ||
     result.status===404 || result.status===410 || (result.ok && !/^application\/pdf\b/i.test(result.headers.get('content-type')||'')))){
  result.body?.cancel().catch(()=>{});
  return json({error:'PDF unavailable'},result.status===404||result.status===410?404:503);
 }
 // A missing public document page should keep its URL, language and HTTP status.
 if(result.status===404 && !/\.[a-z0-9]+$/i.test(path.replace(/\.html$/i,''))){
  const base=path==='/es'||path.startsWith('/es/')?'/es/':'/';
  const branded=await env.ASSETS.fetch(new Request(url.origin+base+'404.html'));
  const page=branded.status===301||branded.status===308
   ? await env.ASSETS.fetch(new Request(url.origin+base+'404')):branded;
  if(page.ok && page.headers.get('Content-Type')?.includes('text/html')){
   result.body?.cancel().catch(()=>{});
   result=new Response(request.method==='HEAD'?null:page.body,{status:404,headers:page.headers});
  }
 }
 const headers=new Headers(result.headers);
 const isHTML=(headers.get('content-type')||'').includes('text/html');
 for(const [k,v] of Object.entries(SECURE))headers.set(k,v);
 if(isHTML)headers.set('Cache-Control','no-cache, no-transform');
 if(/^\/(?:es\/)?(?:(?:library|records-room(?:\/department)?|guide|news|app)\/)?$/.test(path))headers.set('Content-Security-Policy',SECURE['Content-Security-Policy'].replace("worker-src 'none'","worker-src 'self'"));
 if(original||currentPDF||['/library/packets.js','/library/decisions.js','/collection-scope.js','/summary-data.js'].includes(path)){
  headers.set('Cache-Control','private, no-cache, no-store, max-age=0, must-revalidate');
  headers.set('Cloudflare-CDN-Cache-Control','no-store');
 }
 if(path==='/sw.js'||path.endsWith('.webmanifest'))headers.set('Cache-Control','no-cache');
 if(path.endsWith('.webmanifest')&&result.ok)headers.set('Content-Type','application/manifest+json');
 if(path.endsWith('/news/feed.xml')&&result.ok)headers.set('Content-Type','application/rss+xml; charset=utf-8');
 return new Response(result.body,{status:result.status,headers});
}
export default {fetch:handle};
