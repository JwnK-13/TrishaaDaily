'use strict';
const by=id=>document.getElementById(id),say=t=>by('status').textContent=t;
const from=new URLSearchParams(location.search).get('dari'),game=from==='piko';
if(game||from==='replay'){by('back').href='/'+from;by('back').textContent=game?'← Piko':'← Replay'}
if(game){document.body.className='game';by('brand').textContent='PIKO  /  PROFIL PEMAIN'}
let user,photo,seq=0;
async function request(action,body={},route='stream'){
 const r=await fetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action,...body}),cache:'no-store'});
 const d=await r.json();if(!r.ok||d.error)throw Error(d.error||'Coba lagi.');return d
}
function avatar(url){
 by('avatar').style.backgroundImage=url?'url("'+url+'")':'none';
 by('avatar').textContent=url?'':user.username[0].toUpperCase()
}
function recovery(until){
 by('active').textContent=Date.parse(until)>Date.now()?'Kode aktif sampai '+new Date(until).toLocaleDateString('id-ID')+'.':'Belum ada kode aktif. Buat kode sebelum lupa password.'
}
function addRank(n){
 by('myRank')?.remove()
 if(!n||n>22)return
 const i=n===22?7:Math.floor((n-1)/3),tag=document.createElement('span'),icon=document.createElement('i')
 tag.id='myRank';tag.className='tdRank tier'+i;icon.textContent=['◆','♛','✧','♨','◈','✵','❧','∞'][i]
 tag.append(icon,n===22?'Omnyx':['Silver','Gold','Nebula','Vortex','Proxy','Master','Eternal'][i]+' '+(1+(n-1)%3))
 by('name').after(tag)
}
function addTitle(title){
 by('myTitle')?.remove();if(!title)return
 const tag=document.createElement('span');tag.id='myTitle';tag.className='tdTitle'+(title==='Ayo Senyumlah Collector'?' ayoCollector':'');tag.textContent=title
 const anchor=by('myRank')||by('name');anchor.after(tag)
}
async function pikoRequest(action,body={}){
 return request(action,{...body,account:user.username},'piko')
}
function renderGameMeta(meta){
 const section=by('gameMeta');if(!section||!meta)return
 section.hidden=false
 const options=(meta.availableTitles||[]).map(t=>'<option value="'+t.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')+'" '+(t===meta.selectedTitle?'selected':'')+'>'+t+'</option>').join('')
 const owned=meta.owned||[],selected=meta.featuredCards||[]
 const rarity=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Secret','Ayo Senyumlah','SS','Ultra']
 const choices=Array.from({length:3},(_,i)=>{
  const opts=owned.map(c=>'<option value="'+c.id+'" '+(Number(selected[i])===c.id?'selected':'')+'>'+rarity[c.rank]+' · '+c.name+(c.version?' — '+c.version:'')+' · Lv.'+c.lv+'</option>').join('')
  return '<label>Kartu pajangan '+(i+1)+'<select class="showcasePick"><option value="">Tidak dipakai</option>'+opts+'</select></label>'
 }).join('')
 const achievements=(meta.achievements||[]).map(a=>'<div class="achievement '+(a.unlocked?'unlocked':'locked')+' rarity-'+a.rarity.toLowerCase().replace(/[^a-z]+/g,'-')+(a.id==='ayo-collector'?' ayoAchievement':'')+'"><span>'+ (a.unlocked?'✦':'◇') +'</span><div><b>'+a.name+'</b><small>'+a.rarity+' · '+a.description+'</small></div><em>'+(a.unlocked?'Terbuka':'Terkunci')+'</em></div>').join('')
 section.innerHTML='<h2>Identitas Playland</h2><p>Title akan terlihat di leaderboard, Community Chat, dan Pameran Kartu.</p>'+
  '<label>Title aktif<select id="profileTitle">'+(options||'<option value="">Belum ada title yang terbuka</option>')+'</select></label>'+
  '<button type="button" id="saveTitle" '+(meta.availableTitles?.length?'':'disabled')+'>Simpan title</button>'+
  '<div class="gameMetaDivider"></div><h2>Achievement</h2><p>Achievement terbuka tersimpan permanen di profil.</p><div class="achievementGrid">'+(achievements||'<small>Belum ada achievement.</small>')+'</div>'+
  '<div class="gameMetaDivider"></div><h2>Pameran Kartu</h2><p>Pilih maksimal tiga kartu dari koleksi untuk dipajang di halaman Pameran Kartu.</p>'+
  (owned.length?choices:'<small>Kamu belum memiliki kartu untuk dipajang.</small>')+
  '<button type="button" id="saveShowcase" '+(owned.length?'':'disabled')+'>Simpan pameran</button><small id="gameMetaStatus"></small>'
 section.querySelector('#saveTitle')?.addEventListener('click',async()=>{
  try{const result=await pikoRequest('profileMetaSave',{title:section.querySelector('#profileTitle').value});renderGameMeta(result);addTitle(result.selectedTitle);say('Title profil berhasil diperbarui.')}
  catch(e){say(e.message)}
 })
 section.querySelector('#saveShowcase')?.addEventListener('click',async()=>{
  try{
   const cards=[...section.querySelectorAll('.showcasePick')].map(x=>Number(x.value)).filter(Boolean)
   if(new Set(cards).size!==cards.length)throw Error('Pilih kartu yang berbeda.')
   await pikoRequest('showcaseSave',{cards});section.querySelector('#gameMetaStatus').textContent='Pameran berhasil disimpan.';say('Pameran kartu diperbarui.')
  }catch(e){section.querySelector('#gameMetaStatus').textContent=e.message}
 })
}
async function init(){
 if(location.hash==='#lupa'){by('forgot').hidden=false;say('');return}
 user=await request('profile.get');
 by('owner').hidden=false;by('name').textContent='@'+user.username;avatar(user.td_photo);
 by('uid').textContent='Salin UID · '+user.td_uid;
 by('uid').onclick=async()=>{try{await navigator.clipboard.writeText(user.td_uid);say('UID disalin.')}catch{prompt('Salin UID',user.td_uid)}};
 by('email').value=user.td_email||'';by('oshi').value=user.td_oshi||'';
 const membership=by('membershipStatus');
 if(user.membership){
  membership.hidden=false;
  const until=new Date(user.membership.expires_at).toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'});
  membership.innerHTML='<strong>✦ MEMBERSHIP AKTIF</strong><span>Akses semua live show dan replay tanpa token hingga '+until+'.</span>';
 }else{membership.hidden=true}
 say(user.td_email?'':'Isi email untuk mengaktifkan akses acara dan tiket.');recovery(user.td_recovery_until);
 if(!user.td_recovery_until)by('safe').open=true;
 if(!game){
  try{
   const player=await request('me',{},'piko')
   if(player.name===user.username){
    addRank(player.u?.games?.studio?.state?.ladder)
    const meta=await pikoRequest('profileMeta').catch(()=>null);if(meta)addTitle(meta.selectedTitle)
   }
  }catch{}
 }
 if(game){
  const {u,name}=await request('me',{},'piko').catch(()=>({}));if(!u||name!==user.username)return;

  addRank(u.games?.studio?.state?.ladder)
  const meta=await pikoRequest('profileMeta').catch(()=>null)
  if(meta){addTitle(meta.selectedTitle);renderGameMeta(meta)}
  const {roles}=await request('myTags',{account:name},'piko').catch(()=>({roles:[]}))
  if(roles.length){
   const strip=document.createElement('div')
   for(const t of roles){
    const tag=document.createElement('span')
    tag.className='tdTag';tag.dataset.kind=t.label.toLowerCase();tag.style.setProperty('--shade',t.color);tag.textContent=t.label;strip.append(tag)
   }
   by('name').after(strip)
  }
  for(const [label,val] of [['Level',1+Math.floor(u.earned/50)],['Bintang',u.balance],['Spin',u.games?.studio?.state?.spins||0]]){
   const cell=document.createElement('div'),b=document.createElement('b');b.textContent=Number(val||0).toLocaleString('id-ID');cell.append(b,label);by('stats').append(cell)
  }
  by('stats').hidden=false
 }
}
by('remove').onclick=()=>{seq++;photo=null;by('photo').value='';avatar(null);by('save').querySelector('button').disabled=false};
by('photo').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;const rev=++seq,button=by('save').querySelector('button');button.disabled=true;
 try{
  if(!/^image\/(png|jpeg|webp)$/.test(f.type)||f.size>6000000)throw Error();
  const im=await createImageBitmap(f),w=Math.min(im.width,im.height),c=document.createElement('canvas');c.width=c.height=256;
  c.getContext('2d').drawImage(im,(im.width-w)/2,(im.height-w)/2,w,w,0,0,256,256);im.close();
  if(rev!==seq)return;photo=c.toDataURL('image/jpeg',.8);avatar(photo);say('Klik Simpan profil untuk memakai foto ini.')
 }catch{say('Pilih JPG, PNG atau WebP maksimal 6 MB.')}finally{if(rev===seq)button.disabled=false}
};
function submit(id,fn){by(id).onsubmit=async e=>{
 e.preventDefault();const form=e.target,b=form.querySelector('button');if(b.disabled)return;b.disabled=true;
 try{await fn(form)}catch(err){say(err.message)}finally{b.disabled=false}
}}
submit('save',async()=>{user=await request('profile.save',{account:user.username,email:by('email').value,oshi:by('oshi').value,photo});photo=undefined;window.dispatchEvent(new CustomEvent('td-account-updated'));say('Profil tersimpan. Kamu bisa kembali lewat tombol di atas.')});
submit('issue',async f=>{const d=await request('profile.code',{account:user.username,password:f.querySelector('input').value});f.reset();by('code').textContent=d.code.match(/.{4}/g).join('-');recovery(d.until);say('Simpan kode di bawah sekarang. Kode hanya ditampilkan sekali.')});
submit('reset',async f=>{await request('profile.reset',Object.fromEntries(new FormData(f)));f.reset();f.hidden=true;say('Password diperbarui. Masuk kembali dan buat kode baru di Profil.')});
init().catch(e=>say(e.message))

// Ayo realtime sync
if(game)window.addEventListener('storage',async e=>{
 if(e.key!=='td-ayo-sync'||!user?.username)return
 const meta=await pikoRequest('profileMeta').catch(()=>null)
 if(!meta)return
 const select=by('profileTitle')
 if(select&&!Array.from(select.options).some(o=>o.value==='Ayo Senyumlah Collector')&&meta.availableTitles.includes('Ayo Senyumlah Collector')){
  select.add(new Option('Ayo Senyumlah Collector','Ayo Senyumlah Collector'))
  by('saveTitle').disabled=false
 }
 const el=document.querySelector('.ayoAchievement')
 if(!el||!select){renderGameMeta(meta);return}
 if(meta.achievements.some(a=>a.id==='ayo-collector'&&a.unlocked)){
  el.classList.remove('locked');el.classList.add('unlocked')
  el.querySelector('em').textContent='Terbuka'
  el.querySelector('span').textContent='★'
 }
})
