import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const read=file=>readFileSync(new URL('../site/'+file,import.meta.url),'utf8');
const fixture=read('collection-scope.js');
const search=read('complaints.js');
const code=search.slice(search.indexOf('const surnameKey='),search.indexOf('function surnameHint('));
const counts=[6,15,11,7,1,8,1,7,1,7,4,2,15,0,2,6,0,4,16,2,0,2,4,0,0,0];
for(const langIndex of [0,1]){
 const lang=langIndex?'es':'en';
 const normalize=read(langIndex?'es/app.js':'app.js').match(/^const normalize=.*$/m)[0];
 const find=runInNewContext([fixture,normalize,code,'surnameResults'].join('\n'),{
  langIndex,ui:(a,b)=>langIndex?b:a,departmentView:false,originalsMode:''
 });
 test(lang+' Library letters select heading surnames and bring co-listed matches first',()=>{
  for(const [i,count] of counts.entries()){
   const letter=String.fromCharCode(65+i);
   const names=find(letter);
   assert.equal(names.size,count,letter);
   assert.deepEqual([...names],[...find(' '+letter.toLowerCase()+' ')]);
   for(const title of names.values())assert.equal(title[0].toUpperCase(),letter,title);
  }
  assert(!find('s').has('CC-2026-044'));
  assert(!find('s').has('CC-2026-039'));
  assert(find('s').get('CC-2026-007').startsWith('Shah, Rajen'));
  assert(find('sm').get('CC-2026-032').startsWith('Smith, Cheryl'));
  assert(!find('b').has('CC-2026-032'));
  assert(!find('d').has('CC-2026-026'));
  assert.equal(find('Da').size,4);
  assert.equal(find('Sy').size,3);
  assert.equal(find('Stewart').size,6);
  assert.equal(find('Se').size,1);
  assert.equal(find('O’C').size,1);
  assert.equal(find('OGrady').size,1);
  assert.equal(find('huntercar').size,1);
  assert.equal(find('De Bene').size,1);
  assert.equal(find('lé').size,1);
  assert.equal(find('Ñ').size,0);
 });
 test(lang+' name browsing leaves full names, case numbers, badge and topic searches to their own handlers',()=>{
  for(const term of ['', 'CC', 'IA', 'CC-2026-023A', 'IA-2020-6', '023D', '#2088', 'placa 9023','Jonathan García','traffic stop','substantiated','comprobadas']){
   assert.equal(find(term),null,term);
  }
 });
}
test('The referral is explained separately from named officers in both languages',()=>{
 for(const [base,heading] of [['','Complaint referred to the Westchester County District Attorney’s Office'],['es/','Queja remitida a la Fiscalía del Condado de Westchester']]){
  assert(read(base+'records-room/index.html').includes('id="CC-2026-026" class="my-4"><h3 class="h5">'+heading+'</h3>'));
 }
});
