import {randomBytes,createHash,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';
import {isIP} from 'node:net';
const E=process.env, base=E.SUPABASE_URL?.replace(/\/$/,''),key=E.SUPABASE_SERVICE_ROLE_KEY;
const rand=n=>randomBytes(n).toString('hex'),hash=v=>createHash('sha256').update(v).digest('hex');
const iso=(s=0)=>new Date(Date.now()+s*1000).toISOString(),enc=encodeURIComponent;
const ensure=(cond,msg='Permintaan tidak valid.',status=400)=>{if(!cond)throw Object.assign(new Error(msg),{status})};
const id=x=>{ensure(typeof x==='string'&&/^[a-f0-9-]{36}$/.test(x));return x};
const svc=()=>({apikey:key,...(key.startsWith('eyJ')?{Authorization:'Bearer '+key}:{})});
async function db(path,method='GET',body,prefer='return=representation'){
 const r=await fetch(base+'/rest/v1/'+path,{method,headers:{...svc(),'Content-Type':'application/json',Prefer:prefer},body:JSON.stringify(body),signal:AbortSignal.timeout(9000)});
 ensure(r.status!==409,'Username atau Live Input sudah dipakai.',409);
 ensure(r.ok,'Database streaming belum siap. Periksa SQL dan konfigurasi server.',503);
 return r.status===204?null:r.json();
}
async function admin(req){
 const auth=req.headers.authorization||'';
 ensure(E.ADMIN_USER_ID&&/^Bearer [\w.-]+$/.test(auth),'Login admin diperlukan.',403);
 const r=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:auth}});
 ensure(r.ok&&(await r.json()).id===E.ADMIN_USER_ID,'Akses khusus pemilik.',403);
}
async function cf(path,body){
 ensure(/^[a-f0-9]{32}$/i.test(E.CF_ACCOUNT_ID||'')&&E.CF_STREAM_TOKEN,'Atur akses Cloudflare Stream di Vercel.',503);
 const r=await fetch('https://api.cloudflare.com/client/v4/accounts/'+E.CF_ACCOUNT_ID+'/stream/'+path,{
 method:body?'POST':'GET',headers:{Authorization:'Bearer '+E.CF_STREAM_TOKEN,'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8500)});
 const data=await r.json();
 ensure(r.ok&&data.success&&data.result,'Cloudflare belum siap. Periksa Live Input dan izin API.',502);
 return data.result;
}
async function secureInput(uid){
 ensure(typeof uid==='string'&&/^[a-f0-9]{32}$/.test(uid),'Live Input UID harus 32 karakter heksadesimal.');
 const input=await cf('live_inputs/'+uid);
 ensure(input.recording?.requireSignedURLs===true&&input.recording.mode==='automatic','Aktifkan Require Signed URLs dan perekaman otomatis untuk Live Input ini.');
}
const sessName='__Host-tdwatch';
function cookie(res,v,age=31536000){res.setHeader('Set-Cookie',sessName+'='+v+'; Path=/; Max-Age='+age+'; Secure; HttpOnly; SameSite=Lax')}
async function derive(p,s){return promisify(scrypt)(p,s,32,{N:32768,r:8,p:3,maxmem:67108864})}
async function run(req,res){
 res.setHeader('Cache-Control','private, no-store');
 ensure(base&&key,'Streaming belum diaktifkan di Vercel.',503);
 if(req.method==='GET'&&req.query.action==='channel'){
  const [x]=await db('td_settings?id=eq.1&select=channel');
  return {url:x?.channel||''};
 }
 ensure(req.method==='POST'&&req.headers['content-type']?.startsWith('application/json')&&req.headers['x-td']==='1','Permintaan ditolak.',403);
 ensure(!req.headers.origin||req.headers.origin==='https://'+req.headers.host,'Origin tidak sesuai.',403);
 const b=req.body||{},a=b.action;
 ensure(typeof a==='string'&&JSON.stringify(b).length<4096);
 const ip=String(req.headers['x-vercel-forwarded-for']||req.headers['x-real-ip']||req.socket?.remoteAddress||'').split(',')[0].trim();
 const limit=async (k,n)=>ensure(await db('rpc/td_limit','POST',{k:hash(k),lim:n}),'Terlalu banyak percobaan. Coba lagi dalam 10 menit.',429);
 if(a.startsWith('admin.')){
  await admin(req);
  if(a==='admin.list')return {events:await db('td_events?order=starts.desc&limit=200'),channel:(await db('td_settings?id=eq.1'))[0]?.channel||''};
  if(a==='admin.channel'){
   ensure(/^https:\/\/whatsapp\.com\/channel\/[a-zA-Z0-9_-]{8,100}$/.test(b.url),'Gunakan tautan undangan saluran WhatsApp.');
   await db('td_settings','POST',{id:1,channel:b.url},'resolution=merge-duplicates,return=representation');return {};
  }
  if(a==='admin.create'){
   ensure(typeof b.title==='string'&&b.title.trim().length>=2&&b.title.length<=100&&Number.isFinite(Date.parse(b.starts)),'Isi judul dan waktu acara.');
   if(b.input)await secureInput(b.input);
   return {event:(await db('td_events','POST',{title:b.title.trim(),starts:new Date(b.starts).toISOString(),input_id:b.input||null}))[0]};
  }
  if(a==='admin.revoke'){await db('td_passes?id=eq.'+id(b.pass),'PATCH',{revoked:true});return {}}
  const eid=id(b.event),[ev]=await db('td_events?id=eq.'+eid);
  ensure(ev,'Acara tidak ditemukan.',404);
  if(a==='admin.connect'){
   ensure(!ev.input_id&&ev.state==='scheduled','Hanya acara terjadwal tanpa input yang bisa dihubungkan.');
   await secureInput(b.input);
   const rows=await db('td_events?id=eq.'+eid+'&input_id=is.null&state=eq.scheduled','PATCH',{input_id:b.input});
   ensure(rows.length===1,'Muat ulang daftar acara.');return {};
  }
  if(a==='admin.state'){
   ensure(['live','scheduled','ended'].includes(b.state));
   if(b.state==='live'){ensure(ev.input_id,'Hubungkan Live Input terlebih dulu.');await secureInput(ev.input_id)}
   await db('td_events?id=eq.'+eid,'PATCH',{state:b.state});return {};
  }
  if(a==='admin.issue'){
   ensure(Number.isInteger(b.count)&&b.count>=1&&b.count<=100&&ev.state!=='ended','Buat 1–100 token per batch sebelum acara selesai.');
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
 const raw=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith(sessName+'='))?.split('=')[1];
 const old=raw&&/^[a-f0-9]{64}$/.test(raw)?hash(raw):null;
 if(a==='logout'){if(old)await db('td_sessions?digest=eq.'+old,'DELETE');cookie(res,'',0);return {}}
 if(['login','register'].includes(a)){
  const username=String(b.username||'').trim().toLowerCase(),pw=b.password;
  ensure(/^[a-z0-9_]{3,24}$/.test(username)&&typeof pw==='string'&&pw.length>=8&&pw.length<=128,'Username 3–24 huruf, angka atau _. Password 8–128 karakter.');
  await limit('ip:'+a+':'+(isIP(ip)?ip:'unknown'),a==='register'?8:40);
  if(a==='login')await limit('user:'+username,12);
  let viewer;
  if(a==='register'){
   const salt=rand(16),secret=salt+':'+(await derive(pw,salt)).toString('hex');
   viewer=(await db('td_viewers?select=id','POST',{username,secret}))[0].id;
  }else{
   const [row]=await db('td_viewers?username=eq.'+username+'&select=id,secret');
   const [salt,saved]=(row?.secret||rand(16)+':'+rand(32)).split(':');
   ensure(timingSafeEqual(await derive(pw,salt),Buffer.from(saved,'hex'))&&row,'Username atau password salah.',401);
   viewer=row.id;
  }
  const session=rand(32);
  await db('td_sessions','POST',{viewer,digest:hash(session),expires:iso(31536000)});
  if(old)await db('td_sessions?digest=eq.'+old,'DELETE');
  cookie(res,session);return {username};
 }
 const [s]=old?await db('td_sessions?digest=eq.'+old+'&expires=gt.'+enc(iso())+'&select=viewer,td_viewers(username)'):[];
 if(!s&&a==='list')return {username:null};
 ensure(s,'Silakan masuk lagi.',401);
 const viewer=s.viewer;
 if(a==='list'){
  const [events,access]=await Promise.all([db('td_events?state=neq.ended&select=id,title,starts,state&order=starts.asc'),db('td_passes?viewer=eq.'+viewer+'&revoked=is.false&select=event_id')]);
  return {username:s.td_viewers.username,events:events.map(e=>({...e,open:access.some(t=>t.event_id===e.id)}))};
 }
 const eid=id(b.event);
 if(a==='redeem'){
  await limit('redeem:'+viewer,25);
  const code=String(b.code||'').trim().toUpperCase();
  ensure(/^([A-F0-9]{8}-){3}[A-F0-9]{8}$/.test(code),'Periksa format token.');
  const [ev]=await db('td_events?id=eq.'+eid+'&state=neq.ended&select=id');
  ensure(ev,'Acara telah selesai.');
  const rows=await db('td_passes?viewer=is.null&revoked=is.false&event_id=eq.'+eid+'&digest=eq.'+hash(code)+'&select=id','PATCH',{viewer});
  ensure(rows.length===1,'Token salah, sudah dipakai, atau bukan untuk acara ini.',403);return {};
 }
 if(a==='watch'){
  const [pass]=await db('td_passes?event_id=eq.'+eid+'&viewer=eq.'+viewer+'&revoked=is.false&select=id&limit=1');
  ensure(pass,'Akses acara ini tidak aktif.',403);
  const [ev]=await db('td_events?id=eq.'+eid+'&state=eq.live');
  ensure(ev,'Siaran belum dimulai atau sudah selesai.',409);
  const host=E.CF_STREAM_HOST||'';
  ensure(/^customer-[a-z0-9]+\.cloudflarestream\.com$/.test(host),'Periksa CF_STREAM_HOST.',503);
  const r=await fetch('https://'+host+'/'+ev.input_id+'/lifecycle',{headers:{Authorization:'Bearer '+E.CF_STREAM_TOKEN},signal:AbortSignal.timeout(6000)});
  const info=r.ok?await r.json():null;
  ensure(info?.live&&/^[a-f0-9]{32}$/.test(info.videoUID),'Menunggu sinyal OBS. Coba lagi sebentar.',409);
  const video=await cf(info.videoUID);
  ensure(video.requireSignedURLs===true,'Video belum dilindungi. Hubungi admin.',403);
  const signed=await cf(info.videoUID+'/token',{exp:Math.floor(Date.now()/1000)+1800});
  ensure(signed.token,'Gagal membuat tiket pemutaran.',502);
  return {url:'https://'+host+'/'+signed.token+'/iframe?autoplay=true'};
 }
 ensure(false);
}
export default async function handler(req,res){
 try{const data=await run(req,res);res.status(200).json(data)}
 catch(e){res.status(e.status||503).json({error:e.status?e.message:'Layanan belum terhubung. Coba lagi sebentar.'})}
}
