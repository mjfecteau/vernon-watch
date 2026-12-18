'use strict';
// Shared by the browser and the Worker. Match complete references atomically.
// Keep the MV marker when present: an alias must occur in a source label.
function caseReferences(input){
 const re=/\b(93|\d{2}(?=[‐‑–-])|CC|IA|UOF)[\s‐‑–-]+(\d{4})[\s‐‑–-]+(MV[\s‐‑–-]+)?(\d{1,6})\b/gi;
 return Array.from(input.matchAll(re),([raw,type,year,mv,serial])=>({
  raw,year,key:[type.toLowerCase(),year,...(mv?['mv']:[]),String(Number(serial))].join(' ')
 }));
}
function catalogCaseYear(id,asOf){
 const [ref]=caseReferences(id);
 return ref&&ref.raw===id&&Number(ref.year)>=1900&&Number(ref.year)<=asOf ? ref.year : '';
}
function matchesCaseKey(values,key){
 return values.some(value=>caseReferences(value.replaceAll('_',' ')).some(ref=>ref.key===key));
}

