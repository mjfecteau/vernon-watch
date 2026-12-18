// Separate exact full-name lookup. The response contains page references only.
const nameKey=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const fullForms=person=>{
 const a=person.name.split(/\s+/);
 return [nameKey(person.name),nameKey([a.at(-1),...a.slice(0,-1)].join(' '))];
};
const nameForms=new Map();
for(const [i,id,p] of nameMatches){
 for(const form of fullForms(roster.names[i])){
  if(!nameForms.has(form))nameForms.set(form,[]);
  nameForms.get(form).push({id,page:p});
 }
}
const nameBudget=new Map();
async function matchHandler(request,url){
 if(request.method!=='POST')return json({error:'POST required'},405,{Allow:'POST'});
 if(!sameSitePost(request,url))return json({error:'Use the records page'},403);
 if(!jsonType(request))return json({error:'JSON required'},415);
 const now=Date.now(),id=request.headers.get('CF-Connecting-IP')||'unknown';
 if(nameBudget.size>=4096)for(const [id,row] of nameBudget)if(row.until<=now)nameBudget.delete(id);
 if(!nameBudget.has(id)&&nameBudget.size>=4096)return json({error:'Please wait'},429);
 if((nameBudget.get(id)?.until||0)<=now)nameBudget.set(id,{until:now+60000,n:0});
 if(++nameBudget.get(id).n>40)return json({error:'Please wait'},429,{'Retry-After':'60'});
 let key;
 try{key=JSON.parse(await readSmallBody(request,160))?.digest}catch{return json({error:'Invalid lookup'},400)}
 if(typeof key!=='string'||!/^[a-f0-9]{64}$/.test(key))return json({error:'Invalid lookup'},400);
 const pages=lookupForms[key]||[];
 return json({pages,unverified:true});
}
// Compare the two roster forms within one filename segment at a time.
// Initials are literal. Keep OCR eligibility separate and strictly full-name only.
const pairedForms=new Map();
for(const person of roster.names){
 if(!person.name.includes(' '))continue;
 for(const key of fullForms(person))pairedForms.set(key,person);
}
function directFiles(person){
 const forms=fullForms(person).map(t=>' '+t+' ');
 if(/['’]/.test(person.name))forms.push(...fullForms({name:person.name.replace(/['’]/g,'')}).map(t=>' '+t+' '));
 return library.flatMap(doc=>{
  for(const title of [doc.title,...doc.alternateTitles]){
   const segment=title.split('_').find(s=>forms.some(form=>(' '+nameKey(s)+' ').includes(form)));
   if(!segment)continue;
   // Preserve punctuation and name order without publishing the filename.
   const words=[...segment.matchAll(/[\p{L}’'.-]+/gu)];
   for(const last of words){
    const text=segment.slice(0,last.index+last[0].length).trim();
    if(forms.includes(' '+nameKey(text)+' '))return [{...doc,title,matchedName:text}];
   }
   return [{...doc,title,matchedName:person.name}];
  }
  return [];
 });
}
function fullNameAnswer(ctx){
 if(ctx.page||countIntent(ctx.q))return '';
 const key=nameKey(ctx.q).replace(/^(?:show |find |list )?(?:(?:me |the )?(?:records|files|documents|complaints|ocr matches|name matches) (?:for|on|mentioning|about|of) )?(?:officer )?/,'');
 const hits=nameForms.get(key);
 const person=pairedForms.get(key);
 if(!person&&!hits)return '';
 const exact=person?directFiles(person):[];
 if(!hits){
  if(!exact.length)return '';
  return {ocr:false,text:lookupReply({hits:exact},exact.slice(0,8).map(doc=>({doc,page:0})))};
 }
 const leadSources=hits.map(({id,page})=>({doc:library[byId.get(id)],page}));
 const direct=exact.length?'**Filename matches**\n\n'+links(exact.slice(0,8).map(doc=>({doc,page:0})))+'\n\n':'';
 return {ocr:true,text:direct+'**Unverified OCR matches**\n\nThe full name appears in machine-read text. Check each scan. A name match cannot establish identity, role, misconduct or discipline. These mentions do not change roster counts.\n\n'+links(leadSources)};
}
