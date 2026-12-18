import {writeFileSync,readFileSync,mkdirSync} from 'node:fs';
import {residentBasics,stateAnnual,complaintText as ct,rightsLead,retentionNote,rightsSteps,legalNote,official as o,footageRequest,reportSummary,camExplanation,idsExplanation,mayorInfo,findingInfo,foilTime} from './src/guide.js';
import {featured,extras} from './extras.js';
const old=readFileSync('template.html','utf8');
const icons={pin:'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4Z',user:'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M3 21v-2q0-6 9-6M19 17a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M18 20l3 3',chat:'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-6 4v-5q-1-1-1-3V7q0-3 3-3zM8 9h8m-8 4h5',paper:'M14 2H6Q4 2 4 4v16q0 2 2 2h12q2 0 2-2V8L14 2v6h6M8 12h8M8 16h5',camera:'M3 6h11q1 0 1 1v10q0 1-1 1H3q-1 0-1-1V7q0-1 1-1M15 10l7-4v12l-7-4z',court:'M2 9l10-6 10 6zM5 12v6m5-6v6m5-6v6m5-6v6M2 21h20',arrow:'M5 12h14M13 6l6 6-6 6',right:'M9 6l6 6-6 6',out:'M6 18 18 6M6 6h12v12',look:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 1 1 15 0M16 16l5 5',book:'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1v14',info:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 16v-5m0-4v.5',circle:'M3 10a9 9 0 1 1 1 7M3 4v6h6',phone:'M5 3h4l1 5-3 2 7 7 2-3 5 1v4q0 3-4 2C11 20 4 13 3 7Q2 3 5 3',mail:'M3 5h18v14H3zM3 6l9 7 9-7',list:'M4 4h16v17H4zM9 2v4h6V2zM8 11h8M8 15h6'};
function icon(id){return '<svg class="symbol" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[id]+'"/></svg>'}
function head(section='home'){
 const guide=section==='guide',lib=section==='library',home=section==='home',news=section==='news';
 const path=home?'':section+'/';
 const title=guide?'Complaints and records requests':lib?'Document library':news?'MVPD news':home?'Mount Vernon Police Records':'Install the app';
 const nav=(href,label,active)=>'<a href="'+href+'" class="nav-link'+(active?' active" aria-current="page':'')+'">'+label+'</a>';
 const scripts=guide?['guide/guide']:news?['headlines']:!home&&!lib?[]:['case-refs','summary-data','collection-scope','library/decisions','library/packets','summaries','app',...(lib?['complaint-index','library/sources','complaints','library']:['officers'])];

return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title} | Vernon Watch</title>
<meta name="description" content="An independent archive for Mount Vernon, New York. Search police records, find original PDFs and learn how to contact Internal Affairs or request footage.">
<meta name="theme-color" content="#092556"><link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/bootstrap.min.css"><link rel="stylesheet" href="/site.css?v=room2"><script src="/bootstrap.bundle.min.js" defer></script>
${home||lib?'<link rel="stylesheet" href="/summary.css?v=oct26v1">':''}${scripts.map(name=>'<script src="/'+name+'.js?v='+(lib||home?'oct26v1':guide?'guide9':'wire2')+'" defer></script>').join('')}${home?'<link rel="stylesheet" href="/chat-print.css?v=fresh1" media="print"><script type="module" src="/cloudflare-chat.js?v=oct26v1"></script>':''}<link rel="alternate" hreflang="en" href="/${path}"><link rel="alternate" hreflang="es" href="/es/${path}"><link rel="manifest" href="/manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="alternate" type="application/rss+xml" href="/news/feed.xml"><script src="/install.js" defer></script><script src="/language.js?v=${lib?'oct26v1':'cc1'}" defer></script></head>
<body><a class="visually-hidden-focusable skip-link" href="#main">Skip to content</a>
<nav class="navbar bg-white navbar-expand-lg" aria-label="Main navigation"><div class="container">
<a class="navbar-brand" href="/"><img width="42" height="42" src="/favicon.svg" alt=""><span>Ve<span class="brand-r">r</span>non <b>Watch</b></span></a>
<a class="locale" lang="es" hreflang="es" href="/es/${path}">Español</a>
<button class="navbar-toggler" id="menu" type="button" data-bs-toggle="collapse" data-bs-target="#nav" aria-expanded="false" aria-controls="nav" aria-label="Toggle navigation"><span class="navbar-toggler-icon"></span></button>
<div id="nav" class="collapse navbar-collapse"><div class="navbar-nav align-items-lg-center mx-auto">
${nav('/#officers','Officer search',home)}${nav('/library/','Library',lib)}${nav('/records-room/','Reading Room',false)}${nav('/guide/','Complaints',guide)}${nav('/guide/#footage','FOIL requests',false)}${nav('/news/','MVPD news',news)}</div>
</div></div></nav>
<main id="main"><div class="banner ${home?'':'short'}"><div class="container">
<p class="location">${guide?icon('pin')+' Mount Vernon, New York':icon('book')+(home?' Independent archive · Mount Vernon, NY':' Independent public archive')}</p>
${section==='app'?`<h1>Vernon Watch app</h1><p class="deck">Search public records and read local news on your phone or computer.</p>`:lib?`<h1>Document library</h1><p class="deck">Browse original PDFs or search the text of scanned pages.</p><a href="/records-room/" class="btn btn-light mt-3 d-inline-flex align-items-center gap-2 d-lg-none">${icon('book')} Reading Room</a>`:news?`<h1>MVPD news</h1><p class="deck">News and public statements about the Mount Vernon Police Department in New York.</p>`:guide?`<h1>Police complaints</h1><p class="deck">How to file, follow up and request records from the City of Mount Vernon.</p>`:`
<h1>Ve<span class="brand-r">r</span>non <span class="watch-accent">Watch</span></h1>
<p class="archive-name">Mount Vernon police, on the record.</p>
<p class="deck">Look up an officer. Trace a complaint. Read the original files.</p>
`}
</div></div>`}
const footer=old.slice(old.indexOf('<footer'),old.indexOf('<dialog'));
const end=old.slice(old.indexOf('<dialog'));
const chat=old.slice(old.indexOf('<section class="panel portal-body"'),old.indexOf('<section id="collection"')).replace('Which files mention vehicle pursuits?','What did DOJ find?').replace('id="chat-heading">','id="chat-heading">'+icon('chat')+' ');
const coverageNotice='<p class="coverage-2025 small border-start border-primary border-3 ps-3 py-2 mb-3 bg-primary-subtle text-primary-emphasis rounded-end" role="note">We’re still adding 2025 civilian complaints. Counts for that year are incomplete.</p>';
const library=old.slice(old.indexOf('<section id="collection"'),old.indexOf('<section class="complaint-section')).replace('<form id="search-form">',coverageNotice+'<form id="search-form">');
const linkRow=(id,url,label,sub)=>`<a class="resource" href="${url}"><span class="glyph">${icon(id)}</span><span><b>${label}</b><small>${sub}</small></span>${icon('right')}</a>`;
const field=(id,label,placeholder,attr='')=>`<div class="col-sm-6"><label for="${id}">${label}</label><input class="form-control" id="${id}" maxlength="65" autocomplete="off" type="search" placeholder="${placeholder}" ${attr}></div>`;
writeFileSync('site/index.html',head()+`
<section class="container portal" aria-label="Find a record" id="officers"><div class="row g-4 align-items-start">
<div class="col-lg-8 d-grid gap-4">
<section class="panel portal-body" id="officer-panel" aria-labelledby="officer-heading">
<h2 class="portal-title" id="officer-heading">${icon('user')} Officer search</h2>
<p class="sub">Search file names and case references. Enter both names to check for additional OCR matches.</p>
${coverageNotice}
<form id="officer-form"><div class="row g-3">
${field('first','First name','Enter first name')}${field('last','Last name','Enter last name')}
${field('case','Case number','e.g. CC-2023-MV-5805')}${field('shield','Shield number','Search scanned text','inputmode="numeric" pattern="[0-9]{1,8}" title="Enter up to eight digits"')}
<div class="col-sm-6"><label for="year">Case year</label><select class="form-select" id="year"><option value="">All years</option></select></div>
<div class="col-sm-6"><label for="availability">Page text</label><select class="form-select" id="availability"><option value="">All documents</option><option value="complete">All pages searchable</option><option value="partial">Some pages need review</option><option value="none">No searchable text</option></select></div>
</div><div class="actions"><button id="find" type="submit" class="btn btn-primary" disabled>${icon('look')} Search records</button>
<button type="reset" class="btn reset-link">${icon('circle')} Reset</button></div></form>
<div id="officer-status" role="status" tabindex="-1"></div><div id="officer-results"></div><div id="officer-mentions" aria-live="polite"></div><button class="btn btn-outline-primary" id="more-officers" hidden>Show more matches</button></section>
${chat}</div>
<div class="col-lg-4"><aside class="panel resources" aria-labelledby="resident"><h2 id="resident">Resident resources</h2>
${linkRow('paper','/guide/','File a complaint','Forms and the process flowchart')}
${linkRow('camera','/guide/#footage','Request camera footage','FOIL template and audit trails')}
${linkRow('court','/guide/#report','DOJ investigation','Read the report and update')}
${linkRow('paper','/records-room/','Reading Room','Policies, accreditation and retention schedules')}
${linkRow('book','/library/','Document library','Browse all source PDFs')}
</aside><div class="note">${icon('info')}<div><b>About these records</b><p>A complaint is an allegation. Check the original PDF for findings and any disciplinary action.</p></div></div></div></div></section>
`+featured+'</main>'+footer+end);
mkdirSync('site/library',{recursive:true});
writeFileSync('site/library/index.html',head('library')+library+'</main>'+footer+end);

extras(head,footer);
const phone='<a href="tel:+19146652599">(914) 665-2599</a>';
const go=(href,label,cls='btn btn-primary')=>`<a class="${cls}" href="${href}">${label} ${icon('out')}</a>`;
const toc=[['complaints','File a complaint','paper'],['process','Complaint process','list'],['status','Check status','phone'],['complaint-file','Complaint file','paper'],['rights','Know your rights','info'],['footage','Request footage','camera'],['audit','Audit trails','book'],['report','DOJ investigation','court'],['basics','Department basics','book'],['city','City contacts','pin']];
writeFileSync('site/guide/index.html',head('guide')+`
<div class="container guide-layout"><div class="row g-4 g-xl-5">
<div class="col-lg-3"><nav class="contents panel" aria-label="On this page"><h2>In this guide</h2>${toc.map(([id,label,i])=>`<a href="#${id}">${icon(i)} <span>${label}</span></a>`).join('')}</nav></div>
<div class="col-lg-9"><article class="panel guide-body">
<section id="complaints"><p class="eyebrow">Mount Vernon Police Department</p>
<h2>How to file a complaint</h2>
<p>If you experienced or witnessed possible misconduct by a Mount Vernon police employee, contact the City’s Internal Affairs Unit. This independent archive cannot accept complaints.</p>
<p>${ct.fileInclude}</p><p><a href="#complaint-file">${ct.fileLink}</a></p>
<div class="form-options mb-4" id="forms">
<a class="form-pdf" href="/guide/mvpd-complaint-en.pdf#page=5" hreflang="en">${icon('paper')}<span><b>English complaint form</b><small>Fillable PDF · Form on pages 5–6</small></span>${icon('right')}</a>
<a class="form-pdf" href="/guide/mvpd-complaint-es.pdf" hreflang="es">${icon('paper')}<span><b>Spanish complaint form</b><small>Printable PDF · 2 pages</small></span>${icon('right')}</a></div>
<div class="filing"><h3>${icon('paper')} File online</h3><p>Choose <strong>Mount Vernon Police Department Civilian Complaint Form</strong> in the City’s Police Form Center. Enter personal details only on the City’s website.</p>
${go(o.filing,'Open the City’s forms')}</div>
<div class="row g-4 methods"><div class="col-md-5"><h3>${icon('phone')} By phone</h3><p>Leave a detailed message with Internal Affairs at any time. You can also ask to meet an investigator at a convenient location.</p><strong>${phone}</strong><p class="mt-2">After hours, ask for a supervisor at <a href="tel:+19146652521">(914) 665-2521</a>.</p></div>
<div class="col-md-7"><h3>${icon('mail')} In person or by mail</h3><p>Bring or mail a letter or the <a href="/guide/mvpd-complaint-en.pdf#page=5">MV-IA-1 complaint form (PDF, pp. 5–6)</a>. The packet lists intake hours Monday through Friday, 9 a.m. to 5 p.m. You can also fax it to 914-663-4307.</p><address>Internal Affairs Unit<br>Mount Vernon Police Department<br>2 Roosevelt Square North<br>Mount Vernon, NY 10550</address></div></div>
<details open><summary>How do I complete MV-IA-1?</summary><p>On page 5, enter the date, time, exact location and incident number if known. Include any officer names, badge or car numbers and witness details. Describe the events in order. Continue on page 6 or attach a sheet. Sign, date and add the time. Leave official sections blank and keep a copy.</p></details>
<details><summary>Who can file?</summary><p>Anyone can file. MVPD asks people under 18 to bring a parent or guardian when visiting Internal Affairs. For a dispute over a traffic or parking ticket, contact the court handling the ticket.</p></details>
<details open><summary>Which email address should I use?</summary><p>${ct.fileContact}</p><p><a href="${o.ia}">City’s Internal Affairs page</a> · <a href="${o.filing}">Police Form Center</a></p></details>
<details><summary>Can I remain anonymous?</summary><p>Yes. Without a way to contact you, investigators may be unable to clarify details or send updates. See <a href="${o.ia}">Internal Affairs guidance</a>.</p></details></section>
<section id="process">
<div class="flowtitle"><div><p class="eyebrow">Mount Vernon, New York</p><h2>Civilian complaint process</h2></div>
<a class="btn btn-outline-primary no-print" href="/guide/mvpd-complaint-process.pdf" download>Download PDF</a></div>
<figure class="flow" aria-label="Complaint process and possible paths">
<div class="pathway">
<div class="node start"><b>File a complaint</b><span>Use the City’s form or call <span style="white-space:nowrap">(914) 665-2599.</span> You can file anonymously.</span></div>
<div class="branch"><div class="node"><b>Does this concern MVPD?</b><span>Staff check which department should handle the complaint.</span></div>
<div class="route"><b>Other agency</b><span>MVPD forwards the complaint to the appropriate police or City department.</span></div></div>
<div class="branch"><div class="node"><b>MVPD assigns the case</b><span>The Chief’s office records the written complaint and assigns it to a commanding officer or Internal Affairs.</span></div>
<div class="route"><b>First contact</b><span>The City’s guide says to expect contact within two business days if the investigator can reach you.</span></div></div>
<div class="branch"><div class="node"><b>Is mediation an option?</b><span>The investigator can discuss mediation if the case is eligible. Both parties must agree.</span></div>
<div class="route"><b>Voluntary mediation</b><span>A professional mediator leads a confidential discussion. Completing mediation closes the complaint.</span></div></div>
<div class="node"><b>Investigation</b><span>Without mediation, the investigator interviews witnesses, collects evidence and writes a report.</span></div>
<div class="node"><b>Chief’s review</b><span>The Chief reviews the report and sends recommendations to the Commissioner of Public Safety.</span></div>
</div>
<div class="outcomes"><b>Possible findings</b>
<dl><div><dt>Substantiated</dt><dd>Evidence supported the complaint.</dd></div>
<div><dt>Unsubstantiated</dt><dd>Investigators could not verify the complaint.</dd></div>
<div><dt>Exonerated</dt><dd>The conduct occurred, but MVPD found no wrongdoing.</dd></div>
<div><dt>Unfounded</dt><dd>MVPD found the reported event did not happen.</dd></div>
<div><dt>Procedural</dt><dd>The concern involved a policy or technique.</dd></div></dl></div>
<div class="node finish"><b>Notification and follow-up</b><span>After final endorsement, Internal Affairs cases require a written classification. Keep the notice. You may request the full file under the Freedom of Information Law.</span></div>
<figcaption>The City’s booklet describes a typical 30–90 day investigation. Procedure 2.061-2 separately calls for a report within 15 days. Neither time frame guarantees a decision by a particular date.</figcaption>
</figure>
<div class="source flow-source">Independent guide by Vernon Watch · December 13, 2026<br>City sources &nbsp; <a href="${o.ia}">Internal Affairs</a> · <a href="${o.notice}">Article VII-8 §4</a> · <a href="${o.booklet}#page=4">Complaint booklet, p. 4</a> · <a href="${o.procedure}#page=2">Procedure 2.061-2, pp. 2–3</a></div>
</section>
<section id="status"><h2>Check your complaint status</h2><p>Contact your assigned investigator or call Internal Affairs at ${phone}. Have your reference number, filing date and incident date handy. This archive has no access to open investigations or private status information.</p></section>
<section id="complaint-file"><p class="eyebrow">After your complaint</p><h2>${ct.fileLink}</h2>
<p>${ct.fileRight}</p><h3>What notice will I receive?</h3><p>${ct.resultNotice}</p><p>${ct.noticeCaveat}</p>
<div class="docs mb-3"><a href="${o.notice}">Article VII-8 §4 · revised October 2, 2023</a><a href="${o.generalNotice}">Procedure 2.061-2 §5(E) · revised September 16, 2020</a><a href="/guide/mvpd-complaint-en.pdf#page=4">Complaint booklet, p. 4</a><a href="${o.repeal}">Court of Appeals on the repeal of §50-a</a></div>
<div class="filing"><label for="file-request" class="fw-bold">Sample request for the entire file</label><p class="mt-2">Replace the bracketed details on the City’s form. This page sends nothing.</p>
<textarea id="file-request" rows="9" class="form-control mb-3" readonly>${ct.fileSample}</textarea>
<div class="d-flex flex-wrap gap-2"><button type="button" id="copy-file" class="btn btn-outline-primary">Copy complaint request</button>${go(o.foil,'Send your request to the City')}</div>
<p id="file-message" role="status"></p></div>
<div id="request-rights" class="mt-4"><h3>Response times and appeals</h3>
<p>${ct.fileTiming}</p><h3>What can the City withhold?</h3><p>${ct.fileRedactions}</p>
<h3>What if the City says no or stays silent?</h3><p>${ct.fileAppeal}</p><p><a href="#court">Court review if the City withholds records</a></p>
<div class="docs"><a href="${o.disciplinary}">New York Public Officers Law §86</a><a href="${o.access}">§87(2)</a><a href="${o.deadlines}">§89(3)–(4)</a><a href="${o.rules}">State guidance and sample appeals</a></div></div>
<p class="mt-3">${ct.fileBodyCam} <a href="#footage">Body-worn camera request</a></p></section>
<section id="court"><h2>Court review if the City withholds records</h2><p>If the City denies your request for body-worn camera footage or a complaint file, or misses a response deadline, first appeal in writing under New York’s Freedom of Information Law (FOIL) within 30 days. If the City denies the appeal or fails to decide it within 10 business days of receipt, you may seek review in New York State Supreme Court under Article 78. Act promptly. The usual filing period is four months from a final, binding decision. The start date may depend on the facts.</p><p>A writ of mandamus is a court order to carry out a required duty. You can ask for this relief under Article 78 when you have a clear right and the agency has no discretion about performing that duty. A judge can also review a denial. Disclosure is not automatic. Records may be exempt or may not exist.</p><p>File one verified petition, which is a petition whose facts you formally affirm. Include your request, correspondence, appeal and proof of dates. Usually you prepare a notice of petition. A judge may instead sign an order to show cause. File a Request for Judicial Intervention (RJI) for judge assignment according to the clerk’s instructions.</p><p>Have someone aged 18 or older who is not a party serve the required papers on each respondent. For personal service on the City of Mount Vernon, an authorized recipient can be the mayor, comptroller, treasurer, city counsel or city clerk. Serve the notice and verified petition with supporting papers, or follow the signed order. Follow court instructions for the RJI and file proof of service. Check both filing and service deadlines immediately with a New York lawyer or court help center.</p><div class="docs"><a href="https://www.nysenate.gov/legislation/laws/PBO/89">FOIL §89</a><a href="https://www.nysenate.gov/legislation/laws/CVP/7803">§7803</a><a href="https://www.nysenate.gov/legislation/laws/CVP/7804">§7804</a><a href="https://www.nysenate.gov/legislation/laws/CVP/217">§217</a><a href="https://www.nysenate.gov/legislation/laws/CVP/304">§304</a><a href="https://www.nysenate.gov/legislation/laws/CVP/403">§403</a><a href="https://www.nysenate.gov/legislation/laws/CVP/311">§311</a><a href="https://www.nysenate.gov/legislation/laws/CVP/2103">§2103</a><a href="https://www.nysenate.gov/legislation/laws/CVP/306">§306</a><a href="https://www.nysenate.gov/legislation/laws/CVP/306-B">§306-B</a><a href="https://www.nycourts.gov/rules/rule/section-2026-request-judicial-intervention">RJI</a></div></section>
<section id="basics"><h2>Department basics</h2><p><a href="/records-room/">Reading Room</a></p>
${residentBasics.map(([label,,url,question,answer],i)=>'<details class="border-bottom py-3"'+(i===0?' open':'')+'><summary class="fw-semibold">'+question+'</summary><p class="mt-3">'+answer+'</p><div class="docs"><a href="'+url+'">'+label+'</a>'+(i===0?'<a href="'+stateAnnual+'">2024 state report, p. 12</a>':'')+'</div></details>').join('')}</section>
<section id="rights"><p class="eyebrow">Police encounters in New York</p><h2>Stopped or arrested by police</h2>
<div class="filing"><h3>Request footage right away</h3><p>${rightsLead}</p><p>${retentionNote}</p>
<div class="d-flex flex-wrap gap-2 align-items-center">${go(o.foil,'File with the City')}<a href="#footage">View the request template</a></div></div>
${rightsSteps.map(([heading,body],i)=>'<details class="border-bottom py-3"'+(i===0?' open':'')+'><summary class="fw-semibold">'+heading+'</summary><p class="mt-2 mb-0">'+body+'</p></details>').join('')}
<p class="small mt-3">${legalNote}</p>
<div class="docs"><a href="https://www.nysenate.gov/legislation/laws/CPL/690.50">New York search warrants, §690.50</a>
<a href="https://www.nysenate.gov/legislation/laws/CPL/140.10">Arrests without a warrant, §140.10</a>
<a href="https://www.nycourts.gov/help/criminal/criminal-trial">New York Courts on criminal trials</a>
<a href="https://www.nycourts.gov/help/criminal/basic-steps-criminal-case">Stages of a criminal case</a>
<a href="https://www.nycourts.gov/REPORTER/3dseries/2013/2013_23225.htm">The roles of the prosecutor and judge</a>
<a href="https://www.nycourts.gov/courts/9th-judicial-district/mount-vernon-city-court">Mount Vernon City Court contacts</a>
<a href="https://www.aclu.org/know-your-rights/stopped-by-police">ACLU guide to police stops</a>
<a href="https://www.nyclu.org/resources/know-your-rights/what-do-if-youre-stopped-police">NYCLU guide to police encounters</a>
<a href="https://www.archives.gov/founding-docs/bill-of-rights-transcript">U.S. Bill of Rights, Amendments IV and V</a>
<a href="https://www.nysenate.gov/legislation/laws/CVR/79-P">New York Civil Rights Law §79-p on recording police</a>
<a href="https://www.archives.nysed.gov/records/local-government-record-schedule/law-enforcement-miscellaneous">New York State Archives retention schedule, item 1280</a>
<a href="/guide/mvpd-body-camera-policy.pdf#page=11">MVPD Procedure 3.170, pp. 11–12, revised February 2019</a></div></section>
<section id="footage"><p class="eyebrow">Freedom of Information Law</p><h2>Request body-camera footage</h2><p><a href="#complaint-file">Request the complaint file instead</a></p><p>Request the recordings and their audit trails immediately after the encounter. <a href="#rights">Check retention periods and your rights.</a> Copy the sample below and replace the bracketed details on the City’s FOIL form. This page sends nothing to the City.</p>
<p>If the online form is unavailable, call the <a href="https://www.mountvernonny.gov/199/Law">City’s Law Department</a> at <a href="tel:+19146652366">914-665-2366</a> for filing help. You can also use the <a href="https://www.mountvernonny.gov/DocumentCenter/View/559/Freedom-of-Information-Act-Request-PDF">City’s printable FOIL form</a>.</p>
<label for="request">Sample FOIL request</label><textarea id="request" rows="10" class="form-control my-2" readonly>${footageRequest}</textarea>
<div class="d-flex flex-wrap gap-2 mt-3"><button type="button" id="copy-request" class="btn btn-outline-primary">Copy template</button>${go(o.foil,'Open the City’s FOIL form')}</div><p id="copy-message" role="status"></p>
<p><a href="#request-rights">Response times and appeals</a></p><p><a href="#court">If the City does not provide the footage</a></p></section>
<section id="audit"><h2>How to read an audit trail</h2><p>${camExplanation}</p>
<p>Ask for existing logs for each recording, including the evidence ID, time zone, retention category and any holds. The policy in force on the date of the incident may differ from this historical copy.</p>
<p>${idsExplanation}</p>
<div class="docs"><a href="/guide/mvpd-body-camera-policy.pdf#page=9">MVPD Procedure 3.170 · February 2019 · PDF, page 9</a>
<a href="/guide/axon-user-identifiers.pdf">Axon Evidence guide · June 2022 · PDF excerpt, page 328</a>
<a href="${o.policy}">City’s published camera policy</a></div></section>
<section id="report"><p class="eyebrow">Historical documents</p><h2>Justice Department investigation</h2>
<div class="notice"><strong>May 21, 2025 update</strong><p>DOJ <a href="${o.update}">announced it would close the investigation and retract its constitutional findings</a>. The December 2024 report is included here for historical reference.</p></div>
<p>${reportSummary}</p>
<div class="docs"><a href="/guide/doj-mount-vernon-2024.pdf">Read the December 2024 report · PDF, 35 pages</a>
<a href="${o.report}">Justice Department source</a><a href="/#assistant">Ask records chat about the report</a></div></section>
<section id="city"><h2>City contacts</h2><p>${mayorInfo} See the <a href="${o.mayor}">Mayor’s Office</a> for updates.</p>
<p>For police complaints, contact <a href="${o.ia}">Internal Affairs</a> at ${phone}.</p></section></article>
</div></div></div></main>`+footer+'</body></html>');


writeFileSync('site/404.html',readFileSync('not-found.html','utf8'));
