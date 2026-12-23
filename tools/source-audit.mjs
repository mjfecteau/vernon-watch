// Audit a built tree without evaluating generated JS, making requests, or writing to it.
import {createHash} from 'node:crypto';
import {lstatSync,readFileSync,readdirSync,realpathSync} from 'node:fs';
import {join} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {tokens,bucket,stem} from '../src/terms.js';

// Never interpolate data, exceptions, OCR snippets, or external URLs into diagnostics.
class Issue extends Error {}
function requireThat(ok,detail){if(!ok)throw new Issue(detail)}
const positive=n=>Number.isSafeInteger(n)&&n>0;
const page=(n,total)=>positive(n)&&n<=total;
const text=s=>typeof s==='string'&&!!s.trim();
const pair=a=>Array.isArray(a)&&a.length===2&&a.every(text);
const list=a=>Array.isArray(a)&&a.length>0;
const unique=a=>new Set(a).size===a.length;
const digest=data=>createHash('sha256').update(data).digest('hex');
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const date=s=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&Number.isFinite(Date.parse(s))&&new Date(s).toISOString().slice(0,10)===s;
function sourceOrder(value,count,where){
 const pages=new Set();
 requireThat(page(count,1000000),where);
 for(const part of value.split(',')){
  const range=/^(\d+)(?:[–-](\d+))?$/.exec(part.trim());
  const first=Number(range?.[1]),last=Number(range?.[2]??first);
  requireThat(positive(first)&&last>=first&&last-first<count&&Number.isSafeInteger(last),where);
  for(let n=first;n<=last;n++){requireThat(!pages.has(n),where);pages.add(n)}
 }
 requireThat(pages.size===count,where);
 return pages;
}

export async function auditSources(root){
 const checks=[],pdfs=new Map(),docs=new Map(),ocr=new Map();
 let base;
 try{base=realpathSync(root)}catch{return {checks:[{name:'Sources',status:'fail',detail:'Source directory unavailable'}]}}
 function verify(name,fn){
  try{checks.push({name,status:'pass',detail:fn()})}
  catch(e){checks.push({name,status:'fail',detail:e instanceof Issue?e.message:'Malformed source structure. Check the input schema.'})}
 }
 function read(file,label=file){
  try{
   const path=join(base,file);
   if(realpathSync(path)!==path||!lstatSync(path).isFile())throw new Error();
   return readFileSync(path);
  }catch{throw new Issue(label+' missing, unreadable or linked. Restore the original input.')}
 }
 function json(file,label=file){
  const bytes=read(file,label);
  try{return JSON.parse(bytes)}catch{throw new Issue(label+' contains invalid JSON')}
 }
 function pdf(url,where,hash,bytes){
  requireThat(/^\/(?:[A-Za-z0-9_-]+\/)+[A-Za-z0-9_-]+\.pdf$/.test(url)&&!pdfs.has(url),where+' invalid or duplicate PDF path');
  const data=read('site'+url,where+' PDF');
  requireThat(data.subarray(0,5).toString()==='%PDF-'&&data.subarray(-1024).includes('%%EOF'),where+' PDF header or trailer invalid');
  const sha=digest(data);
  if(arguments.length>=3)requireThat(sha===hash,where+' PDF digest mismatch');
  if(bytes!==undefined)requireThat(bytes===data.length,where+' PDF size mismatch');
  pdfs.set(url,sha);
  return sha;
 }
 verify('Catalog and source aliases',()=>{
  const {documents,metadata:m}=json('site/catalog.json');
  const originals=json('original-files.json');
  requireThat(list(documents)&&documents.length<=4096&&date(m.datasetDate),'Invalid catalog or dataset date');
  let aliases=0,pages=0,searchable=0,review=0;
  const ids=new Set();
  for(const [i,d] of documents.entries()){
   const at='Catalog row '+(i+1);
   requireThat(/^[a-f0-9]{20}$/.test(d.id)&&!docs.has(d.id)&&text(d.title),at+' invalid or duplicate ID or missing title');
   requireThat(page(d.pages,255)&&Number.isInteger(d.searchablePages)&&d.searchablePages>=0&&d.searchablePages<=d.pages&&d.reviewPages===d.pages-d.searchablePages,at+' page counts disagree');
   requireThat(list(d.references)&&d.references.length===d.aliases&&d.references.every(r=>text(r.title)&&r.url===d.url),at+' aliases disagree with the local PDF');
   requireThat(Array.isArray(d.caseIds)&&unique(d.caseIds)&&d.caseIds.every(c=>/^(93|CC|IA|UOF)-(19|20)\d\d-[1-9]\d{0,5}$/.test(c)&&c.split('-')[1]<=m.datasetDate.slice(0,4)),at+' malformed case reference');
   // A supplied packet is already local. All other originals have a Drive provenance entry.
   if(d.packetSha256){
    requireThat(!originals[d.id]&&/^\/library\/originals\/CC-[\dA-Z-]+\.pdf$/.test(d.url)&&!d.sourceId,at+' unexpected supplied packet mapping');
   }else{
    const src=originals[d.id];
    requireThat(d.url==='/library/originals/'+d.id+'.pdf'&&src?.sha256?.slice(0,20)===d.id&&src.pages===d.pages&&positive(src.size),at+' original manifest mismatch');
    requireThat(src.url==='https://drive.google.com/file/d/'+d.sourceId+'/view?usp=drivesdk'&&d.references.some(r=>r.sourceId===d.sourceId),at+' source ID mismatch');
    for(const ref of d.references){
     requireThat(text(ref.sourceId)&&/^[A-Za-z0-9_-]+$/.test(ref.sourceId)&&!ids.has(ref.sourceId),at+' invalid or duplicate Drive ID');
     ids.add(ref.sourceId);
    }
   }
   docs.set(d.id,d);
   aliases+=d.references.length;pages+=d.pages;searchable+=d.searchablePages;review+=d.reviewPages;
  }
  requireThat(Object.keys(originals).length===documents.filter(d=>!d.packetSha256).length,'Orphaned original manifest entry');
  requireThat(docs.size===m.documents&&aliases===m.sourceFiles&&pages===m.pages&&searchable===m.searchablePages&&review===m.reviewPages,'Catalog totals disagree with metadata');
  return docs.size+' documents, '+aliases+' source references, '+pages+' pages';
 });
 verify('Original PDFs',()=>{
  requireThat(docs.size,'Restore the catalog before checking original PDFs');
  const originals=json('original-files.json');
  let i=0;
  for(const d of docs.values()){
   const src=originals[d.id];
   pdf(d.url,'Catalog row '+(++i),d.packetSha256??src.sha256,src?.size);
  }
  return i+' SHA-256 matches';
 });
 const cases=new Set();
 verify('Complaint packets and decisions',()=>{
  const data=json('packets.json'),hashes=json('scan-hashes.json'),notices=json('library-notices.json');
  const rows=[...data.rows,data.memo];
  requireThat(list(data.rows)&&list(notices)&&unique(rows.map(r=>r.id))&&rows.length===Object.keys(hashes).length,'Missing or duplicate packet IDs or scan hashes');
  for(const [i,r] of rows.entries()){
   const at='Packet row '+(i+1),s=r.scan;
   requireThat(!cases.has(r.ref)&&r.url==='/library/2026/'+r.id+'.pdf'&&(r===data.memo?r.group==='M':r.ref==='CC-2026-'+r.id&&/^\d{3}[A-Z]?$/.test(r.id)&&['O','U','S'].includes(r.group)),at+' case ID or path mismatch');
   requireThat(page(s.count,s.total)&&Boolean(s.withheld)===(s.count<s.total)&&(s.form===null||page(s.form,s.count))&&(['M','U'].includes(r.group)?s.review===null:page(s.review,s.count)),at+' invalid public page reference');
   sourceOrder(s.included,s.count,at+' included page list disagrees with public page count');
   pdf(r.url,at,hashes[r.id]);
   cases.add(r.ref);
  }
  for(const [i,r] of notices.entries()){
   const at='Decision row '+(i+1);
   requireThat(!cases.has(r.ref)&&/^CC-20\d\d-\d+$/.test(r.ref)&&r.url==='/library/decisions/'+r.legacyId+'.pdf',at+' duplicate or invalid decision');
   const order=sourceOrder(r.sourceOrder,r.pages,at+' invalid original page mapping');
   requireThat([...order][0]===r.sourcePage&&Math.max(...order)<=r.originalPages&&page(r.form,r.pages)&&page(r.review,r.pages),at+' invalid decision page reference');
   pdf(r.url,at,r.digest);
   cases.add(r.ref);
  }
  return data.rows.length+' complaint packets, one shared memo and '+notices.length+' decisions';
 });
 verify('Reading Room and guide PDFs',()=>{
  const room=json('room-metadata.json'),copies=json('source-copies.json'),report=json('site/guide/report-pages.json');
  requireThat(list(room)&&list(copies)&&list(report)&&report.every(text),'Missing Reading Room metadata, source copies or report pages');
  for(const [i,r] of copies.entries()){
   const at='Source copy '+(i+1);
   requireThat(r.url==='/library/sources/'+r.digest.slice(0,20)+'.pdf'&&positive(r.pages)&&(r.id===null||docs.get(r.id)?.pages===r.pages),at+' missing or inconsistent catalog reference');
   pdf(r.url,at,r.digest);
  }
  let prefixes=0;
  for(const [i,[en,url,,pages,,es]] of room.entries()){
   const at='Reading Room row '+(i+1);
   requireThat(text(en)&&text(es)&&positive(pages),at+' invalid title or page count');
   const hash=pdf(url,at);
   if(url.startsWith('/records-room/')){
    requireThat(url==='/records-room/'+hash.slice(0,20)+'.pdf',at+' content does not match PDF filename');
    prefixes++;
   }else requireThat(url.startsWith('/guide/'),at+' unexpected PDF path');
  }
  for(const path of ['guide/doj-mount-vernon-2024','guide/mvpd-complaint-en','guide/mvpd-complaint-es','guide/mvpd-complaint-process','es/guide/mvpd-complaint-process','resources/mount-vernon-article-78'])pdf('/'+path+'.pdf',path);
  return copies.length+' full digests, '+prefixes+' filename hashes, '+(room.length-prefixes+6)+' guide PDF envelopes and '+report.length+' report pages';
 });
 verify('Published PDF inventory',()=>{
  requireThat(realpathSync(join(base,'site'))===join(base,'site'),'Linked site directory');
  function walk(dir){
   for(const item of readdirSync(join(base,'site',dir),{withFileTypes:true})){
    requireThat(!item.isSymbolicLink(),'Unexpected linked file in site');
    if(item.isDirectory())walk(join(dir,item.name));
    else if(/\.pdf$/i.test(item.name))requireThat(pdfs.has('/'+join(dir,item.name)),'Unregistered PDF or failed PDF checks. Check the release inventory.');
   }
  }
  walk('');
  return pdfs.size+' registered PDFs';
 });
 verify('OCR corpus',()=>{
  const rows=json('site/corpus.json');
  requireThat(list(rows)&&rows.length===docs.size,'OCR and catalog document totals disagree');
  let searchable=0,review=0;
  for(const [i,row] of rows.entries()){
   const d=docs.get(row.id),at='OCR row '+(i+1);
   requireThat(d&&!ocr.has(d.id)&&row.pages.length===d.pages,at+' duplicate, unknown document or wrong page count');
   let count=0;
   for(const [j,p] of row.pages.entries()){
    requireThat(p.page===j+1&&!p.retrieval_only&&!p.do_not_train&&(p.text==null||typeof p.text==='string'),at+' invalid number, content or use flag on page '+(j+1));
    if(text(p.text))count++;
   }
   requireThat(count===d.searchablePages,at+' searchable page count changed');
   searchable+=count;review+=d.pages-count;
   ocr.set(row.id,row.pages);
  }
  return searchable+' searchable pages and '+review+' visual review pages';
 });
 verify('OCR search index',()=>{
  requireThat(ocr.size&&ocr.size===docs.size,'Restore OCR and catalog before verifying the search index');
  const pages=new Map(),words=Array.from({length:128},()=>Object.create(null));
  let i=0;
  for(const id of docs.keys()){
   for(const p of ocr.get(id)){
    if(!text(p.text))continue;
    const code=i*256+p.page,group=code>>5;
    if(!pages.has(group))pages.set(group,{});
    pages.get(group)[code]=p.text;
    const counts=new Map();
    for(const word of tokens(p.text)){
     if(word.length<3||word.length>44)continue;
     const key=stem(word);
     counts.set(key,(counts.get(key)??0)+1);
    }
    for(const [key,n] of counts)(words[bucket(key)][key]??=[]).push(code*8+Math.min(n,7));
   }
   i++;
  }
  const expectedNames=new Set();
  function shard(name,expected){
   const file='site/records-index/'+name+'.json';
   requireThat(isDeepStrictEqual(json(file),{...expected}),file+' differs from OCR. Rebuild the search index.');
   expectedNames.add(name+'.json');
  }
  for(const [group,block] of pages)shard('p'+group,block);
  words.forEach((block,index)=>shard('w'+index,block));
  requireThat(readdirSync(join(base,'site/records-index')).every(f=>expectedNames.has(f)),'Unexpected or stale search shard. Regenerate in a clean build directory.');
  return pages.size+' page groups and '+words.length+' keyword shards match OCR';
 });
 verify('Case evidence and page links',()=>{
  const stats=json('stats.json'),outcomes=json('outcomes.json'),summary=json('summaries.json'),roster=json('catalog-counts.json'),notices=json('library-notices.json');
  requireThat(list(stats.references)&&list(roster.names)&&Object.keys(outcomes).length===stats.references.length&&Object.keys(summary.records).length===docs.size&&Object.keys(summary.notices).length===notices.length,'Summary, roster or outcome counts disagree');
  let links=0;
  function link(id,n,where){
   requireThat(page(n,docs.get(id)?.pages),where+' references an unknown document or invalid PDF page');
   links++;
  }
  for(const [i,r] of stats.references.entries()){
   const at='Reviewed case '+(i+1),result=outcomes[r.ref];
   requireThat(result&&!cases.has(r.ref),at+' missing outcome or duplicate case ID');
   cases.add(r.ref);
   for(const point of [{id:r.id,page:r.cp,proof:[r.token]},result.source,...result.other,result.report].filter(Boolean)){
    link(point.id,point.page,at);
    const raw=ocr.get(point.id)?.[point.page-1]?.text;
    requireThat(text(raw)&&list(point.proof)&&point.proof.every(t=>text(t)&&norm(raw).includes(t)),at+' evidence does not match cited OCR');
   }
   for(const [name,numbers] of Object.entries(r.people)){
    requireThat(stats.names[name]?.refs.includes(r.ref),at+' person and case disagree');
    for(const n of numbers)link(r.id,n,at);
   }
  }
  for(const [i,id] of [...docs.keys()].entries()){
   const row=summary.records[id],at='Summary '+(i+1);
   requireThat(row&&pair(row.what)&&pair(row.result)&&row.sources.some(([d])=>d===id),at+' missing translation or primary source');
   for(const [d,n] of row.sources)link(d,n,at);
  }
  for(const [i,r] of notices.entries()){
   const row=summary.notices[r.ref];
   requireThat(row&&row.sources.every(([url,n])=>url===r.url&&page(n,r.pages))&&[1,r.form,r.review].every(n=>row.sources.some(([,p])=>p===n)),'Invalid decision summary source at row '+(i+1));
  }
  for(const [i,r] of roster.names.entries())for(const [id,n] of r.links)link(id,n,'Roster row '+(i+1));
  return stats.references.length+' reviewed cases and '+links+' catalog page links';
 });
 verify('Bilingual news',()=>{
  const rows=json('news.json'),urls=new Set();
  requireThat(list(rows),'Editorial news is empty');
  for(const [i,row] of rows.entries()){
   const at='News item '+(i+1);
   requireThat(date(row.date)&&(!i||row.date<=rows[i-1].date)&&text(row.source)&&pair(row.en)&&pair(row.es),at+' date, order, publisher or translation missing or invalid');
   let url;
   try{url=new URL(row.url)}catch{throw new Issue(at+' invalid publisher URL')}
   url.hash='';
   requireThat(url.protocol==='https:'&&!url.username&&!url.password&&!urls.has(url.href),at+' duplicate or unsafe publisher URL');
   urls.add(url.href);
  }
  return rows.length+' dated stories with English and Spanish copy and distinct HTTPS citations';
 });
 return {checks};
}
