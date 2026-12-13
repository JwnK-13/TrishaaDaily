const $=s=>document.querySelector(s),gate=$('#gate'),room=$('#room'),form=$('#account');
let mode='register',playing=null,refreshAt=0,loading=false,stamp='';
function note(msg=''){$('#msg').textContent=msg;if(msg)$('#msg').scrollIntoView({block:'nearest'})}
async function api(action,body={}){
 const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action,...body})});
 const data=await r.json().catch(()=>({error:'API streaming belum tersedia.'}));
 if(!r.ok||data.error){if(r.status===401&&action!=='login')signedOut();throw Error(data.error||'Coba lagi nanti.')}return data
}
async function task(fn,btn){if(btn)btn.disabled=true;note();try{await fn()}catch(e){note(e.message)}finally{if(btn)btn.disabled=false}}
for(const key of ['login','register'])$('#'+key).onclick=()=>{
 mode=key;note();form.querySelector('button').textContent=$('#'+key).textContent;
 form.elements.password.autocomplete=key==='login'?'current-password':'new-password';
 for(const x of ['login','register'])$('#'+x).classList.toggle('active',key===x)
};
form.onsubmit=e=>{e.preventDefault();task(async()=>{await api(mode,Object.fromEntries(new FormData(form)));form.reset();await list()},e.submitter)};
function stop(){playing=null;$('#screen').replaceChildren();$('#watch').hidden=true}
function signedOut(){stop();room.hidden=true;gate.hidden=false;stamp='';$('#events').replaceChildren()}
$('#logout').onclick=()=>task(async()=>{await api('logout');signedOut();$('#login').click()});
$('#close').onclick=stop;
async function watch(ev,renew=false){
 const {url}=await api('watch',{event:ev.id});
 if(room.hidden||(renew&&playing!==ev.id))return;
 const frame=document.createElement('iframe');frame.className='player';frame.allow='autoplay; encrypted-media; fullscreen; picture-in-picture';frame.allowFullscreen=true;frame.title=ev.title;frame.src=url;
 $('#screen').replaceChildren(frame);$('#now').textContent=ev.title;$('#watch').hidden=false;playing=ev.id;refreshAt=Date.now()+27*60000;
 if(!renew)$('#watch').scrollIntoView({block:'center'})
}
function eventCard(ev){
 const box=document.createElement('article'),live=ev.state==='live';
 box.className='card event';box.innerHTML='<div class="spread"><div><span class="pill"></span><h3></h3><small></small></div><div class="actions"></div></div>';
 const badge=box.querySelector('.pill');badge.textContent=live?'● Sedang tayang':'Terjadwal';badge.classList.add(live?'mint':'soft');
 box.querySelector('h3').textContent=ev.title;box.querySelector('small').textContent=new Date(ev.starts).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short'})+' · waktu perangkat';
 if(ev.open){
  const btn=document.createElement('button');btn.textContent=live?'▶ Tonton sekarang':'✓ Akses aktif';btn.disabled=!live;btn.onclick=()=>task(()=>watch(ev),btn);box.querySelector('.actions').append(btn)
 }else{
  const f=document.createElement('form');f.innerHTML='<input aria-label="Token acara" name="code" placeholder="Tempel token acara" required maxlength="50" autocomplete="off"><button>Aktifkan token</button>';
  f.onsubmit=e=>{e.preventDefault();task(async()=>{await api('redeem',{event:ev.id,code:f.elements.code.value});await list();note('Akses aktif untuk '+ev.title+'.')},e.submitter)};box.append(f)
 }return box
}
async function list(){
 const data=await api('list');if(!data.username){signedOut();return}
 gate.hidden=true;room.hidden=false;$('#greet').textContent='Halo, '+data.username+'! Pilih acara yang ingin kamu tonton.';
 const current=data.events.find(e=>e.id===playing&&e.open&&e.state==='live');
 if(playing&&!current)stop();
 if(current&&Date.now()>refreshAt){refreshAt=Date.now()+60000;await watch(current,true)}
 const value=JSON.stringify(data.events);if(value===stamp)return;stamp=value;
 const listBox=$('#events');listBox.replaceChildren(...data.events.map(eventCard));
 if(!data.events.length)listBox.innerHTML='<div class="card"><h2>Belum ada jadwal baru</h2><p class="panel">Kalau tanggalnya sudah diumumkan, acara berikutnya akan muncul di sini.</p></div>'
}
$('#refresh').onclick=()=>task(list,$('#refresh'));
async function update(){if(document.hidden||loading||room.hidden)return;loading=true;try{await list()}catch(e){note(e.message)}finally{loading=false}}
setInterval(update,45000);document.addEventListener('visibilitychange',update);task(list);
