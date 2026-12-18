// A failed public navigation gets an offline message. Searches, PDFs, chat and
// admin requests use the network as usual. No private or public record cache.
self.addEventListener('install',e=>e.waitUntil(self.skipWaiting()));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
 const {request}=event,url=new URL(request.url);
 // A saved bare link can still have a four-hour HTTP cache entry. Ask the
 // server for the latest edition even on devices that opened the old copy.
 if(request.method==='GET'&&url.origin===self.location.origin&&!url.searchParams.has('v')&&
    /^\/library\/(?:2026|decisions)\/[^/]+\.pdf$/i.test(url.pathname)){
  event.respondWith(fetch(request,{cache:'reload'}));
  return;
 }
 if(request.method!=='GET'||request.mode!=='navigate'||url.origin!==self.location.origin||
    !/^\/(?:es\/)?(?:(?:library|records-room(?:\/department)?|resources|news|guide|app)\/)?$/.test(url.pathname))return;
 event.respondWith(fetch(request).catch(()=>{
  const es=url.pathname.startsWith('/es/');
  return new Response('<!doctype html><html lang="'+(es?'es':'en')+'"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Vernon Watch</title><body style="font:18px/1.6 system-ui;margin:10%;color:#0a2b64"><h1>Vernon Watch</h1><p>'+(es?'Sin conexión. Conéctese a internet para abrir los registros.':'You’re offline. Reconnect to open the records.')+'</p><a href="'+url.pathname+'">'+(es?'Volver a intentar':'Try again')+'</a></body></html>',{status:503,headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'}});
 }));
});
