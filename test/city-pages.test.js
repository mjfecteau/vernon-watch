import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {createHash} from 'node:crypto';
const json=p=>JSON.parse(read(p));
const packets=json('packets.json'),digests=json('scan-hashes.json'),decisions=json('library-notices.json');
const digest=url=>createHash('sha256').update(read('site'+url)).digest('hex');
function pages(s){
 return s?s.split(', ').flatMap(range=>{
  const [a,b=a]=range.split('–').map(Number);
  return Array.from({length:b-a+1},(_,i)=>a+i);
 }):[];
}
test('Published scans agree with the reviewed page map and source-page digests',()=>{
 const seen=new Set();
 let count=0;
 for(const {scan:s,id,url} of [...packets.rows,packets.memo]){
  const included=pages(s.included),remaining=pages(s.withheld);
  assert.equal(digest(url),digests[id]);
  assert.equal(included.length,s.count);
  assert.deepEqual(included,Array.from(new Set(included)).sort((a,b)=>a-b));
  assert.equal(new Set([...included,...remaining]).size,s.total);
  assert.equal(s.count+remaining.length,s.total);
  for(const p of included)seen.add(p);
  count+=s.count;
  for(const n of [s.form,s.review])assert(n===null||(n>=1&&n<=s.count));
 }
 assert.equal(count,437);
 assert.equal(seen.size,433);
 assert.equal(packets.rows.filter(x=>x.scan.form).length,54);
 assert.equal(packets.rows.filter(x=>x.scan.review).length,35);
 const row=id=>packets.rows.find(r=>r.id===id).scan;
 assert.deepEqual(pages(row('006').included),[106,107,108,109,110,111,112,113]);
 assert.deepEqual(pages(row('023D').included),[411,418,419,420,421,422,423]);
 assert.equal(row('044').form,3);
 assert.equal(row('051').form,6);
 assert.equal(row('052').form,6);
 assert.equal(digest('/library/originals/CC-2023-MV-5805.pdf'),'d9b242776b9fa63b49ad3d4c2665f43cfe3a12b864fc948ab3bc1958ba078f06');
});
test('Decision packets keep the original notice first, with separate form and review links',()=>{
 assert.equal(decisions.length,5);
 assert.equal(decisions.reduce((sum,r)=>sum+r.pages,0),82);
 for(const r of decisions){
  assert.equal(digest(r.url),r.digest);
  assert.equal(pages(r.sourceOrder)[0],r.sourcePage);
  assert.equal(new Set(pages(r.sourceOrder)).size,r.pages);
  assert.equal(r.url,'/library/decisions/'+r.legacyId+'.pdf');
  for(const n of [r.form,r.review])assert(n>0&&n<=r.pages);
 }
});
test('Role labels and supporting page numbers stay attached to the right complaint',()=>{
 const staff=json('case-personnel.json');
 assert.equal(Object.keys(staff).length,81);
 assert.equal(staff['CC-2023-MV-6317'].filter(([,role])=>role==='involved').length,5);
 for(const name of ['Gonzalez','Tetaj'])assert(staff['CC-2026-006'].some(([n,role])=>n===name&&role==='involved'));
 for(const [ref,rows] of Object.entries(staff)){
  assert.equal(new Set(rows.map(([n,r])=>n+'|'+r)).size,rows.length,ref);
  for (const [name,role,p] of rows) {
   assert(name&&['subject','involved','review'].includes(role));
   assert(Number.isInteger(p)&&p>0);
  }
 }
});
