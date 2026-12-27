'use strict';
// Live chat penonton (hanya acara dengan token). Memakai /api/stream (polling ~2 detik).
(()=>{
const EID=(location.pathname.match(/\/streaming\/([a-f0-9-]{36})/)||[])[1];
if(!EID)return;
const crown='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function tagEl(r){
 if(!r||!r.k)return null;
 if(r.k==='moderator')return el('span','ctag mod','MOD');
 if(r.k==='owner'){const t=el('span','ctag owner');t.innerHTML=crown+'<i>OWNER</i>';return t}
 const t=el('span','ctag cus',r.l||'');t.style.setProperty('--c',/^#[0-9a-f]{6}$/i.test(r.c)?r.c:'#a63269');return t;
}
const hue=n=>{let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))%360;return h};
const clock=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
async function api(action,extra={}){
 const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action,event:EID,...extra}),cache:'no-store'});
 const d=await r.json().catch(()=>({error:'Chat belum siap.'}));
 if(!r.ok||d.error)throw Object.assign(Error(d.error||'Coba lagi.'),{status:r.status});
 return d;
}
// ----- UI -----
const root=el('section','tdchat');root.id='tdchat';root.hidden=true;root.setAttribute('aria-label','Live chat');
root.innerHTML='<header><div><b>Live Chat</b><span class="live"></span><small id="ccN"></small></div><button class="fold" type="button" aria-expanded="true">Ciutkan</button></header>'
+'<div class="box" id="ccBox"><ol class="msgs" id="ccList" role="log" aria-live="polite"></ol><button class="newpill" id="ccPill" type="button" hidden>↓ Pesan baru</button></div>'
+'<div class="tip" id="ccTip" role="status" hidden></div>'
+'<form class="cform" id="ccForm" autocomplete="off"><input name="t" maxlength="200" placeholder="Tulis pesan…" aria-label="Pesan"><span class="cnt" id="ccCnt">0/200</span><button>Kirim</button></form>';
const $=s=>root.querySelector(s),list=$('#ccList'),pill=$('#ccPill'),tip=$('#ccTip'),form=$('#ccForm'),inp=form.elements.t,sendBtn=form.querySelector('button');
function mount(){const deck=document.getElementById('deck');(deck?deck.insertAdjacentElement('afterend',root):document.body.append(root))}
let lastId=0,roles={},rolesKey='',me='',timer=0,stop=false,delay=2000,unread=0,toUntil=0,ended=false,tipT=0;
const seen=new Map();
const atBottom=()=>list.scrollHeight-list.scrollTop-list.clientHeight<90;
function say(t,ms=4500){tip.textContent=t;tip.hidden=!t;clearTimeout(tipT);if(t&&ms)tipT=setTimeout(()=>{tip.hidden=true},ms)}
function retag(li){
 li.querySelectorAll('.ctag').forEach(x=>x.remove());
 const role=roles[li.dataset.u],name=li.querySelector('.nm');
 const t=tagEl(role);if(t)name.before(t);
 if(role?.member){const member=el('span','ctag member','MEMBER');name.before(member)}
 li.classList.toggle('own',li.dataset.u==='admin'||role?.k==='owner');
}
const pics=new Map(),waiting=new Map()
let photoTimer
function applyPic(el,photo){
 if(!photo?.startsWith('data:image/jpeg;base64,'))return
 const img=document.createElement('img');img.alt=''
 img.style.cssText='width:100%;height:100%;border-radius:50%;object-fit:cover;display:block'
 img.onload=()=>el.replaceChildren(img);img.src=photo
}
function loadPic(m,el){
 if(!m.u||m.u==='admin'||m.x)return
 const old=pics.get(m.u)
 if(old&&old.until>Date.now())return applyPic(el,old.url)
 if(!waiting.has(m.u))waiting.set(m.u,{id:m.id,nodes:[]})
 waiting.get(m.u).nodes.push(el)
 if(!photoTimer)photoTimer=setTimeout(fetchPics,60)
}
async function fetchPics(){
 const batch=Array.from(waiting).slice(0,12)
 for(const [key] of batch)waiting.delete(key)
 try{
  const {photos}=await api('chat.photos',{event:EID,ids:batch.map(([,v])=>v.id)})
  for(const [key,{nodes}] of batch){
   const url=photos[key]
   if(pics.size>150)pics.delete(pics.keys().next().value)
   pics.set(key,{url,until:Date.now()+90000})
   nodes.forEach(el=>applyPic(el,url))
  }
 }catch{}finally{photoTimer=waiting.size?setTimeout(fetchPics,80):null}
}


function row(m){
 const li=el('li');li.dataset.id=m.id;li.dataset.u=m.u;
 if(m.n===me)li.classList.add('mine');
 const h=hue(m.n),av=el('div','av',(m.n[0]||'?').toUpperCase());av.style.background=`hsl(${h} 75% 91%)`;av.style.color=`hsl(${h} 50% 32%)`;
 loadPic(m,av);
 const body=el('div'),nm=el('b','nm',m.n),tx=el('span','tx',m.t),tm=el('span','tm',clock(m.at));
 body.append(nm,tx,tm);li.append(av,body);retag(li);return li;
}
function applyRoles(r){
 const k=JSON.stringify(r);if(k===rolesKey)return;rolesKey=k;roles=r;list.querySelectorAll('li').forEach(retag);
}
function render(d){
 me=d.me?.n||me;applyRoles(d.roles||{});
 for(const id of d.del||[]){const li=seen.get(id);if(li){li.remove();seen.delete(id)}}
 const stick=atBottom();let added=0;
 for(const m of d.msgs){
  if(m.x||seen.has(m.id))continue;
  const li=row(m);seen.set(m.id,li);list.append(li);added++;lastId=Math.max(lastId,m.id);
 }
 for(const m of d.msgs)lastId=Math.max(lastId,m.id);
 while(list.children.length>250){const f=list.firstElementChild;seen.delete(+f.dataset.id);f.remove()}
 if(added){if(stick||!lastShown){list.scrollTop=list.scrollHeight;unread=0;pill.hidden=true}else{unread+=added;pill.textContent='↓ '+unread+' pesan baru';pill.hidden=false}}
 lastShown=true;
 $('#ccN').textContent=list.children.length?list.children.length+' pesan':'';
 me=d.me?.n||me;ended=!!d.ended;toUntil=d.me?.to?Date.parse(d.me.to):0;lock();
}
let lastShown=false;
function lock(){
 const to=toUntil>Date.now();
 inp.disabled=sendBtn.disabled=to||ended;
 inp.placeholder=ended?'Siaran sudah selesai':to?'Kamu sedang di-timeout':'Tulis pesan…';
 if(to)say('Kamu di-timeout sampai '+clock(toUntil)+'.',0);else if(tip.textContent.startsWith('Kamu di-timeout'))say('');
}
function floorId(){const f=list.firstElementChild;return f?+f.dataset.id:0}
async function poll(){
 if(stop)return;
 try{
  const d=await api('chat.list',{after:lastId,floor:floorId()});
  if(d.ended){root.hidden=false;render(d);delay=45000;timer=setTimeout(poll,delay);return}
  if(root.hidden){root.hidden=false}
  render(d);delay=document.hidden?6000:2000;
 }catch(e){
  if(e.status===401||e.status===403||e.status===404){if(!root.hidden)say(e.message);stop=true;root.hidden=true;return}
  delay=Math.min(Math.round(delay*1.6),10000);
 }
 timer=setTimeout(poll,delay);
}
form.onsubmit=async e=>{
 e.preventDefault();const t=inp.value.trim();if(!t)return;
 sendBtn.disabled=true;
 try{await api('chat.send',{text:t});inp.value='';$('#ccCnt').textContent='0/200';clearTimeout(timer);await poll();list.scrollTop=list.scrollHeight}
 catch(err){say(err.message);if(err.status===401){stop=true}}
 finally{lock();if(!inp.disabled)inp.focus()}
};
inp.oninput=()=>{$('#ccCnt').textContent=inp.value.length+'/200'};
pill.onclick=()=>{list.scrollTop=list.scrollHeight;unread=0;pill.hidden=true};
list.onscroll=()=>{if(atBottom()){unread=0;pill.hidden=true}};
const fold=root.querySelector('.fold');
fold.onclick=()=>{const open=$('#ccBox').hidden;$('#ccBox').hidden=!open;form.hidden=!open;fold.textContent=open?'Ciutkan':'Buka';fold.setAttribute('aria-expanded',String(open))};
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&!stop){clearTimeout(timer);poll()}});
setInterval(lock,1000);
mount();poll();
})();
