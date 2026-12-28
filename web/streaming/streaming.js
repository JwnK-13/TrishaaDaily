'use strict';
const $=s=>document.querySelector(s),room=$('#room'),form=$('#account'),gate=$('#gate'),dlg=$('#redeem'),unavailable=$('#serviceUnavailable');
const archive=document.body.dataset.archive==='yes';
const search=$('#findReplay');
if(search)search.oninput=()=>render();
function visible(e){
 if(archive)return e.state==='replay'&&(!search.value.trim()||(e.title+' '+fmt(e.starts)).toLowerCase().includes(search.value.trim().toLowerCase()));
 return e.state==='live'||(e.state==='scheduled'&&(e.soon||Date.parse(e.starts)>=Date.now()))
}
let needsEmail=false,avatarUser=Symbol(),membership=null;
function loadAvatar(name){
 const el=$('#initial'),nav=$('#tdAvatar');
 if(nav&&avatarUser!==name){
  nav.href=name?(archive?'/profil?dari=replay':'/profil'):'#account';
  nav.title=name?'Profil @'+name:'Masuk';
  nav.setAttribute('aria-label',nav.title);
  nav.toggleAttribute('data-user',!!name);
  nav.removeAttribute('data-photo');nav.style.backgroundImage='';
  nav.querySelector('span').textContent=name?name[0].toUpperCase():'';
  nav.onclick=name?null:e=>{e.preventDefault();if(gate.hidden)$('#logout').click();else{$('#login').click();form.elements.username.focus()}};
 }
 if(avatarUser===name)return;
 avatarUser=name;el.style.backgroundImage='';
 if(!name)return;
 api('profile.get').then(row=>{
  if(avatarUser!==row.username||!row.td_photo)return;
  el.style.backgroundImage='url("'+row.td_photo+'")';if(nav){nav.style.backgroundImage=el.style.backgroundImage;nav.setAttribute('data-photo','')}
  el.style.backgroundSize='cover';el.style.color='transparent'
 }).catch(()=>{});
 el.style.color=''
}
const emailField=document.createElement('label');
emailField.hidden=true;emailField.innerHTML='Email<input type="email" name="email" autocomplete="email" maxlength="254" required disabled><small>Untuk data admin. Tanpa kode verifikasi.</small>';
form.elements.password.closest('label').before(emailField);
const recovery=document.createElement('a');recovery.href='/profil#lupa';recovery.textContent='Lupa password?';form.after(recovery);
const prof=document.createElement('a');prof.href=archive?'/profil?dari=replay':'/profil';prof.className='cta';prof.textContent='Profil';prof.hidden=true;$('#logout').before(prof);
function needMail(){note('Lengkapi email di Profil dulu untuk mengakses acara.');prof.focus()}
let mode='login',filter='all',data=[],version=0,selected='',stamp='',guest=false;
const query=new URLSearchParams(location.search),feedbackLogin=query.get('masuk')==='feedback';
const returnFeedback=()=>location.replace('/feedback'+(query.get('ulasan')?'?acara='+encodeURIComponent(query.get('ulasan')):''));
const target=new URLSearchParams(location.search).get('acara');
const fmt=d=>new Date(d).toLocaleString('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric',hour:'2-digit',minute:'2-digit',timeZoneName:'short'});
function note(t=''){$('#msg').textContent=t;if(t)$('#msg').scrollIntoView({block:'nearest'})}
function signout(){loadAvatar(null);room.hidden=true;gate.hidden=false;dlg.close();data=[];stamp='';filter='all';$('#events').replaceChildren()}
async function api(action,extra={}){
 const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action,...extra}),cache:'no-store'});
 const d=await r.json().catch(()=>({error:'API streaming belum siap.'}));
 if(r.status===401&&action!=='login')signout();
 if(!r.ok||d.error){const error=new Error(d.error||'Coba lagi sebentar.');error.status=r.status;throw error}return d
}
function showUnavailable(message){
 gate.hidden=true;room.hidden=true;if(unavailable){unavailable.hidden=false;$('#serviceError').textContent=message||'Database sedang tidak merespons.'}
 $('#loading').hidden=true;
}
async function retryInitial(){
 if(unavailable)unavailable.hidden=true;
 $('#loading').hidden=false;
 try{await list(true)}catch(e){
  if(e.status>=500)showUnavailable(e.message);
  else{if(unavailable)unavailable.hidden=true;gate.hidden=false;note(e.message)}
 }finally{$('#loading').hidden=true;if(room.hidden&&unavailable?.hidden)gate.hidden=false}
}
if($('#retryService'))$('#retryService').onclick=retryInitial;

async function task(fn,b){if(b)b.disabled=true;note();try{await fn()}catch(e){note(e.message)}finally{if(b)b.disabled=false}}
for(const m of ['register','login'])$('#'+m).onclick=()=>{
 mode=m;emailField.hidden=form.elements.email.disabled=m==='login';recovery.hidden=m!=='login';note();$('#hint').hidden=m==='login';$('#heading').textContent=m==='login'?'Selamat datang!':'Yuk, gabung!';
 form.querySelector('button').textContent=m==='login'?'Masuk ke ruang nonton →':'Buat akun →';
 form.elements.password.autocomplete=m==='login'?'current-password':'new-password';
 for(const x of ['login','register'])$('#'+x).classList.toggle('active',m===x)
};
form.onsubmit=e=>{e.preventDefault();task(async()=>{
 try{await api(mode,Object.fromEntries(new FormData(form)));window.dispatchEvent(new Event('td:login'));form.reset();await list(true)}
 catch(error){if(error.status>=500)showUnavailable(error.message);else note(error.message);throw error}
 },e.submitter)};
$('#logout').onclick=()=>task(async()=>{if(!guest)await api('logout');version++;guest=false;signout();$('#login').click()},$('#logout'));
function openToken(ev){
 if(needsEmail)return needMail();
 if(guest){note('Masuk atau buat akun dulu untuk memakai token.');return}
 selected=ev.id;$('#warning').textContent='';$('#titleToken').textContent=ev.title;$('#activate').reset();dlg.showModal();$('#activate').elements.code.focus()
}
$('#close').onclick=()=>dlg.close();
$('#activate').onsubmit=async e=>{
 e.preventDefault();const b=e.submitter,id=selected;b.disabled=true;$('#warning').textContent='';
 try{
  await api('redeem',{event:id,code:$('#activate').elements.code.value});
  location.assign('/streaming/'+id)
 }catch(err){if(dlg.open)$('#warning').textContent=err.message;else note(err.message)}
 finally{b.disabled=false}
};
function buyToken(ev,when){
 const link=document.createElement('a');
 const admin=document.querySelector('.helpBox a[href^="https://wa.me/"]');
 const url=new URL(admin.href);
 url.searchParams.set('text',[
  'Halo Mimin TrishaaDaily!',
  archive?'Aku mau beli token replay untuk acara ini.':'Aku mau beli token nobar untuk acara ini.',
  '',
  '*'+ev.title+'*',
  when,
  '',
  'Bisa pembayaran apa aja ya? Terima kasih!'
 ].join('\n'));
 link.href=url.href;
 link.target='_blank';
 link.rel='noopener noreferrer';
 link.className='cta mint buyToken';
 link.setAttribute('aria-label','Beli token via WhatsApp — '+ev.title);
 link.textContent='Beli Token';
 return link
}

function makeCard(ev){
 const card=document.createElement('article'),live=ev.state==='live',replay=ev.state==='replay';
 const ratio=ev.cover?Number(ev.ratio)||1:16/9;
 card.className='showCard '+(ratio>1?'wide':'tall');
 card.innerHTML='<div class="artwork"><img class="ambient" alt=""><img class="poster" alt=""></div><div class="caption"><div class="row"><span class="tag"></span><small></small></div><h3></h3><time></time><p></p><div class="enter"></div></div>';
 const art=card.querySelector('.artwork'),poster=art.querySelector('.poster'),ambient=art.querySelector('.ambient');
 art.style.setProperty('--ratio',String(ratio));poster.loading=ambient.loading='lazy';
 poster.onerror=()=>{art.classList.add('missing');art.textContent='✦  TrishaaDaily'};
 if(!ev.cover)art.classList.add('defaultArt');
 poster.src=ambient.src=ev.cover||'/img/trisha2.jpg';
 const tag=card.querySelector('.tag');tag.classList.toggle('rp-badge',replay);tag.textContent=replay?'↻  REPLAY':live?'●  LIVE':ev.soon?'STARTING SOON':'TERJADWAL';tag.classList.toggle('onair',live);
 card.querySelector('small').textContent=ev.free?'Terbuka untuk semua':ev.open?(membership?'✦ Membership · akses aktif':'✓ Akses aktif'):'Perlu token';
 card.querySelector('h3').textContent=ev.title;
 const time=card.querySelector('time');time.dateTime=ev.starts;time.textContent=fmt(ev.starts);
 card.querySelector('p').textContent=ev.description;
 const go=document.createElement(ev.open?'a':'button');go.className='cta';
 go.textContent=ev.open?(replay?'▶  Tonton ulang':live?'▶  Tonton sekarang':'Masuk ruang tunggu →'):'Masukkan token →';
 if(ev.open&&needsEmail){go.href=prof.href;go.onclick=e=>{e.preventDefault();needMail()}}else if(ev.open)go.href='/streaming/'+ev.id;else go.onclick=()=>openToken(ev);
 go.setAttribute('aria-label',go.textContent+' — '+ev.title);const actions=card.querySelector('.enter');
 actions.append(go);
 if(!ev.open&&!ev.free)actions.append(buyToken(ev,time.textContent));
 return card
}
function render(){
 const box=$('#events');const events=data.filter(visible).filter(e=>filter==='all'||(filter==='mine'?(e.open&&!e.free):e.state===filter));
 document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',filter===b.dataset.filter);b.setAttribute('aria-pressed',String(filter===b.dataset.filter))});
 $('#count').textContent=events.length;box.replaceChildren(...events.map(makeCard));
 if(!events.length){
  box.innerHTML='<div class="nothing"><span>✦</span><h3></h3><p></p></div>';
  if(archive){
   box.querySelector('h3').textContent=search.value.trim()?'Replay tidak ditemukan':filter==='mine'?'Belum ada tiket replay':'Belum ada replay';
   box.querySelector('p').textContent=search.value.trim()?'Coba judul atau tanggal lain.':filter==='mine'?'Pilih Semua untuk melihat replay yang tersedia.':'Rekaman akan muncul di sini setelah diterbitkan.';
   return
  }
  box.querySelector('h3').textContent=filter==='mine'?'Belum ada tiket aktif':filter==='live'?'Belum ada yang live':filter==='replay'?'Belum ada replay':'Panggung lagi disiapkan';
  box.querySelector('p').textContent=filter==='mine'?'Pilih Semua, lalu masukkan token di acara yang kamu pilih.':'Jadwal baru akan muncul di sini. Sampai ketemu di siaran berikutnya!'
 }
}
for(const btn of document.querySelectorAll('[data-filter]'))btn.onclick=()=>{filter=btn.dataset.filter;render()};
async function list(first=false){
 const revision=++version;const result=await api('list',{archive});if(revision!==version)return;
 if(unavailable)unavailable.hidden=true;
 guest=!result.username;loadAvatar(result.username);if(guest)$('#initial').style.color='';
 membership=result.membership||null;
 const memberBadge=$('#memberBadge'),memberText=$('#membershipText'),memberLink=$('#membershipLink');
 if(memberBadge)memberBadge.hidden=!membership;
 if(memberText)memberText.textContent=membership?'Membership aktif sampai '+fmt(membership.expires_at)+'. Semua live show dan replay sudah terbuka otomatis di akun ini.':'Gabung membership untuk membuka semua live show dan replay tanpa perlu memasukkan token satu per satu.';
 if(memberLink)memberLink.hidden=!!membership;
 if(needsEmail!==!!result.needsEmail)stamp='';
 needsEmail=!!result.needsEmail;prof.hidden=guest;prof.textContent=needsEmail?'Lengkapi email':'Profil';
 if(feedbackLogin){if(!guest){returnFeedback();return}signout();note('Masuk untuk membuka feedback.');return}
 if(guest&&!result.events.some(e=>archive?e.state==='replay':visible(e))){signout();return}
 gate.hidden=true;room.hidden=false;
 $('#initial').textContent=guest?'T':result.username[0].toUpperCase();$('#greet').textContent=guest?'Halo, tamu!':'Halo, '+result.username+'!';
 $('#logout').textContent=guest?'Masuk / buat akun ↗':'Keluar ↗';
 const next=JSON.stringify(archive?result.events:[result.events,result.events.filter(visible).length]);
 if(stamp!==next){stamp=next;const order={live:0,scheduled:1,replay:2};data=result.events.sort((a,b)=>order[a.state]-order[b.state]||(archive?Date.parse(b.starts)-Date.parse(a.starts):Date.parse(a.starts)-Date.parse(b.starts)));render()}
 if(first&&target){
  const ev=data.find(e=>e.id===target);
  if(ev&&needsEmail)needMail();else if(ev?.open)location.replace('/streaming/'+ev.id);
  else if(ev&&archive!==(ev.state==='replay'))location.replace((archive?'/streaming':'/replay')+'?acara='+encodeURIComponent(target))
  else if(ev)openToken(ev)
 }
}
$('#refresh').onclick=()=>task(()=>list(),$('#refresh'));
const poll=()=>{if(!document.hidden&&!room.hidden&&!dlg.open)list().catch(e=>note(e.message))};
setInterval(poll,20000);document.addEventListener('visibilitychange',poll);
window.addEventListener('pageshow',e=>{if(e.persisted)task(()=>list())});
retryInitial();