// Public library totals and the older compiled roster have different scopes.
const countWords=new Set(('a an the of in on at this that our your my all are is how many much do does have has there '+
 'what count counts total number tell me show give and or for from to by as included contain holds across listed referred reference references identify identifies identified naming did being been out per referenced documented different investigations occur available currently '+
 'can you we their they list archive collection dataset database catalog catalogue library records record unique distinct original source '+
 'pdf pdfs files file pages page documents document published searchable text search ocr readable machine scanned '+
 'unreadable accepted need needs require requires requiring visual review flagged transcript transcripts with without '+
 'roster compiled entries subject subjects officers officer names named name mention mentions mentioned times appear '+
 'appears recorded cases case complaints complaint public mount vernon mvpd police').split(' '));
const comma=n=>n.toLocaleString('en-US');
const countIntent=q=>/\b(how many|number of|total|counts?(?!\s+as\b)|how often|how much of)\b/i.test(q);
// Only unqualified questions about complaint coverage can use these reference counts.
// Never convert a filename, an allegation or an identifier into a resolved complaint.
const coverageWords=new Set(('archie hi hey hello please could would can tell show give me us you how many much what s is the a an any number count counts total of all in on at from for do does this that '+
 'there here are have has contain contains hold holds list lists currently available posted included got get online database catalog archive site website public library collection records files your our vernon watch vernonwatch mount mvpd police department civilian citizen citizens complaints complaint overall altogether now reported filed recorded stored present submitted documented file data system received collected separate distinct unique '+
 'hola por favor dime puede decirme cuantas cuantos que hay numero de del las los el la en un una este esta su tu tienen tiene tienes contiene contienen incluye incluidas registradas queja quejas civiles ciudadanas denuncias archivo catalogo sitio web biblioteca coleccion registros aqui disponibles presentadas actualmente cuentan policia municipal distintas separadas').split(' '));
function complaintCoverage(input,es){
 const q=roomClean(input).replace(/\b(?:complants?|complaints?|compaints?|complanits?|complaines?|complaites?|complainsts?)\b/g,'complaints')
  .replace(/\b(?:contiain|contian|conatin|contan|containe|contatin|contaiin|contianed)\b/g,'contain').replace(/\bhowmany\b/g,'how many');
 if(!/\b(?:complaints|quejas?|denuncias)\b/.test(q)||!/\b(?:how many|number of|count|total|cuantas|cuantos|numero de)\b/.test(q))return '';
 if(!q.split(' ').every(w=>coverageWords.has(w)))return '';
 const files=library.filter(doc=>doc.cases.some(c=>c.startsWith('cc ')));
 const refs=new Set(files.flatMap(doc=>doc.cases.filter(c=>c.startsWith('cc '))));
 if(es)return 'Encontré **'+refs.size+' números de caso distintos con el prefijo CC** en '+files.length+' archivos PDF. Al revisar las páginas encontré '+comparisonRefs.length+' referencias distintas a quejas ciudadanas. Ambos grupos se superponen. No puedo confirmar el total de quejas ciudadanas. Algunos expedientes usan otros códigos y una queja puede aparecer en varios documentos.\n\n'+archiveTotals(true)+'\n\n'+packetShort(true);
 return 'I found **'+refs.size+' distinct case numbers labeled CC** across '+files.length+' PDFs. The page review found '+comparisonRefs.length+' distinct civilian complaint references, including some missing from file labels. These groups overlap. The total number of civilian complaints is still unknown. Some files use other codes, and one complaint can appear in several files.\n\n'+archiveTotals(false)+'\n\n'+packetShort(false);
}
// Resolve collection-wide totals before the question can be interpreted as
// a filename, a complaint count or a reference to the previous conversation.
const sizeWords=new Set(('archie please can could you tell me give show verify confirm what which is s are there do does have has contain contains consist consists hold holds list lists know exist exists found stored online right now live how many much big large number of in across on for at from this that the here your our all full entire whole total totals overall altogether combined together currently available now current count counts size and both archive collection collections catalog catalogue dataset database site website vernon watch library files records entries documents pdfs pdf pages original source public published police mount mvpd searchable '+
 'por favor me puedes puede decir decirme mostrar confirmar verificar dime dame cuantos cuantas cual que es hay en tiene tienen incluye contiene de del la los el las su tu esta este todo toda todos todas completo completa general total totales numero cantidad tamano existen en linea actual actualmente disponibles conjunto base datos biblioteca catalogo coleccion archivo archivos registros documentos expedientes entradas paginas originales publicos').split(' '));
function collectionSize(q,es){
 const subset=/\b(?:library|biblioteca)\b/.test(q);
 q=q.replace(/\bcomplaint library\b/,'library').replace(/\bbiblioteca de quejas\b/,'biblioteca')
  .replace(/\b(?:including(?: the)?|with(?: the)?|incluyendo|incluidos los|incluido el) 2026(?: packets| records| summaries| files| documentos| registros)?\b/,'').trim();
 if(/^(?:(?:what|which) (?:records|files|documents) are in (?:this|your|the)|what (?:s|is) in (?:this|your|the)|que (?:registros|documentos|archivos) hay en (?:el|la|esta|este)) (?:collection|archive|library|catalog(?:ue)?|database|catalogo|archivo|coleccion|biblioteca|base de datos)$/.test(q))return catalogOverview(es,true);
 if(!/\b(?:how many|how big|how large|counts?|totals?|number of|size|cuant[oa]s|numero|cantidad|tamano|totales)\b/.test(q)||
    !/\b(?:catalog(?:ue)?|database|collection|archive|library|dataset|records|documents|files|entries|pdfs?|pages|catalogo|base de datos|coleccion|biblioteca|archivos?|registros|documentos|expedientes|entradas|paginas)\b/.test(q)||
    !q.split(' ').every(w=>sizeWords.has(w)))return '';
 if(/\b(?:pages|paginas|searchable|original|originales)\b/.test(q))return catalogOverview(es,false);
 return collectionSummary(es,subset);
}
function collectionSummary(es,subset){
 const files=complaintFileIds.size,notices=noticeRows.length,packets=packetDB.rows.length-packetRoomRows.length;
 const count=files+notices+packets,base=es?'/es':'';
 const link=guideLink(es?'Biblioteca de quejas':'Complaint Library',base+'/library/?filter=all');
 const libraryLine=es?'La '+link+' tiene **'+count+' registros** ('+files+' PDF anteriores, '+notices+' avisos y '+packets+' expedientes de 2026).':'The '+link+' lists **'+count+' records** ('+files+' earlier PDFs, '+notices+' notices and '+packets+' packets from 2026).';
 const other=guideLink(es?'Sala de lectura':'Reading Room',base+'/records-room/department/');
 const extra=guideLink(es?'memorando común':'shared memo',packetDB.memo.url);
 const foot=es?'Consulte los demás archivos en la '+other+'. El '+extra+' se cuenta aparte.':'See the '+other+' for other files. The '+extra+' is separate.';
 const total=archiveTotals(es);
 // A count question gets the count, not the breakdown behind it.
 const earlier=stats.documents+notices,every=packetDB.rows.length,all=earlier+every;
 const whole=es?'El catálogo completo tiene **'+all+' registros**: '+earlier+' documentos anteriores y '+every+' expedientes de quejas de 2026.':'The whole catalog has **'+all+' records**: '+earlier+' earlier documents and '+every+' complaint files from 2026.';
 const shelf=es?'La '+link+' tiene **'+count+' registros** de quejas.':'The '+link+' lists **'+count+' complaint records**.';
 const rest=es?'Los demás documentos están en la '+other+'.':'The other files are in the '+other+'.';
 return (subset?[shelf,whole]:[whole,shelf]).join(' ')+' '+rest;
}
function catalogOverview(es,overview){
 const description=es?'El archivo incluye quejas, investigaciones y documentos disciplinarios de la policía de Mount Vernon. ':'This archive covers Mount Vernon police complaints, investigations and disciplinary records. ';
 const details=es?'Los '+comma(stats.documents)+' PDF originales proceden de '+comma(stats.sourceFiles)+' referencias y suman '+comma(stats.pages)+' páginas. Se puede buscar texto en '+comma(stats.searchablePages)+' páginas. Las otras '+comma(stats.reviewPages)+' se pueden consultar en los PDF.':'The original PDFs come from '+comma(stats.sourceFiles)+' file references. Of '+comma(stats.pages)+' pages, '+comma(stats.searchablePages)+' are searchable and '+comma(stats.reviewPages)+' have no searchable transcript.';
 // "What records are in this collection?" is a simple question: say what the
 // records are, how many there are and where to browse them, and nothing else.
 if(overview){
  const packets=packetDB.rows.length,earlier=stats.documents+noticeRows.length,base=es?'/es':'';
  const library=guideLink(es?'Biblioteca de quejas':'Complaint Library',base+'/library/');
  const room=guideLink(es?'Sala de lectura':'Reading Room',base+'/records-room/department/');
  return es
   ?description.trim()+' Hay **'+(earlier+packets)+' registros** en total: '+earlier+' documentos anteriores y '+packets+' expedientes de quejas de 2026.\n\nPuede consultar las quejas en la '+library+' y los demás documentos del departamento en la '+room+'. Todavía estamos incorporando las quejas de 2025.'
   :description.trim()+' There are **'+(earlier+packets)+' records** in all: '+earlier+' earlier documents and '+packets+' complaint files from 2026.\n\nYou can browse the complaints in the '+library+' and the other department files in the '+room+'. We are still adding the 2025 complaints.';
 }
 return es
  ?'Los PDF originales suman **'+comma(stats.pages)+' páginas**. Se puede buscar texto en '+comma(stats.searchablePages)+' de ellas, y las otras '+comma(stats.reviewPages)+' se pueden leer en los PDF.'
  :'The original PDFs have **'+comma(stats.pages)+' pages**. '+comma(stats.searchablePages)+' of them have searchable text, and the other '+comma(stats.reviewPages)+' can be read in the PDFs.';
}
function catalogAnswer(ctx){
 const q=ctx.q.toLowerCase().replace(/\bcomplaint library\b/g,'library'),words=tokens(q);
 const overview=/^(?:(?:what|which) (?:records|files|documents) are in (?:this|the) (?:collection|archive|library)|what is in (?:this|the) (?:collection|archive|library))[?.! ]*$/.test(q);
 if(!overview&&!countIntent(q))return '';
 const refuse='I can’t verify that total from the catalog. One complaint may span several files, and a text match alone cannot establish a finding. [Search the library](/library/).';
 const normalized=' '+words.join(' ')+' ';
 const named=roster.names.filter(p=>{
  const parts=p.name.split(/\s+/);
  const forward=tokens(p.name),reverse=tokens([parts.at(-1),...parts.slice(0,-1)].join(' '));
  return [forward,reverse].some(form=>normalized.includes(' '+form.join(' ')+' ')) &&
   words.every(w=>countWords.has(w)||forward.includes(w));
 });
 const residual=words.filter(w=>!countWords.has(w));
 const rosterNote='The earlier roster used '+comma(roster.transcripts)+' transcripts. Its counts can differ from the current library. A subject designation alone establishes no finding.';
 if(named.length){
  const p=named[0];
  if(named.length!==1||
   !/\b(subjects?|mentions?|mentioned|roster|naming|name|named|referenced|appear|appears)\b/.test(q)||/\b(complaints?|pages?|without)\b/.test(q))return refuse;
  const [docs,cases,mentions]=p.counts;
  const examples=p.links.map(([id,page])=>({doc:library[byId.get(id)],page}));
  return 'The compiled roster lists **'+p.name+'** as a subject in **'+comma(docs)+' '+(docs===1?'document':'documents')+'** and **'+comma(cases)+' '+(cases===1?'case':'cases')+'**. It records **'+comma(mentions)+' '+(mentions===1?'mention':'mentions')+'** overall. '+rosterNote+'\n\nExample references from the roster\n\n'+links(examples);
 }
 if(residual.length){
  if(residual.length===1){
   const options=roster.names.filter(p=>tokens(p.name).at(-1)===residual[0]);
   if(options.length)return 'Please use a full name to avoid combining people. Matching full names in the subject roster include '+options.slice(0,6).map(p=>p.name).join(', ')+'. '+rosterNote;
  }
  return refuse;
 }
 if(/\b(complaints?|investigations?)\b/.test(q))return refuse;
 if(/\b(roster|officers?)\b/.test(q)){
  if(/\b(complaints?|cases?|documents?|files?|pages?|mentions?|without)\b/.test(q))return refuse;
  return 'The name index lists about **'+comma(roster.entries)+' names**, and **'+comma(roster.subjects)+'** of them appear as the subject of a complaint. Some entries give only a surname, so the exact number of people is uncertain.\n\n[Name index](/database/?view=people)';
 }
 if(!/\b(pages?|records?|documents?|files?|pdfs?|collection|library|archive|catalog(?:ue)?|dataset|transcripts?)\b/.test(q))return refuse;
 return catalogOverview(false,overview);
}
// Topic discovery returns literal page matches with explicit descriptions of the scope.
const discoveryRules=[
 {request:/^(?:(?:officers?|someone|a person|someone being|being) )?(?:struck|striking|punched|punching)(?: (?:or|and) (?:struck|striking|punched|punching))?(?: (?:someone|people|a person|by (?:an )?officer))?$/,label:'“struck”, “striking”, “punched” or “punching”',evidence:/\b(?:struck|striking|punched|punching)\b/i,limit:' A match can describe an allegation, a denial or an unrelated event. Check who did what on each page.'},
 {request:/^(?:use of force|force use)$/,label:'“use of force”',evidence:/\buse of force\b/i},
 {request:/^(?:use of (?:a )?)?tasers?$/,label:'“Taser” or “Tasers”',evidence:/\btasers?\b/i},
 {request:/^(?:(?:vehicle|vehicular|car) )?pursuits?$/,label:'“pursuit” or “pursuits”',evidence:/\bpursuits?\b/i},
 {request:/^search(?:es|ing)? (?:of )?(?:homes?|houses?|people|persons?)(?: (?:or|and) (?:people|persons?|homes?|houses?))?$/,label:'a search term near a reference to a home, person or pocket',evidence:/\bsearch(?:es|ed|ing)?\b.{0,70}\b(?:home|house|apartment|person|residence|pocket|individual|body)\b/i},
 {request:/^(?:racial bias|racism|racial discrimination)$/,label:'“racial”, “racism” or “bias”',evidence:/\b(?:racial|racism|bias)\b/i},
 {request:/^(?:(?:mount vernon )?fire department|mvfd)$/,label:'“MVFD” or “fire department”',evidence:/\b(?:mvfd|fire dept|fire department)\b/i,limit:' The initials alone do not confirm the identity of an agency.'},
 {request:/^(?:(?:unlawful |illegal |improper )?(?:strip|body cavity|cavity) search(?:es|ed|ing)?)$/,label:'“strip search” or “cavity search”',evidence:/\b(?:strip[- ]?search\w*|body[- ]?cavity|cavity search\w*)\b/i},
 {request:/^excessive force$/,label:'“excessive force”',evidence:/\bexcessive force\b/i},
 {request:/^(?:pepper spray|oc spray|mace)$/,label:'“pepper spray” or “OC spray”',evidence:/\b(?:pepper[- ]?spray|oc spray|oleoresin)\b/i},
 {request:/^(?:chokeholds?|choke holds?|neck restraints?)$/,label:'“chokehold” or “neck restraint”',evidence:/\b(?:chokehold\w*|choke hold\w*|neck restraint\w*)\b/i},
 {request:/^false arrests?$/,label:'“false arrest”',evidence:/\bfalse arrest\w*\b/i},
 // Index only words actually present on each scanned page. Translated and
 // colloquial requests must not turn a mention into an attributed act.
 {request:/^(?:(?:traffic|vehicle|car) stops?|(?:car|vehicle|driver|motorist) (?:being |was )?pulled over|pulling (?:cars|vehicles|drivers) over)$/,label:'traffic stops or vehicles being pulled over',evidence:/\b(?:(?:traffic|vehicle) stops?|pulled over|stopped (?:a|the|my) (?:vehicle|car))\b/i},
 {request:/^(?:bwc|body ?cams?|body(?: worn)? cameras?|body ?cam footage|wearable cameras?)$/,label:'“BWC”, “body camera” or “body-worn”',evidence:/\b(?:bwc\w*|body[ -](?:worn|cam)\w*)/i},
 {request:/^(?:hand ?cuffs?|handcuffing|handcuffed|cuffs?)$/,label:'mentions of handcuffs or cuffing',evidence:/\b(?:hand)?cuff(?:s|ed|ing)?\b/i},
 {request:/^(?:(?:police|vehicle|high speed|car) )?chases?$/,label:'mentions of a chase or pursuit',evidence:/\b(?:pursuits?|chas(?:e|ed|ing))\b/i},
 {request:/^(?:(?:police |an? )?officers? )?(?:(?:using|used|fired|deploying) (?:a )?)?(?:stun guns?|electroshock weapons?|conducted electrical weapons?)$/,label:'“Taser”, “stun gun” or “conducted electrical”',evidence:/\b(?:tasers?|stun gun|conducted electrical)\b/i},
 {request:/^(?:(?:police )?officers? )?(?:hit(?:ting)?|slapp(?:ed|ing)|punch(?:ing|ed)?|striking|struck) (?:a person|a civilian|someone|people|civilians?)$/,label:'mentions of a strike, punch, hit or slap',evidence:/\b(?:struck|punched|hit|punching|striking|slapped)\b/i,limit:' The match does not establish who acted.'},
 {request:/^(?:home|residential|house|apartment) search(?:es)?$/,label:'references to searches near mentions of a home',evidence:/\bsearch(?:es|ed|ing)?\b.{0,75}\b(?:home|apartment|residence|house)\b|\b(?:home|apartment|residence|house)\b.{0,75}\bsearch(?:es|ed|ing)?\b/i},
 {request:/^(?:vehicle|car) search(?:es)?$/,label:'references to searches near mentions of a vehicle',evidence:/\bsearch(?:es|ed|ing)?\b.{0,70}\b(?:car|vehicle|trunk)\b|\b(?:car|vehicle|trunk)\b.{0,70}\bsearch(?:es|ed|ing)?\b/i}
];
// Translate complete topic phrases only. A name, year, page or other qualifier
// left in the request must survive routing to the scoped record search.
const archiveSpanishTopics=[
 [/^uso de (?:la )?fuerza$/,'use of force'],
 [/^(?:registros?|cacheos?) (?:al desnudo|de cavidades)$/,'strip searches'],
 [/^(?:llaves? al cuello|estrangulamientos?)$/,'chokeholds'],
 [/^(?:pistolas? )?tasers?$/,'taser'],
 [/^persecucion(?:es)?(?: vehiculares?| de (?:un |los )?(?:vehiculos?|autos?|coches?))$/,'vehicle pursuits'],
 [/^persecucion(?:es)?(?: policial(?:es)?)?$/,'police chase'],
 [/^(?:prejuicio racial|sesgo racial|racismo|discriminacion (?:racial|por (?:motivos de )?raza))$/,'racial bias'],
 [/^(?:registros?|allanamientos?) de (?:casas|viviendas|domicilios) (?:o|y) personas$/,'searches of homes or people'],
 [/^(?:registros? (?:domiciliarios?|de (?:casas?|viviendas?|domicilios?))|allanamientos?)$/,'home search'],
 [/^registros? (?:vehiculares?|de (?:vehiculos?|coches?|autos?))$/,'vehicle searches'],
 [/^(?:(?:agentes?|policias?) (?:que )?)?(?:dieron (?:un )?|dio (?:un )?)?punetazos?(?: a (?:personas|alguien|un civil))?$/,'punching'],
 [/^(?:(?:agentes?|policias?) (?:que )?)?(?:golpearon|golpeando|golpes)(?: a (?:personas|alguien|un civil))?$/,'hitting people'],
 [/^(?:paradas? de (?:trafico|transito)|(?:vehiculo|auto|coche) detenido por la policia|controles? de transito)$/,'traffic stops'],
 [/^(?:camaras? (?:corporal(?:es)?|de cuerpo)|grabaciones de camaras corporales)$/,'body cameras'],
 [/^(?:(?:agentes?|policias?) (?:que )?(?:uso|usaron|utilizo|utilizaron) (?:un |una )?)?(?:armas?|pistolas?) electricas?$/,'stun gun'],
 [/^(?:esposas(?: policial(?:es)?)?|esposaron|esposamiento)$/,'handcuffs'],
 [/^(?:uso de )?fuerza excesiva$/,'excessive force'],
 [/^(?:gas pimienta|aerosol de pimienta)$/,'pepper spray'],
 [/^arrestos? falsos?$/,'false arrest'],
 [/^departamento de bomberos$/,'fire department']
];
function archiveTopicPhrase(question){
 const clean=tokens(question).join(' ');
 const en=clean.match(/^(?:please )?(?:(?:can|could|would) you )?(?:what|which|find|show|list|search for|are there|is there|how many|identify|display|locate|(?:may|can|could) i (?:see|read|view|have|get))(?: me)? (?:the |any |a |an )?(?:records?|complaints?|reports?|documents?|files?|cases?|pdfs?) (?:that |which |are |is )?(?:mentions?|mentioning|refers? to|referring to|contains? mentions? of|about|on|with|involving|related to|describes?|describing|involves?|covers?|includes?|contains?|discuss(?:es)?|concerning) (?:the (?:topic|subject) of )?(?:a |an |the )?(.+)$/);
 const es=clean.match(/^(?:(?:en )?que |cual(?:es)? |cuantos |cuantas |enumera |enumerar |lista |listar |localiza |identifica |busca |buscar |muestra |muestrame |dame |hay |(?:puedo|quisiera|quiero) (?:consultar|ver|leer) )?(?:(?:el|la|los|las|un|una) )?(?:documentos?|registros?|casos?|expedientes?|quejas?|archivos?|informes?|denuncias?|pdfs?) (?:que )?(?:sobre|mencion[ae]n?|incluy[ae]n?|describ[ae]n?|se refieren? al?|hace(?:n)? (?:referencia al?|mencion del?)|contienen?|hablan? de|relacionad[ao]s? con|con|se menciona) (?:el tema de )?(?:el |la |los |las |una |un )?(.+)$/);
 return en?.[1]||es?.[1];
}
function archiveTopicIndex(phrase){
 const label=archiveSpanishTopics.find(([rule])=>rule.test(phrase))?.[1]||phrase;
 if(!label)return -1;
 if(/^discrimination (?:based on|because of|on the basis of) race$/.test(label))return 5;
 return discoveryRules.findIndex(t=>t.request.test(label));
}
function explicitArchiveTopic(question){
 return archiveTopicIndex(archiveTopicPhrase(question));
}
function topicRequest(q){
 const clean=tokens(q).join(' ');
 // Topic counts do not identify a person. Never discard an additional name,
 // case reference or other restriction to produce broad, suggestive links.
 const hasScope=/\b(?:records?|documents?|reports?|files?|cases?|complaints?|pdfs?|expedientes?|archivos?|informes?|quejas?|documentos?|registros?|casos?|denuncias?)\b/.test(clean);
 if(!hasScope)return {index:-1};
 const scoped=clean.match(/ (?:in|for|from|en|del|de) (?:case |complaint |el caso |la queja )?((?:cc|ia|uof|93) \d{4} \d{1,6}[a-z]?)$/);
 if(scoped&&explicitArchiveTopic(clean.slice(0,scoped.index))>=0)
  return {index:-1,ref:scoped[1].toUpperCase().replaceAll(' ','-')};
 // Accept the file year in any of its usual positions without removing
 // embedded case IDs, numbers in names, two years, or other qualifiers.
 const y=clean.match(/ (?:in|from|during|for|en|de|del|durante|para) (?:the year |el ano )?(\d{4})$/)||
  clean.match(/^(?:in|from|during|for|en|del|durante|para) (?:the year |el ano )?(\d{4}) /)||
  clean.match(/ (\d{4})(?= (?:records?|documents?|reports?|files?|cases?|complaints?|pdfs?) )/)||
  clean.match(/ (?:in|from|during|for|en|de|del|durante|para) (?:the year |el ano )?(\d{4})(?= (?:that|which|about|mentions?|mentioning|includes?|involving|refers? to|contains?|describes?|discuss(?:es)?|que|sobre|mencion[ae]n?|incluyen?|describen?|se refieren? al?|hacen? (?:referencia al?|mencion del?)|hablan? de|con) )/);
 const topic=y?clean.replace(y[0],'').trim():clean;
 const phrase=archiveTopicPhrase(topic);
 const index=archiveTopicIndex(phrase);
 if(index>=0)return {index,archiveYear:y?.[1]};
 if(phrase){
  const parts=phrase.split(/ (?:and|y|with|con) /);
  if(parts.length===2){
   const indices=parts.map(part=>archiveTopicIndex(part.replace(/^(?:a|an|the|un|una|el|la|los|las) /,'')));
   if(indices.every(i=>i>=0))return {index:indices[0],indices:[...new Set(indices)],archiveYear:y?.[1]};
  }
 }
 const person=/\b(?:officer|detective|sergeant|agente|oficial|sargento) (?:named |llamad[oa] )?[a-z]+\b/.test(topic);
 const related=/\b(?:mentions?|mentioning|includes?|involving|mencion[ae]n?|incluyen?|describen?|involucran?|about|sobre|hablan? de|mencion de)\b/.test(topic);
 const restricted=[...topic.matchAll(/ (?:involving|in|by|against|and|with|from|during|for|por|contra|de|en|y|con|del|durante|para) /g)].some(m=>explicitArchiveTopic(topic.slice(0,m.index))>=0);
 const mixed=person&&/\b(?:force|fuerza|searches|registros|traffic stops?|paradas|chases?|cameras?|camaras?|racial|pursuits?|handcuffs?|tasers?|esposas|stun guns?|pepper spray|punched|struck|hitting)\b/.test(topic);
 return {index:-1,ambiguous:related&&(mixed||restricted)&&!caseReferences(q).length};
}
function topicFor(q){
 const clean=tokens(q).join(' ');
 if(/\b(?:complaints?|cases?|records?|files?)\b/.test(clean)&&/\b(?:because of (?:their |his |her |my )?race|racial(?:ly)? profil\w*|stopped (?:for|because of) (?:their |his |her |my )?race|discriminat\w*.*race)\b/.test(clean))return 5;
 if(/\b(?:quejas?|casos?|registros?|archivos?|denuncias?)\b/.test(clean)&&/\b(?:por su raza|perfil racial|discriminacion racial)\b/.test(clean))return 5;
 if(/^(?:find|which|what|show|list) (?:complaints|files|records|documents)\b/.test(clean)&&/\b(?:struck|punched|punching|striking)\b/.test(clean)&&clean.split(' ').every(w=>/^(find|which|what|show|list|complaints|files|records|documents|mention|allege|alleging|that|the|an|a|about|someone|person|someone|people|individual|officer|officers|police|civilian|being|by|where|was|either|struck|punched|or|and|striking|punching|involving|of|say|saying|complainant)$/.test(w)))return 0;
 const match=clean.match(/^(?:please )?(?:(?:what|which|find|show|list|search for|are there)(?: me| any)? (?:the |any )?(?:records|complaints|reports|documents|files|cases|pdfs) (?:that |are )?(?:mention|mentioning|refer to|about|on|involving|related to|describe|describing|involve|cover|include|contain)|(?:records|complaints|reports|documents|files|cases|pdfs) (?:about|on|involving|mentioning)) (?:a |an |the )?(.+)$/);
 if(match)return discoveryRules.findIndex(t=>t.request.test(match[1]));
 const bare=clean.replace(/^(?:mvpd|mount vernon(?: police)?|police) /,'');
 for(const idx of [7,8,9,10,11]){
  if(discoveryRules[idx].request.test(bare))return idx;
 }
 if(discoveryRules[5].request.test(bare))return 5;
 return -1;
}
// The English topic labels describe the literal terms in the OCR. Include
// the corresponding search topic in Spanish as well, especially on follow-ups.
const archiveTopicLabelsEs=['golpes o puñetazos','uso de la fuerza','Taser','persecuciones','registros de viviendas o personas','sesgo racial','bomberos','registros corporales sin ropa o de cavidades','fuerza excesiva','gas pimienta','llaves al cuello','arrestos falsos','paradas de tráfico','cámaras corporales','esposas','persecuciones','armas eléctricas','golpes','registros de viviendas','registros de vehículos'];
function topicDescription(indices,es){
 const labels=indices.map(i=>es?archiveTopicLabelsEs[i]:discoveryRules[i].label);
 return indices.length===1?labels[0]:labels.join(es?' y ':' and ')+(es?' en la misma página':' on the same page');
}
async function discover(ctx,env,index){
 const indices=ctx.indices||[index],description=topicDescription(indices,ctx.es);
 const rule=discoveryRules[index];
 // A multi-topic match requires every phrase on a single page. Sharing
 // a PDF does not imply they describe the same incident or even case.
 const filters=indices.slice(1).map(i=>new Set(topicPages[i]));
 const codes=topicPages[index]?.filter(code=>{
  if(!filters.every(set=>set.has(code)))return false;
  if(!ctx.archiveYear)return true;
  const refs=library[code>>8]?.cases||[];
  return refs.length&&refs.every(ref=>ref.split(' ')[1]===ctx.archiveYear);
 });
 if(!codes?.length)return null;
 const byDoc=new Map();
 for(const code of codes){
  const docIdx=code>>8;
  let pages=byDoc.get(docIdx);
  if(!pages){pages=[];byDoc.set(docIdx,pages)}
  pages.push(code&255);
 }
 // Rank reviewed/numbered files with the most topic matches first without waiting on AI Search.
 const ranked=[...byDoc.entries()].sort((a,b)=>{
  const aReviewed=libraryBasics.records[library[a[0]].id]?.refs?.length?1:0;
  const bReviewed=libraryBasics.records[library[b[0]].id]?.refs?.length?1:0;
  return (bReviewed-aReviewed)||(b[1].length-a[1].length);
 });
 const selected=ranked.slice(0,5).map(([docIdx,pages])=>({doc:library[docIdx],page:pages[0]}));
 const docs=byDoc.size;
 const yearNote=ctx.archiveYear?' Only PDFs with case numbers from '+ctx.archiveYear+' alone are included. A file year does not establish an incident date.':'';
 if(ctx.es)return {search:'library',text:'Encontré **'+comma(codes.length)+' '+(codes.length===1?'página':'páginas')+' en '+comma(docs)+' PDF** que '+(codes.length===1?'coincide':'coinciden')+' con la búsqueda de '+description+'.'+
  (ctx.archiveYear?' Solo se incluyen PDF con números de expediente de '+ctx.archiveYear+' exclusivamente. El año del expediente no confirma la fecha del incidente.':'')+
  ' El texto puede incluir una negación. Una coincidencia o una alegación no demuestra una infracción. Compruebe el contexto en el original.\n\n'+spanishSources(links(selected))};
 return {search:'library',text:'The library has **'+comma(codes.length)+(codes.length===1?' matching page in ':' matching pages in ')+comma(docs)+(docs===1?' PDF** for ':' PDFs** for ')+description+'. These are text matches in the '+comma(stats.searchablePages)+' library transcripts. Each PDF may cover multiple topics.'+(rule.limit||'')+yearNote+' The text may describe a denial. An allegation alone establishes no finding, and a recommendation does not establish discipline.\n\n'+links(selected)};
}
export {discoveryRules};
