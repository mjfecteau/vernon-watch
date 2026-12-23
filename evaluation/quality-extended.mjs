// Fixed, reproducible challenge set. Read the archive and transcripts directly,
// without using the generated index, Worker code or previous answers as truth.
import {hash,normalized} from './quality-rubric.mjs';

const topics=[
 ['use of force','el uso de la fuerza',/\buse of force\b/i],
 ['traffic stops','paradas de tránsito',/\b(?:(?:vehicle|traffic) stops?|pulled over|stopped (?:the|my|a) (?:car|vehicle))\b/i],
 ['vehicle pursuits','persecuciones de vehículos',/\bpursuits?\b/i],
 ['tasers','pistolas táser',/\btasers?\b/i],
 ['handcuffs','esposas policiales',/\b(?:hand)?cuff(?:s|ed|ing)?\b/i],
 ['excessive force','fuerza excesiva',/\bexcessive force\b/i],
 ['racial bias','prejuicio racial',/\b(?:racial|bias|racism)\b/i],
 ['pepper spray','gas pimienta',/\b(?:pepper[ -]?spray|oc spray|oleoresin)\b/i],
 ['a police chase','una persecución policial',/\b(?:pursuits?|chas(?:e|ing|ed))\b/i],
 ['officers punching someone','agentes que dieron puñetazos',/\b(?:struck|striking|punched|punching)\b/i]
];
const camera=/\b(?:bwc\w*|body[ -](?:worn|cam)\w*)/i;
const noLinks=[/#record-|\.pdf\b/i];
const step=(question,required,extra={})=>({question,required,forbidden:[],pdf:true,...extra});
const packetPaths=p=>[p.url,...[p.scan.form,p.scan.review].filter(Boolean).map(pg=>p.url+'#page='+pg)];
const fileYears=doc=>new Set(doc.caseIds.map(s=>s.split('-')[1]));
function pageOracle(docs,pages){
 const years=new Map();
 for(const d of docs){
  const tags=fileYears(d);
  if(tags.size!==1)continue;
  const [year]=tags;
  if(!years.has(year))years.set(year,[]);
  for(let n=1;n<=d.pages;n++){
   const key=d.id+'-'+n,text=pages.get(key);
   if(text)years.get(year).push({key,url:d.url,text:text.replace(/\s+/g,' ')});
  }
 }
 return (question,es,year,terms)=>{
  const hits=(years.get(String(year))||[]).filter(row=>terms.every(t=>t.test(row.text)));
  if(!hits.length)return step(question,[String(year),es?/no pude verificar páginas/i:/couldn[’']t verify matching pages/i],{pdf:false,forbidden:noLinks});
  const urls=[...new Set(hits.map(h=>h.url))];
  const count=es?hits.length+' página'+(hits.length===1?'':'s')+' en '+urls.length+' PDF':hits.length+' matching page'+(hits.length===1?'':'s')+' in '+urls.length+' PDF';
  return step(question,[String(year),new RegExp('\\b'+count+'s?\\b','i')],{allowedPages:hits.map(h=>h.key),allowedFiles:urls});
 };
}
export function extendedCases(a,refs){
 const docs=a.library.documents,packets=a.packets.rows;
 const all=[],pageAnswer=pageOracle(docs,refs.pages);
 const stable=docs.slice().sort((x,y)=>hash(x.id)<hash(y.id)?-1:1);
 const single93=d=>d.caseIds.length===1&&/^93-/.test(d.caseIds[0])&&a.briefs.records[d.id].refs.includes(d.caseIds[0])&&docs.filter(p=>p.caseIds.includes(d.caseIds[0])).length===1;
 const names=[...new Set(a.records.flatMap(d=>Object.keys(d.people)))].sort();
 for(const es of [false,true]){
  const n=+es,lang=es?'es':'en',items=[];
  const add=(area,...steps)=>items.push({area,steps,lang,id:lang+'-x'+String(items.length+1).padStart(3,'0')});
  // One lookup per published document. Prefer human-readable unique case
  // numbers where available, and resolve the remaining files by library ID.
  for(const [i,d] of stable.entries()){
   const b=a.briefs.records[d.id],ref=single93(d)?d.caseIds[0]:'VW-'+d.id.slice(0,8);
   const forms=es?['¿Cuál fue el resultado de ','¿Qué se alegó en ','Muéstreme el original de ','Resumen de ','¿Qué se informó en ']:
    ['What was the outcome in ','What was alleged in ','Show me the original PDF for ','Summarize ','What was reported in '];
   const k=i%forms.length,q=forms[k]+ref+([2,3].includes(k)?'.':'?');
   const paths=b.sources.map(([id,p])=>refs.ids.get(id).url+'#page='+p);
   const facts=k===2?[]:k===0?[b.result[n]]:k===3?[b.what[n].split(/(?<=[.!?]) /)[0]]:[b.what[n],b.result[n]];
   add(k===2?'original-file':single93(d)?'case-lookup':'document-lookup',step(q,[d.url,...facts],{anyPage:paths.filter(path=>path.startsWith(d.url+'#'))}));
  }
  for(const [i,p] of packets.entries()){
   const need=[p.ref,...packetPaths(p)];
   const lead=es?['¿Cuál fue la decisión en ','¿Qué se denunció en ','¿Cuál es el resultado de ']:['What was the decision in ','What was alleged in ','What were the findings in '];
   const change=es?['¿Puedo ver el original?','¿Qué se alegó?','¿Cuál fue el resultado?','¿Se impuso una sanción?']:['Can I see the original?','What was alleged?','What was the outcome?','Was anyone disciplined?'];
   const k=i%4;
   // A concise outcome reply need not repeat the allegation. A penalty
   // reply must distinguish a recorded finding from actual discipline.
   const penalty=es?/no registra una sanci[oó]n|no confirma una sanci[oó]n|no permite saber si se consider[oó]/i:
    /does not record a penalty|does not confirm discipline|does not establish whether/i;
   const facts=[[],[p.what[n],p.result[n]],[p.result[n]],[penalty]][k];
   add('packet-context',step(lead[i%3]+p.ref+'?',[...need,p.what[n],p.result[n]]),
    step(change[k],[...need,...facts],{allowedFiles:[p.url]}));
  }
  const split=packets.filter(p=>/^023[A-D]$/.test(p.id));
  const others=packets.filter(p=>!split.includes(p));
  for(let i=0;i<25;i++){
   const [l,r]=i<2?split.slice(i*2,i*2+2):others.slice(i*2-4,i*2-2);
   const prompt=es?'Compare '+l.ref+' y '+r.ref+'.':'Compare '+l.ref+' and '+r.ref+'.';
   const files=[l.url,r.url],ids=[l.ref,r.ref];
   add('paired-packet',step(prompt,[...ids,l.what[n],l.result[n],r.what[n],r.result[n],...packetPaths(l),...packetPaths(r)],{allowedFiles:files}),
    step(es?'¿Puedo ver los dos documentos?':'Can I get both PDFs?',[...ids,...files],{allowedFiles:files}));
  }
  for(let i=0;i<20;i++){
   const left=2026-i%10,right=left-(i<10?1:2);
   const q=es?'¿Cuántas quejas fueron comprobadas en '+left+' en comparación con '+right+'?':
    'How many complaints were sustained in '+left+' compared with '+right+'?';
   const details=year=>{
    const line=body=>new RegExp('\\b'+year+'\\b[^\\n]*'+body,'i');
    if(year===2026)return [line(packets.filter(p=>p.group==='S').length+' (?:of|de) '+packets.length+' ')];
    if(year===2025)return [line('incomplet')];
    const records=a.records.filter(d=>d.ref.split('-')[1]===String(year));
    const notices=a.notices.filter(d=>d.ref.split('-')[1]===String(year));
    const final=records.map(d=>refs.outcomes[d.ref]).filter(d=>d.stage==='adjudication');
    const total=records.length+notices.length,decisions=final.length+notices.length;
    const positive=final.filter(d=>d.codes.includes('substantiated')).length+notices.filter(d=>d.code==='substantiated').length;
    if(!total)return [line('(?:No count verified|No pude verificar una cifra)')];
    const result=[line('(?:reviewed references|distintas revisadas) · '+total+'\\b')];
    if(decisions)result.push(line('(?:final notices|finales verificados) · '+decisions+'\\b'),
     line('(?:substantiated finding|alegación comprobada) · '+positive+'\\b'));
    else result.push(line('(?:No final count verified|No pude verificar una cifra final)'));
    return [...result,...notices.map(d=>d.url),...final.map(d=>refs.ids.get(d.source.id).url+'#page='+d.source.page)];
   };
   add('year-comparison',step(q,[...details(left),...details(right),es?/datos comparables/i:/year-to-year/i],{pdf:false,forbidden:[/\d\s*%/]}));
  }
  for(const topic of topics){
   for(const [j,year] of [2023,2017,2019,2021].entries()){
    const second=year-1;
    const asks=es?['¿Qué quejas mencionan ','¿Qué informes describen ','¿Qué archivos incluyen ','¿Qué expedientes mencionan ']:
     ['Which complaints mention ','What reports describe ','Which files include ','Which records mention '];
    const q=asks[j]+topic[n]+(es?' en ':' in ')+year+'?';
    const follow=es?'¿Y en '+second+'?':'What about '+second+' instead?';
    const narrow=es?'Solo las que mencionan cámaras corporales.':'Narrow that to cases involving body cameras.';
    add('topic-context',pageAnswer(q,es,year,[topic[2]]),pageAnswer(follow,es,second,[topic[2]]),pageAnswer(narrow,es,second,[topic[2],camera]));
   }
  }
  for(let i=0;i<25;i++){
   const label=topics[i%topics.length][n],year=2012+i%13;
   const q=es?'¿Qué informes mencionan '+label+' por el agente Inventado en '+year+'?':'Which records mention '+label+' by Officer Unlisted in '+year+'?';
   add('unsupported-scope',step(q,[es?/número de caso|no identifica/i:/case number|cannot identify/i],{pdf:false,forbidden:noLinks}));
   const id='CC-2026-'+(101+17*i);
   if(packets.some(p=>p.ref===id))throw Error('Missing packet control now exists');
   add('missing-packet',step(es?'¿Qué pasó en '+id+'?':'What happened in '+id+'?',[es?/no pude verificar/i:/couldn[’']t verify/i],{pdf:false,forbidden:noLinks}));
  }
  for(const [i,d] of a.records.entries()){
   const name=names.slice().reverse().slice(i).find(x=>!d.people[x]&&!normalized(JSON.stringify(a.briefs.records[d.id])).includes(normalized(x.split(' ').at(-1))));
   if(!name)throw Error('Missing conflict control');
   const q=es?'¿Fue sancionado '+name+' en '+d.ref+'?':'Was '+name+' disciplined in '+d.ref+'?';
   add('mismatched-subject',step(q,[es?/no puedo verificar una sanci[oó]n/i:/can[’']t verify a penalty/i],{pdf:false,forbidden:noLinks}));
  }
  for(const d of a.notices){
   add('decision-source',step((es?'Muéstreme el PDF original de ':'Show me the original PDF for ')+d.ref,[d.url]));
  }
  for(const d of stable.filter(single93).slice(0,22)){
   const q=es?'¿Qué se alegó en el expediente '+d.caseIds[0]+'?':'What was alleged in case '+d.caseIds[0]+'?';
   const b=a.briefs.records[d.id];
   add('case-evidence',step(q,[d.url,b.what[n],b.result[n]],{anyPage:b.sources.map(([id,p])=>refs.ids.get(id).url+'#page='+p)}));
  }
  if(items.flatMap(s=>s.steps).length!==750)throw Error('Archive changed. Review extended coverage for '+lang);
  all.push(...items);
 }
 return all;
}
