// Accept only case questions and file requests whose remaining words can
// describe a record. Never take names or numbers from an assistant reply.
const recordFileWords=new Set(('can could would may i you please show me let see link open give get read have need want where is find locate for to original actual source file document pdf record copy that this case complaint report of the first second one from in it view download '+
 'por favor el la del de copia ese esa esta este aquel aquella queja caso expediente documento archivo original pdf origen fuente primera primer primero segundo segunda puedes puede podrias enlazar compartir puedo consultar muestrame muestra abrir abre donde localizar necesito quiero ver busco leer dame enlace al para descargar').split(' '));
const recordQuestionWords=new Set(('what how which did was is does the a an person review reviewers investigation inquiry file report say about conclude outcome incident led to allegation allegations behind conduct alleged reported recorded documented result finding findings appear on in for of complaint case reporting disposition decision resolved end finish happen happened concluded final penalty punishment actually really imposed any recommendation disciplinary disciplined prove officer can could you tell me show summarize please do have numbered complainant allegation allege describe turn out action discipline order confirmed if there proof that punished '+
 'dime para expediente alegaciones cuentame puedes podrias resumir resume muestra numero trata alega conclusion conclusiones quedo documentada tienes con medida orden indica documenta confirmo confirmada definitiva hay pruebas castigo '+
 'que cual como es fue la el se en de del los las una un alegacion denuncia termino finalizo concluyo revision investigacion conducta denuncio dice documento sobre resultado incidente motivo consta registro reporto aparece conclusiones hay concluyeron revisores alego decision persona figura afirmo queja resolucion resolvio determinacion caso demuestra sanciono a algun agente impuso realmente alguna sancion recomendacion disciplinaria final').split(' '));

// Follow-ups can change the requested field without changing the case.
// Allow only record vocabulary and an immediately preceding single number.
const recordSourceWords=new Set([...recordFileWords,...(
 'bring up check discussed just we share paperwork pages scan scanned same matter '+
 'anterior comparte concreto ensena ensenas escaneado escaneo mismo misma mostrar quisiera revisar asunto'
).split(' ')]);
const recordFieldWords=new Set([...recordQuestionWords,...(
 'this that same original matter instance source record records indicate clarify i see accusation explain '+
 'este ese esta esa mismo misma original asunto consta aclarar informe dictamen documentado registrada muestras muestrame decia acusacion denunciada denunciado describes era explicame explicar hecho inicial'
).split(' ')]);
function recordFollowField(q){
 if(!q.split(' ').every(w=>recordFieldWords.has(w)))return '';
 const outcome=/\b(?:outcome|finding|result|disposition|decision|dictamen|resultado|resolucion|conclusion)\b/.test(q);
 const allegation=/\b(?:accusation|allegation|conduct|incident|alegacion|acusacion|conducta|hecho|incidente)\b/.test(q);
 if(outcome&&allegation)return '';
 if(outcome)return 'result';
 if(allegation||/\b(?:what was|explain|describe|summarize) the (?:original )?complaint\b|\b(?:explicame|resumir|cual fue|describes?|explicar) la queja\b/.test(q))return 'what';
 return '';
}

function recordReplies(questions,es){
 const q=roomClean(questions.at(-1)),say=(a,b)=>es?b:a;
 const ordinaryFile=/\b(?:original|files?|document|pdf|record|archivo|documento|expediente)\b/.test(q)&&q.split(' ').every(w=>recordFileWords.has(w));
 const field=questions.length>1&&!ordinaryFile?recordFollowField(q):'';
 const files=ordinaryFile||(!field&&/\b(?:source|file|record|pdf|paperwork|document|scan|archivo|documento|escaneo|expediente)\b/.test(q)&&q.split(' ').every(w=>recordSourceWords.has(w)));
 const text=questions.at(files||field?-2:-1);
 if(!text)return '';
 const refs=followRefs(text);
 if(refs.length===2){
  if(field||files&&!ordinaryFile)return '';
  // Let the regular comparison route handle other grammar and shorthand.
  const normalized=roomClean(text).replace(/\bwere\b/g,'are').replace(/\bfueron\b/g,'son');
  if(!files&&!/\b(?:were|fueron)\b/.test(q))return '';
  const pair=comparisonPair(normalized);
  if(!pair||pair.unclear)return '';
  if(!files)return comparePairReply(pair,es,false);
  const first=/\b(?:first|primer[ao]?)\b/.test(q),second=/\b(?:second|segund[ao])\b/.test(q);
  if(first===second)return say('Which file would you like, the first or the second?','¿Qué archivo desea, el primero o el segundo?');
  return comparePairReply(pair,es,true,second?1:0);
 }
 if(refs.length!==1||files&&/\b(?:first|second|primer[ao]?|segund[ao])\b/.test(q))return '';
 const [{raw,key}]=refs;
 const rest=roomClean(text.replace(raw,' '));
 if(rest&&!rest.split(' ').every(w=>recordQuestionWords.has(w)))return '';
 const discipline=!files&&!field&&/\b(?:disciplined|discipline|disciplinary|punished|castigo|penalty|punishment|sanciono|sancion|disciplinaria)\b/.test(rest);
 const result=field==='result'||/\b(?:how did (?:the )?(?:review|investigation|inquiry|case) (?:end|finish|conclude|turn out)|como (?:termino|finalizo|concluyo) (?:(?:el|la) )?(?:revision|investigacion|caso)|(?:outcome|result|decision) (?:is|was) on file|cual (?:es|fue) (?:la resolucion|el resultado de la queja))\b/.test(rest);
 const allegation=field==='what'||!field&&/\b(?:describe (?:the )?incident|describe (?:el )?incidente|(?:what|which) conduct was (?:reported|alleged)|que conducta se alego)\b/.test(rest);
 if(!files&&!discipline&&!result&&!allegation)return '';

 let record,provisional=false;
 if(/^cc\b/i.test(key)){
  const row=researchData.rows.find(r=>followRefs(r.ref)[0]?.key===key);
  if(!row||!files&&discipline&&!row.provisional)return '';
  // A bare notice number has its own detailed form / review / final decision reply.
  if(field&&!rest&&noticeRows.some(n=>n.ref===row.ref))return '';
  provisional=row.provisional;
  record=pairedRecord(row.ref,es);
 }else{
  const matches=summaryFiles.filter(e=>e.b.refs.some(r=>followRefs(r)[0]?.key===key));
  if(matches.length!==1||matches[0].b.refs.length!==1)return '';
  const [e]=matches;
  // A personnel order can document a penalty. A proposed penalty cannot.
  if(discipline&&!/\b(?:personnel order|final order|disciplinary order)\b/i.test(e.b.result[0]))return '';
  record={ref:e.b.refs[0],what:e.b.what[+es],result:e.b.result[+es],links:summaryEvidence(e,es)};
 }
 if(!record)return '';
 const title=files?say('Original file','Archivo original'):allegation?say('Allegation','Alegación'):say('Recorded result','Resultado documentado');
 const lines=['**'+record.ref+'** · '+title];
 if(!files){
  if(discipline&&provisional)lines.push(say('A recommendation alone does not confirm that a penalty was imposed.','Una recomendación por sí sola no confirma que se haya impuesto una sanción.'));
  lines.push(allegation?record.what:record.result);
 }
 return answerWithReferences(es,lines.join('\n\n'),'- '+record.links);
}
