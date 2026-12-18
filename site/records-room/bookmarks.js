function checkBookmark(){
 if(location.pathname.endsWith('/records-room/') && ['#s0','#s2'].includes(location.hash)){
  location.replace((document.documentElement.lang==='es'?'/es':'')+'/resources/'+location.hash);
  return;
 }
 if(location.hash==='#CC-2026-051')location.replace((document.documentElement.lang==='es'?'/es':'')+'/library/?complaints=CC-2026-051');
 if(location.hash==='#complaint-decisions')location.replace((document.documentElement.lang==='es'?'/es':'')+'/library/?complaints=decisions');
}
checkBookmark();
addEventListener('hashchange',checkBookmark);

// Highlight the topic for both section links and bookmarks inside a section.
function markTopic(){
 const section=document.getElementById(location.hash.slice(1))?.closest('.room > section');
 for(const link of document.querySelectorAll('.room-topics a')){
  if(section && link.hash==='#'+section.id)link.setAttribute('aria-current','location');
  else link.removeAttribute('aria-current');
 }
}
markTopic();
addEventListener('hashchange',markTopic);
addEventListener('pageshow',markTopic);
