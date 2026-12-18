'use strict';
// A dated document in each packet, with its 1-based page in the published PDF.
// The date may differ from the incident, filing and disposition dates.
// The five final notices already carry verified dates in libraryDecisions.
const complaintDateLine=(()=>{
 const documents={
  'CC-2010-48':['2011-03-22',1],
  'CC-2012-47':['2013-02-05',1],
  'CC-2013-48':['2014-03-12',1],
  'CC-2014-16':['2014-07-29',1],
  'CC-2014-18':['2014-07-24',1],
  'CC-2014-31':['2014-12-03',2],
  'CC-2015-36':['2015-10-27',1],
  'CC-2016-13':['2016-08-23',1],
  'CC-2017-02':['2017-02-22',1],
  'CC-2019-18':['2019-10-08',1],
  'CC-2019-33':['2019-12-27',1],
  'CC-2020-21':['2020-12-07',1],
  'CC-2022-01':['2022-05-03',1],
  'CC-2023-06':['2023-04-14',2],
  'CC-2023-10':['2023-04-12',2],
  'CC-2023-37':['2023-09-25',2],
  'CC-2023-48':['2024-01-08',1],
  'CC-2023-MV-5805':['2024-08-08',1],
  'CC-2023-MV-6317':['2024-08-08',1],
  'CC-2026-001':['2026-01-14',1],
  'CC-2026-002':['2026-02-10',1],
  'CC-2026-003':['2026-05-04',1],
  'CC-2026-004':['2026-01-14',1],
  'CC-2026-005':['2026-04-01',1],
  'CC-2026-006':['2026-02-18',1],
  'CC-2026-007':['2026-03-20',1],
  'CC-2026-008':['2026-08-13',1],
  'CC-2026-009':['2026-02-05',1],
  'CC-2026-010':['2026-03-24',1],
  'CC-2026-011':['2026-04-14',1],
  'CC-2026-012':['2026-04-14',1],
  'CC-2026-013':['2026-04-21',1],
  'CC-2026-014':['2026-05-01',1],
  'CC-2026-015':['2026-05-04',1],
  'CC-2026-016':['2026-04-30',1],
  'CC-2026-017':['2026-04-17',1],
  'CC-2026-018':['2026-05-07',1],
  'CC-2026-020':['2026-05-20',1],
  'CC-2026-021':['2026-06-01',1],
  'CC-2026-022':['2026-05-12',6],
  'CC-2026-023A':['2026-05-19',1],
  'CC-2026-023B':['2026-05-19',1],
  'CC-2026-023C':['2026-05-19',1],
  'CC-2026-023D':['2026-05-19',1],
  'CC-2026-024':['2026-06-02',1],
  'CC-2026-025':['2026-06-11',1],
  'CC-2026-026':['2026-06-04',1],
  'CC-2026-027':['2026-06-30',1],
  'CC-2026-028':['2026-07-06',1],
  'CC-2026-029':['2026-08-21',1],
  'CC-2026-030':['2026-08-06',1],
  'CC-2026-031':['2026-07-10',1],
  'CC-2026-032':['2026-08-05',1],
  'CC-2026-033':['2026-07-21',1],
  'CC-2026-034':['2026-08-02',1],
  'CC-2026-035':['2026-08-13',1],
  'CC-2026-036':['2026-07-13',1],
  'CC-2026-037':['2026-07-17',1],
  'CC-2026-038':['2026-07-20',1],
  'CC-2026-039':['2026-08-15',2],
  'CC-2026-040':['2026-09-24',1],
  'CC-2026-041':['2026-09-03',1],
  'CC-2026-042':['2026-09-09',1],
  'CC-2026-043':['2026-09-08',1],
  'CC-2026-044':['2026-09-15',1],
  'CC-2026-045':['2026-10-22',1],
  'CC-2026-046':['2026-09-16',1],
  'CC-2026-047':['2026-09-28',1],
  'CC-2026-048':['2026-10-19',1],
  'CC-2026-049':['2026-10-01',1],
  'CC-2026-050':['2026-10-05',1],
  'CC-2026-051':['2026-10-08',1],
  'CC-2026-052':['2026-10-08',1],
  'CC-2026-053':['2026-10-22',1],
  'IA-2013-15':['2013-11-07',2],
  'IA-2020-6':['2020-06-19',1]
 };
 const es=document.documentElement.lang==='es';
 const format=new Intl.DateTimeFormat(es?'es-ES':'en-US',{dateStyle:'long',timeZone:'UTC'});
 return function dateLine(key,url){
  const ref=complaintHeadings[key]?.ref||key;
  const notice=libraryDecisions.find(r=>r.ref===ref);
  const entry=notice?[notice.date,1]:documents[ref];
  if(!entry)return '';
  const [date,page]=entry;
  const label=notice?(es?'Fecha del aviso final':'Final notice date'):
   /^CC-2026-023[A-D]$/.test(ref)?(es?'Fecha del memorando de asignación':'Assignment memo date'):
   ref==='CC-2026-022'?(es?'Fecha de recepción':'Date received'):
   (es?'Fecha del documento':'Document date');
  const text=format.format(new Date(date+'T00:00:00Z'));
  const source=document.createElement('a');
  source.href=url.split('#')[0]+'#page='+page;
  source.target='_blank';
  source.rel='noopener';
  source.textContent=(es?'pág. ':'p. ')+page+' ↗';
  source.setAttribute('aria-label', (es?'Ver fecha en la página ':'See date on page ')+page+' · '+ref);
  return '<div class="complaint-date small text-body-secondary mt-1 mb-3">'+label+
   ' · <time class="fw-semibold" datetime="'+date+'">'+text+'</time> · '+source.outerHTML+'</div>';
 };
})();

// Qualify only surname-only subjects in this file. A matching surname or
// badge on a different document is not evidence of the person's first name.
function complaintHeadingLabel(key,title){
 const h=complaintHeadings[key];
 // The paired badges and separate identity note qualify these two surnames together.
 if(!h||key==='CC-2026-009'||!['complaint','form','review'].includes(h.role))return title;
 const surnames=new Set();
 for(const person of h.names){
  if(person.startsWith('#'))continue;
  const [last,first]=filing(person);
  if(!first)surnames.add(last.split(' (')[0].split(' #')[0]);
 }
 if(!surnames.size)return title;
 const suffix=document.documentElement.lang==='es'?' (agente sin identificar)':' (unidentified officer)';
 return title.replace(/[\p{L}\p{M}’'-]+(?: \(\?\))?/gu,part=>
  surnames.has(part.replace(/ \(\?\)$/,''))?part+suffix:part);
}
