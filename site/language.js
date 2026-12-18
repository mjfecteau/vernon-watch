// Keep the section or page citation when switching languages. No form data goes in the URL.
const languageSwitch=document.querySelector('.locale');
if(languageSwitch){
 const base=languageSwitch.getAttribute('href').split(/[?#]/)[0];
 function languageDestination(){
  const library=typeof departmentView!=='undefined'&&!departmentView;
  const query=library||location.search==='?collection=addison'?location.search:'';
  languageSwitch.href=base+query+(/^#(?:[a-z-]+|article-78|s[0-4]|CC-2026-026|record-[0-9a-f]{20}-\d+)$/.test(location.hash)?location.hash:'');
 }
 languageDestination();
 addEventListener('hashchange',languageDestination);
 languageSwitch.addEventListener('click',languageDestination);
}
