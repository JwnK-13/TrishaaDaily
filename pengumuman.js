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
 p{margin:0;overflow-wrap:anywhere;white-space:pre-wrap;max-height:min(32dvh,235px);overflow:auto;overscroll-behavior:contain}#tdBulletinBtns{display:flex;gap:7px;flex-wrap:wrap;margin-top:10px}#tdBulletinBtns button{font:700 12px system-ui;border:0;border-radius:10px;padding:8px 11px;cursor:pointer}#tdBulletinBtns .green{background:#d9f5e4;color:#17633b}#tdBulletinBtns .red{background:#ffe1e4;color:#9b2637}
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
 <aside role="status" aria-live="polite" aria-atomic="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h5l10-5v15L8 14H3zM8 9v5m-3 0 2 6h4l-2-5M21 10v3"/></svg><div style="min-width:0"><b>Pemberitahuan dari Admin</b><p tabindex="0" dir="auto"></p><div id="tdBulletinBtns"></div></div><button type="button" aria-label="Tutup pengumuman">×</button></aside>`;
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
 async function addBulletinButtons(item){
   const box=shadow.querySelector('#tdBulletinBtns');box.replaceChildren();
   try{const r=await fetch('/api/features',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},credentials:'same-origin',cache:'no-store',body:JSON.stringify({action:'bulletin.buttons',id:String(item.id)})});if(!r.ok)return;const cfg=await r.json();if(!cfg.buttons_enabled)return;
    for(const [choice,label,cls] of [['green',cfg.button_green_label,'green'],['red',cfg.button_red_label,'red']]){const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=label;b.onclick=async()=>{b.disabled=true;try{const v=await fetch('/api/features',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},credentials:'same-origin',body:JSON.stringify({action:'bulletin.vote',id:String(item.id),choice})});const d=await v.json();if(!v.ok)throw Error(d.error||'Tidak dapat menyimpan pilihan.');box.textContent='Pilihan kamu sudah tercatat.';for(const x of box.querySelectorAll('button'))x.disabled=true}catch(e){b.disabled=false;box.textContent=e.message}};box.append(b)}
   }catch{}
 }
 function close(){
   clearTimeout(closeTimer);pending=null;current=null;held=false;host.hidden=true;
   setTimeout(next,180)
 }
 function next(){
   if(document.hidden||current)return;
   const item=rows.find(r=>!seen.includes(r.id)&&r.end>Date.now());
   if(!item)return;
   current=item;seen.push(item.id);seen=seen.slice(-120);
   try{sessionStorage.setItem(seenKey,JSON.stringify(seen))}catch{}
   mount();copy.textContent=item.body;host.hidden=false;copy.scrollTop=0;addBulletinButtons(item);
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
 window.addEventListener('td:bulletin-change',poll);
 poll();
})();
                                                                                             