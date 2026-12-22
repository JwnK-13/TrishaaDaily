(()=>{
 const add=()=>{
  for(const id of ['extraMenu','track']){
   const nav=document.getElementById(id)
   if(!nav||nav.querySelector('a[href="/piko"]'))continue
   for(const [href,label] of [['/piko','Playland'],['/sela','✦ Chat OshiTalk']]){
    const a=document.createElement('a');a.href=href;a.textContent=label;if(href==='/sela'){a.style.color='#ac3672';a.style.background='#ffe4f2';a.style.borderRadius='12px'}nav.append(a)
   }
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',add)
 else add()
})()
