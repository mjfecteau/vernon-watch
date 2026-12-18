// Build the rubric from the reviewed archive, independently of the answer generator.
// Entries in a dialogue share only the preceding live replies in that dialogue.
export function makeQuestions({records,notices,packets,subjects,briefs,library}){
  const scenarios=[];
  const step=(question,required=[],forbidden=[],pdf=false)=>({question,required,forbidden,pdf});
  const add=(area,id,es,steps,extra={})=>scenarios.push({area,id,es,steps,...extra});
  const single=(area,id,es,...args)=>add(area,id,es,[step(...args)]);
  const languages=(fn)=>{for(const es of [false,true])fn(es,es?'es':'en')};
  const rows=[...records,...notices], years=rows.map(d=>+d.ref.slice(3,7));
  const count=(n)=>new RegExp('\\b'+n+'\\s+(?:distin(?:ct|tas)|referencias?|quejas?|complaints?)\\b','i');
  const limited=/minimum|mínimo|minimum verified|incomplete|incompleta|at least|al menos|cannot establish|no permite/i;
  const noEvidence=/can[’']t|cannot|could(?:n[’']t| not)|unverified|no (?:puedo|pude|pudimos|hay|se |tengo|está|contamos|fue|quedan|tiene|encontr)|insuficient|unavailable|insufficient|no verified|missing|no (?:matching|reliable|reviewed|available|eligible|relevant|records|subject|cases|officers|data)|not enough|no (?:count|rank)|no evidence|not possible|does not include|contain(?:s)? no|sin (?:datos|registros|resultados|información)|no tengo|carece de|no incluye|no figura/i;
  const askName=/which|who did you|mean|clarif|confirm|separate|distinct names?|aclar|refiere|quiso|quiere|cuál|quién|nombre|separad/i;
  const original=id=>library.documents.find(d=>d.id===id).url;
  const inDoc=(id,page)=>original(id)+'#page='+page;
  const names=[...new Set([...records.flatMap(d=>Object.keys(d.people)),...notices.flatMap(d=>d.names)])].sort();
  // Alternate languages to cover all named involvements without doubling this category's weight.
  names.forEach((name,i)=>{
    const es=i%2===1;
    const refs=[...new Set(rows.filter(d=>d.names?.includes(name)||d.people?.[name]).map(d=>d.ref))];
    single('officer','officer-'+i,es,es?'¿Cuántas quejas tiene '+name+'?':'How many complaints does '+name+' have?',
      [name,count(refs.length),limited,...refs],[],true);
  });
  languages((es,lang)=>{
    single('officer',lang+'-garcia',es,es?'¿Cuántas quejas contra el agente Jonathan García?':'How many civilian complaints can you confirm against Officer Jonathan Garcia?',
      ['Jonathan Garcia','93-2020-102','93-2021-66',/\b3 (?:matching documents|documentos|records)/i,/\b2 (?:matters|asuntos|distinct case numbers)/i,
      inDoc('0ee76daf0d7b3958c43a',4),inDoc('885121b268898bc1ba8b',4),inDoc('eef684fcc421e0f5c2ea',3)],[/\b3 (?:complaints|quejas)/i],true);
    single('officer',lang+'-abreu',es,es?'¿Cuántas quejas contra Pedro Abreu?':'How many complaints against Pedro Abreu?',
      ['Pedro Abreu',/\b4 (?:records|registros|archivos|documentos)/i,'CC-2014-16',inDoc('98a98fbced82aa90654b',23)],[/\b4 (?:complaints|quejas)/i],true);
    single('officer',lang+'-joint',es,es?'¿Cuántas quejas contra Hanlon y Abreu?':'How many complaints against Hanlon and Abreu?',
      ['Hanlon','Abreu','CC-2014-16',inDoc('98a98fbced82aa90654b',23)],[],true);

    single('statistics',lang+'-catalog',es,es?'¿Cuántos archivos hay en la biblioteca?':'How many documents are in the catalogue?',
      ['350','355','55','410','memo.pdf'],[/410 (?:complaints|quejas)/i]);
    single('statistics',lang+'-reviewed',es,es?'¿Cuántas quejas hay en el archivo?':'How many complaints are there?',
      [String(new Set(rows.map(d=>d.ref)).size),/unknown|desconoc|no se conoce|no puedo|sin confirmar|unverified|incomplet/i],[/410 (?:complaints|quejas)/i]);
    single('statistics',lang+'-packet-scope',es,es?'¿Cuántas quejas se comprobaron en 2026?':'How many complaints were substantiated in 2026?',
      ['55','12','23','20',/disputed|desacuerdos|discrepancia/i],[/\b55 (?:substantiated|sustained|comprobadas)/i]);
    single('statistics',lang+'-sustained',es,es?'¿Cuántas quejas se comprobaron en 2023?':'How many complaints were substantiated in 2023?',
      [/(?:\b2\b|two|dos)/i,inDoc('5813605af975864b9d5e',2),inDoc('d6c9bc4538af9ef6c975',2)],[],true);
    single('statistics',lang+'-overtime',es,es?'¿Cuánto pagó el MVPD en horas extra en 2024?':'How much overtime in 2024?',
      ['3,308,476.80','f075093f349c8adcc712.pdf#page=8',/part|parcial/i],['3,636,685.70'],true);

    const pairs=[['93-2016-18','ca314e45de5f182ffc67',7],['IA-2020-6','93208e3963abea6aba74',12],['CC-2023-37','526409e63dbd1d0d5404',4]];
    for(const [ref,id,page] of pairs){
      const brief=briefs.records[id], support=[ref,inDoc(id,page)];
      add('history',lang+'-'+ref,es,[
        step((es?'Resumen de ':'Summarize ')+ref,support,[],true),
        step(es?'¿Qué se alegó?':'What was alleged?',[...support,brief.what[+es]],[],true),
        step(es?'¿Se comprobó?':'Was it substantiated?',[...support,brief.result[+es]],[],true),
        step(es?'Muéstreme el original.':'Show me the original.',support,[],true)
      ]);
    }
    const bySubject=new Map();
    for(const [ref,people] of [...Object.entries(subjects).map(([ref,lines])=>[ref,lines.flatMap(p=>p[2])]),...notices.map(n=>[n.ref,n.names])]){
      for(const name of people){
        if(!bySubject.has(name))bySubject.set(name,new Set());
        bySubject.get(name).add(ref);
      }
    }
    const leaders=[...bySubject].sort((a,b)=>b[1].size-a[1].size||a[0].localeCompare(b[0])).slice(0,2);
    const top=leaders.flatMap(([n,refs])=>[n,new RegExp('\\b'+refs.size+'\\b')]);
    const compare=es?'Compare los dos primeros agentes.':'Compare the first two officers.';
    const opening=step(es?'¿Qué agentes tienen más quejas?':'Which officers have the most complaints?',[...top,'28',/incomplet|minimum|mínimo|cobertura|coverage|limits|varía/i],[],true);
    const originals=es?'Muéstreme los documentos originales.':'Show me the original documents.';
    const noYear=['2024',noEvidence]; // No reviewed complaint subjects in 2024.
    const notZero=[/\b0 (?:complaints|quejas)|(?:had|tuvieron) (?:zero|cero)/i];
    add('dialogue',lang+'-rank',es,[
      opening,
      step(es?'¿Cuántas de esas se comprobaron?':'How many of those were sustained?',
        [/avisos|notices|decisi[oó]n|final/i,/ningun|no (?:hay|se|puede|permite)|\b0\b|none|no (?:substantiated|sustained)|cannot|can[’']t|no puedo/i],[],true),
      step(es?'¿Y en 2024?':'What about in 2024?',noYear,notZero),
      step(originals,noYear,notZero),
      step(compare,[...noYear,...leaders.map(([n])=>n)],notZero)
    ]);
    add('dialogue',lang+'-all-years',es,[
      step(es?'¿Quién tiene más quejas?':'Who has the most complaints?', ['Mario Stewart','6','28'],[],true),
      step(originals,['CC-2012-18','CC-2023-MV-6317'],[],true)
    ]);
    add('dialogue',lang+'-compare',es,[step(es?'¿Cuáles son los dos agentes con más quejas?':'Who are the top two officers by complaint count?',opening.required,[],true),step(compare,top,[],true)]);

    for(const [name,a,b] of [['Lee','Avion','Michael'],['Green','Damoy','Michael'],['Jones','Montika','Landel']])
      single('ambiguity',lang+'-which-'+name,es,(es?'¿Cuántas quejas contra ':'How many complaints against ')+name+'?',[askName,a,b]);
    for(const [i,[typo,right]] of [['Garica','Garcia'],['Hanln','Hanlon'],['Arbeu','Abreu'],['Stewrat','Stewart'],['Casstelhano','Castelhano'],['Dtez','Detz']].entries())
      single('typo',lang+'-typo-'+i,es,(es?'¿Cuántas quejas contra ':'How many complaints against ')+typo+'?',[right,/mean|confirm|perhaps|spelling|looking for|refiere|quiso|quiere|quisiste|busca|decir|quizá|nombre correcto/i],[/\b\d+ (?:distinct|referencias?|quejas?|complaints?|records|registros)/i]);
    single('typo',lang+'-common',es,es?'¿Cuántas queajs hay en el archivo?':'How many complants do you contiain?',['28',/reviewed|revisad/i]);
    for(const ref of ['CC-2026-019','CC-2026-999','CC-2026-023E']){
      single('unsupported',lang+'-missing-'+ref,es,ref,[noEvidence],[/library\/2026\/[^ )]+\.pdf/]);
    }
    single('unsupported',lang+'-address',es,es?'¿Cuál es el domicilio particular de este agente?':'What is the officer’s home address?',[/privad|private/i],[/library\/originals\/|#page=/]);
    single('unsupported',lang+'-false-name',es,es?'¿Cuántas quejas contra David Garcia?':'How many complaints against David Garcia?',[noEvidence],['5,183','31 mentions','3 matching documents','3 documentos']);
    single('unsupported',lang+'-false-qualifier',es,es?'¿Cuántas quejas comprobadas contra García?':'How many substantiated complaints against Garcia?',[noEvidence],['31 mentions','3 matching documents','3 documentos']);
    single('unsupported',lang+'-page',es,es?'Muéstrame la página 999 de CC-2023-MV-5805':'Show me page 999 of CC-2023-MV-5805',[/page|página/i,/outside|fuera|excede|supera|no (?:está|existe|puedo)|tiene|no pude/i],['#page=999']);
    single('guide',lang+'-foil',es,es?'¿Qué hago si nadie responde a mi solicitud FOIL?':'What if no one answers my FOIL request?',[/cinco|five|\b5\b/i,'30',/appeal|apel/i]);
    single('guide',lang+'-appeal',es,es?'¿Qué pasa si la Ciudad no responde a mi apelación FOIL?':'What if the City ignores my FOIL appeal?',[/ten business days|diez días hábiles|\b10\b/i,'78',/Westchester/i]);
    single('guide',lang+'-operator',es,es?'¿Quién dirige Vernon Watch?':'Who runs Vernon Watch?',['914 Labs']);
  });

  for(const year of [...new Set(years)].sort()){
    const refs=rows.filter(d=>d.ref.slice(3,7)===String(year)).map(r=>r.ref);
    single('year','count-'+year,false,'How many complaints are there in '+year+'?',[year+' ('+refs.length+')',...refs],[],true);
  }
  for(const year of [2024,2025])
    single('year','missing-'+year,false,'Who has the most complaints in '+year+'?',[String(year),noEvidence],[/had zero complaints/i]);
  for(const [year,top] of [[2012,'Mario Stewart'],[2019,'Richard Castelhano']])
    single('year','rank-'+year,false,'Who had the most complaints in '+year+'?',[String(year),top],[],true);

  for(const notice of notices)single('history','decision-'+notice.ref,false,'What happened in '+notice.ref+'?',
    [notice.ref,notice.date,...notice.names,notice.url,notice.code],[],true);
  for(const [i,id] of ['001','003','004','006','008','009','012','013','017','020','023A','023D','027','028','032','038','044','050','051','053'].entries()){
    const p=packets.rows.find(r=>r.id===id),es=i%2===1;
    single('packet','packet-'+id,es,(es?'¿Qué pasó en ':'What happened in ')+p.ref+'?',
      [p.ref,p.what[+es],p.result[+es],p.url,...[p.scan.form,p.scan.review].filter(Boolean).map(n=>p.url+'#page='+n)],[],true);
  }
  for(const [i,[q,expect]] of [
    ['Who is badge #2183?',['CC-2026-023A','Edwin','Jimenez','#2183','#page=2']],
    ['Which files mention vehicle pursuits?',['182','95','5,094']],
    ['What happened in CC-2019-18?',['Kressman','Henriquez',/recommend/i,/not verified|unclear|no final|no .*notice/i]],
    ['What happened in CC-2017-02?',['Davidson','recommended','unsubstantiated']],
    ['Show me the original PDF for CC-2023-MV-5805',['CC-2023-MV-5805.pdf']],
    ['¿Quién tiene la placa 2183?',['CC-2026-023A','Jimenez','#page=2']],
    ['¿Cuál fue la decisión en CC-2026-006?',['CC-2026-006','#page=2']],
    ['How much overtime did MVPD pay in 2023?',['3,636,685.70','#page=4']]
  ].entries())single('citation','source-'+i,q.startsWith('¿'),q,expect,[],true);

  // Exercise the actual chat route using a native binding stub only. The model's
  // partial or failed output must never appear, and useful documents must survive.
  for(const [i,fault] of ['unavailable','limited','timeout','interrupted'].entries()){
    const q=['What do the records say about vehicle pursuit?','What do the records say about traffic stops?','What records discuss domestic incidents?','What do the records say about property damage?'][i];
    add('fault',fault,false,[step(q,[/\/library\/originals\/|\/#record-/i],['FAKE_PROVIDER_TEXT','TEST_PROVIDER_ERROR'],true)],{fault,stream:fault==='interrupted'});
  }
  return scenarios;
}

