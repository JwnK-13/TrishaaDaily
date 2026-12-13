'use strict';
const $=s=>document.querySelector(s),id=location.pathname.split('/')[2]||'',black=$('#black'),show=$('#show');
let player=null,video='',failed='',generation=0,busy=false,sdk,request=0;
const valid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id);
const deck=$('#deck'),bar=$('#transport'),toggle=$('#toggle'),sound=$('#sound'),volume=$('#volume'),expand=$('#expand'),signal=$('#signal');
let ready=false,expanded=false,lastVolume=80,loadTimer=0;
function label(button,text){button.title=text;button.setAttribute('aria-label',text)}
function soundUI(value,muted){
 const v=muted?0:value;
 if(value>0)lastVolume=value;
 volume.value=v;volume.style.setProperty('--v',v+'%');volume.setAttribute('aria-valuetext',v+'%');
 label(sound,v?'Bisukan':'Aktifkan suara');
 $('#soundPath').setAttribute('d',v===0?'M16 9L22 15M22 9L16 15':v<50?'M16 8Q20 12 16 16':'M16 8Q20 12 16 16M19 5Q26 12 19 19')
}
function refreshSound(){
 if(!ready||!player||document.hidden||document.activeElement===volume&&volume.matches(':active'))return;
 const v=player.getVolume();if(Number.isFinite(v))soundUI(v,player.isMuted())
}
function transport(state){
 stateNow=state;
 if(state!==3)reveal();
 const running=state===1||state===3;
 label(toggle,running?'Jeda':'Putar');
 $('#playPath').setAttribute('d',running?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12 6 21Z');
 signal.className='signal'+(state===3?' load':state===2?' pause':'');
 signal.textContent=state===3?'MEMUAT':state===2?'JEDA':'LIVE';
 $('#guide').textContent=state===1?(manual?'Pilih ⚙ → Kualitas di video. Untuk kembali, ketuk angka kualitas di bar pink.':'Ketuk video untuk menampilkan kontrol.'):state===3?'Menunggu koneksi video...':state===2?'Siaran dijeda.':'Tekan putar untuk menonton.'
}
function quality(code){
 const name={tiny:'144p',small:'240p',medium:'360p',large:'480p',hd720:'720p',hd1080:'1080p',hd1440:'1440p',hd2160:'2160p',highres:'HD'}[code]||'Auto';
 $('#quality').textContent=name;$('#quality').title='Kualitas otomatis YouTube: '+name
}
toggle.onclick=()=>{
 if(!ready)return;
 const state=player.getPlayerState();
 if(state===1||state===3)player.pauseVideo();else player.playVideo()
};
sound.onclick=()=>{
 if(!ready)return;
 if(player.isMuted()||!player.getVolume()){
  const v=player.getVolume()||lastVolume;player.setVolume(v);player.unMute();soundUI(v,false)
 }else{soundUI(player.getVolume(),true);player.mute()}
};
volume.oninput=()=>{
 if(!ready)return;
 const v=Number(volume.value);
 player.setVolume(v);if(v)player.unMute();else player.mute();soundUI(v,!v)
};
setInterval(refreshSound,800);
const q=$('#quality'),settings=$('#settings'),mode=$('#mode');
const recall=$('#recall');
recall.onclick=()=>{keyboard=false;reveal();toggle.focus({preventScroll:true})};
let manual=false,stateNow=-1,idle=0,dragging=false,keyboard=false;
function panel(open){
 settings.hidden=!open;q.setAttribute('aria-expanded',String(open));
 if(!open)return;
 $('#qualityInfo').textContent=manual?'Pilih ⚙ → Kualitas di video jika tersedia. Kembali ke Auto akan memuat ulang siaran.':'Kualitas saat ini mengikuti YouTube. Untuk memilih resolusi jika tersedia, muat ulang siaran dengan kontrol YouTube.';
 mode.textContent=manual?'Kembali ke Auto':'Aktifkan kontrol YouTube'
}
function reveal(){
 clearTimeout(idle);
 if(!ready)return;
 bar.hidden=false;recall.hidden=true;
 if(stateNow!==1||dragging||!settings.hidden||keyboard&&bar.contains(document.activeElement))return;
 idle=setTimeout(()=>{
  if(!ready||stateNow!==1||dragging||!settings.hidden)return;
  // Let a later tap focus the cross-origin frame again without covering it.
  if(document.activeElement===player.getIframe() && !keyboard)deck.focus({preventScroll:true});
  bar.hidden=true;recall.hidden=expanded
 },2700)
}
q.onclick=()=>{panel(settings.hidden);reveal()};
mode.onclick=()=>{
 if(!ready)return;
 const code=video;
 manual=!manual;panel(false);video='';play(code,true)
};
// YouTube owns events inside the iframe. Observe focus and play/pause instead.
window.addEventListener('blur',()=>setTimeout(()=>{
 if(ready&&document.activeElement===player.getIframe()){keyboard=false;reveal()}
},0));
deck.addEventListener('pointerdown',e=>{keyboard=false;dragging=bar.contains(e.target);reveal()});
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{if(dragging){dragging=false;reveal()}});
bar.addEventListener('input',reveal);
bar.addEventListener('click',reveal);
deck.addEventListener('focusin',e=>{if(keyboard||e.target!==deck)reveal()});
document.addEventListener('keydown',e=>{
 keyboard=true;
 if(e.key==='Escape'&&!settings.hidden){panel(false);q.focus();reveal();e.stopImmediatePropagation();return}
 if(expanded||deck.contains(document.activeElement))reveal()
});
function setExpanded(on){
 reveal();
 expanded=on;deck.classList.toggle('expanded',on);document.body.classList.toggle('cinema',on);
 label(expand,on?'Keluar dari layar penuh':'Layar penuh');
 $('#fullPath').setAttribute('d',on?'M4 9H9V4M15 4V9H20M20 15H15V20M9 20V15H4':'M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15')
}
function leaveFull(){
 setExpanded(false);
 if(document.fullscreenElement===deck)document.exitFullscreen().catch(()=>{})
}
expand.onclick=async()=>{
 if(expanded){leaveFull();return}
 setExpanded(true);
 try{if(deck.requestFullscreen)await deck.requestFullscreen({navigationUI:'hide'})}catch{/* Tampilan memenuhi tab jika fullscreen tidak didukung. */}
};
document.addEventListener('fullscreenchange',()=>setExpanded(document.fullscreenElement===deck));
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&expanded)leaveFull()
});
function resetBar(preserveFull){
 clearTimeout(idle);panel(false);dragging=false;stateNow=-1;clearTimeout(loadTimer);ready=false;bar.hidden=true;recall.hidden=true;quality('auto');black.classList.remove('loading');
 if(expanded&&!preserveFull)leaveFull()
}

function stop(preserveFull=false){
 resetBar(preserveFull);
 generation++;video='';try{player?.destroy()}catch{}player=null;
 $('#player').hidden=true;$('#player').replaceChildren();black.hidden=false
}
function offline(text='Stream belum online',message='Halaman ini akan diperbarui otomatis.'){
 stop();black.textContent=text;$('#guide').textContent=message;$('#status').textContent='Ruang tunggu';$('#status').classList.remove('onair')
}
function locked(title,message){
 stop();show.hidden=true;$('#lock').hidden=false;$('#lockTitle').textContent=title;$('#reason').textContent=message;
 $('#back').hidden=false;$('#back').href=valid?'/streaming?acara='+encodeURIComponent(id):'/streaming'
}
function loadYT(){
 if(window.YT?.Player)return Promise.resolve();
 if(!sdk)sdk=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  const fail=()=>{clearTimeout(timer);script.remove();sdk=null;reject(Error('Pemutar YouTube tidak dapat dimuat.'))};
  const timer=setTimeout(fail,14000);
  window.onYouTubeIframeAPIReady=()=>{clearTimeout(timer);resolve()};
  script.src='https://www.youtube.com/iframe_api';script.onerror=fail;document.head.append(script)
 });
 return sdk
}
async function play(code,preserveFull=false){
 if(code===video||code===failed)return;
 stop(preserveFull);black.textContent='Memuat YouTube…';$('#guide').textContent='';black.classList.add('loading');video=code;const seq=generation;
 function fail(message){if(seq!==generation)return;failed=code;offline('Stream belum online',message+' Tekan Perbarui untuk mencoba lagi.')}
 try{
  await loadYT();if(seq!==generation)return;
  const div=document.createElement('div');$('#player').replaceChildren(div);
  black.classList.remove('loading');$('#player').hidden=false;black.hidden=true;
  loadTimer=setTimeout(()=>fail('Pemutar YouTube belum merespons.'),18000);
  player=new YT.Player(div,{videoId:code,width:'100%',height:'100%',playerVars:{controls:manual?1:0,fs:0,playsinline:1,origin:location.origin},events:{
   onReady:e=>{
    if(seq!==generation)return;
    clearTimeout(loadTimer);ready=true;bar.hidden=false;recall.hidden=true;
    e.target.getIframe().title='Siaran '+$('#title').textContent;
    $('#status').textContent='LIVE';$('#status').classList.add('onair');
    transport(e.target.getPlayerState());soundUI(e.target.getVolume(),e.target.isMuted())
   },
   onPlaybackQualityChange:e=>{if(seq===generation)quality(e.data)},
   onStateChange:e=>{
    if(seq!==generation)return;
    if(e.data===0){fail('Pemutaran telah berakhir.');return}
    if(ready)transport(e.data)
   },
   onError:e=>fail([101,150].includes(e.data)?'Pemilik video tidak mengizinkan penyematan.':'Video belum tersedia di YouTube.')
  }})
 }catch(e){fail(e.message)}
}
async function sync(force=false){
 if(!valid){locked('Alamat acara tidak lengkap','Buka acara dari jadwal streaming.');return}
 if(busy||(!force&&document.hidden))return;
 busy=true;const seq=++request;$('#retry').disabled=true;
 try{
  const res=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action:'watch',event:id}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  const d=await res.json();if(seq!==request)return;
  if(!res.ok){locked(res.status===401?'Masuk untuk menonton':res.status===403?'Akses belum aktif':'Acara belum tersedia',d.error||'Coba lagi nanti.');return}
  const e=d.event;$('#lock').hidden=true;show.hidden=false;
  document.title=e.title+' · TrishaaDaily';$('#title').textContent=e.title;$('#when').textContent=new Date(e.starts).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short'})+' · waktu perangkat';
  $('#desc').textContent=e.description;$('#notes').hidden=!e.description;
  if(force||!d.video)failed='';
  if(d.mode==='ended'){offline('Siaran telah selesai','Terima kasih sudah nonton bareng!');$('#status').textContent='Selesai'}
  else if(d.video)await play(d.video);
  else if(d.mode==='unknown')offline('Status belum tersedia','Koneksi ke YouTube bermasalah. Mencoba lagi otomatis.');
  else if(d.mode==='unavailable')offline('Stream belum online','Video belum tersedia atau penyematan dinonaktifkan.');
  else offline()
 }catch{if(seq===request)locked('Koneksi terputus','Akses belum bisa diperiksa. Tekan Perbarui untuk mencoba lagi.')}
 finally{if(seq===request){busy=false;$('#retry').disabled=false}}
}
$('#retry').onclick=()=>sync(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.addEventListener('pagehide',()=>{request++;busy=false;failed='';stop();show.hidden=true});
window.addEventListener('pageshow',e=>{if(e.persisted)sync(true)});
setInterval(()=>sync(),30000);sync(true);