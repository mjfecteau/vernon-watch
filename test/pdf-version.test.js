import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {existsSync,readFileSync} from 'node:fs';
import {handle} from '../site/_worker.js';
const read=file=>readFileSync('site/'+file,'utf8');
const records=file=>JSON.parse(read('library/'+file+'.js').trim().split('=').slice(1).join('=').slice(0,-1));
const db=records('packets'),all=[...db.rows,db.memo,...records('decisions')];
const origin='https://vernonwatch.com';
test('Every released complaint and decision has a URL derived from its actual PDF bytes',()=>{
 assert.equal(new Set(all.map(x=>x.url)).size,61);
 for(const {url} of all){
  const path=url.split('?')[0],hash=createHash('sha256').update(readFileSync('site'+path)).digest('hex');
  assert.equal(url,path+'?v='+hash.slice(0,12));
 }
 for(const lang of ['','es/']){
  const room=read(lang+'records-room/index.html');
  for(const r of db.rows.filter(r=>r.id==='026')){
   assert(room.includes('href="'+r.url+'"'));
   assert(room.includes('href="'+r.url+'#page='+r.scan.form+'"'));
  }
  for(const path of ['','database/','library/','records-room/department/']){
   const html=read(lang+path+'index.html');
   for(const f of ['library/packets','library/decisions','summary-data','collection-scope']){
    assert(new RegExp('src="/'+f+'[.]js[?]v=[a-f0-9]{12}"').test(html),lang+path+f);
   }
  }
 }
});
test('New requests for older PDF addresses reach the current edition without breaking fragments or Range',async()=>{
 for(const {url} of all){
  const path=url.split('?')[0];
  for(const suffix of ['','?v=obsolete']){
   const r=await handle(new Request(origin+path+suffix),{});
   assert.equal(r.status,307);
   assert.equal(r.headers.get('Location'),origin+url);
   assert.equal(r.headers.get('Cache-Control'),'no-store');
  }
  const actual=await handle(new Request(origin+url,{headers:{Range:'bytes=0-2'}}),{ASSETS:{fetch:async req=>{
   assert.equal(req.headers.get('Range'),'bytes=0-2');
   return new Response('%PD',{status:206,headers:{'Content-Range':'bytes 0-2/1024','Content-Type':'application/pdf'}});
  }}});
  assert.equal(actual.status,206);
  assert.equal(await actual.text(),'%PD');
  assert.equal(actual.headers.get('Content-Range'),'bytes 0-2/1024');
  assert.match(actual.headers.get('Cache-Control'),/no-cache/);
 }
});
test('Catalog originals serve the selected PDF with Range and never redirect to sign-in, even if a file is unavailable',async()=>{
 const files=JSON.parse(read('catalog.json')).documents;
 const request=(path,fetch,opts)=>handle(new Request(origin+path,opts),{ASSETS:{fetch}});
 for(const doc of files){
  const supplied=doc.id==='c890166677a8aa6267a0';
  const path='/library/originals/'+(supplied?'CC-2023-MV-5805':doc.id)+'.pdf';
  assert.ok(existsSync('site'+path),path);
  const actual=await request(path,async req=>{
   assert.equal(new URL(req.url).pathname,path);
   assert.equal(req.headers.get('Range'),'bytes=0-2');
   return new Response('%PD',{status:206,headers:{'Content-Range':'bytes 0-2/1024','Content-Type':'application/pdf'}});
  },{headers:{Range:'bytes=0-2'}});
  assert.equal(actual.status,206);
  assert.equal(actual.headers.get('Content-Range'),'bytes 0-2/1024');
  assert.equal(await actual.text(),'%PD');
  const missing=await request(path,async()=>new Response(null,{status:404}),{method:'HEAD'});
  const shell=await request(path,async()=>new Response('<html>',{headers:{'Content-Type':'text/html'}}));
  const failed=await request(path,async()=>{throw Error('unavailable')});
  const external=await request(path,async()=>Response.redirect('https://example.org/',307));
  for(const response of [missing,shell,failed,external]){
   assert.equal(response.status,response===missing?404:503,path);
   assert.equal(response.headers.get('Location'),null);
   assert.match(response.headers.get('Cache-Control'),/no-store/);
  }
 }
 const absent=await request('/library/originals/00000000000000000000.pdf',async()=>new Response('unlisted'));
 assert.equal(absent.status,404);
 assert.equal(absent.headers.get('Location'),null);
});
