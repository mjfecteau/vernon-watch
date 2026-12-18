'use strict';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let catalogYear=0,documents=[],corpus=null,corpusPromise=null,selected=null,selectedPage=1;

const normalize=s=>String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const terms=()=>normalize($('#search')?.value||'').split(' ').filter(Boolean);
const matches=(text,words)=>{const tokens=' '+normalize(text)+' ';return words.every(w=>tokens.includes(' '+w+' '))};
// A record may have alternate filing labels. They never change its PDF link.
function matchingReference(doc,test){
 if(test(doc))return doc;
 const ref=doc.references.find(test);
 return ref?{...doc,title:ref.title}:doc;
}
const validUrl=value=>/^\/library\/originals\/(?:CC-2023-MV-5805|[a-f0-9]{20})\.pdf$/.test(value)?value:'';
const docById=id=>documents.find(r=>r.id===id);
function highlight(text,words){const tokens=[...new Set(words)].sort((a,b)=>b.length-a.length);if(!tokens.length)return esc(text);const re=new RegExp(tokens.map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|'),'ig');let result='',position=0;for(const m of String(text).matchAll(re)){result+=esc(text.slice(position,m.index))+'<mark>'+esc(m[0])+'</mark>';position=m.index+m[0].length}return result+esc(text.slice(position))}
async function loadCorpus(){if(corpus)return corpus;if(!corpusPromise)corpusPromise=fetch('/corpus.json?v=packet1').then(r=>{if(!r.ok)throw Error('The page-text collection could not be loaded.');return r.json()}).then(rows=>{corpus=new Map(rows.map(r=>[r.id,r.pages]));return corpus}).catch(e=>{corpusPromise=null;throw e});return corpusPromise}
function showRecord(id,page,openText=false){
 const r=docById(id);if(!r)return;
 // Older bookmarks can still open the exact source page in its current section.
 if(typeof inCollection==='function'&&!inCollection(r)){
  const base=document.documentElement.lang==='es'?'/es/':'/';
  location.replace(base+(departmentView?'library/':'records-room/department/')+'#record-'+r.id+'-'+(page||1));
  return;
 }
 selected=r;selectedPage=Math.max(1,Math.min(r.pages,page||1));
 $('#detail-content').innerHTML=recordSummary(r,selectedPage,!!page);
 const transcript=$('#transcript');
 transcript.addEventListener('toggle',()=>{if(transcript.open&&!$('#page-content').children.length)renderPage()});
 if(!$('#detail').open)$('#detail').showModal();
 $('#detail').scrollTop=0;
 if(openText){transcript.open=true;transcript.scrollIntoView({block:'start'})}
}
async function renderPage(){const r=selected,p=selectedPage;$('#page-number').value=p;$('#prev-page').disabled=p<=1;$('#next-page').disabled=p>=r.pages;$('#page-content').innerHTML='<p class="loading">Loading page text…</p>';try{await loadCorpus();if(selected!==r||selectedPage!==p)return;const row=(corpus.get(r.id)||[]).find(x=>x.page===p);$('#page-content').innerHTML=row?.text?`<p class="ocr-label">Page ${p} · Machine-transcribed OCR, not a verified quotation.</p><pre class="page-text">${typeof transcriptHighlight==='function'?transcriptHighlight(row.text):highlight(row.text,terms())}</pre>`:`<div class="review-page"><b>${summaryLabel('No transcript for page ','No hay transcripción para la página ')}${p}.</b><p>${summaryLabel('Read the scan in the original PDF.','Consulte la imagen en el PDF original.')}</p><a href="${esc(validUrl(r.url))}#page=${p}" target="_blank" rel="noopener">Open the source document</a></div>`}catch(e){if(selected===r)$('#page-content').innerHTML='<div class="review-page">'+esc(e.message)+' <button id="retry-page" class="load-ocr">Try again</button></div>'}}
$('#close-detail').addEventListener('click',()=>$('#detail').close());$('#detail').addEventListener('click',e=>{if(e.target===$('#detail')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)e.target.close()}});
$('#nav').addEventListener('click',()=>{if(window.bootstrap)bootstrap.Collapse.getInstance($('#nav'))?.hide()});
$('#detail').addEventListener('change',e=>{if(e.target.id==='page-number'){const p=Number(e.target.value);selectedPage=Number.isFinite(p)?Math.max(1,Math.min(selected.pages,Math.floor(p))):1;renderPage()}});
document.addEventListener('click',async e=>{const d=e.target.closest('[data-detail]');if(d)showRecord(d.dataset.detail,Number(d.dataset.page)||undefined,!!d.closest('.snippet'));if(e.target.id==='retry-page')renderPage();if(e.target.id==='prev-page'&&selectedPage>1){selectedPage--;renderPage()}if(e.target.id==='next-page'&&selectedPage<selected.pages){selectedPage++;renderPage()}if(e.target.id==='copy-citation'){try{await navigator.clipboard.writeText('Vernon Watch · '+summaryTitle(selected)+' — page '+selectedPage+' · '+new URL(validUrl(selected.url)+'#page='+selectedPage,location.origin).href);e.target.textContent='Citation copied'}catch{e.target.textContent='Select the source URL to copy it'}}});
fetch('/catalog.json?v=local3').then(r=>{if(!r.ok)throw Error();return r.json()}).then(data=>{catalogYear=Number(data.metadata.datasetDate.slice(0,4));
 documents=data.documents.filter(d=>validUrl(d.url)).map(d=>({...d,caseIds:[...new Set([...d.caseIds,...(libraryBasics.records[d.id]?.refs||[])])].filter(id=>catalogCaseYear(id,catalogYear))}));
 if(typeof render==='function')render();openCitation();if(typeof setupOfficers==="function")setupOfficers()}).catch(()=>{if(!$('#results-status')){$('#officer-status').textContent='Collection unavailable';return}$('#results-status').textContent='Collection unavailable';$('#results').innerHTML='<div class="empty">The record index could not be loaded. Please reload this page.</div>';$('#results').setAttribute('aria-busy','false')});

// Resolve chat citations against the public catalog, including after reload.
function openCitation(){
 const m=location.hash.match(/^#record-([a-f0-9]{20})-([1-9]\d{0,3})$/);
 if(m)showRecord(m[1],Number(m[2]));
}
window.addEventListener('hashchange',openCitation);
document.querySelector('#detail').addEventListener('close',()=>{
 if(location.hash.startsWith('#record-'))history.replaceState(null,'',$('#collection')?location.pathname+location.search:'#assistant');
});
// Look up additional full-name references without sending the typed name.
async function extraNamePages(name){
 if(!name||!name.includes(' ')||name.length>132)return [];
 const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(name));
 const digest=[...new Uint8Array(hash)].map(b=>b.toString(16).padStart(2,'0')).join('');
 const res=await fetch('/records-ai/name-matches',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({digest})});
 if(!res.ok)throw Error('Name lookup unavailable');
 const data=await res.json();
 return data.unverified===true?data.pages.filter(({id,page})=>docById(id)&&Number.isInteger(page)&&page>=1&&page<=docById(id).pages):[];
}
function nameNotice(box,text){
 box.replaceChildren();
 const note=document.createElement('p');note.className='mt-3 small text-secondary';note.textContent=text;box.append(note);
}
function renderNamePages(box,rows){
 box.replaceChildren();
 if(!rows.length)return;
 const region=document.createElement('section');
 region.className='mt-4 p-3 border rounded-3 bg-light';
 const h=document.createElement('h3');h.className='h6 text-primary';h.textContent='Possible matches in scanned pages';region.append(h);
 const note=document.createElement('p');note.className='small';
 note.textContent='Check these additional full-name matches in the original scans. They do not establish identity, role, misconduct or discipline and do not change roster counts.';region.append(note);
 for(const {id,page} of rows){
  const r=docById(id),row=document.createElement('div');row.className='border-top py-2';
  const button=document.createElement('button');button.type='button';button.className='btn btn-link text-start p-0 small';
  button.textContent=summaryTitle(r)+' · Page '+page;button.dataset.detail=id;button.dataset.page=page;
  const link=document.createElement('a');link.href=validUrl(r.url)+'#page='+page;link.target='_blank';link.rel='noopener noreferrer';link.className='d-block small mt-1';link.textContent='Original PDF';
  row.append(button,link);region.append(row);
 }
 box.append(region);
}
