import {splitRoom} from './resources-layout.js';
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const read=f=>readFileSync(f,'utf8');
const styles='<link rel="stylesheet" href="/masthead.css?v=collections2">';
const assets='<link rel="icon" href="/favicon.svg"><link rel="stylesheet" href="/bootstrap.min.css"><link rel="stylesheet" href="/site.css?v=room2"><script defer src="/bootstrap.bundle.min.js"></script><script defer src="/language.js?v=sections1"></script>';
const sections='<link rel="preload" href="/courthouse.webp" as="image"><script defer src="/section-nav.js"></script>';

// Use the localized home masthead for each public page. No client-side header swap.
export function renderSections(){
 for(const lang of ['en','es']){
  const es=lang==='es', base=es?'/es/':'/', other=es?'/':'/es/';
  const dir='site'+base;
  const home=read(dir+'index.html').replaceAll('v=home1','v=collections2');
  const shared=home.match(/<body>[\s\S]*?<\/nav>/)[0];
  const label=home.match(/<p class="kicker">[\s\S]*?<\/p>/)[0]
   .replace('class="kicker"','class="section-label"').replace(' Mount Vernon, NY','<span>Mount Vernon, NY</span>');
  function header(path){
   return shared.replace(/(<a class="locale" [^>]*href=")[^"]+"/,'$1'+other+path+'"')
    .replace('href="'+base+path+'" class="nav-link"','href="'+base+path+'" class="nav-link" aria-current="page"')
    .replace('<a class="navbar-brand"', '<a class="navbar-brand" aria-label="Vernon Watch · '+(es?'Buscar agentes':'Officer search')+'"');
  }
  function banner(title,deck=''){
   return '<div class="section-mast"><div class="home-width">'+label+title+deck+'</div></div>';
  }
  writeFileSync(dir+'index.html',home.replace('<link rel="stylesheet" href="/home.css',styles+'<link rel="stylesheet" href="/home.css'));
  for(const page of ['library/','guide/','news/','app/']){
   const file=dir+page+'index.html';
   const html=read(file);
   const old=html.match(/<div class="banner short">[\s\S]*?<\/div><\/div>/)[0];
   const title=old.match(/<h1>.*?<\/h1>/)[0];
   const description=old.match(/<p class="deck">.*?<\/p>/)[0];
   const shortcuts=old.match(/<a href=[\s\S]*?<\/a>/)?.[0]||'';
   const body=html.replace('</head>',styles+sections+'</head>')
    .replace(/<body>[\s\S]*?<\/nav>/,()=>header(page))
    .replace(old,()=>banner(title,description+shortcuts));
   assert(body.includes('class="section-mast"'));
   writeFileSync(file,body);
  }
  const title=es?'Sala de lectura':'Reading Room';
  const topicName=es?'Temas de la sala de lectura':'Reading Room topics';
  const {room:source,resources}=splitRoom(lang);
  const room=source.replace('<a href="#s4">','<a href="#other-complaints">'+(es?'Otras quejas':'Other complaint records')+'</a><a href="#s4">').replace('<nav>','<nav class="room-topics" id="room-topics" tabindex="-1" aria-label="'+topicName+'">');
  const start='<!doctype html><html lang="'+lang+'"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">';
  const footer='<footer class="wrap my-5" lang="en"><a href="https://914labs.dev/">Developed by 914 Labs</a></footer></body></html>';
  writeFileSync(dir+'records-room/index.html',start+'<meta name="robots" content="noindex"><title>'+title+' · Vernon Watch</title>'+
   assets+'<link rel="manifest" href="'+base+'manifest.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><script defer src="/install.js"></script><link rel="stylesheet" href="/records-room/room.css?v=resources1"><script defer src="/records-room/bookmarks.js?v=resources1"></script>'+
   styles+sections+'</head>'+header('records-room/')+'<main id="main">'+banner('<h1>'+title+'</h1>')+
   '<div class="room wrap">'+room+'</div></main>'+footer);
  mkdirSync(dir+'resources',{recursive:true});
  const resourceTitle=es?'Recursos':'Resources';
  const deck=es?'Dónde presentar una queja policial, solicitar documentos y apelar una denegación.':'Where to report police misconduct, request records and appeal a denial.';
  writeFileSync(dir+'resources/index.html',start+'<title>'+resourceTitle+' · Vernon Watch</title>'+
   assets+'<link rel="stylesheet" href="/records-room/room.css?v=resources1"><script defer src="/records-room/bookmarks.js?v=resources1"></script>'+
   styles+sections+'</head>'+header('resources/')+'<main id="main">'+banner('<h1>'+resourceTitle+'</h1>','<p class="deck">'+deck+'</p>')+
   '<div class="room wrap resource-guide">'+resources+'</div></main>'+footer);
  const missing=read(dir+'404.html');
  const heading=missing.match(/<h1>.*?<\/h1>/)[0];
  const back=missing.match(/<p>.*?<\/p>/)[0];
  writeFileSync(dir+'404.html',start+missing.match(/<title>.*?<\/title>/)[0]+assets+styles+sections+'</head>'+header('404.html')+
   '<main id="main">'+banner(heading)+'<div class="container py-4">'+back+'</div></main>'+footer);
 }
}
