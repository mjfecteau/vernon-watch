import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

for(const lang of ['en','es']){
 const es=lang==='es',path=es?'/es/':'/';
 test(lang+' home page has a single localized Vernon Watch link preview without JavaScript',()=>{
  const head=readFileSync('site'+path+'index.html','utf8').split('</head>')[0];
  const url='https://vernonwatch.com'+path;
  const image='https://vernonwatch.com/vernon-watch-v1.jpg';
  assert.deepEqual([...head.matchAll(/<title>([^<]+)<\/title>/g)].map(m=>m[1]),['Vernon Watch']);
  const tags=[...head.matchAll(/<(?:meta|link)\b[^>]*>/g)].map(([tag])=>
   Object.fromEntries([...tag.matchAll(/([\w-]+)="([^"]*)"/g)].map(m=>[m[1],m[2]])));
  assert.deepEqual(tags.filter(t=>t.rel==='canonical').map(t=>t.href),[url]);
  function value(key){
   const found=tags.filter(t=>t[key.startsWith('og:')?'property':'name']===key);
   assert.equal(found.length,1,key);
   return found[0].content;
  }
  const desc=value('description'),alt=value('og:image:alt');
  assert.match(desc,es?/archivo independiente/i:/independent archive/i);
  assert.match(alt,/Vernon Watch/);
  assert.match(alt,es?/azul y blanco.*atardecer/:/blue and white.*sunset/);
  for(const [key,expected] of Object.entries({
   'og:site_name':'Vernon Watch','og:type':'website','og:title':'Vernon Watch',
   'og:url':url,'og:locale':lang+'_US','og:locale:alternate':(es?'en':'es')+'_US',
   'og:description':desc,'og:image':image,'og:image:type':'image/jpeg',
   'og:image:width':'1200','og:image:height':'630',
   'twitter:card':'summary_large_image','twitter:title':'Vernon Watch',
   'twitter:description':desc,'twitter:image':image,'twitter:image:alt':alt
  }))assert.equal(value(key),expected,key);
  const jpeg=readFileSync('site'+new URL(image).pathname);
  assert.equal(jpeg.subarray(0,3).toString('hex'),'ffd8ff');
 });
}
