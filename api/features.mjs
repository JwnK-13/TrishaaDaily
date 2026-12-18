import {createHash, randomUUID} from 'node:crypto';
const E=process.env, base=E.SUPABASE_URL?.replace(/\/$/,''), key=E.SUPABASE_SERVICE_ROLE_KEY;
const hash=s=>createHash('sha256').update(s).digest('hex');
const uuid=s=>need(typeof s==='string'&&/^[a-f0-9-]{36}$/i.test(s),'ID acara tidak valid.');
const need=(v,m='Permintaan tidak valid.',s=400)=>{if(!v)throw Object.assign(new Error(m),{status:s})};
const q=encodeURIComponent;
async function db(path,method='GET',body,prefer='return=representation'){
 const r=await fetch(base+'/rest/v1/'+path,{method,headers:{apikey:key,Authorization:'Bearer '+key,'Content-Type':'application/json',Prefer:prefer},body:body===undefined?undefined:JSON.stringify(body),signal:AbortSignal.timeout(9000)});
 const t=await r.text(); let data=null;try{data=t?JSON.parse(t):null}catch{}
 need(r.ok,'Database fitur belum siap. Jalankan SQL tambahan terlebih dahulu.',503);return data;
}
async function admin(req){
 const token=(req.headers.authorization||'').replace(/^Bearer /,'');need(token,'Login admin diperlukan.',403);
 const r=await fetch(base+'/auth/v1/user',{headers:{apikey:key,Authorization:'Bearer '+token}});
 need(r.ok&&(await r.json()).id===E.ADMIN_USER_ID,'Akses khusus pemilik.',403);return true;
}
async function viewer(req){
 const raw=(req.headers.cookie||'').split(/;\s*/).find(x=>x.startsWith('__Host-tdwatch='))?.split('=')[1];
 need(raw&&/^[a-f0-9]{64}$/.test(raw),'Silakan masuk melalui ruang nonton.',401);
 const [s]=await db('td_sessions?digest=eq.'+hash(raw)+'&expires=gt.'+q(new Date().toISOString())+'&select=viewer,td_viewers(username)');
 need(s,'Sesi penonton berakhir. Masuk kembali.',401);return s;
}
async function access(v,event){
 need(/^[a-f0-9-]{36}$/i.test(event),'Acara tidak valid.');
 const [ev]=await db('td_events?id=eq.'+event+'&select=id,free,state');need(ev,'Acara tidak ditemukan.',404);
 if(!ev.free){const [p]=await db('td_passes?event_id=eq.'+event+'&viewer=eq.'+v.viewer+'&revoked=is.false&select=id&limit=1');need(p,'Token akses acara ini tidak aktif.',403)}
 return ev;
}
async function role(event,viewerId){const [r]=await db('td_chat_roles?event_id=eq.'+event+'&viewer_id=eq.'+viewerId+'&select=role,label');return r||{role:'viewer',label:'Penonton'};}
async function run(req){
 need(base&&key&&E.ADMIN_USER_ID,'Konfigurasi server belum lengkap.',503);
 need(req.method==='POST'&&req.headers['x-td']==='1'&&req.headers['content-type']?.startsWith('application/json'),'Permintaan ditolak.',403);
 need(!req.headers.origin||req.headers.origin==='https://'+req.headers.host,'Origin tidak sesuai.',403);
 const b=req.body||{},a=b.action;need(typeof a==='string'&&JSON.stringify(b).length<5000);
 if(a.startsWith('admin.')){
  await admin(req);
  if(a==='admin.chat.list'){
   uuid(b.event);const [rows,roles]=await Promise.all([db('td_chat_messages?event_id=eq.'+b.event+'&select=id,viewer_id,username,body,created_at,deleted&order=created_at.desc&limit=100'),db('td_chat_roles?event_id=eq.'+b.event+'&select=viewer_id,role,label')]);
   const map=new Map(roles.map(x=>[x.viewer_id,x]));return {messages:rows.reverse().map(x=>({...x,...(map.get(x.viewer_id)||{role:'viewer',label:'Penonton'})}))};
  }
  if(a==='admin.chat.delete'){
   uuid(b.event);uuid(b.message);await db('td_chat_messages?id=eq.'+b.message+'&event_id=eq.'+b.event,'PATCH',{deleted:true,body:'Pesan dihapus moderator.'});return {};
  }
  if(a==='admin.chat.mute'){
   uuid(b.event);uuid(b.viewer);need(Number.isInteger(b.minutes)&&b.minutes>=1&&b.minutes<=1440,'Durasi timeout 1–1440 menit.');
   await db('td_chat_mutes','POST',{event_id:b.event,viewer_id:b.viewer,until:new Date(Date.now()+b.minutes*60000).toISOString(),reason:String(b.reason||'Timeout moderator').slice(0,120)},'resolution=merge-duplicates,return=representation');return {};
  }
  if(a==='admin.chat.role'){
   uuid(b.event);uuid(b.viewer);need(['viewer','moderator','owner','custom'].includes(b.role),'Role tidak valid.');
   const label=b.role==='moderator'?'Moderator':b.role==='viewer'?'Penonton':String(b.label||'').trim();
   need(label.length>0&&label.length<=24,'Nama role 1–24 karakter.');
   await db('td_chat_roles','POST',{event_id:b.event,viewer_id:b.viewer,role:b.role,label},'resolution=merge-duplicates,return=representation');return {};
  }
  if(a==='admin.bulletin.configure'){
   need(typeof b.id==='string'&&b.id.length<80);need(typeof b.enabled==='boolean');
   const green=String(b.green||'').trim(),red=String(b.red||'').trim();
   need(!b.enabled||(green.length>0&&red.length>0&&green.length<=32&&red.length<=32),'Isi kedua label tombol (maksimal 32 karakter).');
   await db('td_site_bulletins?id=eq.'+q(b.id),'PATCH',{buttons_enabled:b.enabled,button_green_label:green,button_red_label:red});return {};
  }
  if(a==='admin.bulletin.summary'){
   const votes=await db('td_bulletin_votes?bulletin_id=eq.'+q(String(b.id))+'&select=choice');
   return {green:votes.filter(x=>x.choice==='green').length,red:votes.filter(x=>x.choice==='red').length,total:votes.length};
  }
  need(false);
 }
 if(a==='bulletin.buttons'){
  const rows=await db('td_site_bulletins?id=eq.'+q(String(b.id))+'&select=id,buttons_enabled,button_green_label,button_red_label');
  return rows[0]||{buttons_enabled:false};
 }
 if(a==='bulletin.summary.public'){
  const votes=await db('td_bulletin_votes?bulletin_id=eq.'+q(String(b.id))+'&select=choice');return {green:votes.filter(x=>x.choice==='green').length,red:votes.filter(x=>x.choice==='red').length,total:votes.length};
 }
 if(a==='bulletin.vote'){
  const v=await viewer(req);need(['green','red'].includes(b.choice),'Pilihan tidak valid.');
  const rows=await db('td_site_bulletins?id=eq.'+q(String(b.id))+'&select=id,buttons_enabled,starts_at,minutes,cancelled');const row=rows[0];
  need(row?.buttons_enabled&&!row.cancelled&&Date.now()>=Date.parse(row.starts_at)&&Date.now()<Date.parse(row.starts_at)+row.minutes*60000,'Pengumuman sudah tidak menerima pilihan.',410);
  await db('td_bulletin_votes','POST',{bulletin_id:String(b.id),viewer_id:v.viewer,choice:b.choice},'resolution=ignore-duplicates,return=minimal');return {ok:true};
 }
 const v=await viewer(req);const ev=await access(v,b.event);const r=await role(b.event,v.viewer);
 if(a==='chat.list'){
  const rows=await db('td_chat_messages?event_id=eq.'+b.event+'&deleted=is.false&select=id,username,body,created_at,viewer_id&order=created_at.desc&limit=80');
  const roles=await db('td_chat_roles?event_id=eq.'+b.event+'&select=viewer_id,role,label');const map=new Map(roles.map(x=>[x.viewer_id,x]));
  return {messages:rows.reverse().map(x=>({...x,role:map.get(x.viewer_id)?.role||'viewer',label:map.get(x.viewer_id)?.label||'Penonton'})),self:{viewer:v.viewer,role:r.role,label:r.label}};
 }
 if(a==='chat.send'){
  need(typeof b.body==='string'&&b.body.trim().length>0&&b.body.trim().length<=500,'Pesan maksimal 500 karakter.');
  const [mute]=await db('td_chat_mutes?event_id=eq.'+b.event+'&viewer_id=eq.'+v.viewer+'&until=gt.'+q(new Date().toISOString())+'&select=until');need(!mute,'Kamu sedang timeout sampai '+new Date(mute?.until||Date.now()).toLocaleTimeString('id-ID')+'.',429);
  await db('td_chat_messages','POST',{id:randomUUID(),event_id:b.event,viewer_id:v.viewer,username:v.td_viewers.username,body:b.body.trim()});return {ok:true};
 }
 need(false);
}
export default async function handler(req,res){res.setHeader('Cache-Control','no-store');try{res.status(200).json(await run(req))}catch(e){res.status(e.status||503).json({error:e.status?e.message:'Layanan fitur belum terhubung.'})}}
