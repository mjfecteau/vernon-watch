import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {handle} from '../site/_worker.js';
const origin='https://vernonwatch.com';
const read=f=>readFileSync('site/'+f,'utf8');
async function ask(q,lang=''){
 const r=await handle(new Request(origin+'/records-ai/'+lang+'chat/completions',{method:'POST',headers:{Origin:origin,'Content-Type':'application/json','CF-Connecting-IP':crypto.randomUUID()},body:JSON.stringify({messages:[{role:'user',content:q}]})}),{});
 assert.equal(r.status,200);
 return (await r.json()).choices[0].message.content;
}
test('Each public page has a bilingual counterpart, credit, app entry and independent library',()=>{
 for(const lang of ['','es/']){
  for(const path of ['','library/','guide/','news/','app/']){
   const doc=read(lang+path+'index.html');
   assert.ok(doc.includes('class="locale" lang="'+(lang?'en':'es')+'" hreflang="'+(lang?'en':'es')+'" href="/'+(lang?'':'es/')+path+'"'));
   for(const href of ['app/','library/','guide/','news/','manifest.webmanifest','news/feed.xml'])assert.ok(doc.includes('href="/'+lang+href+'"'),lang+path+' '+href);
   assert.doesNotMatch(doc,/Designed by 914 Labs/);assert.match(doc,lang?/Desarrollado por 914 Labs/:/Developed by 914 Labs/);assert.doesNotMatch(doc,/id="(?:method|ocr-coverage|saved|library-count)"|#saved|#collection|data-save/);
   assert.equal(doc.includes('id="search-form"'),path==='library/');
   assert.equal(doc.includes('id="officer-form"'),path==='');
   assert.equal(doc.split('id="archie-launcher"').length,2);
   assert.equal(doc.split('<chat-page-snippet').length,2);
   assert.equal(doc.includes('id="archie-dialog"'),path!=='');
  }
  assert.doesNotMatch(read(lang+'library.js')+read(lang+'app.js')+read(lang+'officers.js'),/localStorage|savedView|data-save/);
 }
});
test('Both original blank complaint PDFs retained byte for byte with public guide links',()=>{
 for(const [lang,expected] of [['en','9ace0a8c194a9b7b8a8acbe79c9ef5e2b9292e8a137d6875a8312ca3dac513da'],['es','a0aeb7c16e541435881f4a812c0cbf7d143c5482d75b0c4c795ad23a866b18f8']]){
  const file='guide/mvpd-complaint-'+lang+'.pdf';
  assert.equal(createHash('sha256').update(readFileSync('site/'+file)).digest('hex'),expected);
  for(const root of ['','es/'])assert.ok(read(root+'guide/index.html').includes('/'+file));
 }
});
test('Both languages supply the actual complaint forms, instructions and telephone',async()=>{
 for(const q of ['Where is the Spanish complaint form?','How do I file a complaint?','What do I put on the complaint form?','¿Cómo presento una queja contra un agente?','¿Dónde está el formulario en español?']){
  const a=await ask(q);assert.match(a,/mvpd-complaint-en\.pdf#page=5/);assert.match(a,/mvpd-complaint-es\.pdf/);assert.match(a,/914-665-2599/);
 }
 assert.match(await ask('What do I put on the complaint form?'),/incident date/);
 assert.match(await ask('What is the complaint email address?'),/IAB@MountVernonNYpd.gov/i);
});
test('Spanish guidance, citations and limits',async()=>{
 const s=await ask('¿Cuáles son mis derechos?','es/');
 for(const term of ['Inmediatamente','FOIL','BWC','seis meses','/es/guide/#rights'])assert.ok(s.includes(term),term);
 assert.match(await ask('¿Quién es la alcaldesa?'),/Shawyn Patterson-Howard/);
 assert.match(await ask('registros de Detz','es/'),/\/es\/#record-[a-f0-9]{20}-1/);
 assert.match(await ask('¿Cómo solicito videos de la cámara corporal?','es/'),/\/es\/guide\/#footage/);
 const refusal=await ask('¿Cuál es el domicilio particular de un agente?','es/');
 assert.match(refusal,/datos personales|información personal/);
 assert.doesNotMatch(refusal,/\/guide\/|guía de la Ciudad/);
});
test('Editorial news is separate from the record index and available in both languages',async()=>{
 const items=JSON.parse(readFileSync('news.json'));
 assert.equal(items.length,new Set(items.map(i=>i.url)).size);
 assert.ok(items.every((r,i)=>r.en[1]&&r.es[1]&&(!i||r.date<=items[i-1].date)));
 assert.match(await ask('what is the latest MVPD news?'),/\/news\//);
 assert.match(await ask('Noticias del MVPD'),/\/es\/news\//);
 for(const lang of ['','es/'])assert.match(read(lang+'news/feed.xml'),/former-mount-vernon-police-officer-pleads/);
});
test('Official feeds deduplicate, reject unrelated events and retain reviewed news when offline',async t=>{
 const row=(title,url,ts=Date.now()-86400000)=>'<item><title>'+title+'</title><link>'+url+'</link><pubDate>'+new Date(ts).toUTCString()+'</pubDate></item>';
 const city=row('MVPD community event','https://www.mountvernonny.gov/CivicAlerts.aspx?AID=812');
 const federal=row('Mount Vernon Police event','https://www.justice.gov/usao-sdny/pr/mount-vernon-event');
 let calls=0;
 t.mock.method(globalThis,'fetch',async url=>{
  calls++;
  if(url.includes('CID=Police'))throw Error('Unavailable');
  return new Response('<rss><channel>'+city+city+federal+row('Unrelated report','https://www.justice.gov/usao-sdny/pr/other')+row('Future police event','https://www.mountvernonny.gov/CivicAlerts.aspx?AID=809',Date.now()+86400000)+'</channel></rss>');
 });
 const run=()=>handle(new Request(origin+'/news/headlines.json'),{});
 const a=await (await run()).json();
 assert.equal(a.items.length,2);assert.equal(a.available,2);assert.equal(a.sources,3);assert.equal(a.lastSuccess,a.checked);
 assert.deepEqual(await (await run()).json(),a);
 assert.equal(calls,3);
});
test('App launches in requested language and only scopes offline navigation to public pages',()=>{
 for(const root of ['','es/']){
  const m=JSON.parse(read(root+'manifest.webmanifest'));
  assert.equal(m.start_url,'/'+root);assert.equal(m.display,'standalone');
  for(const n of [192,512])assert.ok(m.icons.some(i=>i.sizes===n+'x'+n&&readFileSync('site'+i.src).readUInt32BE(16)===n));
 }
 assert.doesNotMatch(read('sw.js'),/caches\.|\.put\(|localStorage/);
 assert.match(read('vernon-watch-qr.svg'),/https:\/\/vernonwatch.com\//);
});


test('The latest bilingual story is in both homepages, news pages and XML feeds',()=>{
 const first=JSON.parse(readFileSync('news.json'))[0];
 for(const lang of ['','es/']){
  const title=first[lang?'es':'en'][0].replaceAll('&','&amp;');
  for(const page of ['index.html','news/index.html','news/feed.xml']){
   const html=read(lang+page);
   assert.ok(html.includes(title)&&html.includes(first.url));
   assert.equal(html.split(first.url).length,page.endsWith('xml')?3:2);
  }
 }
});
