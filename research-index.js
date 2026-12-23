// Curated themes refer to allegations, not to the result or to a named person.
// Never infer an officer's role from a narrative mention or an OCR hit.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
const sha=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const themes={
 reports:['Reports and documentation','Informes y documentación'],
 force:['Physical force','Fuerza física'],
 response:['Response and follow-up','Respuesta y seguimiento'],
 conduct:['Treatment and communication','Trato y comunicación'],
 stops:['Stops and enforcement','Interceptaciones e intervenciones'],
 entry:['Entry and searches','Entradas y registros'],
 property:['Property handling','Manejo de pertenencias'],
 duties:['Other service duties','Otros deberes de servicio']
};
// A reference may appear under several themes. Each row still counts once.
const labels={
 '2010-48':'reports response','2012-47':'response','2013-48':'force entry',
 '2014-16':'force','2014-18':'reports response conduct','2015-32':'duties','2015-35':'reports',
 '2015-36':'conduct','2015-43':'duties','2015-45':'duties','2016-13':'force','2017-02':'duties',
 '2019-18':'reports response','2019-33':'force','2020-21':'conduct reports response',
 '2022-01':'conduct','2023-06':'response conduct','2023-10':'response','2023-31':'duties',
 '2023-37':'property','2023-48':'stops','2023-MV-6317':'entry','2023-MV-5805':'entry',
 '2012-18':'stops conduct','2012-22':'conduct stops','2013-03':'conduct force',
 '2017-18':'stops conduct','2018-11':'conduct stops'
};
const stage={
 recommendation:['Recommendation','Recomendación'],review:['Review','Revisión'],
 letter:['Department letter','Carta del departamento'],report:['Report','Informe'],
 adjudication:['Final notice','Aviso final'],conflicting:['Disputed review','Revisión en disputa'],
 unclear:['Outcome unclear','Resultado incierto'],provisional:['Provisional review','Revisión provisional'],
 referral:['Referral','Remisión']
};
const actions={
 '2010-48':['order','Personnel order · loss of 16 accrued hours','Orden de personal · pérdida de 16 horas acumuladas'],
 '2019-18':['endorsement','Written reprimand endorsed in place of a proposed 16-hour loss','Amonestación escrita avalada en lugar de la pérdida propuesta de 16 horas'],
 '2023-06':['counseling','Counseling reported in the department letter','La carta indica que se dio orientación'],
 '2023-48':['proposed','Separate disciplinary recommendation for failing to report the stop. No order verified.','Recomendación disciplinaria separada por no informar de la intervención. Sin orden verificada.'],
 '2023-10':['proposed','Dismissal recommended. Implementation unverified.','Se recomendó el despido. No se verificó su ejecución.'],
 '2015-36':['proposed','Approval mentioned. Final order unavailable.','Se menciona la aprobación. Falta la orden final.']
};
const accepted=new Set(['2017-02','2014-18','2013-48','2015-43','2015-45','2015-32','2015-35','2016-13','2014-16']);
const knownIssues={
 '2019-33':['Reviewers disagreed on the finding.','Hubo desacuerdo sobre la conclusión.'],
 '2012-47':['A later review differed from the initial finding.','Una revisión posterior difirió de la conclusión inicial.'],
 '2019-18':['The endorsement differs from the proposed penalty.','El aval difiere de la sanción propuesta.'],
 '2026-039':['Report 039 and cover memo 034 have different identifiers.','El informe 039 y el memorando 034 tienen identificadores distintos.']
};
export function buildResearch({checked,complaintIndex,basics,noticeRows,packets,documents,headings,metadata}){
 const docs=new Map(documents.map(d=>[d.id,d]));
 const canonical=(id,page)=>{
  const d=docs.get(id);
  assert(d&&Number.isInteger(page)&&page>=1&&page<=d.pages,'Invalid research page');
  return d.url+'#page='+page;
 };
 const stamps={}, rows=[], add=(row,source)=>{
  const {ref}=row, key=ref.slice(3);
  assert(!stamps[ref]&&/^CC-20\d\d-(?:MV-)?\d+[A-D]?$/.test(ref),'Invalid or duplicate research reference');
  row.year=+ref.slice(3,7);
  assert(row.year<=Number(metadata.datasetDate.slice(0,4)));
  if(row.date){
   const d=new Date(row.date+'T00:00:00Z');
   assert(Number.isFinite(+d)&&d.toISOString().slice(0,10)===row.date&&d.getUTCFullYear()>=row.year&&row.date<=metadata.datasetDate,ref+' date mismatch');
  }
  assert(stage[row.stage]&&row.pages.length>0&&row.pages.every(x=>/^\/library\/(?:originals|decisions|2026)\/[a-zA-Z0-9-]+\.pdf(?:\?v=[0-9a-f]{12})?#page=[1-9]\d*$/.test(x)),ref+' page links');
  assert([row.what,row.result].every(a=>a.length===2&&a.every(s=>typeof s==='string'&&s.trim())),ref+' missing statement');
  row.themes=row.provisional?[]:labels[key].split(' ');
  assert(row.themes.every(k=>themes[k]));
  row.issue=knownIssues[key]||null;
  row.action=actions[key]||(accepted.has(key)?['accepted','Signed form · final order unverified','Formulario firmado · orden final sin verificar']:null);
  row.pages=[...new Set(row.pages)];row.mentions??={};
  for(const page of [row.outcome,row.order,...Object.values(row.subjects),...Object.values(row.mentions)].filter(Boolean))assert(row.pages.includes(page),ref+' citation missing');
  stamps[ref]=sha([row,source]);rows.push(row);
 };
 for(const c of complaintIndex){
  const [id]=c.primary,b=basics.records[id],s=checked.references.find(t=>t.ref===c.ref);
  assert.deepEqual(b.refs,[c.ref]);
  const people=Object.fromEntries(s.subjects.filter(t=>!t.name.includes('#')&&t.name.includes(' ')).map(t=>[t.name,canonical(id,t.page)]));
  const mentions=Object.fromEntries(Object.entries(c.pages).filter(([name])=>name.includes(' ')&&!name.includes('#')&&!Object.hasOwn(people,name)).map(([name,pages])=>[name,canonical(id,pages[0])]));
  const links=b.sources.map(([i,p])=>canonical(i,p));
  const outcome=c.source?canonical(...c.source):null;
  const order=c.ref==='CC-2010-48'?canonical(id,1):null;
  const date={'CC-2023-06':'2023-04-14','CC-2023-37':'2023-10-18'}[c.ref];
  add({ref:c.ref,stage:c.stage,date,codes:c.codes,subjects:people,mentions,what:b.what,result:b.result,
   pages:[...links,...Object.values(people),...Object.values(mentions),...[outcome,...c.related.map(p=>canonical(...p))].filter(Boolean)],
   outcome,order,provisional:false},[c.primary,c.source,c.related,s.subjects]);
 }
 for(const n of noticeRows){
  const b=basics.notices[n.ref],at=p=>n.url+'#page='+p;
  assert.equal(b.sources[0][1],1);
  add({ref:n.ref,stage:'adjudication',date:n.date,codes:[n.code],
   subjects:Object.fromEntries(n.names.map(name=>[name,at(n.form)])),what:b.what,result:b.result,
   pages:b.sources.map(([,p])=>at(p)),outcome:at(1),order:null,provisional:false},n.digest);
 }
 for(const p of packets){
  const referral=['jurisdiction','referral'].includes(headings.packets[p.id].role);
  const at=v=>p.url+'#page='+v;
  add({ref:p.ref,stage:referral?'referral':'provisional',provisional:true,subjects:{},codes:[],group:p.group,
   what:p.what,result:p.result,order:null,outcome:p.scan.review?at(p.scan.review):null,
   pages:[...new Set([p.scan.form,p.scan.review,1].filter(Boolean))].map(at)},p.scan);
 }
 rows.sort((a,b)=>a.ref.localeCompare(b.ref));
 return {data:{themes,stage,rows,asOf:metadata.datasetDate},stamps};
}
export function reviewedResearch(args){
 const {data,stamps}=buildResearch(args);
 // A changed claim, role, source, citation or date must go through review.
 const pins=JSON.parse(readFileSync('research-review.json','utf8'));
 for(const ref of new Set([...Object.keys(pins),...Object.keys(stamps)]))
  assert.equal(stamps[ref],pins[ref],ref+' research evidence changed. Review before publishing.');
 return data;
}
