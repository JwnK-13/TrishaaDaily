// Replay VOD. No partner secrets, session forwarding or server-side URL fetches.
window.TDReplay=(()=>{
 const matches=raw=>{try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&/\.m3u8$/i.test(u.pathname)}catch{return false}}
 let lib
 function load(){
  if(window.Hls)return Promise.resolve(window.Hls)
  return lib??=(async()=>{
   for(const cdn of ['https://cdn.jsdelivr.net/npm/','https://unpkg.com/']){
    await new Promise(resolve=>{
     const el=document.createElement('script')
     const timer=setTimeout(()=>{el.remove();resolve()},6500)
     el.onload=el.onerror=()=>{clearTimeout(timer);resolve()}
     el.src=cdn+'hls.js@1.6.13/dist/hls.min.js';document.head.append(el)
    })
    if(window.Hls)return window.Hls
   }
   lib=null
  })()
 }
 function explain(code){
  if([401,403].includes(code))return 'Akses sumber ditolak ('+code+'). Periksa izin domain atau minta tautan replay partner yang masih berlaku.'
  if([404,410].includes(code))return 'Rekaman tidak ditemukan ('+code+'). Periksa tautan replay.'
  return 'Replay HLS gagal dimuat. Periksa jaringan, izin domain, CORS, dan masa berlaku tautan.'
 }
 function attach(n,url,{fail,ready=()=>{},loader=load}){
  let closed=false,engine=null,timer=setTimeout(()=>error('Waktu tunggu replay habis. Coba lagi.'),35000)
  function destroy(){
   if(closed)return
   closed=true;clearTimeout(timer);n.removeEventListener('loadedmetadata',ok);n.removeEventListener('error',nativeError)
   engine?.destroy();engine=null
  }
  function error(msg){if(!closed){destroy();fail(msg)}}
  function ok(){clearTimeout(timer);if(!closed)ready(engine)}
  function nativeError(){error(explain(0))}
  n.addEventListener('loadedmetadata',ok)
  ;(async()=>{
   if(!matches(url))return error('Masukkan URL HTTPS yang mengarah ke file .m3u8.')
   const native=n.canPlayType('application/vnd.apple.mpegurl')
   const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)
   const H=ios&&native?null:await loader()
   if(closed)return
   if(H?.isSupported()){
    engine=new H({lowLatencyMode:false,backBufferLength:45,maxBufferLength:30})
    engine.on(H.Events.ERROR,(_,d)=>{if(d.fatal)error(explain(Number(d.response?.code)))})
    engine.loadSource(url);engine.attachMedia(n)
   }else if(native){n.addEventListener('error',nativeError);n.src=url;n.load()}
   else error('Pemutar HLS tidak tersedia. Coba Chrome atau Safari terbaru.')
  })().catch(()=>error(explain(0)))
  return {destroy}
 }
 return {matches,attach}
})()
