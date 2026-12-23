import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdirSync,mkdtempSync,writeFileSync,rmSync,symlinkSync} from 'node:fs';
import {join,dirname} from 'node:path';
import {tmpdir} from 'node:os';
import {auditSources} from '../tools/source-audit.mjs';
import {bucket} from '../src/terms.js';

// Fully synthetic. Run without the private corpus, credentials, or network access.
function fixture(t){
 const root=mkdtempSync(join(tmpdir(),'source-audit-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 function set(file,value){
  const path=join(root,file);
  mkdirSync(dirname(path),{recursive:true});
  writeFileSync(path,typeof value==='string'?value:JSON.stringify(value));
 }
 const pdf='%PDF-1.4\nexample fixture\n%%EOF';
 const sha256=createHash('sha256').update(pdf).digest('hex'),id=sha256.slice(0,20);
 const url='/library/originals/'+id+'.pdf',sourceId='example',title='example';
 const doc={id,url,sourceId,title,pages:2,searchablePages:1,reviewPages:1,caseIds:['CC-2020-1'],aliases:1,references:[{sourceId,url,title}]};
 const metadata={datasetDate:'2020-12-01',documents:1,sourceFiles:1,pages:2,searchablePages:1,reviewPages:1};
 set('site/catalog.json',{metadata,documents:[doc]});
 set('original-files.json',{[id]:{sha256,size:pdf.length,pages:2,url:'https://drive.google.com/file/d/example/view?usp=drivesdk'}});
 set('site'+url,pdf);
 set('site/corpus.json',[{id,pages:[{page:1,text:'sample sample'},{page:2,text:null}]}]);
 set('site/records-index/p0.json',{1:'sample sample'});
 for(let i=0;i<128;i++)set('site/records-index/w'+i+'.json',i===bucket('sample')?{sample:[10]}:{});
 const en=['Story','English copy'],es=['Historia','Texto español'];
 const news={date:'2020-11-30',source:'Publisher',url:'https://example.test/1',en,es};
 set('news.json',[news]);
 const packet={id:'023A',url:'/library/2026/023A.pdf',ref:'CC-2026-023A',group:'U',scan:{count:2,total:3,included:'411, 413',withheld:'412',form:2,review:null}};
 const memo={id:'memo',url:'/library/2026/memo.pdf',ref:'023A–023D',group:'M',scan:{count:1,total:1,included:'411',withheld:'',form:null,review:null}};
 const notice={ref:'CC-2019-01',legacyId:'example',url:'/library/decisions/example.pdf',sourceOrder:'2, 1',sourcePage:2,form:1,review:2,pages:2,originalPages:3,digest:sha256};
 for(const item of [packet,memo,notice])set('site'+item.url,pdf);
 set('packets.json',{rows:[packet],memo});
 set('scan-hashes.json',{'023A':sha256,memo:sha256});
 set('library-notices.json',[notice]);
 set('room-metadata.json',[['Policy','/records-room/'+id+'.pdf','',1,0,'Política']]);
 set('site/records-room/'+id+'.pdf',pdf);
 set('source-copies.json',[{id,pages:2,digest:sha256,url:'/library/sources/'+id+'.pdf'}]);
 set('site/library/sources/'+id+'.pdf',pdf);
 set('site/guide/report-pages.json',['Public report']);
 for(const path of ['guide/doj-mount-vernon-2024','guide/mvpd-complaint-en','guide/mvpd-complaint-es','guide/mvpd-complaint-process','es/guide/mvpd-complaint-process','resources/mount-vernon-article-78'])set('site/'+path+'.pdf',pdf);
 set('stats.json',{references:[{ref:'CC-2020-01',id,cp:1,token:'sample',people:{}}]});
 set('outcomes.json',{'CC-2020-01':{source:{id,page:1,proof:['sample']},other:[]}});
 set('summaries.json',{records:{[id]:{what:en,result:es,sources:[[id,1]]}},notices:{[notice.ref]:{sources:[[notice.url,1],[notice.url,2]]}}});
 set('catalog-counts.json',{names:[{links:[[id,2]]}]});
 async function check(name){
  const result=await auditSources(root);
  assert.doesNotMatch(JSON.stringify(result),/PRIVATE|source-audit-/);
  if(!name)return result.checks;
  const got=result.checks.find(c=>c.name===name);
  assert.equal(got?.status,'fail',name);
  return got.detail;
 }
 return {root,id,doc,metadata,news,packet,memo,set,check};
}

test('Source audit accepts local PDF aliases, partial scan mappings, and visual-review pages',async t=>{
 const {check}=fixture(t);
 const checks=await check();
 assert.ok(checks.length>=9);
 assert.deepEqual(checks.filter(c=>c.status!=='pass'),[]);
});
test('Source audit catches a stale index even when all OCR page totals still match',async t=>{
 const {set,check}=fixture(t);
 set('site/records-index/w'+bucket('sample')+'.json',{sample:[9]});
 assert.match(await check('OCR search index'),/differs from OCR/);
 set('site/records-index/p0.json',{1:'PRIVATE'});
 assert.match(await check('OCR search index'),/p0\.json/);
 set('site/corpus.json','{"PRIVATE"');
 assert.match(await check('OCR corpus'),/invalid JSON/);
});
test('Source audit flags corrupt bytes, unexpected public PDFs and case references outside a packet',async t=>{
 const {set,check,doc,packet,memo}=fixture(t);
 set('site/PRIVATE.pdf','%PDF-1.4\n%%EOF');
 assert.match(await check('Published PDF inventory'),/Unregistered/);
 set('site'+doc.url,'%PDF-1.4\nPRIVATE\n%%EOF');
 assert.match(await check('Original PDFs'),/digest/);
 packet.scan.form=411;
 set('packets.json',{rows:[packet],memo});
 assert.match(await check('Complaint packets and decisions'),/page reference/);
});
test('Source audit rejects mismatched aliases, out-of-bounds links and invalid publisher data without exposing values',async t=>{
 const {set,check,id,doc,metadata,news}=fixture(t);
 set('catalog-counts.json',{names:[{links:[[id,3]]}]});
 assert.match(await check('Case evidence and page links'),/Roster/);
 set('site/catalog.json',{metadata,documents:[{...doc,sourceId:'PRIVATE'}]});
 assert.match(await check('Catalog and source aliases'),/source ID/);
 set('news.json',[news,{...news,url:news.url+'#PRIVATE'}]);
 assert.match(await check('Bilingual news'),/duplicate/);
 set('news.json',[{...news,url:'https://PRIVATE@example.test/'}]);
 assert.match(await check('Bilingual news'),/unsafe/);
 set('news.json',[{...news,es:['PRIVATE','']}]);
 assert.match(await check('Bilingual news'),/translation/);
});
test('Source audit rejects links, missing inputs and unexpected index material',async t=>{
 const {set,root,check}=fixture(t);
 set('site/records-index/PRIVATE.json',{});
 assert.match(await check('OCR search index'),/stale/);
 rmSync(join(root,'site/corpus.json'));
 assert.match(await check('OCR corpus'),/missing/);
 symlinkSync(join(root,'news.json'),join(root,'site/corpus.json'));
 assert.match(await check('OCR corpus'),/linked/);
});
