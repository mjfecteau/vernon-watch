import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';

// Names in the evidence, search and narrative remain in their original order.
// Explicit display forms avoid guessing given names or splitting compound surnames.
const filingNames = new Map(Object.entries({
  "Junior A. O'Connor": "O'Connor, Junior A.",
  "Bethania Cabral": "Cabral, Bethania",
  "CS LeClerc A. Darmand": "Darmand, LeClerc A. (CS)",
  "CS Cheryl Smith": "Smith, Cheryl (CS)",
  "Rajen S. Shah": "Shah, Rajen S.",
  "Andrew Martin": "Martin, Andrew",
  "Brandon Hunter-Carney": "Hunter-Carney, Brandon",
  "Brian Bamfo": "Bamfo, Brian",
  "Brian Familia": "Familia, Brian",
  "Charles Rizzo": "Rizzo, Charles",
  "Christian Pacheco": "Pacheco, Christian",
  "Cody Housen": "Housen, Cody",
  "Dammone Mack": "Mack, Dammone",
  "David Tlatelpa": "Tlatelpa, David",
  "Didier Florez": "Florez, Didier",
  "Earl Scott": "Scott, Earl",
  "Eduardo Pedrosa": "Pedrosa, Eduardo",
  "Edward Fitchett": "Fitchett, Edward",
  "Edwin Jimenez": "Jimenez, Edwin",
  "James Johnson": "Johnson, James",
  "James McPartland Jr.": "McPartland, James Jr.",
  "Joseph Detz": "Detz, Joseph",
  "Montika Jones": "Jones, Montika",
  "Joseph Aufiero #2172": "Aufiero, Joseph #2172",
  "Joseph DeCarlo": "DeCarlo, Joseph",
  "Kristin Rose Hambas": "Hambas, Kristin Rose",
  "Mark Symonette": "Symonette, Mark",
  "Maximillian Ward": "Ward, Maximillian",
  "Michael Balducci": "Balducci, Michael",
  "Michael Barnes": "Barnes, Michael",
  "Patrese Magwood": "Magwood, Patrese",
  "Peter Vitelli": "Vitelli, Peter",
  "Rajen Shah": "Shah, Rajen",
  "Ramone McConnell": "McConnell, Ramone",
  "Shanakay Irving": "Irving, Shanakay",
  "Stevesha Marsden": "Marsden, Stevesha",
  "Zaree Foster": "Foster, Zaree",
  "Edwin Jimenez #2183": "Jimenez, Edwin #2183",
  "Frank Lucadamo #2131": "Lucadamo, Frank #2131",
  "Pedro Abreu #2073": "Abreu, Pedro #2073",
  "Allen Patterson": "Patterson, Allen",
  "Allison Allen": "Allen, Allison",
  "Alphonse Piliero": "Piliero, Alphonse",
  "Andrew Felix": "Felix, Andrew",
  "Anthony Burnett": "Burnett, Anthony",
  "Avion Lee": "Lee, Avion",
  "Brian Elegar": "Elegar, Brian",
  "Christopher Cartwright": "Cartwright, Christopher",
  "Clifford Morrison": "Morrison, Clifford",
  "Dan O’Grady": "O’Grady, Dan",
  "Daniel De Benedictis": "De Benedictis, Daniel",
  "Dante Barrera": "Barrera, Dante",
  "Det. Jones": "Jones",
  "Det. Khi (?)": "Khi (?)",
  "Det. Rose": "Rose",
  "Alissa Rhodes": "Rhodes, Alissa",
  "EZ Carruthers": "Carruthers, EZ",
  "Eugene Wilsea": "Wilsea, Eugene",
  "Gabriel Saladini": "Saladini, Gabriel",
  "Gregory Basciano": "Basciano, Gregory",
  "J. Johnson": "Johnson, J.",
  "James Hanlon": "Hanlon, James",
  "Jeremy Villanueva": "Villanueva, Jeremy",
  "Jessica Baker": "Baker, Jessica",
  "Jeverson Cruz": "Cruz, Jeverson",
  "John Hecht": "Hecht, John",
  "Jorge Monge": "Monge, Jorge",
  "Joshua Marcano": "Marcano, Joshua",
  "Justin Keeney": "Keeney, Justin",
  "Krista Mann": "Mann, Krista",
  "Krystal Johnson": "Johnson, Krystal",
  "Lexis Campbell": "Campbell, Lexis",
  "Marc Todaro": "Todaro, Marc",
  "Maria Pacino": "Pacino, Maria",
  "Mario Curzio": "Curzio, Mario",
  "Mario Stewart": "Stewart, Mario",
  "Martin Bailey": "Bailey, Martin",
  "Michael Hutchins": "Hutchins, Michael",
  "Michael Kushnir": "Kushnir, Michael",
  "Orville Kitson": "Kitson, Orville",
  "Raiton Betty": "Betty, Raiton",
  "Racquel Davidson": "Davidson, Racquel",
  "Richard Castelhano": "Castelhano, Richard",
  "Robert Kressman": "Kressman, Robert",
  "Robert Wuttke": "Wuttke, Robert",
  "Rodney Henriquez": "Henriquez, Rodney",
  "Sharrika Brent": "Brent, Sharrika",
  "Steve Dandridge (DPW)": "Dandridge, Steve (DPW)",
  "Steven Sexton": "Sexton, Steven",
  "Wendell Griffin": "Griffin, Wendell",
  "Willy Altema": "Altema, Willy"
}));
function filingName(name,language) {
 if(name.startsWith('#'))return language?'Agente sin identificar':'Unidentified Officer';
 if(filingNames.has(name))return filingNames.get(name).replace(/ #\d+$/,'');
 assert(!name.includes(' ')||/ #[0-9]+$/.test(name)||name==='Dandridge (DPW)', 'Check name order for '+name);
 return name.replace(/ #\d+$/,'');
}

// Filing names already use commas. Keep each surname and given name together.
export function officerList(names,es){
 if(names.length<2)return names[0]||'';
 const separator=names.some(n=>n.includes(','))?' · ':', ';
 return names.slice(0,-1).join(separator)+(es?' y ':' and ')+names.at(-1);
}

// The editorial list is explicit. Never infer a target from an alias, OCR hit,
// report signature, case prefix or link to a separate investigation.
export function headings(catalog,reviewed,corpus,key,release,notices){
 const {files,other,packets}=JSON.parse(readFileSync('heading-review.json'));
 const known=new Set(catalog.map(r=>r.id));
 const index={};
 const verifiedStaff=JSON.parse(readFileSync('case-personnel.json','utf8'));
 function item(ref,names,role,proof,notes,topics,responders){
  assert(names.length===new Set(names).size&&names.every(n=>n==='Det. Khi (?)'||/^[\p{L}\p{M} .’'#()0-9-]{2,52}$/u.test(n)&&!/[0-9]{5}/.test(n)),ref);
  const fallback={referral:['Complaint referred to the Westchester County District Attorney’s Office','Queja remitida a la Fiscalía del Condado de Westchester'],jurisdiction:['Agency unconfirmed','Agencia sin confirmar']};
  const staff=verifiedStaff[ref]||[];
  const titles=[0,1].map(i=>{
   if(role==='unknown'||role==='badge'){
    assert(topics?.length===2,ref);
    if(role==='badge')assert(names.length&&names.every(n=>/^#\d+$/.test(n)),ref);
    return i?'Agente sin identificar':'Unidentified Officer';
   }
   if(role==='response'){
    // A response can identify staff without naming a complaint subject.
    assert(!names.length&&responders?.length&&new Set(responders).size===responders.length,ref);
    assert(responders.every(n=>staff.some(([name,kind])=>kind==='involved'&&name===n)),ref);
    assert(topics?.length===2&&topics.every(t=>t.trim()),ref);
    return topics[i];
   }
   if(role==='agency'){
    const involved=staff.filter(([,role])=>role==='involved').map(([name])=>filingName(name,i));
    assert(involved.length,ref);
    return (i?'Agentes que intervinieron':'Officers involved')+' · '+officerList(involved,i);
   }
   if(ref==='CC-2026-036')return 'Detective Mitchell';
   if(ref==='CC-2026-051')return officerList(names,i);
   return officerList(names.map(n=>filingName(n,i)),i)||(topics||fallback[role])[i];
  });
  for(const [name,kind,page] of staff){
   assert(/^[\p{L}\p{M} .’'#()0-9-]{2,60}$/u.test(name)&&!/[0-9]{5}/.test(name),ref);
   assert(['involved','review','subject'].includes(kind)&&Number.isInteger(page)&&page>0&&page<=882,ref);
  }
  const aliases=ref==='CC-2026-006'?['Steven Dandridge']:null;
  // Keep verified responders searchable by surname without naming them as subjects.
  const listedNames=role==='response'?responders:role==='agency'?staff.filter(([,kind])=>kind==='involved').map(([name])=>name):null;
  return {ref,names,role,proof,titles,staff,...listedNames&&{listedNames},...aliases&&{aliases},...topics&&{topics},...notes&&{notes}};
 }
 for(const [id,r] of Object.entries(files)){
  assert(known.has(id)&&!other[id]&&r.names.length&&r.proof.length,id);
  for(const [source,page,anchor] of r.proof){
   const p=corpus.get(source)?.find(p=>p.page===page&&p.text&&!p.retrieval_only&&!p.do_not_train);
   assert(p&&anchor.length>=20&&key(p.text).includes(anchor),id+' p.'+page);
  }
  index[id]=item(r.ref,r.names,r.role,r.proof.map(([k,p])=>[k,p]),r.note);
 }
 for(const [k,v] of Object.entries(other))assert(known.has(k)&&v.reason&&(!v.parent||files[v.parent]),k);
 for(const r of reviewed)assert(files[r.primary[0]]?.ref===r.ref || other[r.primary[0]]?.reason,r.ref);
 for(const r of notices)index[r.ref]=item(r.ref,r.names,'notice',[[r.url,1]],r.note);
 assert.equal(Object.keys(packets).length,release.rows.length);
 for(const {id,ref} of release.rows){
  const r=packets[id];
  assert(r.pages.length&&r.pages.every(n=>Number.isInteger(n)&&n>0&&n<=882),ref);
  index[ref]=item(ref,r.names,r.role,r.pages.map(p=>[null,p]),r.note,r.topics,r.responders);
 }
 for(const ref of Object.keys(verifiedStaff))assert(Object.values(index).some(x=>x.ref===ref),ref);
 const ids=Object.keys(files).sort();
 const related={};
 for(const [id,{parent}] of Object.entries(other))if(parent)(related[parent]??=[]).push(id);
 return {ids,index,related};
}
