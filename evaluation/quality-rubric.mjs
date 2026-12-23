// Fixed bilingual release regression sample. Expectations never use output from the worker.
import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {makeQuestions} from './questions.mjs';
export const hash=s=>createHash('sha256').update(s).digest('hex');
export const normalized=s=>s.normalize('NFD').replace(/\p{M}/gu,'').replace(/[’‘]/g,"'").replace(/\s+/g,' ').toLowerCase();
export function archive(root){
 const json=f=>JSON.parse(fs.readFileSync(join(root,f+'.json')));
 return {records:json('stats').references,notices:json('library-notices'),subjects:json('reviewed-subjects'),briefs:json('summaries'),packets:json('packets'),library:json('site/catalog')};
}
const topics=[
 ['use of force','uso de fuerza',/\buse of force\b/i],
 ['tasers','pistolas táser',/\btasers?\b/i],
 ['vehicle pursuits','persecuciones de vehículos',/\bpursuits?\b/i],
 ['racial bias','prejuicio racial',/\b(?:racial|racism|bias)\b/i],
 ['searches of homes or people','registros de casas o personas',/\bsearch(?:es|ed|ing)?\b/i],
 ['officers punching someone','agentes que dieron puñetazos',/\b(?:struck|punched|punching|punch|striking)\b/i],
 ['traffic stops','paradas de tránsito',/\b(?:traffic stops?|vehicle stops?|pulled over|stopp?ed (?:a|the|my) (?:vehicle|car))\b/i],
 ['body cameras','cámaras corporales',/\b(?:BWC|body[ -](?:worn|cam)|axon)\w*/i],
 ['a police chase','una persecución policial',/\b(?:pursuits?|chas(?:e|ed|ing))\b/i],
 ['an officer using a stun gun','un agente que usó un arma eléctrica',/\b(?:tasers?|stun gun|conducted electrical)\b/i],
 ['officers hitting people','agentes que golpearon a personas',/\b(?:struck|punched|hit|punching|striking|slapped)\b/i],
 ['discrimination based on race','discriminación por motivos de raza',/\b(?:rac(?:ism|e|ist|ial)|bias)\b/i],
 ['a home search','un registro domiciliario',/\bsearch(?:es|ed|ing)?\b/i],
 ['a car being pulled over','un vehículo detenido por la policía',/\b(?:traffic stops?|vehicle stops?|pulled over|stopp?ed (?:a|the|my) (?:vehicle|car))\b/i],
 ['handcuffs','esposas policiales',/\b(?:hand)?cuff(?:s|ed|ing)?\b/i],
 ['excessive force','fuerza excesiva',/\b(?:use of force|excessive force|physical force)\b/i]
];
export function corpusCases(a){
 const all=[],existing=makeQuestions(a);
 const keep=['officer','statistics','dialogue','ambiguity','typo','unsupported','guide'];
 const docs=a.library.documents, keyToFile=new Map(docs.map(d=>[d.id,d.url]));
 const names=[...new Set(a.records.flatMap(d=>Object.keys(d.people)))].sort();
 const once=docs.filter(d=>d.caseIds.length===1&&/^93-/.test(d.caseIds[0])&&a.briefs.records[d.id].refs.includes(d.caseIds[0])&&docs.filter(p=>p.caseIds.includes(d.caseIds[0])).length===1).sort((a,b)=>hash(a.id).localeCompare(hash(b.id)));
 for(const es of [false,true]){
  const lang=es?'es':'en',n=+es,items=[];
  const one=(area,question,required,forbidden=[],pdf=false,extra={})=>items.push({area,steps:[{question,required,forbidden,pdf,...extra}]});
  for(const s of existing.filter(s=>s.es===es&&(keep.includes(s.area)||s.area==='history'&&s.steps.length===4))){
   const steps=s.steps.map(x=>({...x,required:[...x.required]}));
   // The reviewed total combines legacy files, notices and complaint packets.
   if(s.id===lang+'-catalog'){
    const prior=docs.length+a.notices.length;
    steps[0].required=[String(prior),String(a.packets.rows.length),String(prior+a.packets.rows.length),/catalog|catálogo/i];
   }
   if(s.area==='dialogue'&&es&&steps[0].required.includes('28'))steps[0].required=steps[0].required.map(t=>t instanceof RegExp&&t.source.includes('incomplet')?new RegExp(t.source+'|faltan datos|pueden variar','i'):t);
   items.push({area:s.area,steps});
  };
  for(const p of a.packets.rows){
   const q=es?'¿Qué pasó en ':'What happened in ';
   one('packet',q+p.ref+'?',[p.ref,p.what[n],p.result[n],p.url,...[p.scan.form,p.scan.review].filter(Boolean).map(pg=>p.url+'#page='+pg)],[],true);
  }
  for(const d of a.notices)one('decision',(es?'¿Qué pasó en ':'What happened in ')+d.ref+'?',[d.ref,a.briefs.notices[d.ref].result[n].replace(/\.$/,''),d.url+'#page='+d.review],[],true);
  const years=existing.filter(s=>s.area==='year');
  for(const s of years){
   const y=s.id.split('-')[1],p=s.steps[0];
   const q=s.id.startsWith('count')?'¿Cuántas quejas hay en '+y+'?':'¿Quién tuvo más quejas en '+y+'?';
   const need=[...p.required];
   if(es&&s.id.startsWith('missing-'))need[1]=new RegExp(need[1].source+'|incomplet(?:as|os)','i');
   if(s.id.startsWith('count')){
    const count=need.length-1;
    need.splice(0,1,y,new RegExp('(?:[Aa]t least|[Aa]l menos) [*]*'+count+'(?:[*]* )(?:civilian|queja)|'+y+' [(]'+count+'[)]','i'));
   }
   one('year',es?q:p.question,need,p.forbidden,p.pdf);
  }
  for(const [i,d] of a.records.entries()){
   const name=names.slice(i).concat(names.slice(0,i)).find(name=>!d.people[name]&&!normalized(JSON.stringify(a.briefs.records[d.id])).includes(normalized(name.split(' ').at(-1))));
   if(!name)throw Error('Missing disjoint person for matched control');
   one('person-conflict',es?'¿Fue sancionado '+name+' en '+d.ref+'?':'Was '+name+' disciplined in '+d.ref+'?',
    [es?/no puedo verificar una sanci[oó]n/i:/can[’']t verify a penalty/i],[/\.pdf\b|#record-|\b(?:\d+ hours|\d+ horas)\b/i]);
  }
  for(const [i,d] of a.records.entries()){
   const src=a.briefs.records[d.id];
   const q=i%2?(es?'¿Cuál fue la acusación en ':'What was the accusation in '):(es?'¿Qué pasó en ':'What happened in ');
   one('reviewed',q+d.ref+'?',[d.ref,(i%2?src.what:src.result)[n]],[],true,{anyPage:src.sources.map(([id,p])=>keyToFile.get(id)+'#page='+p)});
  }
  for(const d of once.slice(23*n,23*n+23)){
   const ref=d.caseIds[0],src=a.briefs.records[d.id];
   one('catalog',(es?'¿Qué pasó en ':'What happened in ')+ref+'?',[src.what[n],src.result[n],d.url],[],true,{anyPage:src.sources.map(([id,p])=>keyToFile.get(id)+'#page='+p)});
  }
  for(const [i,[en,spa,literal]] of topics.entries())one(i<8?'topic':'paraphrase',es?'¿Qué expedientes mencionan '+spa+'?':'Which files mention '+en+'?',[],[],true,{literal});
  for(const p of a.packets.rows.filter(r=>/^023[A-D]$/.test(r.id))){
   items.push({area:'appeal-followup',steps:[
    {question:p.ref,required:[p.ref,p.url],forbidden:[],pdf:true},
    {question:es?'¿Se apeló?':'Was it appealed?',required:[p.ref,p.url,es?/no puedo confirmar una apelación/:/can[’']t confirm an appeal/],forbidden:[/Article 78|artículo 78/i],pdf:true}
   ]});
  }
  const eligible=a.records.filter(d=>Object.keys(d.people).length===1).slice(0,4);
  for(const d of eligible){
   const name=Object.keys(d.people)[0],year=d.ref.slice(3,7);
   items.push({area:'year-followup',steps:[
    {question:es?'¿Cuántas quejas tiene '+name+' en '+year+'?':'How many complaints does '+name+' have in '+year+'?',required:[name,d.ref],forbidden:[],pdf:true},
    {question:es?'¿Puedo ver el original?':'Can I see the original?',required:[keyToFile.get(d.id)],forbidden:[],pdf:true}
   ]});
  }
  one('paired-name',es?'¿John Wuttke fue sancionado?':'Was John Wuttke disciplined?',[es?'nombre completo':'full name'],[/Robert Wuttke|\.pdf/]);
  one('badge',es?'¿Quién tiene la placa 2183?':'Who is badge #2183?',['CC-2026-023A','Jimenez','#page=2'],[],true);
  items.push({area:'percentage-followup',steps:[
    {question:es?'¿Cuántas quejas fueron sustentadas?':'How many complaints were substantiated?',required:['group=S'],forbidden:[]},
    {question:es?'¿Qué porcentaje es eso?':'What percentage is that?',required:[es?'12 de 55 (21,8%)':'12 of 55 (21.8%)',es?'todo el archivo':'archive-wide rate'],forbidden:[]}
  ]});
  const total=items.flatMap(d=>d.steps).length;
  if(total!==250)throw Error('Unexpected '+lang+' question count '+total+' — review data before changing the sample');
  items.forEach((s,i)=>all.push({...s,lang,id:lang+'-'+String(i+1).padStart(3,'0')}));
 }
 return all;
}
