import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';

// Filing location is independent of any conclusion or count of unique complaints.
// Include the reviewed source chain, then individually checked exceptions only.
// A passing mention in the transcript or a surname in a filename is insufficient.
import {headings,officerList} from './headings.js';
function filing(name){
 if(name==='Steve Dandridge (DPW)')return ['Dandridge (DPW)','Steve'];
 const rank=name.match(/^(?:Det[.]|Sgt[.]|P[.]O[.]|POI|PEO|CS|PO|Lt[.]|Capt[.]|(?:Deputy )?Chief) +/i)?.[0]||'';
 const badge=name.match(/ +#\d+$/)?.[0]||'';
 const value=name.slice(rank.length,name.length-badge.length);
 if(value==='De Benedictis'||value.includes('(')||!value.includes(' '))return [value+badge+(rank?' ('+rank.trim()+')':''),''];
 const parts=value.split(' '),tail=/^(Jr[.]?|Sr[.]?|II|III|IV)$/i.test(parts.at(-1))?parts.pop():'';
 let last=parts.pop();
 if(['De','Del','Van','Von'].includes(parts.at(-1))&&parts.length>1)last=parts.pop()+' '+last;
 return [last+badge+(rank?' ('+rank.trim()+')':''),parts.join(' ')+(tail?' '+tail:'')];
}
function displayName(name){
 const [last,first]=filing(name);
 if(!first)return last;
 const [base,qualification='']=last.split(/(?= #| \()/,2);
 return base+', '+first+qualification;
}
export function renderCollections(catalog,reviewed,corpus,key,batchData,noticeRows){
 const {ids:files,index:labels,related}=headings(catalog,reviewed,corpus,key,batchData,noticeRows);
 const ids=new Set(files);
 const remaining=catalog.length-files.length;
 const previousIds=Object.keys(JSON.parse(readFileSync('heading-review.json','utf8')).other);
 assert.equal(previousIds.length,20);
 // Each association has a source page and is scoped to a single record.
 // A number can be reused. Never join people across cases by number alone.
 const badges=JSON.parse(readFileSync('record-badges.json','utf8'));
 const basics=JSON.parse(readFileSync('summaries.json','utf8')).records;
 for(const [id,rows] of Object.entries(badges)){
  const h=labels[id];
  const permitted=new Set([...(h?.names||[]),...(h?.staff||[]).map(([name])=>name),...(basics[id]?.who||[])]);
  const pages=id.startsWith('CC-2026-')?882:noticeRows.find(n=>n.ref===id)?.pages??catalog.find(d=>d.id===id)?.pages;
  for(const [name,number,page] of rows){
   assert(permitted.has(name)&&/^\d{1,8}$/.test(number)&&Number.isInteger(page)&&page>0&&page<=pages,id+' '+name);
  }
 }
 // The form spelling differs from the reporting officer's name. Keep the
 // reported value searchable with its warning, outside the verified index.
 labels['CC-2026-044'].badges=[['Gregory Basciano','2058',780]];
 const index='const complaintFileIds=new Set('+JSON.stringify(files)+');\nconst complaintHeadings='+JSON.stringify(labels)+';\nconst complaintCopies='+JSON.stringify(related)+';\nconst previousFileIds=new Set('+JSON.stringify(previousIds)+');\nconst recordBadges='+JSON.stringify(badges)+';\n'+filing.toString()+'\n'+displayName.toString()+'\n'+officerList.toString()+'\n';
 writeFileSync('site/collection-scope.js',index);
 for(const es of [false,true]){
  const read=path=>readFileSync(path,'utf8');
  const t=(en,sp)=>es?sp:en;
  const base=es?'/es/':'/',dir='site'+base;
  const room=base+'records-room/',dept=room+'department/';
  const title=t('Complaint Library','Biblioteca de quejas');
  const department=t('Department records','Expedientes del departamento');
  const page=dir+'library/index.html';
  const original=read(page).replaceAll(t('Document library','Biblioteca de documentos'),title)
   .replace(/(<input[^>]+id="search"[^>]+placeholder=")[^"]*"/,'$1'+t('Name or case','Nombre o caso')+'"')
   .replaceAll('v=oct26v1','v=cases4');
  assert.equal(original.split('collection-scope.js').length,2);
  function searchPage(isDept){
   const subtitle=isDept?t('Search internal reviews, discipline and other department files.','Busque revisiones internas, medidas disciplinarias y otros expedientes del departamento.'):t('Search complaints, decisions and original PDFs.','Busque quejas, decisiones y PDF originales.');
   const link=isDept?base+'library/':dept;
   const label=isDept?t('Looking for a complaint?','¿Busca una queja?'):t('Looking for an internal review?','¿Busca una revisión interna?');
   let html=original.replace(/<p class="deck">.*?<\/p>/,'<p class="deck">'+subtitle+'</p>');
   if(isDept){
    html=html.replace('<title>'+title,'<title>'+department).replace('<h1>'+title+'</h1>','<h1>'+department+'</h1>')
     .replace('href="'+base+'library/" class="nav-link" aria-current="page"','href="'+base+'library/" class="nav-link"')
     .replace('href="'+room+'" class="nav-link"','href="'+room+'" class="nav-link" aria-current="page"')
     .replace(/(<(?:link rel="(?:alternate|canonical)"|a class="locale")[^>]+href="(?:\/es)?\/)library\/"/g,'$1records-room/department/"')
     .replace(/<p class="coverage-2025[^>]*>.*?<\/p>/,'')
     .replace('id="collection"','data-collection="department" id="collection"');
    assert(html.includes('hreflang="'+t('es','en')+'" href="'+t('/es/','/')+'records-room/department/"'));
   }
   if(!isDept){
    const originals='<div id="original-nav" class="d-flex flex-wrap gap-2 gap-md-3 align-items-center mb-3"><a href="'+base+'library/?originals=1#results-status" class="btn btn-primary fw-semibold" id="open-originals">'+t('Browse all original packets','Ver todos los expedientes originales')+' →</a><a class="btn btn-outline-primary" href="'+base+'database/?view=people">'+t('Complaints by name','Quejas por nombre')+'</a><a class="btn btn-outline-primary" href="'+base+'database/?view=complaints">'+t('Database grid','Tabla de quejas')+'</a><span class="small text-secondary">'+t('55 packets from 2026 and 46 earlier files','55 expedientes de 2026 y 46 archivos anteriores')+'</span></div>';
    const scope=t('The 2026 packets and five decision files show the City’s scans with no added redactions. Personal details may be visible. Some supporting attachments are omitted.','Los expedientes de 2026 y los cinco archivos de decisiones muestran las páginas que entregó la Ciudad, sin tachaduras adicionales. Pueden aparecer datos personales. Se omiten algunos anexos.');
    html=html.replace('</head>','<script src="/packet-viewer.js?v=1" defer></script></head>').replace('<form id="search-form">',originals+'<p class="small text-secondary mb-3">'+scope+'</p><form id="search-form">');
   }
   if(!isDept)html=html.replace('</form>', '<p class="small mt-3 mb-0">'+t('Search results can include people who responded to an incident or reviewed a case. A complaint alone does not establish misconduct.','Los resultados pueden incluir a personas que acudieron al lugar o revisaron el caso. Una queja por sí sola no demuestra una falta.')+'</p></form>');
   return html.replace('</form>','</form><p class="small mt-3 mb-0">'+label+' <a href="'+link+'">'+(isDept?title:department)+'</a></p>');
  }
  mkdirSync('site'+dept,{recursive:true});
  writeFileSync('site'+dept+'index.html',searchPage(true));
  writeFileSync(page,searchPage(false));
  const bodyCam='51ffb6e8f755db389776';
  assert(!ids.has(bodyCam)&&catalog.some(doc=>doc.id===bodyCam&&doc.pages>=4));
  const heading=t('Body camera activation review','Revisión de la activación de la cámara corporal');
  const file='site'+room+'index.html';
  const updated=read(file)
   .replace(/(<section id="s4">\s*<h2>[^<]+<\/h2>)/,'$1<p><a class="fw-semibold" href="'+dept+'#record-'+bodyCam+'-4">'+heading+' · 93-2023-10</a></p>')
   .replace('<div class="room wrap">','<div class="room wrap"><div class="mt-4 mb-3 border-start border-3 border-primary px-3 py-2 bg-white"><a class="fw-bold" href="'+dept+'">'+t('Search department records','Buscar expedientes del departamento')+' →</a><p class="mb-0 small mt-1">'+t('Browse '+remaining+' files on internal reviews, discipline and other department matters.','Consulte '+remaining+' archivos sobre revisiones internas, medidas disciplinarias y otros asuntos del departamento.')+'</p></div>');
  const secondary=batchData.rows.filter(r=>['jurisdiction','referral'].includes(labels[r.ref].role));
  const listed=secondary.map(r=>{
   const s=r.scan,form=s.form?'<a class="packet-form" href="'+r.url+'#page='+s.form+'">'+t('Complaint · p. ','Queja · pág. ')+s.form+'</a>':'';
   const review=s.review?'<a class="packet-review" href="'+r.url+'#page='+s.review+'">'+t('Review / findings · p. ','Revisión y conclusiones · pág. ')+s.review+'</a>':'';
   const file='<a href="'+r.url+'">'+t('Open original PDF','Abrir PDF original')+' · '+s.count+t(' of ',' de ')+s.total+t(' pages',' páginas')+'</a>';
   const pages=t('Public source pages ','Páginas originales publicadas ')+s.included+(s.withheld?' · '+t('Omitted ','Omitidas ')+s.withheld:'');
   return '<article id="'+r.ref+'" class="my-4"><h3 class="h5">'+labels[r.ref].titles[+es]+'</h3><p>'+labels[r.ref].notes[+es]+'</p><p>'+r.what[+es]+' '+r.result[+es]+'</p><div class="d-flex flex-wrap gap-3">'+file+form+review+'</div><p class="small">'+pages+'</p></article>';
  }).join('');
  const final=updated.replace('<section id="s4">','<section id="other-complaints"><h2>'+t('Other complaint records','Otras quejas')+'</h2><p>'+t('This referral is listed separately from MVPD complaints. The City’s scans may show personal information.','Esta remisión se presenta por separado de las quejas del MVPD. Los escaneos de la Ciudad pueden mostrar datos personales.')+'</p>'+listed+'</section><section id="s4">');
  assert(final.includes('id="CC-2026-026"'));
  assert(updated.includes('#record-'+bodyCam+'-4'));
  const back='<a class="small d-inline-block py-2" href="#room-topics">↑ '+t('Back to topics','Volver a los temas')+'</a>';
  writeFileSync(file,final.replaceAll('</section>',back+'</section>'));
 }
 console.log(files.length,'complaint PDFs,',remaining,'department PDFs');
 return index;
}
