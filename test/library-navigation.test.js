import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../site/'+file,import.meta.url),'utf8');
const js=read('complaints.js');
const legacy=js.slice(js.indexOf('const legacyQuery='),js.indexOf('const movedCase='));
test('Legacy Library case links mirror citations and keep other search routes intact',()=>{
 const route=(query,departmentView=false)=>runInNewContext(legacy+'\nfirstCase',{departmentView,viewParams:new URLSearchParams(query)});
 for(const id of ['CC-2014-16','CC-2019-33','CC-2026-023D','CC-2026-026','all','decisions','2026','IA-2020-6'])
  assert.equal(route('q='+id),route('complaints='+id));
 assert.equal(route('q=Abreu'),'');
 assert.equal(route('q=CC-2019-33&complaints=2026'),'2026');
 assert.equal(route('q=CC-2019-33&originals=1'),'');
 assert(!route('q=CC-2014-16',true));
});
for(const langIndex of [0,1]){
 const normalize=read(langIndex?'es/app.js':'app.js').match(/^const normalize=.*$/m)[0];
 const src=[read('collection-scope.js'),normalize,js.slice(js.indexOf('function targetOf('),js.indexOf('function packetProof(')),js.slice(js.indexOf('const surnameKey='),js.indexOf('function byReference(')),'q=>resultHeading({ref:"CC-2026-032"},surnameResults(q))'].join('\n');
 const title=runInNewContext(src,{langIndex,ui:(a,b)=>langIndex?b:a,departmentView:false,originalsMode:''});
 test((langIndex?'ES':'EN')+' surname result preserves incident title and responder role',()=>{
  assert.match(title('Sm'),/^Smith/);
  assert(title('Sm').includes(title('')));
  assert.match(title('Sm'),langIndex?/personal que intervino/:/responding staff/);
 });
}
