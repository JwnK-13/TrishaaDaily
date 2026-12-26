(()=>{
 if(/^\/(?:admin|monitor|admingame)(?:[/.]|$)/.test(location.pathname)||/^\/streaming\/[\da-f-]{36}/i.test(location.pathname))return;
 let last=0;
 async function visit(){
  if(document.hidden||Date.now()-last<9000)return;
  last=Date.now();
  try{
   await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},cache:'no-store',body:JSON.stringify({action:'visit',page:location.pathname,title:document.title.slice(0,100)})})
  }catch{}
 }
 document.addEventListener('visibilitychange',visit);
 window.addEventListener('pageshow',visit);
 visit();setInterval(visit,15000)
})();
