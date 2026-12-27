'use strict';
// Panel moderasi live chat (admin). Memakai window.tdAdminApi dari panel.js.
(()=>{
const $=s=>document.querySelector(s);
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
const crown='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg>';
function tagEl(r){
 if(!r||!r.k)return null;
 if(r.k==='moderator')return el('span','ctag mod','MOD');
 if(r.k==='owner'){const t=el('span','ctag owner');t.innerHTML=crown+'<i>OWNER</i>';return t}
 const t=el('span','ctag cus',r.l||'');t.style.setProperty('--c',/^#[0-9a-f]{6}$/i.test(r.c)?r.c:'#a63269');return t;
}
const hue=n=>{let h=0;for(const c of n)h=(h*31+c.charCodeAt(0))%360;return h};
const clock=t=>new Date(t).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'});
const api=(a,b)=>window.tdAdminApi(a,b);

const host=$('#controls')?.closest('.card');
if(!host)return;
const card=el('div','card stack');card.id='adminChat';card.hidden=true;
card.innerHTML='<div class="spread"><h2>Live chat</h2><small id="acStat">…</small></div>'
+'<p id="acNote" hidden></p>'
+'<div id="acWrap"><ol class="msgs" id="acList"></ol>'
+'<form class="cform mini" id="acSend" autocomplete="off"><input name="t" maxlength="200" placeholder="Tulis sebagai Owner…"><button>Kirim</button></form></div>'
+'<details id="acTools" open><summary>Peran &amp; timeout</summary>'
+'<form class="row2" id="acRole"><label>Username<input name="u" required maxlength="24" placeholder="username penonton"></label>'
+'<label>Peran<select name="k"><option value="moderator">Moderator</option><option value="owner">Owner</option><option value="custom">Custom…</option><option value="none">Hapus peran</option></select></label>'
+'<label id="acLbl" hidden>Nama peran<input name="l" maxlength="16" placeholder="contoh: VIP"></label>'
+'<label id="acCol" hidden>Warna<input name="c" type="color" value="#a63269"></label><button>Simpan peran</button></form>'
+'<form class="row2" id="acTo"><label>Username<input name="u" required maxlength="24" placeholder="username penonton"></label>'
+'<label>Timeout<select name="m"><option value="1">1 menit</option><option value="5">5 menit</option><option value="10">10 menit</option><option value="60">1 jam</option><option value="1440">1 hari</option><option value="0">Angkat timeout</option></select></label><button>Terapkan</button></form>'
+'<div><b>Peran aktif</b><div class="chips" id="acRoles"></div></div><div style="margin-top:8px"><b>Timeout aktif</b><div class="chips" id="acTos"></div></div></details>';
host.insertAdjacentElement('afterend',card);
const list=$('#acList'),stat=$('#acStat'),roleF=$('#acRole'),toF=$('#acTo');
let EV=null,lastId=0,roles={},rolesKey='',stop=0,timer=0,sess=0;
const seen=new Map();
const atBottom=()=>list.scrollHeight-list.scrollTop-list.clientHeight<90;
const note=t=>{const n=$('#acNote');n.textContent=t||'';n.hidden=!t};
const fill=u=>{roleF.elements.u.value=u;toF.elements.u.value=u;roleF.elements.u.focus()};

function retag(li){
 li.querySelectorAll('.ctag').forEach(x=>x.remove());
 const role=roles[li.dataset.u],name=li.querySelector('.nm');
 const t=tagEl(role);if(t)name.before(t);
 if(role?.member){const member=el('span','ctag member','MEMBER');name.before(member)}
 li.classList.toggle('own',li.dataset.u==='admin'||role?.k==='owner');
}
function actions(m){
 const box=el('div','acts');
 const del=el('button','danger','Hapus');del.type='button';
 del.onclick=async()=>{try{await api('chat.delete',{msg:m.id});mark(m.id)}catch(e){note(e.message)}};
 box.append(del);
 if(m.u!=='admin'){
  const sel=el('select');sel.setAttribute('aria-label','Aksi untuk '+m.n);
  sel.innerHTML='<option value="">Aksi…</option><option value="t1">Timeout 1 menit</option><option value="t5">Timeout 5 menit</option><option value="t10">Timeout 10 menit</option><option value="t60">Timeout 1 jam</option><option value="purge">Hapus semua pesannya</option><option value="mod">Jadikan Moderator</option><option value="owner">Jadikan Owner</option><option value="custom">Peran custom…</option><option value="none">Hapus peran</option>';
  sel.onchange=async()=>{
   const v=sel.value;sel.value='';if(!v)return;
   try{
    if(v[0]==='t'&&v!=='tmp')await api('chat.timeout',{username:m.n,minutes:+v.slice(1)});
    else if(v==='purge'){if(!confirm('Hapus semua pesan '+m.n+' di acara ini?'))return;await api('chat.purge',{username:m.n,event:EV.id})}
    else if(v==='custom'){fill(m.n);roleF.elements.k.value='custom';roleF.elements.k.onchange();$('#acTools').open=true;return}
    else await api('chat.role',{username:m.n,kind:v==='mod'?'moderator':v});
    note('');tick(true);
   }catch(e){note(e.message)}
  };
  box.append(sel);
 }
 return box;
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
  const {photos}=await api('chat.photos',{event:EV.id,ids:batch.map(([,v])=>v.id)})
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
 const h=hue(m.n),av=el('div','av',(m.n[0]||'?').toUpperCase());av.style.background=`hsl(${h} 75% 91%)`;av.style.color=`hsl(${h} 50% 32%)`;
 loadPic(m,av);
 const body=el('div'),nm=el('b','nm',m.n);nm.style.cursor='pointer';nm.title='Klik untuk mengisi form peran/timeout';nm.onclick=()=>{if(m.u!=='admin')fill(m.n)};
 body.append(nm,el('span','tx',m.t),el('span','tm',clock(m.at)));
 li.append(av,body,actions(m));retag(li);if(m.x)li.classList.add('gone');return li;
}
function mark(id){const li=seen.get(id);if(li)li.classList.add('gone')}
function chips(box,items,build){box.replaceChildren(...items.map(build));if(!items.length)box.textContent='—'}
function render(d){
 const k=JSON.stringify(d.roles);if(k!==rolesKey){rolesKey=k;roles=d.roles||{};list.querySelectorAll('li').forEach(retag)}
 for(const id of d.del||[])mark(id);
 const stick=atBottom();let add=0;
 for(const m of d.msgs){lastId=Math.max(lastId,m.id);if(seen.has(m.id))continue;const li=row(m);seen.set(m.id,li);list.append(li);add++}
 while(list.children.length>300){const f=list.firstElementChild;seen.delete(+f.dataset.id);f.remove()}
 if(add&&(stick||add===d.msgs.length&&list.children.length===add))list.scrollTop=list.scrollHeight;
 chips($('#acRoles'),d.roleList||[],r=>{const s=el('span');const t=tagEl({k:r.k,l:r.l,c:r.c});if(t)s.append(t);s.append(r.n);const b=el('button','','×');b.type='button';b.title='Hapus peran';b.onclick=async()=>{try{await api('chat.role',{username:r.n,kind:'none'});tick(true)}catch(e){note(e.message)}};s.append(b);return s});
 chips($('#acTos'),d.timeouts||[],r=>{const s=el('span',null,r.n+' · sampai '+clock(r.until));const b=el('button','','×');b.type='button';b.title='Angkat timeout';b.onclick=async()=>{try{await api('chat.timeout',{username:r.n,minutes:0});tick(true)}catch(e){note(e.message)}};s.append(b);return s});
 stat.textContent='Realtime · '+list.children.length+' pesan';
}
async function tick(now){
 clearTimeout(timer);
 if(!EV||EV.free||stop||document.hidden||$('#live')?.hidden){timer=setTimeout(tick,2000);return}
 const my=sess;
 try{const d=await api('chat.list',{event:EV.id,after:lastId,floor:list.firstElementChild?+list.firstElementChild.dataset.id:0});if(my!==sess)return;render(d);note('')}
 catch(e){stat.textContent='Terputus: '+e.message;if(/SQL|relation|does not exist/i.test(e.message))note('Jalankan tambah-livechat.sql di Supabase dulu.')}
 timer=setTimeout(tick,1500);
}
window.addEventListener('td:selected',e=>{
 const ev=e.detail;
 if(EV&&ev&&EV.id===ev.id){EV=ev;return}
 EV=ev;sess++;lastId=0;seen.clear();list.replaceChildren();rolesKey='';
 card.hidden=!ev;if(!ev)return;
 const free=!!ev.free;$('#acWrap').hidden=free;$('#acTools').hidden=free;
 note(free?'Live chat hanya tersedia untuk acara yang memakai token.':'');
 stat.textContent=free?'Nonaktif':'Menyambung…';
 tick(true);
});
roleF.elements.k.onchange=()=>{const c=roleF.elements.k.value==='custom';$('#acLbl').hidden=!c;$('#acCol').hidden=!c};
roleF.onsubmit=async e=>{e.preventDefault();try{await api('chat.role',{username:roleF.elements.u.value,kind:roleF.elements.k.value,label:roleF.elements.l.value,color:roleF.elements.c.value});note('');tick(true)}catch(err){note(err.message)}};
toF.onsubmit=async e=>{e.preventDefault();try{await api('chat.timeout',{username:toF.elements.u.value,minutes:+toF.elements.m.value});note('');tick(true)}catch(err){note(err.message)}};
$('#acSend').onsubmit=async e=>{e.preventDefault();const f=e.target,t=f.elements.t.value.trim();if(!t||!EV)return;
 let name=localStorage.getItem('td-admin-name')||'Admin';
 try{await api('chat.send',{event:EV.id,text:t,name});f.elements.t.value='';tick(true);list.scrollTop=list.scrollHeight}catch(err){note(err.message)}};
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick(true)});
})();
