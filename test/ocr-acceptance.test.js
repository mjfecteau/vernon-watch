import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createContext,runInContext} from 'node:vm';

const read=f=>readFileSync(new URL('../site/'+f,import.meta.url),'utf8');
const noop=()=>{};
const catalog=JSON.parse(read('catalog.json'));
const files=new Map(JSON.parse(read('corpus.json')).map(d=>[d.id,d.pages]));
const basics=JSON.parse(readFileSync(new URL('../summaries.json',import.meta.url),'utf8')).records;
const controls=new Map();
function get(id){
 if(!controls.has(id))controls.set(id,{value:'',add:noop,addEventListener:noop});
 return controls.get(id);
}
const context=createContext({
 document:{documentElement:{lang:'en'},createElement:()=>({setAttribute:noop}),querySelector:get,addEventListener:noop},
 window:{addEventListener:noop},location:{hash:''},
 fetch:async path=>{assert.match(path,/^\/catalog\.json/);return {ok:true,json:async()=>catalog}},
 activeCC:false,oldPlaceholder:'',ui:(en)=>en,Option:function(){}
});
for(const file of ['case-refs','summary-data','collection-scope','library/decisions','complaint-meta','summaries','app']){
 runInContext(read(file+'.js'),context,{filename:file+'.js'});
}
await new Promise(resolve=>setImmediate(resolve));
const {documents:docs,validUrl,docById}=runInContext('({documents,validUrl,docById})',context);
assert.equal(docs.length,350);
runInContext('documents=[]',context);
runInContext(read('library.js'),context,{filename:'library.js'});
context.restored=docs;
runInContext('documents=restored',context);
const {index,skip}=context.indexOCR(files);

function find(text,mode='text',scope=runInContext('complaintFileIds',context)){
 const q=context.ocrQuery(text,mode);
 return Array.from(files,([id,group])=>{
  if(scope&&!scope.has(id))return null;
  const sources=new Set(basics[id].sources.filter(([key])=>key===id).map(([,p])=>p));
  return {id,pageMatches:context.rankedPages(group,q,sources,index)};
 }).filter(row=>row?.pageMatches.length).sort(context.compareRelevance);
}
const count=hits=>hits.reduce((n,row)=>n+row.pageMatches.length,0);

test('Library OCR requires the complete phrase on the same page and puts strong matches before alphabetical ties',()=>{
 const exact=find('excessive force');
 assert.equal(exact.length,3);
 assert.equal(count(exact),10);
 assert.equal(basics[exact[0].id].refs[0],'CC-2019-33');
 assert.equal(exact[0].pageMatches[0].page,3);
 for(const input of ['“EXCESSIVE FORCE”','"excessive force"','excessive—force','excessive\nforce']){
  assert.deepEqual(find(input).map(d=>d.id),exact.map(d=>d.id));
 }
 const broad=find('excessive force','words');
 assert(count(broad)>count(exact));
 assert.equal(count(find('"excessive force"','words')),count(exact));
 assert.equal(count(find('traffic stop')),9);
 assert.equal(count(find('strip search')),4);
 assert.equal(count(find('home invasion','text',null)),8);
 assert.equal(count(find('respectfully submitted','text',null)),0);
 assert.equal(count(find('command discipline report election','text',null)),0);
 for(const d of exact)for(const p of d.pageMatches){
  assert.match(context.ocrHighlight(p.text,p.query,skip,true),/<mark>excessive[\s|]+force<\/mark>/i);
 }
});

test('Search omits repeated lines without joining the fragments, altering original transcripts or treating text as HTML',()=>{
 const sample=[{page:1,text:'traffic\nCITY OF MOUNT VERNON POLICE DEPARTMENT\nstop'},
  {page:2,text:'traffic control at the stop. Respectfully submitted'},
  {page:3,text:'The TRAFFIC—\nSTOP was reported. <tag> García was there.'},
  {page:4,text:'Traffic stopped.'},{page:5,text:null}];
 const cache=context.indexOCR([sample]);
 const search=(q,mode='text')=>context.rankedPages(sample,context.ocrQuery(q,mode),new Set(),cache.index);
 assert.deepEqual(Array.from(search('traffic stop'),p=>p.page),[3]);
 assert.deepEqual(Array.from(search('traffic stop','words'),p=>p.page),[3,1,2]);
 assert.equal(search('traffic control').length,1);
 assert.equal(search('respectfully submitted').length,0);
 assert.equal(search('police department').length,0);
 assert.equal(search('“traffic stop” García').length,1);
 const q=context.ocrQuery('"traffic stop" Garcia','text');
 const html=context.ocrHighlight(sample[2].text,q,cache.skip);
 assert.equal(html,'The <mark>TRAFFIC—\nSTOP</mark> was reported. &lt;tag&gt; <mark>García</mark> was there.');
 assert(!sample[2].text.includes('<mark>'));
});

test('Catalog search indexes verified summary references while source pages stay local and include the linked page',()=>{
 const comparison=docs.filter(d=>context.matchesCaseKey(d.caseIds,'ia 2020 6'));
 assert.equal(comparison.length,4);
 assert(comparison.some(d=>d.id.startsWith('13528bf4')));
 for(const d of docs)for(const ref of basics[d.id].refs){
  const key=context.caseReferences(ref)[0]?.key;
  if(key)assert(context.matchesCaseKey(d.caseIds,key),ref);
 }
 const doc=comparison.find(d=>d.id.startsWith('93208'));
 const html=context.recordSummary(doc,4);
 assert(html.includes(doc.url+'#page=4'));
 assert.doesNotMatch(html,/Google Drive|drive\.google|VW-[a-f0-9]{8}|_.*\.pdf<\/a>/);
 for(const [id,n] of basics[doc.id].sources){
  assert(html.includes(docById(id).url+'#page='+n));
 }
 assert.equal(validUrl('https://drive.google.com/file/d/example/view'),'');
 for(const d of docs)assert.equal(validUrl(d.url),d.url);
});

test('Repeated reference guidance is computed only for unambiguous documents sharing a number',()=>{
 const rows=docs.filter(d=>basics[d.id].who.includes('Jonathan Garcia')).map(r=>({r}));
 assert.equal(rows.length,3);
 assert.match(context.repeatedReferenceNote(rows),/2 distinct case numbers.*93-2020-102.*may describe the same matter/);
 assert.equal(context.repeatedReferenceNote([...rows,{r:{caseIds:[]}}]),'');
 assert.equal(context.repeatedReferenceNote([...rows,{r:{caseIds:['93-2023-1','93-2023-2']}}]),'');
 assert.equal(context.repeatedReferenceNote([...rows,{packet:{}}]),'');
 assert.equal(context.repeatedReferenceNote([{r:{caseIds:['93-2020-1']}},{r:{caseIds:['93-2021-1']}}]),'');
});

test('Only plausible full names use the optional name endpoint, including both orders of every approved scan match',()=>{
 const readData=f=>JSON.parse(readFileSync(new URL('../'+f,import.meta.url),'utf8'));
 const roster=readData('catalog-counts.json').names;
 const normalize=runInContext('normalize',context);
 for(const [i] of readData('approved-full-name-hits.json')){
  const name=normalize(roster[i].name).split(' ');
  assert(context.couldBeFullName(name));
  assert(context.couldBeFullName(name.toReversed()));
 }
 for(const q of ['Garcia','traffic stop','excessive force','command discipline report election','home invasion','strip search']){
  assert.equal(context.couldBeFullName(q.split(' ')),false,q);
 }
});
