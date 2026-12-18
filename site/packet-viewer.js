(function setupPacketViewer(){
 'use strict';
 const es=document.documentElement.lang==='es';
 const t=(en,sp)=>es?sp:en;
 const pageLabel=t('Page','Página'),of=t('of','de');
 const version='6.5.438';
 const vendor='/vendor/pdfjs/';
 let dialog,ui,active,library;
 function parsePacket(href){
  try{
   const url=new URL(href,location.href);
   const allowed=/^\/library\/(?:2026\/(?:\d{3}[A-D]?|memo)|decisions\/[a-f0-9]{20}|originals\/(?:CC-2023-MV-5805|[a-f0-9]{20}))\.pdf$/;
   if(url.origin!==location.origin||url.username||url.password||!allowed.test(url.pathname)||
      (url.search&&!/^\?v=[a-f0-9]{8,64}$/i.test(url.search))||
      (url.hash&&!/^#page=[1-9]\d{0,3}$/.test(url.hash)))return null;
   return url;
  }catch{return null}
 }
 async function loadLibrary(){
  const worker=vendor+'pdf.worker.min.js?v='+version;
  // The database runs PDF.js on the main thread under its stricter policy.
  const database=/^\/(?:es\/)?database(?:\/|$)/.test(location.pathname);
  const [pdf]=await Promise.all([import(vendor+'pdf.min.js?v='+version),database?import(worker):null]);
  pdf.GlobalWorkerOptions.workerSrc=worker;
  return pdf;
 }
 function engine(){
  return library??=loadLibrary().catch(error=>{library=null;throw error});
 }
 // Warm the reader code on intent, never the document or a third-party URL.
 function prepare(event){
  if(library||navigator.connection?.saveData)return;
  const link=event.composedPath().find(node=>node instanceof HTMLAnchorElement);
  if(link&&parsePacket(link.href))engine().catch(()=>{});
 }
 for(const type of ['focusin','pointerover'])document.addEventListener(type,prepare,{passive:true});
 function mount(){
  dialog=document.createElement('dialog');
  dialog.id='packet-viewer';
  dialog.setAttribute('aria-labelledby','packet-title');
  dialog.innerHTML=`
   <style>
    #packet-viewer{--paper:#0a2753;position:fixed;inset:0;width:min(1120px,96vw);height:94vh;height:94dvh;max-width:100vw;max-height:none;padding:0;margin:auto;border:0;border-radius:15px;overflow:hidden;background:#fff;color:var(--paper);font:1rem/1.4 system-ui,sans-serif;box-shadow:0 16px 90px #00132786}
    #packet-viewer[open]{display:flex;flex-direction:column}
    #packet-viewer #packet-scroll{flex:1 1 auto}
    #packet-viewer::backdrop{background:#041e40ac}
    #packet-viewer :is(button,a,input){box-sizing:border-box;min-height:44px;font-size:1rem;line-height:1.2;font-weight:600}
    #packet-viewer :focus-visible{outline:3px solid #ec8a12;outline-offset:2px}
    #packet-viewer button,#packet-viewer input{color:var(--paper);background:#fff;border:1px solid #bbcbe1;border-radius:8px;text-align:center;padding:6px;min-width:44px}
    #packet-viewer button{cursor:pointer}
    #packet-viewer button:hover:enabled{background:#e9f1ff;color:#003cad}
    #packet-viewer button:disabled{opacity:.46;cursor:auto}
    #packet-viewer .pv-row{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px 12px;padding:7px 15px}
    #packet-viewer .pv-head{background:var(--paper);color:#fff;flex-wrap:nowrap;justify-content:space-between;gap:12px}
    #packet-viewer #packet-title{font:700 1.08rem/1.3 system-ui,sans-serif;color:inherit;overflow-wrap:anywhere;margin:0;max-height:4em;overflow:auto}
    #packet-viewer #packet-close{padding:7px 13px;white-space:nowrap}
    #packet-viewer .pv-tools{justify-content:space-between;font-variant-numeric:tabular-nums}
    #packet-viewer .pv-group{display:flex;align-items:center;gap:6px}
    #packet-viewer .pv-group button{font-size:1.35rem}
    #packet-viewer #packet-page{width:3.1rem;padding:3px;appearance:textfield;-moz-appearance:textfield}
    #packet-page::-webkit-inner-spin-button,#packet-page::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}
    #packet-viewer #packet-fit{font-size:.93rem;min-width:9rem}
    #packet-viewer #packet-scroll{position:relative;min-height:0;min-width:0;overflow:auto;overscroll-behavior:contain;background:#dce4ee;padding:10px;scrollbar-gutter:stable}
    #packet-viewer #packet-scroll:focus-visible{outline-offset:-4px}
    #packet-viewer #packet-canvas{display:block;max-width:none;margin:0 auto;background:white;box-shadow:0 2px 10px #092e5a2a}
    #packet-viewer #packet-status:not(:empty){width:fit-content;max-width:95%;padding:12px 18px;margin:1.5rem auto;border-radius:10px;text-align:center;background:#fff}
    #packet-viewer #packet-status:empty{position:absolute}
    #packet-viewer #packet-progress{display:block;accent-color:#0644a5;width:min(22rem,85%);height:10px;margin:-.75rem auto 1.2rem}
    #packet-viewer #packet-retry{display:block;margin:0 auto;padding-inline:16px}
    #packet-viewer #packet-progress[hidden],#packet-viewer #packet-retry[hidden]{display:none}
    #packet-viewer .pv-links{padding-block:3px;gap:3px 22px}
    #packet-viewer #packet-cited{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px 14px;padding:7px 15px;background:#fff3d6;color:var(--paper);text-align:center}
    #packet-viewer #packet-cited[hidden]{display:none}
    #packet-viewer #packet-first{padding:6px 14px;white-space:nowrap}
    #packet-viewer a{display:inline-flex;align-items:center;color:#0345ae;text-underline-offset:3px}
    #packet-viewer a[hidden]{display:none}
    @media(max-width:640px),(max-height:530px){
     #packet-viewer{width:100vw;height:100vh;height:100dvh;border-radius:0;padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left)}
     #packet-viewer .pv-row{padding:4px 7px;gap:4px 8px}
     #packet-viewer .pv-tools{justify-content:center}
     #packet-viewer #packet-title{font-size:.98rem}
     #packet-viewer #packet-scroll{padding:6px}
     #packet-viewer .pv-links{gap:0 14px;padding-block:0}
     #packet-viewer a{font-size:.92rem}
    }
   </style>
   <div class="pv-row pv-head">
    <h2 id="packet-title"></h2>
    <button type="button" id="packet-close" autofocus>${t('Close','Cerrar')} <span aria-hidden="true">×</span></button>
   </div>
   <div class="pv-row pv-tools">
    <div class="pv-group">
     <button type="button" id="packet-prev" aria-label="${t('Previous page','Página anterior')}">‹</button>
     <label for="packet-page">${pageLabel}</label>
     <input id="packet-page" type="number" min="1" step="1" inputmode="numeric" enterkeyhint="go" autocomplete="off">
     <span>${of} <span id="packet-total"></span></span>
     <button type="button" id="packet-next" aria-label="${t('Next page','Página siguiente')}">›</button>
    </div>
    <div class="pv-group">
     <button type="button" id="packet-zoom-out" aria-label="${t('Zoom out','Alejar')}">−</button>
     <button type="button" id="packet-fit"></button>
     <button type="button" id="packet-zoom-in" aria-label="${t('Zoom in','Acercar')}">+</button>
    </div>
   </div>
   <div id="packet-cited" role="status" hidden><span id="packet-cited-text"></span><button type="button" id="packet-first">${t('Start at page 1','Empezar en la página 1')}</button></div>
   <div id="packet-scroll" tabindex="0" role="region" aria-label="${t('Scanned document','Documento escaneado')}">
    <div id="packet-status" role="status" aria-live="polite"></div>
    <progress id="packet-progress" aria-labelledby="packet-status" hidden></progress>
    <button type="button" id="packet-retry" hidden>${t('Try again','Volver a intentar')}</button>
    <div id="packet-content"></div>
   </div>
   <div class="pv-row pv-links">
    <a id="packet-original" data-packet-direct target="_self">${t('Open original PDF','Abrir PDF original')}</a>
    <a id="packet-download" data-packet-direct download>${t('Download','Descargar')}</a>
   </div>`;
  document.body.append(dialog);
  ui={};
  for(const node of dialog.querySelectorAll('[id]'))ui[node.id.slice(7)]=node;
  ui.close.onclick=()=>dialog.close();
  ui.retry.onclick=()=>window.openPacketViewer(active.url,active.page,ui.title.textContent);
  ui.first.onclick=()=>navigate(1);
  ui.prev.onclick=()=>navigate(active.page-1);
  ui.next.onclick=()=>navigate(active.page+1);
  ui['zoom-in'].onclick=()=>zoom(.25);
  ui['zoom-out'].onclick=()=>zoom(-.25);
  ui.fit.onclick=()=>zoom(0);
  ui.page.onchange=()=>navigate(ui.page.valueAsNumber);
  // Keep clicks on this modal from dismissing the conversation underneath.
  dialog.addEventListener('click',event=>event.stopPropagation());
  dialog.addEventListener('close',()=>{if(!dialog.open)release()});
  dialog.addEventListener('keydown',event=>{
   if(event.key==='Escape'){event.stopPropagation();return}
   if(!active?.pdf||event.altKey||event.ctrlKey||event.metaKey)return;
   if(event.target===ui.page){
    if(event.key==='Enter'){
     event.preventDefault();
     navigate(ui.page.valueAsNumber);
     ui.scroll.focus({preventScroll:true});
    }
    return;
   }
   switch(event.key){
    case 'PageDown':case 'ArrowRight':navigate(active.page+1);break;
    case 'PageUp':case 'ArrowLeft':navigate(active.page-1);break;
    case 'Home':navigate(1);break;
    case 'End':navigate(active.pdf.numPages);break;
    case '+':case '=':zoom(.25);break;
    case '-':zoom(-.25);break;
    case '0':zoom(0);break;
    default:return;
   }
   event.preventDefault();
  });
  new ResizeObserver(()=>{
   const job=active;
   if(!job?.pdf||job.failed||!dialog.open||job.width===ui.scroll.clientWidth)return;
   clearTimeout(job.resize);
   job.resize=setTimeout(()=>{if(active===job&&dialog.open)render(job,true)},130);
  }).observe(ui.scroll);
 }
 function update(job){
  const total=job.pdf?.numPages;
  ui.page.disabled=!total;
  ui.page.max=total||job.page;
  ui.page.value=job.page;
  ui.total.textContent=total||'…';
  ui.prev.disabled=!total||job.page<=1;
  ui.next.disabled=!total||job.page>=total;
  ui['zoom-in'].disabled=!total||job.zoom>=3;
  ui['zoom-out'].disabled=!total||job.zoom<=.5;
  ui.fit.disabled=!total;
  ui.fit.textContent=t('Fit width','Ajustar ancho')+' · '+Math.round(job.zoom*100)+'%';
  const cited=job.citedPage>1&&job.page===job.citedPage;
  ui.cited.hidden=!cited;
  if(cited)ui['cited-text'].textContent=t('This link cited page '+job.citedPage+', so the viewer opened there instead of at page 1.','Este enlace citaba la página '+job.citedPage+', así que el visor se abrió allí y no en la página 1.');
  ui.original.href=job.url+'#page='+job.page;
  ui.download.href=job.url;
 }
 function navigate(number){
  if(!active?.pdf)return;
  const page=Number.isInteger(number)?Math.min(active.pdf.numPages,Math.max(1,number)):active.page;
  if(active.page===page){ui.page.value=page;return}
  active.page=page;
  render(active,false);
 }
 function zoom(step){
  if(!active?.pdf)return;
  const scale=step?Math.max(.5,Math.min(3,active.zoom+step)):1;
  if(scale===active.zoom)return;
  active.zoom=scale;
  render(active,true);
 }
 function discard(canvas){
  if(!canvas)return;
  canvas.width=canvas.height=0;
  canvas.remove();
 }
 function stop(job){
  clearTimeout(job.resize);
  clearTimeout(job.stall);
  job.controller.abort();
  job.task?.cancel();
  const worker=job.worker;
  if(job.loading)job.loading.destroy().catch(()=>{}).finally(()=>worker?.destroy());
  else worker?.destroy();
  job.loading=job.worker=job.pdf=null;
  discard(ui.content.firstElementChild);
 }
 function release(){
  const job=active;
  if(!job)return;
  active=null;
  stop(job);
  document.documentElement.style.overflow=job.overflow;
  if(job.trigger?.isConnected)job.trigger.focus({preventScroll:true});
 }
 function problem(job,timeout=false){
  if(active!==job||job.failed||!dialog.open)return;
  job.failed=true;
  stop(job);
  update(job);
  ui.status.textContent=(timeout?t('The preview stopped responding. ','La vista previa dejó de responder. '):t('The preview could not load. ','No se pudo cargar la vista previa. '))+
   t('Try again, open the original PDF or download it below.','Inténtelo de nuevo, abra el PDF original o descárguelo abajo.');
  ui.progress.hidden=true;
  ui.retry.hidden=false;
  ui.content.setAttribute('aria-busy','false');
  ui.scroll.scrollTop=0;
 }
 function watch(job){
  clearTimeout(job.stall);
  job.stall=setTimeout(()=>problem(job,true),18000);
 }
 const size=bytes=>bytes<1048576?Math.ceil(bytes/1024)+' KB':(bytes/1048576).toLocaleString(es?'es':'en',{maximumFractionDigits:1})+' MB';
 function received(job,amount){
  job.loaded+=amount;
  if(active!==job||job.failed||!dialog.open||ui.content.getAttribute('aria-busy')!=='true')return;
  watch(job);
  if(ui.progress.hidden||performance.now()-job.reported<160&&job.loaded<job.total)return;
  job.reported=performance.now();
  const progress=job.total?Math.min(1,job.loaded/job.total):0;
  ui.status.textContent=t('Loading page ','Cargando página ')+job.page+' · '+size(job.loaded)+(job.total?' '+of+' '+size(job.total):'');
  if(progress)ui.progress.value=progress;
 }
 async function render(job,preserve){
  const request=++job.sequence;
  const valid=()=>active===job&&!job.failed&&request===job.sequence&&dialog.open;
  watch(job);
  job.task?.cancel();
  const box=ui.scroll,previous=ui.content.firstElementChild;
  const x=preserve&&previous?(box.scrollLeft+box.clientWidth/2)/previous.offsetWidth:0;
  const y=preserve&&previous?box.scrollTop/previous.offsetHeight:0;
  job.width=box.clientWidth;
  update(job);
  ui.progress.hidden=!!(preserve&&previous);
  ui.progress.removeAttribute('value');
  if(!preserve||!previous){
   discard(previous);
   ui.status.textContent=t('Loading page ','Cargando página ')+job.page+'…';
  }
  ui.content.setAttribute('aria-busy','true');
  let canvas;
  try{
   const sheet=await job.pdf.getPage(job.page);
   if(!valid())return;
   const base=sheet.getViewport({scale:1});
   const cssWidth=Math.max(120,job.width-2*parseFloat(getComputedStyle(box).paddingLeft))*job.zoom;
   const cssHeight=cssWidth*base.height/base.width;
   // Cap the backing store on mobile Safari, even at 300% zoom.
   const density=Math.min(Math.max(devicePixelRatio||1,1.5),4096/Math.max(cssHeight,cssWidth),Math.sqrt(7500000/(cssHeight*cssWidth)));
   const viewport=sheet.getViewport({scale:cssWidth*density/base.width});
   canvas=document.createElement('canvas');
   canvas.width=Math.ceil(viewport.width);
   canvas.height=Math.ceil(viewport.height);
   canvas.style.width=cssWidth+'px';
   canvas.style.height=cssHeight+'px';
   canvas.id='packet-canvas';
   const label=pageLabel+' '+job.page+' '+of+' '+job.pdf.numPages;
   canvas.setAttribute('role','img');
   canvas.setAttribute('aria-label',label);
   const task=job.task=sheet.render({canvas,viewport,background:'#fff'});
   await task.promise;
   if(!valid()){discard(canvas);return}
   job.task=null;
   clearTimeout(job.stall);
   ui.progress.hidden=true;
   discard(previous);
   ui.status.textContent='';
   ui.content.append(canvas);
   ui.content.setAttribute('aria-busy','false');
   box.scrollLeft=x?x*cssWidth-box.clientWidth/2:0;
   box.scrollTop=y*cssHeight;
   sheet.cleanup();
  }catch{
   discard(canvas);
   if(valid())problem(job);
  }
 }
 // One request covers smaller packets. For larger PDFs, supply only the
 // ranges requested by the decoder. A plain 200 response also works on
 // servers without byte ranges. Only a selected file reaches this code.
 const chunk=1024*1024;
 async function readBytes(job,begin,end){
  const response=await fetch(job.url,{signal:job.controller.signal,mode:'same-origin',
   headers:{Range:'bytes='+begin+'-'+(end-1)},priority:'high'});
  if(!response.ok)throw Error('PDF unavailable');
  const part=response.status===206;
  const range=response.headers.get('Content-Range')?.match(/^bytes (\d+)-(\d+)\/(\d+)$/i);
  if(part&&(!range||Number(range[1])!==begin||Number(range[2])+1!==Math.min(end,Number(range[3]))))throw Error('Unexpected PDF range');
  const total=part?Number(range[3]):Number(response.headers.get('Content-Length'));
  if(begin===0)job.total=total;
  // These scanned packets often need many cross-reference round trips.
  // For medium-size files, bound the transfer to three requests in all.
  if(part&&begin===0&&total>end&&total<=12*chunk){
   const mid=total>5*chunk?Math.ceil((end+total)/2):total;
   const result=new Uint8Array(total);
   const fill=async (start,limit,pending)=>{
    const bytes=await pending;
    if(bytes.length!==limit-start)throw Error('Incomplete PDF');
    result.set(bytes,start);
   };
   await Promise.all([
    fill(0,end,readBody(job,response)),
    fill(end,mid,readBytes(job,end,mid)),
    mid<total&&fill(mid,total,readBytes(job,mid,total))
   ]);
   return result;
  }
  const data=await readBody(job,response);
  if(part&&(data.length!==Number(range[2])+1-begin||job.total!==total))throw Error('Incomplete PDF range');
  if(!part&&begin>0)return data.slice(begin,end);
  if(!part&&begin===0)job.total=data.length;
  return data;
 }
 async function readBody(job,response){
  const reader=response.body?.getReader();
  let data;
  if(reader){
   const chunks=[];
   let length=0;
   for(;;){
    const {done,value}=await reader.read();
    if(done)break;
    chunks.push(value);
    length+=value.byteLength;
    received(job,value.byteLength);
   }
   data=new Uint8Array(length);
   let offset=0;
   for(const value of chunks){data.set(value,offset);offset+=value.byteLength}
  }else{
   data=new Uint8Array(await response.arrayBuffer());
   received(job,data.length);
  }
  return data;
 }
 function source(pdf,job,bytes){
  if(bytes.length===job.total)return {data:bytes};
  const range=new pdf.PDFDataRangeTransport(job.total,bytes,true);
  range.requestDataRange=(begin,end)=>{
   readBytes(job,begin,end).then(data=>{
    if(!job.controller.signal.aborted)range.onDataRange(begin,data);
   }).catch(()=>problem(job));
  };
  range.abort=()=>job.controller.abort();
  return {range,rangeChunkSize:chunk/4,disableAutoFetch:true,disableStream:true};
 }
 async function load(job){
  try{
   const [pdf,bytes]=await Promise.all([
    engine().then(async pdf=>{
     if(job.controller.signal.aborted)return;
     job.worker=new pdf.PDFWorker();
     await job.worker.promise;
     return pdf;
    }),
    readBytes(job,0,chunk)
   ]);
   if(active!==job||job.failed||!dialog.open)return;
   job.loading=pdf.getDocument({
    ...source(pdf,job,bytes),worker:job.worker,wasmUrl:new URL(vendor,location.origin).href,
    useWasm:false,useWorkerFetch:true,enableXfa:false,isEvalSupported:false
   });
   job.pdf=await job.loading.promise;
   if(active!==job||job.failed||!dialog.open)return;
   job.page=Math.min(job.page,job.pdf.numPages);
   await render(job,false);
  }catch{problem(job)}
 }
 window.openPacketViewer=(href,page,title)=>{
  const url=parsePacket(href);
  if(!url||typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal)return false;
  const start=Number(page||url.hash.slice(6));
  url.hash='';
  if(!dialog)mount();
  let trigger=active?.trigger||document.activeElement;
  while(trigger?.shadowRoot?.activeElement)trigger=trigger.shadowRoot.activeElement;
  if(active)release();
  const job=active={
   trigger,url:url.href,overflow:document.documentElement.style.overflow,
   controller:new AbortController(),loaded:0,total:0,reported:-Infinity,
   page:Number.isSafeInteger(start)&&start>0?start:1,citedPage:Number.isSafeInteger(start)&&start>0?start:1,zoom:1,sequence:0
  };
  ui.title.textContent=title||t('Original complaint PDF','PDF original de la queja');
  ui.retry.hidden=true;
  ui.progress.hidden=false;
  ui.progress.removeAttribute('value');
  ui.status.textContent=t('Opening page ','Abriendo página ')+job.page+'…';
  ui.content.setAttribute('aria-busy','true');
  watch(job);
  update(job);
  document.documentElement.style.overflow='hidden';
  if(!dialog.open)dialog.showModal();
  ui.close.focus({preventScroll:true});
  load(job);
  return true;
 };
})();
 // Modified clicks and direct PDF URLs retain normal browser behavior.
 document.addEventListener('click',event=>{
  if(event.defaultPrevented||event.button!==0||event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  // The link may live in an open shadow root (Archie) or a record dialog.
  const link=event.composedPath().find(node=>node instanceof HTMLAnchorElement&&node.hasAttribute('href'));
  if(!link||link.closest("#packet-viewer")||link.hasAttribute("download")||link.origin!==location.origin||!window.openPacketViewer)return;
  if(!/^\/library\/(?:2026|decisions|originals)\/[a-z0-9-]+\.pdf$/i.test(link.pathname))return;
  const title=link.dataset.label||link.closest('article,dialog')?.querySelector('h3,#detail-title')?.textContent.trim();
  if(window.openPacketViewer(link.href,undefined,title||(document.documentElement.lang==='es'?'PDF original':'Original PDF')))event.preventDefault();
 });
