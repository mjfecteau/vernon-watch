import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,issueSession,validateSession} from '../site/_worker.js';
const origin='https://mvpdrecords.example',password='TEST-ONLY-Strong-Unused-Password',owner='owner@example.com';
const encode=s=>new TextEncoder().encode(s),b64=v=>Buffer.from(v).toString('base64url');
const salt=crypto.getRandomValues(new Uint8Array(16));const key=await crypto.subtle.importKey('raw',encode(password),'PBKDF2',false,['deriveBits']);const hash=await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt,iterations:100000},key,256);
const env={MVPD_ADMIN_PASSWORD_VERIFIER:JSON.stringify({version:1,iterations:100000,salt:b64(salt),hash:b64(hash)}),MVPD_ADMIN_SESSION_KEY:b64(crypto.getRandomValues(new Uint8Array(32))),ASSETS:{fetch:async()=>new Response('PUBLIC ASSET')}};
function request(path,options={}){return new Request(origin+path,options)}
function login(body={email:owner,password},extra={}){return request('/admin/login',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID(),...extra},body:JSON.stringify(body)})}
const session=await issueSession(env),cookie='__Host-mvpd_admin='+session;
test('public root serves independently of admin credentials',async()=>{const r=await handle(request('/'),{ASSETS:env.ASSETS});assert.equal(r.status,200);assert.equal(await r.text(),'PUBLIC ASSET')});
test('unconfigured admin fails closed',async()=>{const r=await handle(request('/admin/'),{ASSETS:env.ASSETS});assert.equal(r.status,503);assert.match(await r.text(),/Access is closed/)});
test('anonymous admin redirects to the app own login',async()=>{for(const p of ['/admin','/admin/','/ADMIN/','//admin/','/%61dmin/']){const r=await handle(request(p),env);assert.equal(r.status,303,p);assert.equal(r.headers.get('Location'),'/admin/login')}});
test('anonymous admin status is denied without data',async()=>{const r=await handle(request('/admin/status'),env);assert.equal(r.status,401);assert.equal((await r.json()).error,'Owner sign-in required')});
test('login form uses Bootstrap and no third-party login',async()=>{const r=await handle(request('/admin/login'),env);const text=await r.text();assert.equal(r.status,200);assert.match(text,/bootstrap.min.css/);assert.match(text,/autocomplete="current-password"/);assert.doesNotMatch(text,/chatgpt\.com|chatgpt\.site|service.role/i)});
test('wrong password rejected',async()=>{assert.equal((await handle(login({email:owner,password:'incorrect'}),env)).status,401)});
test('wrong account rejected even with correct password',async()=>{assert.equal((await handle(login({email:'someone@example.invalid',password}),env)).status,401)});
test('successful login sets a secure private expiring session',async()=>{const r=await handle(login(),env);assert.equal(r.status,200);const h=r.headers.get('Set-Cookie');for(const part of ['__Host-mvpd_admin=','HttpOnly','Secure','SameSite=Strict','Path=/','Max-Age=3600'])assert.ok(h.includes(part));assert.equal(await validateSession(request('/admin/',{headers:{Cookie:h.split(';')[0]}}),env),true)});
test('valid owner session reaches private dashboard',async()=>{const r=await handle(request('/admin/',{headers:{Cookie:cookie}}),env);assert.equal(r.status,200);assert.match(await r.text(),/Records assistant administration/);assert.match(r.headers.get('Cache-Control'),/no-store/);assert.equal(r.headers.get('X-Robots-Tag'),'noindex, nofollow')});
test('session signature cannot be modified',async()=>{const r=request('/admin/',{headers:{Cookie:cookie.slice(0,-4)+'AAAA'}});assert.equal(await validateSession(r,env),false)});
test('a signed session from another application key is rejected',async()=>{assert.equal(await validateSession(request('/admin/',{headers:{Cookie:cookie}}),{...env,MVPD_ADMIN_SESSION_KEY:'a'.repeat(48)}),false)});
test('expired signed sessions are rejected',async()=>{const expired=await issueSession(env,Date.now()-3601*1000);assert.equal(await validateSession(request('/admin/',{headers:{Cookie:'__Host-mvpd_admin='+expired}}),env),false)});
test('duplicate cookies are rejected',async()=>{assert.equal(await validateSession(request('/admin/',{headers:{Cookie:cookie+'; '+cookie}}),env),false)});
test('forged authorization headers do not grant access',async()=>{const r=await handle(request('/admin/status',{headers:{Authorization:'Bearer forged','Cf-Access-Authenticated-User-Email':owner,'X-Admin':'true'}}),env);assert.equal(r.status,401)});
test('cross-site login and non-JSON login are rejected',async()=>{assert.equal((await handle(login(undefined,{Origin:'https://attacker.invalid'}),env)).status,403);assert.equal((await handle(login(undefined,{'Content-Type':'text/plain'}),env)).status,415)});
test('oversized sign-in request rejected before password checking',async()=>{assert.equal((await handle(login({email:owner,password:'x'.repeat(3000)}),env)).status,413)});
test('repeated login failures receive a bounded retry response',async()=>{const ip=crypto.randomUUID();for(let i=0;i<5;i++)assert.equal((await handle(login({email:owner,password:'bad'},{'CF-Connecting-IP':ip}),env)).status,401);const r=await handle(login(undefined,{'CF-Connecting-IP':ip}),env);assert.equal(r.status,429);assert.equal(r.headers.get('Retry-After'),'900')});
test('logout requires owner session and same-origin POST',async()=>{assert.equal((await handle(request('/admin/logout',{method:'POST',headers:{Origin:origin}}),env)).status,401);assert.equal((await handle(request('/admin/logout',{method:'POST',headers:{Cookie:cookie,Origin:'https://attacker.invalid'}}),env)).status,403);const r=await handle(request('/admin/logout',{method:'POST',headers:{Cookie:cookie,Origin:origin}}),env);assert.equal(r.status,200);assert.match(r.headers.get('Set-Cookie'),/Max-Age=0/)});
test('worker surfaces do not accept public requests on preview origins',async()=>{assert.equal((await handle(request('/api/worker/claim',{method:'POST'}),env)).status,401)});
test('only GET and HEAD serve public assets',async()=>{assert.equal((await handle(request('/catalog.json',{method:'POST'}),env)).status,405)});

test('owner sees Records AI configuration and catalog, with no shared backend',async()=>{
 const privateEnv={...env,AI:{run:async()=>{throw Error('Status must not invoke AI')}},ASSETS:{fetch:async()=>Response.json({metadata:{documents:350,pages:6377}})}};
 const response=await handle(request('/admin/status',{headers:{Cookie:cookie}}),privateEnv);
 const data=await response.json();
 assert.equal(response.status,200);
 assert.equal(data.provider,'Cloudflare Workers AI');
 assert.equal(data.configured,true);
 assert.equal(data.hosting_project,'mvpdrecords');
 assert.equal(data.catalog.documents,350);
});
