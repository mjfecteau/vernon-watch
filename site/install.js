'use strict';
(()=>{
 if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
 const es=document.documentElement.lang==='es',button=document.querySelector('#install'),done=document.querySelector('#installed');
 function installed(){if(button)button.hidden=true;if(done)done.hidden=false}
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)installed();
 addEventListener('appinstalled',installed);
 if(button)addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();button.hidden=false;
  button.onclick=async()=>{
   button.hidden=true;
   try{await event.prompt();await event.userChoice}catch{}
  };
 });
 // Never store activity or records on the device as part of app installation.
 navigator.serviceWorker.register('/sw.js',{scope:'/',updateViaCache:'none'}).catch(()=>{
  if(button)button.hidden=true;
 });
})();
