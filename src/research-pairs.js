// Two valid references anchor a comparison. Only contiguous file requests
// can carry its order forward. A new reference, name or topic ends the chain.
// Extend the single-file and comparison vocabularies, without broadening
// the accepted grammar for a standalone case or introducing arbitrary names.
const pairRequestTerms=new Set(('share bring up check look at again also now just only then here there records paperwork pages scans scan copies latter former ones complaints cases packet '+
     'quisiera revisar ensena ensename ensenas mostrar comparte mandar envia podria estan hallar encontrar escaneo escaneos escaneado escaneada escaneados escaneadas paginas copias tambien ahora otra vez solo un una').split(' '));
function researchPairs(questions,es){
 const parse=text=>{
  if(!/20\d\d|0?23[a-d]/i.test(text))return;
  // Normalize tense, then reuse the existing restricted comparison grammar.
  // Never strip names, unmatched suffixes, or arbitrary qualifier words.
  const q=roomClean(text).replace(/\b(?:was|were)\b/g,'are').replace(/\b(?:fue|fueron)\b/g,'son')
   .replace(/\balleged\b/g,'allegations').replace(/\b(?:alego|alegaron)\b/g,'alegaciones');
  const pair=comparisonPair(q);
  if(pair&&!pair.unclear)return pair;
 };
 const selection=q=>{
  const first=/\b(?:first|former|primer[ao]?)\b/.test(q);
  const second=/\b(?:second|latter|segund[ao])\b/.test(q);
  const both=/\b(?:both|two|ambos|ambas|dos)\b/.test(q);
  const plural=/\b(?:pdfs|documents|originals|sources|links|files|records|scans|documentos|originales|fuentes|enlaces|archivos|expedientes|escaneos)\b/.test(q);
  const file=compareFileWords.test(q)||/\b(?:paperwork|scans?|copies|records?|source pages|escaneos?|expedientes?|copias?)\b/.test(q);
  if(!file&&!/^(?:(?:the|el|la|and|y|now|ahora|just|only|solo|please) )*(?:first|second|former|latter|both|primer[ao]?|segund[ao]|ambos|ambas)(?: one| ones| please| por favor)?$/.test(q))return;
  if(!q.split(' ').every(w=>pairRequestTerms.has(w)||compareFollowWords.has(w)||recordFileWords.has(w)||compareFileWords.test(w)))return;
  if(first!==second)return both?'ask':first?'first':'second';
  if(first&&second)return /\b(?:and|y)\b/.test(q)?'both':'ask';
  return both||plural?'both':'ask';
 };
 const last=questions.at(-1),q=roomClean(last);
 const direct=parse(last);
 if(direct)return comparePairReply(direct,es,compareFileWords.test(q)&&!breakdownQuestion.test(q));
 const target=selection(q);
 if(!target)return '';
 for(let i=questions.length-2;i>=0;i--){
  const pair=parse(questions[i]);
  if(pair){
   if(target==='ask')return es?'¿Desea el PDF del primer expediente, del segundo o ambos?':'Do you want the first PDF, the second, or both?';
   return comparePairReply(pair,es,true,target==='both'?undefined:target==='first'?0:1);
  }
  if(!selection(roomClean(questions[i])))break;
 }
 return '';
}
