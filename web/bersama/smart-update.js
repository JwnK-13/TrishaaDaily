(()=>{
'use strict'
const tag=document.currentScript
if(!tag||window.TDUpdates||window.top!==window)return
let current=tag.dataset.release,code=tag.dataset.code,css=tag.dataset.css
const key='td:release:3',session='td:applied:3',dirty=new Set()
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
 </style><section role="status"><small>✦ TRISHAADAILY</small><strong>Versi baru tersedia</strong><p></p><button>Perbarui sekarang</button><button>Nanti</button></section>`
 title=shadow.querySelector('strong');desc=shadow.querySelector('p');[ok,later]=shadow.querySelectorAll('button')
 ok.onclick=()=>{
  if(unsaved()&&!confirm('Ada perubahan yang belum disimpan. Tetap muat ulang dan buang perubahan itu?'))return
  approved=true;deadline=Date.now();tick()
 }
 later.onclick=()=>{until=Date.now()+900000;deadline=0;approved=false;box.hidden=true;save('sessionStorage','td:later',{id:pending.id,until})}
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
 desc.textContent=deadline?'Halaman akan dimuat ulang dalam '+Math.max(0,Math.ceil((deadline-Date.now())/1000))+' detik.':'Muat ulang saat kamu siap untuk memakai versi terbaru.'
 if(!deadline||Date.now()<deadline)return
 working=true
 try{
  const target=pending
  const latest=await manifest()
  if(latest.id!==target.id){clear();lastCheck=0;return}
  if(!approved&&mode==="silent"&&Date.now()-activity<10000||blocked()||!deadline||Date.now()<until)return
  if(!await api.prepare(original))throw Error()
  if(!approved&&mode==="silent"&&Date.now()-activity<10000||blocked()||!deadline||Date.now()<until)return
  if(!save('sessionStorage',session,{from:current,to:target.id,at:Date.now()})||!api.commit(target.id))throw Error()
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
async function check(){
 if(checking||working||document.hidden||navigator.onLine===false||Date.now()-lastCheck<45000)return
 checking=true;lastCheck=Date.now()
 try{
  const cached=read('localStorage',key)
  let m
  if(cached&&Date.now()-cached.at>=0&&Date.now()-cached.at<145000&&cached.source===current)m=cached.m
  else{m=await manifest();save('localStorage',key,{source:current,m,at:Date.now()})}
  if(!current){current=m.id;return}
  if(m.id===current){clear();return}
  if(pending?.id===m.id)return
  clear()
  const previous=read('sessionStorage',session)
  if(previous?.from===current&&previous.to===m.id&&Date.now()-previous.at<1800000)return
  if(m.code===code&&m.css!==css&&await applyCSS(m))return
  const r=await original('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1'},body:JSON.stringify({action:'updateMode'}),signal:AbortSignal.timeout(8000)})
  mode=(await r.json()).mode
  if(!r.ok||!['silent','optional','force'].includes(mode))return
  pending=m
  const snooze=read('sessionStorage','td:later')
  if(mode!=='force'&&snooze?.id===m.id)until=snooze.until
  interval=setInterval(tick,400);tick()
 }catch{}finally{checking=false}
}
setInterval(check,180000+Math.random()*15000)
if(!current)check()
for(const event of ['online','pageshow','focus'])window.addEventListener(event,()=>{if(document.readyState==='complete'&&performance.now()>45000)check()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()})
})()
