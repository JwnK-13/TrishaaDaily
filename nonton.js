'use strict';
const $=s=>document.querySelector(s),id=location.pathname.split('/')[2]||'',black=$('#black'),show=$('#show');
let player=null,video='',failed='',generation=0,busy=false,sdk,request=0;
const valid=/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i.test(id);
function stop(){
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
async function play(code){
 if(code===video||code===failed)return;
 offline('Memuat YouTube…','');video=code;const seq=generation;
 function fail(message){if(seq!==generation)return;failed=code;offline('Stream belum online',message+' Tekan Perbarui untuk mencoba lagi.')}
 try{
  await loadYT();if(seq!==generation)return;
  const div=document.createElement('div');$('#player').replaceChildren(div);
  $('#player').hidden=false;black.hidden=true;
  player=new YT.Player(div,{videoId:code,width:'100%',height:'100%',playerVars:{controls:1,playsinline:1,origin:location.origin},events:{
   onReady:()=>{if(seq!==generation)return;$('#status').textContent='● LIVE';$('#status').classList.add('onair');$('#guide').textContent='Tekan putar untuk menonton.'},
   onStateChange:e=>{if(seq!==generation)return;if(e.data===1)$('#guide').textContent='';if(e.data===0)fail('Pemutaran telah berakhir.')},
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