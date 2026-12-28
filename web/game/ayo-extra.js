(()=>{
if(location.pathname.startsWith('/profil')&&new URLSearchParams(location.search).get('dari')!=='piko')return
let pending=false,active=false,client
async function api(){
 let headers={'Content-Type':'application/json','X-TD':'1'},body={action:'ayoFeed'}
 if(location.pathname.startsWith('/admingame')&&window.supabase&&window.SB_URL&&window.SB_ANON){
  const token=(await window.supabase.createClient(window.SB_URL,window.SB_ANON).auth.getSession()).data.session?.access_token
  if(token){headers.Authorization='Bearer '+token;body={action:'owner',op:'ayoFeed'}}
 }
 const r=await fetch('/api/piko',{method:'POST',headers,body:JSON.stringify(body),signal:AbortSignal.timeout(9000)})
 if(!r.ok)throw Error('feed')
 return r.json()
}
let ayoRevision,ayoTimer
const festivalStart=Date.now()
function scheduleFestival(rev){
 if(rev==null||String(rev)==='0'||String(rev)===ayoRevision)return
 ayoRevision=String(rev)
 clearTimeout(ayoTimer)
 ayoTimer=setTimeout(async()=>{
  try{festivalNews((await api('ayoFeed')).winners)}
  catch{wakeNews()}
 },320+Math.random()*180)
}
const festivalSeen=new Set(),festivalQueue=[]
let showingFestival=false
function festivalNews(rows){
 for(const row of rows){
  if(!row.name||row.age>(Date.now()-festivalStart)/1000+15)continue
  const id=row.name+'|'+Date.parse(row.at)
  if(festivalSeen.has(id))continue
  festivalSeen.add(id)
  const key='ayoReward:'+id
  try{if(sessionStorage.getItem(key))continue;sessionStorage.setItem(key,'1')}catch{}
  festivalQueue.push(row.name)
 }
 if(showingFestival)return
 function next(){
  if(!festivalQueue.length){showingFestival=false;return}
  showingFestival=true
  if(document.hidden||document.querySelector('dialog[open],.tdJackpot,.tdBoostPop')){setTimeout(next,350);return}
  const el=document.createElement('aside')
  el.className='ayoNotice';el.setAttribute('role','status')
  el.innerHTML='<span aria-hidden="true">☀</span><div><small>AYO SENYUMLAH  /  KOLEKSI LENGKAP</small><strong></strong>berhasil mengklaim hadiah Collector!</div>'
  el.querySelector('strong').textContent='@'+festivalQueue.shift()
  document.body.append(el)
  setTimeout(()=>{el.remove();next()},6500)
 }
 next()
}

async function wakeNews(){
 if(document.hidden||pending)return
 pending=true
 try{festivalNews((await api()).winners)}catch{}finally{pending=false}
}
function start(){
 wakeNews()
 document.addEventListener('visibilitychange',wakeNews)
 setInterval(wakeNews,24000)
 if(!window.SB_URL||!window.SB_ANON||!window.supabase||active)return
 active=true
 client=window.supabase.createClient(window.SB_URL,window.SB_ANON,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
 client.channel('ayo-extra').on('postgres_changes',{event:'UPDATE',schema:'public',table:'piko_feed_tick'},p=>{if(!document.hidden)scheduleFestival(p.new?.ayo_revision)}).subscribe()
}
if(window.supabase)start()
else{const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js';s.onload=s.onerror=start;document.head.append(s)}
})()
