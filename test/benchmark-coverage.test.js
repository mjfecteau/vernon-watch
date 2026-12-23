import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {archive,corpusCases} from '../evaluation/quality-rubric.mjs';
import {extendedCases} from '../evaluation/quality-extended.mjs';
import {evidence,score} from '../evaluation/quality-run.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
test('A valid link to a different file or page fails even with a correct count',()=>{
 const id='a'.repeat(20),other='b'.repeat(20);
 const refs={files:new Map([['/one.pdf',2],['/two.pdf',1]]),ids:new Map([[id,{id,url:'/one.pdf',pages:2}],[other,{id:other,url:'/two.pdf',pages:1}]]),exists:()=>true};
 const p={required:['1 matching page'],forbidden:[],pdf:true,allowedPages:[id+'-2'],allowedFiles:['/one.pdf']};
 const run=(page,file)=>score('1 matching page [viewer](/#record-'+page+') [source]('+file+')',p,refs).failures;
 assert.deepEqual(run(id+'-2','/one.pdf?v=1#page=2'),[]);
 assert.ok(run(id+'-1','/one.pdf#page=2').includes('wrong-scoped-page'));
 assert.ok(run(id+'-2','/one.pdf#page=1').includes('wrong-scoped-page'));
 assert.ok(run(other+'-1','/two.pdf').includes('wrong-file'));
});

test('The bilingual suite retains all 500 baseline turns and covers every original in each language',
 {skip:!fs.existsSync(root+'site/corpus.json')},()=>{
 const a=archive(root),refs=evidence(a,root),base=corpusCases(a),ext=extendedCases(a,refs);
 const rows=[...base,...ext],turns=rows.flatMap(r=>r.steps);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);
 assert.ok(new Set(turns.map(t=>t.question)).size>1600);
 for(const lang of ['en','es']){
  const scenarios=ext.filter(r=>r.lang===lang),steps=scenarios.flatMap(r=>r.steps);
  assert.equal(base.filter(r=>r.lang===lang).flatMap(r=>r.steps).length,250);
  assert.equal(steps.length,750);
  assert.equal(scenarios.filter(r=>r.area==='topic-context'&&r.steps.length===3).length,40);
  assert.ok(steps.every(t=>t.required.length&&(t.pdf||t.forbidden.length)));
  const required=new Set(steps.flatMap(t=>t.required));
  for(const d of [...a.library.documents,...a.notices,...a.packets.rows])assert.ok(required.has(d.url));
  assert.ok(scenarios.some(r=>r.area==='topic-context'&&r.steps[2].allowedPages?.length));
 }
});
