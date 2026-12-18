'use strict';
const form=document.getElementById('login-form'),error=document.getElementById('login-error'),button=document.getElementById('login-submit');
form.addEventListener('submit',async event=>{event.preventDefault();button.disabled=true;error.hidden=true;try{const response=await fetch('/admin/login',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email:form.email.value,password:form.password.value})});const data=await response.json();form.password.value='';if(!response.ok)throw Error(data.error||'Sign-in failed.');location.assign('/admin/')}catch(e){error.textContent=e.message;error.hidden=false}finally{button.disabled=false}});

button.disabled=false;
