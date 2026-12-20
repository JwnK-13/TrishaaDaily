// TrishaaDaily | Pengumuman publik. Tanpa data akun, token atau sesi penonton.
(()=>{
 'use strict';
 if(window.tdNoticesStarted)return;
 const scope=document.currentScript?.dataset.area;
 const stream=scope==='stream'||scope==='stage';
 const deck=scope==='stage'?document.getElementById('deck'):null;
 const base=window.SB_URL,key=window.SB_ANON;
 if(!base||!key){console.warn('[Pengumuman] Periksa config.js');return}
 window.tdNoticesStarted=true;
 const headers={apikey:key,'Content-Type':'application/json'};
 if(key.startsWith('eyJ'))headers.Authorization='Bearer '+key;
 const host=document.createElement('div');
 host.id='tdNewsHost';
 const shadow=host.attachShadow({mode:'open'});
 shadow.innerHTML=`<style>
 :host{all:initial;display:block;position:fixed;top:max(14px,env(safe-area-inset-top));right:max(14px,env(safe-area-inset-right));z-index:2147483600;width:min(356px,calc(100vw - 28px - env(safe-area-inset-left) - env(safe-area-inset-right)));pointer-events:none;color-scheme:light}
 :host([hidden]){display:none!important}
 *{box-sizing:border-box}
 aside{font:500 14px/1.5 "Plus Jakarta Sans",system-ui,sans-serif;position:relative;display:grid;grid-template-columns:30px 1fr 28px;align-items:start;gap:10px;padding:13px 10px 13px 13px;background:linear-gradient(115deg,#fff2f8fa,#fffdfefc 62%);border:1px solid #f5cedf;border-radius:18px;color:#352536;box-shadow:0 8px 30px #370d251e,0 2px 5px #4210280c;pointer-events:auto}
 b{display:block;font-size:12px;color:#982f62;letter-spacing:.01em;margin-bottom:3px}
 p{margin:0;overflow-wrap:anywhere;white-space:pre-wrap;max-height:min(32dvh,235px);overflow:auto;overscroll-behavior:contain}
 svg{background:#ffdeed;color:#ab336c;padding:6px;border-radius:10px;width:30px;height:30px}
 button{font:normal 21px/28px system-ui;border:0;border-radius:50%;background:transparent;color:#775267;cursor:pointer;padding:0;width:28px;height:28px}
 button:hover,button:focus-visible{background:#f9e2ee}
 :host([data-cinema]) aside{background:linear-gradient(105deg,#281c2beF,#181620f5);border-color:#ffffff30;color:#fffbff}
 :host([data-cinema]) b,:host([data-cinema]) button{color:#ffb9db}
 :host([data-cinema]) button:hover{background:#ffffff18}
 @media(max-height:480px),(max-width:510px){aside{padding:10px;gap:7px;font-size:13px;border-radius:15px;grid-template-columns:24px 1fr 28px}svg{width:24px;height:24px;padding:4px}b{font-size:11.5px}p{max-height:34dvh}}
 @media(min-width:900px) and (min-height:520px),(min-width:800px) and (hover:hover) and (pointer:fine){
 :host{top:max(20px,env(safe-area-inset-top));left:50%;right:auto;transform:translateX(-50%);width:min(410px,90vw)}
 aside{font-size:16px;line-height:1.55;grid-template-columns:36px minmax(0,1fr) 32px;padding:18px 15px 18px 18px;gap:12px;border-radius:21px;box-shadow:0 14px 44px #2d0f2729,0 3px 8px #230f210d}
 b{font-size:14px;margin-bottom:5px}svg{width:36px;height:36px;padding:7px}button{width:32px;height:32px;line-height:32px}}
 </style>
 <aside role="status" aria-live="polite" aria-atomic="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h5l10-5v15L8 14H3zM8 9v5m-3 0 2 6h4l-2-5M21 10v3"/></svg><div style="min-width:0"><b>Pemberitahuan dari Admin</b><p tabindex="0" dir="auto"></p></div><button type="button" aria-label="Tutup pengumuman">×</button></aside>`;
 host.hidden=true;
 const card=shadow.querySelector('aside'),copy=shadow.querySelector('p');
 function mount(){
   const full=document.fullscreenElement||document.webkitFullscreenElement;
   const cinema=deck&&(deck.classList.contains('expanded')||full===deck);
   const modal=[...document.querySelectorAll('dialog[open]')].pop();
   const target=cinema?deck:modal||document.body;
   if(target!==host.parentNode)target.append(host);
   host.toggleAttribute('data-cinema',!!cinema);
 }
 mount();
 const observer=new MutationObserver(mount);
 if(deck)observer.observe(deck,{attributes:true,attributeFilter:['class']});
 document.querySelectorAll('dialog').forEach(d=>observer.observe(d,{attributes:true,attributeFilter:['open']}));
 for(const evt of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(evt,mount);
 for(const evt of ['pointerdown','click','keydown','focusin'])host.addEventListener(evt,e=>e.stopPropagation());

 // Buka audio dalam interaksi pengguna, termasuk saat Safari melanjutkan tab.
 let pending=null;
 let audio,level,primed=false;
 function unlock(){
   try{
     if(!audio||audio.state==='closed'){
       const Audio=window.AudioContext||window.webkitAudioContext;
       if(!Audio)return;
       audio=new Audio();level=audio.createGain();level.gain.value=0.85;level.connect(audio.destination);primed=false;
       audio.onstatechange=()=>{if(audio.state!=='running')primed=false;else ringPending()};
     }
     if(audio.state!=='running')audio.resume().then(ringPending).catch(()=>{});else ringPending();
     if(!primed){
       const buf=audio.createBufferSource();
       buf.buffer=audio.createBuffer(1,32,audio.sampleRate);
       buf.connect(audio.destination);buf.start(0);primed=true;
     }
   }catch{}
 }
 for(const e of ['pointerdown','pointerup','keydown','touchend','click'])document.addEventListener(e,unlock,{capture:true,passive:true});
 const watching=()=>{
   const video=deck?.querySelector('#player video');
   return deck?.dataset.watching==='yes'||!!(video&&!video.paused&&!video.ended);
 };
 const tabKey='td:playing:'+Math.random().toString(36).slice(2);
 function report(){
   if(!deck)return;
   try{
     if(watching())localStorage.setItem(tabKey,String(Date.now()+14000));else localStorage.removeItem(tabKey);
   }catch{}
   if(watching()){pending=null;if(level)level.gain.value=0;}
 }
 if(deck){
   new MutationObserver(report).observe(deck,{attributes:true,attributeFilter:['data-watching']});
   report();setInterval(report,6000);
 }
 function hush(){
   if(document.hidden||watching())return true;
   try{
     for(let i=localStorage.length-1;i>=0;i--){
       const k=localStorage.key(i);
       if(k?.startsWith('td:playing:')&&k!==tabKey){
         if(Number(localStorage.getItem(k))>Date.now())return true;
         localStorage.removeItem(k)
       }
     }
   }catch{}
   return false;
 }
 // Satu ketukan bel meja dengan resonansi logam yang memudar.
 function ding(){
   if(hush()||audio?.state!=='running'||!level)return false;
   const t=audio.currentTime+.012;
   level.gain.value=.85;
   for(const [hz,g,d] of [[1174.7,.177,1.7],[1177.8,.068,1.45],[2320,.058,.73],[3135,.039,.47],[4641,.022,.22],[6720,.018,.065],[584,.034,.034]]){
     const osc=audio.createOscillator(),amp=audio.createGain();
     osc.type='sine';osc.frequency.setValueAtTime(hz,t);
     amp.gain.setValueAtTime(0,t);amp.gain.linearRampToValueAtTime(g,t+.003);
     amp.gain.exponentialRampToValueAtTime(g*.32,t+d*.24);
     amp.gain.exponentialRampToValueAtTime(.0001,t+d);
     osc.connect(amp);amp.connect(level);osc.start(t);osc.stop(t+d+.015);
     osc.onended=()=>{osc.disconnect();amp.disconnect()};
   }
   return true;
 }
 function ringPending(){
   if(!pending)return;
   if(current!==pending||host.hidden||current.end<=Date.now()||hush()){pending=null;return}
   if(audio?.state==='running'&&level){pending=null;try{ding()}catch{}}
 }
 function tone(){
   pending=null;
   if(hush())return;
   pending=current;
   unlock();
   ringPending();
 }
 window.addEventListener('storage',e=>{
   if(e.key?.startsWith('td:playing:')&&hush()){pending=null;if(level)level.gain.value=0}
 });
 const seenKey='td:bulletins:v1';
 let seen=[],rows=[],current=null,closeTimer,until=0,rest=0,held=false,inFlight=false,taskTimer,failures=0;
 try{const saved=JSON.parse(sessionStorage.getItem(seenKey));if(Array.isArray(saved))seen=saved.slice(-120)}catch{}
 function pause(){
   if(!current||held)return;
   held=true;clearTimeout(closeTimer);rest=Math.max(1500,until-Date.now());
   closeTimer=setTimeout(close,Math.max(0,current.end-Date.now()))
 }
 function resume(){
   if(!current||!held||document.hidden)return;
   held=false;clearTimeout(closeTimer);
   until=Math.min(Date.now()+rest,current.end);closeTimer=setTimeout(close,Math.max(0,until-Date.now()))
 }
 function close(){
   clearTimeout(closeTimer);pending=null;current=null;held=false;host.hidden=true;
   setTimeout(next,180)
 }
 function next(){
   if(document.hidden||current||window.tdCardOpen)return;
   const item=rows.find(r=>!seen.includes(r.id)&&r.end>Date.now());
   if(!item)return;
   current=item;seen.push(item.id);seen=seen.slice(-120);
   try{sessionStorage.setItem(seenKey,JSON.stringify(seen))}catch{}
   mount();copy.textContent=item.body;host.hidden=false;copy.scrollTop=0;
   if(!matchMedia('(prefers-reduced-motion: reduce)').matches)card.animate?.([{opacity:0,transform:'translateY(-7px)'},{opacity:1,transform:'none'}],{duration:215,easing:'ease-out'});
   until=Math.min(item.end,Date.now()+Math.max(9000,3000+item.body.length*66));
   closeTimer=setTimeout(close,Math.max(0,until-Date.now()));
   try{tone()}catch{}
 }
 shadow.querySelector('[aria-label="Tutup pengumuman"]').onclick=close;
 card.onpointerenter=e=>{if(e.pointerType==='mouse')pause()};card.onpointerleave=resume;
 card.addEventListener('focusin',pause);card.addEventListener('focusout',resume);
 card.addEventListener('touchstart',pause,{passive:true});card.addEventListener('touchend',resume,{passive:true});
 async function poll(){
   clearTimeout(taskTimer);
   if(document.hidden||inFlight)return;
   inFlight=true;
   const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),10000);
   try{
     const r=await fetch(base.replace(/\/+$/,'')+'/rest/v1/rpc/td_current_bulletins',{
       method:'POST',headers,body:JSON.stringify({is_stream:stream}),cache:'no-store',signal:controller.signal
     });
     if(!r.ok)throw Error('HTTP '+r.status);
     const result=await r.json();
     rows=result.filter(b=>(b.audience==='all'||(stream&&b.audience==='stream'))&&b.remaining_ms>0&&b.id&&typeof b.body==='string')
       .map(b=>({...b,end:Date.now()+Number(b.remaining_ms)}));
     failures=0;
     if(current&&!rows.some(b=>b.id===current.id))close();else next();
   }catch(e){if(!failures++)console.warn('[Pengumuman] Cek SQL atau koneksi.',e.message)}
   finally{
     clearTimeout(timeout);inFlight=false;
     if(!document.hidden)taskTimer=setTimeout(poll,Math.min(60000,5000*2**Math.min(failures,4)))
   }
 }
 document.addEventListener('visibilitychange',()=>{
   if(document.hidden){clearTimeout(taskTimer);pending=null;pause();if(level)level.gain.value=0}else{resume();poll()}
 });
 window.addEventListener('pagehide',()=>{clearTimeout(taskTimer);try{localStorage.removeItem(tabKey)}catch{}});
 window.addEventListener('pageshow',e=>{if(e.persisted){report();poll()}});
 window.addEventListener('online',poll);
 window.addEventListener('td:popup-start',()=>{pause();host.hidden=true});
 window.addEventListener('td:popup-end',()=>{if(current){mount();host.hidden=false;resume()}else next()});
 window.addEventListener('td:bulletin-change',poll);
 poll();
})();
;(function(){
 'use strict';
 const area=document.currentScript.dataset.area;
 let closeActive=null;
 function present(cards,done=()=>{},allowed=()=>true){
  if(!cards.length||closeActive||!allowed())return;
  const host=document.createElement('div'),root=host.attachShadow({mode:'open'});
  root.innerHTML=`<style>
  :host{all:initial;color-scheme:light}*{box-sizing:border-box}
  dialog{font:500 15px/1.55 "Plus Jakarta Sans",system-ui,sans-serif;color:#382335;position:fixed;inset:0;padding:0;border:0;margin:auto;width:min(410px,92vw);max-width:none;max-height:88vh;max-height:88dvh;overflow:auto;overscroll-behavior:contain;border-radius:24px;box-shadow:0 24px 92px #200e2544;background:#fff}
  dialog::backdrop{background:rgba(32,13,29,.64);backdrop-filter:blur(5px)}
  img{display:block;background:#fff0f7;width:100%;max-height:45vh;max-height:45dvh;object-fit:contain}
  section{padding:20px 23px 23px}
  img[hidden],p[hidden]{display:none!important}
  img[hidden]+section{padding-top:23px}
  img[hidden]+section header{padding-right:44px;min-height:19px}
  img[hidden]+section p{max-height:48vh;max-height:48dvh;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin;padding-right:4px}
  img[hidden]+section p:focus-visible{outline:2px solid #ca7aa4;outline-offset:3px}
  button{border:0;font:inherit;cursor:pointer;font-weight:750;touch-action:manipulation}
  button:focus-visible{outline:3px solid #d875ad;outline-offset:3px}
  .close{position:absolute;top:12px;right:12px;border-radius:50%;background:#fff;color:#60213e;width:40px;height:40px;box-shadow:0 2px 12px #30092025;font-size:25px;line-height:36px}
  .next{width:100%;padding:12px;background:#822751;color:white;border-radius:32px;margin-top:20px;font-size:14px}
  .next:hover{background:#641a40}
  header{display:flex;align-items:center;justify-content:space-between;color:#95305e;font-size:11px;letter-spacing:.12em;font-weight:800}
  h2{font-size:23px;line-height:1.24;margin:9px 0 0;letter-spacing:-.035em;overflow-wrap:anywhere}
  p{color:#685365;margin:10px 0 0;white-space:pre-wrap;overflow-wrap:anywhere}
  @media(prefers-reduced-motion:no-preference){dialog[open]{animation:arrive .2s ease-out}@keyframes arrive{from{opacity:0;transform:translateY(10px)}}}
  </style>
  <dialog aria-labelledby="headline" aria-describedby="copy"><button class="close" type="button" aria-label="Tutup kartu">&times;</button><img alt=""><section aria-live="polite"><header>TRISHAADAILY <span></span></header><h2 id="headline"></h2><p id="copy"></p><button class="next" type="button"></button></section></dialog>`;
  const get=s=>root.querySelector(s),modal=get('dialog'),photo=get('img'),button=get('.next');
  if(!modal.showModal)return;
  let index=0;
  const original=document.documentElement.style.overflow;
  function end(){
   if(closeActive!==end)return;
   closeActive=null;modal.close();host.remove();document.documentElement.style.overflow=original;
   window.tdCardOpen=false;window.dispatchEvent(new Event('td:popup-end'))
  }
  function draw(){
   const c=cards[index];
   photo.hidden=!c.image;photo.onerror=()=>{photo.hidden=true};
   if(c.image)photo.src=c.image;else photo.removeAttribute('src');
   get('p').tabIndex=c.image?-1:0;
   get('h2').textContent=c.title;get('p').textContent=c.description;get('p').hidden=!c.description;
   get('header span').textContent=cards.length>1?(index+1)+' / '+cards.length:'';
   button.textContent=index+1<cards.length?'Selanjutnya':'Tutup';
   get('p').scrollTop=0;modal.scrollTop=0;get('.close').focus({preventScroll:true})
  }
  function next(){
   done(cards[index]);index++;
   if(index===cards.length||!allowed())end();else draw()
  }
  get('.close').onclick=button.onclick=next;
  modal.oncancel=e=>{e.preventDefault();next()};
  modal.addEventListener('keydown',e=>e.stopPropagation());
  modal.addEventListener('click',e=>e.stopPropagation());
  document.body.append(host);
  closeActive=end;window.tdCardOpen=true;window.dispatchEvent(new Event('td:popup-start'));
  document.documentElement.style.overflow='hidden';
  try{modal.showModal();draw();return true}catch{end();return false}
 }
 window.addEventListener('pagehide',()=>closeActive?.());
 if(area==='admin'){window.tdCardPreview=cards=>present(cards);return}
 if(!['home','stream','stage'].includes(area))return;
 const target=area==='stage'?location.pathname.split('/')[2]:area;
 if(!target)return;
 const key='tdPopup.v3.'+target;
 const seen=new Set();
 function restore(){
  try{for(const id of JSON.parse(sessionStorage.getItem(key)||'[]'))seen.add(id)}catch{}
 }
 const nav=window.performance?.getEntriesByType?.('navigation')?.[0];
 const reload=nav?nav.type==='reload':window.performance?.navigation?.type===1;
 const startsHere=area!=='home'||!location.hash||location.hash==='#home';
 if(reload&&startsHere){
  try{sessionStorage.removeItem(key)}catch{}
 }else restore();
 function remember(c){
  seen.add(c.revision);
  try{sessionStorage.setItem(key,JSON.stringify([...seen].slice(-12)))}catch{}
 }
 const canShow=()=>area==='home'?document.getElementById('home')?.classList.contains('on'):
   area==='stage'?document.getElementById('show')?.hidden===false:true;
 let busy=false,after=0,failures=0,retryTimer,away=false;
 window.addEventListener('pagehide',()=>{away=true;clearTimeout(retryTimer)});
 async function check(){
  if(!canShow()){closeActive?.();return}
  if(away||document.hidden||busy||closeActive||Date.now()<after||document.querySelector('dialog[open]')||document.fullscreenElement)return;
  busy=true;
  try{
   const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},
    body:JSON.stringify({action:'popup.read',target,seen:[...seen].slice(-12)}),cache:'no-store',signal:AbortSignal.timeout(9000)});
   if(!r.ok)throw Error('popup');
   const {cards}=await r.json();
   if(away||!canShow()||document.hidden||document.querySelector('dialog[open]')||document.fullscreenElement)return;
   const queue=cards.filter(c=>!seen.has(c.revision)).sort((a,b)=>a.slot-b.slot).slice(0,area==='stage'?2:1);
   if(queue.length){
    if(!present(queue,()=>{},canShow))throw Error('dialog');
    // Back navigation must not reopen the series, even if the user left before closing it.
    for(const card of queue)remember(card)
   }
   failures=0;after=Date.now()+120000
  }catch{
   const wait=Math.min(60000,3000*2**Math.min(failures++,5));
   after=Date.now()+wait;
   clearTimeout(retryTimer);
   if(!away&&failures<=4)retryTimer=setTimeout(check,wait+50)
  }
  finally{busy=false}
 }
 const onReturn=()=>setTimeout(check,150);
 document.addEventListener('visibilitychange',onReturn);
 window.addEventListener('pageshow',e=>{if(e.persisted){away=false;restore();onReturn()}});
 window.addEventListener('online',()=>{if(failures){after=0;onReturn()}});
 document.addEventListener('fullscreenchange',onReturn);
 window.addEventListener('hashchange',onReturn);
 document.addEventListener('close',onReturn,true);
 if(area==='stage'){
  const show=document.getElementById('show');
  if(show)new MutationObserver(check).observe(show,{attributes:true,attributeFilter:['hidden']});
  window.addEventListener('td:watch-ready',check)
 }
 if(area!=='home')setInterval(check,120000);
 setTimeout(check,area==='home'?1150:0)
})();
