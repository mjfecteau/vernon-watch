// Derive the search data only from the two public files already shipped by MVPD Records.
import { readFileSync,writeFileSync,mkdirSync } from 'node:fs';
import './layout.js';
import {renderCollections} from './collection-layout.js';
import {localize} from './localize.js';
import {renderSections} from './section-layout.js';
import {renderHomes} from './home-layout.js';
localize();
renderHomes();
renderSections();
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import { tokens, bucket, stem } from './src/terms.js';
import {discoveryRules} from './src/catalog.js';
const topicPages=discoveryRules.map(()=>[]);
const dir='site/records-index';
mkdirSync(dir,{recursive:true});
const read=p=>readFileSync(p,'utf8');
const {documents,metadata}=JSON.parse(read('site/catalog.json'));
const originals=JSON.parse(read('original-files.json'));
assert.equal(Object.keys(originals).length,documents.length-1);
const corpus=new Map(JSON.parse(read('site/corpus.json')).map(row=>[row.id,row.pages]));
const terms=Array.from({length:128},()=>Object.create(null));
const library=[];
const blocks=new Map();
let n=0;
documents.forEach((doc,i)=>{
  assert(/^[0-9a-f]{20}$/.test(doc.id));
  if(doc.id==='c890166677a8aa6267a0'){
    assert.equal(doc.url,'/library/originals/CC-2023-MV-5805.pdf');
    assert.equal(doc.pages,36);
    assert(doc.references.every(r=>r.url===doc.url));
    assert.equal(createHash('sha256').update(readFileSync('site'+doc.url)).digest('hex'),doc.packetSha256);
  }else{
    const m=originals[doc.id];
    assert(m&&/^[a-f0-9]{20}$/.test(doc.id)&&/^[A-Za-z0-9_-]+$/.test(doc.sourceId));
    assert.equal(m.url,'https://drive.google.com/file/d/'+doc.sourceId+'/view?usp=drivesdk');
    assert.equal(doc.url,'/library/originals/'+doc.id+'.pdf');
    assert(doc.references.every(r=>r.url===doc.url));
    assert.equal(m.pages,doc.pages);
    const data=readFileSync('site'+doc.url);
    assert.equal(data.length,m.size);
    assert.equal(m.sha256.slice(0,20),doc.id);
    assert.equal(createHash('sha256').update(data).digest('hex'),m.sha256);
  }
  assert(doc.pages<256 && i<4096);
  for(const id of doc.caseIds){
    const match=/^(?:93|CC|IA|UOF)-((?:19|20)\d{2})-[1-9]\d{0,5}$/.exec(id);
    assert(match && Number(match[1])<=Number(metadata.datasetDate.slice(0,4)),'Invalid case reference in '+doc.id);
  }
  const titles=[...new Set([doc.title,...doc.references.map(r=>r.title),...doc.caseIds])];
  const words=[...new Set(tokens(titles.join(' ')))];
  const readable=[],retrievalOnly=[];
  for(const row of corpus.get(doc.id)){
    if(!row.text?.trim())continue;
    assert(row.page>0 && row.page<=doc.pages);
    if(row.retrieval_only||row.do_not_train){
      assert(row.retrieval_only && row.do_not_train);
      retrievalOnly.push(row.page);
    }
    const ix=i*256+row.page;
    const normalized=row.text.replace(/\s+/g,' ');
    discoveryRules.forEach((rule,j)=>{if(rule.evidence.test(normalized))topicPages[j].push(ix)});
    const b=Math.floor(ix/32);
    if(!blocks.has(b))blocks.set(b,{});
    blocks.get(b)[ix]=row.text;
    readable.push(row.page);
    const found=new Map();
    for(const w of tokens(row.text)){
      if(w.length<3||w.length>44)continue;
      const term=stem(w);
      found.set(term,(found.get(term)||0)+1);
    }
    for(const [term,count] of found){
      const shard=terms[bucket(term)];
      (shard[term]??=[]).push(ix*8+Math.min(count,7));
    }
    n++;
  }
  library.push({id:doc.id,title:doc.title,alternateTitles:[...new Set(doc.references.map(r=>r.title).filter(t=>t!==doc.title))],pages:doc.pages,sourceId:doc.sourceId,packetUrl:doc.url,refs:titles.map(t=>tokens(t).join(' ')),cases:doc.caseIds.map(id=>tokens(id).join(" ")),words,readable,reviewOnly:doc.flaggedReviewOnly||[],retrievalOnly});
});
assert.equal(n,metadata.searchablePages);
assert.equal(library.length,metadata.documents);
for(const [id,block] of blocks)writeFileSync(dir+'/p'+id+'.json',JSON.stringify(block));
terms.forEach((block,i)=>writeFileSync(dir+'/w'+i+'.json',JSON.stringify(block)));
const roster=JSON.parse(read('catalog-counts.json'));
assert.equal(roster.names.length,256);
for(const p of roster.names)for(const [id,page] of p.links)assert(page>0 && page<=library.find(d=>d.id===id)?.pages);
const leads=JSON.parse(read('approved-full-name-hits.json'));
assert(Array.isArray(leads)&&new Set(leads.map(JSON.stringify)).size===leads.length);
for(const row of leads){
  assert(row.length===3);
  const [i,id,page]=row;
  assert(Number.isInteger(i)&&roster.names[i]&&typeof id==='string'&&Number.isInteger(page)&&page>0);
  const doc=library.find(d=>d.id===id);
  assert(doc&&page<=doc.pages&&!doc.readable.includes(page));
}
const keys={};
const key=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
for(const [index,id,page] of leads){
 const parts=roster.names[index].name.split(/\s+/);
 for(const form of new Set([key(parts.join(' ')),key([parts.at(-1),...parts.slice(0,-1)].join(' '))])){
  const digest=createHash('sha256').update(form).digest('hex');
  (keys[digest]??=[]).push({id,page});
 }
}
assert.equal(createHash('sha256').update(read('approved-full-name-hits.json')).digest('hex'),'6a2b70fa8b908f8d13aac9342e0fb4b738c9408307aa2006f93a523248a59c8c');
assert.equal(n,5094);
assert.equal(library.flatMap(d=>d.retrievalOnly).length,0);
const checked=JSON.parse(read('stats.json'));
assert.equal(checked.references.length,new Set(checked.references.map(r=>r.ref)).size);
for(const row of checked.references){
 const doc=library.find(d=>d.id===row.id);
 assert(/^CC-20\d\d-(MV-)?\d+$/.test(row.ref)&&doc&&doc.readable.includes(row.cp));
 const page=n=>key(corpus.get(row.id).find(x=>x.page===n&&!x.retrieval_only&&!x.do_not_train)?.text||'');
 assert(page(row.cp).includes(row.token),row.ref);
 for(const [name,numbers] of Object.entries(row.people)){
  assert(checked.names[name].refs.includes(row.ref));
  for(const n of numbers)assert(doc.readable.includes(n)&&page(n).includes(key(name.split(' ').at(-1))),name);
 }
}
for(const [name,row] of Object.entries(checked.names)){
 assert.deepEqual(row.refs,checked.references.filter(r=>Object.hasOwn(r.people,name)).map(r=>r.ref).sort());
}
// An empty array is unresolved. Do not promote a responder, a witness,
// an investigator, a discipline form or a linked IA case to a complaint subject.
// Store the reviewed OCR anchors in source only. Ship names and page pointers.
const subjects=JSON.parse(read('reviewed-subjects.json'));
assert.deepEqual(Object.keys(subjects).sort(),checked.references.map(r=>r.ref).sort());
for(const r of checked.references){
 const seen=new Set();
 r.subjects=[];
 for(const [page,anchor,names,identity] of subjects[r.ref]){
  const source=corpus.get(r.id).find(p=>p.page===page&&p.text&&!p.retrieval_only&&!p.do_not_train);
  const text=source&&key(source.text);
  assert(text&&anchor.length>=20&&text.includes(anchor)&&(!identity||text.includes(identity)),r.ref+' subject proof');
  assert(names.length>0);
  for(const name of names){
   const shield=name.match(/^([A-Za-z-]+) #(\d+)$/);
   const family=key(shield?shield[1]:name.split(' ').at(-1));
   assert(shield?text.includes(family+' '+shield[2]):Object.hasOwn(r.people,name),r.ref+' identity '+name);
   assert((' '+anchor+' ').includes(' '+family+' ')&&!seen.has(name),name);
   seen.add(name);
   r.subjects.push({name,page});
  }
 }
}
const outcomes=JSON.parse(read('outcomes.json'));
assert.deepEqual(Object.keys(outcomes).sort(),checked.references.map(r=>r.ref).sort());
const complaintIndex=checked.references.map(row=>{
 const outcome=outcomes[row.ref];
 for(const p of [outcome.source,...outcome.other,outcome.report].filter(Boolean)){
  const page=corpus.get(p.id)?.find(v=>v.page===p.page&&!v.retrieval_only&&!v.do_not_train);
  assert(page&&p.proof.length&&p.proof.every(t=>key(page.text).includes(t)),row.ref+' evidence');
 }
 const location=p=>p&&[p.id,p.page];
 // Only non-identifying reviewed language from the two department letters.
 const letterEvidence=outcome.stage==='letter'?outcome.source.proof.find(line=>/^(?:a portion of the investigation|no evidence of misconduct)/.test(line)):undefined;
 if(outcome.stage==='letter')assert(letterEvidence);
 return {ref:row.ref,names:Object.keys(row.people),pages:row.people,primary:[row.id,row.cp],stage:outcome.stage,codes:outcome.codes,source:location(outcome.source),related:outcome.other.map(location),report:location(outcome.report),topic:outcome.topic,letterEvidence};
});
writeFileSync('site/complaint-index.js','const publicComplaints='+JSON.stringify(complaintIndex)+';\n');
// Keep source paths stable on disk. Give browsers a new URL when a PDF changes.
const publicPDF=(path,digest)=>path+'?v='+digest.slice(0,12);
const noticeRows=JSON.parse(read('library-notices.json'));
const roomList=JSON.parse(read('room-metadata.json'));
const combined=new Set(checked.references.map(r=>r.ref));
for(const row of noticeRows){
 assert(/^CC-20[0-9]{2}-[0-9]{2}$/.test(row.ref)&&!combined.has(row.ref));
 combined.add(row.ref);
 assert(row.names.length>0&&new Set(row.names).size===row.names.length);
 assert(['exonerated','unfounded','unsubstantiated'].includes(row.code));
 // The URL is a permanent citation to the original published decision.
 assert(/^[a-f0-9]{20}$/.test(row.legacyId)&&row.url==='/library/decisions/'+row.legacyId+'.pdf');
 assert(Number.isInteger(row.pages)&&row.pages<=row.originalPages&&row.pages>0);
 for(const i of [row.form,row.review])assert(Number.isInteger(i)&&i>0&&i<=row.pages);
 assert(createHash('sha256').update(readFileSync('site'+row.url)).digest('hex')===row.digest);
 assert(!roomList.some(r=>r[1]===row.url||r[0].includes(row.ref)));
 for(const path of ['site/','site/es/'])assert(!read(path+'records-room/index.html').includes(row.ref));
}
const copies=JSON.parse(read('source-copies.json'));
assert(copies.length===6&&copies[0].id===null&&copies[0].pages===104);
assert(new Set(copies.map(r=>r.id)).size===copies.length);
for(const r of copies){
 assert(r.url==='/library/sources/'+r.digest.slice(0,20)+'.pdf');
 assert(createHash('sha256').update(readFileSync('site'+r.url)).digest('hex')===r.digest);
 if(r.id)assert(library.some(d=>d.id===r.id&&d.pages===r.pages));
}
writeFileSync('site/library/sources.js','const sourceCopies='+JSON.stringify(copies)+';\n');
const basics=JSON.parse(read('summaries.json'));
const ids=new Map(documents.map(d=>[d.id,d.pages]));
assert.equal(Object.keys(basics.records).length,ids.size);
assert.equal(Object.keys(basics.notices).length,noticeRows.length);
assert.equal(new Set(documents.map(d=>d.id.slice(0,8))).size,ids.size);
for(const {id} of documents){
 const b=basics.records[id];
 assert(b?.who.length&&b.sources.some(([d])=>d===id));
 for(const [d,p] of b.sources)assert(Number.isInteger(p)&&p>=1&&p<=ids.get(d));
}
for(const n of noticeRows){
 // A final notice can give just the disposition. The allegation has its
 // own evidence within this specific packet, in public PDF page order.
 const {sources,what,who}=basics.notices[n.ref];
 assert.deepEqual(who,n.names);
 assert.deepEqual(sources[0],[n.url,1]);
 assert(what.every(text=>!/notice does not describe|aviso no describe/i.test(text)),n.ref);
 const pages=new Set(sources.map(([,p])=>p));
 assert(pages.size===sources.length&&pages.has(n.form)&&pages.has(n.review),n.ref);
 for(const [url,p] of sources)assert(url===n.url&&Number.isInteger(p)&&p>0&&p<=n.pages,n.ref);
 n.url=publicPDF(n.url,n.digest);
 for(const entry of sources)entry[0]=n.url;
}
writeFileSync('site/library/decisions.js','const libraryDecisions='+JSON.stringify(noticeRows.map(({ref,names,date,code,url,pages,form,review,originalPages,sourceOrder})=>({ref,names,date,codes:[code],url,pages,form,review,originalPages,sourceOrder,stage:'adjudication'})))+';\n');
for(const b of Object.values(basics.records).concat(Object.values(basics.notices))){
 for(const t of [b.what,b.result])assert(t.length===2&&t.every(v=>typeof v==='string'&&v.trim()&&!/[<>@]/.test(v)));
}
// A person's rank, only as printed beside their name on that file's own pages.
// The rank must clearly dominate; a file that mixes ranks for one name gives none.
const caseRanks={};
{
 const titles='(Det(?:ective)?\\.?[ /]*(?:Sgt|Sergeant)\\.?|Det(?:ective)?\\.?|Lt\\.?|Lieut(?:enant)?\\.?|Sgt\\.?|Sergeant|Capt(?:ain)?\\.?|P\\.? ?O\\.?|Police Officer|Deputy Chief|Officer)';
 const kind=t=>{const v=t.toLowerCase().replace(/[^a-z]/g,'');return /^det.*(?:sgt|sergeant)$/.test(v)?'detsgt':v.startsWith('det')?'det':v.startsWith('l')?'lt':v.startsWith('s')?'sgt':v.startsWith('cap')?'capt':v.startsWith('deputy')?'deputy':v==='officer'?'generic':'po'};
 const esc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 for(const [id,row] of Object.entries(basics.records)){
  for(const raw of row.who){
   const parts=raw.replace(/ #\d+$/,'').split(' ');if(parts.length<2)continue;
   const first=esc(parts[0]),sur=esc(parts.at(-1));
   const pat=new RegExp('\\b'+titles+'\\s+(?:'+first+'\\s+|'+first[0]+'\\.?\\s+)?(?:[A-Z]\\.?\\s+)?'+sur+'\\b','gi');
   const seen={};
   for(const p of corpus.get(id)||[]){
    if(!p.text||p.retrieval_only||p.do_not_train)continue;
    for(const m of p.text.matchAll(pat)){const k=kind(m[1]);(seen[k]||={n:0,page:p.page}).n++;}
   }
   const generic=seen.generic;delete seen.generic;
   const order=Object.entries(seen).sort((a,b)=>b[1].n-a[1].n);
   const same=row.who.filter(n=>n.replace(/ #\d+$/,'').split(' ').at(-1)===parts.at(-1)).length>1;
   if(same)continue;
   if(!order.length){if(generic)(caseRanks[id]||={})[raw]=['po',generic.page];continue;}
   if(order[1]&&order[1][1].n*3>order[0][1].n)continue;
   (caseRanks[id]||={})[raw]=[order[0][0],order[0][1].page];
  }
 }
}
writeFileSync('site/summary-data.js','const libraryBasics='+JSON.stringify(basics)+';\n');
const batchData=JSON.parse(read('packets.json'));
const scanHashes=JSON.parse(read('scan-hashes.json'));
assert.equal(batchData.rows.length,55);
assert.equal(new Set(batchData.rows.map(r=>r.ref)).size,55);
for(const [group,n] of [['S',12],['O',23],['U',20]])assert.equal(batchData.rows.filter(r=>r.group===group).length,n);
for(const row of batchData.rows.concat(batchData.memo)){
 assert.equal(row.url,'/library/2026/'+row.id+'.pdf');
 const {count,total,form,review,included,withheld}=row.scan;
 assert((review===null)===(row.group==='U'||row.group==='M'));
 if(review!=null)assert(Number.isInteger(review)&&review>=1&&review<=count);
 assert(Number.isInteger(count)&&count>0&&count<=total&&included);
 assert.equal(count<total,Boolean(withheld));
 assert(form===null||Number.isInteger(form)&&form>=1&&form<=count);
 assert.equal(createHash('sha256').update(readFileSync('site'+row.url)).digest('hex'),scanHashes[row.id]);
 if(row.id==='023D'){
  assert.equal(count,7);assert.equal(form,6);assert.equal(included,'411, 418–423');
 }
 assert.equal(readFileSync('site'+row.url).subarray(0,5).toString(),'%PDF-');
 assert(!/@|https?:|\/Users\/|\/home\/|\b\d{5,}\b|\bDOB\b/i.test(JSON.stringify(row)));
 row.url=publicPDF(row.url,scanHashes[row.id]);
}
writeFileSync('site/library/packets.js','const packetDB='+JSON.stringify(batchData)+';\n');
import {reviewedResearch} from './research-index.js';
const researchInputs={checked,complaintIndex,basics,noticeRows,packets:batchData.rows,documents,headings:JSON.parse(read('heading-review.json')),metadata};
const researchData=reviewedResearch(researchInputs);
const data='const researchData='+JSON.stringify(researchData)+';\n'+renderCollections(library,complaintIndex,corpus,key,batchData,noticeRows)+read('site/library/packets.js')+read('site/summary-data.js')+'const caseRanks='+JSON.stringify(caseRanks)+';\n'+'const noticeRows='+JSON.stringify(noticeRows)+';\n'+read('site/complaint-index.js')+'const checked='+JSON.stringify(checked)+';\nconst lookupForms='+JSON.stringify(keys)+';\nconst nameMatches='+JSON.stringify(leads)+';\nconst roster='+JSON.stringify(roster)+';\nconst topicPages='+JSON.stringify(topicPages)+';\nconst library='+JSON.stringify(library)+';\nconst stats='+JSON.stringify(metadata)+';\n';
const dictionary=JSON.parse(read('es.json')),esKeys=JSON.parse(read('es-guide-keys.json'));
const spanishData=Object.fromEntries(Object.entries(esKeys).map(([key,source])=>{assert(dictionary[source],key);return [key,dictionary[source]]}));
import {recordsHelp} from './records-help.js';
// Outside addresses Archie may repeat: only those already published on a page of this site.
import {readdirSync} from 'node:fs';
const publishedLinks=new Set();
(function walk(d){for(const e of readdirSync(d,{withFileTypes:true})){
 if(e.isDirectory())walk(d+'/'+e.name);
 else if(e.name.endsWith('.html'))for(const m of read(d+'/'+e.name).matchAll(/href="(https?:\/\/[^"]+)"/g))publishedLinks.add(m[1].replace(/&amp;/g,'&').replace(/#.*$/,'').replace(/\/$/,'').toLowerCase());
}})('site');
const code='const archiePublished=new Set('+JSON.stringify([...publishedLinks].sort())+');\nconst recordsHelp='+JSON.stringify(recordsHelp)+';\nconst editorial='+read('news.json')+';\nconst esInfo='+JSON.stringify(spanishData)+';\n'+read('site/case-refs.js')+'\n'+['terms','catalog','evidence','form','guide','records-help','spanish','safety','cache','name-matches','archie','statistics','ranking','conversation','briefs','packets','review','scope','comparisons','research','research-pairs','record-replies','chat','quota','inference','retrieval','dialogue','news','worker'].map(f=>read('src/'+f+'.js')).join('\n');
const version=createHash('sha256').update(data).update(code).update(read('site/corpus.json')).update(read('site/guide/report-pages.json')).digest('hex').slice(0,24);
const worker=data+'const lookupVersion='+JSON.stringify(version)+';\n'+code;
assert(!worker.includes('BROKER') && !worker.includes('mvpdwatch.com'));
writeFileSync('site/_worker.js',worker);
console.log(library.length,'public records,',n,'OCR pages,',blocks.size,'page groups,',Buffer.byteLength(worker),'worker bytes');

// The independently usable component and standalone vector share one source.
writeFileSync('site/archie-mascot.js','const art='+JSON.stringify(read('site/archie.svg'))+';\n'+read('mascot.js'));

import {buildDatabase} from './database-layout.js';
buildDatabase(documents,noticeRows,batchData.rows,JSON.parse(read('heading-review.json')),researchData);

// Invalidate cached scripts that contained links to older PDFs on every page.
const linkScripts=['collection-scope','summary-data','library/packets','library/decisions'];
const linkVersion=createHash('sha256').update(linkScripts.map(x=>read('site/'+x+'.js')).join('\n')).digest('hex').slice(0,12);
for(const base of ['site/','site/es/'])for(const part of ['','library/','records-room/department/','database/','records-room/']){

 const path=base+part+'index.html';
 let html=read(path);
 if(!html.includes('src="/packet-viewer.js'))html=html.replace('</head>','<script src="/packet-viewer.js?v=1" defer></script></head>');
 if(part!=='records-room/'){
  const datesVersion=createHash('sha256').update(read('site/complaint-meta.js')).digest('hex').slice(0,12);
  html=html.replace(/<script [^>]*src="\/summary-data\.js[^>]*>/,tag=>'<script defer src="/complaint-meta.js?v='+datesVersion+'"></script>'+tag);
 }
 if(part!=='records-room/')for(const script of linkScripts){
  const prefix='src="/'+script+'.js?v=';
  const start=html.indexOf(prefix);
  assert(start>=0,path+' missing '+script);
  html=html.slice(0,start)+prefix+linkVersion+html.slice(html.indexOf('"',start+prefix.length));
 }
 html=html.replace(/src="\/(?:es\/)?(?:app|summaries|library|complaints|complaint-index|officers|database|packet-viewer|cloudflare-chat|archie-ui|archie-stream)\.js(?:\?[^"]*)?"/g,tag=>{
  const file=tag.slice(5,-1).split('?')[0];
  const version=createHash('sha256').update(read('site'+file)).digest('hex').slice(0,12);
  return 'src="'+file+'?v='+version+'"';
 });
 writeFileSync(path,html);
}

// Apply the same navigation, contact links and chat controls to every public page.
import {siteFooter,renderInformation,infoPaths,countExplanation} from './public-pages.js';
const idleArt=read('site/archie.svg')
 .replace(/<style>[\s\S]*?<\/style>/,'')
 .replace(/^   <g class="pose (?!idle")[^"]+">[\s\S]*?^   <\/g>$/gm,'');
assert.equal(idleArt.match(/class="pose [^"]*"/g)?.join(''),'class="pose idle"');
const idleImage='data:image/svg+xml;base64,'+Buffer.from(idleArt).toString('base64');
const preload=['/archie-ui.js?v=reply2','/archie-stream.js?v=reply2','/archie-mascot.js?v=faces2','/cloudflare/search-snippet.chat.es.js?v=fresh1']
 .map(href=>'<link rel="modulepreload" href="'+href+'">').join('')+
 '<link rel="preload" as="style" href="/archie-chat.css?v=stream1">';
function archieButton(ask,es,section){
 const controls=section?'aria-controls="archie-dialog" aria-haspopup="dialog"':'aria-controls="assistant"';
 return '<button id="archie-launcher" class="archie-launcher" type="button" title="'+ask+'" '+controls+' popovertarget="archie-loading">'+
  '<archie-mascot class="launcher-art" aria-hidden="true"><img alt="" width="86" height="75" src="'+idleImage+'"></archie-mascot>'+
  '<span>'+ask+'</span></button>'+
  '<div id="archie-loading" popover="auto"><strong role="status">'+(es?'Cargando a Archie…':'Loading Archie…')+'</strong>'+
  '<a href="'+(es?'/es/':'/')+'library/">'+(es?'Consultar la biblioteca de quejas':'Browse the complaint library')+'</a></div>';
}
for(const lang of ['en','es']){
 renderInformation(lang);
 const es=lang==='es',base=es?'site/es/':'site/';
 const home=read(base+'index.html');
 const panel=home.match(/<section [^>]*id="assistant"[^>]*>([\s\S]*?)<\/section>/)?.[1];
 const chat=home.match(/<script type="module" src="[^"]*cloudflare-chat\.js[^"]*"><\/script>/)?.[0];
 const print=home.match(/<link [^>]*href="\/chat-print\.css[^"]*"[^>]*>/)?.[0];
 const ask=es?'Pregunte a Archie':'Ask Archie';
 assert(panel?.includes('api-url="'+(es?'/records-ai/es':'/records-ai')+'"')&&chat&&print,base+' missing localized chat');
 const dialog='<dialog id="archie-dialog" aria-label="'+ask+'"><section id="assistant" tabindex="-1" aria-labelledby="chat-heading">'+panel+'</section></dialog>';
 const totals=countExplanation(lang,library.length,noticeRows.length,batchData.rows.length);
 for(const part of ['','library/','records-room/department/','database/','records-room/','resources/','guide/','news/','app/','404.html',...infoPaths]){
  const path=base+part+(part.endsWith('.html')?'':'index.html');
  let html=read(path);
  if(part==='guide/'){
   const resource=(id,label)=>'<p><a class="fw-semibold" href="'+(es?'/es':'')+'/resources/#'+id+'">'+label+' →</a></p>';
   html=html.replace(/(<section id="basics"><h2>[^<]+<\/h2><p>)<a href="[^"]*records-room\/">[^<]+<\/a>/,'$1<a href="'+(es?'/es':'')+'/resources/#s0">'+(es?'Políticas del departamento':'Department policies')+'</a>')
    .replace(/(<div id="request-rights"[^>]*><h3>.*?<\/h3>)/,'$1<p>'+recordsHelp.appeal[+es]+'</p>'+resource('foil',es?'Modelos de solicitud y apelación FOIL':'FOIL request and appeal templates'))
    .replace(/(<section id="court"><h2>.*?<\/h2>)/,'$1'+resource('article-78',es?'Westchester · Formularios y pasos del artículo 78':'Westchester · Article 78 forms and filing steps'))
    .replace(/(<section id="footage"[^>]*><p class="eyebrow">[^<]*<\/p>\s*<h2>.*?<\/h2>)/,'$1'+resource('foil',es?'Solicitudes FOIL, plazos y apelaciones':'FOIL requests, deadlines and appeals'))
    .replace(/(<section id="complaints"[^>]*><p class="eyebrow">[^<]*<\/p>\s*<h2>.*?<\/h2>)/,'$1'+resource('misconduct',es?'Dónde denunciar conducta policial indebida':'Where to report police misconduct'));
  }
  if(part==='database/')html=html.replace('<section id="database"','<p class="small mb-4" data-count-scope>'+totals+'</p><section id="database"');
  if(['library/','records-room/department/'].includes(part)){
   const label=es?'Cómo se cuentan los archivos':'How files are counted';
   html=html.replace('<form id="search-form">','<details class="mb-3 small" data-count-scope><summary class="fw-semibold">'+label+'</summary><p class="mt-2">'+totals+'</p></details><form id="search-form">');
  }
  if(part==='404.html')html=html.replace('<h1>','<h1>404 · ').replace('</main>','<div class="container mb-4"><a href="'+(es?'/es/':'/')+'library/">'+(es?'Buscar documentos':'Search the library')+'</a></div></main>');
  const head='<link rel="stylesheet" href="/archie-panel.css?v=nav1">'+preload+(part?print+chat:'');
  const tabs=part?'':html.match(/<script src="\/home\.js[^"]*" defer><\/script>/)[0];
  const page=html.replace(tabs,'').replace('<script ',tabs+'<script ')
   .replace(/masthead\.css\?v=[^"]+/g,'masthead.css?v=resources1')
   .replace('</head>',head+'</head>')
   .replace(/src="\/cloudflare-chat\.js(?:\?[^"]*)?"/g,'src="/cloudflare-chat.js?v='+createHash('sha256').update(read('site/cloudflare-chat.js')).digest('hex').slice(0,12)+'"')
   .replace(/home\.css\?v=[^"]+/g,'home.css?v=nav1')
   .replace('<button class="navbar-toggler"',m=>archieButton(ask,es,!!part)+m)
   .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/,()=>siteFooter(lang))
   .replace('</body>',()=>(part?dialog:'')+'</body>')
   .replace(/src="\/language\.js(?:\?[^"]+)?"/g,'src="/language.js?v=library2"')
   .replace(/src="\/section-nav\.js(?:\?[^"]+)?"/g,'src="/section-nav.js?v=foil3"');
  for(const id of ['archie-launcher','assistant'])assert.equal(page.split('id="'+id+'"').length,2,path+' requires one '+id);
  assert(page.includes('data-site-feedback'));
  writeFileSync(path,page);
 }
}
