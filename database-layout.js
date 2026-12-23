import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const read=f=>readFileSync('site/'+f,'utf8');
export function buildDatabase(documents,notices,packets,headings,research){
 const previous=Object.keys(headings.files).length,decisions=notices.length,department=documents.length-previous;
 const civilian=packets.filter(r=>!['referral','jurisdiction'].includes(headings.packets[r.id].role)).length;
 const total=previous+decisions+civilian,files=documents.length+decisions+packets.length;
 const pages=[...documents,...notices,...packets].reduce((n,d)=>n+(d.scan?.count??d.pages),0);
 for(const es of [false,true]){
  const t=(a,b)=>es?b:a,base=es?'es/':'',other=es?'/':'/es/',lib=read(base+'library/index.html');
  const top=lib.match(/<body>[\s\S]*?<\/nav>/)[0]
   .replace(' aria-current="page"','')
   .replace('database/" class="nav-link"','database/" class="nav-link" aria-current="page"')
   .replace(/(<a class="locale" [^>]*href=")[^"]+"/,'$1'+other+'database/"');
  const lang=es?'es':'en',title=t('Police records database','Base de datos policiales');
  const scripts=['bootstrap.bundle.min','section-nav','summary-data','library/decisions','library/packets','collection-scope','complaint-index','database'];
  const icon=d=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="'+d+'"/></svg>';
  const action=(id,en,sp,svg)=>'<button type="button" id="'+id+'" class="db-tool">'+icon(svg)+'<span>'+t(en,sp)+'</span></button>';
  const label=(en,sp,control)=>'<label>'+t(en,sp)+control+'</label>';
  const pick=(id,en,sp)=>label(en,sp,'<select class="form-select form-select-sm" id="'+id+'"></select>');
  const researchPanel='<details id="research" class="vw-research"><summary><span class="vw-chart-icon" aria-hidden="true"><i></i><i></i><i></i></span><span><strong>'+t('Research the records','Investigar los expedientes')+'</strong><small>'+t('Compare years, trace a name and download a report with sources','Compare años, consulte un nombre y descargue un informe con fuentes')+'</small></span></summary><div id="research-tools"></div><template id="reviewed-data">'+JSON.stringify(research).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')+'</template></details>';
  const page='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+title+' | Vernon Watch</title>'+
   '<meta name="description" content="'+t('Explore Mount Vernon police records by name, complaint number and year. Read the original PDFs.','Consulte expedientes policiales de Mount Vernon por nombre, número de queja y año. Lea los PDF originales.')+'"><link rel="icon" href="/favicon.svg">'+
   ['bootstrap.min','site','masthead','database'].map(x=>'<link rel="stylesheet" href="/'+x+'.css?v=research1">').join('')+
   scripts.map(s=>'<script defer src="/'+s+'.js?v=cases4"></script>').join('')+'</head>'+top+
   '<main id="main" class="db-main"><header class="db-header"><div><p class="db-overline">'+t('MOUNT VERNON, NY','MOUNT VERNON, NY')+' <span>/</span> '+t('PUBLIC RECORDS','DOCUMENTOS PÚBLICOS')+'</p><h1>'+title+'</h1></div>'+
   '<a class="db-library" href="/'+base+'library/?originals=1">'+t('Original complaint packets','Expedientes originales de quejas')+' '+icon('M4 12h16m-6-6 6 6-6 6')+'</a></header>'+
   '<p class="db-intro"><strong>'+files+t(' original PDFs · ',' PDF originales · ')+pages.toLocaleString(es?'es-US':'en-US')+t(' published pages',' páginas publicadas')+'</strong><br>'+t('A name can belong to a responder, reviewer or employee named in a complaint. A complaint alone does not establish misconduct. Original scans may show personal information.','Un nombre puede corresponder a quien respondió, revisó el caso o figura en una queja. Una queja por sí sola no demuestra una falta. Los escaneos originales pueden mostrar datos personales.')+'</p>'+
   researchPanel+
   '<section id="database" data-files="'+files+'" aria-label="'+title+'"><div class="db-top"><div class="db-views" role="group" aria-label="'+t('Views','Vistas')+'">'+
   [['people','By name','Por nombre'],['complaints','Complaints','Quejas'],['files','Original files','Originales']].map(([key,en,sp])=>'<button type="button" data-view="'+key+'">'+t(en,sp)+' <span></span></button>').join('')+'</div><div class="db-export">'+
   action('csv','Export CSV','Exportar CSV','M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4')+action('expand','Expand','Ampliar','M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6')+'</div></div>'+
   '<div class="db-bar"><div class="db-query">'+icon('M17 17l5 5M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0')+
   '<input type="search" id="db-search" aria-label="'+t('Search records','Buscar registros')+'" placeholder="'+t('Name, badge, case or keyword','Nombre, placa, caso o palabra')+'" autocomplete="off" maxlength="140"></div><div class="db-tools">'+
   action('fields','Fields','Campos','M2 5h20v14H2zM9 5v14m6-14v14')+action('filters','Filter','Filtrar','M3 6h18M6 12h12m-9 6h6')+
   action('groups','Group','Agrupar','M3 4h18v16H3zM3 10h18M7 15h4m4 0h2')+action('sorts','Sort','Ordenar','M7 20V4L3 8m4-4 4 4m6-4v16l4-4m-4 4-4-4')+
   action('reset','Reset','Restablecer','M3 4v6h6M4 9a9 9 0 1 1 0 7')+'</div></div>'+
   '<div class="db-options" hidden id="opt-fields"></div><div class="db-options" hidden id="opt-filters">'+pick('db-role','Role','Función')+pick('year','Case year','Año del caso')+pick('kind','Record type','Tipo de registro')+pick('review','Review status','Estado de revisión')+'</div>'+
   '<div class="db-options" hidden id="opt-groups">'+pick('group','Group rows by','Agrupar por')+'</div><div class="db-options" hidden id="opt-sorts">'+pick('sort','Sort rows by','Ordenar por')+pick('direction','Order','Orden')+'</div>'+
   '<div id="db-az" role="group" aria-label="'+t('Filter by last name initial','Filtrar por inicial del apellido')+'"></div><div id="db-applied" hidden></div><div id="db-table" role="region" tabindex="0" aria-label="'+t('Scrollable records table','Tabla de registros desplazable')+'"><table><caption class="visually-hidden">'+title+'</caption><thead></thead><tbody></tbody></table><div id="empty" class="p-4" role="status">'+t('Loading records…','Cargando registros…')+'</div></div>'+
   '<div class="db-foot"><strong id="db-count" role="status" aria-live="polite"></strong><span id="db-caption"></span></div></section>'+
   '<details class="db-method"><summary>'+t('About these records and counts','Acerca de los registros y los recuentos')+'</summary><p>'+t('Names are sorted by surname. A surname alone, a full name and an initial are separate entries. A name can refer to several people. Each record counts once per entry. The columns distinguish people named in complaints or decisions, other personnel involved, reviewers and other mentions. Records with only a badge or no identified person remain available under Complaints.','Los nombres se ordenan por apellido. Los apellidos sin nombre, los nombres completos y las iniciales se mantienen separados. Un nombre puede corresponder a varias personas. Cada registro se cuenta una vez por entrada. Las columnas distinguen los nombres de las quejas y decisiones, otros participantes, quienes investigaron y otras menciones. Los expedientes sin nombre o con solo una placa siguen en Quejas.')+'</p><p>'+
   t('The '+total+' complaint listings include '+previous+' earlier files, '+decisions+' decision packets and '+civilian+' provisional entries from 2026. The Original files tab includes '+department+' department records and the separate 2026 referral. Some supporting attachments are omitted. Case years come from references. Coverage of 2025 is incomplete. Open a row for the source pages and check the PDF for the finding.','Las '+total+' quejas incluyen '+previous+' archivos anteriores, '+decisions+' expedientes con decisión y '+civilian+' registros provisionales de 2026. Originales incluye '+department+' documentos del departamento y la remisión de 2026 por separado. Se omiten algunos anexos. Los años provienen de las referencias. Faltan registros de 2025. Abra una fila para ver las páginas fuente y consulte el PDF para verificar el resultado.')+'</p></details></main>'+
   '<dialog id="db-detail" aria-labelledby="db-title"><div class="db-dialog-head"><h2 id="db-title"></h2><button class="btn-close" type="button" aria-label="'+t('Close','Cerrar')+'"></button></div><div id="db-body"></div></dialog>'+
   '<footer class="db-main d-flex flex-wrap justify-content-between gap-2 py-3"><span>Vernon Watch · '+t('Independent archive','Archivo independiente')+'</span><a href="https://914labs.dev/">Developed by 914 Labs</a></footer></body></html>';
  mkdirSync('site/'+base+'database',{recursive:true});
  writeFileSync('site/'+base+'database/index.html',page);
 }
}
