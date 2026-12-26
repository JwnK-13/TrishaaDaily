(()=>{
 const piko=!!document.body.dataset.page||/^\/(rimba|sela)(\.html)?\/?$/.test(location.pathname)||new URLSearchParams(location.search).get('dari')==='piko'
 if(document.getElementById('tdAvatar')||document.getElementById('tdGlobalAvatar'))return
 const a=document.createElement('a')
 a.id='tdGlobalAvatar'
 const parent=document.querySelector('body[data-page] > header')||document.querySelector('header nav, body > nav, main > nav')
 if(!parent)a.className='tdFloating'
 ;(parent||document.body).append(a)
 const guest=()=>{
  a.href=piko?'/piko':'/streaming';a.title='Masuk';a.setAttribute('aria-label',a.title)
  a.style.backgroundImage='';a.style.color='';a.innerHTML='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'
 }
 guest()
 a.onclick=e=>{if(a.title==='Masuk'&&document.querySelector('#main #login')){e.preventDefault();document.querySelector('#main #login').click();document.querySelector('#account input')?.focus()}}
 let revision=0
 async function sync(){
  const current=++revision
  try{
   const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:'{"action":"profile.get"}',cache:'no-store'})
   const u=await r.json()
   if(current!==revision)return
   if(!r.ok||!u.username)return guest()
   a.href=piko?'/profil?dari=piko':'/profil'
   a.title='Profil @'+u.username;a.setAttribute('aria-label',a.title)
   a.textContent=u.username[0].toUpperCase()
   a.style.backgroundImage=u.td_photo?'url("'+u.td_photo+'")':''
   a.style.color=u.td_photo?'transparent':''
  }catch{if(current===revision)guest()}
 }
 sync();window.addEventListener('td-account-updated',sync)
 window.addEventListener('pageshow',e=>{if(e.persisted)sync()})
})()
