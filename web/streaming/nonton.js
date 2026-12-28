'use strict';
const $=s=>document.querySelector(s),id=location.pathname.split('/')[2]||'',black=$('#black'),show=$('#show');
let player=null,video='',failed='',generation=0,busy=false,sdk,request=0;
const valid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id);
const deck=$('#deck'),bar=$('#transport'),toggle=$('#toggle'),sound=$('#sound'),volume=$('#volume'),expand=$('#expand'),signal=$('#signal');
let isVod=false;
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
 if(local?.kind==='photo')return;
 if(!ready||!player||document.hidden||document.activeElement===volume&&volume.matches(':active'))return;
 const v=player.getVolume();if(Number.isFinite(v))soundUI(v,player.isMuted())
}
function transport(state){
 if(local){fileState(state);return}
 stateNow=state;deck.dataset.watching=(state===1||state===3)?'yes':'no';
 if(state!==3)reveal();
 const running=state===1||state===3;
 label(toggle,running?'Jeda':'Putar');
 $('#playPath').setAttribute('d',running?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12 6 21Z');
 signal.className='signal'+(state===3?' load':state===2?' pause':'');
 signal.textContent=isVod?'VIDEO':state===3?'MEMUAT':state===2?'JEDA':'LIVE';
 $('#guide').textContent=state===1?(manual?'Pilih ⚙ → Kualitas di video. Untuk kembali, ketuk angka kualitas di bar pink.':'Ketuk video untuk menampilkan kontrol.'):state===3?'Menunggu koneksi video...':state===2?'Siaran dijeda.':'Tekan putar untuk menonton.'
}
function quality(code){
 const name={tiny:'144p',small:'240p',medium:'360p',large:'480p',hd720:'720p',hd1080:'1080p',hd1440:'1440p',hd2160:'2160p',highres:'HD'}[code]||'Auto';
 $('#quality').textContent=name;$('#quality').title='Kualitas otomatis YouTube: '+name
}
toggle.onclick=()=>{
 if(!ready||!player)return;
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
recall.onclick=()=>{keyboard=false;reveal();(local?.kind==='photo'?expand:toggle).focus({preventScroll:true})};
let manual=false,stateNow=-1,idle=0,dragging=false,keyboard=false;
function panel(open){
 if(open&&obsVideo){obsQuality(obsVideo);return}
 if(open&&local){filePanel();return}
 settings.hidden=!open;q.setAttribute('aria-expanded',String(open));
 if(!open)return;
 $('#qualityInfo').textContent=manual?'Pilih ⚙ → Kualitas di video jika tersedia. Kembali ke Auto akan memuat ulang siaran.':'Kualitas saat ini mengikuti YouTube. Untuk memilih resolusi jika tersedia, muat ulang siaran dengan kontrol YouTube.';
 mode.textContent=manual?'Kembali ke Auto':'Aktifkan kontrol YouTube'
}
function reveal(){
 if(obsVideo){showObsControls();return}
 clearTimeout(idle);
 if(!ready)return;
 bar.hidden=false;recall.hidden=true;
 if(stateNow!==1||dragging||!settings.hidden||keyboard&&bar.contains(document.activeElement))return;
 idle=setTimeout(()=>{
  if(!ready||stateNow!==1||dragging||!settings.hidden)return;
  // Let a later tap focus the cross-origin frame again without covering it.
  if(!local&&document.activeElement===player.getIframe() && !keyboard)deck.focus({preventScroll:true});
  bar.hidden=true;recall.hidden=expanded||!!local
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
 if(ready&&!local&&document.activeElement===player.getIframe()){keyboard=false;reveal()}
},0));
deck.addEventListener('pointerdown',e=>{keyboard=false;if(local&&e.target===local.node)return;dragging=bar.contains(e.target);reveal()});
for(const name of ['pointerup','pointercancel'])window.addEventListener(name,()=>{if(dragging){dragging=false;reveal()}});
bar.addEventListener('input',reveal);
bar.addEventListener('click',reveal);
deck.addEventListener('focusin',e=>{if(e.target!==local?.node&&(keyboard||e.target!==deck))reveal()});
document.addEventListener('keydown',e=>{
 keyboard=true;
 if(e.key==='Escape'&&!settings.hidden){panel(false);q.focus();reveal();e.stopImmediatePropagation();return}
 if(expanded||deck.contains(document.activeElement))reveal()
});
function setExpanded(on){
 reveal();
 expanded=on;if(partnerRoom)dockSync();deck.classList.toggle('expanded',on);document.body.classList.toggle('cinema',on);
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
 clearTimeout(idle);panel(false);dragging=false;stateNow=-1;deck.dataset.watching='no';clearTimeout(loadTimer);ready=false;bar.hidden=true;recall.hidden=true;quality('auto');black.classList.remove('loading');
 if(expanded&&!preserveFull)leaveFull()
}

let obsVideo=null,hlsLib;
function loadHls(){
 if(window.Hls)return Promise.resolve(window.Hls);
 if(!hlsLib)hlsLib=(async()=>{
  for(const src of ['https://cdn.jsdelivr.net/npm/hls.js@1.6.13/dist/hls.min.js','https://unpkg.com/hls.js@1.6.13/dist/hls.min.js']){
   await new Promise(done=>{
    const js=document.createElement('script'),timer=setTimeout(()=>{js.remove();done()},6500);
    js.src=src;js.onload=js.onerror=()=>{clearTimeout(timer);done()};document.head.append(js)
   });
   if(window.Hls)return window.Hls
  }
  hlsLib=null;return null
 })();
 return hlsLib
}
const tdEdge=$('#tdEdge'),tdSplash=$('#tdSplash'),tdLamp=$('#tdLamp'),tdWait=$('#tdWait');
function showObsControls(){
 clearTimeout(idle);deck.classList.remove('tdIdle');bar.hidden=false;recall.hidden=true;
 idle=setTimeout(()=>{
  if(obsVideo&&!obsVideo.node.paused&&settings.hidden&&!dragging&&deck.dataset.stateTd==='play'&&!(keyboard&&deck.contains(document.activeElement)))deck.classList.add('tdIdle')
 },3200)
}
function obsState(kind){
 if(!obsVideo)return;
 const n=obsVideo.node,playing=kind==='play',waiting=kind==='wait';
 deck.dataset.stateTd=kind;
 deck.dataset.watching=playing||waiting?'yes':'no';
 const running=!n.paused&&!n.ended;
 label(toggle,running?'Jeda':'Putar');
 $('#playPath').setAttribute('d',running?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12 6 21Z');
 tdLamp.textContent=playing?'LIVE':waiting?'MEMUAT':kind==='error'?'TERPUTUS':'JEDA';
 tdSplash.hidden=playing||waiting;tdWait.hidden=!waiting;
 $('#status').textContent=tdLamp.textContent;
 $('#status').classList.toggle('onair',playing);
 showObsControls()
}
function livePoint(s){
 const n=s.node,b=n.seekable;
 if(!b.length)return null;
 const hi=b.end(b.length-1),lo=b.start(b.length-1);
 const pt=s.engine?.liveSyncPosition;
 return Math.max(lo,Number.isFinite(pt)?Math.min(pt,hi):hi-(s.mobile?10:8))
}
function jumpLive(s){
 const pt=livePoint(s);
 if(pt!=null)try{s.node.currentTime=pt}catch{}
 s.node.play().catch(()=>{if(obsVideo===s)obsState('pause')})
}
function observeLive(s){
 if(obsVideo!==s)return;
 const n=s.node;
 const behind=livePoint(s);
 const late=n.paused||(behind!=null&&behind-n.currentTime>4);
 tdEdge.textContent=late?'Ke live':'Live';tdEdge.dataset.late=late?'yes':'no';
 if(n.videoHeight){
  if(!s.sourceHeight&&!s.level&&!s.master)s.sourceHeight=n.videoHeight;
  if(s.master&&s.options.includes(n.videoHeight))s.level=n.videoHeight;
  q.textContent=(s.auto?'Auto · ':'')+n.videoHeight+'p';
  label(q,'Kualitas video '+q.textContent)
 }
}
tdEdge.onclick=()=>{if(obsVideo)jumpLive(obsVideo)};
tdSplash.onclick=()=>toggle.click();
deck.addEventListener('pointermove',e=>{if(obsVideo&&e.pointerType==='mouse')showObsControls()});
deck.addEventListener('keydown',e=>{
 if(!obsVideo||e.altKey||e.ctrlKey||e.metaKey||e.target.closest('button,input,select,textarea'))return;
 const key=e.key.toLowerCase();
 const control=({' ':toggle,k:toggle,m:sound,f:expand,l:tdEdge})[key];
 if(control&&typeof control.click==='function'){e.preventDefault();control.click()}
});
function obsQuality(s){
 settings.hidden=false;variants.hidden=false;mode.hidden=true;q.setAttribute('aria-expanded','true');variants.replaceChildren();
 const options=s.options.filter(h=>h<s.sourceHeight);
 $('#qualityInfo').textContent=options.length?(s.adaptive?'Auto mengikuti jaringan · Pilih angka untuk mengunci.':'Auto turun saat macet · Pilih angka untuk mengunci.'):'Kualitas asli OBS';
 for(const h of (options.length?[-1,0,...options]:[0])){
  const b=document.createElement('button');b.type='button';
  b.textContent=h===-1?'Auto':h?h+'p':s.sourceHeight?s.sourceHeight+'p':'Asli';
  b.setAttribute('aria-pressed',String(h===(s.auto?-1:s.level)));
  b.onclick=()=>{
   panel(false);
   const same=h===(s.auto?-1:s.level);
   s.auto=h===-1;pinned=s.auto?null:h;
   if(!same||s.failed||s.auto&&!s.master)s.change(s.auto?s.defaultLevel:h);
   showObsControls()
  };
  variants.append(b)
 }
}
function setupObs(s){
 const n=s.node;
 deck.classList.add('obs');ready=true;manual=false;isVod=false;
 n.setAttribute('aria-label','Video siaran langsung');n.setAttribute('playsinline','');
 n.setAttribute('webkit-playsinline','');n.disablePictureInPicture=true;
 player={
  getIframe:()=>n,getVolume:()=>Math.round(n.volume*100),isMuted:()=>n.muted,
  setVolume:v=>{try{n.volume=v/100}catch{}},
  unMute:()=>{n.muted=false},mute:()=>{n.muted=true},
  getPlayerState:()=>n.paused?2:1,pauseVideo:()=>n.pause(),
  playVideo:()=>{
   if(s.failed){sync(true);return}
   const pt=livePoint(s);
   if(pt!=null&&pt-n.currentTime>8)jumpLive(s);
   else n.play().catch(()=>{if(obsVideo===s)obsState('pause')})
  }
 };
 q.textContent='Asli';label(q,'Kualitas siaran');mode.hidden=true;
 tdEdge.textContent='Live';soundUI(100,true);obsState('wait');
 n.onvolumechange=()=>{if(obsVideo===s)soundUI(Math.round(n.volume*100),n.muted)};
 n.ontimeupdate=n.onloadedmetadata=n.onresize=()=>observeLive(s);
 n.onclick=()=>{if(!settings.hidden)panel(false);showObsControls()};
 n.onpause=()=>{
  if(obsVideo!==s||s.loading||s.failed||n.error)return;
  clearTimeout(s.timer);obsState('pause');observeLive(s);
  $('#guide').textContent='Dijeda. Pilih Ke live untuk kembali ke siaran terbaru.'
 };
 n.onplay=()=>{if(obsVideo===s)obsState('wait')};
}


// Keep explicit quality across player changes and renewals.
let pinned=null;
function livePlayer(s,say,current){
 const n=s.node,base=s.src,diag=$('#tdReport'),test=$('#tdTest'),swap=$('#tdSwap');
 const native=!!(n.canPlayType('application/vnd.apple.mpegurl')||n.canPlayType('application/x-mpegURL'));
 const url=h=>h?base.replace(/index\.m3u8$/,'q'+h+'/index.m3u8'):base;
 let serial=0,usingNative=native,tries=0,steady=0,userPause=false,stalls=[],lastStall=0;
 const lower=()=>s.options.find(x=>x<(s.level||s.sourceHeight));
 $('#tdMobile').hidden=!s.mobile;
 $('#tdBuild').textContent='HP 6.1 · Controller '+s.build;
 const rescue=$('#tdRescue');
 rescue.hidden=!s.options.includes(144);
 rescue.onclick=()=>{
  if(!current())return;
  panel(false);pinned=144;s.auto=false;s.change(144);showObsControls()
 };
 if(!native)swap.hidden=true;else swap.hidden=false;
 const status=$('#tdStats');
 let detail='belum ada',segment='-',count=0,stuck=0;
 function stats(){
  let ahead=0;
  for(let i=0;i<(n.buffered?.length||0);i++)
   if(n.buffered.start(i)<=n.currentTime+.1&&n.buffered.end(i)>n.currentTime)ahead=n.buffered.end(i)-n.currentTime;
  const actual=n.videoHeight?n.videoHeight+'p':'belum ada gambar';
  return (usingNative?'Bawaan':'HLS.js')+' · '+(s.auto?'Auto ':'Kunci ')+(s.level?s.level+'p':'asli')+' · video '+actual+
   ' · buffer '+ahead.toFixed(1)+' dtk · jeda data '+stuck+'\n'+(usingNative?'':'Segmen '+count+' · terakhir '+segment+' · ')+'Status terakhir '+detail
 }
 function update(){if(current())status.textContent=stats()}
 test.onclick=async()=>{
  if(!current())return;
  const level=s.level,address=url(level),start=n.currentTime,mode=usingNative,beginSerial=serial;
  const lines=['HP 6.1 · tes '+(level?level+'p':'asli')+' · '+(mode?'Bawaan':'HLS.js')];
  function report(t){lines.push(t);if(current())diag.textContent=lines.join('\n')}
  test.disabled=true;
  let stage='Playlist',late=0;
  try{
   const get=async link=>{
    const r=await fetch(link,{signal:AbortSignal.timeout(18000),cache:'no-store',redirect:'error'});
    if(!r.ok)throw Error('HTTP '+r.status);
    return r
   };
   async function list(){
    stage='Playlist';
    const text=await (await get(address)).text();
    const parts=[...text.matchAll(/#EXTINF:([\d.]+)[^\n]*\n([a-zA-Z0-9_-]+\.ts)\s*/g)];
    if(!text.startsWith('#EXTM3U')||!parts.length)throw Error('Playlist tidak valid');
    return parts
   }
   report('Mengukur jalur siaran…');
   const now=performance.now(),a=await list(),first=a.at(-1)[2];
   report('Playlist '+Math.round(performance.now()-now)+' ms · '+a.length+' segmen');
   async function sample([,duration,name]){
    if(!current())return;
    stage='Segmen '+(lines.length-2);
    const begin=performance.now(),b=new Uint8Array(await (await get(new URL(name,address))).arrayBuffer());
    const sec=(performance.now()-begin)/1000;
    if(b[0]!==71||b[188]!==71||b.length%188!==0)throw Error('TS rusak');
    if(sec>Number(duration))late++;
    report(stage+' · '+Math.round(b.length/1000)+' kB · '+sec.toFixed(2)+' / '+Number(duration).toFixed(1)+' dtk')
   }
   for(const item of a.slice(-2))await sample(item);
   if(!current())return;
   await new Promise(resolve=>setTimeout(resolve,Math.min(8500,Math.max(4500,Number(a.at(-1)[1])*2100))));
   if(!current())return;
   const fresh=await list();
   if(first===fresh.at(-1)[2])report('Playlist belum maju. Cek encoder dan jalur HLS.');
   else{await sample(fresh.at(-1));report('Playlist maju · sampel lambat '+late+'.')}
   if(beginSerial!==serial)report('Pemutar berubah selama tes. Ulangi saat stabil.');
   else report('Posisi video berubah '+(n.currentTime-start).toFixed(1)+' dtk · ready '+n.readyState+' · error '+(n.error?.code||0)+(n.paused?' · dijeda':''))
  }catch(e){report(stage+' · '+(e.name==='TimeoutError'?'timeout':/^(HTTP \d+|TS rusak|Playlist tidak valid)$/.test(e.message)?e.message:'koneksi gagal'))}
  finally{if(current()){test.disabled=false;update()}}
 };

 test.disabled=false;diag.textContent='';
 swap.onclick=()=>{tries=0;start(!usingNative)};
 let direct=false,relax=0;
 s.change=h=>{
  if(!current())return;
  tries=0;direct=false;relax=0;s.level=h;
  start(usingNative)
 };
 async function start(preferNative){
  if(!current())return;
  const tag=++serial,valid=()=>current()&&tag===serial;
  usingNative=preferNative&&native;
  s.master=s.auto&&s.adaptive&&!direct;
  const modeName=usingNative?'Bawaan':'HLS.js';
  swap.textContent=usingNative?'Coba HLS.js':'Coba bawaan';
  clearTimeout(s.timer);s.loading=true;s.failed=false;userPause=false;
  n.onwaiting=n.onplaying=n.oncanplay=n.onerror=n.onpause=n.onplay=null;
  s.engine?.destroy();s.engine=null;
  n.pause();n.removeAttribute('src');n.load();
  n.preload='auto';n.defaultMuted=true;
  const src=s.master?base.replace(/index\.m3u8$/,s.playlist):url(s.level);
  const prebuffer=s.mobile&&!usingNative;
  n.autoplay=!prebuffer;
  let queued=prebuffer,firstData=0,fast=0;
  function bufferedSeconds(){
   const b=n.buffered;
   if(!b.length)return 0;
   const last=b.length-1;
   return Math.max(0,b.end(last)-Math.max(b.start(last),n.currentTime))
  }
  function readyToPlay(){
   if(!valid()||started||userPause||tap||!n.paused)return;
   if(queued){
    const ahead=bufferedSeconds();
    if(!ahead)return;
    if(!firstData)firstData=Date.now();
    if(ahead<5.5&&Date.now()-firstData<7500){
     say('Menyiapkan buffer '+ahead.toFixed(1)+' dtk…');return
    }
    queued=false
   }
   play()
  }
  let last=0,progress=Date.now(),started=false,stage='playlist',tap=false;
  stalls=[];lastStall=0;steady=0;
  detail='menghubungkan';count=0;segment="-";q.textContent=s.level?s.level+"p":"Asli";update();
  const title=modeName+' · '+(s.master?'Auto':s.level?s.level+'p':'asli');
  say(title+' · Menghubungkan…');obsState('wait');
  function retry(reason,slow=false){
   if(!valid())return;
   detail=reason;update();
   ++serial;clearTimeout(s.timer);s.loading=true;
   s.engine?.destroy();s.engine=null;
   const h=lower();
   let next=usingNative;
   if(++tries>3){
    s.failed=true;s.loading=false;n.onpause=null;n.pause();
    say(reason+' · Pilih Tes jalur video atau ketuk putar.');obsState('error');
    return
   }
   if(/403/.test(reason))sync();
   // Preserve a pinned quality. On a hard failure try a direct, cheaper stream.
   if(s.auto&&s.master&&slow){
    direct=true;s.level=h||s.options.at(-1)||0;
   }else if(native&&tries===1&&!slow)next=!usingNative;
   else if(s.auto&&s.mobile&&s.options.length){direct=true;s.level=slow?(h||s.options.at(-1)):(s.level||s.defaultLevel)}
   else if(s.auto&&!started&&tries>=2&&/50[0234]/.test(reason)){direct=true;s.level=0}
   else if(s.auto&&h){direct=true;s.level=h}
   else if(native)next=!usingNative;
   say(reason+' · Mencoba '+(next?'bawaan':'HLS.js')+' '+(s.level?s.level+'p':'asli'));
   s.timer=setTimeout(()=>start(next),700)
  }
  function watch(){
   if(!valid())return;
   const now=Date.now();
   if(queued&&n.readyState>=2&&!document.hidden)readyToPlay();
   update();
   if(document.hidden||userPause||tap){progress=now;steady=0}
   else if(Math.abs(n.currentTime-last)>0.04&&n.videoWidth>0&&!n.paused){
    progress=now;last=n.currentTime;
    if(!started||s.loading){
     started=true;s.loading=false;obsState('play');observeLive(s);
     say(title+' · Ketuk video untuk kontrol.',true)
    }
    if(!steady)steady=now;
    if(now-steady>15000)tries=0;
    if(relax&&now>=relax&&now-steady>30000&&s.master&&s.engine){
     s.engine.autoLevelCapping=-1;relax=0;detail='Auto aktif'
    }
   }else{
    if(now-progress>2400)steady=0;
    if(now-progress>(started?14000:25000))return retry('Macet saat '+stage,true)
   }
   s.timer=setTimeout(watch,900)
  }
  function play(){
   if(!valid())return;
   n.play().catch(e=>{
    if(!valid()||e.name==='AbortError')return;
    if(e.name!=='NotAllowedError')return retry('Putar gagal '+e.name);
    tap=true;s.loading=false;say('Ketuk Putar untuk menonton.');obsState('pause')
   })
  }
  n.onplay=()=>{if(valid()){queued=false;tap=false;userPause=false;progress=Date.now();s.loading=true;obsState('wait')}};
  n.onpause=()=>{if(valid()&&started&&!n.error&&!n.ended&&!document.hidden){userPause=true;s.loading=false;obsState('pause');observeLive(s);say('Dijeda · Ketuk Putar atau Ke live.',true)}};
  n.onplaying=()=>{if(valid()){metricStart();userPause=false;tap=false;stage='pemutaran'}};
  n.oncanplay=readyToPlay;
  n.onwaiting=()=>{
   if(!valid()||!started||userPause||n.paused||n.seeking||document.hidden)return;
   stage='buffer';s.loading=true;obsState('wait');say(title+' · Menunggu data video…');
   const now=Date.now();stalls=stalls.filter(t=>now-t<40000);
   if(now-lastStall>2000){lastStall=now;stalls.push(now)}
   stuck++;if(stalls.length>=(s.mobile?3:2)&&s.auto&&lower()){
    const eng=s.engine;
    if(s.master&&eng?.levels?.length>1){
     // Lower the ABR ceiling without discarding downloaded video.
     const index=eng.levels.findIndex(l=>l.height===lower());
     if(index>=0){
      eng.autoLevelCapping=index;eng.nextAutoLevel=index;relax=now+90000;
      detail='Auto dibatasi ke '+lower()+'p';stalls=[];update()
     }
    }else retry('Buffer berulang',true)
   }
  };
  n.onerror=()=>retry('Media '+(n.error?.code||'?')+' · '+stage);
  if(usingNative){n.removeAttribute('crossorigin');n.src=src;watch();play();return}
  n.crossOrigin='anonymous';const H=await loadHls();if(!valid())return;
  if(!H?.isSupported()){
   swap.hidden=true;
   if(native)return start(true);
   return retry('HLS.js tidak tersedia')
  }
  try{
   const h=s.engine=new H({
    lowLatencyMode:false,enableWorker:true,liveSyncDurationCount:s.seconds===4&&(s.level||s.master)?(s.mobile?4:3):(s.mobile?6:5),
    maxBufferLength:30,backBufferLength:10,manifestLoadingTimeOut:20000,
    abrEwmaDefaultEstimate:s.mobile?220000:800000,abrBandWidthFactor:0.78,
    abrBandWidthUpFactor:0.58,
    startLevel:s.master?s.options.filter(v=>v<s.defaultLevel).length:0
   });
   h.on(H.Events.MEDIA_ATTACHED,()=>{if(valid())h.loadSource(src)});
   h.on(H.Events.MANIFEST_PARSED,()=>{if(valid()&&!started){if(s.mobile&&s.master)h.autoLevelCapping=0;if(!queued&&n.paused&&!tap&&!userPause)play();stage='segmen';say(title+' · Playlist OK, memuat video…')}});
   h.on(H.Events.FRAG_BUFFERED,()=>{if(queued)readyToPlay()});
   h.on(H.Events.FRAG_LOADED,(_,d)=>{
    if(!valid())return;
    const a=d?.frag?.stats?.loading;count++;
    if(a&&a.end>a.start){
     const sec=(a.end-a.start)/1000,dur=Number(d.frag.duration);
     segment=sec.toFixed(2)+' / '+dur.toFixed(1)+' dtk';
     if(s.mobile&&s.master){
      fast=sec<dur*.55?fast+1:0;
      if(sec>=dur*.9){
       h.autoLevelCapping=0;h.nextAutoLevel=0;
       detail='Unduhan lambat · bertahan di 144p'
      }else if(fast>=3&&!relax&&bufferedSeconds()>6){
       h.autoLevelCapping=-1;detail='Auto mengikuti jaringan'
      }
     }else if(s.mobile&&!s.auto&&sec>=dur&&s.level!==144){
      detail='Unduhan lambat · coba Auto atau 144p'
     }
    }
    update();
    if(!started){stage='decoding';say(title+' · Video diterima…')}});
   h.on(H.Events.ERROR,(_,e)=>{if(!valid())return;
    detail=String(e.details||'HLS').replace(/[^a-zA-Z0-9_]/g,'').slice(0,42)+' '+(Number(e.response?.code)||'');update();
    if(s.master&&s.mobile&&e.response?.code===502){h.autoLevelCapping=0;h.nextAutoLevel=0;fast=0}
    if(e.fatal||e.response?.code===403)retry(detail)});
   progress=Date.now();watch();h.attachMedia(n)
  }catch{retry('HLS.js gagal dimulai')}
 }
 start(native&&(/iP(ad|hone|od)/i.test(navigator.userAgent||'')||navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1))
}


async function displayObs(src,force,options=[],sourceHeight=0,adaptive=false,build='',seconds=2){
 if(!force&&obsVideo?.src===src&&!obsVideo.failed&&(!sourceHeight||obsVideo.sourceHeight===sourceHeight)){
  if(adaptive&&!obsVideo.adaptive&&obsVideo.auto){
   obsVideo.adaptive=true;obsVideo.change(obsVideo.defaultLevel)
  }
  return
 }
 stop();
 const node=document.createElement('video'),s=obsVideo={node,src,level:0,options:options.filter(h=>[144,240,360,480,720,1080].includes(h)),sourceHeight,loading:true},box=$('#player'),note=document.createElement('div');
 note.id='tdHint';
 note.role='status';
 const phone=/Android/i.test(navigator.userAgent||'')||matchMedia('(max-width: 800px), (pointer: coarse)').matches;
 const lite=navigator.connection?.saveData||['slow-2g','2g'].includes(navigator.connection?.effectiveType);
 s.options=s.options.filter(h=>h<sourceHeight).sort((a,b)=>b-a);
 s.seconds=seconds===4?4:2;
 s.build=build==='6.1'?'6.1':'lama';
 s.mobile=phone;s.adaptive=!!adaptive&&s.options.length>0;
 s.playlist=lite?'lite.m3u8':'auto.m3u8';
 s.cap=s.options.find(h=>h<=(lite?240:480))||s.options.at(-1);
 s.defaultLevel=s.options.find(h=>h<=(lite?144:phone?360:360))||s.options.at(-1)||0;
 if(pinned!==null&&pinned!==0&&!s.options.includes(pinned))pinned=null;
 s.auto=pinned===null&&!!s.options.length;
 s.level=s.auto?s.defaultLevel:pinned||0;
 node.controls=false;node.playsInline=true;node.muted=true;node.autoplay=!phone;node.crossOrigin='anonymous';
 box.replaceChildren(node,note);box.hidden=false;black.hidden=true;
 const guide=$('#guide'),current=()=>obsVideo===s;
 const say=(text,ok=false)=>{
  if(!current())return;
  note.textContent=text;note.hidden=ok;guide.textContent=text;
  $('#status').textContent=ok?'LIVE':'MEMUAT';
  $('#status').classList.toggle('onair',ok)
 };
 setupObs(s);say('Menghubungkan pemutar…');
 livePlayer(s,say,current)
}

let stageActive=false,stageJoined=false,stageChannel,stageClient,pendingStage=false,lastStage=0,stageRetry;
function stageRefresh(){
 if(!stageActive||document.hidden)return;
 if(busy){pendingStage=true;return}
 clearTimeout(stageRetry);const elapsed=Date.now()-lastStage;if(elapsed<2000){stageRetry=setTimeout(stageRefresh,2050-elapsed);return}
 lastStage=Date.now();sync()
}
function stageListen(on){
 stageActive=on;
 if(!on){
  if(stageChannel)stageClient.removeChannel(stageChannel);
  stageChannel=null;stageJoined=false;return
 }
 if(stageChannel||!window.supabase||!window.SB_URL||!window.SB_ANON)return;
 try{
  stageClient??=window.supabase.createClient(window.SB_URL,window.SB_ANON,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const ch=stageChannel=stageClient.channel('td-stage-'+id);
  ch.on('broadcast',{event:'refresh'},stageRefresh).subscribe(status=>{
   if(ch!==stageChannel)return;
   stageJoined=status==='SUBSCRIBED';
   if(stageJoined)stageRefresh()
  })
 }catch{stageChannel=null;stageJoined=false}
}
setInterval(()=>{if(stageActive&&!stageJoined&&!document.hidden&&!busy)stageRefresh()},8000);
window.addEventListener('pagehide',()=>stageListen(false));
document.addEventListener('contextmenu',e=>{if(!e.target.closest('input,textarea,[contenteditable=true]'))e.preventDefault()});
window.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if(k==='f12'||((e.ctrlKey||e.metaKey)&&((e.shiftKey||e.altKey)&&['i','j','c'].includes(k)||k==='u')))e.preventDefault()
},true);
function stageSoon(){
 if(deck.classList.contains('stageSoon'))return;
 stop();deck.classList.add('stageSoon');
 $('#status').textContent='Segera dimulai';$('#status').classList.remove('onair');
 $('#guide').textContent='Tetap di sini. Layar akan berganti saat admin memulai siaran.';
 black.innerHTML='<div class="stageBill"><span>✦ &nbsp; TrishaaDaily &nbsp; ✦</span><strong>Starting Soon</strong><small>Sebentar lagi kita nonton bareng</small><i></i></div>';
}

window.addEventListener('td:sb',()=>{if(stageActive)stageListen(true)});
// Switching a rendition keeps the same partner session and X-Play-Key.
function partnerQuality(p,h,H,alive){
 const row=$('#tdLevels'),menu=$('#tdResolution'),note=$('#tdResolutionNote'),v=p.node;
 let choices=new Map(),selected=0,repairAt=-Infinity;
 const valid=()=>alive()&&p.node===v&&p.engine===h;
 function status(){
  if(!valid())return;
  const actual=v.videoHeight;
  const current=actual?'Diputar '+actual+'p':'Menunggu video';
  const hint=!h?'Auto perangkat':choices.size<2?'Satu kualitas':
    selected?(actual===selected?'Manual':'Target '+selected+'p'):'Auto';
  note.textContent=current+' · '+hint;
  partnerDiagnostics.quality={actual:actual||null,target:selected||null};
 }
 function guard(){
  if(!valid()||!h||!selected)return;
  const i=choices.get(selected);
  if(i===undefined||!h.levels[i]||h.levels[i].height!==selected)return;
  if((h.autoLevelEnabled||h.manualLevel!==i)&&performance.now()-repairAt>2500){
   repairAt=performance.now();
   h.nextLevel=i;
  }
  status()
 }
 function apply(user=false){
  if(!valid())return;
  selected=Number(menu.value);
  if(!choices.has(selected))selected=0;
  if(user)p.targetHeight=selected;
  repairAt=-Infinity;
  if(h){
   const i=selected?choices.get(selected):-1;
   if(i===-1)h.loadLevel=-1;
   else if(user&&v.readyState>=2&&h.currentLevel!==i)h.currentLevel=i;
   else if(v.readyState<2){h.startLevel=i;h.loadLevel=i}
   else h.nextLevel=i;
  }
  status()
 }
 function refresh(){
  if(!valid())return;
  choices=new Map();
  (h?.levels||[]).forEach((level,i)=>{
   const height=Number(level.height);
   if(Number.isInteger(height)&&height>0&&!choices.has(height))choices.set(height,i)
  });
  menu.replaceChildren(new Option('Auto','0'));
  if(choices.size>1){
   for(const height of [...choices.keys()].sort((a,b)=>b-a))
    menu.add(new Option(height+'p',String(height)))
  }
  menu.disabled=choices.size<2;
  const target=p.targetHeight||0;
  menu.value=String(!menu.disabled&&choices.has(target)?target:0);
  if(target||selected)apply();
  row.hidden=false;status()
 }
 menu.onchange=()=>apply(true);
 v.onresize=v.onloadedmetadata=status;
 if(h){
  h.on(H.Events.MANIFEST_PARSED,refresh);
  h.on(H.Events.LEVELS_UPDATED,refresh);
  h.on(H.Events.LEVEL_SWITCHED,guard);
  h.on(H.Events.FRAG_CHANGED,guard);
  h.on(H.Events.ERROR,(_,e)=>{if(!e.fatal)queueMicrotask(guard)})
 }else refresh()
}

// HLS compatibility layer.
// IMPORTANT: RFC 8216 rounds EXTINF to the nearest integer, not up with ceil().
// TARGETDURATION must also stay constant across reloads of the same media playlist.
const partnerPlaylistState=new Map();
const partnerDiagnostics={server:null,source:null,hlsVersion:null,startedAt:null,adjustments:0,lastPlaylist:null,lastError:null,lastEvent:null,playlistRequests:0,validPlaylists:0};
function playlistKey(url){
 try{
  const u=new URL(url,location.href);
  // Query strings can contain expiring playback signatures; never retain them in diagnostics/cache keys.
  return u.origin+u.pathname
 }catch{return String(url||'').split('?')[0]}
}
function repairPlaylist(text,url=''){
 if(typeof text!=='string')return null;
 let t=text.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimStart();
 const lines=t.split('\n');
 if(!/^#EXTM3U\s*$/i.test((lines[0]||'').trim()))return null;
 // Normalize leading/trailing whitespace on playlist lines; segment URIs are still preserved internally.
 const clean=lines.map(line=>line.trim());
 const normalized=clean.join('\n');
 // A master playlist has no EXTINF/TARGETDURATION. HLS.js parses its variants normally.
 if(clean.some(line=>/^#EXT-X-STREAM-INF:/i.test(line)))return normalized;
 const durations=clean.map(line=>{
  const m=line.match(/^#EXTINF:\s*([0-9]+(?:\.[0-9]+)?)/i);
  return m?Number(m[1]):NaN
 }).filter(x=>Number.isFinite(x)&&x>0);
 const maxRounded=durations.length?Math.max(1,...durations.map(x=>Math.round(x))):0;
 const targetIndexes=[];
 clean.forEach((line,i)=>{if(/^#EXT-X-TARGETDURATION:/i.test(line))targetIndexes.push(i)});
 const rawTarget=targetIndexes.length?clean[targetIndexes[0]].split(':').slice(1).join(':').trim():'';
 const parsedTarget=/^\d+$/.test(rawTarget)?Number(rawTarget):0;
 const key=playlistKey(url),previous=partnerPlaylistState.get(key)||0;
 // Preserve a stable target duration per playlist URL. Only increase it when a newly observed
 // segment genuinely requires it (RFC 8216: EXTINF is rounded to nearest integer).
 let stable=Math.max(previous,parsedTarget,maxRounded,1);
 if(!durations.length&&parsedTarget>0)stable=Math.max(previous,parsedTarget);
 if(!durations.length&&!parsedTarget&&!previous){
  // LL-HLS playlists can temporarily contain PART tags before the first complete EXTINF.
  // Do not invent a target duration without a segment duration to base it on.
  partnerDiagnostics.lastPlaylist={url:key,targetDuration:0,maxSegmentRounded:0,segments:0,partialSegments:clean.filter(x=>/^#EXT-X-PART:/i.test(x)).length,normalized:false,reason:'no-complete-segments'};
  return normalized;
 }
 partnerPlaylistState.set(key,stable);
 const targetTag='#EXT-X-TARGETDURATION:'+stable;
 const existingValid=targetIndexes.length===1&&/^\d+$/.test(rawTarget)&&parsedTarget===stable;
 let output=normalized,changed=false;
 if(targetIndexes.length){
  if(!existingValid){
   clean[targetIndexes[0]]=targetTag;
   for(const i of targetIndexes.slice(1).reverse())clean.splice(i,1);
   output=clean.join('\n');changed=true;
  }
 }else{
  clean.splice(1,0,targetTag);output=clean.join('\n');changed=true;
 }
 if(changed)partnerDiagnostics.adjustments++;
 partnerDiagnostics.lastPlaylist={url:key,targetDuration:stable,sourceTarget:rawTarget||null,maxSegmentRounded:maxRounded,segments:durations.length,partialSegments:clean.filter(x=>/^#EXT-X-PART:/i.test(x)).length,normalized:changed};
 return output;
}
function safePlaylistLoader(H){
 const Base=H.DefaultConfig.loader,lastGood=new Map(),badCount=new Map();let logged=0;
 return class extends Base{
  load(context,config,callbacks){
   const done=callbacks.onSuccess,key=playlistKey(context.url);
   partnerDiagnostics.playlistRequests++;
   super.load(context,config,{...callbacks,onSuccess:(response,stats,ctx,details)=>{
    if(typeof response.data==='string'){
     const fixed=repairPlaylist(response.data,context.url);
     if(fixed&&/^\s*#EXTM3U/.test(fixed)){
      const original=response.data.replace(/^\uFEFF/,'').replace(/\r\n?/g,'\n').trimStart();
      if(fixed!==original&&logged++<1)console.info('[TrishaaDaily] Playlist dinormalisasi hanya jika TARGETDURATION memang tidak valid.');
      lastGood.set(key,{text:fixed,at:Date.now()});badCount.set(key,0);partnerDiagnostics.validPlaylists++;response.data=fixed;
     }else{
      const entry=lastGood.get(key),bad=(badCount.get(key)||0)+1;badCount.set(key,bad);
      // Reuse only a very recent valid playlist for a brief transient response; never loop stale media.
      if(entry&&Date.now()-entry.at<5000&&bad<=1){
       response.data=entry.text;
       partnerDiagnostics.lastEvent='temporary-invalid-playlist-used-last-good';
      }else{
       partnerDiagnostics.lastEvent='playlist-response-not-valid-m3u8';
      }
     }
    }
    done(response,stats,ctx,details)
   }});
  }
 }
}
window.TDPartnerDiagnostics=()=>({
 ...partnerDiagnostics,
 server:partnerRoom?.server||partnerDiagnostics.server,
 player:partnerRoom?.node?{currentTime:Number(partnerRoom.node.currentTime.toFixed(2)),readyState:partnerRoom.node.readyState,networkState:partnerRoom.node.networkState,paused:partnerRoom.node.paused,bufferedAhead:(()=>{const n=partnerRoom.node;for(let i=0;i<n.buffered.length;i++)if(n.buffered.start(i)<=n.currentTime+.2&&n.buffered.end(i)>n.currentTime)return Number((n.buffered.end(i)-n.currentTime).toFixed(2));return 0})()}:null,
 note:'Output is sanitized; signed query parameters and play keys are not included.'
});

function partnerEstimate(){
 const net=navigator.connection;
 if(net?.saveData||['2g','slow-2g'].includes(net?.effectiveType))return 180000;
 if(net?.effectiveType==='3g')return 470000;
 return Math.max(250000,Math.min(2400000,(Number(net?.downlink)||1.6)*650000))
}


let partnerRoom=null;
const dock=$('#partnerBar'),dPlay=$('#dockPlay'),dSound=$('#dockSound'),dFull=$('#dockFull');
const dVolume=$('#dockVolume'),dValue=$('#dockValue');
let liveVolume=1,liveMute=false;
try{
 const saved=localStorage.getItem('td-live-volume');
 if(Number(saved)>0&&Number(saved)<=1)liveVolume=Number(saved);
}catch{}
let hideDock;
function dockShow(visible=true){
 clearTimeout(hideDock);
 const v=partnerRoom?.node;
 const hide=expanded&&v&&!v.paused&&!visible;
 deck.classList.toggle('dockHidden',!!hide);
 if(!hide&&expanded&&v&&!v.paused)hideDock=setTimeout(()=>dockShow(false),3500)
}
function dockSync(){
 const v=partnerRoom?.node;
 dPlay.disabled=dSound.disabled=!v;
 const percent=v&&!v.muted?Math.round(v.volume*100):0;
 dVolume.disabled=!v||!!v.deviceVolume;
 dVolume.value=String(percent);
 dVolume.setAttribute('aria-valuetext',percent+'%');
 dValue.textContent=v?.deviceVolume?'HP':percent+'%';
 dVolume.title=v?.deviceVolume?'Gunakan tombol volume perangkat':'Volume '+percent+'%';
 label(dPlay,v&&!v.paused?'Jeda':'Putar');dPlay.querySelector('path').setAttribute('d',v&&!v.paused?'M6 4h4v16H6zm8 0h4v16h-4z':'M6 3v18l15-9z');
 label(dSound,v?.muted?'Aktifkan suara':'Bisukan');$('#dockWaves').setAttribute('d',v?.muted?'M16 9l6 6m0-6-6 6':'M16 8q4 4 0 8m3-11q7 7 0 14');
 label(dFull,expanded?'Keluar dari layar penuh':'Layar penuh');
 dFull.querySelector('path').setAttribute('d',expanded?'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6':'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6');
 dockShow()
}
dPlay.onclick=()=>{const v=partnerRoom?.node;if(v)v.paused?v.play().catch(()=>{$('#partnerMessage').textContent='Coba pilih server lagi.'}):v.pause()};
dSound.onclick=()=>{
 const v=partnerRoom?.node;if(!v)return;
 liveMute=!v.muted&&v.volume>0;
 if(!liveMute&&!v.volume)try{v.volume=liveVolume}catch{}
 v.muted=liveMute;dockSync()
};
dVolume.oninput=()=>{
 const v=partnerRoom?.node;if(!v)return;
 const level=Number(dVolume.value)/100;
 if(level){
  try{v.volume=level}catch{}
  if(Math.abs(v.volume-level)>.01){
   v.deviceVolume=true;
   $('#partnerMessage').textContent='Gunakan tombol volume perangkat untuk mengatur suara.';
   dockSync();return
  }
  liveVolume=level;
  try{localStorage.setItem('td-live-volume',String(level))}catch{}
 }
 v.muted=liveMute=!level;dockSync()
};
dFull.onclick=()=>expand.click();
dock.addEventListener('pointerdown',()=>clearTimeout(hideDock));
dock.addEventListener('click',e=>{if(e.target.tagName!=='SELECT')dockShow()});
dock.addEventListener('change',()=>dockShow());
dock.addEventListener('focusin',()=>dockShow());
$('#tdResolution').addEventListener('blur',()=>dockShow());
deck.addEventListener('pointermove',e=>{if(partnerRoom&&expanded&&e.pointerType==='mouse'&&!dock.contains(e.target))dockShow()});
deck.addEventListener('keydown',e=>{
 if(!partnerRoom)return;
 dockShow();
 if(e.target.closest('button,select,input'))return;
 if(e.key===' '){e.preventDefault();dPlay.click()}
 if(e.key==='f')dFull.click();
 if(e.key==='m')dSound.click()
});
function bindDock(v){
 v.controls=false;v.setAttribute('aria-label','Siaran langsung');
 for(const ev of ['play','pause','volumechange','playing'])v.addEventListener(ev,()=>{if(partnerRoom?.node===v)dockSync()});
 v.onclick=()=>{if(expanded)dockShow(deck.classList.contains('dockHidden'));else dPlay.click()};
 dockSync()
}

function releasePartner(p){
 clearTimeout(p.retryTimer);p.retryTimer=null;
 p.abort?.abort();p.engine?.destroy();p.engine=null;
 $('#tdLevels').hidden=true;$('#tdResolution').onchange=null;$('#tdResolutionNote').textContent='';
 if(p.node)p.node.onresize=p.node.onloadedmetadata=null;
 if(p.node){
  p.node.onplaying=p.node.onerror=null;
  p.node.pause();p.node.removeAttribute('src');p.node.load();p.node.remove();p.node=null;
 }
}
function endPartner(){
 const p=partnerRoom;if(!p)return;
 partnerRoom=null;clearTimeout(hideDock);deck.classList.remove('tdPartner','dockHidden');releasePartner(p);
 $('#partnerBar').hidden=true;$('#partnerChoices').replaceChildren()
}
function partnerButtons(p,d){
 let preferred;
 const choices=$('#partnerChoices');
 for(const b of [...choices.children])if(!d.servers.includes(b.dataset.server))b.remove();
 for(const n of d.servers){
  const prev=[...choices.children].find(b=>b.dataset.server===n);
  if(prev){if(n===d.primary)preferred=prev;continue}
  const btn=document.createElement('button');btn.type='button';
  btn.className='cta';btn.dataset.server=String(n);btn.setAttribute('aria-label','Server '+n);btn.innerHTML='<span class="long">Server </span>';btn.append(String(n));
  btn.style.cssText='min-height:42px;padding:9px 15px;border-radius:20px;background:#ffe2ee;color:#772047;font-weight:700;cursor:pointer;border:0';
  if(d.replay){btn.textContent='Putar replay';btn.setAttribute('aria-label','Putar replay')}
  btn.onclick=()=>startPartner(p,n,btn);
  $('#partnerChoices').append(btn);if(n===d.primary)preferred=btn
 }

 return preferred
}
function partnerScreen(d){
 if(!partnerRoom)void loadHls().catch(()=>{});
 const switching=deck.classList.contains('stageSoon')||!!partnerRoom;
 if(partnerRoom?.rev===d.revision){
  const p=partnerRoom,preferred=partnerButtons(p,d);
  if(p.server&&!d.servers.includes(p.server)){
   const muted=p.node?.muted??true;
   const next=preferred||$('#partnerChoices').firstElementChild;
   if(next)void startPartner(p,next.dataset.server,next,muted);
   else releasePartner(p)
  }
  return
 }
 stop();
 const p=partnerRoom={rev:d.revision,server:null,node:null,replay:!!d.replay};
 $('#tdTrace').hidden=!d.trace;$('#tdTrace').textContent=d.trace?'TD · '+d.trace:'';
 let preferred;
 $('#partnerBar').hidden=false;deck.classList.add('tdPartner');dockSync();
 $('#status').textContent='Live';$('#status').classList.add('onair');
 $('#guide').textContent='Kalau siaran tersendat, coba server lain yang tersedia.';
 black.textContent='Pilih server untuk menonton';
 $('#partnerMessage').textContent='Tekan Putar saat kamu siap.';
 if(d.replay){
  $('#status').textContent='Replay';$('#status').classList.remove('onair');
  $('#guide').textContent='Tekan Putar replay untuk memulai sesi pribadi.';
  black.textContent='Rekaman tersedia';
 }
 preferred=partnerButtons(p,d);
 if(switching&&preferred)void startPartner(p,d.primary,preferred,true)
}
async function startPartner(p,n,btn,automatic=false,attempt=0){
 if(p!==partnerRoom||btn.disabled)return;
 p.server=String(n);partnerDiagnostics.server=String(n);partnerDiagnostics.source=n==='4'?'everythingjkt48.com':n==='5'?'pt.48connect.my.id':n==='2'?'hls.everythingjkt48.com':n==='3'?'hls.everything48connect.my.id':'everythingjkt48.com';partnerDiagnostics.hlsVersion='1.6.13';partnerDiagnostics.startedAt=new Date().toISOString();partnerDiagnostics.lastError=null;partnerDiagnostics.lastEvent='starting';
 releasePartner(p);
 const abort=p.abort=new AbortController(),alive=()=>partnerRoom===p&&!abort.signal.aborted;
 const message=$('#partnerMessage'),box=$('#player'),label=p.replay?'Replay':'Server '+n;
 for(const b of $('#partnerChoices').children){
  b.setAttribute('aria-pressed',String(b===btn));b.disabled=b===btn;b.style.opacity=b===btn?'0.65':'1'
 }
 const fail=msg=>{
  if(!alive())return;
  releasePartner(p);dockSync();btn.disabled=false;btn.style.opacity='1';
  box.hidden=true;black.hidden=false;black.textContent='Siaran belum bisa diputar';
  message.textContent=label+' · '+msg
 };
 const read=async(url,options={})=>{
  const timer=new AbortController(),cancel=()=>timer.abort(),timeout=setTimeout(cancel,18000);
  abort.signal.addEventListener('abort',cancel,{once:true});
  let r,raw;
  try{
   r=await fetch(url,{...options,cache:'no-store',signal:timer.signal});
   raw=await r.text()
  }finally{clearTimeout(timeout);abort.signal.removeEventListener('abort',cancel)}
  if((n==='4'||n==='5')&&url!=='/api/stream'&&!r.ok){
   const phase=new URL(url).pathname.startsWith('/api/partner/session/exchange/')?'Pertukaran sesi':'Sumber cadangan';
   partnerDiagnostics.lastError={server:n,details:phase,httpStatus:r.status};
   if(r.status===404)throw Error(phase+' tidak ditemukan (HTTP 404). Pilih server lain dan beri tahu admin.');
   if(r.status===403||r.status===401)throw Error(phase+' ditolak (HTTP '+r.status+'). Cek izin partner.');
   throw Error(phase+' gagal (HTTP '+r.status+').')
  }
  if(r.ok&&raw.trimStart().startsWith('#EXTM3U'))return {playlist_url:r.url||url};
  if(n==='5'&&r.ok&&url!=='/api/stream'&&/^https:\/\/[^\s<>"]+$/.test(raw.trim()))return {playlist_url:raw.trim()};
  let j;try{j=JSON.parse(raw)}catch{throw Error('Respons tidak dikenali (HTTP '+r.status+').')}
  if(!r.ok||j?.error||j?.success===false){
   const code=j?.code||j?.error?.code||j?.error;
   throw Error(url==='/api/stream'&&typeof j?.error==='string'?j.error:/^[A-Z_]{3,40}$/.test(code)?code:'HTTP '+r.status)
  }
  return j?.data??j
 };
 const checked=(url,base,strict=false)=>{
  if(typeof url!=='string'||!url)throw Error('Playlist tidak tersedia.');
  const u=new URL(url,base);
  if(u.protocol!=='https:'||u.username||u.password||(strict&&u.origin!=='https://everythingjkt48.com'))throw Error('Alamat partner tidak dikenali.');
  return u.href
 };
 try{
  black.hidden=false;black.textContent='Menghubungkan…';box.hidden=true;
  message.textContent=label+' · Menyiapkan siaran…';
  const began=performance.now(),times=partnerDiagnostics.timingMs={};
  const mark=k=>{times[k]=Math.round(performance.now()-began)};
  const ticket=await read('/api/stream' ,{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action:'watch',event:id,partnerPlay:true,server:n,seen:p.replay?'replay':'live'})});
  if(!alive())return;
  mark("ticket");
  let signed=n==='1'||n==='replay'||!!ticket.exchange;
  const base=signed?'https://everythingjkt48.com':ticket.direct;
  if(!base||signed&&!ticket.exchange)throw Error('Acara berubah. Tekan Perbarui.');
  partnerDiagnostics.source=new URL(base).hostname;
  let info=await read(signed?checked(ticket.exchange,base,true):checked(base,location.href),{credentials:'omit'});
  if(!alive())return;
  if(!signed&&info?.playback_url&&!info.playlist_url&&info.playback_url.includes('/session/exchange/')){
   if(n==='5')signed=true;
   info=await read(checked(info.playback_url,base,true),{credentials:'omit'})
  }
  if(!alive())return;
  mark('source');
  if(!info)throw Error('Belum ada siaran.');
  if(typeof info==='object'&&info.playback&&typeof info.playback==='object')info=info.playback;
  if(n==='5'&&!signed&&typeof info==='object'&&info.stream_url&&!info.playlist_url)info.playlist_url=info.stream_url;
  const node=p.node=document.createElement('video');
  try{node.volume=liveVolume}catch{}
  node.muted=automatic||liveMute;
  node.addEventListener('playing',()=>mark('playing'),{once:true});
  bindDock(node);
  if(p.replay){node.controls=true;node.onclick=null;node.setAttribute('aria-label','Replay EverythingJKT48')}
  node.playsInline=true;node.preload='auto';
  node.setAttribute('controlslist','nodownload noremoteplayback');node.disablePictureInPicture=true;
  node.onplaying=()=>{if(alive()){message.textContent=label+' · Sedang diputar';metricStart()}};
  node.onerror=()=>fail('Video gagal dimuat. Coba lagi atau pilih server lain.');
  const native=node.canPlayType('application/vnd.apple.mpegurl');
  const playlist=typeof info==='string'?info:info.playlist_url||info.hls_url||info.url||info.playback_url||info.m3u8;
  if((n==='4'||n==='5')&&!playlist&&!info.native_playlist_url)throw Error('Partner tidak mengirim alamat playlist yang dikenali.');
  const fallback=native&&(info.native_playlist_url||(!signed&&!info.play_key&&playlist));
  const H=playlist&&(!signed||info.play_key)?await loadHls():null;
  if(!alive())return;
  box.replaceChildren(node);black.hidden=true;box.hidden=false;
  const play=()=>{if(alive())node.play().catch(()=>{if(alive())message.textContent=label+' · Tekan ▶ pada video.'})};
  let originalError='';
  const useNative=()=>{
   const previous=p.engine;p.engine=null;
   node.onerror=null;previous?.destroy();
   node.onerror=()=>fail(originalError||'Pemutar bawaan gagal. Pilih server lain.');
   partnerQuality(p,null,null,alive);
   node.src=checked(fallback,base);play()
  };
  if(H?.isSupported()){
   if(signed&&!info.play_key)throw Error('Kunci sesi tidak tersedia.');
   const src=checked(playlist,base);
   const h=p.engine=new H({startLevel:n==='1'&&!p.targetHeight?0:-1,preserveManualLevelOnError:true,abrEwmaDefaultEstimate:partnerEstimate(),abrBandWidthFactor:0.9,abrBandWidthUpFactor:0.75,
    ...(p.replay?{maxBufferLength:180,maxMaxBufferLength:360,maxBufferSize:360000000,backBufferLength:45}:{maxBufferLength:24,maxMaxBufferLength:48,maxBufferSize:48*1024*1024,backBufferLength:10,liveSyncDurationCount:3,liveMaxLatencyDurationCount:8,pLoader:safePlaylistLoader(H)}),
    xhrSetup(xhr,url){
     if(info.play_key&&new URL(url,src).origin===new URL(src).origin)xhr.setRequestHeader('X-Play-Key',info.play_key)
    }});
   partnerQuality(p,h,H,alive);
   h.on(H.Events.ERROR,(_,e)=>{
    if(!alive()||p.engine!==h)return;
    if(!e.fatal){
     if(['bufferStalledError','fragLoadError','levelLoadError','fragParsingError'].includes(e.details)){
      partnerDiagnostics.lastEvent={details:String(e.details),reason:String(e.reason||'').slice(0,120),at:new Date().toISOString()};
     }
     return;
    }
    if(n==='4'||n==='5'){
     const status=Number(e.response?.code||e.networkDetails?.status||0);
     const detail=String(e.details||'mediaError').replace(/[^A-Za-z0-9_]/g,'').slice(0,48);
     partnerDiagnostics.lastError={server:n,details:detail,httpStatus:status||null};
     originalError='HLS '+detail+(status?' (HTTP '+status+')':'')+'. Coba server lain.';
     if([401,403,404].includes(status)){fail(originalError);return}
    }
    if(e.details==='levelParsingError'){
     const status=Number(e.response?.code||e.networkDetails?.status||0);
     const reason=String(e.reason||e.error?.message||'');
     partnerDiagnostics.lastError={server:String(n),details:String(e.details),reason:reason.slice(0,180),httpStatus:status||null,at:new Date().toISOString()};
     const tag=/target.?duration/i.test(reason)?'Format durasi playlist':
      /no segments|empty playlist/i.test(reason)?'Playlist belum berisi segmen':
      /extm3u|delimiter/i.test(reason)?'Format playlist':'Playlist gagal dibaca';
     const muted=node.muted;
     p.parseErrors=(p.parseErrors||0)+1;
     // First recover inside the same HLS instance. Restarting the whole partner session
     // on every playlist parse error caused black screens and unnecessary re-auth/session churn.
     if(p.parseErrors<=2&&p.engine===h&&status!==401&&status!==403){
      message.textContent=label+' · Memulihkan playlist tanpa memulai ulang sesi…';
      p.retryTimer=setTimeout(()=>{if(alive()&&p.engine===h){try{h.stopLoad();h.startLoad(-1)}catch{}}},900);
      return;
     }
     const primaryBtn=[...$('#partnerChoices').children].find(b=>b.dataset.server==='1');
     if(n!=='1'&&primaryBtn){
      releasePartner(p);box.hidden=true;black.hidden=false;black.textContent='Beralih ke server utama…';
      message.textContent=label+' · '+tag+' · Server alternatif gagal dipulihkan. Beralih ke Server 1.';
      for(const b of $('#partnerChoices').children){b.disabled=false;b.style.opacity='1'}
      p.retryTimer=setTimeout(()=>{if(partnerRoom===p)void startPartner(p,'1',primaryBtn,muted,0)},700);
      return;
     }
     fail(tag+'. Coba Perbarui atau pilih server lain.');return;
    }
    if(fallback&&!node.videoHeight){useNative();return}
    fail('HLS '+e.details+' · Coba server lain atau buka sesi baru.')
   });
   h.on(H.Events.MANIFEST_PARSED,()=>{if(p.engine===h){mark('manifest');partnerDiagnostics.lastEvent='manifest-parsed';play()}});
   h.on(H.Events.LEVEL_LOADED,(_,data)=>{
    if(p.engine!==h)return;
    p.parseErrors=0;
    partnerDiagnostics.lastEvent='level-loaded';
    const details=data?.details||{};
    if(details.targetduration)partnerDiagnostics.lastPlaylist={...(partnerDiagnostics.lastPlaylist||{}),hlsTargetDuration:details.targetduration,level:details.level,live:!!details.live,fragments:details.fragments?.length||0};
   });
   h.on(H.Events.FRAG_BUFFERED,(_,data)=>{if(p.engine===h)partnerDiagnostics.lastEvent={type:'fragment-buffered',sn:data?.frag?.sn??null,at:new Date().toISOString()}});
   for(const ev of ['waiting','stalled','playing','canplay'])node.addEventListener(ev,()=>{if(alive())partnerDiagnostics.lastEvent={type:'video-'+ev,currentTime:Number(node.currentTime.toFixed(2)),readyState:node.readyState,at:new Date().toISOString()}});
   h.loadSource(src);h.attachMedia(node)
  }else if(fallback){
   useNative()
  }else throw Error('Pemutar HLS tidak tersedia. Coba Chrome atau Safari terbaru.');
  message.textContent=label+' · Memuat video…';
  btn.disabled=false;btn.style.opacity='1';
 }catch(e){fail(e.name==='TypeError'?'Periksa izin domain dan koneksi partner.':e.message)}
}

function stop(preserveFull=false){
 deck.classList.remove('stageSoon');$('#tdTrace').hidden=true;
 endPartner();
 clearReplayFrame();
 if(obsVideo){const o=obsVideo;obsVideo=null;
 $('#tdMobile').hidden=true;$('#tdRescue').onclick=$('#tdTest').onclick=$('#tdSwap').onclick=null;
 deck.classList.remove('obs','tdIdle');delete deck.dataset.stateTd;
 tdSplash.hidden=true;tdWait.hidden=true;mode.hidden=false;variants.replaceChildren();variants.hidden=true;
 clearTimeout(o.timer);o.engine?.destroy();o.node.pause();o.node.removeAttribute('src');o.node.load()}
 clearFile();
 resetBar(preserveFull);
 generation++;video='';try{player?.destroy()}catch{}player=null;
 $('#player').hidden=true;$('#player').replaceChildren();black.hidden=false
}
function offline(text='Stream belum online',message='Halaman ini akan diperbarui otomatis.'){
 stop();black.textContent=text;$('#guide').textContent=message;$('#status').textContent='Ruang tunggu';$('#status').classList.remove('onair')
}
function locked(title,message){
 stageListen(false);
 stop();show.hidden=true;$('#lock').hidden=false;$('#lockTitle').textContent=title;$('#reason').textContent=message;
 if(denied){$('#back').hidden=false;$('#back').textContent='Kembali ke streaming';$('#back').href='/streaming';return}$('#back').hidden=false;$('#back').href=valid?'/streaming?acara='+encodeURIComponent(id):'/streaming'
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
 if(!preserveFull)manual=false;
 stop(preserveFull);black.textContent='Memuat tayangan…';$('#guide').textContent='';black.classList.add('loading');video=code;const seq=generation;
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
    $('#status').textContent=isVod?'Video':'LIVE';$('#status').classList.add('onair');
    transport(e.target.getPlayerState());soundUI(e.target.getVolume(),e.target.isMuted())
   },
   onPlaybackQualityChange:e=>{if(seq===generation)quality(e.data)},
   onStateChange:e=>{
    if(seq!==generation)return;
    if(e.data===1)metricStart();
    if(e.data===0&&isVod){transport(2);return}
    if(e.data===0){fail('Pemutaran telah berakhir.');return}
    if(ready)transport(e.data)
   },
   onError:e=>fail([101,150].includes(e.data)?'Pemilik video tidak mengizinkan penyematan.':'Video belum tersedia di YouTube.')
  }})
 }catch(e){fail(e.message)}
}
let local=null;
const downloadMP4=$('#mp4Download');
if(valid)$('#eventFeedback').href='/feedback?acara='+encodeURIComponent(id);
function fileDownload(h){
 downloadMP4.hidden=!h;
 if(!h){downloadMP4.removeAttribute('href');return}
 downloadMP4.href='/api/stream?action=download&event='+encodeURIComponent(id)+'&h='+h;
 downloadMP4.textContent='↓  Unduh MP4 · '+h+'p'
}
const seek=$('#seek'),variants=$('#variants');
function clearFile(){
 fileDownload(0);
 if(!local)return;
 const n=local.node,old=local;local=null;old.stream?.destroy();
 if(n.tagName==='VIDEO'){n.pause();n.removeAttribute('src');n.load()}
 deck.classList.remove('file');seek.hidden=true;
 for(const x of [toggle,sound,volume,q,mode])x.hidden=false;
 variants.replaceChildren();variants.hidden=true;q.disabled=false;
 q.removeAttribute('aria-label');$('#qualityInfo').textContent='';
}
const clock=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
function position(){
 const n=local.node;
 if(!Number.isFinite(n.duration)||!n.duration)return;
 if(!seek.matches(':active'))seek.value=Math.round(1000*n.currentTime/n.duration);
 signal.textContent=clock(n.currentTime)+' / '+clock(n.duration)
}
seek.oninput=()=>{
 if(local?.kind==='video'&&Number.isFinite(local.node.duration))local.node.currentTime=local.node.duration*seek.value/1000
};
function fileState(state){
 stateNow=state;deck.dataset.watching=local.kind==='video'&&state===1?'yes':'no';
 const playing=state===1,photo=local.kind==='photo';
 label(toggle,playing?'Jeda':'Putar');
 $('#playPath').setAttribute('d',playing?'M5 4H10V20H5ZM14 4H19V20H14Z':'M6 3L21 12 6 21Z');
 signal.className='signal';
 if(photo)signal.textContent='FOTO';else position();
 reveal()
}
function filePanel(){
 settings.hidden=false;q.setAttribute('aria-expanded','true');
 mode.hidden=true;variants.hidden=false;variants.replaceChildren();
 if(local.hls){
  const item=local,h=item.engine;
  $('#qualityInfo').textContent=h?'Kualitas sesuai sumber. Auto mengikuti jaringan.':'Kualitas otomatis dari perangkat.';
  const levels=[{index:-1,label:'Auto'},...(h?.levels||[]).map((v,index)=>({index,label:v.height?v.height+'p':Math.round(v.bitrate/1000)+' kbps'}))];
  for(const v of levels){
   const b=document.createElement('button');b.type='button';b.textContent=v.label;
   b.setAttribute('aria-pressed',String((item.choice??-1)===v.index));
   b.onclick=()=>{if(local!==item)return;if(h)h.currentLevel=v.index;item.choice=v.index;panel(false);reveal()};variants.append(b)
  }
  return
 }
 $('#qualityInfo').textContent=local.files.length===1?'Hanya satu resolusi yang diunggah.':'Pilih kualitas video';
 for(const f of local.files){
  const b=document.createElement('button');b.type='button';b.textContent=f.h+'p';b.setAttribute('aria-pressed',String(f.h===local.h));
  b.onclick=()=>{panel(false);if(local.h!==f.h)changeVersion(f);reveal()};variants.append(b)
 }
}
function changeVersion(f,resumeAt,playAfter){
 const item=local,n=item.node;
 const time=resumeAt??n.currentTime,running=playAfter??!n.paused;
 fileDownload(f.h);
 item.h=f.h;item.started=Date.now();q.textContent=f.h+'p';q.title='Kualitas video';
 n.onloadedmetadata=()=>{
  if(local!==item||item.h!==f.h)return;
  if(time&&Number.isFinite(n.duration))n.currentTime=Math.min(time,n.duration);
  position();
  if(running)n.play().catch(()=>{if(local===item)fileState(2)})
 };
 n.src=f.url;n.load()
}
// Hanya pemutar yang benar-benar berjalan yang mengirim sinyal putar.
let metricFrame=null,metricLast=0,metricOpened='',metricUntil=0;
function metricPlaying(){
 try{
  const n=partnerRoom?.node||obsVideo?.node||local?.node;
  if(n)return !n.paused&&!n.ended&&n.readyState>=2;
  return (metricFrame||player)?.getPlayerState?.()===1
 }catch{return false}
}
function metricStart(){
 if(!valid||Date.now()-metricLast<15000)return;
 metricLast=Date.now();
 fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},
  body:JSON.stringify({action:'watch',event:id,usage:'play'}),cache:'no-store',keepalive:true}).catch(()=>{})
}
function metricWatch(){
 if(metricPlaying()){
  if(Date.now()-metricLast<45000)return null;
  metricLast=Date.now();return 'play'
 }
 return Date.now()>=metricUntil?'open':null
}

let replayFrame=null;
function clearReplayFrame(){
 if(!replayFrame)return;
 try{metricFrame?.destroy()}catch{}metricFrame=null;
 replayFrame.remove();
 replayFrame=null;
 deck.style.removeProperty('display');
 const a=$('#mp4Download');a.hidden=true;a.removeAttribute('href')
}
function showReplayFrame(data,eventId){
 if(!replayFrame||replayFrame.dataset.replayUrl!==data.embed){
  clearReplayFrame();stop();
  const frame=document.createElement('iframe');
  frame.title=data.provider==='youtube'?'Replay YouTube':'Replay Google Drive';
  frame.allow='fullscreen; picture-in-picture; encrypted-media';
  frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';
  frame.style.cssText='display:block;width:100%;aspect-ratio:16/9;height:auto;border:0;background:#000';
  frame.dataset.replayUrl=data.embed;
  frame.src=data.provider==='youtube'?data.embed+'&enablejsapi=1&origin='+encodeURIComponent(location.origin):data.embed;
  deck.before(frame);replayFrame=frame;
  if(data.provider==='youtube')loadYT().then(()=>{
   if(replayFrame!==frame)return;
   metricFrame=new YT.Player(frame,{events:{onStateChange:e=>{if(replayFrame===frame&&e.data===1)metricStart()}}})
  }).catch(()=>{});
 }
 deck.style.setProperty('display','none','important');
 $('#status').textContent='Replay';$('#status').classList.remove('onair');
 $('#guide').textContent='Gunakan kontrol di dalam video untuk memutar atau membuka layar penuh.';
 const a=$('#mp4Download');a.hidden=!data.canDownload;
 if(data.canDownload){a.href='/api/stream?action=download&event='+encodeURIComponent(eventId);a.textContent='Unduh Video'}
 else a.removeAttribute('href')
}
function displayMedia(data,force=false){
 const key=(data.replay?'replay/':'')+data.files.map(f=>f.path).join('/');
 if(local?.key===key&&!(force&&local.hlsError)){
  local.files=data.files;
  if(local.failed){
   const item=local;item.failed=false;
   if(item.kind==='photo')item.node.src=data.files[0].url;
   else changeVersion(item.files.find(f=>f.h===item.h),item.last||0,item.wasPlaying)
  }
  return
 }
 stop();manual=false;
 const photo=data.kind==='photo',n=document.createElement(photo?'img':'video');
 const item=local={...data,key,node:n,started:Date.now()};
 const type=photo?'Foto':data.replay?'Replay':'Video';
 $('#status').textContent=type;$('#status').classList.remove('onair');
 $('#guide').textContent='Ketuk layar untuk menampilkan atau menyembunyikan kontrol.';
 black.hidden=true;deck.classList.add('file');
 $('#player').hidden=false;$('#player').replaceChildren(n);
 for(const x of [toggle,sound,volume,q,seek])x.hidden=photo;
 n.onclick=()=>{
  if(local!==item)return;
  keyboard=false;
  if(bar.hidden)reveal();else{clearTimeout(idle);panel(false);bar.hidden=true;recall.hidden=expanded||!!local}
 };
 n.onerror=()=>{
  if(local!==item)return;
  if(Date.now()-item.started>720000){item.failed=true;item.started=Date.now();sync(true);return}
  offline('Media tidak bisa dibuka','Periksa koneksi atau format file. Tekan Perbarui untuk mencoba kembali.')
 };
 ready=true;
 if(photo){n.alt=$('#title').textContent;n.src=data.files[0].url;fileState(1);return}
 n.playsInline=true;n.preload='metadata';n.controls=false;
 player={
  getPlayerState:()=>n.paused?2:1,
  playVideo:()=>n.play().catch(()=>{if(local===item)fileState(2)}),pauseVideo:()=>n.pause(),
  getVolume:()=>Math.round(n.volume*100),setVolume:v=>{n.volume=v/100},
  mute:()=>{n.muted=true},unMute:()=>{n.muted=false},isMuted:()=>n.muted
 };
 n.onplay=()=>{if(local===item)deck.dataset.watching='yes'};
 n.onplaying=()=>{if(local===item){item.wasPlaying=true;metricStart();fileState(1)}};
 n.onpause=()=>{if(local===item){if(!n.error)item.wasPlaying=false;fileState(2)}};
 n.ontimeupdate=()=>{if(local===item){if(n.currentTime)item.last=n.currentTime;position()}};
 signal.textContent='0:00';soundUI(100,false);fileState(2);
 const f=data.files[0];
 if(data.replay&&(f.hls||TDReplay.matches(f.url))){
  item.hls=true;n.onerror=null;q.disabled=true;fileDownload(f.canDownload?f.h:0);
  if(f.canDownload)downloadMP4.textContent='Unduh video';
  $('#guide').textContent='Memuat replay HLS…';
  item.stream=TDReplay.attach(n,f.url,{loader:loadHls,ready:engine=>{
   if(local!==item)return;
   item.engine=engine;q.disabled=false;position();$('#guide').textContent='Tekan putar untuk menonton replay.';
  },fail:msg=>{
   if(local!==item)return;
   item.hlsError=true;q.disabled=true;$('#guide').textContent=msg+' Tekan Perbarui untuk mencoba lagi.';
   $('#status').textContent='Replay gagal dimuat';fileState(2)
  }});
  return
 }
 changeVersion(f)
}

let accessDeadline=0,denied=false;
setInterval(()=>{if(accessDeadline&&Date.now()>accessDeadline){accessDeadline=0;request++;busy=false;locked('Periksa koneksi','Buka kembali acara untuk memeriksa sesi.')}},2000);
async function sync(force=false){
 if(!valid){locked('Alamat acara tidak lengkap','Buka acara dari jadwal streaming.');return}
 if(busy||denied)return;
 busy=true;const seq=++request;$('#retry').disabled=true;
 try{
  const usage=metricWatch();
  const res=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action:'watch',event:id,usage,seen:metricOpened}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  const d=await res.json();if(seq!==request)return;
  if(!res.ok&&res.status>=500&&(obsVideo||local)&&!force){$('#guide').textContent='Mencoba memperbarui sesi…';return}
  if(res.status===428){accessDeadline=0;locked('Lengkapi profil',d.error);$('#back').hidden=false;$('#back').href='/profil';$('#back').textContent='Isi email di Profil';return}
  if(!res.ok){if(res.status===409||res.status===403)window.dispatchEvent(new Event('td:monitor-needed'));accessDeadline=0;denied=[401,409,423].includes(res.status);locked(res.status===409?'Akun sedang digunakan':res.status===423?'Akses dibatasi':res.status===401?'Masuk untuk menonton':res.status===403?'Akses belum aktif':'Acara belum tersedia',d.error||'Coba lagi nanti.');return}
  accessDeadline=Date.now()+44000;
  stageListen(!!d.stageRoom);
  const activeMode=d.mode==='partner'||d.mode==='obs'||d.mode==='media'||!!d.video;
  if(activeMode){
   const phase=d.event.state==='replay'?'replay':'live';
   if(usage||phase!==metricOpened){
    metricOpened=phase;
    metricUntil=(Math.floor(Date.now()/1800000)+1)*1800000
   }
  }else{metricOpened='';metricUntil=0}
  const e=d.event;
  $('#returnList').href=e.state==='replay'?'/replay':'/streaming';
  $('#returnList').textContent=e.state==='replay'?'← Semua replay':'← Semua acara';
  $('#lock').hidden=true;show.hidden=false;show.classList.toggle('rp-playing',!!d.media?.replay||!!d.replay);
  window.dispatchEvent(new Event('td:watch-ready'));
  document.title=e.title+' · TrishaaDaily';$('#title').textContent=e.title;$('#when').textContent=new Date(e.starts).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short'})+' · waktu perangkat';
  $('#desc').textContent=e.description;$('#notes').hidden=!e.description;
  if(force||!d.video)failed='';
  if(d.mode==='soon'){stageSoon();return}
  if(d.mode==='partner'){partnerScreen(d);return}
  const mark=d.watermark&&activeMode?d.watermark:'';
  queueMicrotask(()=>{if(seq===request&&!show.hidden){$('#tdTrace').hidden=!mark;$('#tdTrace').textContent=mark?'TD · '+mark:''}});
  if(deck.classList.contains('stageSoon'))stop();
  if(partnerRoom)stop();
  if(d.mode==='obs'){
   const t=d.permit;
   const reply=await fetch(t.url+'/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(t),signal:AbortSignal.timeout(8500),redirect:'error'});
   const grant=await reply.json();
   if(seq!==request)return;
   if(!reply.ok||!grant.ok){
    if(!force&&obsVideo&&[502,504].includes(reply.status))return;
    offline('Menunggu siaran',grant.error||'Coba lagi sebentar.');return}
   await displayObs(t.url+grant.path,force,grant.qualities||[],grant.sourceHeight||0,grant.adaptive,grant.build,grant.segmentSeconds);return
  }
  if(obsVideo)stop();
  if(d.mode==='media'&&d.media?.kind==='embed'){showReplayFrame(d.media,id);return}
  clearReplayFrame();
  if(d.mode==='media'){displayMedia(d.media,force);return}
  isVod=!!d.vod;
  if(d.mode==='ended'){offline('Siaran telah selesai','Terima kasih sudah nonton bareng!');$('#status').textContent='Selesai'}
  else if(d.video){if(local)stop();await play(d.video);if(ready){$('#status').textContent=isVod?'Video':'LIVE';if(isVod)signal.textContent='VIDEO';else if(signal.textContent==='VIDEO')signal.textContent='LIVE'}}
  else if(d.mode==='unknown')offline('Status belum tersedia','Koneksi ke YouTube bermasalah. Mencoba lagi otomatis.');
  else if(d.mode==='unavailable')offline('Stream belum online','Video belum tersedia atau penyematan dinonaktifkan.');
  else offline()
 }catch{if(seq===request&&(obsVideo||local)){$('#guide').textContent='Menyambungkan ulang…';return}if(seq===request)locked('Koneksi terputus','Akses belum bisa diperiksa. Tekan Perbarui untuk mencoba lagi.')}
 finally{if(seq===request){busy=false;$('#retry').disabled=false;if(pendingStage){pendingStage=false;setTimeout(()=>sync(),200)}}}
}
$('#retry').onclick=()=>sync(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.addEventListener('pagehide',()=>{accessDeadline=0;request++;busy=false;failed='';stop();show.hidden=true});
window.addEventListener('pageshow',e=>{if(e.persisted)sync(true)});
setInterval(()=>sync(),15000);sync(true);
