(()=>{
 const watching=/^\/streaming\/[a-f\d-]{36}\/?$/i.test(location.pathname);
 if(/^\/(?:admin|admingame|monitor)(?:[/.]|$)/.test(location.pathname))return;
 let last=0,pending=false,again=false,stopped=false;
 async function ping(force=false){
  if(stopped||document.hidden||(!force&&Date.now()-last<9000))return;
  if(pending){again=true;return}
  pending=true;last=Date.now();
  const ctrl=new AbortController(),timeout=setTimeout(()=>ctrl.abort(),8000);
  try{
   const res=await fetch('/api/stream',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-TD':'1'},cache:'no-store',signal:ctrl.signal,body:JSON.stringify({action:'visit',page:location.pathname,title:document.title.slice(0,100)})});
   if(res.status===401&&watching)stopped=true;
  }catch{}finally{clearTimeout(timeout);pending=false;if(again){again=false;ping(true)}}
 }
 window.addEventListener('td:login',()=>ping(true));
 const resume=()=>{if(!document.hidden)ping()};
 for(const event of ['online','focus'])window.addEventListener(event,resume);
 window.addEventListener('pageshow',e=>{if(e.persisted)resume()});
 document.addEventListener('visibilitychange',resume);
 if(!watching)ping();
 else window.addEventListener('td:monitor-needed',()=>ping(true));
 setInterval(()=>ping(),watching?12000:26000+Math.random()*2000)
})();
