import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
const items=JSON.parse(readFileSync('news.json'));
const escape=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const date=(s,lang)=>new Date(s+'T12:00:00Z').toLocaleDateString(lang==='en'?'en-US':'es-ES',{month:'long',day:'numeric',year:'numeric',timeZone:'UTC'});
export const moreTranslations={};
for(const row of items){
 moreTranslations[date(row.date,'en')]=date(row.date,'es');
 moreTranslations[row.source]=row.source==='U.S. Department of Justice'?'Departamento de Justicia de EE. UU.':row.source;
 row.en.forEach((s,i)=>moreTranslations[escape(s)]=escape(row.es[i]));
}
const card=(r,short)=>`<article class="story"><div class="story-meta"><time datetime="${r.date}">${date(r.date,'en')}</time><span>${r.source}</span></div>
<${short?'h3':'h2'}><a href="${escape(r.url)}" rel="noopener noreferrer">${escape(r.en[0])}</a></${short?'h3':'h2'}>${short?'':'<p>'+escape(r.en[1])+'</p>'}</article>`;
export const featured=`<section class="container latest mb-5" aria-labelledby="latest"><div class="d-flex justify-content-between align-items-center mb-3 gap-2 flex-wrap"><h2 class="m-0" id="latest">MVPD news</h2><a href="/news/">All news →</a></div><div class="stories">${items.slice(0,3).map(r=>card(r,true)).join('')}</div></section>`;
export function extras(head,footer){
 for(const folder of ['news','app','es/app','es/news'])mkdirSync('site/'+folder,{recursive:true});
 writeFileSync('site/news/index.html',head('news')+`<div class="container portal news-layout"><div class="panel news-list">
 <section id="wire" hidden><h2>Official headlines in English</h2><small id="checked"></small><ul id="headlines"></ul></section>
 <div class="d-flex flex-wrap align-items-center justify-content-between gap-2"><strong>Selected coverage</strong><a href="/news/feed.xml" class="rss">RSS feed</a></div>
 ${items.map(r=>card(r,false)).join('')}
 <p class="small text-secondary mb-0">Headlines link to the original publishers. News reports are separate from the police records and do not count as disciplinary findings.</p></div></div></main>`+footer+'</body></html>');
 writeFileSync('site/app/index.html',head('app')+`<section class="container portal app-layout"><div class="panel p-4 p-md-5"><div class="row gy-4 align-items-center">
 <div class="col-md-7"><h2>Install Vernon Watch</h2><p>Open the archive from your home screen. An internet connection is required to search records and use chat.</p>
 <button id="install" class="btn btn-primary mb-3" hidden>Install app</button><p role="status" id="installed" hidden>Vernon Watch is open as an app.</p>
 <h3>iPhone or iPad</h3><p>Open this page in Safari. Tap Share, choose Add to Home Screen, then tap Add.</p>
 <h3>Android or desktop</h3><p>In Chrome or Edge, use the browser menu to install Vernon Watch or add it to your home screen.</p>
 <a class="btn btn-outline-primary" href="/">Open Vernon Watch</a></div>
 <div class="col-md-5 text-center"><img class="qr" alt="QR code for vernonwatch.com" src="/vernon-watch-qr.svg" width="234" height="234"><p class="mb-1 fw-semibold">vernonwatch.com</p><a download href="/vernon-watch-qr.svg">Download QR code</a></div></div><div class="mt-4 border-top pt-4" id="support"><h2>iPhone and iPad support</h2><p>For help, corrections or privacy requests, email <a href="mailto:support@914labs.dev">support@914labs.dev</a>.</p><p>Include the app version and the screen where you ran into trouble. Leave out private information.</p><h2 id="privacy">Privacy in the iOS app</h2><p>914 Labs provides the native app without an account, ads or tracking. Searches and questions for Archie stay on your device. The app stores your language choice and does not save a chat history. Clear removes the conversation. Deleting the app removes its local settings.</p><p>Links you open in a browser follow the privacy policies of the sites you visit. The web version of Archie uses Cloudflare to process questions. If you email support, we use the information you send to respond to your request. You can ask us to delete it at the same address.</p></div></div></section></main>`+footer+'</body></html>');
 for(const lang of ['en','es']){
  const es=lang==='es',root=es?'/es/':'/',name=es?'Noticias del MVPD':'MVPD news';
  const site='https://vernonwatch.com'+root;
  const desc=es?'Noticias seleccionadas sobre la policía de Mount Vernon, Nueva York.':'Selected news about Mount Vernon police in New York.';
  const longTitle=es?'Registros de la policía de Mount Vernon':'Mount Vernon Police Records';
  const shortcuts=[['library/',es?'Biblioteca de quejas':'Complaint Library'],['guide/',es?'Quejas':'Complaints'],['news/',name]].map(([url,name])=>({name,url:root+url}));
  writeFileSync('site'+root+'manifest.webmanifest',JSON.stringify({id:'/',lang,name:'Vernon Watch',short_name:'Vernon Watch',description:longTitle,start_url:root,scope:'/',display:'standalone',background_color:'#f4f7fc',theme_color:'#092556',icons:[180,192,512].map(n=>({src:'/icon-'+n+'.png',sizes:n+'x'+n,type:'image/png',purpose:n===512?'any maskable':'any'})),shortcuts},null,2));
  const xml=items.map(r=>`<item><title>${escape(r[lang][0])}</title><link>${escape(r.url)}</link><guid isPermaLink="true">${escape(r.url)}</guid><pubDate>${new Date(r.date+'T12:00:00Z').toUTCString()}</pubDate><description>${escape(r[lang][1])} (${escape(es?moreTranslations[r.source]:r.source)})</description></item>`).join('\n');
  writeFileSync('site'+root+'news/feed.xml',`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Vernon Watch · ${name}</title><link>${site}news/</link><atom:link href="${site}news/feed.xml" rel="self" type="application/rss+xml"/><description>${desc}</description><language>${lang}</language>${xml}</channel></rss>`);
 }
}
