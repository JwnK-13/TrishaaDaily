(()=>{
'use strict'
const tag=document.currentScript
if(!tag||window.TDUpdates||window.top!==window)return
let current=tag.dataset.release,code=tag.dataset.code,css=tag.dataset.css
const zone=tag.dataset.zone==='piko'||(location.pathname.startsWith('/profil')&&new URLSearchParams(location.search).get('dari')==='piko')?'piko':'main'
const other=zone==='main'?'piko':'main',names={main:'TrishaaDaily',piko:'Piko'}
const key='td:release:4',session='td:applied:3',dirty=new Set()
const read=(store,k)=>{try{return JSON.parse(window[store].getItem(k))}catch{return null}}
const save=(store,k,x)=>{try{window[store].setItem(k,JSON.stringify(x));return true}catch{return false}}
let pending,mode,until=0,deadline=0,approved=false,checking=false,working=false,activity=Date.now(),lastCheck=0,writes=0,box,title,desc,ok,later,interval
const api=window.TDUpdates={blocked:()=>false,prepare:()=>true,commit:()=>true}
const original=window.fetch.bind(window)
window.fetch=async(input,opts)=>{
 const method=(opts?.method||input?.method||'GET').toUpperCase()
 if(['GET','HEAD','OPTIONS'].includes(method))return original(input,opts)
 writes++
 try{return await original(input,opts)}finally{setTimeout(()=>writes--,350)}
}
for(const type of ['pointerdown','keydown','wheel','touchmove','input','change'])document.addEventListener(type,e=>{
 if(e.composedPath().includes(box))return
 activity=Date.now()
 const t=e.target
 if(['input','change'].includes(type)&&t.matches?.('input:not([type=search]):not([type=range]),textarea,select,[contenteditable=true]'))dirty.add(t)
},{passive:true,capture:true})
function unsaved(){
 for(const el of dirty){
  if(!el.isConnected){dirty.delete(el);continue}
  if(el.isContentEditable||el.type==='file'&&el.files.length)return true
  if(el.matches('input[type=checkbox],input[type=radio]')?el.checked!==el.defaultChecked:el.tagName==='SELECT'?[...el.options].some(o=>o.selected!==o.defaultSelected):el.value!==el.defaultValue)return true
 }
 return false
}
function blocked(){
 if(document.hidden||navigator.onLine===false||document.readyState!=='complete'||document.prerendering)return true
 if(document.querySelector('dialog[open]')||document.fullscreenElement||document.pictureInPictureElement)return true
 if(/^\/(?:streaming\/[^/]+|nonton(?:\.html)?\/?$)/i.test(location.pathname))return true
 if([...document.querySelectorAll('video:not([aria-hidden=true])')].some(v=>!v.paused&&!v.ended||v.srcObject)||document.querySelector('iframe[src*="embed"],iframe[src*="player"]'))return true
 if(writes||api.blocked())return true
 if(!approved&&(unsaved()||document.activeElement?.matches('input,textarea,select,[contenteditable=true]')))return true
 return false
}
function show(){
 if(box)return
 box=document.createElement('aside')
 box.style.cssText='position:fixed;inset:auto 14px max(16px,env(safe-area-inset-bottom)) auto;width:min(350px,calc(100vw - 28px));z-index:2147483646'
 const shadow=box.attachShadow({mode:'open'})
 shadow.innerHTML=`<style>
 :host{all:initial}section{font:14px/1.45 system-ui,sans-serif;background:#201f31;color:#fcf9ff;border:1px solid #524d68;border-radius:18px;box-shadow:0 12px 50px #0d092940;padding:16px}
 small{color:#edbfda;font-weight:700;letter-spacing:1.5px;font-size:10px}strong{display:block;font-size:17px;margin-top:3px}p{margin:4px 0 12px;color:#dbd8eb}button{font:600 13px system-ui;padding:10px 14px;border:0;border-radius:22px;background:linear-gradient(115deg,#ffdae8,#ccc1ff);color:#241b37;cursor:pointer}button+button{background:none;color:#edeaff}
 :host([hidden]){display:none!important}
 section.pink{color:#522340;background:linear-gradient(110deg,#fff9fc,#ffe3ef);border-color:#f5afcc}
 .pink p,.pink small,.pink button+button{color:#933b67}.pink button:first-of-type{color:white;background:#af3468}
 section.play{border-color:#8571df;background:linear-gradient(130deg,#242537,#303254)}
 .play small{color:#c4b6ff}.play button:first-of-type{background:#c3b5ff}
 section.light{background:#f4f0ff;color:#302758}.light p,.light small,.light button+button{color:#60448b}
 section.mini{padding:12px 14px}.mini strong{font-size:14px}.mini small{display:none}.mini p{font-size:13px;margin:3px 0 8px}.mini button{padding:7px 11px}
 </style><section role="status"><small>✦ TRISHAADAILY</small><strong>Versi baru tersedia</strong><p></p><button>Perbarui sekarang</button><button>Nanti</button></section>`
 title=shadow.querySelector('strong');desc=shadow.querySelector('p');[ok,later]=shadow.querySelectorAll('button')
 const section=shadow.querySelector('section')
 section.className=(zone==='main'?'pink':'play'+(document.documentElement.dataset.theme==='light'?' light':''))+(pending.cross?' mini':'')
 shadow.querySelector('small').textContent='✦ '+names[zone].toUpperCase()+' / '+mode.toUpperCase()
 title.textContent=pending.cross?(pending.source==='main'?'Pembaruan TrishaaDaily':'Pembaruan Piko'):names[pending.source]+' punya pembaruan'
 if(pending.cross){ok.textContent='Muat ulang';later.textContent=zone==='piko'?'Lanjut main':'Tutup';box.style.width='min(292px,calc(100vw - 28px))'}
 ok.onclick=()=>{
  if(unsaved()&&!confirm('Ada perubahan yang belum disimpan. Tetap muat ulang dan buang perubahan itu?'))return
  approved=true;deadline=Date.now();tick()
 }
 later.onclick=()=>{if(pending.cross){dismissed.add(pending.key);clear();return}until=Date.now()+900000;deadline=0;approved=false;box.hidden=true;save('sessionStorage','td:later',{id:pending.key,until})}
 document.body.append(box)
}
function clear(){
 clearInterval(interval);box?.remove();box=null;pending=null;deadline=0;approved=false;until=0
}
async function tick(){
 if(!pending||working)return
 if(Date.now()<until||blocked()){
  if(box)box.hidden=true
  if(document.hidden&&!approved)deadline=0
  return
 }
 if(!approved&&mode==='silent'&&Date.now()-activity<10000){deadline=0;if(box)box.hidden=true;return}
 show();box.hidden=false
 later.hidden=mode==='force'
 if(!deadline&&mode!=='optional')deadline=Date.now()+5000
 desc.textContent=deadline?'Halaman akan dimuat ulang dalam '+Math.max(0,Math.ceil((deadline-Date.now())/1000))+' detik.':pending.cross?(zone==='piko'?'Ada pembaruan di beranda dan streaming TrishaaDaily. Kamu bisa lanjut main tanpa memuat ulang.':'Ada pembaruan di Piko. Kamu bisa tetap di sini dan melihat versi terbaru saat membuka Piko nanti.'):'Muat ulang saat kamu siap untuk memakai versi terbaru.'
 if(!deadline||Date.now()<deadline)return
 working=true
 try{
  const target=pending
  const latest=await manifest()
  if(!target.manual&&latest.id!==target.id){clear();lastCheck=0;return}
  if(!approved&&mode==="silent"&&Date.now()-activity<10000||blocked()||!deadline||Date.now()<until)return
  if(!target.manual&&!target.cross&&latest.code===code&&latest.css!==css&&await applyCSS(latest)){clear();return}
  if(!await api.prepare(original))throw Error()
  if(!approved&&mode==="silent"&&Date.now()-activity<10000||blocked()||!deadline||Date.now()<until)return
  if(!api.commit(latest.id))throw Error()
  if(!target.manual)save('sessionStorage',session,{from:current,to:latest.id,at:Date.now()})
  location.reload()
  clear()
 }catch{approved=false;deadline=0;until=Date.now()+60000;if(box)box.hidden=true}
 finally{working=false}
}
async function manifest(){
 const r=await original('/td-release.json',{cache:'no-store',signal:AbortSignal.timeout(7000)})
 if(!r.ok)throw Error()
 const m=await r.json()
 if(!/^[a-z0-9_-]{6,100}$/i.test(m.id)||!m.code||!m.css)throw Error()
 return m
}
async function applyCSS(m){
 const pairs=[]
 try{
  for(const l of document.querySelectorAll('link[rel="stylesheet"]')){
   const u=new URL(l.href)
   if(u.origin!==location.origin||!u.pathname.endsWith('.css'))continue
   const n=l.cloneNode();u.searchParams.set('tdv',m.css);n.href=u.href;n.media='not all'
   const ready=new Promise((resolve,reject)=>{n.onload=resolve;n.onerror=reject;setTimeout(reject,12000)})
   pairs.push({n,l,ready});l.after(n)
  }
  if(!pairs.length)return false
  await Promise.all(pairs.map(x=>x.ready))
  for(const {n,l} of pairs){n.media=l.media;l.remove()}
  css=m.css;current=m.id;return true
 }catch{pairs.forEach(x=>x.n.remove());return false}
}

const dismissed=new Set(),seen=new Set(),opened=performance.timeOrigin||Date.now()
const baseline={main:tag.dataset.main,piko:tag.dataset.piko}
let latestManifest,manual=null
const panel=/^\/(?:admin|admingame|monitor)(?:[/.]|$)/.test(location.pathname)
function choose(zones,now){
 for(const source of [zone,other]){
  const r=zones[source],age=now-Date.parse(r.sent_at)
  if(!r.notice||seen.has(r.notice)||!Number.isFinite(age)||age<0||age>Math.min(1800000,Date.now()-opened))continue
  seen.add(r.notice)
  if(source===zone||!manual||manual.cross)manual={manual:true,key:r.notice,source,cross:source!==zone,policy:r.sent_mode}
 }
 if(manual&&dismissed.has(manual.key))manual=null
 let auto=null
 const m=latestManifest
 if(m&&m.id!==current){
  const prev=read('sessionStorage',session)
  const applied=prev?.from===current&&prev.to===m.id&&Date.now()-prev.at<1800000
  if(!applied)for(const source of [zone,other]){
   if(!zones[source].automatic||!baseline[source]||m.zones?.[source]===baseline[source])continue
   const id='deploy:'+m.id+source
   if(!dismissed.has(id)){auto={key:id,id:m.id,source,cross:source!==zone,policy:zones[source].mode};break}
  }
 }
 const next=manual&&!manual.cross?manual:auto&&!auto.cross?auto:manual||auto
 if(!next){if(pending)clear();return}
 if(pending?.key===next.key&&pending.policy===next.policy)return
 clear()
 pending=next;mode=next.cross?'optional':next.policy
 const snooze=read('sessionStorage','td:later')
 if(mode!=='force'&&snooze?.id===next.key)until=snooze.until
 interval=setInterval(tick,400);tick()
}
async function check(){
 if(panel||checking||working||document.hidden||navigator.onLine===false||!window.SB_URL||!window.SB_ANON)return
 checking=true
 try{
  const anon=window.SB_ANON,headers={apikey:anon}
  if(anon.startsWith('eyJ'))headers.Authorization='Bearer '+anon
  const r=await original(window.SB_URL.replace(/\/$/,'')+'/rest/v1/rpc/td_update_read',{headers,cache:'no-store',signal:AbortSignal.timeout(7000)})
  if(!r.ok)return
  const {zones,now}=await r.json()
  if(!zones?.main||!zones?.piko)return
  if((zones.main.automatic||zones.piko.automatic)&&Date.now()-lastCheck>=160000){
   const cached=read('localStorage',key)
   try{
    if(cached&&Date.now()-cached.at>=0&&Date.now()-cached.at<145000&&cached.source===current)latestManifest=cached.m
    else{latestManifest=await manifest();save('localStorage',key,{source:current,m:latestManifest,at:Date.now()})}
    lastCheck=Date.now()
   }catch{}
  }
  if(!working)choose(zones,Date.parse(now))
 }catch{}finally{checking=false}
}
if(!panel){
 const timer=()=>setTimeout(async()=>{await check();timer()},25000+Math.random()*5000)
 timer()
 window.addEventListener('online',check)
 window.addEventListener('pageshow',e=>{if(e.persisted)check()})
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
}
})()
