import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {createContext,runInContext} from 'node:vm';

const read=f=>readFileSync(new URL('../site/'+f, import.meta.url),'utf8');
const pacino='98a98fbced82aa90654b',rosado='4b63b533fd01b8d7ff67';

// Exercise the homepage submit handler against the real public catalog. Only the
// browser surface and optional OCR results are supplied locally.
async function homepage({lang='en',offline=false}={}){
 const nodes=new Map(),noop=()=>{};
 const element=()=>({setAttribute:noop,dataset:{},options:[],value:'',children:[],textContent:'',
  addEventListener:noop,focus:noop,add:noop,querySelectorAll:()=>[],
  replaceChildren(){this.children=[]},append(child){if(typeof child==='string')this.textContent+=child;else this.children.push(child)}});
 function get(key){if(!nodes.has(key))nodes.set(key,element());return nodes.get(key)}
 const document={documentElement:{lang},querySelector:get,createElement:element,getElementById:id=>get('#'+id),addEventListener:noop};
 const fetch=async path=>{
  let body={unverified:true,pages:[]};
  if(path.startsWith('/catalog.json'))body=JSON.parse(read('catalog.json'));
  if(path.startsWith('/corpus.json')){
   if(offline)throw Error('offline');
   body=[{id:pacino,pages:[{page:1,text:'Shield number 09876'}]}];
  }
  return {ok:true,json:async()=>body};
 };
 const ctx=createContext({document,fetch,window:{addEventListener:noop},location:{hash:''},addEventListener:noop,Option:function(){},crypto,TextEncoder,URL});
 for(const f of ['case-refs','summary-data','collection-scope','library/decisions','library/packets','complaint-meta','summaries','app','officers'])
  runInContext(read(f+'.js'),ctx,{filename:f+'.js'});
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(runInContext('documents.length',ctx),350);
 return async fields=>{
  for(const id of ['query','first','last','case','shield','availability','year'])get('#'+id).value=fields[id]||'';
  const status=get('#officer-status');
  status.replaceChildren();
  await get('#officer-form').onsubmit({preventDefault:noop});
  const ids=Array.from(runInContext('officerRows.map(({r,packet})=>packet?r.ref:r.id)',ctx));
  return {ids,text:status.textContent,links:status.children.length,shortcut:status.children[0]};
 };
}

test('Advanced names and quick search must match the same file label or person',async()=>{
 const search=await homepage(),fields={case:'CC-2014-16',first:'Maria',last:'Pacino'};
 assert.deepEqual((await search({...fields,query:'James Hanlon'})).ids,[]);
 assert.deepEqual((await search({...fields,query:'Pacino, Maria'})).ids,[pacino]);
 assert.deepEqual((await search({...fields,first:'James'})).ids,[]);
 assert.deepEqual((await search({first:'Det',last:'Jones',case:'CC-2026-051'})).ids,[]);
 assert.deepEqual((await search({first:'Samantha',last:'Betty',case:'CC-2026-025'})).ids,[]);
});

test('Multi-part first names, compound surnames, suffixes and accents respect field boundaries',async()=>{
 const search=await homepage();
 for(const [n,first,last] of [['039','Kristin Rose','Hambas'],['003','Brandon','Hunter-Carney'],['005','','De Benedictis'],['011','James','McPartland Jr.'],['011','James Jr.','McPartland'],['023A','Edwin','Jiménez']]){
  const ref='CC-2026-'+n;
  assert.deepEqual((await search({case:ref,first,last})).ids,[ref],ref);
 }
 assert.deepEqual((await search({case:'CC-2026-039',last:'Rose'})).ids,[]);
});

test('Combined name and badge queries reject numbers belonging to a different person or found only by OCR',async()=>{
 const search=await homepage();
 const earlier={case:'CC-2014-16',last:'Abreu'},recent={case:'CC-2026-051',last:'Beckham'};
 assert.deepEqual((await search({...earlier,shield:'2131'})).ids,[]);
 assert.deepEqual((await search({...earlier,shield:'2073'})).ids,[pacino]);
 assert.deepEqual((await search({query:'Abreu #2131',case:earlier.case})).ids,[]);
 assert.deepEqual((await search({query:'Pedro Abreu 2073',case:earlier.case})).ids,[pacino]);
 for(const query of ['shield 5560','placa 6619'])assert.deepEqual((await search({query,case:recent.case})).ids,[]);
  assert.deepEqual((await search({query:'ID 6619',case:recent.case})).ids,[recent.case]);
  assert.deepEqual((await search({...recent,shield:'6619'})).ids,[]);
 assert.deepEqual((await search({...recent,shield:'05560'})).ids,[recent.case]);
 assert.deepEqual((await search({shield:'9876'})).ids,[pacino]);
 assert.deepEqual((await search({...earlier,shield:'9876'})).ids,[]);
 assert.deepEqual((await search({query:'Ramon Rosado',shield:'2162'})).ids.sort(),[rosado,'5de95cc056e1a679891b']);
});

test('Verified badges and badge-only labels survive missing OCR, with a localized warning',async()=>{
 for(const lang of ['en','es']){
  const search=await homepage({lang,offline:true});
  for(const [query,ref] of [['número de placa 2183','023A'],['placa número 2183','023A'],['badge #2186','023C'],['shield 0006','023B'],['#2172','023D'],['2127','050']]){
   const result=await search({query});
   assert.ok(result.ids.includes('CC-2026-'+ref),query);
   assert.match(result.text,lang==='es'?/Pueden faltar resultados/:/may be incomplete/);
  }
  assert.ok((await search({shield:'2162'})).ids.includes(rosado));
  assert.ok((await search({first:'Patrese',last:'Magwood',shield:'2186',year:'2026'})).ids.includes('CC-2026-023C'));
 }
});

test('Only matching packet searches offer a library shortcut',async()=>{
 const search=await homepage();
 assert.equal((await search({case:'CC-2026-999'})).links,0);
 assert.equal((await search({case:'CC-2026-044',year:'2023'})).links,0);
 const group=await search({case:'CC-2026-023'});
 assert.equal(group.links,1);
 assert.equal(group.ids.length,4);
});

test('Responder identities and numbered shields stay with the documented person and case',async()=>{
 for(const lang of ['en','es']){
  const search=await homepage({lang});
  for(const [id,first,last,shield] of [['2026-028','Junior',"O'Connor",'2154'],['2026-028','Bethania','Cabral',''],['2026-028','LeClerc','Darmand',''],['2026-032','Rajen','Shah','2005'],['2026-002','Didier','Florez','17'],['2026-002','Cody','Housen','2080'],['2012-18','Mario','Stewart','2164'],['2013-03','Eugene','Wilsea','2182'],['2018-11','Mario','Stewart','19']]){
   const ref='CC-'+id;
   assert.deepEqual((await search({first,last,shield,case:ref})).ids,[ref],lang+' '+ref+' '+last);
  }
  for(const [id,last,shield] of [['2026-028','Cabral','2154'],['2026-002','Housen','17'],['2018-11','Stewart','2164'],['2012-22','Stewart','19']]){
   assert.deepEqual((await search({case:'CC-'+id,last,shield})).ids,[]);
  }
 }
});

test('Packet suffixes and referral shortcuts agree with the Library and Reading Room',async()=>{
 for(const lang of ['en','es']){
  const search=await homepage({lang}),base=lang==='es'?'/es':'';
  for(const query of ['CC-2026-023 A','CC 2026 23 A','CC2026023A','CC-2026-023-A']){
   const found=await search({query,case:'CC-2026-023A'});
   assert.deepEqual(found.ids,['CC-2026-023A'],query);
   assert.equal(found.shortcut.href,base+'/library/?complaints=CC-2026-023A');
  }
  assert.deepEqual((await search({query:'CC-2026-023 A',case:'CC-2026-023B'})).ids,[]);
  const referral=await search({query:'CC-2026-026'});
  assert.equal(referral.shortcut.href,base+'/records-room/#CC-2026-026');
  assert.match(referral.shortcut.textContent,lang==='es'?/sala de lectura/i:/Reading Room/);
 }
});
