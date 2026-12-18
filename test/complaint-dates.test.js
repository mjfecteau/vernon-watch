import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';
const read=f=>readFileSync('site/'+f,'utf8');
const docs=JSON.parse(read('catalog.json')).documents;
const source=['collection-scope','library/decisions','library/packets','complaint-meta'].map(x=>read(x+'.js')).join('\n');
for(const lang of ['en','es']){
 test('Each complaint has a dated source within its own PDF · '+lang,()=>{
  const document={documentElement:{lang},createElement:()=>({setAttribute(){},get outerHTML(){return this.href}})};
  const {line,ids,decisions,packets}=runInNewContext(source+'\n({line:complaintDateLine,ids:complaintFileIds,decisions:libraryDecisions,packets:packetDB.rows})',{document});
  const records=[...docs.filter(d=>ids.has(d.id)),...decisions,...packets];
  assert.equal(records.length,81); // 80 Library rows and the separate referral
  for(const d of records){
   const html=line(d.ref||d.id,d.url);
   const iso=html.match(/datetime="(\d{4}-\d\d-\d\d)"/)?.[1];
   assert(iso,d.ref||d.id);
   assert.equal(new Date(iso).toISOString().slice(0,10),iso);
   if(d.date)assert.equal(iso,d.date);
   const page=Number(html.split(d.url+'#page=')[1]?.split('<')[0]);
   assert(page>=1&&page<=(d.scan?.count||d.pages),html);
  }
  for(const d of docs.filter(d=>!ids.has(d.id)))assert.equal(line(d.id,d.url),'');
  const sample=line('918e247eb05356a9a202','/file.pdf');
  assert(sample.includes(lang==='es'?'8 de octubre de 2019':'October 8, 2019'));
  assert(sample.includes('/file.pdf#page=1'));
  assert.match(line('CC-2026-022','/a.pdf'),/2026-05-12.*#page=6/);
  assert.match(line('CC-2026-039','/b.pdf'),/2026-08-15.*#page=2/);
 });
}

for(const lang of ['en','es']){
 test('Incomplete officer names are labeled per complaint without altering the index · '+lang,()=>{
  const suffix=lang==='es'?' (agente sin identificar)':' (unidentified officer)';
  const {title,h}=runInNewContext(source+'\n({title:complaintHeadingLabel,h:complaintHeadings})',{document:{documentElement:{lang}}});
  const counts={};
  for(const [key,entry] of Object.entries(h)){
   const before=entry.titles[Number(lang==='es')],after=title(key,before);
   assert.equal(after.split(suffix).join(''),before);
   if(after!==before)counts[entry.ref]=after.split(suffix).length-1;
  }
  assert.deepEqual(counts,{'CC-2013-48':1,'CC-2012-47':1,'CC-2026-008':1,'CC-2026-010':2,'CC-2026-036':1,'CC-2026-049':1,'CC-2026-051':3,'CC-2026-053':1});
  const pair=h['CC-2026-009'],i=Number(lang==='es');
  assert.equal(title(pair.ref,pair.titles[i]),i?'Betty y Martinez':'Betty and Martinez');
  assert.match(pair.notes[i],/#2113.*#2082.*#2008/);
  assert.doesNotMatch(pair.notes[i],/Raiton|Walter/);
  assert.equal(title('CC-2026-049','Caldwell'),'Caldwell'+suffix);
  assert.equal(title('CC-2026-011','McPartland, James Jr.'),'McPartland, James Jr.');
  assert.equal(title('CC-2026-010','Relvas · Ward, Maximillian'),'Relvas'+suffix+' · Ward, Maximillian');
  assert.equal(h['CC-2026-049'].names[0],'Caldwell');
 });
}
