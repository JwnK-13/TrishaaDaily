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
 return Math.max(lo,Number.isFinite(pt)?Math.min(pt,hi):hi-4)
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
  if(!s.level)s.sourceHeight=n.videoHeight;
  q.textContent=n.videoHeight+'p';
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
 $('#qualityInfo').textContent=options.length?'Auto turun jika video sering macet. Pilih angka untuk mengunci.':'Kualitas asli OBS · '+(s.sourceHeight?s.sourceHeight+'p':'mendeteksi…');
 for(const h of (options.length?[-1,0,...options]:[0])){
  const b=document.createElement('button');b.type='button';
  b.textContent=h===-1?'Auto':h?h+'p':s.sourceHeight?s.sourceHeight+'p':'Asli';
  b.setAttribute('aria-pressed',String(h===(s.auto?-1:s.level)));
  b.onclick=()=>{panel(false);s.auto=h===-1;if(s.mobile)pinned=s.auto?null:h;const target=s.auto?s.defaultLevel:h;if(target!==s.level||s.failed)s.change(target);showObsControls()};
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


// Keep explicit mobile quality across player changes and renewals.
let pinned=null;
function mobilePlayer(s,say,current){
 const n=s.node,base=s.src,diag=$('#tdReport'),test=$('#tdTest'),swap=$('#tdSwap');
 const native=!!(n.canPlayType('application/vnd.apple.mpegurl')||n.canPlayType('application/x-mpegURL'));
 const url=h=>h?base.replace(/index\.m3u8$/,'q'+h+'/index.m3u8'):base;
 let serial=0,usingNative=native,tries=0,steady=0,userPause=false,stalls=[],lastStall=0;
 const lower=()=>[240,144,360,480].find(x=>s.options.includes(x)&&x<(s.level||s.sourceHeight)&&!s.rejected.has(x));
 $('#tdMobile').hidden=false;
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
  const lines=['HP 5.2 · tes '+(level?level+'p':'asli')+' · '+(mode?'Bawaan':'HLS.js')];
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
 s.defaultLevel=s.defaultLevel||[240,144].find(x=>s.options.includes(x))||0;
 s.auto=pinned===null&&s.options.length>0;
 s.level=s.auto?s.defaultLevel:s.options.includes(pinned)?pinned:0;
 s.change=h=>{pinned=s.auto?null:h;tries=0;s.rejected.clear();s.level=h;start(usingNative)};
 async function start(preferNative){
  if(!current())return;
  const tag=++serial,valid=()=>current()&&tag===serial;
  usingNative=preferNative&&native;
  const modeName=usingNative?'Bawaan':'HLS.js';
  swap.textContent=usingNative?'Coba HLS.js':'Coba bawaan';
  clearTimeout(s.timer);s.loading=true;s.failed=false;userPause=false;
  s.engine?.destroy();s.engine=null;
  n.onwaiting=n.onplaying=n.oncanplay=n.onerror=n.onpause=n.onplay=null;
  n.pause();n.removeAttribute('src');n.load();
  n.preload='auto';n.defaultMuted=true;
  const src=url(s.level);
  let last=0,progress=Date.now(),started=false,stage='playlist',tap=false;
  stalls=[];lastStall=0;steady=0;
  count=0;segment="-";q.textContent=s.level?s.level+"p":"Asli";update();
  const title=modeName+' · '+(s.level?s.level+'p':'asli');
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
   if(native&&(!slow||!s.auto||!h||tries===1)&&tries%2===1)next=!usingNative;
   else if(s.auto&&h)s.level=h;
   else if(s.auto&&s.level&&!started&&/502|503/.test(reason))s.level=0;
   else if(native)next=!usingNative;
   say(reason+' · Mencoba '+(next?'bawaan':'HLS.js')+' '+(s.level?s.level+'p':'asli'));
   s.timer=setTimeout(()=>start(next),700)
  }
  function watch(){
   if(!valid())return;
   const now=Date.now();update();
   if(document.hidden||userPause||tap){progress=now;steady=0}
   else if(Math.abs(n.currentTime-last)>0.04&&n.videoWidth>0&&!n.paused){
    progress=now;last=n.currentTime;
    if(!started||s.loading){
     started=true;s.loading=false;obsState('play');observeLive(s);
     say(title+' · Ketuk video untuk kontrol.',true)
    }
    if(!steady)steady=now;
    if(now-steady>15000)tries=0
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
  n.onplay=()=>{if(valid()){tap=false;userPause=false;progress=Date.now();s.loading=true;obsState('wait')}};
  n.onpause=()=>{if(valid()&&started&&!n.error&&!n.ended&&!document.hidden){userPause=true;s.loading=false;obsState('pause');observeLive(s);say('Dijeda · Ketuk Putar atau Ke live.',true)}};
  n.onplaying=()=>{if(valid()){userPause=false;tap=false;stage='pemutaran'}};
  n.oncanplay=()=>{if(valid()&&!started&&!tap&&!userPause&&n.paused)play()};
  n.onwaiting=()=>{
   if(!valid()||!started||userPause||n.paused)return;
   stage='buffer';s.loading=true;obsState('wait');say(title+' · Menunggu data video…');
   const now=Date.now();stalls=stalls.filter(t=>now-t<40000);
   if(now-lastStall>2000){lastStall=now;stalls.push(now)}
   stuck++;if(stalls.length>=3&&s.auto&&lower())retry('Buffer berulang',true)
  };
  n.onerror=()=>retry('Media '+(n.error?.code||'?')+' · '+stage);
  if(usingNative){n.removeAttribute('crossorigin');n.src=src;watch();play();return}
  n.crossOrigin='anonymous';const H=await loadHls();if(!valid())return;
  if(!H?.isSupported())return retry('HLS.js tidak tersedia');
  try{
   const h=s.engine=new H({lowLatencyMode:false,enableWorker:true,liveSyncDurationCount:4,maxBufferLength:22,backBufferLength:8,manifestLoadingTimeOut:20000});
   h.on(H.Events.MEDIA_ATTACHED,()=>{if(valid())h.loadSource(src)});
   h.on(H.Events.MANIFEST_PARSED,()=>{if(valid()&&!started){if(n.paused&&!tap&&!userPause)play();stage='segmen';say(title+' · Playlist OK, memuat video…')}});
   h.on(H.Events.FRAG_LOADED,(_,d)=>{
    if(!valid())return;
    const a=d?.frag?.stats?.loading;count++;
    if(a&&a.end>a.start)segment=((a.end-a.start)/1000).toFixed(2)+' / '+Number(d.frag.duration).toFixed(1)+' dtk';
    update();
    if(!started){stage='decoding';say(title+' · Video diterima…')}});
   h.on(H.Events.ERROR,(_,e)=>{if(!valid())return;
    detail=String(e.details||'HLS').replace(/[^a-zA-Z0-9_]/g,'').slice(0,42)+' '+(Number(e.response?.code)||'');update();
    if(e.fatal||e.response?.code===403)retry(detail)});
   progress=Date.now();watch();h.attachMedia(n)
  }catch{retry('HLS.js gagal dimulai')}
 }
 start(native&&!/Android/i.test(navigator.userAgent||''))
}


async function displayObs(src,force,options=[],sourceHeight=0){
 if(!force&&obsVideo?.src===src&&(!obsVideo.failed||obsVideo.mobile))return;
 stop();
 const node=document.createElement('video'),s=obsVideo={node,src,level:0,options:options.filter(h=>[144,240,360,480,720,1080].includes(h)),sourceHeight,loading:true},box=$('#player'),note=document.createElement('div');
 note.id='tdHint';
 note.role='status';
 const phone=/Android/i.test(navigator.userAgent||'')||matchMedia('(max-width: 800px), (pointer: coarse)').matches;
 const goal=navigator.connection?.saveData?240:phone?360:0;
 s.auto=!!s.options.length;s.defaultLevel=s.options.find(x=>x<=goal)||0;
 s.level=s.defaultLevel;s.stalls=[];s.rejected=new Set();
 node.controls=false;node.playsInline=true;node.muted=true;node.autoplay=true;node.crossOrigin='anonymous';
 box.replaceChildren(node,note);box.hidden=false;black.hidden=true;
 const guide=$('#guide'),current=()=>obsVideo===s;
 const say=(text,ok=false)=>{
  if(!current())return;
  note.textContent=text;note.hidden=ok;guide.textContent=text;
  $('#status').textContent=ok?'LIVE':'MEMUAT';
  $('#status').classList.toggle('onair',ok)
 };
 setupObs(s);say('Menghubungkan pemutar…');
 if(phone){s.mobile=true;mobilePlayer(s,say,current);return}
 const H=await loadHls();if(!current())return;
 const native=!!node.canPlayType('application/vnd.apple.mpegurl');
 const mse=!!H?.isSupported();
 let attempt=0,serial=0;
 s.change=h=>{
  if(!current())return;
  attempt=0;s.level=h;s.failed=false;s.stalls=[];s.rejected.clear();
  run()
 };
 function run(){
  if(!current())return;
  const turn=++serial,valid=()=>current()&&serial===turn;
  s.loading=true;clearTimeout(s.timer);s.engine?.destroy();s.engine=null;
  const streamURL=s.level?src.replace(/index\.m3u8$/,'q'+s.level+'/index.m3u8'):src;
  obsState('wait');
  const useH=mse&&(!native||attempt%2===0);
  const lower=()=>s.options.find(h=>h<(s.level||s.sourceHeight)&&!s.rejected.has(h));
  function stepDown(){
   const target=lower();
   if(!s.auto||!target||!valid())return false;
   ++serial;clearTimeout(s.timer);s.loading=true;s.level=target;s.stalls=[];
   say('Koneksi melambat. Beralih ke '+target+'p…');
   s.timer=setTimeout(run,550);return true
  }
  let stage='daftar video',played=false,awaitTap=false;
  const fail=reason=>{
   if(!valid())return;
   ++serial;clearTimeout(s.timer);
   s.engine?.destroy();s.engine=null;
   if(s.level){
    s.rejected.add(s.level);
    s.level=0;s.auto=false;attempt=0;say('Kualitas tambahan belum siap. Kembali ke sumber asli…');
    s.timer=setTimeout(run,1200);return
   }
   if(++attempt>=3){s.failed=true;say(reason+' · Ketuk putar untuk mencoba lagi.');obsState('error');return}
   say(''+reason+' · Menghubungkan ulang '+attempt+'/2');
   s.timer=setTimeout(run,1500*attempt)
  };
  function arm(){
   clearTimeout(s.timer);
   s.timer=setTimeout(()=>{if(valid()&&!awaitTap&&!(played&&node.paused)&&!stepDown())fail('Macet saat '+stage)},18000)
  }
  if(!useH&&!native){s.failed=true;say('Pemutar HLS tidak tersedia. Cek koneksi atau browser.');obsState('error');return}
  node.onerror=null;node.pause();node.removeAttribute('src');node.load();
  say(s.level?'Menyiapkan '+s.level+'p…':'Menghubungkan siaran…');
  node.onerror=()=>fail('Media '+(node.error?.code||'?')+' saat '+stage);
  node.onplaying=()=>{
   if(!valid())return;
   played=true;attempt=0;awaitTap=false;clearTimeout(s.timer);
   s.loading=false;s.failed=false;say('Ketuk video untuk menampilkan kontrol. Pilih Ke live untuk mengejar siaran.',true);obsState('play');observeLive(s)
  };
  node.onwaiting=()=>{if(valid()&&played&&!node.paused){stage='buffer video';
    const now=Date.now();
    s.stalls=s.stalls.filter(t=>now-t<40000);
    if(!s.stalls.length||now-s.stalls.at(-1)>1500)s.stalls.push(now);
    if(s.stalls.length>=2&&stepDown())return;
    obsState('wait');say('Menunggu data video…');arm()}};
  node.oncanplay=()=>{
   if(!valid()||played)return;
   node.play().catch(err=>{
    if(!valid()||played||err.name==='AbortError')return;
    if(err.name!=='NotAllowedError')return fail('Browser gagal memutar video');
    awaitTap=true;s.loading=false;clearTimeout(s.timer);say('Ketuk putar untuk menonton.');obsState('pause')
   })
  };
  arm();
  if(!useH){node.src=streamURL;return}
  try{
   const h=s.engine=new H({manifestLoadingTimeOut:16000,lowLatencyMode:false,liveSyncDurationCount:phone?5:3,maxBufferLength:22,backBufferLength:10,enableWorker:true});
   h.on(H.Events.MEDIA_ATTACHED,()=>{if(valid())h.loadSource(streamURL)});
   h.on(H.Events.MANIFEST_PARSED,()=>{if(valid()&&!played){stage='mengambil segmen';say('Playlist diterima, memuat video…')}});
   h.on(H.Events.FRAG_LOADED,(_,data)=>{
    if(valid()&&!played){stage='decoding';say('Video diterima, membuka gambar…')}
   });
   h.on(H.Events.ERROR,(_,e)=>{
    if(!valid())return;
    const reason=e.details+(e.response?.code?' HTTP '+e.response.code:'');
    if(e.fatal||e.response?.code===403)return fail(reason);
    if(!played)say(''+reason+' · Mencoba lagi…')
   });
   h.attachMedia(node)
  }catch{fail('Inisialisasi HLS gagal')}
 }
 run()
}


function stop(preserveFull=false){
 if(obsVideo){const o=obsVideo;obsVideo=null;
 $('#tdMobile').hidden=true;$('#tdTest').onclick=$('#tdSwap').onclick=null;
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
    if(e.data===0&&isVod){transport(2);return}
    if(e.data===0){fail('Pemutaran telah berakhir.');return}
    if(ready)transport(e.data)
   },
   onError:e=>fail([101,150].includes(e.data)?'Pemilik video tidak mengizinkan penyematan.':'Video belum tersedia di YouTube.')
  }})
 }catch(e){fail(e.message)}
}
let local=null;
const seek=$('#seek'),variants=$('#variants');
function clearFile(){
 if(!local)return;
 const n=local.node;local=null;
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
 $('#qualityInfo').textContent=local.files.length===1?'Hanya satu resolusi yang diunggah.':'Pilih kualitas video';
 for(const f of local.files){
  const b=document.createElement('button');b.type='button';b.textContent=f.h+'p';b.setAttribute('aria-pressed',String(f.h===local.h));
  b.onclick=()=>{panel(false);if(local.h!==f.h)changeVersion(f);reveal()};variants.append(b)
 }
}
function changeVersion(f,resumeAt,playAfter){
 const item=local,n=item.node;
 const time=resumeAt??n.currentTime,running=playAfter??!n.paused;
 item.h=f.h;item.started=Date.now();q.textContent=f.h+'p';q.title='Kualitas video';
 n.onloadedmetadata=()=>{
  if(local!==item||item.h!==f.h)return;
  if(time&&Number.isFinite(n.duration))n.currentTime=Math.min(time,n.duration);
  position();
  if(running)n.play().catch(()=>{if(local===item)fileState(2)})
 };
 n.src=f.url;n.load()
}
function displayMedia(data){
 const key=data.files.map(f=>f.path).join('/');
 if(local?.key===key){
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
 const type=photo?'Foto':'Video';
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
  if(Date.now()-item.started>780000){item.failed=true;item.started=Date.now();sync(true);return}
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
 n.onplaying=()=>{if(local===item){item.wasPlaying=true;fileState(1)}};
 n.onpause=()=>{if(local===item){if(!n.error)item.wasPlaying=false;fileState(2)}};
 n.ontimeupdate=()=>{if(local===item){if(n.currentTime)item.last=n.currentTime;position()}};
 signal.textContent='0:00';soundUI(100,false);fileState(2);changeVersion(data.files[0])
}

async function sync(force=false){
 if(!valid){locked('Alamat acara tidak lengkap','Buka acara dari jadwal streaming.');return}
 if(busy||(!force&&document.hidden&&!obsVideo))return;
 busy=true;const seq=++request;$('#retry').disabled=true;
 try{
  const res=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action:'watch',event:id}),cache:'no-store',signal:AbortSignal.timeout(15000)});
  const d=await res.json();if(seq!==request)return;
  if(!res.ok){locked(res.status===401?'Masuk untuk menonton':res.status===403?'Akses belum aktif':'Acara belum tersedia',d.error||'Coba lagi nanti.');return}
  const e=d.event;$('#lock').hidden=true;show.hidden=false;
  document.title=e.title+' · TrishaaDaily';$('#title').textContent=e.title;$('#when').textContent=new Date(e.starts).toLocaleString('id-ID',{dateStyle:'full',timeStyle:'short'})+' · waktu perangkat';
  $('#desc').textContent=e.description;$('#notes').hidden=!e.description;
  if(force||!d.video)failed='';
  if(d.mode==='obs'){
   const t=d.permit;
   const reply=await fetch(t.url+'/control',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(t),signal:AbortSignal.timeout(8500),redirect:'error'});
   const grant=await reply.json();
   if(seq!==request)return;
   if(!reply.ok||!grant.ok){offline('Menunggu siaran',grant.error||'Coba lagi sebentar.');return}
   await displayObs(t.url+grant.path,force,grant.qualities||[],grant.sourceHeight||0);return
  }
  if(obsVideo)stop();
  if(d.mode==='media'){displayMedia(d.media);return}
  isVod=!!d.vod;
  if(d.mode==='ended'){offline('Siaran telah selesai','Terima kasih sudah nonton bareng!');$('#status').textContent='Selesai'}
  else if(d.video){if(local)stop();await play(d.video);if(ready){$('#status').textContent=isVod?'Video':'LIVE';if(isVod)signal.textContent='VIDEO';else if(signal.textContent==='VIDEO')signal.textContent='LIVE'}}
  else if(d.mode==='unknown')offline('Status belum tersedia','Koneksi ke YouTube bermasalah. Mencoba lagi otomatis.');
  else if(d.mode==='unavailable')offline('Stream belum online','Video belum tersedia atau penyematan dinonaktifkan.');
  else offline()
 }catch{if(seq===request&&obsVideo){$('#guide').textContent='Menyambungkan ulang…';return}if(seq===request)locked('Koneksi terputus','Akses belum bisa diperiksa. Tekan Perbarui untuk mencoba lagi.')}
 finally{if(seq===request){busy=false;$('#retry').disabled=false}}
}
$('#retry').onclick=()=>sync(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)sync()});
window.addEventListener('pagehide',()=>{request++;busy=false;failed='';stop();show.hidden=true});
window.addEventListener('pageshow',e=>{if(e.persisted)sync(true)});
setInterval(()=>sync(),30000);sync(true);
