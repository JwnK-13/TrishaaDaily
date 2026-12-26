import {createGame,step,focus,aim,area,dist,around,goal,altars,maxHP,roles,weapons,things,forge,labels,clamp,height} from './basalt.mjs'
import {renderer} from './basalt-view.mjs'
const practice=false
const $=id=>document.getElementById(id),canvas=$('view'),draw=renderer(canvas)
let s=createGame(0),user,save,yaw=0,playing=false,mode='intro',held=new Set(),pad=[0,0],queue=[],events=[],pending=[],saving,error='',busy=false,silent=false,audio,stamp=0,frames=0,lag=0,done=false
const btn=(k,text,main=false)=>'<button data-ui="'+k+'" class="'+(main?'cta':'')+'">'+text+'</button>'
const back=()=>'<div class="row">'+btn('play','Kembali',true)+btn('pause','Menu')+'</div>'
const titles=['Asal perantau','Lembah Sela','Jalur bara']
const actions={f:1,g:2,' ':3,q:4,e:5,r:6,t:7}
$('actions').innerHTML=['Serang','Berat','Elak','Tangkis','Aksi','Jamu','Makan'].map((name,i)=>'<button data-k="'+(i+1)+'"><b>'+['F','G','Spasi','Q','E','R','T'][i]+'</b>'+name+'</button>').join('')
function resize(){
 const ratio=Math.min(1,650/innerWidth,460/innerHeight)
 canvas.width=Math.round(innerWidth*ratio);canvas.height=Math.round(innerHeight*ratio)
}
resize();addEventListener('resize',resize)
function unlock(){
 if(silent)return
 try{audio??=new AudioContext();if(audio.state==='suspended')audio.resume().catch(()=>{})}catch{}
}
function fx(k,o=s,n){
 events.push({k,x:o.x,z:o.z,y:height(o.x,o.z)+.5,at:performance.now(),face:s.face})
 if(!audio||silent)return
 const low=['roar','hurt','impact','death','heavy'].includes(k),len=low?.53:.22,t=audio.currentTime
 const b=audio.createBuffer(1,Math.floor(audio.sampleRate*len),audio.sampleRate),arr=b.getChannelData(0)
 let v=0
 for(let i=0;i<arr.length;i++){
  v+=(Math.random()*2-1-v)*(low?.027:.34)
  arr[i]=v*Math.sin(Math.PI*(i/arr.length)**.45)*(low?.84:.19)
 }
 const src=audio.createBufferSource();src.buffer=b;src.connect(audio.destination);src.start()
 const osc=audio.createOscillator(),g=audio.createGain(),freq=({parry:1350,take:790,heal:640,guard:540,warn:200,victory:380})[k]||120
 osc.frequency.setValueAtTime(freq,t);osc.frequency.exponentialRampToValueAtTime(low?27:freq*.69,t+len)
 g.gain.setValueAtTime(.093,t);g.gain.exponentialRampToValueAtTime(.0001,t+len)
 osc.connect(g).connect(audio.destination);osc.start();osc.stop(t+len)
}
async function request(action,body={}){
 const res=await fetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action,account:user?.name,...body}),cache:'no-store'})
 const result=await res.json().catch(()=>({error:'Tidak ada respons server.'}))
 if(!res.ok||result.error)throw Error(result.error||'Koneksi gagal.')
 return result
}
function fail(e){
 playing=false;error=e.message;panel('error','<h2>Perjalanan terjeda</h2><p id="reason"></p><p>Progres sampai penyimpanan terakhir tetap ada.</p>'+btn('reload','Muat ulang'))
 $('reason').textContent=error
}
function persist(){
 try{localStorage.setItem('td.sumpah.1',JSON.stringify(s))}
 catch{s.note='Penyimpanan lokal diblokir. Sesi ini saja.';s.until=s.tick+80}
}
function flush(){
 if(saving)return saving
 if(!pending.length||error)return Promise.resolve()
 const moves=pending.splice(0,160)
 saving=(async()=>{
  if(practice){persist();return}
  const r=await request('rimba',{saga:1,moves,rev:save.rev})
  save=r.data;s=structuredClone(save.state)
  for(const m of pending)step(s,m)
 })().catch(fail).finally(()=>saving=null)
 return saving
}
async function sync(){while(!error&&(pending.length||saving))await flush()}
function clear(){held.clear();pad=[0,0];queue=[];$('move').firstChild.style.transform=''}
function panel(which,body){
 clear();mode=which;playing=false;$('hud').hidden=true;$('panel').hidden=false
 $('panel').className=which==='intro'?'intro':'';$('card').innerHTML=body;$('panel').scrollTop=0
 if(which!=='error')flush()
}
function play(){
 if(error)return
 clear();playing=true;mode='';$('hud').hidden=false;$('panel').hidden=true;lag=0;stamp=performance.now();hud()
}
function intro(){
 panel('intro','<small>TrishaaDaily &nbsp; / &nbsp; '+(practice?'Latihan':'Pusaka Senja II')+'</small><h1>Sumpah<br>Bara</h1><p>'+(save?.saga===1?roles[s.role]+' · Tingkat '+s.level+' · '+area(s.x,s.z):'Tiga penjaga mengunci kaldera. Nyalakan api, tempa senjatamu, dan putuskan segel mereka.')+'</p><div class="row">'+btn(save?.saga===1?'play':'roles',save?.saga===1?'Lanjutkan':'Mulai perjalanan',true)+btn('help','Cara main')+'</div><p>'+(practice?'Latihan lokal · Tanpa hadiah akun':save&&!save.saga?'Save lama tetap diarsipkan.':'')+'</p>')
}
function menu(k){
 if(k==='intro')return intro()
 if(k==='roles')return panel(k,'<small>01 / Sumpah Bara</small><h2>Pilih asal perantau</h2><p>Pilihan awal tersimpan untuk akun ini. Senjata lain dapat ditempa.</p><div class="grid">'+roles.map((name,i)=>btn('role'+i,name+'<span>'+['Golok · 125 HP','Tombak · Jangkauan jauh','Keris · Jamu lebih kuat'][i]+'</span>')).join('')+'</div><div class="row">'+btn('intro','Kembali')+'</div>')
 if(k==='pause')return panel(k,'<small>Jeda</small><h2>'+area(s.x,s.z)+'</h2><p>'+s.kills+' lawan dikalahkan · '+s.boss.filter(Boolean).length+'/3 segel</p><div class="row">'+btn('play','Lanjutkan',true)+btn('bag','Tas & tempa')+btn('map','Peta')+btn('help','Panduan')+btn('audio',silent?'Nyalakan suara':'Senyapkan suara')+btn('full','Layar penuh')+btn('exit',practice?'Simpan & judul':'Simpan & keluar')+'</div>')
 if(k==='help')return panel(k,'<h2>Jalur menuju kaldera</h2><p>WASD bergerak. Seret layar atau pakai panah kiri dan kanan untuk menoleh. Z menghadap lawan terdekat. Di HP gunakan stik kiri dan geser sisi kanan layar.</p><p>E untuk berinteraksi. Ambil dua bijih biru dekat titik awal, ikuti jalan ke utara dan kalahkan monster untuk memperoleh inti. Buka Tas (B) untuk membuat kunci. Gunakan Peta (M) untuk melacak gerbang pilihan.</p><p>F atau klik kiri untuk serangan cepat, G untuk serangan berat. Spasi mengelak sesuai arah gerak. Q menangkis menjelang hantaman. Keluar dari lingkaran merah atau masuk ke bagian tengah cincin kosong.</p><p>R minum jamu, T makan. Beristirahat di api untuk menetapkan titik kembali. Pakai bara untuk naik tingkat di dekat api terikat. Jika gugur, ambil bara di lokasi jatuh sebelum gugur lagi.</p><p>Setelah dua segel pertama terbuka, lawan Maharaja Abu di utara.</p>'+btn(save?.saga===1?'pause':'intro','Kembali'))
 if(k==='bag'){
  panel(k,'<small>'+roles[s.role]+' · Tingkat '+s.level+' · '+s.ash+' bara</small><h2>Perbekalan</h2><div id="pack">'+things.map((t,i)=>'<div>'+t+' <b>'+s.bag[i]+'</b></div>').join('')+'</div><div class="row">'+btn('act6','Minum jamu')+btn('act7','Makan')+'</div><h3>Senjata · Asah +'+s.edge+' / Zirah '+s.armor+'</h3><div class="row">'+weapons.map((v,i)=>i===0||i===1&&s.spear||i===2&&s.kris?btn('act'+(8+i),v,s.wp===i):'').join('')+'</div><h3>Tempa & racik</h3><div class="grid">'+forge.map(([title,cost,key],i)=>{
   const ok=Object.keys(cost).every(j=>s.bag[j]>=cost[j]),full=typeof key==='string'&&s[key]>=(key==='edge'?4:1)
   return '<button data-ui="act'+(20+i)+'" '+(ok&&!full?'':'disabled')+'>'+title+'<span>'+(full?'Maksimal':Object.keys(cost).map(j=>things[j]+' '+s.bag[j]+'/'+cost[j]).join(' · '))+'</span></button>'
  }).join('')+'</div><h3>Api terikat · '+s.level*25+' bara</h3><p>Vitalitas '+s.vit+' · Kekuatan '+s.pow+' · Jarak ke api '+Math.round(dist(s,s.fire))+' m</p><div class="row">'+btn('act11','Vitalitas +14 HP')+btn('act12','Serangan +3')+btn('act13','Pulang jika aman')+'</div>'+back())
 }
 if(k==='map'){
  panel(k,'<small>Utara di atas · Posisi '+Math.round(s.x)+', '+Math.round(s.z)+'</small><h2>Tanah Sela</h2><canvas id="map" width="600" height="300"></canvas><p>Putih adalah posisimu. Jingga menandai api terikat. Pilih tujuan untuk mengganti arah kompas.</p><div class="row">'+altars.map((o,i)=>btn('dest'+i,o[2]+(s.boss[i]?' ✓':''),i===tracking)).join('')+btn('dest3','Api terikat')+(s.grave?btn('dest4','Bara jatuh'):'')+'</div>'+back())
  const g=$('map').getContext('2d'),scale=Math.min(1.95,260/(Math.abs(s.x)+60),130/(Math.abs(s.z-55)+8))
  for(let i=0;i<600;i+=3)for(let j=0;j<300;j+=3){
   const h=height((i-300)/scale,55+(150-j)/scale);g.fillStyle=['#18262b','#233331','#32423b','#424738','#524938'][clamp(Math.floor(h*.82)+2,0,4)];g.fillRect(i,j,3,3)
  }
  function mark(x,z,t,c){const u=300+x*scale,v=150-(z-55)*scale;g.fillStyle=c;g.fillRect(u-4,v-4,8,8);g.font='bold 13px sans-serif';g.fillText(t,clamp(u+6,6,465),clamp(v,15,293))}
  altars.forEach(([x,z,name],i)=>mark(x,z,name,s.boss[i]?'#9ba998':'#ffe19a'))
  mark(s.fire.x,s.fire.z,'Api','#ff8844');if(s.grave)mark(s.grave.x,s.grave.z,'Bara','#f9aeef');mark(s.x,s.z,'Kamu','#ffffff')
 }
}
let tracking=-1
async function choose(k){
 if(busy)return
 if(k==='reload')return location.reload()
 if(k==='play')return play()
 if(k==='audio'){silent=!silent;return menu('pause')}
 if(k==='full'){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{}return}
 if(k.startsWith('dest')){tracking=Number(k.slice(4));play();return}
 if(k.startsWith('act')){play();queue.push(Number(k.slice(3)));return}
 if(k==='exit'){busy=true;await sync();busy=false;if(!error){if(practice)intro();else location.href='/piko'}return}
 if(/^role[0-2]$/.test(k)){
  busy=true
  try{
   const role=+k.at(-1)
   if(practice){s=createGame(role);save={saga:1};persist()}
   else{save=(await request('rimba',{saga:1,role,rev:save?.rev||0})).data;s=structuredClone(save.state)}
   play()
  }catch(e){fail(e)}finally{busy=false}
  return
 }
 menu(k)
}
document.addEventListener('click',e=>{const el=e.target.closest('[data-ui]');if(el)choose(el.dataset.ui)})

function findGoal(){
 if(tracking===4&&!s.grave||tracking>=0&&tracking<3&&s.boss[tracking])tracking=-1
 const i=tracking<0?goal(s):tracking
 if(i>=3){const p=i===3?s.fire:s.grave;return [p.x,p.z,i===3?'Api terikat':'Bara jatuh']}
 return altars[i]
}
function hud(){
 const o=focus(s),[x,z,name]=findGoal(),a=Math.atan2(x-s.x,z-s.z)-yaw,r=Math.atan2(Math.sin(a),Math.cos(a)),boss=s.mobs.find(o=>o.big)
 const enemy=boss||aim(s)
 $('hero').textContent=roles[s.role]+'  ·  Lv. '+s.level
 $('hp').style.width=clamp(s.hp/maxHP(s)*100,0,100)+'%';$('sp').style.width=s.sp+'%';$('food').style.width=s.hunger+'%'
 $('stats').textContent=s.hp+'/'+maxHP(s)+' HP · Kenyang '+s.hunger+'%'
 $('place').textContent=area(s.x,s.z)
 $('needle').style.left=clamp(50+r*37,0,100)+'%'
 $('dir').textContent=['U','TL','T','TG','S','BD','B','BL'][(Math.round(yaw*4/Math.PI)%8+8)%8]+' · '+(r<-.22?'‹ ':r>.22?'› ':'')+Math.round(Math.hypot(x-s.x,z-s.z))+' m'
 $('target').innerHTML='<small>'+s.boss.filter(Boolean).length+' / 3 segel</small><strong>'+name+'</strong>'+(s.boss[2]?'Kaldera telah bebas':s.bag[8]?'Kunci siap':s.bag[1]>=2&&s.bag[5]?'Tempa kunci di Tas':'Bijih '+Math.min(2,s.bag[1])+'/2 · Inti '+Math.min(1,s.bag[5])+'/1')
 $('stock').textContent=weapons[s.wp]+' +'+s.edge+' · '+s.ash+' bara · '+s.bag[7]+' jamu · '+s.bag[6]+' bekal'+(saving?' · Menyimpan':'')
 $('hint').textContent=o?'E · '+labels[o.k]:enemy?.wind?'Elak atau tangkis':''
 $('toast').textContent=s.tick<s.until?s.note:''
 $('boss').innerHTML=boss?altars[boss.t][2]+'<i><b style="width:'+boss.hp/boss.max*100+'%"></b></i>'+(boss.wind?['Hantaman','Cincin','Silang'][boss.style]:boss.broken?'Goyah':''):''
 $('shade').classList.toggle('hurt',s.hit>0)
}
let drag=null,stick=null
function faceTarget(){const o=aim(s);if(o)yaw=Math.atan2(o.x-s.x,o.z-s.z)}
addEventListener('keydown',e=>{
 const k=e.key.toLowerCase()
 if(k==='escape'&&!e.repeat){if(playing)menu('pause');else if(['pause','bag','map'].includes(mode))play();return}
 if(!playing)return
 if(k===' ')e.preventDefault()
 if(e.repeat)return
 unlock()
 if(k==='b'||k==='m')return menu(k==='b'?'bag':'map')
 if(k==='z')faceTarget()
 held.add(k);if(Object.hasOwn(actions,k)&&queue.length<3)queue.push(actions[k])
})
addEventListener('keyup',e=>held.delete(e.key.toLowerCase()))
addEventListener('pointerdown',e=>{
 unlock();if(!playing)return
 const btn=e.target.closest('button')
 if(btn){if(btn.dataset.k&&queue.length<3)queue.push(+btn.dataset.k);return}
 if(e.target.closest('#move')){stick=e.pointerId;setPad(e);return}
 if(e.pointerType==='mouse'&&e.button===0&&queue.length<3)queue.push(1)
 drag={id:e.pointerId,x:e.clientX}
})
function setPad(e){
 const rect=$('move').getBoundingClientRect(),x=e.clientX-rect.x-rect.width/2,y=e.clientY-rect.y-rect.height/2,d=Math.max(32,Math.hypot(x,y))
 pad=[x/d,-y/d];$('move').firstChild.style.transform='translate('+32*pad[0]+'px,'+(-32*pad[1])+'px)'
}
addEventListener('pointermove',e=>{
 if(!playing)return
 if(stick===e.pointerId)setPad(e)
 if(drag?.id===e.pointerId){yaw+=(e.clientX-drag.x)*.007;drag.x=e.clientX}
})
for(const evt of ['pointerup','pointercancel'])addEventListener(evt,e=>{
 if(e.pointerId===stick){stick=null;pad=[0,0];$('move').firstChild.style.transform=''}
 if(e.pointerId===drag?.id)drag=null
})
addEventListener('contextmenu',e=>e.preventDefault())
addEventListener('blur',()=>{drag=stick=null;if(playing)menu('pause')})
addEventListener('beforeunload',e=>{if(!practice&&!error&&(saving||pending.length)){e.preventDefault();e.returnValue=''}})
const has=(k,j)=>+(held.has(k)||held.has(j))
function advance(){
 yaw+=(has('arrowright')-has('arrowleft'))*.107
 const u=pad[0]+has('d')-has('a'),v=pad[1]+has('w','arrowup')-has('s','arrowdown'),len=Math.max(1,Math.hypot(u,v))
 const dx=(Math.cos(yaw)*u+Math.sin(yaw)*v)/len,dz=(Math.cos(yaw)*v-Math.sin(yaw)*u)/len
 const k=queue.shift()||(held.has('f')?1:0)
 const m=[Math.round(dx*100),Math.round(dz*100),Math.round(100*(len===1&&!u&&!v?Math.atan2(Math.sin(yaw),Math.cos(yaw)):Math.atan2(dx,dz))),k]
 step(s,m,fx);pending.push(m)
 if(pending.length>=70||k>=5||s.boss[2]&&!done)flush()
 if(!done&&s.boss[2]){done=true;panel('end','<small>Ketiga segel terbuka</small><h2>Api kembali ke Sela</h2><p>Kaldera telah bebas. Perjalananmu dapat diteruskan.</p>'+btn('play','Lanjut menjelajah',true))}
}
let lastDraw=0
function loop(t){
 requestAnimationFrame(loop)
 if(document.hidden||t-lastDraw<25||!playing&&t-lastDraw<130)return
 lastDraw=t
 if(playing){
  lag+=Math.min(160,t-stamp);stamp=t
  while(lag>=50&&playing&&pending.length<160){lag-=50;advance()}
  if(pending.length>=160)lag=0
  hud()
 }
 events=events.filter(e=>t-e.at<450)
 draw(s,yaw,t,playing&&(pad.some(Boolean)||['a','s','d','w','arrowup','arrowdown'].some(k=>held.has(k))),events,mode==='intro'||mode==='roles')
}
async function start(){
 requestAnimationFrame(loop)
 if(practice){
  try{const prev=JSON.parse(localStorage.getItem('td.sumpah.1'));if(prev){s=prev;save={saga:1}}}catch{}
 }else{
  user=await request('me')
  if(!user.name){panel('login','<h2>Masuk ke Piko</h2><p>Gunakan akun streaming untuk menyimpan petualangan.</p><a href="/piko">Masuk lewat Piko</a>');return}
  if(!user.u){await request('join');user=await request('me')}
  save=user.u.games.rimba
  if(save?.saga===1)s=structuredClone(save.state)
 }
 done=s.boss[2];intro()
}
start().catch(fail)


