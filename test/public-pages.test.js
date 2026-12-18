import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const read=f=>readFileSync('site/'+f,'utf8');
const paths=['','library/','guide/','news/','app/','resources/','records-room/','records-room/department/','database/','about/','privacy/','terms/','contact/','404.html'];
for(const lang of ['en','es']){
 const es=lang==='es',base=es?'es/':'',other=es?'':'es/';
 test('All pages have local policy links, contact details and an immediately visible launcher · '+lang,()=>{
  for(const path of paths){
   const page=read(base+path+(path.endsWith('.html')?'':'index.html'));
   const footer=page.match(/<footer\b[^>]*>[\s\S]*?<\/footer>/)[0];
   const ids=[...page.matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);
   assert.equal(new Set(ids).size,ids.length,path);
   assert(footer.includes(es?'Desarrollado por 914 Labs':'Developed by 914 Labs'));
   assert(footer.includes('mailto:support@914labs.dev'));
   for(const part of ['about/','privacy/','terms/','contact/'])assert(footer.includes('href="/'+base+part+'"'),part);
   assert.match(page,/<button id="archie-launcher"[^>]*popovertarget="archie-loading"><archie-mascot[^>]+><img[^>]+src="data:image\/svg\+xml;base64,/);
   assert.equal(page.split('id="assistant"').length,2);
   assert.equal(page.split('id="archie-launcher"').length,2);
   assert(page.includes('api-url="/records-ai'+(es?'/es':'')+'"'));
   assert.doesNotMatch(page,/href="\/admin|Owner sign-in|Pages needing review|Páginas por revisar|drive\.google\.com|VW-[0-9a-f]{8}/i);
   assert(page.includes('hreflang="'+(es?'en':'es')+'" href="/'+other+path+'"'),path);
  }
  const about=read(base+'about/index.html');
  assert.match(about,es?/administra Vernon Watch/:/runs Vernon Watch/);
  assert(about.includes('mailto:support@914labs.dev'));
  const privacy=read(base+'privacy/index.html');
  for(const phrase of ['Cloudflare','24','PDF',es?'Notificaciones':'Notifications'])assert(privacy.includes(phrase));
  assert(read(base+'terms/index.html').includes('/'+base+'contact/#removal'));
  assert(read(base+'contact/index.html').includes('id="removal"'));
 });
 test('Unmatched public paths keep a branded HTTP 404 · '+lang,async()=>{
  for(const method of ['GET','HEAD']){
   const response=await handle(new Request('https://example.org/'+base+'no-such-record/',{method}),{ASSETS:{fetch:async req=>{
    const path=new URL(req.url).pathname;
    if(path==='/'+base+'404.html')return new Response(read(base+'404.html'),{headers:{'Content-Type':'text/html'}});
    return new Response(null,{status:404});
   }}});
   assert.equal(response.status,404);
   assert.equal(response.headers.get('Location'),null);
   const txt=await response.text();
   if(method==='HEAD')assert.equal(txt,'');
   else{
    assert.match(txt,/<h1>404 · /);
    assert(txt.includes('<html lang="'+lang+'">'));
    assert(txt.includes('href="/'+base+'library/"'));
   }
  }
 });
 test('Reading Room opens with topics and preserves department search · '+lang,()=>{
  const page=read(base+'records-room/index.html');
  assert.doesNotMatch(page,/id="room-(query|search|status)"|href="#room-search"/);
  assert(page.includes('href="/'+base+'records-room/department/"'));
  assert.match(read(base+'records-room/department/index.html'),/id="search"/);
  assert.match(page,/id="room-topics"/);
  assert.equal((page.match(/href="#room-topics"/g)||[]).length,8);
  const sectionIDs=[...page.matchAll(/<section id="([^"]+)"/g)].map(m=>m[1]).filter(s=>s!=='assistant');
  const nav=page.match(/<nav class="room-topics".*?<\/nav>/)[0];
  assert.equal(sectionIDs.length,8);
  assert.deepEqual([...nav.matchAll(/href="#([^"]+)"/g)].map(m=>m[1]),sectionIDs);
 });
}
test('PDF links in public scripts stay on the site',()=>{
 assert.doesNotMatch(read('catalog.json'),/drive\.google\.com|accounts\.google\.com/);
 for(const f of ['collection-scope','packet-viewer','app','es/app','summaries','cloudflare-chat','es/cloudflare-chat','_worker']){
  assert.doesNotMatch(read(f+'.js'),/drive\.google\.com|accounts\.google\.com|Google Drive copy|originalFallbacks/,f);
 }
});
