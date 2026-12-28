import {randomUUID,randomBytes,createHmac,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {isIP} from 'node:net';
const E=process.env, base=E.SUPABASE_URL?.replace(/\/$/,''),key=E.SUPABASE_SERVICE_ROLE_KEY;
const rand=n=>randomBytes(n).toString('hex'),hash=v=>createHash('sha256').update(v).digest('hex');
const iso=(s=0)=>new Date(Date.now()+s*1000).toISOString(),enc=encodeURIComponent;
const ensure=(cond,msg='Permintaan tidak valid.',status=400)=>{if(!cond)throw Object.assign(new Error(msg),{status})};
const id=x=>{ensure(typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x));return x};
const svc=()=>({apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})});
async function db(path,method='GET',body,prefer='return=representation'){
 const r=await tdBoundedFetch(base+'/rest/v1/'+path,{method,headers:{...svc(),'Content-Type':'application/json',Prefer:prefer},body:JSON.stringify(body),signal:AbortSignal.timeout(9000)});
 // Membership is an optional feature: a missing table, stale PostgREST schema cache,
 // or missing service_role grant must never make existing viewers appear logged out.
 if(!r.ok&&method==='GET'&&path.startsWith('td_memberships?')){
  const error=await r.clone().json().catch(()=>({}));
  if(['PGRST205','PGRST200','42P01','42501'].includes(error.code)){
   console.error('[TrishaaDaily] membership read unavailable:',error.code,error.message||'');
   return [];
  }
 }
 if(!r.ok&&(path.startsWith('td_event_replays')||path.startsWith('td_stream_feedback'))){
  const error=await r.clone().json().catch(()=>({}));
  if(['PGRST205','PGRST200','42P01'].includes(error.code)){
   if(method==='GET'&&path.startsWith('td_event_replays?')&&path.includes('active=is.true'))return [];
   ensure(false,'Jalankan 01-replay-feedback.sql lalu perbarui halaman.',503)
  }
 }
 if(!r.ok&&path==='rpc/td_monitor_v1')ensure(false,'Monitor belum siap. Admin perlu memeriksa pemasangan monitor.sql.',503);
 ensure(r.status!==409,path.startsWith('td_events')?'Hanya satu acara OBS boleh live.':'Username sudah dipakai.',409);
 ensure(r.ok,'Database streaming belum siap. Periksa SQL dan konfigurasi server.',503);
 return r.status===204?null:r.json();
}
async function admin(req){
 const auth=req.headers.authorization||'';
 ensure(E.ADMIN_USER_ID&&/^Bearer [\w.-]+$/.test(auth),'Login admin diperlukan.',403);
 const r=await tdBoundedFetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:auth}});
 ensure(r.ok&&(await r.json()).id===E.ADMIN_USER_ID,'Akses khusus pemilik.',403);
}
const profileFields='username,td_uid,td_email,td_oshi,td_photo';
function mail(raw){
 const v=String(raw||'').trim().toLowerCase();
 ensure(v.length<=254&&/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]+$/.test(v),'Masukkan alamat email yang valid.');
 return v
}
async function profiles(b){
 const term=String(b.q||'').trim().toLowerCase().replace(/^@/,'');
 ensure(/^[a-z0-9_.@+-]{0,100}$/.test(term),'Cari dengan username, email, atau UID.');
 const offset=Number(b.offset||0);
 ensure(Number.isSafeInteger(offset)&&offset>=0);
 const query=/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(term)?'&td_uid=eq.'+term:
 term?'&or=(username.ilike.*'+enc(term)+'*,td_email.ilike.*'+enc(term)+'*)':'';
 const rows=await db('td_viewers?select='+profileFields+query+'&order=username.asc&offset='+offset+'&limit=13');
 return {items:rows.slice(0,12),more:rows.length>12}
}

async function membershipFor(viewer){
 if(!viewer)return null;
 const [row]=await db('td_memberships?viewer=eq.'+enc(String(viewer))+'&active=is.true&expires_at=gt.'+enc(iso())+'&select=starts_at,expires_at&limit=1');
 return row||null;
}
async function adminMembershipList(b={}){
 const rows=await db('td_memberships?select=viewer,starts_at,expires_at,active,updated_at&order=updated_at.desc&limit=1000');
 const ids=[...new Set(rows.map(x=>x.viewer).filter(x=>/^[a-f0-9-]{36}$/i.test(x)))],people=new Map();
 for(let i=0;i<ids.length;i+=80){
  const part=ids.slice(i,i+80);
  if(!part.length)continue;
  const users=await db('td_viewers?select=id,username,td_uid,td_email,td_photo&id=in.('+part.join(',')+')');
  users.forEach(x=>people.set(x.id,x));
 }
 const q=String(b.q||'').trim().toLowerCase().replace(/^@/,'');
 const items=rows.map(r=>({...r,user:people.get(r.viewer)||null,currentlyActive:!!r.active&&Date.parse(r.expires_at)>Date.now()}))
  .filter(r=>r.user&&( !q || [r.user.username,r.user.td_email,r.user.td_uid].some(v=>String(v||'').toLowerCase().includes(q))));
 return {items:items.slice(0,300)};
}
async function adminMembershipActivate(b){
 const target=String(b.target||'').trim().toLowerCase();
 ensure(target.length>=3&&target.length<=254,'Masukkan username atau email yang terdaftar.');
 let viewer;
 if(target.includes('@')){
  const email=mail(target);
  [viewer]=await db('td_viewers?select=id,username,td_email,td_uid&td_email=eq.'+enc(email)+'&limit=1');
 }else{
  ensure(/^[a-z0-9_]{3,24}$/.test(target),'Username tidak valid.');
  [viewer]=await db('td_viewers?select=id,username,td_email,td_uid&username=eq.'+enc(target)+'&limit=1');
 }
 ensure(viewer,'Akun tidak ditemukan. Periksa username atau email.',404);
 const days=Number(b.days);
 ensure(Number.isSafeInteger(days)&&[7,30,90,180,365].includes(days),'Pilih durasi membership yang tersedia.');
 const [old]=await db('td_memberships?viewer=eq.'+enc(viewer.id)+'&select=starts_at,expires_at,active&limit=1');
 const now=Date.now(),oldExpiry=Date.parse(old?.expires_at||'');
 const extending=!!old?.active&&Number.isFinite(oldExpiry)&&oldExpiry>now;
 const starts_at=extending?old.starts_at:new Date(now).toISOString();
 const expires_at=new Date((extending?oldExpiry:now)+days*86400000).toISOString();
 const [saved]=await db('td_memberships?on_conflict=viewer','POST',{
  viewer:viewer.id,starts_at,expires_at,active:true,updated_at:new Date().toISOString(),updated_by:E.ADMIN_USER_ID
 },'resolution=merge-duplicates,return=representation');
 return {membership:saved,user:viewer,extended:extending};
}
async function adminMembershipRevoke(b){
 const viewer=String(b.viewer||'');
 ensure(/^[a-f0-9-]{36}$/i.test(viewer),'Akun membership tidak valid.');
 const rows=await db('td_memberships?viewer=eq.'+enc(viewer)+'&active=is.true','PATCH',{active:false,updated_at:new Date().toISOString(),updated_by:E.ADMIN_USER_ID});
 ensure(rows.length,'Membership tidak aktif atau sudah dicabut.',404);
 return {ok:true};
}
async function viewerProfile(a,b,s,limit){
 ensure(s,'Masuk dulu untuk membuka profil.',401);
 const path='td_viewers?id=eq.'+enc(s.viewer);
 if(a==='profile.get'){
  const [row]=await db(path+'&select='+profileFields+',td_recovery_until');
  return {...row,membership:await membershipFor(s.viewer)}
 }
 await limit('profile:'+s.viewer,25);
 ensure(b.account===s.td_viewers.username,'Akun berubah. Muat ulang halaman.',409);
 if(a==='profile.save'){
  const td_email=mail(b.email),td_oshi=String(b.oshi||'').trim();
  ensure(td_oshi.length<=50&&!/[\x00-\x1f]/.test(td_oshi),'Nama oshi maksimal 50 karakter.');
  const patch={td_email,td_oshi};
  if(b.photo!==undefined){
   ensure(b.photo===null||(typeof b.photo==='string'&&b.photo.length<=96000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(b.photo)),'Foto tidak valid atau terlalu besar.');
   patch.td_photo=b.photo
  }
  const [row]=await db(path+'&select='+profileFields+',td_recovery_until','PATCH',patch);
  return {...row,membership:await membershipFor(s.viewer)}
 }
 ensure(a==='profile.code'&&typeof b.password==='string'&&b.password.length<=128,'Masukkan password akun.');
 await limit('profileCode:'+s.viewer,6);
 const [row]=await db(path+'&select=secret');
 const [salt,saved]=row.secret.split(':');
 ensure(timingSafeEqual(await derive(b.password,salt),Buffer.from(saved,'hex')),'Password salah.',400);
 const code=rand(16),until=iso(180*86400);
 const ok=await db('rpc/td_issue_recovery','POST',{p_name:s.td_viewers.username,p_current:row.secret,p_digest:hash('restore:'+code),p_until:until});
 ensure(ok,'Akun berubah, silakan masuk ulang.',409);
 return {code,until}
}

function youtubeId(raw){
 const s=String(raw??'').trim();
 if(!s)return null;
 const valid=v=>typeof v==='string'&&/^[a-zA-Z0-9_-]{11}$/.test(v);
 if(valid(s))return s;
 let u;try{u=new URL(s)}catch{}
 const message='Gunakan link video YouTube, misalnya https://www.youtube.com/live/VIDEO_ID. Jangan masukkan stream key.';
 ensure(u?.protocol==='https:'&&!u.username&&!u.password&&!u.port,message);
 const [prefix,value]=u.pathname.split('/').slice(1);
 const host=u.hostname.replace(/^(www|m|music)\./,'');
 let v;
 if(host==='youtu.be')v=prefix;
 if(host==='youtube.com')v=prefix==='watch'?u.searchParams.get('v'):['live','embed'].includes(prefix)?value:null;
 ensure(valid(v),message);
 return v;
}
const bucket='td-card-v1';
async function signed(path,upload=false){
 const route=upload?'upload/sign/':'sign/';
 const r=await tdBoundedFetch(base+'/storage/v1/object/'+route+bucket+'/'+path,{
  method:'POST',headers:{...svc(),'Content-Type':'application/json'},
  body:JSON.stringify(upload?{}:{expiresIn:900}),signal:AbortSignal.timeout(9000)
 });
 ensure(r.ok,'File card tidak tersedia. Periksa bucket td-card-v1 dan file di Storage.',503);
 const x=await r.json(),raw=x.signedURL||x.signedUrl||x.url;
 ensure(typeof raw==='string','Alamat media tidak tersedia.',503);
 const token=new URL(raw,base).searchParams.get('token');
 ensure(token,'Tautan media tidak tersedia.',503);
 return upload?token:base+'/storage/v1/object/sign/'+bucket+'/'+path+'?token='+enc(token)
}
function partnerConfig(m){
 const servers=['1','2','3'].filter(n=>Array.isArray(m.servers)&&m.servers.includes(n));
 ensure(servers.length,'Aktifkan minimal satu server partner.');
 const slug=servers.includes('1')?String(m.slug||'').trim():'';
 if(servers.includes('1'))ensure(/^[a-zA-Z0-9_-]{1,200}$/.test(slug),'Isi slug show untuk Server 1.');
 return {kind:'partner',slug,servers}
}
async function partnerRequest(route,params){
 const key=E.PARTNER_KEY_ID?.trim(),secret=E.PARTNER_KEY_SECRET?.trim();
 ensure(key&&secret,'Kredensial partner belum tersedia di Vercel.',503);
 const origin='https://everythingjkt48.com',method=params?'POST':'GET',body=params?JSON.stringify(params):'';
 let path='/api/public/partner/v1/'+route;
 const start=Date.now();
 function fail(code,detail){
  console.warn('[TD Partner]',route,code,Date.now()-start,'ms');
  ensure(false,'Partner ['+code+'] '+detail,502);
 }
 if(!/^[\x21-\x7e]+$/.test(key))fail('KEY_FORMAT','Periksa spasi atau baris baru pada Key ID di Vercel.');
 for(let attempt=0;attempt<2;attempt++){
  const now=new Date(),ts=String(Math.floor(now.getTime()/1000)),nonce=rand(16);
  const subkey=createHmac('sha256',secret).update(now.toISOString().slice(0,10)+'|'+key).digest();
  const sig=createHmac('sha256',subkey).update([ts,nonce,method,path,hash(body)].join(':')).digest('hex');
  const headers={Accept:'application/json','X-Partner-Key':key,'X-Nonce':nonce,'X-Timestamp':ts,'X-Signature':sig};
  if(params)headers['Content-Type']='application/json';
  let r,raw;
  try{
   r=await tdBoundedFetch(origin+path,{method,headers,body:body||undefined,signal:AbortSignal.timeout(14000),redirect:'manual',cache:'no-store'});
   raw=await r.text();
  }catch(e){
   const c=e.cause?.code||e.code;
   const code=e.name==='TimeoutError'?'TIMEOUT':/^(?:E[A-Z0-9_]+|UND_ERR_[A-Z_]+|CERT_[A-Z_]+|UNABLE_TO_[A-Z_]+|DEPTH_ZERO_SELF_SIGNED_CERT)$/.test(c)?c:'NETWORK';
   if(!attempt&&!params&&['ECONNRESET','EAI_AGAIN','UND_ERR_SOCKET'].includes(code))continue;
   fail(code,code==='TIMEOUT'?'Batas 14 detik terlewati.':/ENOTFOUND|EAI_AGAIN/.test(code)?'DNS partner gagal.':/CERT|TLS|SSL/.test(code)?'Periksa sertifikat HTTPS partner.':'Koneksi Vercel ke partner gagal.');
  }
  if(r.status>=300&&r.status<400){
   let target;
   try{target=new URL(r.headers.get('location'),origin+path)}catch{}
   if(!attempt&&target?.href===origin+path+'/'&&(!params||[307,308].includes(r.status))){
    path+='/';continue;
   }
   fail('REDIRECT_'+r.status,'Endpoint dialihkan. Konfirmasi alamat API ke partner.');
  }
  let d;
  try{d=JSON.parse(raw)}catch{}
  const code=d?.code||d?.error?.code||d?.error;
  if(!r.ok||!d||d.error||d.success===false||d.ok===false){
   const known=typeof code==='string'&&/^[A-Z_]{3,40}$/.test(code)&&code!==key&&code!==secret;
   fail(known?code:'HTTP_'+r.status+(d?'':'_NON_JSON'),d?'Permintaan ditolak partner.':'Respons partner bukan JSON yang diharapkan.');
  }
  return d.data??d;
 }
}

function stageFlags(x){
 const flag=k=>['on','off'].includes(x.servers?.[k])?x.servers[k]:'?';
 return 'IDN '+flag('idn')+' · YouTube '+flag('youtube')+' · M3U8 '+flag('m3u8')
}
async function partnerShows(){
 const data=await partnerRequest('shows');
 const list=Array.isArray(data)?data:data.shows||data.items;
 ensure(Array.isArray(list),'Format daftar belum dikenali. Masukkan slug dari Playground.',502);
 return {shows:list.filter(Boolean).map(x=>({health:stageFlags(x),slug:x.show_slug||x.slug,title:String(x.title||x.name||x.show_name||'Show').slice(0,140),date:String(x.starts_at||x.start_at||x.date||'').slice(0,32)})).filter(x=>typeof x.slug==='string'&&/^[\w-]{1,200}$/.test(x.slug))}
}
async function stageNotify(event){
 try{
  const r=await tdBoundedFetch(base+'/realtime/v1/api/broadcast',{method:'POST',headers:{...svc(),'Content-Type':'application/json'},
   body:JSON.stringify({messages:[{topic:'td-stage-'+event,event:'refresh',payload:{refresh:true},private:false}]}),signal:AbortSignal.timeout(2500)});
  return r.ok
 }catch{return false}
}
async function stageSwitch(ev,b){
 ensure(ev.media?.kind==='partner'&&['scheduled','live'].includes(ev.state),'Pilih acara Partner yang belum berakhir.',409);
 const media=partnerConfig(ev.media);
 ensure(['soon','live','waiting'].includes(b.stage),'Pilihan layar tidak valid.');
 const state=b.stage==='live'?'live':'scheduled';
 if(state==='live'){
  ensure(media.servers.includes(b.server),'Server tidak diaktifkan.');
  if(ev.state==='live')media.backups=backups(ev.media);
  media.primary=b.server
 }
 if(b.stage==='soon')media.soon=true;
 const rows=await db('td_events?id=eq.'+ev.id+'&state=eq.'+ev.state+'&media->>kind=eq.partner','PATCH',{state,media});
 ensure(rows.length===1,'Acara berubah. Muat ulang panel.',409);
 return {event:rows[0],sent:await stageNotify(ev.id)}
}

const backups=m=>['4','5'].filter(n=>Array.isArray(m?.backups)&&m.backups.includes(n));
async function toggleBackup(ev,b){
 ensure(ev.state==='live'&&ev.media?.kind==='partner'&&!ev.obs_live,'Pilih acara partner yang sedang live.',409);
 ensure(['4','5'].includes(b.server)&&typeof b.visible==='boolean');
 const next=new Set(backups(ev.media));
 if(b.visible)next.add(b.server);else next.delete(b.server);
 const media={...ev.media,backups:[...next]};
 const rows=await db('td_events?id=eq.'+ev.id+'&state=eq.live&media=eq.'+enc(JSON.stringify(ev.media)),'PATCH',{media});
 ensure(rows.length===1,'Acara berubah. Muat ulang panel.',409);
 return {event:rows[0],sent:await stageNotify(ev.id)}
}
function exchangeTicket(data){
 const u=URL.parse?URL.parse(data.playback_url,'https://everythingjkt48.com'):new URL(data.playback_url,'https://everythingjkt48.com');
 ensure(u?.origin==='https://everythingjkt48.com'&&!u.username&&!u.password&&u.pathname.startsWith('/api/partner/session/exchange/'),'URL sesi partner tidak dikenali.',502);
 return {exchange:u.href}
}
let archivePromise,archiveUntil=0;
async function archiveList(fresh=false){
 if(archivePromise&&Date.now()<archiveUntil&&!fresh)return archivePromise;
 archiveUntil=Date.now()+120000;
 archivePromise=partnerRequest('replays').then(d=>{
  const rows=Array.isArray(d)?d:d.replays??d.items??d.results??d.data;
  ensure(Array.isArray(rows),'Format daftar replay partner belum dikenali.',502);
  const items=rows.filter(x=>x&&x.active!==false&&x.available!==false&&x.is_available!==false&&!['expired','deleted','disabled','processing','pending'].includes(x.status)).map(x=>({
   id:String(x.replay_id??x.id??''),slug:String(x.show_slug||x.show?.slug||x.slug||''),
   title:String(x.title||x.show_title||x.show?.title||x.name||'Replay').slice(0,140),
   date:String(x.show_date||x.date||x.starts_at||x.show?.date||'').slice(0,32)
  })).filter(x=>/^[\w-]{1,200}$/.test(x.id));
  ensure(!rows.length||items.length||rows.every(x=>!x||x.replay_id||x.id),'ID replay tidak dikenali.',502);
  return items
 });
 return archivePromise
}
let syncing,nextSync=0;
async function syncArchive(){
 if(syncing)return syncing;
 if(Date.now()<nextSync)return;
 nextSync=Date.now()+120000;
 syncing=(async()=>{
  const items=await archiveList();
  if(!items.length)return;
  const events=await db('td_events?state=eq.ended&free=is.false&media->>kind=eq.partner&select=id,media&order=starts.desc&limit=500');
  const rows=[];
  for(const ev of events){
   const slug=ev.media?.slug;if(!slug)continue;
   const match=items.filter(x=>x.slug===slug);
   if(match.length!==1||events.filter(x=>x.media?.slug===slug).length!==1)continue;
   rows.push({event_id:ev.id,active:true,updated_at:iso(),source:{type:'partner',replay_id:match[0].id}})
  }
  if(rows.length)await db('td_event_replays?on_conflict=event_id','POST',rows,'resolution=ignore-duplicates,return=minimal')
 })().catch(e=>console.warn('[Replay] Sinkronisasi tertunda',e.status||503)).finally(()=>{syncing=null});
 return syncing
}
async function partnerPlay(m,n){
 ensure(m.servers.includes(n),'Server ini tidak aktif.',403);
 const signedBackup=n==='4'||(n==='5'&&process.env.TD_SERVER5_MODE==='signed')
 if(signedBackup){
  ensure(m.slug,'Slug show belum diatur. Admin perlu mengisi slug acara partner.',409)
  return exchangeTicket(await partnerRequest('session',{show_slug:m.slug,server:n}))
 }
 if(n==='5'){
  const source=process.env.TD_SERVER5_URL?.trim()||'https://pt.48connect.my.id/api/v2/stream/live'
  let url
  try{url=new URL(source)}catch{}
  ensure(url?.protocol==='https:'&&!url.username&&!url.password,'Periksa URL Server 5 di pengaturan hosting.',503)
  return {direct:url.href}
 }
 if(n!=='1')return {direct:n==='2'?'https://hls.everythingjkt48.com/api/v2/stream/playback':'https://hls.everything48connect.my.id/api/v2/stream/playback'}
 return exchangeTicket(await partnerRequest('session',{show_slug:m.slug,server:'1'}))
}

function mediaFields(m){
 if(m?.kind==='partner')return partnerConfig(m);
 if(m==null)return null;
 const image=m.kind==='photo';
 ensure(image||m.kind==='video','Jenis media tidak dikenal.');
 ensure(Array.isArray(m.files)&&m.files.length>0&&m.files.length<=(image?1:5),'Pilih file media.');
 const used=new Set();
 return {kind:m.kind,files:m.files.map(f=>{
  ensure(typeof f.path==='string'&&(image?/^[a-f0-9]{32}\.(jpg|png|webp)$/:/^[a-f0-9]{32}\.mp4$/).test(f.path),'Nama file tidak valid.');
  const h=image?0:f.h;
  ensure(Number.isInteger(h)&&h>=(image?0:1)&&h<=16384&&!used.has(h),'Setiap video harus berbeda resolusi.');
  used.add(h);return {path:f.path,h}
 })}
}
async function relayAdminObs({payload,mac}){
 const url=liveConfig();
 ensure(typeof payload==='string'&&payload.length<3500&&typeof mac==='string'&&/^[a-f0-9]{64}$/.test(mac),'Izin OBS tidak lengkap.',403);
 const expected=createHmac('sha256',E.TD_LIVE_SECRET).update(payload).digest();
 ensure(timingSafeEqual(expected,Buffer.from(mac,'hex')),'Izin OBS tidak cocok.',403);
 const {cmd,exp}=JSON.parse(payload);
 ensure(['status','open','close','scene','mute','unmute'].includes(cmd)&&Number.isSafeInteger(exp)&&exp>Date.now(),'Izin OBS kedaluwarsa atau tidak sesuai. Klik Perbarui.',403);
 let response,data;
 try{
  response=await tdBoundedFetch(url+'/control',{method:'POST',redirect:'error',signal:AbortSignal.timeout(8500),
   headers:{'Content-Type':'application/json',Origin:'https://trishaa-daily.vercel.app'},body:JSON.stringify({payload,mac})});
  data=await response.json().catch(()=>null);
 }catch(e){
  ensure(false,e.name==='TimeoutError'?'Funnel tidak merespons dalam 8,5 detik.':'Vercel gagal menghubungi Funnel. Periksa TD_LIVE_URL dan launcher.',502);
 }
 ensure(response.ok&&data?.ok===true,data?.error||('Funnel mengembalikan HTTP '+response.status+' tanpa respons controller yang valid.'),502);
 return data;
}
function liveConfig(){
 const url=E.TD_LIVE_URL?.replace(/\/$/,'');
 ensure(/^https:\/\/[a-z0-9.-]+$/i.test(url)&&/^[a-f0-9]{64}$/.test(E.TD_LIVE_SECRET||''),'Periksa TD_LIVE_URL dan TD_LIVE_SECRET di Vercel.',503);
 return url;
}
function permit(cmd,event,extra={}){
 const url=liveConfig();
 const payload=JSON.stringify({cmd,event,...extra,exp:Date.now()+(cmd==='status'?90000:cmd==='grant'?85000:20000)});
 return {url,payload,mac:createHmac('sha256',E.TD_LIVE_SECRET).update(payload).digest('hex')};
}
function fields(b){
 if(b.obs===true){liveConfig();ensure(!b.media&&!b.youtube&&!b.vod,'Pilih satu sumber.')}
 ensure(typeof b.title==='string'&&b.title.trim().length>=2&&b.title.length<=100&&Number.isFinite(Date.parse(b.starts)),'Isi judul dan tanggal acara.');
 const desc=String(b.description??'').trim();
 ensure(desc.length<=1200,'Deskripsi maksimal 1.200 karakter.');
 const cover=b.cover||null,ratio=Number(b.ratio);
 if(cover)ensure(typeof cover==='string'&&/^stream-covers\/[a-f0-9-]{36}\.jpg$/.test(cover)&&Number.isFinite(ratio)&&ratio>0&&ratio<100,'Foto tidak valid.');
 return {free:b.free===true,title:b.title.trim(),starts:new Date(b.starts).toISOString(),description:desc,cover_path:cover,cover_ratio:cover?ratio:null,obs_live:b.obs===true,media:mediaFields(b.media),youtube_id:b.media?null:youtubeId(b.youtube),youtube_vod:!b.media&&b.vod===true};
}
function publicEvent(e){
 return {id:e.id,title:e.title,starts:e.starts,state:e.state,description:e.description||'',
 cover:e.cover_path?base+'/storage/v1/object/public/photos/'+e.cover_path:null,ratio:e.cover_ratio||null};
}
const statusCache=new Map();
async function signal(video){
 if(!E.YOUTUBE_API_KEY)return 'manual';
 const hit=statusCache.get(video);
 if(hit&&hit.until>Date.now())return hit.value;
 const check=(async()=>{
  try{
   const r=await tdBoundedFetch('https://www.googleapis.com/youtube/v3/videos?part=snippet,status&id='+video+'&fields=items(snippet(liveBroadcastContent),status(embeddable,privacyStatus))',{headers:{'x-goog-api-key':E.YOUTUBE_API_KEY},signal:AbortSignal.timeout(5500)});
   if(!r.ok)return 'unknown';
   const item=(await r.json()).items?.[0];
   if(!item||!item.status?.embeddable||item.status.privacyStatus==='private')return 'unavailable';
   return item.snippet.liveBroadcastContent==='live'?'online':'offline';
  }catch{return 'unknown'}
 })();
 if(statusCache.size>100)statusCache.clear();
 statusCache.set(video,{value:check,until:Date.now()+30000});
 return check;
}
const sessName='__Host-tdwatch';
function cookie(res,v,age=31536000){res.setHeader('Set-Cookie',sessName+'='+v+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax')}
async function derive(p,s){return promisify(scrypt)(p,s,32,{N:32768,r:8,p:3,maxmem:67108864})}

const uid=v=>hash('chat:'+v).slice(0,12);
const cleanChat=t=>String(t??'').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060\ufeff]/g,'').replace(/\s+/g,' ').trim();
const chatOk=new Map();let rolesMemo={t:0,v:{}};
async function chatRoles(fresh=false){
 if(!fresh&&rolesMemo.t>Date.now())return rolesMemo.v;
 const m={admin:{k:'owner',l:'',c:''}};
 for(const r of await db('td_roles?select=viewer,kind,label,color&limit=500'))m[uid(r.viewer)]={...(m[uid(r.viewer)]||{}),k:r.kind,l:r.label||'',c:r.color||''};
 const members=await db('td_memberships?select=viewer&active=is.true&expires_at=gt.'+enc(iso())+'&limit=1000');
 for(const r of members){const k=uid(r.viewer);m[k]={...(m[k]||{}),member:true}}
 rolesMemo={t:Date.now()+(fresh?0:5000),v:m};return m;
}
async function chatAccess(viewer,eid){
 const [ev]=await db('td_events?id=eq.'+eid+'&select=id,free,state');
 ensure(ev,'Acara tidak ditemukan.',404);
 ensure(!ev.free,'Live chat hanya untuk acara dengan token.',403);
 const k=viewer+eid;
 if(!(chatOk.get(k)>Date.now())){
  if(!await membershipFor(viewer)){
   const [pass]=await db('td_passes?event_id=eq.'+eid+'&viewer=eq.'+viewer+'&revoked=is.false&select=id&limit=1');
   ensure(pass,'Akses acara ini tidak aktif.',403);
  }
  if(chatOk.size>3000)chatOk.clear();
  chatOk.set(k,Date.now()+20000);
 }
 return ev;
}
async function chatPhotos(eid,b){
 ensure(Array.isArray(b.ids)&&b.ids.length>0&&b.ids.length<=12&&b.ids.every(n=>Number.isSafeInteger(n)&&n>0),'Pesan tidak valid.')
 const rows=await db('td_chat?select=viewer&event_id=eq.'+eid+'&deleted=is.false&is_admin=is.false&id=in.('+b.ids.join(',')+')')
 const viewers=[...new Set(rows.map(r=>r.viewer).filter(v=>v&&/^[a-zA-Z0-9_-]+$/.test(v)))]
 if(!viewers.length)return {photos:{}}
 const users=await db('td_viewers?select=id,td_photo&td_photo=not.is.null&td_email=not.is.null&td_email=neq.&id=in.('+viewers.join(',')+')')
 return {photos:Object.fromEntries(users.map(u=>[uid(u.id),u.td_photo]))}
}
async function chatFetch(eid,b,admin){
 const after=Number.isInteger(b.after)&&b.after>0?b.after:0,floor=Number.isInteger(b.floor)&&b.floor>0?b.floor:0;
 const sel='&select=id,viewer,username,is_admin,body,deleted,created_at',hide=admin?'':'&deleted=is.false';
 const rows=after?await db('td_chat?event_id=eq.'+eid+'&id=gt.'+after+hide+sel+'&order=id.asc&limit=100')
  :(await db('td_chat?event_id=eq.'+eid+hide+sel+'&order=id.desc&limit=60')).reverse();
 const del=floor?(await db('td_chat?event_id=eq.'+eid+'&deleted=is.true&id=gte.'+floor+'&select=id&limit=200')).map(x=>x.id):[];
 return {msgs:rows.map(r=>({id:r.id,u:r.is_admin?'admin':uid(r.viewer),n:r.username,t:r.body,at:r.created_at,x:r.deleted||undefined})),del,roles:await chatRoles()};
}
async function viewerByName(name){
 const u=String(name||'').trim().toLowerCase();
 ensure(/^[a-z0-9_]{3,24}$/.test(u),'Username tidak valid.');
 const [v]=await db('td_viewers?username=eq.'+u+'&select=id');
 ensure(v,'Username tidak ditemukan.',404);return v.id;
}


function mp4Url(raw){
 let u;
 try{u=new URL(String(raw||'').trim())}catch{}
 ensure(u&&u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&u.href.length<=3000,
  'Gunakan alamat HTTPS langsung ke MP4 tanpa nama pengguna atau sandi.');
 return u.href
}
function replayProvider(type,raw){
 const u=new URL(mp4Url(raw)),host=u.hostname;
 if(type==='youtube'){
  const value=host==='youtu.be'?u.pathname.slice(1):
    !['youtube.com','www.youtube.com','m.youtube.com','www.youtube-nocookie.com','music.youtube.com'].includes(host)?'':
    u.pathname==='/watch'?u.searchParams.get('v'):u.pathname.match(/^\/(?:live|embed|shorts)\/([\w-]+)\/?$/)?.[1];
  ensure(typeof value==='string'&&/^[\w-]{11}$/.test(value),'Tempel link video YouTube yang benar.');
  return {url:'https://www.youtube.com/watch?v='+value,embed:'https://www.youtube.com/embed/'+value+'?playsinline=1'}
 }
 const value=host==='drive.google.com'&&(u.pathname.match(/^\/file\/(?:u\/\d+\/)?d\/([\w-]+)(?:\/(?:view|preview|edit))?\/?$/)?.[1]||
  (/^\/(?:open|uc|download)\/?$/.test(u.pathname)&&u.searchParams.get('id')));
 ensure(typeof value==='string'&&/^[\w-]{10,200}$/.test(value),'Pilih link file Google Drive, bukan folder.');
 const key=u.searchParams.get('resourcekey')||'';
 ensure(/^[\w-]{0,256}$/.test(key),'Resource key Drive tidak valid.');
 const prefix='https://drive.google.com/file/d/'+value,extra=key?'?resourcekey='+key:'';
 return {url:prefix+'/view'+extra,embed:prefix+'/preview'+extra,download:'https://drive.google.com/uc?export=download&id='+value+(key?'&resourcekey='+key:'')}
}
function replayDownload(raw){
 if(!raw)return null;
 const url=mp4Url(raw),host=new URL(url).hostname;
 ensure(!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com)$/.test(host),'Gunakan file Drive atau MP4 yang boleh dibagikan untuk unduhan.');
 return host==='drive.google.com'?replayProvider('drive',url).download:url
}
function replaySource(v){
 if(v?.type==='youtube'||v?.type==='drive'){
  const {url}=replayProvider(v.type,v.url);
  return {type:v.type,url,download:replayDownload(v.download)}
 }
 const source=replayInput(v);
 if(source.type==='link'){
  const host=new URL(source.url).hostname;
  ensure(!/(^|\.)(youtube\.com|youtu\.be|youtube-nocookie\.com|drive\.google\.com)$/.test(host),'Pilih sumber YouTube atau Google Drive pada formulir.');
  source.download=replayDownload(source.download)
 }
 return source
}
function replayInput(v){
 ensure(v&&Number.isInteger(v.h)&&v.h>=1&&v.h<=16384,'Resolusi MP4 tidak valid.');
 if(v.type==='storage'){
  ensure(typeof v.path==='string'&&v.path.length<=400&&/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-][a-zA-Z0-9_.-]*\.mp4$/i.test(v.path),'Periksa path MP4 di bucket td-card-v1.');
  return {type:'storage',path:v.path,h:v.h}
 }
 ensure(v.type==='link','Pilih sumber MP4.');
 return {type:'link',url:mp4Url(v.url),download:v.download?mp4Url(v.download):null,h:v.h}
}
async function getReplay(eid,onlyActive=true){
 return (await db('td_event_replays?event_id=eq.'+eid+(onlyActive?'&active=is.true':'')+'&select=source,active,updated_at'))[0]
}
async function accessFor(ev,viewer){
 if(ev.free)return;
 ensure(viewer,'Silakan masuk lagi.',401);
 if(await membershipFor(viewer))return;
 const [pass]=await db('td_passes?event_id=eq.'+ev.id+'&viewer=eq.'+viewer+'&revoked=is.false&select=id&limit=1');
 ensure(pass,'Akses acara ini tidak aktif.',403)
}
async function resolveReplay(r,download=false){
 const f=replayInput(r.source);
 const hls=f.type==='link'&&/\.m3u8$/i.test(new URL(f.url).pathname);
 if(download&&hls)ensure(f.download&&!/\.m3u8$/i.test(new URL(f.download).pathname),'Replay ini tidak memiliki file unduhan.',404);
 const url=f.type==='storage'?await signed(f.path):(download&&f.download||f.url);
 return {url,...(hls?{hls:true,canDownload:!!f.download}:{}),h:f.h,path:'replay-'+r.updated_at,stored:f.type==='storage'}
}
async function recordMetric(req,res,ev,viewer,kind){
 try{
  let actor=viewer?'user:'+viewer:null;
  if(!actor){
   const cookie=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-tdmetric=([a-f0-9]{32})(?:;|$)/);
   const guest=cookie?.[1]||rand(16);
   if(!cookie)res.setHeader('Set-Cookie',[...[res.getHeader?.('Set-Cookie')].flat().filter(Boolean),'__Host-tdmetric='+guest+'; Path=/; Max-Age=604800; Secure; HttpOnly; SameSite=Lax']);
   actor='guest:'+guest
  }
  const input={p_event:ev.id,p_title:ev.title,p_phase:ev.state==='ended'?'replay':'live',p_kind:kind,
   p_actor:createHmac('sha256',key).update(ev.id+'|'+actor).digest('hex')};
  const r=await tdBoundedFetch(base+'/rest/v1/rpc/td_stat_hit',{method:'POST',headers:{...svc(),'Content-Type':'application/json'},body:JSON.stringify(input),signal:AbortSignal.timeout(1200)});
  if(!r.ok)console.warn('Statistik tidak tersimpan',r.status);
  await r.text()
 }catch{console.warn('Statistik tidak tersedia')}
}
async function statReport(b){
 const event=id(b.event),file=b.file||null;
 ensure(!file||typeof file==='string'&&/^\d{4}-\d\d-\d\d$/.test(file));
 let report;
 try{report=await db('rpc/td_stat_report','POST',{p_event:event,p_file:file})}
 catch{ensure(false,'Statistik belum tersedia. Periksa 02-statistik.sql dan koneksi Supabase.',503)}
 if(file)ensure(report?.csv,'Arsip belum tersedia.',404);
 return report
}

async function downloadVideo(eid,viewer,height,res,req){
 const [ev]=await db('td_events?id=eq.'+eid);
 ensure(ev,'Acara tidak ditemukan.',404);
 await accessFor(ev,viewer);
 let f;
 if(ev.state==='ended'){
  const r=await getReplay(eid);
  ensure(r,'Replay belum tersedia.',404);
  ensure(r.source?.type!=='partner','Replay partner hanya bisa diputar.',403);
  if(['drive','youtube'].includes(r.source?.type)){
   const source=replaySource(r.source);
   ensure(source.download,'Tidak ada file unduhan untuk replay ini.',404);
   res.setHeader('Referrer-Policy','no-referrer');
   res.setHeader('Location',source.download);
   await recordMetric(req,res,ev,viewer,'download');res.status(302).end();return
  }
  f=await resolveReplay(r,true)
 }else if(ev.state==='live'&&!ev.obs_live&&ev.media?.kind==='video'){
  const file=mediaFields(ev.media).files.find(x=>x.h===height);
  if(file)f={url:await signed(file.path),h:file.h,stored:true}
 }
 ensure(f&&f.h===height,'MP4 ini sudah tidak tersedia. Perbarui halaman.',404);
 const filename='TrishaaDaily-'+eid.slice(0,8)+'-'+height+'p.mp4';
 const url=f.stored?f.url+'&download='+enc(filename):f.url;
 res.setHeader('Referrer-Policy','no-referrer');
 res.setHeader('Location',url);
 await recordMetric(req,res,ev,viewer,'download');res.status(302).end();
}
const topics=['Umum','Video','Audio','Akses','Saran'];
function feedbackText(t,n){
 ensure(typeof t==='string');
 const text=t.replace(/\r\n?/g,'\n').replace(/[\x00-\x09\x0b-\x1f\x7f\u202a-\u202e]/g,'').trim();
 ensure(text.length>0&&text.length<=n,'Isi pesan 1–'+n+' karakter.');return text
}
const gameTopics=['Umum','OshiRoll','Brewek','Tebak Gambar','Puzzle','Kios','Chat','Pameran','Saran','Bug'];
async function feedbackList(b,viewer,isPublic=false){
 const offset=b.offset??0;
 ensure(Number.isSafeInteger(offset)&&offset>=0&&offset<=100000);
 const area=b.area??(viewer===null&&!isPublic?'all':'streaming');
 ensure(['streaming','piko'].includes(area)||area==='all'&&!isPublic&&viewer===null);
 let scope=area==='all'?'':'&fb_area=eq.'+area;
 if(isPublic)scope+='&fb_public=is.true';
 else if(viewer!=null)scope+='&viewer=eq.'+enc(String(viewer));
 else if(b.pending===true)scope+='&reply=is.null';
 const fields=(isPublic?'':'id,event_id,')+'username,category,fb_area,fb_topic,fb_public,td_events(title),rating,body,reply,replied_at,created_at';
 const rows=await db('td_stream_feedback?select='+fields+scope+'&order=created_at.desc,id.desc&limit=13&offset='+offset);
 return {items:rows.slice(0,12),more:rows.length>12}
}
async function feedbackEvents(viewer){
 const [events,passes,member]=await Promise.all([
  db('td_events?select=id,title,free&order=starts.desc&limit=1000'),
  db('td_passes?viewer=eq.'+viewer+'&revoked=is.false&select=event_id'),
  membershipFor(viewer)
 ]);
 const ids=new Set(passes.map(p=>p.event_id));
 return events.filter(e=>e.free||member||ids.has(e.id)).map(({id,title})=>({id,title}))
}
async function adminFeedback(a,b){
 if(a==='admin.feedback.list')return feedbackList(b,null);
 const path='td_stream_feedback?id=eq.'+id(b.id)+'&select=id';
 let rows;
 if(a==='admin.feedback.reply')rows=await db(path,'PATCH',{reply:feedbackText(b.text,2000),replied_at:iso()});
 else if(a==='admin.feedback.delete')rows=await db(path,'DELETE');
 else ensure(false);
 ensure(rows?.length,'Feedback sudah tidak tersedia.',404);return {ok:true}
}

function popupTarget(b){
 const dest=b.target;
 if(dest==='home'||dest==='stream')return {dest,event:null};
 ensure(typeof dest==='string'&&/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(dest),'Pilih halaman atau acara.');
 return {dest,event:dest}
}
async function popupAction(a,b,viewer){
 const {dest,event}=popupTarget(b),publicRead=a==='popup.read';
 if(event){
  const [ev]=await db('td_events?id=eq.'+event+'&select=id,state,free');
  ensure(ev,'Acara tidak ditemukan.',404);
  if(publicRead){
   await accessFor(ev,viewer);
   if(ev.state==='ended'&&!await getReplay(event))return {cards:[]}
  }
 }
 const path='td_popup_cards?destination=eq.'+dest;
 if(publicRead||a==='admin.popup.list'){
  const seen=publicRead&&Array.isArray(b.seen)?b.seen.slice(-12).filter(x=>typeof x==='string'&&/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(x)):[];
  const filter=publicRead?'&enabled=is.true'+(seen.length?'&revision=not.in.('+seen.join(',')+')':''):'';
  const cards=await db(path+filter+'&select=slot,title,description,image,revision,enabled&order=slot.asc');
  return {cards}
 }
 const slot=b.slot;
 ensure(slot===1||(event&&slot===2),'Nomor kartu tidak tersedia.');
 const one=path+'&slot=eq.'+slot;
 if(a==='admin.popup.remove'){
  await db(one,'DELETE');return {}
 }
 if(a==='admin.popup.toggle'){
  ensure(typeof b.enabled==='boolean');
  const [card]=await db(one,'PATCH',{enabled:b.enabled,revision:randomUUID()});
  ensure(card,'Kartu tidak ditemukan.',404);return {card}
 }
 ensure(a==='admin.popup.save');
 const title=typeof b.title==='string'?b.title.trim():'',description=typeof b.description==='string'?b.description.trim():'';
 const image=b.image==null||b.image===''?null:b.image;
 const limit=image===null?3000:360;
 ensure(title&&title.length<=90&&description.length<=limit,'Judul maksimal 90 karakter dan deskripsi maksimal '+limit+' karakter.');
 if(image!==null){
 ensure(typeof image==='string'&&image.length>=45&&image.length<=250000&&/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+={0,2}$/.test(image),'Foto belum siap. Pilih JPG, PNG atau WebP.');
 const data=Buffer.from(image.split(',')[1],'base64');
 ensure(data.at(-2)===255&&data.at(-1)===217,'Foto belum lengkap.');
 }
 ensure(typeof b.enabled==='boolean');
 const [card]=await db('td_popup_cards?on_conflict=destination,slot','POST',
  {destination:dest,event_id:event,slot,title,description,image,enabled:b.enabled,revision:randomUUID()},
  'resolution=merge-duplicates,return=representation');
 return {card}
}

async function monitor(p){
 const result=await db('rpc/td_monitor_v1','POST',{p});
 const errors={blocked:[423,'Akses streaming diblokir sementara oleh admin.'],expired:[401,'Sesi berakhir. Silakan masuk kembali.'],duplicate:[409,'Akun sedang menonton di perangkat lain. Tutup ruang nonton di sana, tunggu 45 detik, lalu coba lagi.'],offline:[409,'Pengunjung sudah offline. Segarkan daftar.']};
 if(result.error){const [status,message]=errors[result.error]||[503,'Monitor belum siap.'];ensure(false,message,status)}
 return result
}
function visitor(req,res,s,old,ip){
 const ua=String(req.headers['user-agent']||'');
 const device=(/Android/.test(ua)?'Android':/iPhone|iPad/.test(ua)?'iOS':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'Lainnya')+' · '+(/Edg/.test(ua)?'Edge':/Firefox|FxiOS/.test(ua)?'Firefox':/Chrome|CriOS/.test(ua)?'Chrome':/Safari/.test(ua)?'Safari':'Web');
 let sid=old;
 if(!s){
  let raw=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-tdvisitor=([0-9a-f]{48})(?:;|$)/)?.[1];
  if(!raw){raw=rand(24);res.setHeader('Set-Cookie','__Host-tdvisitor='+raw+'; Path=/; Max-Age=86400; Secure; HttpOnly; SameSite=Lax')}
  sid=hash('guest:'+raw)
 }
 return {actor:s?'u:'+s.viewer:'g:'+sid,sid,account:s?String(s.viewer):null,name:s?s.td_viewers.username:'Tamu '+sid.slice(0,6),device,ip:isIP(ip)?ip:null}
}


async function run(req,res){
 res.setHeader('Cache-Control','private, no-store');
 ensure(base&&key,'Streaming belum diaktifkan di Vercel.',503);
 if(req.method==='GET'&&req.query.action==='channel'){
  const [x]=await db('td_settings?id=eq.1&select=channel');
  return {url:x?.channel||''};
 }
 const download=req.method==='GET'&&req.query.action==='download';
 if(!download){
 ensure(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json')&&req.headers['x-td']==='1','Permintaan ditolak.',403);
 ensure(!req.headers.origin||req.headers.origin==='https://'+req.headers.host,'Origin tidak sesuai.',403);
 }
 const b=download?{action:'download',event:req.query.event,h:Number(req.query.h)}:req.body||{},a=b.action;
 ensure(typeof a==='string'&&JSON.stringify(b).length<(a==='admin.popup.save'?260000:a==='profile.save'?100000:10000));
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress||'').split(',')[0].trim();
 const limit=async (k,n)=>ensure(await db('rpc/td_limit','POST',{k:hash(k),lim:n}),'Terlalu banyak percobaan. Coba lagi dalam 10 menit.',429);
 if(a.startsWith('admin.')){
  await admin(req);
  if(a==='admin.profiles')return profiles(b);
  if(a==='admin.membership.list')return adminMembershipList(b);
  if(a==='admin.membership.activate')return adminMembershipActivate(b);
  if(a==='admin.membership.revoke')return adminMembershipRevoke(b);
  if(a==='admin.monitor'){
   ensure(['list','kick','block','unblock'].includes(b.op));
   if(b.op==='block')ensure([15,60,1440].includes(b.minutes));
   const report=await monitor({op:b.op,ref:b.op==='list'?null:id(b.ref),minutes:b.minutes});
   if(b.op==='list'&&Array.isArray(report.online)){
    const names=[...new Set(report.online.filter(r=>r.account&&/^[a-z0-9_]{3,24}$/.test(r.name)).map(r=>r.name))];
    const people=new Map();
    for(let i=0;i<names.length;i+=60){
     const rows=await db('td_viewers?select=id,username,td_uid,td_email&username=in.('+names.slice(i,i+60).join(',')+')');
     for(const row of rows)people.set(row.username,row)
    }
    const ids=[...new Set([...people.values()].map(x=>x.id))];
    const members=ids.length?await db('td_memberships?select=viewer&viewer=in.('+ids.join(',')+')&active=is.true&expires_at=gt.'+enc(iso())+'&limit=1000'):[];
    const memberSet=new Set(members.map(x=>x.viewer));
    for(const r of report.online){
     const user=r.account&&people.get(r.name);
     r.uid=user?.td_uid||null;
     r.email=user?.td_email||r.email||null;
     r.member=!!user&&memberSet.has(user.id)
    }
   }
   return report
  }
  if(a==='admin.partnerArchives')return {items:await archiveList(true)};
  if(a==='admin.partnerShows')return partnerShows();
  if(a==='admin.obsRelay')return relayAdminObs(b);
  if(a.startsWith('admin.popup.'))return popupAction(a,b,null);
  if(a==='admin.stats')return statReport(b);
  if(a.startsWith('admin.feedback.'))return adminFeedback(a,b);
  if(a==='admin.upload'){
   ensure(['jpg','png','webp','mp4'].includes(b.ext),'Format tidak didukung.');
   const path=rand(16)+'.'+b.ext;
   return {path,token:await signed(path,true)}
  }
  if(a==='admin.list'){
   const [events,replays,settings]=await Promise.all([db('td_events?order=starts.desc&limit=200'),db('td_event_replays?active=is.true&select=event_id'),db('td_settings?id=eq.1')]);
   const active=new Set(replays.map(r=>r.event_id));
   return {events:events.map(e=>({...e,replayActive:e.state==='ended'&&active.has(e.id)})),channel:settings[0]?.channel||''}
  }
  if(a==='admin.chat.photos')return chatPhotos(id(b.event),b);
  if(a==='admin.chat.list'){
   const eid=id(b.event);
   const [data,tos,rl]=await Promise.all([chatFetch(eid,b,true),db('td_timeouts?until=gt.'+enc(iso())+'&select=until,td_viewers(username)&limit=100'),db('td_roles?select=kind,label,color,td_viewers(username)&limit=200')]);
   return {...data,timeouts:tos.map(x=>({n:x.td_viewers?.username,until:x.until})),roleList:rl.map(x=>({n:x.td_viewers?.username,k:x.kind,l:x.label||'',c:x.color||''}))};
  }
  if(a==='admin.chat.send'){
   const eid=id(b.event),text=cleanChat(b.text),name=cleanChat(b.name).slice(0,24)||'Admin';
   ensure(text.length>=1&&text.length<=200,'Pesan 1–200 karakter.');
   const [ev]=await db('td_events?id=eq.'+eid+'&select=id');ensure(ev,'Acara tidak ditemukan.',404);
   return {id:(await db('td_chat','POST',{event_id:eid,username:name,is_admin:true,body:text}))[0].id};
  }
  if(a==='admin.chat.delete'){
   ensure(Number.isInteger(b.msg)&&b.msg>0);
   await db('td_chat?id=eq.'+b.msg,'PATCH',{deleted:true});return {};
  }
  if(a==='admin.chat.purge'){
   const v=await viewerByName(b.username),eid=id(b.event);
   await db('td_chat?event_id=eq.'+eid+'&viewer=eq.'+v+'&deleted=is.false','PATCH',{deleted:true});return {};
  }
  if(a==='admin.chat.timeout'){
   const v=await viewerByName(b.username),m=b.minutes;
   ensure(Number.isInteger(m)&&m>=0&&m<=43200,'Durasi tidak valid.');
   if(m===0)await db('td_timeouts?viewer=eq.'+v,'DELETE');
   else await db('td_timeouts','POST',{viewer:v,until:iso(m*60)},'resolution=merge-duplicates,return=representation');
   return {};
  }
  if(a==='admin.chat.role'){
   const v=await viewerByName(b.username);
   ensure(['none','moderator','owner','custom'].includes(b.kind),'Peran tidak valid.');
   if(b.kind==='none')await db('td_roles?viewer=eq.'+v,'DELETE');
   else{
    const label=cleanChat(b.label).slice(0,16),color=/^#[0-9a-fA-F]{6}$/.test(b.color||'')?b.color:'#a63269';
    ensure(b.kind!=='custom'||label,'Isi nama peran custom.');
    await db('td_roles','POST',{viewer:v,kind:b.kind,label:b.kind==='custom'?label:null,color:b.kind==='custom'?color:null,updated_at:iso()},'resolution=merge-duplicates,return=representation');
   }
   rolesMemo.t=0;return {};
  }
  if(a==='admin.channel'){
   ensure(/^https:\/\/whatsapp\.com\/channel\/[a-zA-Z0-9_-]{8,100}$/.test(b.url),'Gunakan tautan undangan saluran WhatsApp.');
   await db('td_settings','POST',{id:1,channel:b.url},'resolution=merge-duplicates,return=representation');return {};
  }
  if(a==='admin.archive'){
   const row=fields({...b,media:null,youtube:'',obs:false,vod:false});
   ensure(Date.parse(row.starts)<=Date.now(),'Gunakan tanggal dan jam show yang sudah lewat.');
   return {event:(await db('td_events','POST',{...row,state:'ended'}))[0]}
  }
  if(a==='admin.create')return {event:(await db('td_events','POST',fields(b)))[0]};
  if(a==='admin.revoke'){await db('td_passes?id=eq.'+id(b.pass),'PATCH',{revoked:true});return {}}
  const eid=id(b.event),[ev]=await db('td_events?id=eq.'+eid);
  ensure(ev,'Acara tidak ditemukan.',404);
  if(a==='admin.backup')return toggleBackup(ev,b);
  if(a==='admin.archiveLink'){
   ensure(ev.state==='ended','Akhiri siaran dulu.',409);
   const item=(await archiveList()).find(x=>x.id===b.replay);
   ensure(item,'Arsip tidak tersedia. Perbarui daftar.',404);
   const row={event_id:eid,active:true,source:{type:'partner',replay_id:item.id},updated_at:iso()};
   const [saved]=await db('td_event_replays?on_conflict=event_id','POST',row,'resolution=merge-duplicates,return=representation');
   return {replay:saved}
  }
  if(a==='admin.stage')return stageSwitch(ev,b);
  if(a==='admin.replay.get'){
   ensure(ev.state==='ended','Akhiri siaran dulu.',409);
   return {replay:await getReplay(eid,false)||null}
  }
  if(a==='admin.replay.publish'){
   ensure(ev.state==='ended','Hanya acara selesai yang bisa dijadikan replay.',409);
   const source=replaySource(b.source);
   if(source.type==='storage')await signed(source.path);
   const row={event_id:eid,active:true,source,updated_at:new Date().toISOString()};
   const [saved]=await db('td_event_replays?on_conflict=event_id','POST',row,'resolution=merge-duplicates,return=representation');
   return {replay:saved}
  }
  if(a==='admin.replay.hide'){
   const [r]=await db('td_event_replays?event_id=eq.'+eid,'PATCH',{active:false,updated_at:new Date().toISOString()});
   ensure(r,'Replay tidak ditemukan.',404);return {replay:r}
  }
  if(a==='admin.obs'){
   ensure(ev.obs_live,'Pilih acara OBS.');
   ensure(['status','open','scene','mute','unmute'].includes(b.cmd),'Mulai dan hentikan siaran di OBS.');
   if(b.cmd!=='status')ensure(ev.state==='live','Tandai live dulu.');
   return permit(b.cmd,eid,{scene:b.scene});
  }
  if(a==='admin.edit'){
   ensure(ev.state!=='live'||!!ev.obs_live===(b.obs===true),'Kembali ke ruang tunggu sebelum mengganti sumber OBS.');
   ensure(!ev.media||'media' in b,'Muat ulang halaman admin untuk mengedit card.');
   const patch=fields(b);
   if(patch.media?.kind==='partner'&&ev.media?.kind==='partner'){
    if(ev.media.soon&&ev.state==='scheduled')patch.media.soon=true;
    if(ev.state==='live')patch.media.backups=backups(ev.media);
    if(ev.state==='live')patch.media.primary=patch.media.servers.includes(ev.media.primary)?ev.media.primary:patch.media.servers[0]
   }
   if(ev.state==='ended'&&patch.free!==!!ev.free){
    ensure(!await getReplay(eid),'Sembunyikan replay sebelum mengubah akses acara.',409)
   }
   ensure(ev.state!=='live'||patch.obs_live||patch.media||patch.youtube_id,'Kembalikan acara ke Terjadwal sebelum menghapus link.');
   const rows=await db('td_events?id=eq.'+eid+'&state=eq.'+ev.state,'PATCH',patch);
   ensure(rows.length===1,'Status berubah. Muat ulang acara.');
   if(ev.media?.kind==='partner'||patch.media?.kind==='partner')await stageNotify(eid);
   return {event:rows[0]};
  }
  if(a==='admin.state'){
   ensure(['live','scheduled','ended'].includes(b.state));
   if(ev.state==='ended'&&b.state!=='ended')ensure(!await getReplay(eid),'Sembunyikan replay sebelum membuka kembali siaran.',409);
   if(ev.obs_live){
    liveConfig();
    const rows=await db('td_events?id=eq.'+eid+'&obs_live=is.true&state=eq.'+ev.state,'PATCH',{state:b.state});
    ensure(rows.length,'Muat ulang acara.',409);
    return {permit:permit(b.state==='live'?'open':'close',eid)};
   }
   if(b.state==='live')ensure(ev.media||ev.youtube_id,'Simpan media atau link YouTube di Edit acara terlebih dahulu.');
   const change={state:b.state};
   if(ev.media?.kind==='partner')change.media=partnerConfig(ev.media);
   await db('td_events?id=eq.'+eid,'PATCH',change);
   if(ev.media?.kind==='partner')await stageNotify(eid);
   return {};
  }
  if(a==='admin.issue'){
   ensure(!ev.free,'Acara ini tanpa token.');
   ensure(Number.isInteger(b.count)&&b.count>=1&&b.count<=100,'Buat 1–100 token per batch.');
   if(ev.state==='ended')ensure(await getReplay(eid),'Terbitkan replay dulu untuk membuat token baru setelah siaran selesai.',409);
   const codes=Array.from({length:b.count},()=>rand(16).toUpperCase().match(/.{8}/g).join('-'));
   await db('td_passes','POST',codes.map(c=>({event_id:eid,digest:hash(c),hint:c.slice(-6)})));
   return {codes};
  }
  if(a==='admin.passes'){
   ensure(Number.isSafeInteger(b.offset)&&b.offset>=0);
   return {passes:await db('td_passes?event_id=eq.'+eid+'&select=id,hint,revoked,td_viewers(username)&order=created_at.desc,id&limit=51&offset='+b.offset)};
  }
  ensure(false);
 }
 if(a==='popup.read'&&['home','stream'].includes(b.target))return popupAction(a,b,null);
 const raw=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(sessName+'='))?.split('=')[1];
 const old=raw&&/^[a-f0-9]{64}$/.test(raw)?hash(raw):null;
 if(a==='logout'){if(old){await db('td_sessions?digest=eq.'+old,'DELETE');await db('td_presence_v1?sid=eq.'+old,'DELETE').catch(()=>{})}cookie(res,'',0);return {}}
 if(a==='profile.reset'){
  await limit('restore:'+ip,10);
  const name=String(b.username||'').trim().toLowerCase(),code=String(b.code||'').toLowerCase().replace(/[\s-]/g,'');
  ensure(typeof b.password==='string'&&b.password.length>=8&&b.password.length<=128,'Password baru 8–128 karakter.');
  ensure(/^[a-z0-9_]{3,24}$/.test(name)&&/^[0-9a-f]{32}$/.test(code),'Periksa username dan kode pemulihan.');
  await limit('restoreUser:'+name,8);
  const salt=rand(16),secret=salt+':'+(await derive(b.password,salt)).toString('hex');
  ensure(await db('rpc/td_reset_once','POST',{p_name:name,p_digest:hash('restore:'+code),p_secret:secret}),'Kode salah, kedaluwarsa, atau sudah dipakai.');
  return {ok:true}
 }
 if(['login','register'].includes(a)){
  const username=String(b.username||'').trim().toLowerCase(),pw=b.password;
  ensure(/^[a-z0-9_]{3,24}$/.test(username)&&typeof pw==='string'&&pw.length>=8&&pw.length<=128,'Username 3–24 huruf, angka atau _. Password 8–128 karakter.');
  await limit('ip:'+a+':'+(isIP(ip)?ip:'unknown'),a==='register'?8:40);
  if(a==='login')await limit('user:'+username,12);
  let viewer;
  if(a==='register'){
   const td_email=mail(b.email);
   const salt=rand(16),secret=salt+':'+(await derive(pw,salt)).toString('hex');
   viewer=(await db('td_viewers?select=id','POST',{username,secret,td_email}))[0].id;
  }else{
   const [row]=await db('td_viewers?username=eq.'+username+'&select=id,secret');
   const [salt,saved]=(row?.secret||rand(16)+':'+rand(32)).split(':');
   ensure(timingSafeEqual(await derive(pw,salt),Buffer.from(saved,'hex'))&&row,'Username atau password salah.',401);
   viewer=row.id;
  }
  await monitor({op:'check',actor:'u:'+viewer});
  const session=rand(32);
  await db('td_sessions','POST',{viewer,digest:hash(session),expires:iso(31536000)});
  if(old){await db('td_sessions?digest=eq.'+old,'DELETE');await db('td_presence_v1?sid=eq.'+old,'DELETE').catch(()=>{})}
  const guestId=(req.headers.cookie||'').match(/(?:^|;\s*)__Host-tdvisitor=([0-9a-f]{48})(?:;|$)/)?.[1];
  if(guestId)await db('td_presence_v1?sid=eq.'+hash('guest:'+guestId),'DELETE').catch(()=>{});
  await monitor({...visitor(req,res,{viewer,td_viewers:{username}},hash(session),ip),op:'visit',page:'/streaming',title:'Masuk ke TrishaaDaily'}).catch(()=>{});
  cookie(res,session);return {username};
 }
 const [s]=old?await db('td_sessions?digest=eq.'+old+'&expires=gt.'+enc(iso())+'&select=viewer,td_viewers(username,td_email)'):[];
 if(a==='feedback.public'){
  const result=await feedbackList(b,null,true);
  const events=s&&b.area!=='piko'?await feedbackEvents(s.viewer).catch(()=>[]):[];
  return {...result,username:s?.td_viewers.username||null,events}
 }
 if(a==='visit'){
  if(old&&!s&&String(b.page||'').startsWith('/streaming/'))ensure(false,'Sesi berakhir.',401);
  const page=String(b.page||'').split(/[?#]/)[0];
  ensure(/^\/[a-zA-Z0-9_./-]{0,90}$/.test(page));
  const v=visitor(req,res,s,old,ip);
  if(!s)await limit('visits:'+(isIP(ip)?ip:'guest'),2400);
  return monitor({...v,op:'visit',page,title:String(b.title||'').replace(/[\u0000-\u001f]/g,'').slice(0,100)})
 }
 if(['profile.get','profile.save','profile.code'].includes(a))return viewerProfile(a,b,s,limit);
 if(s&&(download||['watch','redeem','chat.list','chat.send','chat.photos'].includes(a)))ensure(s.td_viewers.td_email,'Lengkapi email di Profil dulu untuk mengakses acara.',428);
 if(a==='watch'&&old&&!s)ensure(false,'Sesi telah diputus. Silakan masuk kembali.',401);
 if(download||a==='redeem'||a==='chat.send'){
  const v=visitor(req,res,s,old,ip);
  await monitor({op:'check',actor:v.actor})
 }
 const cols='id,title,starts,state,cover_path,cover_ratio,description,youtube_id,media,youtube_vod,obs_live,free';
 async function visibleEvents(guest){
  const free=guest?'&free=is.true':'';
  const [normal,replays]=await Promise.all([
   db('td_events?state=neq.ended'+free+'&select='+cols+'&order=starts.asc'),
   db('td_event_replays?active=is.true&select=td_events!inner(id,title,starts,state,cover_path,cover_ratio,description,free)&td_events.state=eq.ended'+(guest?'&td_events.free=is.true':'')+'&order=updated_at.desc')
  ]);
  return normal.concat(replays.map(r=>r.td_events).filter(e=>e?.state==='ended'&&(!guest||e.free)))
 }
 const shape=(events,access,member=false)=>Promise.all(events.map(async e=>{
  const ready=e.state==='live'&&(e.obs_live||e.media||(e.youtube_id&&(e.youtube_vod||['manual','online'].includes(await signal(e.youtube_id)))));
  return {...publicEvent(e),soon:e.state==='scheduled'&&e.media?.soon===true,free:!!e.free,state:e.state==='ended'?'replay':ready?'live':'scheduled',open:!!member||!!e.free||access.some(t=>t.event_id===e.id)};
 }));
 if(!s&&a==='list')return {username:null,events:await shape(await visibleEvents(true),[])};
 ensure(s||a==='watch'||a==='popup.read'||download,'Silakan masuk lagi.',401);
 const viewer=s?.viewer;
 if(a==='popup.read')return popupAction(a,b,viewer);
 if(download){
  if(!viewer)await limit('download:'+ip,80);
  return downloadVideo(id(b.event),viewer,b.h,res,req)
 }
 if(a==='feedback.list'){
  const [list,events]=await Promise.all([feedbackList(b,viewer),b.area==='piko'?[]:feedbackEvents(viewer)]);
  return {...list,events,username:s.td_viewers.username}
 }
 if(a==='feedback.send'){
  ensure(Number.isInteger(b.rating)&&b.rating>=1&&b.rating<=5,'Pilih bintang 1–5.');
  const area=b.area??'streaming',game=area==='piko';
  ensure(game||area==='streaming');
  ensure(!game||!b.event);
  ensure((game?gameTopics:topics).includes(b.category),'Kategori tidak valid.');
  const body=feedbackText(b.text,1500),eid=b.event?id(b.event):null;
  if(eid){
   const [ev]=await db('td_events?id=eq.'+eid+'&select=id,free');
   ensure(ev,'Acara tidak tersedia.',404);await accessFor(ev,viewer)
  }
  await limit('feedback:'+viewer,8);
  await db('td_stream_feedback','POST',{viewer:String(viewer),username:s.td_viewers.username,event_id:eid,body,category:game?'Umum':b.category,rating:b.rating,fb_area:area,fb_topic:game?b.category:null,fb_public:b.publish===true});
  return {ok:true}
 }

 if(a==='chat.list'||a==='chat.send'||a==='chat.photos'){
  const eid=id(b.event);
  ensure(viewer,'Silakan masuk lagi.',401);
  const ev=await chatAccess(viewer,eid);
  if(a==='chat.photos')return chatPhotos(eid,b);
  if(a==='chat.list'){
   const [data,[to]]=await Promise.all([chatFetch(eid,b,false),db('td_timeouts?viewer=eq.'+viewer+'&until=gt.'+enc(iso())+'&select=until&limit=1')]);
   return {...data,me:{to:to?.until||null,n:s.td_viewers.username},ended:ev.state==='ended'};
  }
  const text=cleanChat(b.text);
  ensure(text.length>=1&&text.length<=200,'Pesan 1–200 karakter.');
  ensure(ev.state!=='ended','Siaran sudah selesai.',403);
  const [[to],last]=await Promise.all([db('td_timeouts?viewer=eq.'+viewer+'&until=gt.'+enc(iso())+'&select=until&limit=1').then(x=>[x[0]]),db('td_chat?viewer=eq.'+viewer+'&select=created_at&order=id.desc&limit=5')]);
  ensure(!to,'Kamu sedang di-timeout oleh admin.',403);
  ensure(!last[0]||Date.now()-Date.parse(last[0].created_at)>1200,'Pelan-pelan ya.',429);
  ensure(!last[4]||Date.now()-Date.parse(last[4].created_at)>20000,'Terlalu cepat, tunggu sebentar.',429);
  const [row]=await db('td_chat','POST',{event_id:eid,viewer,username:s.td_viewers.username,body:text});
  return {id:row.id};
 }
 if(a==='list'){
  if(b.archive===true)await Promise.race([syncArchive(),new Promise(resolve=>{const t=setTimeout(resolve,2400);t.unref?.()})]);
  const [events,access,membership]=await Promise.all([visibleEvents(false),db('td_passes?viewer=eq.'+viewer+'&revoked=is.false&select=event_id'),membershipFor(viewer)]);
  return {needsEmail:!s.td_viewers.td_email,username:s.td_viewers.username,membership,events:await shape(events,access,!!membership)};
 }
 const eid=id(b.event);
 if(a==='redeem'){
  await limit('redeem:'+viewer,25);
  const code=String(b.code||'').trim().toUpperCase();
  ensure(/^([A-F0-9]{8}-){3}[A-F0-9]{8}$/.test(code),'Periksa format token.');
   const [ev]=await db('td_events?id=eq.'+eid+'&select=id,free,state');
   if(ev?.state==='ended')ensure(await getReplay(eid),'Acara telah selesai.');
  ensure(ev,'Acara telah selesai.');
  if(ev.free)return {};
  const rows=await db('td_passes?viewer=is.null&revoked=is.false&event_id=eq.'+eid+'&digest=eq.'+hash(code)+'&select=id','PATCH',{viewer});
  ensure(rows.length===1,'Token salah, sudah dipakai, atau bukan untuk acara ini.',403);return {};
 }
 if(a==='watch'){
  const [ev]=await db('td_events?id=eq.'+eid);
  ensure(ev,'Acara tidak ditemukan.',404);
  await accessFor(ev,viewer);
  if(!viewer)await limit('tamu:'+(isIP(ip)?ip:'unknown'),600);
  const visitorInfo=visitor(req,res,s,old,ip);
  const presence=op=>monitor({...visitorInfo,op,page:'/streaming/'+eid,title:ev.title,event:eid});
  if(ev.state!=='ended')await presence(ev.state==='live'||ev.media?.soon?'watch':'visit');
  const observed=async data=>{
   if(viewer)data.watermark=hash('td:'+eid+':'+viewer).slice(0,8).toUpperCase();
   const playable=data.mode==='partner'||data.mode==='media'||data.mode==='obs'||!!data.video;
   const phase=ev.state==='ended'?'replay':'live';
   if(playable&&(['open','play'].includes(b.usage)||b.seen!==phase)){
    const kind=b.usage==='play'&&data.media?.provider!=='drive'&&data.media?.kind!=='photo'?'play':'open';
    await recordMetric(req,res,ev,viewer,kind)
   }
   return data
  };
  if(ev.state==='ended'){
   const r=await getReplay(eid);
   await presence(r?'watch':'visit');
   if(r?.source?.type==='partner'){
    if(b.partnerPlay===true){
     ensure(b.server==='replay','Pilih Putar replay.',409);
     await limit('replay:'+eid+':'+(viewer||ip),30);
     return exchangeTicket(await partnerRequest('replay/session',{replay_id:r.source.replay_id}))
    }
    const trace=viewer?hash('td:'+eid+':'+viewer).slice(0,8).toUpperCase():null;
    return observed({event:{...publicEvent(ev),state:'replay'},mode:'partner',replay:true,servers:['replay'],primary:null,trace,revision:hash('replay:'+eid+r.updated_at+trace).slice(0,16)})
   }
   if(r&&['drive','youtube'].includes(r.source?.type)){
    const source=replaySource(r.source);
    return observed({event:{...publicEvent(ev),state:'replay'},mode:'media',media:{kind:'embed',replay:true,provider:source.type,embed:replayProvider(source.type,source.url).embed,canDownload:!!source.download}})
   }
   if(r)return observed({event:{...publicEvent(ev),state:'replay'},mode:'media',media:{kind:'video',replay:true,files:[await resolveReplay(r)]}});
   return observed({event:publicEvent(ev),mode:'ended',video:null})
  }
  if(ev.media?.kind==='partner'&&ev.state==='scheduled'){
   return {event:publicEvent(ev),stageRoom:true,mode:ev.media.soon?'soon':'offline'}
  }
  if(ev.state==='live'&&ev.media?.kind==='partner'&&!ev.obs_live){
   const config=partnerConfig(ev.media),extras=backups(ev.media);
   if(b.partnerPlay===true){
    await limit('partner:'+eid+':'+(viewer||ip),30);
    return partnerPlay({...config,servers:config.servers.concat(extras)},String(b.server))
   }
   const primary=config.servers.includes(ev.media.primary)?ev.media.primary:null;
   const trace=viewer?hash('td:'+eid+':'+viewer).slice(0,8).toUpperCase():null;
   return observed({event:publicEvent(ev),mode:'partner',trace,stageRoom:true,primary,servers:config.servers.concat(extras),revision:hash(JSON.stringify([config,primary,trace])).slice(0,16)})
  }
  if(ev.state==='live'&&ev.obs_live){
   const url=liveConfig();
   const ticket=createHmac('sha256',E.TD_LIVE_SECRET).update(eid+':'+(old||'tamu:'+hash(ip+'|'+String(req.headers['user-agent']||'')))).digest('hex');
   return observed({event:publicEvent(ev),mode:'obs',permit:permit('grant',eid,{ticket})});
  }
  if(ev.state==='live'&&ev.media){
   const m=mediaFields(ev.media);
   const files=await Promise.all(m.files.map(async f=>({...f,url:await signed(f.path)})));
   return observed({event:publicEvent(ev),mode:'media',media:{kind:m.kind,files}})
  }
  const mode=ev.state==='ended'?'ended':ev.state==='live'&&ev.youtube_id?(ev.youtube_vod?'manual':await signal(ev.youtube_id)):'offline';
  const online=mode==='manual'||mode==='online';
  return observed({event:publicEvent(ev),mode,vod:!!ev.youtube_vod,video:online?ev.youtube_id:null});
 }
 ensure(false);
}
async function tdOriginalHandler(req,res){
 try{const data=await run(req,res);if(data!==undefined)res.status(200).json(data)}
 catch(e){
  if(req.method==='GET'&&req.query?.action==='download'){
   res.setHeader('Content-Type','text/plain; charset=utf-8');
   return res.status(e.status||503).end(e.status?e.message:'Unduhan gagal. Perbarui halaman lalu coba lagi.')
  }
  res.status(e.status||503).json({error:e.status?e.message:'Layanan belum terhubung. Coba lagi sebentar.'})}
}

import {AsyncLocalStorage as TDStore} from 'node:async_hooks'
const tdStreamDiagnostic=new TDStore()
const tdActions=new Set('admin.profiles admin.membership.list admin.partnerShows admin.stage admin.stats visit login logout register profile.get profile.save me channel download events watch chat.fetch chat.send popup.read admin.list admin.chat.list'.split(' '))
async function tdBoundedFetch(url,opts={}){
 const state=tdStreamDiagnostic.getStore()
 const path=new URL(url).pathname
 const kind=path.startsWith('/auth/')?'auth':path.startsWith('/rest/v1/rpc/td_monitor_v1')?'monitor':path.startsWith('/rest/')?'database':path.startsWith('/storage/')?'storage':path.startsWith('/realtime/')?'broadcast':'external'
 const start=Date.now()
 if(state)state.last=kind
 try{
  const r=await fetch(url,{...opts,signal:opts.signal??AbortSignal.timeout(kind==='auth'?8000:15000)})
  if(state&&(r.status>=500||r.status===429||Date.now()-start>4000))state.issue={kind,status:r.status,ms:Date.now()-start}
  return r
 }catch(e){
  if(state)state.issue={kind,reason:e.name==='TimeoutError'||e.name==='AbortError'?'timeout':'network',ms:Date.now()-start}
  throw e
 }
}
export default async function handler(req,res){
 const a=req.body?.action??req.query?.action
 const state={action:tdActions.has(a)?a:'other',last:'start'}
 return tdStreamDiagnostic.run(state,async()=>{
  const start=Date.now()
  const late=setTimeout(()=>console.warn('[TD-stream] pending',JSON.stringify(state)),12000)
  late.unref?.()
  try{
   await tdOriginalHandler(req,res)
   if(!res.headersSent&&!res.writableEnded&&!res.statusCode?.toString().startsWith('3')&&typeof res.headersSent==='boolean'){
    res.status(503).json({error:'Respons layanan belum tersedia.'})
   }
  }finally{
   clearTimeout(late)
   const ms=Date.now()-start
   if(state.issue||ms>4000||res.statusCode>=500)console.warn('[TD-stream]',JSON.stringify({...state,ms,status:res.statusCode}))
  }
 })
}
