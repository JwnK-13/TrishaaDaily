const $=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],msg=t=>$('#msg').textContent=t;
const el=(tag,text,cls='')=>{const x=document.createElement(tag);x.className=cls;x.textContent=text;return x};
const btn=(text,fn,cls='')=>{const b=el('button',text,cls);b.onclick=()=>task(fn,b);return b};
const unwrap=async op=>{const {data,error}=await op;if(error)throw error;return data};
async function task(fn,b){msg('');if(b)b.disabled=true;try{await fn()}catch(e){msg(e.message||'Coba lagi.')}finally{if(b)b.disabled=false}}
function submit(selector,fn){$(selector).onsubmit=e=>{e.preventDefault();const f=e.target;task(()=>fn(Object.fromEntries(new FormData(f)),f),e.submitter)}}
let sb,events=[],offset=0,revision=0;
async function api(action,body={}){
 const {session}=await unwrap(sb.auth.getSession());if(!session)throw Error('Silakan masuk kembali.');
 const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({...body,action:'admin.'+action})});
 const data=await r.json().catch(()=>({error:'Cek API streaming di Vercel.'}));if(!r.ok||data.error)throw Error(data.error||'Coba lagi.');return data
}
window.tdAdminApi=api;
let profileSeq=0;
async function listProfiles(offset,q=$('#findProfile input').value.trim()){
 const seq=++profileSeq,box=$('#profileRows');box.textContent='Mencari profil…';
 const {items,more}=await api('profiles',{q,offset});if(seq!==profileSeq)return;
 box.textContent=items.length?'':'Profil tidak ditemukan.';
 for(const v of items){
  const row=el('div','','row'),info=el('div');row.style.cssText='display:flex;flex-wrap:wrap;gap:14px;padding:14px;border:1px solid #ddc6d655;border-radius:16px;align-items:center';
  if(v.td_photo){const pic=el('img');pic.src=v.td_photo;pic.width=pic.height=56;pic.alt='';pic.style.borderRadius='50%';row.append(pic)}
  info.style.cssText='flex:1;min-width:160px;overflow-wrap:anywhere';
  info.append(el('strong','@'+v.username),el('div',v.td_email||'Belum mengisi email'),el('small','Oshi · '+(v.td_oshi||'—')));
  const copy=btn('UID · '+v.td_uid,async()=>{await navigator.clipboard.writeText(v.td_uid);msg('UID disalin.')},'soft');
  copy.style.cssText='white-space:normal;overflow-wrap:anywhere;max-width:100%;font-size:12px';
  row.append(info,copy);box.append(row)
 }
 $('#prevProfiles').disabled=!offset;$('#nextProfiles').disabled=!more;
 $('#prevProfiles').onclick=()=>task(()=>listProfiles(offset-12,q));$('#nextProfiles').onclick=()=>task(()=>listProfiles(offset+12,q))
}
$('#findProfile').onsubmit=e=>{e.preventDefault();task(()=>listProfiles(0))};
const membershipDate=v=>v?new Date(v).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short'}):'—';
async function listMemberships(q=$('#membershipSearch input').value.trim()){
 const box=$('#membershipRows');box.textContent='Memuat membership…';
 const {items}=await api('membership.list',{q});box.replaceChildren();
 if(!items.length){box.textContent='Belum ada data membership yang cocok.';return}
 for(const item of items){
  const row=el('article','','membership-row'),who=el('div','','who'),actions=el('div','','actions');
  const user=item.user,active=item.currentlyActive;
  who.append(el('strong','@'+user.username),el('small',user.td_email||'Email belum diisi'),el('small','UID · '+user.td_uid),el('small','Mulai · '+membershipDate(item.starts_at)),el('small','Berakhir · '+membershipDate(item.expires_at)));
  const state=el('span','member-state'+(active?'':' off'),active?'MEMBERSHIP AKTIF':item.active?'KEDALUWARSA':'DICABUT');
  const extend=btn(active?'Perpanjang':'Aktifkan lagi',async()=>{
   $('#membershipForm').elements.target.value=user.username;
   $('#membershipForm').scrollIntoView({behavior:'smooth',block:'center'});
   $('#membershipForm').elements.days.focus();
  },'soft');
  actions.append(extend);
  if(active)actions.append(btn('Cabut membership',async()=>{
   if(!confirm('Cabut membership @'+user.username+'? Akses token/replay mereka akan kembali mengikuti tiket biasa.'))return;
   await api('membership.revoke',{viewer:item.viewer});$('#membershipStatus').textContent='Membership @'+user.username+' berhasil dicabut.';await listMemberships();
  },'danger'));
  row.append(who,state,actions);box.append(row);
 }
}
$('#membershipForm').onsubmit=e=>{
 e.preventDefault();const f=e.target;
 task(async()=>{
  const d=Object.fromEntries(new FormData(f));
  const result=await api('membership.activate',d);
  const until=membershipDate(result.membership.expires_at);
  $('#membershipStatus').textContent=(result.extended?'Membership diperpanjang.':'Membership berhasil diaktifkan.')+' @'+result.user.username+' aktif sampai '+until+'.';
  f.elements.target.value='';
  await listMemberships();
 },e.submitter)
};
$('#membershipSearch').onsubmit=e=>{e.preventDefault();task(()=>listMemberships())};
$('#membershipRefresh').onclick=()=>task(()=>listMemberships());
async function tab(t){
 if(rpBusy){msg('Tunggu sampai unggahan replay selesai.');return}
 if(t!=='live')rpClear();

 for(const b of all('[data-tab]')){const on=b.dataset.tab===t;b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));$('#'+b.dataset.tab).hidden=!on}
 if(t==='profiles')await listProfiles(0);else if(t==='memberships')await listMemberships();else if(t==='gallery')await photos();
 else if(t==='popupAdmin')await window.tdPopupAdmin();
 else if(t==='feedbackAdmin')await window.tdFeedbackAdmin();
 else if(t==='replay')await replays();
 else if(t==='schedule')await tdLoad();
 else if(t==='tdNews')await loadNews();
 else await adminList(t==='live')
}
all('[data-tab]').forEach(b=>b.onclick=()=>task(()=>tab(b.dataset.tab)));
async function start(){
 const {session}=await unwrap(sb.auth.getSession());if(!session)return;
 if(new URLSearchParams(location.search).get('monitor')==='1'){
  const previous=Number(sessionStorage.getItem('td-monitor-nav')||0);
  if(Date.now()-previous<2500){history.replaceState(null,'','/admin');throw Error('Izinkan cookie untuk membuka monitor. Muat ulang halaman admin.')}
  const response=await fetch('/api/monitor',{method:'POST',headers:{'X-TD':'1',Authorization:'Bearer '+session.access_token},cache:'no-store'});
  if(!response.ok){history.replaceState(null,'','/admin');throw Error(response.status===403?'Monitor khusus pemilik. Masuk dengan akun admin.':'Gagal memeriksa akses monitor. Coba lagi.')}
  sessionStorage.setItem('td-monitor-nav',String(Date.now()));
  location.replace('/monitor');return
 }
 $('#signin').hidden=true;$('#app').hidden=false;await tab('gallery')
}
submit('#signin',async(d,f)=>{await unwrap(sb.auth.signInWithPassword(d));f.reset();await start()});
$('#logout').onclick=()=>task(async()=>{await unwrap(sb.auth.signOut({scope:'local'}));location.reload()});
submit('#upload',async(_,f)=>{
 const files=[...f.elements.photos.files];
 for(const [i,file] of files.entries()){
  msg('Mengunggah '+(i+1)+' dari '+files.length+'…');
  const path=crypto.randomUUID()+'_'+file.name.replace(/[^\w.]/g,'_');
  await unwrap(sb.storage.from('photos').upload(path,file));
  try{await unwrap(sb.from('photos').insert({url:sb.storage.from('photos').getPublicUrl(path).data.publicUrl,path}))}
  catch(e){await sb.storage.from('photos').remove([path]);throw e}
 }
 f.reset();await photos();msg('Foto tersimpan.')
});
async function tdSocial(){
 const box=$('#tdSocialList');box.textContent='Memuat foto…';
 try {
  const rows=await unwrap(sb.from('td_home_social').select('*').order('posted_at',{ascending:false}).order('position_no').limit(30));
  box.textContent=rows.length?'':'Belum ada foto otomatis. Home memakai foto galeri.';
  for(const row of rows){
   const item=el('article',''),img=new Image();
   img.src=sb.storage.from('td-home-social').getPublicUrl(row.object_path).data.publicUrl;
   img.alt=row.platform;img.loading='lazy';
   const go=el('a',row.platform+' ↗');
   if(/^https:\/\/(x\.com|www\.instagram\.com|www\.tiktok\.com)\//.test(row.source_url)){
    go.href=row.source_url;go.target='_blank';go.rel='noopener noreferrer'
   }
   const toggle=btn(row.hidden?'Tampilkan':'Sembunyikan',async()=>{
    await unwrap(sb.from('td_home_social').update({hidden:!row.hidden}).eq('photo_id',row.photo_id).select('photo_id').single());
    await tdSocial()
   },'soft');
   item.append(img,go,el('small',tdFmt(row.posted_at)),toggle);
   if(row.hidden)img.style.opacity='.45';
   box.append(item)
  }
 }catch(e){box.textContent='Cek 01-home-fix.sql dan akses foto otomatis. '+e.message}
}
$('#tdSocialRefresh').onclick=()=>task(tdSocial);
async function photos(){
 void tdSocial();
 const rows=await unwrap(sb.from('photos').select('*').order('created_at',{ascending:false}));
 $('#photoCount').textContent='Galeri · '+rows.length+' foto';$('#photos').replaceChildren();
 for(const p of rows){
  const card=el('div','','photo'),img=new Image();img.src=p.url;img.loading='lazy';img.alt='Foto galeri';
  const check=el('input','');check.type='checkbox';check.checked=!!p.featured;
  check.onchange=()=>task(async()=>{try{await unwrap(sb.from('photos').update({featured:check.checked}).eq('id',p.id))}catch(e){check.checked=!check.checked;throw e}},check);
  const label=el('label','Pin');label.prepend(check);
  const row=el('div','','spread');row.append(label,btn('Hapus',async()=>{
   if(!confirm('Hapus foto ini dari galeri dan penyimpanan?'))return;
   if(p.path)await unwrap(sb.storage.from('photos').remove([p.path]));
   await unwrap(sb.from('photos').delete().eq('id',p.id));await photos()
  },'danger'));card.append(img,row);$('#photos').append(card)
 }
}
submit('#addReplay',async(d,f)=>{if(!/^https:\/\//.test(d.url))throw Error('Gunakan tautan HTTPS.');await unwrap(sb.from('replays').insert(d));f.reset();await replays();msg('Replay ditambahkan.')});
async function replays(){
 const rows=await unwrap(sb.from('replays').select('*').order('created_at',{ascending:false}));
 const box=$('#replays');box.textContent=rows.length?'':'Belum ada replay.';
 for(const r of rows){
  const row=el('div','','line spread'),info=el('div','');info.append(el('strong',r.title),el('p',[r.platform,r.date_text].filter(Boolean).join(' · ')));
  row.append(info,btn('Hapus',async()=>{if(confirm('Hapus replay ini?')){await unwrap(sb.from('replays').delete().eq('id',r.id));await replays()}},'danger'));box.append(row)
 }
}
const pick=$('#pick'),selected=()=>events.find(e=>e.id===pick.value),labels={live:'Live',scheduled:'Terjadwal',ended:'Selesai'};
async function adminList(show=true,chosen=pick.value){
 const data=await api('list');events=data.events;$('#channel').elements.url.value=data.channel;
 pick.replaceChildren(...events.map(e=>new Option('['+(e.replayActive?'Replay':labels[e.state])+'] '+e.title+' · '+new Date(e.starts).toLocaleString('id-ID'),e.id)));
 if(!events.length)pick.append(new Option('Belum ada acara',''));
 if(events.some(e=>e.id===chosen))pick.value=chosen;
 if(show)await select()
}
submit('#channel',async d=>{await api('channel',{url:d.url.trim()});msg('Tautan saluran tersimpan.')});
const editor=$('#create'),field=k=>editor.elements.namedItem(k),pic=$('#samplePhoto');
let editId=null,cover=null,ratio=null,imageBlob=null,previewURL='',version=0;
function localDate(iso){
 const d=new Date(iso);return new Date(d.getTime()-d.getTimezoneOffset()*60000).toISOString().slice(0,16)
}
function preview(url,aspect){
 if(previewURL)URL.revokeObjectURL(previewURL);
 previewURL=url?.startsWith('blob:')?url:'';
 pic.hidden=!url;$('#sample').hidden=!!url;$('#removePhoto').hidden=!url;
 if(url)pic.src=url;else pic.removeAttribute('src');
 $('#dimensions').textContent=!url?'JPG, PNG, atau WebP sampai 12 MB. Poster bersifat publik.':
 aspect<1?'Potret · Kartu vertikal dengan info di bawah foto.':aspect>1?'Lanskap · Kartu lebar dengan info di bawah foto.':'Persegi · Kartu dengan sisi yang sama.';
}
let savedMedia=null,assetURL='';
const source=field('source'),asset=field('asset');
const partnerNumbers=['1','2','3'];
function partnerDetails(){
 $('#partnerDetails').hidden=!$('#ps1').checked;
}
$('#ps1').onchange=partnerDetails;
$('#partnerList').onchange=e=>{$('#partnerSlug').value=e.target.value};
$('#fetchShows').onclick=async function(){
 const list=$('#partnerList'),notice=$('#partnerNotice');
 this.disabled=true;list.hidden=true;notice.textContent='Menghubungi partner…';
 try{
  const {shows}=await api('partnerShows');
  list.replaceChildren(new Option('Pilih show…',''));
  for(const x of shows)list.add(new Option([x.title,x.date,x.slug].filter(Boolean).join(' · '),x.slug));
  list.hidden=!shows.length;
  notice.textContent=shows.length?'Pilih show sesuai jadwal.':'Daftar kosong. Cek slug di Playground.';
 }catch(e){notice.textContent=e.message}finally{this.disabled=false}
};
function renderSource(){
 const type=source.value,video=type==='video',local=video||type==='photo';
 $('#archiveHint').hidden=type!=='archive';
 $('#saveEvent').textContent=type==='archive'?'Buat arsip':editId?'Simpan perubahan':'Buat acara';
 $('#partnerBox').hidden=type!=='partner';partnerDetails();
 $('#obsHint').hidden=type!=='obs';$('#linksBox').hidden=local||type==='obs'||type==='partner'||type==='archive';$('#filesBox').hidden=!local;
 field('youtube').disabled=local||type==='obs'||type==='partner'||type==='archive';asset.disabled=!local;
 asset.multiple=video;asset.accept=video?'video/mp4':'image/jpeg,image/png,image/webp';
 $('#fileHint').textContent=video?'Pilih 1–5 MP4 sekaligus, maks. 50 MB per file. Gunakan video yang sama dengan resolusi berbeda. MP4 H.264 + AAC disarankan.':'Pilih satu JPG, PNG atau WebP, maks. 50 MB.';
 $('#existing').textContent=local&&savedMedia?.kind===type?'Tersimpan · '+savedMedia.files.map(f=>f.h?f.h+'p':'Foto').join(' / ')+'. Kosongkan untuk mempertahankan file. Pilihan baru mengganti semua versi.':'';
 asset.required=local&&savedMedia?.kind!==type;
 asset.value='';showAsset()
}
function showAsset(){
 const box=$('#assetPreview');box.replaceChildren();box.hidden=true;
 if(assetURL)URL.revokeObjectURL(assetURL);
 const file=asset.files[0];if(!file)return;
 const node=el(source.value==='video'?'video':'img','');
 node.controls=true;node.playsInline=true;node.style.cssText='display:block;width:100%;height:190px;object-fit:contain';
 node.src=assetURL=URL.createObjectURL(file);box.append(node);box.hidden=false
}
source.onchange=renderSource;asset.onchange=showAsset;renderSource();
async function inspectFile(file,kind){
 const ext=({'image/jpeg':'jpg','image/png':'png','image/webp':'webp','video/mp4':'mp4'})[file.type];
 if(!ext||(ext==='mp4')!==(kind==='video')||!file.size||file.size>50000000)throw Error('Cek format dan ukuran '+file.name+' (maks. 50 MB).');
 const node=el(kind==='video'?'video':'img',''),url=URL.createObjectURL(file);
 try{
  await new Promise((resolve,reject)=>{
   const fail=()=>{clearTimeout(timer);reject(Error('Tidak dapat membuka '+file.name))};
   const timer=setTimeout(fail,15000);
   node.preload='metadata';node.onloadedmetadata=node.onload=()=>{clearTimeout(timer);resolve()};
   node.onerror=fail;node.src=url
  });
  if(kind==='video'&&(!node.videoHeight||!Number.isFinite(node.duration)))throw Error('MP4 tidak dapat dibaca.');
  return {file,ext,h:node.videoHeight?Math.min(node.videoHeight,node.videoWidth):0,duration:node.duration}
 }finally{URL.revokeObjectURL(url)}
}
async function uploadMedia(kind,files){
 if(!['photo','video'].includes(kind))return null;
 if(!files.length&&savedMedia?.kind===kind)return savedMedia;
 if(!files.length||files.length>(kind==='photo'?1:5))throw Error('Periksa jumlah file.');
 const inputs=await Promise.all(files.map(f=>inspectFile(f,kind)));
 if(new Set(inputs.map(x=>x.h)).size!==inputs.length||inputs.some(x=>Math.abs(x.duration-inputs[0].duration)>1))throw Error('Gunakan resolusi berbeda dengan durasi sama.');
 const media={kind,files:[]};
 for(const {file,ext,h} of inputs.sort((a,b)=>b.h-a.h)){
  msg('Mengunggah '+file.name+'…');
  const {path,token}=await api('upload',{ext});
  await unwrap(sb.storage.from('td-card-v1').uploadToSignedUrl(path,token,file,{contentType:file.type,cacheControl:'0'}));
  media.files.push({path,h})
 }
 return media
}
function loadForm(ev){
 $('#archiveOption').disabled=$('#archiveOption').hidden=!!ev;
 version++;editor.reset();savedMedia=ev?.media||null;
 for(const n of partnerNumbers)$('#ps'+n).checked=(savedMedia?.servers||['1']).includes(n);
 $('#partnerSlug').value=savedMedia?.slug||'';$('#partnerList').value='';
 source.value=ev?.obs_live?"obs":savedMedia?.kind||(ev?.youtube_vod?'vod':'live');renderSource();editId=ev?.id||null;cover=ev?.cover_path||null;ratio=ev?.cover_ratio||null;imageBlob=null;
 field('title').value=ev?.title||'';field('starts').value=ev?localDate(ev.starts):'';
 field('youtube').value=ev?.youtube_id?'https://youtu.be/'+ev.youtube_id:'';
 field('description').value=ev?.description||'';field('free').checked=!!ev?.free;
 $('#formTitle').textContent=ev?'Edit acara':'Buat acara';$('#saveEvent').textContent=ev?'Simpan perubahan':'Buat acara';
 $('#saveEvent').disabled=false;$('#cancelEdit').hidden=!ev;
 preview(cover?sb.storage.from('photos').getPublicUrl(cover).data.publicUrl:'',ratio);
}
$('#editEvent').onclick=()=>{loadForm(selected());$('#editor').scrollIntoView({block:'start',behavior:'smooth'})};
$('#cancelEdit').onclick=()=>loadForm();
$('#removePhoto').onclick=()=>{version++;cover=ratio=imageBlob=null;field('poster').value='';preview('');$('#saveEvent').disabled=false};
$('#poster').onchange=()=>task(async()=>{
 const f=field('poster').files[0];if(!f)return;
 const active=++version;$('#saveEvent').disabled=true;
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>12*1024*1024)throw Error('Pilih JPG, PNG, atau WebP maksimal 12 MB.');
  const bitmap=await createImageBitmap(f,{imageOrientation:'from-image'});
  const scale=Math.min(1,1920/Math.max(bitmap.width,bitmap.height)),c=document.createElement('canvas');
  c.width=Math.max(1,Math.round(bitmap.width*scale));c.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=c.getContext('2d');ctx.fillStyle='#fff8fb';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(bitmap,0,0,c.width,c.height);bitmap.close();
  const result=await new Promise(resolve=>c.toBlob(resolve,'image/jpeg',0.91));
  if(active!==version)return;
  if(!result||Math.max(c.width/c.height,c.height/c.width)>10)throw Error('Ukuran poster tidak didukung.');
  ratio=c.width/c.height;imageBlob=result;preview(URL.createObjectURL(result),ratio)
 }catch(e){if(active===version)field('poster').value='';throw e}
 finally{if(active===version)$('#saveEvent').disabled=false}
});
submit('#create',async d=>{
 const event=editId,blob=imageBlob,aspect=ratio;
 const data={event,free:field('free').checked,title:d.title,description:d.description,youtube:d.youtube,starts:new Date(d.starts).toISOString(),cover,ratio:aspect};
 const kind=source.value,files=[...asset.files];data.vod=kind==="vod";data.obs=kind==="obs";
 const lock=[source,asset,pick,$('#cancelEdit'),$('#editEvent'),$('#removePhoto'),$('#poster')];lock.forEach(x=>x.disabled=true);
 try{
  data.media=kind==='partner'?{kind,servers:partnerNumbers.filter(n=>$('#ps'+n).checked),slug:$('#partnerSlug').value.trim()}:await uploadMedia(kind,files);
  if(blob){
   const name='stream-covers/'+crypto.randomUUID()+'.jpg';
   msg('Mengunggah poster…');
   await unwrap(sb.storage.from('photos').upload(name,blob,{contentType:'image/jpeg',cacheControl:'3600'}));
   cover=data.cover=name;imageBlob=null
  }
  const archive=!event&&kind==='archive';
  if(archive&&events.some(e=>e.title.trim().toLowerCase()===data.title.trim().toLowerCase()&&Math.abs(Date.parse(e.starts)-Date.parse(data.starts))<60000))throw Error('Show ini sudah ada. Pilih acara lama di daftar untuk mempertahankan tiketnya.');
  const result=await api(event?'edit':archive?'archive':'create',data);
  loadForm();await adminList(true,result.event.id);msg(archive?'Arsip tersimpan. Pilih Buat replay, isi sumber rekaman, lalu Simpan replay.':event?'Perubahan disimpan. Token lama tetap berlaku.':'Acara dibuat. Pilih jumlah token di bawah.');
  $(archive?'#rpBox':'#pick').scrollIntoView({block:'center'})
 }finally{lock.forEach(x=>x.disabled=false);asset.disabled=!["video","photo"].includes(source.value)}
});
function ticketMessage(title,token){
 return `Terima kasih sudah ikut meramaikan nobar ${title} bersama TrishaaDaily! 🥳

🎟️ DETAIL AKSES
* Nama acara: ${title}
* Website: https://trishaadaily.web.id/streaming
* Token akses: ${token}

📌 Ketentuan & Informasi
Disarankan untuk mengakses token terlebih dahulu di website agar tersambung dengan akun yang akan di gunakan nanti.

𝟭. Satu tiket berlaku untuk satu orang dan satu akun.

𝟮. Mohon untuk tidak membagikan token, akun, maupun link sumber livestream kepada siapa pun, yaa.

𝟯. Simpan token akses dengan baik. Jika token hilang, kamu hanya bisa meminta pengiriman ulang kepada admin sebanyak satu kali dengan menyertakan bukti pembayaran.

𝟰. Pastikan kamu mengingat username dan password akun streaming yang digunakan.

𝟱. Dilarang menyiarkan ulang atau mendistribusikan rekaman livestream tanpa izin.

𝟲. Apabila terdapat kendala pada token, website, atau sistem streaming dari pihak kami, hal tersebut menjadi tanggung jawab admin dan akan kami bantu selesaikan.

𝟳. Pastikan koneksi internet dan perangkat kamu dalam kondisi baik. Kendala jaringan pribadi berada di luar tanggung jawab admin.

𝟴. Disarankan untuk login dan mengecek akses minimal 15 menit sebelum acara dimulai agar tidak ketinggalan keseruannya.

𝟵. Jika terjadi perubahan jadwal atau kendala teknis, informasi terbaru akan disampaikan melalui saluran WhatsApp TrishaaDaily.

𝟭𝟬. Apabila acara gagal ditayangkan sepenuhnya akibat kendala dari pihak kami, admin akan menginformasikan solusi atau mekanisme pengembalian dana.

💌 Butuh bantuan?
Jangan ragu untuk menghubungi admin apabila mengalami kesulitan atau memiliki pertanyaan, yaa!

Terima kasih sudah mempercayai TrishaaDaily. Siapkan camilan, koneksi internet, dan tentunya senyuman terbaik kalian! Jangan lupa untuk bantu share ke teman teman kalian juga ya 💗`;
}
let chatBatch=null;
function clearManualCopy(){
 const box=$('#ticketManual');box.value='';box.hidden=true;
 $('#ticketStatus').textContent='';
}
function clearCodes(){
 chatBatch=null;clearManualCopy();$('#ticketChoice').replaceChildren();
 $('#codes').value='';$('#newCodes').hidden=true;
}
function bindTicketBatch(ev,codes){
 clearManualCopy();
 chatBatch={event:ev.id,title:ev.title,codes:[...codes]};
 const select=$('#ticketChoice');
 select.replaceChildren(...codes.map((code,i)=>{
  const option=el('option',(i+1)+' · '+code);
  option.value=String(i);return option
 }));
 select.selectedIndex=0;
 $('#ticketLabel').hidden=codes.length<=1;
}
$('#ticketChoice').onchange=clearManualCopy;
$('#copyTicket').onclick=async()=>{
 const batch=chatBatch,select=$('#ticketChoice'),i=select.selectedIndex,button=$('#copyTicket');
 clearManualCopy();
 const status=$('#ticketStatus');
 if(!batch||batch.event!==pick.value||!batch.codes[i]){
  status.textContent='Pilih acara dan token yang sesuai dulu.';return
 }
 const message=ticketMessage(batch.title,batch.codes[i]);
 button.disabled=select.disabled=true;
 try{
  await navigator.clipboard.writeText(message);
  if(chatBatch!==batch||batch.event!==pick.value)return;
  select.options[i].textContent='✓ '+(i+1)+' · '+batch.codes[i];
  status.textContent='Pesan untuk token '+(i+1)+' disalin. Tinggal tempel di WhatsApp.';
 }catch{
  if(chatBatch!==batch||batch.event!==pick.value)return;
  const box=$('#ticketManual');box.value=message;box.hidden=false;
  status.textContent='Browser tidak mengizinkan salin otomatis. Salin teks di bawah secara manual.';
  box.focus();box.select();box.setSelectionRange(0,message.length);
 }finally{button.disabled=select.disabled=false}
};
const obsButtons=all('[data-obs]'),obsInfo=$('#obsInfo');
let obsToken,checking=false,lastGood=0,obsBusy=false;
async function controller(t){
 return api('obsRelay',{payload:t.payload,mac:t.mac})
}
function displayObsStatus(r){
 const sel=$('#obsScene'),keep=sel.value;
 if(JSON.stringify([...sel.options].map(o=>o.value))!==JSON.stringify(r.scenes))
  sel.replaceChildren(...r.scenes.map(x=>new Option(x,x,false,x===(r.scenes.includes(keep)?keep:r.current))));
 lastGood=Date.now();
 const live=selected()?.state==='live';
 $('#obsTools').hidden=!(live&&r.opened&&r.connected&&r.active);
 $('[data-obs="open"]').hidden=!live||r.opened;
 obsInfo.style.color=r.ready?'#136240':'#805000';
 obsInfo.textContent=['PC terhubung',r.connected?(r.active?'OBS mengirim':'OBS standby'):r.problem,r.detail,r.current,r.muted==null?'':r.muted?'Mic mati':'Mic aktif',live?(r.opened?r.viewers+' sesi':'Klik Sambungkan ulang'):'',new Date().toLocaleTimeString('id-ID')].filter(Boolean).join(' · ')
}
async function monitorObs(force=false){
 if(checking||obsBusy||!selected()?.obs_live||document.hidden||!$('#obsDesk').getClientRects().length)return;
 checking=true;
 const event=pick.value;
 try{
  if(force||!obsToken||obsToken.event!==event||Date.now()-obsToken.time>60000)
   obsToken={event,time:Date.now(),permit:await api('obs',{event,cmd:'status'})};
  const r=await controller(obsToken.permit);
  if(pick.value===event&&!obsBusy)displayObsStatus(r)
 }catch(e){
  if(pick.value!==event)return;
  obsToken=null;
  if(lastGood&&Date.now()-lastGood<12000){obsInfo.style.color='#805000';obsInfo.textContent='Menunggu pembaruan · data terakhir '+new Date(lastGood).toLocaleTimeString('id-ID')}
  else{obsInfo.style.color='#93284f';obsInfo.textContent=e.message;$('#obsTools').hidden=true}
 }finally{checking=false}
}
setInterval(()=>monitorObs(),3000);
for(const button of obsButtons)button.onclick=()=>task(async()=>{
 const cmd=button.dataset.obs,event=pick.value;
 if(cmd==='status')return monitorObs(true);
 if(obsBusy)return;
 obsBusy=true;
 try{await controller(await api('obs',{cmd,event,scene:$('#obsScene').value}))}
 finally{obsBusy=false;monitorObs()}
},button);
const statBox=el('section','','rp-box stack');
statBox.hidden=true;
statBox.innerHTML=`
 <div class="spread"><h3 style="margin:0">Statistik penonton</h3><button type="button" class="soft" data-refresh>Perbarui</button></div>
 <small data-period></small>
 <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select aria-label="Fase acara" data-phase style="width:auto"><option value="total">Semua fase</option><option value="live">Live</option><option value="replay">Replay</option></select><small>Minggu ini / WITA</small></div>
 <div data-grid style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(135px,100%),1fr));gap:8px"></div>
 <small data-note role="status"></small>
 <details><summary style="cursor:pointer">Cara membaca angka</summary><p>Setiap akun dihitung sekali per acara per minggu. Tamu dihitung berdasarkan cookie browser. Semua fase menggabungkan akun yang sama. Aktif berarti terdeteksi memutar dalam dua menit sebelum pembaruan terakhir.</p><p>Google Drive hanya melaporkan akses halaman. Putar dan aktif bisa lebih rendah. Unduhan dihitung ketika situs meneruskan permintaan, termasuk klik ulang, tanpa konfirmasi file selesai disimpan.</p></details>
 <div style="border-top:1px solid #e6bccc;padding-top:12px" class="stack">
 <strong>Arsip mingguan seluruh acara</strong>
 <select data-files aria-label="Pilih minggu"></select>
 <button type="button" class="soft" data-export>Unduh rekap CSV</button>
 <small data-export-status></small>
 </div>`;
$('#controls').before(statBox);
const statEl=k=>statBox.querySelector('[data-'+k+']');
let statSeq=0,statData=null,statEvent='',statTime=0;
const statDate=s=>new Date(s+'T00:00:00Z').toLocaleDateString('id-ID',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
function paintStats(){
 const grid=statEl('grid');grid.replaceChildren();
 if(!statData)return;
 const row=statData.rows.find(r=>r.scope===statEl('phase').value)||{};
 for(const [key,name] of [['opens','Buka akses'],['plays','Putar terdeteksi'],['recent','Aktif saat dicek'],['downloaders','Akun klik unduh'],['clicks','Total klik unduh']]){
  const cell=el('div',''),num=el('strong',Number(row[key]||0).toLocaleString('id-ID'));
  cell.style.cssText='padding:12px;border-radius:14px;background:rgba(210,107,147,.09);border:1px solid rgba(210,107,147,.24)';
  num.style.cssText='display:block;font-size:1.5rem;font-variant-numeric:tabular-nums';
  cell.append(num,el('small',name));grid.append(cell)
 }
}
statEl('phase').onchange=paintStats;
async function loadStats(){
 const seq=++statSeq,event=pick.value;
 statBox.hidden=!event;if(!event)return;
 if(event!==statEvent){statEl('phase').value='total';statEvent=event}
 statData=null;paintStats();statEl('period').textContent='';
 statEl('refresh').disabled=true;statEl('export').disabled=true;
 statEl('files').replaceChildren();statEl('export-status').textContent='';
 statEl('note').textContent='Memuat statistik...';
 try{
  const data=await api('stats',{event});
  if(seq!==statSeq||pick.value!==event)return;
  statData=data;statTime=Date.now();
  statEl('period').textContent=statDate(data.start)+' - '+statDate(data.end);
  paintStats();
  const time=new Date(data.updated).toLocaleString('id-ID',{timeZone:'Asia/Makassar',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
  statEl('note').textContent='Diperbarui '+time+' WITA. Otomatis tiap 30 menit. Putar di Drive tidak terukur. Klik unduh belum tentu selesai.';
  const files=statEl('files');
  for(const d of data.files)files.append(new Option('Pekan mulai '+statDate(d),d));
  if(!data.files.length)files.append(new Option('Belum ada minggu yang diarsipkan',''));
  files.disabled=!data.files.length;statEl('export').disabled=files.disabled
 }catch(e){if(seq===statSeq)statEl('note').textContent=e.message}
 finally{if(seq===statSeq)statEl('refresh').disabled=false}
}
statEl('refresh').onclick=()=>loadStats();
statEl('export').onclick=async()=>{
 const file=statEl('files').value,event=pick.value,seq=statSeq;if(!file||!event)return;
 statEl('export').disabled=true;
 try{
  const {csv}=await api('stats',{event,file});
  if(seq!==statSeq)return;
  const url=URL.createObjectURL(new Blob(['\ufeff',csv],{type:'text/csv;charset=utf-8'}));
  const a=el('a','');a.download='TrishaaDaily-'+file+'.csv';a.href=url;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)
 }catch(e){if(seq===statSeq)statEl('export-status').textContent=e.message}
 finally{if(seq===statSeq)statEl('export').disabled=false}
};
function statTick(){
 if(!document.hidden&&!$('#app').hidden&&!$('#live').hidden&&pick.value&&!statEl('refresh').disabled&&Date.now()-statTime>=1800000)void loadStats()
}
setInterval(statTick,30000);
document.addEventListener('visibilitychange',statTick);

function showTokenForm(ev){
 $('#issue').hidden=!!ev.free||(ev.state==='ended'&&!ev.replayActive);
 $('#freeNote').hidden=!ev.free
}
let deskRev=0,deskTimer,deskAbort;
function stageDesk(ev){
 const box=$('#stageDesk'),rev=++deskRev;
 clearTimeout(deskTimer);deskAbort?.abort();
 box.hidden=ev?.media?.kind!=='partner'||ev.state==='ended';
 if(box.hidden)return;
 const m=ev.media,live=ev.state==='live';
 $('#stageCurrent').textContent=live?'Live · Server '+(m.primary||m.servers[0]):m.soon?'Starting Soon':'Ruang tunggu';
 const list=$('#stageServers');list.replaceChildren();
 async function switchTo(stage,server,btn){
  if(pick.value!==ev.id||rev!==deskRev)return;
  const text=stage==='live'?'Tayangkan Server '+server+' untuk '+ev.title+'?':'Ubah layar penonton '+ev.title+' ke '+(stage==='soon'?'Starting Soon':'ruang tunggu')+'?';
  if(!confirm(text))return;
  await task(async()=>{
   const r=await api('stage',{event:ev.id,stage,server});
   if(pick.value!==ev.id)return;
   events=events.map(e=>e.id===ev.id?r.event:e);
   pick.selectedOptions[0].textContent=pick.selectedOptions[0].textContent.replace(/^\[[^\]]+\]/,'['+labels[r.event.state]+']');
   await select(true);
   msg(r.sent?'Layar diperbarui.':'Tersimpan. Penonton akan diperbarui lewat pengecekan berkala.')
  },btn)
 }
 for(const stage of ['soon','waiting']){
  const btn=$('#stage-'+stage);
  btn.hidden=!live&&!!m.soon===(stage==='soon');
  btn.onclick=()=>switchTo(stage,null,btn)
 }
 const rows=m.servers.map(n=>{
  const row=document.createElement('div'),name=document.createElement('strong'),status=document.createElement('span'),btn=document.createElement('button');
  row.className='stageRow';name.textContent='Server '+n;status.textContent='Memeriksa…';
  btn.type='button';btn.textContent=live&&m.primary===n?'Sedang tayang':'Tayangkan';
  btn.disabled=live&&m.primary===n;
  btn.onclick=()=>switchTo('live',n,btn);
  row.append(name,status,btn);list.append(row);return {n,status}
 });
 if(live&&!ev.obs_live)for(const server of ['4','5']){
  const shown=m.backups?.includes(server),row=el('div','','stageRow'),button=el('button',shown?'Sembunyikan':'Tampilkan');
  button.type='button';button.setAttribute('aria-pressed',String(!!shown));
  row.append(el('strong','Server '+server),el('span',shown?'Cadangan · terlihat':'Cadangan · tersembunyi'),button);list.append(row);
  button.onclick=()=>task(async()=>{
   if(pick.value!==ev.id||rev!==deskRev)return;
   const r=await api('backup',{event:ev.id,server,visible:!shown});
   if(pick.value!==ev.id)return;
   events=events.map(x=>x.id===ev.id?r.event:x);stageDesk(r.event);
   msg('Server '+server+(shown?' disembunyikan.':' ditampilkan untuk penonton.'))
  },button)
 }
 const refresh=$('#stageCheck');
 async function check(){
  if(rev!==deskRev)return;
  clearTimeout(deskTimer);
  if(document.hidden||!box.getClientRects().length){deskTimer=setTimeout(check,5000);return}
  refresh.disabled=true;
  const ctrl=deskAbort=new AbortController(),timer=setTimeout(()=>ctrl.abort(),11000);
  await Promise.all(rows.map(async({n,status})=>{
   try{
    if(n==='1'){
     const {shows}=await api('partnerShows');
     status.textContent=shows.find(x=>x.slug===m.slug)?.health||'Show tidak ditemukan';
    }else{
     const url=n==='2'?'https://hls.everythingjkt48.com/api/v2/stream/playback':'https://hls.everything48connect.my.id/api/v2/stream/playback';
     async function read(u){
      const r=await fetch(u,{signal:ctrl.signal,credentials:'omit',cache:'no-store'});
      if(!r.ok)throw Error('HTTP '+r.status);
      return (await r.text()).trimStart()
     }
     let raw=await read(url);
     if(raw.startsWith('{')){
      let j=JSON.parse(raw);j=j.data??j;
      const link=j.playlist_url||j.hls_url||j.url||j.m3u8||j.native_playlist_url;
      if(!link||j.play_key)throw Error('Status belum diketahui');
      const dest=new URL(link,url);
      if(dest.protocol!=='https:')throw Error('URL tidak valid');
      raw=await read(dest.href)
     }
     status.textContent=!raw.startsWith('#EXTM3U')?'Playlist belum terbaca':raw.includes('#EXT-X-ENDLIST')?'Playlist selesai':raw.includes('#EXTINF:')?'Segmen tersedia':raw.includes('#EXT-X-STREAM-INF:')?'Playlist tersedia':'Menunggu segmen';
    }
   }catch(e){status.textContent=n==='1'||/^HTTP /.test(e.message)?e.message:'Tidak bisa dicek'}
  }));
  clearTimeout(timer);
  if(rev!==deskRev)return;
  $('#stageStamp').textContent='Dicek '+new Date().toLocaleTimeString('id-ID')+' · otomatis tiap 15 detik';
  refresh.disabled=false;deskTimer=setTimeout(check,15000)
 }
 refresh.onclick=check;check()
}

async function select(keep=false){
 if(keep!==true)clearCodes();const ev=selected();stageDesk(ev);void loadStats();window.dispatchEvent(new CustomEvent('td:selected',{detail:ev||null}));$('#controls').hidden=!ev;void replaySelect(ev);if(!ev)return;
 $('#obsDesk').hidden=!ev.obs_live||ev.state==='ended';obsInfo.textContent='Memeriksa PC, OBS dan HLS…';$('#obsScene').replaceChildren();
 lastGood=0;$('#obsTools').hidden=true;$('[data-obs="open"]').hidden=true;
 if(ev.obs_live)monitorObs(true);
 $('#state').textContent=labels[ev.state]+(ev.obs_live?' · OBS':ev.media?' · '+(ev.media.kind==='partner'?'Partner · '+ev.media.servers.join(' / '):ev.media.kind==='photo'?'Foto':'MP4'):ev.youtube_id?' · YouTube':' · Link belum diisi');
 $('#viewEvent').href='/streaming/'+ev.id;
 showTokenForm(ev);
 for(const b of all('#controls [data-state]'))b.hidden=(ev.media?.kind==="partner"&&ev.state!=="ended"&&b.dataset.state!=="ended")||b.dataset.state===ev.state||(b.dataset.state==='live'&&!ev.obs_live&&!ev.media&&!ev.youtube_id);
 offset=0;await passes()
}
pick.onchange=()=>{if(editId&&editId!==pick.value)loadForm();task(select)};
all('#controls [data-state]').forEach(b=>b.onclick=()=>task(async()=>{
 if(!confirm('Ubah status '+selected().title+' menjadi '+labels[b.dataset.state]+'?'))return;
 const event=pick.value,state=b.dataset.state;
 if(selected().obs_live&&state==='live'){
  const status=await controller(await api('obs',{event,cmd:'status'}));
  if(pick.value!==event)return;
  displayObsStatus(status);
  if(!status.ready)throw Error('Video belum siap. '+status.detail+'. Periksa Start Streaming di OBS.');
 }
 const result=await api('state',{event,state});
 let warning='';
 if(result.permit)try{await controller(result.permit)}catch(e){warning=state==='live'?'Status live tersimpan. Klik Sambungkan ulang. '+e.message:'Akses lama kedaluwarsa maksimal 85 detik. Hentikan siaran di OBS.'}
 await adminList();if(warning)msg(warning)
},b));
submit('#issue',async d=>{
 if($('#codes').value&&!confirm('Sudah menyalin kode sebelumnya? Kode lama akan disembunyikan.'))return;
 const ev=selected();pick.disabled=true;
 try{
 const {codes}=await api('issue',{event:ev.id,count:Number(d.count)});
 $('#batchTitle').textContent=ev.title+' · '+codes.length+' token';$('#codes').value=codes.join('\n');bindTicketBatch(ev,codes);$('#newCodes').hidden=false;offset=0;await passes()
 }finally{pick.disabled=false}
});
$('#copy').onclick=()=>task(async()=>{await navigator.clipboard.writeText($('#codes').value);msg('Token disalin.')});
$('#clear').onclick=clearCodes;
$('#save').onclick=()=>{const a=el('a','');a.href=URL.createObjectURL(new Blob([$('#codes').value],{type:'text/plain'}));a.download='token-'+pick.value+'-'+Date.now()+'.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),3000)};
async function passes(){
 const seq=++revision,event=pick.value,box=$('#passes');box.textContent='Memuat…';
 const {passes:rows}=await api('passes',{event,offset});if(seq!==revision||event!==pick.value)return;
 box.textContent=rows.length?'':'Belum ada token.';$('#prev').hidden=!offset;$('#next').hidden=rows.length<=50;
 for(const p of rows.slice(0,50)){
  const row=el('div','','spread line');row.append(el('code','•••• '+p.hint),el('small',p.revoked?'Dicabut':p.td_viewers?.username||'Belum dipakai'));
  if(!p.revoked)row.append(btn('Cabut',async()=>{if(confirm('Cabut akses token berakhiran '+p.hint+'?')){await api('revoke',{pass:p.id});await passes()}},'danger'));
  box.append(row)
 }
}
$('#prev').onclick=()=>task(()=>{offset=Math.max(0,offset-50);return passes()});
$('#next').onclick=()=>task(()=>{offset+=50;return passes()});$('#reload').onclick=()=>task(passes);

const tdForm=$('#tdEdit'),tdPreview=$('#tdPreview');
let editing=null,blobUrl='',tdBusy=false;
const tdTime=iso=>new Date(Date.parse(iso)+7*3600000).toISOString().slice(0,16);
const tdISO=value=>new Date(value+'+07:00').toISOString();
const tdFmt=iso=>new Date(iso).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Jakarta'})+' WIB';
function tdShow(){
 if(blobUrl)URL.revokeObjectURL(blobUrl);
 const file=tdForm.elements.banner.files[0];
 blobUrl=file?URL.createObjectURL(file):'';
 const src=blobUrl||(tdForm.elements.remove.checked?'':editing?.banner_url);
 tdPreview.hidden=!src;
 if(src)tdPreview.src=src;else tdPreview.removeAttribute('src');
 $('#tdRemoveWrap').hidden=!editing?.banner_url||!!file;
}
function tdEdit(row=null){
 tdForm.reset();editing=row;
 $('#tdHeading').textContent=row?'Edit jadwal':'Tambah jadwal';
 if(row){
  const f=tdForm.elements;f.title.value=row.title;f.starts.value=tdTime(row.starts_at);f.ends.value=tdTime(row.ends_at);
  f.published.checked=row.published;f.link.value=row.link||'';
 }
 tdShow()
}
tdForm.elements.banner.onchange=tdShow;tdForm.elements.remove.onchange=tdShow;
$('#tdCancel').onclick=()=>tdEdit();
$('#tdReload').onclick=()=>task(tdLoad);
async function tdLoad(){
 const box=$('#tdList');box.textContent='Memuat jadwal…';
 try{
 const owner=await unwrap(sb.rpc('td_home_owner'));
 if(!owner)throw Error('UID akun ini belum terdaftar sebagai admin jadwal.');
 const [rows,st]=await Promise.all([unwrap(sb.from('td_home_schedule').select('*').order('starts_at')),unwrap(sb.from('td_home_state').select('anniversary').eq('id',1).single())]);
 $('#tdAnniv').elements.anniv.value=st.anniversary?'2000-'+st.anniversary:'';
 box.textContent=rows.length?'':'Belum ada jadwal. Home tampil seperti biasa.';
 for(const row of rows){
  const item=el('article',''),links=el('div','','actions'),now=Date.now();
  const state=!row.published?'Draf':Date.parse(row.ends_at)<=now?'Selesai':Date.parse(row.starts_at)<=now?'Berlangsung':'Terbit';
  item.append(el('small',state+' · '+tdFmt(row.starts_at)),el('strong',row.title),el('small','Sampai '+tdFmt(row.ends_at)));
  links.append(btn('Edit',async()=>{tdEdit(row);tdForm.scrollIntoView({block:'center'});tdForm.elements.title.focus()},'soft'),
   btn(row.published?'Sembunyikan':'Terbitkan',async()=>{
    await unwrap(sb.from('td_home_schedule').update({published:!row.published}).eq('id',row.id).select('id').single());
    if(editing?.id===row.id)tdForm.elements.published.checked=!row.published;
    await tdLoad()
   },'soft'),
   btn('Hapus',async()=>{
    if(!confirm('Hapus jadwal “'+row.title+'”?'))return;
    await unwrap(sb.from('td_home_schedule').delete().eq('id',row.id).select('id').single());
    if(editing?.id===row.id)tdEdit();
    if(row.banner_path)await tdCleanup(row.banner_path);
    await tdLoad()
   },'danger'));
  item.append(links);box.append(item)
 }
 }catch(e){box.textContent='Cek pemasangan 01-home-fix.sql dan UID admin. '+e.message;throw e}
}
async function tdCleanup(path){
 if(!/^[0-9a-f-]+\.(png|jpg|webp)$/.test(path))return;
 const {error}=await sb.storage.from('td-home-banners').remove([path]);
 if(error)msg('Perubahan tersimpan. Cek banner lama di Storage.')
}
submit('#tdEdit',async(d,f)=>{
 if(tdBusy)return;
 const current=editing, file=f.elements.banner.files[0];
 const title=d.title.trim(),starts_at=tdISO(d.starts),ends_at=tdISO(d.ends);
 if(!title||ends_at<=starts_at)throw Error('Isi nama acara dan pastikan waktu selesai setelah mulai.');
 let link=null;
 if(d.link.trim()){
  const u=new URL(d.link.trim(),location.origin);
  if(u.protocol!=='https:'||u.username||u.password)throw Error('Pakai link HTTPS atau /streaming.');
  link=u.href;
 }
 const allowed={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'};
 if(file&&(!allowed[file.type]||file.size>5242880))throw Error('Gunakan JPG, PNG, atau WebP maksimal 5 MB.');
 let banner_path=d.remove?null:current?.banner_path||null,banner_url=d.remove?null:current?.banner_url||null;
 tdBusy=true;
 try{
  if(file){
   const storage=sb.storage.from('td-home-banners');
   banner_path=crypto.randomUUID()+'.'+allowed[file.type];
   await unwrap(storage.upload(banner_path,file,{contentType:file.type}));
   banner_url=storage.getPublicUrl(banner_path).data.publicUrl;
  }
  const input={title,starts_at,ends_at,published:!!d.published,link,banner_path,banner_url};
  const table=sb.from('td_home_schedule');
  const result=await (current?table.update(input).eq('id',current.id):table.insert(input)).select('id').single();
  if(result.error)throw result.error;
  if(editing===current)tdEdit();
  msg('Jadwal tersimpan. Home diperbarui dalam satu menit.');
  if(current?.banner_path&&current.banner_path!==banner_path)await tdCleanup(current.banner_path);
  await tdLoad()
 }finally{tdBusy=false}
});
submit('#tdAnniv',async d=>{
 await unwrap(sb.from('td_home_state').update({anniversary:d.anniv?d.anniv.slice(5):null}).eq('id',1).select('id').single());
 msg(d.anniv?'Tanggal anniversary tersimpan.':'Confetti anniversary dinonaktifkan.')
});
$('#tdOff').onclick=()=>{$('#tdAnniv').elements.anniv.value='';$('#tdAnniv').requestSubmit()};

// Pengumuman • tab admin
const newsForm=$('#newsForm'),nf=newsForm.elements;
let newsAllowed=false,newsBusy=false,newsLimit=30,newsSeq=0;
const newsAudience=v=>v==='stream'?'Streaming & panggung':v==='no_piko'?'Semua halaman tanpa Piko':'Semua halaman (termasuk Piko)';
function previewNews(){
 const later=nf.timing.value==='later';
 nf.start.disabled=!later;nf.start.required=later;$('#newsWhen').hidden=!later;
 $('#newsCount').textContent=nf.body.value.length+' / 320';
 $('#newsCopy').textContent=nf.body.value.trim()||'Pesan kamu akan tampil di sini.';
 $('#newsMeta').textContent=newsAudience(nf.audience.value)+' · '+nf.minutes.selectedOptions[0].textContent;
 $('#newsSend').textContent=newsBusy?'Menyimpan…':later?'Jadwalkan':'Kirim sekarang';
 $('#newsSend').disabled=!newsAllowed||newsBusy||!nf.body.value.trim();
}
newsForm.oninput=previewNews;newsForm.onchange=previewNews;previewNews();
function newsStatus(row){
 const start=Date.parse(row.starts_at);
 return row.cancelled?'Dibatalkan':start>Date.now()?'Terjadwal':Date.now()>=start+row.minutes*60000?'Selesai':'Aktif'
}
function newsChanged(){window.dispatchEvent(new Event('td:bulletin-change'))}
async function loadNews(){
 const seq=++newsSeq,box=$('#newsList');
 try{
  const owner=await unwrap(sb.rpc('td_home_owner'));
  if(seq!==newsSeq)return;
  if(!owner)throw Error('Akun ini tidak memiliki akses admin.');
  const rows=await unwrap(sb.from('td_site_bulletins').select('*').order('created_at',{ascending:false}).limit(newsLimit+1));
  if(seq!==newsSeq)return;
  newsAllowed=true;previewNews();
  $('#newsMore').hidden=rows.length<=newsLimit;
  box.textContent=rows.length?'':'Belum ada pengumuman.';
  const rank={Aktif:0,Terjadwal:1,Selesai:2,Dibatalkan:2};
  for(const row of rows.slice(0,newsLimit).sort((a,b)=>rank[newsStatus(a)]-rank[newsStatus(b)])){
   const state=newsStatus(row),item=el('article',''),actions=el('div','','actions');
   item.dataset.state=state;
   const end=new Date(Date.parse(row.starts_at)+row.minutes*60000).toISOString();
   item.append(el('strong',state+' · '+newsAudience(row.exclude_piko?'no_piko':row.audience)),el('p',row.body),el('small',tdFmt(row.starts_at)+' hingga '+tdFmt(end)));
   actions.append(btn('Pakai ulang',async()=>{
    nf.body.value=row.body;nf.minutes.value=String(row.minutes);nf.audience.value=row.exclude_piko?'no_piko':row.audience;
    nf.timing.value='now';nf.start.value='';$('#newsResult').textContent='Salinan siap diedit. Pesan lama tetap seperti semula.';
    previewNews();nf.body.focus()
   },'soft'));
   if(state==='Aktif'||state==='Terjadwal'){
    actions.append(btn(state==='Aktif'?'Tarik pesan':'Batalkan',async()=>{
     if(!confirm('Hentikan pengumuman ini untuk semua penerima?'))return;
     await unwrap(sb.from('td_site_bulletins').update({cancelled:true}).eq('id',row.id).select('id').single());
     newsChanged();await loadNews()
    },'danger'))
   }else actions.append(btn('Hapus riwayat',async()=>{
    if(!confirm('Hapus pesan ini dari riwayat?'))return;
    await unwrap(sb.from('td_site_bulletins').delete().eq('id',row.id).select('id').single());await loadNews()
   },'danger'));
   item.append(actions);box.append(item)
  }
 }catch(e){
  if(seq!==newsSeq)return;
  newsAllowed=false;previewNews();box.textContent='Periksa 01-pengumuman.sql dan akun admin. '+e.message
 }
}
$('#newsReload').onclick=()=>task(loadNews);
$('#newsMore').onclick=()=>{newsLimit+=30;task(loadNews)};
newsForm.onsubmit=async e=>{
 e.preventDefault();
 const output=$('#newsResult');
 if(newsBusy||!newsAllowed)return;
 const input={body:nf.body.value.trim(),audience:nf.audience.value,minutes:Number(nf.minutes.value)};
 const target=input.audience;
 if(target==='no_piko'){input.audience='all';input.exclude_piko=true}
 if(!input.body){output.textContent='Tulis pesan dulu.';return}
 if(nf.timing.value==='later'){
  if(!nf.start.value||Date.parse(nf.start.value+'+07:00')<=Date.now()){
   output.textContent='Pilih waktu WIB yang akan datang.';return
  }
  input.starts_at=tdISO(nf.start.value);
 }
 newsBusy=true;previewNews();output.textContent='';
 try{
  const row=await unwrap(sb.from('td_site_bulletins').insert(input).select('starts_at').single());
  output.textContent=input.starts_at?'Dijadwalkan untuk '+tdFmt(row.starts_at):'Pesan terkirim ke '+newsAudience(target).toLowerCase()+'.';
  newsForm.reset();newsChanged();await loadNews()
 }catch(err){output.textContent='Cek riwayat sebelum mencoba lagi. '+err.message}
 finally{newsBusy=false;previewNews()}
};
setInterval(()=>{if(!document.hidden&&!$('#app').hidden&&!$('#tdNews').hidden&&!$('#newsList').contains(document.activeElement))loadNews()},30000);


// Replay privat terpisah dari katalog replay publik.
const rp=k=>$('#rp'+k);
let replayRow=null,rpSeq=0,rpObject='',rpBusy=false;
const rpSelect=rp('Method');
rpSelect.parentElement.firstChild.textContent='Sumber replay';
const rpYoutube=new Option('YouTube','youtube');
rpSelect.add(rpYoutube);rpSelect.add(new Option('Google Drive','drive'));
const rpLinks=document.createElement('div');
rpLinks.className='stack';rpLinks.hidden=true;
rpLinks.innerHTML='<label><span id="rpService"></span><input id="rpShare" type="url" maxlength="3000" autocomplete="off"></label><small id="rpHelp"></small><label>Link unduhan (opsional)<input id="rpGet" type="url" placeholder="Link Google Drive atau MP4 terpisah" maxlength="3000" autocomplete="off"></label><small>Kosongkan agar tombol unduh tidak muncul. Isi hanya untuk file yang boleh dibagikan. Untuk mengunduh video Drive yang sama, tempel lagi link file di sini.</small>';
rp('External').before(rpLinks);
const rpHost=document.createElement('div');
rp('Preview').after(rpHost);
const rpIsLink=t=>t==='drive'||t==='youtube';
function rpPreviewLink(type,raw){
 const ensure=(cond,err)=>{if(!cond)throw Error(err)};
 function mp4Url(raw){
  let url;try{url=new URL(raw)}catch{}
  ensure(url&&url.protocol==='https:'&&!url.username&&!url.password&&!url.port,'Masukkan link HTTPS yang valid.');
  return url.href
 }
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

let rpStream=null;
function rpClear(){
 rpStream?.destroy();rpStream=null;
 rpHost.replaceChildren();
 const v=rp('Preview');v.onloadedmetadata=v.onerror=null;v.pause();v.removeAttribute('src');v.load();v.hidden=true;
 if(rpObject)URL.revokeObjectURL(rpObject);rpObject='';
 rp('Meta').textContent='';rp('Progress').hidden=true
}
function rpMethod(){
 rpClear();
 const kind=rp('Method').value,hls=kind==='hls',m=hls?'link':kind;
 rp('Url').placeholder=hls?'https://contoh.com/master.m3u8':'https://media.example.com/rekaman.mp4';
 rp('External').querySelector('small').textContent=hls?'Tempel URL playlist lengkap, termasuk parameter setelah tanda tanya. Kualitas mengikuti sumber. Unduhan perlu tautan file terpisah.':'Gunakan file HTTPS yang bisa diputar langsung. Tautan publik bisa dibagikan ulang.';
 rp('Alt').placeholder=hls?'Kosongkan untuk menonaktifkan unduhan':'Kosongkan untuk memakai URL video';
 for(const [name,type,inputs] of [['External','link',['Url','Alt']],['Local','upload',['File']],['Stored','storage',['Path']]]){
  rp(name).hidden=m!==type;
  for(const k of inputs){rp(k).disabled=m!==type;rp(k).required=m===type&&k!=='Alt'}
 }
 const external=rpIsLink(m),skip=hls||external||m==='upload';
 rpLinks.hidden=!external;rp('Share').disabled=rp('Get').disabled=!external;rp('Share').required=external;
 rp('Service').textContent=m==='drive'?'Link file Google Drive':'Link video YouTube';
 rp('Share').placeholder=m==='drive'?'https://drive.google.com/file/d/.../view':'https://www.youtube.com/watch?v=...';
 rp('Help').textContent=m==='drive'?'Pastikan penonton punya izin melihat file. Link publik dapat dibuka di luar situs tanpa tiket.':'Gunakan video yang diizinkan untuk disematkan. YouTube melarang pungutan untuk menonton embed. Link unlisted bisa dibagikan.';
 rp('Res').hidden=skip;rp('Height').disabled=skip;rp('Height').required=!skip;
 rp('Check').hidden=m==='storage'
}
function rpView(){
 const ev=selected(),on=replayRow?.active;
 rp('Form').hidden=true;rp('Edit').hidden=false;rp('Hide').hidden=!on;
 const label=on&&replayRow.source.type==='partner'?'EverythingJKT48':on&&TDReplay.matches(replayRow.source.url)?'HLS':on?({drive:'Google Drive',youtube:'YouTube'}[replayRow.source.type]||replayRow.source.h+'p'):'';
 rp('Heading').textContent=on?'Replay tersedia · '+label:'Replay acara';
 rp('Edit').textContent=on?'Edit replay':replayRow?'Terbitkan kembali':'Buat replay';
 rp('Status').textContent=(ev.free?'Acara gratis. Semua orang dapat menonton.':'Akses replay mengikuti tiket acara ini.')+(on?' Tautan acara tetap sama.':' Sumber siaran asli tetap tersimpan.');
 ev.replayActive=!!on;showTokenForm(ev);
 if(pick.selectedOptions?.[0])pick.selectedOptions[0].textContent='['+(on?'Replay':labels[ev.state])+'] '+ev.title+' · '+new Date(ev.starts).toLocaleString('id-ID');
 if(on)$('#state').textContent='Replay · '+label;
 if(on&&replayRow.source.type!=='partner'&&(rpIsLink(replayRow.source.type)||TDReplay.matches(replayRow.source.url)))rp('Status').textContent=(ev.free?'Acara gratis.':'Akses di website mengikuti tiket acara ini.')+' Link sumber bisa dibagikan di luar situs. '+(replayRow.source.download?'Tombol unduh aktif.':'Tanpa tombol unduh.');
 if(!ev.free)rp('Status').textContent+=on?' Token lama tetap berlaku. Untuk penonton baru, pilih Buat token di atas Riwayat token.':' Terbitkan replay untuk membuat token baru.';
 for(const b of all('#controls [data-state]'))b.disabled=!!on;
 rpClear()
}
function archivePicker(ev,seq){
 const box=el('div','','card stack');box.id='partnerArchive';
 const fetchList=el('button','Ambil daftar replay'),choices=el('select',''),link=el('button','Terbitkan pilihan'),note=el('small','Acara bertiket dicocokkan otomatis lewat slug saat halaman Replay dibuka. Gunakan pilihan manual jika belum cocok.');
 choices.setAttribute('aria-label','Arsip EverythingJKT48');choices.hidden=link.hidden=true;
 link.type=fetchList.type='button';
 box.append(el('strong','Arsip EverythingJKT48'),note,fetchList,choices,link);
 rp('Status').after(box);
 fetchList.onclick=()=>task(async()=>{
  const {items}=await api('partnerArchives');
  if(seq!==rpSeq)return;
  const matches=items.filter(x=>x.slug&&x.slug===ev.media?.slug);
  choices.replaceChildren(new Option('Pilih rekaman — cek tanggal dan judul',''),...items.map(x=>new Option([x.date,x.title,x.slug||x.id].filter(Boolean).join(' · '),x.id)));
  if(matches.length===1)choices.value=matches[0].id;
  note.textContent=items.length+' arsip ditemukan. Pastikan tanggal dan judulnya benar.';
  choices.hidden=link.hidden=!items.length
 },fetchList);
 link.onclick=()=>task(async()=>{
  if(seq!==rpSeq||pick.value!==ev.id||!choices.value)return;
  if(!confirm('Terbitkan '+choices.selectedOptions[0].text+' untuk '+ev.title+'? '+(ev.free?'Semua orang bisa menonton.':'Akses mengikuti tiket dan membership.')+(replayRow?' Sumber replay sebelumnya akan diganti.':'')))return;
  const result=await api('archiveLink',{event:ev.id,replay:choices.value});
  if(seq!==rpSeq)return;
  replayRow=result.replay;rpView();msg('Replay EverythingJKT48 sudah terbit.')
 },link)
}
async function replaySelect(ev){
 $('#partnerArchive')?.remove();
 const seq=++rpSeq;
 rpClear();replayRow=null;
 rp('Box').hidden=ev?.state!=='ended';rp('Form').hidden=rp('Edit').hidden=rp('Hide').hidden=true;
 for(const b of all('#controls [data-state]'))b.disabled=false;
 if(rp('Box').hidden)return;
 rp('Status').textContent='Memeriksa replay…';
 try{
  const result=await api('replay.get',{event:ev.id});
  if(seq!==rpSeq||pick.value!==ev.id)return;
  replayRow=result.replay;rpView();archivePicker(ev,seq)
 }catch(e){if(seq===rpSeq)rp('Status').textContent=e.message+' Cek migrasi 01-replay-feedback.sql.'}
}
rp('Edit').onclick=()=>{
 const v=replayRow?.source?.type==='partner'?null:replayRow?.source;
 rp('Form').reset();rp('Form').hidden=false;rp('Edit').hidden=rp('Hide').hidden=true;
 const ext=rpIsLink(v?.type);
 rp('Method').value=TDReplay.matches(v?.url)?'hls':v?.type||'link';rp('Url').value=ext?'':v?.url||'';rp('Alt').value=ext?'':v?.download||'';
 rp('Share').value=ext?v.url:'';rp('Get').value=ext?v.download||'':'';
 if(!selected().free)rp('Status').textContent='Akses mengikuti token lama. Penonton yang sudah aktivasi cukup masuk dengan akun yang sama.';
 rp('Path').value=v?.path||'';rp('Height').value=v?.h||720;
 rp('Save').textContent=replayRow?.active?'Simpan replay':'Terbitkan replay';
 rpMethod();rp('Method').focus()
};
rp('Cancel').onclick=rpView;rp('Method').onchange=rpMethod;
for(const k of ['File','Url'])rp(k).onchange=rpClear;
rp('Share').oninput=rpClear;
rp('Url').oninput=()=>{
 rpClear();
 if(rpSelect.value==='link'&&TDReplay.matches(rp('Url').value)){rpSelect.value='hls';rpMethod()}
};
rp('Check').onclick=()=>{
 rpClear();
 const v=rp('Preview'),m=rp('Method').value;
 if(rpIsLink(m)){
  try{
   const frame=document.createElement('iframe');
   frame.src=rpPreviewLink(m,rp('Share').value).embed;frame.title='Pratinjau replay';frame.allowFullscreen=true;
   frame.style.cssText='width:100%;aspect-ratio:16/9;height:auto;border:0;background:black;border-radius:12px';
   frame.referrerPolicy='strict-origin-when-cross-origin';frame.allow='fullscreen; encrypted-media; picture-in-picture';
   rpHost.replaceChildren(frame);rp('Meta').textContent='Coba putar video. Periksa juga dari akun penonton sebelum membagikan acara.'
  }catch(err){rp('Meta').textContent=err.message}
  return
 }
 let src=rp('Url').value.trim();
 if(m==='upload'){
  const f=rp('File').files[0];if(!f){rp('Meta').textContent='Pilih file dulu.';return}
  src=rpObject=URL.createObjectURL(f)
 }else if(!/^https:\/\//i.test(src)){rp('Meta').textContent='Masukkan URL HTTPS.';return}
 rp('Meta').textContent='Membaca video…';
 v.onloadedmetadata=()=>{
  if(!v.videoHeight){rp('Meta').textContent='Tidak ada gambar video.';return}
  rp('Height').value=v.videoHeight;
  rp('Meta').textContent=v.videoHeight+'p · '+Math.ceil(v.duration/60)+' menit'
 };
 v.onerror=()=>{rp('Meta').textContent='Tidak dapat memutar file. Periksa URL dan format MP4.'};
 v.hidden=false;
 if(m==='hls'||TDReplay.matches(src)){
  v.onerror=null;
  rpStream=TDReplay.attach(v,src,{fail:msg=>{rp('Meta').textContent=msg;v.hidden=true},ready:engine=>{
   const levels=[...new Set((engine?.levels||[]).map(l=>l.height).filter(Boolean))];
   rp('Meta').textContent='HLS · '+(levels.length?levels.map(h=>h+'p').join(', '):'Auto')+(Number.isFinite(v.duration)?' · '+Math.ceil(v.duration/60)+' menit':'')+' · Tekan putar untuk menguji.';
  }});return
 }
 v.src=src
};
async function rpUpload(file){
 if(!file||!file.size||!/\.mp4$/i.test(file.name))throw Error('Pilih file MP4.');
 const probe=el('video',''),blob=URL.createObjectURL(file);
 try{
  await new Promise((ok,fail)=>{
   const timer=setTimeout(()=>fail(Error('Metadata video tidak terbaca.')),18000);
   probe.onloadedmetadata=()=>{clearTimeout(timer);ok()};
   probe.onerror=()=>{clearTimeout(timer);fail(Error('MP4 tidak dapat dibuka.'))};
   probe.preload='metadata';probe.src=blob
  })
 }finally{URL.revokeObjectURL(blob)}
 if(!probe.videoHeight||!Number.isFinite(probe.duration))throw Error('Pilih rekaman MP4 yang valid.');
 const h=probe.videoHeight;
 const {path,token}=await api('upload',{ext:'mp4'});
 const progress=rp('Progress');progress.hidden=false;progress.value=0;
 const endpoint=window.SB_URL.replace(/\/$/,'')+'/storage/v1/upload/resumable';
 const meta={bucketName:'td-card-v1',objectName:path,contentType:'video/mp4',cacheControl:'0'};
 const headers={'Tus-Resumable':'1.0.0','x-signature':token};
 const request=async(url,method,extra={},body)=>fetch(url,{method,headers:{...headers,...extra},body,redirect:'error',signal:AbortSignal.timeout(180000)});
 const problem=r=>Error('Unggahan gagal (HTTP '+r.status+'). Cek batas ukuran file dan kuota bucket. Untuk video besar, coba URL MP4.');
 const init=await request(endpoint,'POST',{'Upload-Length':String(file.size),'Upload-Metadata':Object.entries(meta).map(([k,v])=>k+' '+btoa(v)).join(',')});
 if(!init.ok||!init.headers.get('Location'))throw problem(init);
 const link=new URL(init.headers.get('Location'),endpoint),host=new URL(endpoint);
 if(link.protocol!=='https:'||!(link.origin===host.origin||link.hostname===host.hostname.replace('.supabase.co','.storage.supabase.co')))throw Error('Alamat unggahan tidak sesuai.');
 let offset=0,tries=0;
 while(offset<file.size){
  const end=Math.min(file.size,offset+6*1024*1024);
  try{
   const r=await request(link,'PATCH',{'Upload-Offset':String(offset),'Content-Type':'application/offset+octet-stream'},file.slice(offset,end));
   if(!r.ok||Number(r.headers.get('Upload-Offset'))!==end)throw problem(r);
   offset=end;tries=0
  }catch(e){
   if(++tries>3)throw e;
   await new Promise(ok=>setTimeout(ok,tries*1200));
   const r=await request(link,'HEAD');
   const next=Number(r.headers.get('Upload-Offset'));
   if(!r.ok||!Number.isSafeInteger(next)||next<offset||next>end)throw e;
   offset=next
  }
  progress.value=100*offset/file.size;rp('Status').textContent='Mengunggah rekaman · '+Math.floor(progress.value)+'%'
 }
 return {type:'storage',path,h}
}
function rpLock(locked){
 rpBusy=locked;
 for(const b of [pick,$('#editEvent'),$('#saveEvent'),...all('#controls [data-state]'),...rp('Form').elements])b.disabled=locked;
 if(!locked){
  if(!rp('Form').hidden)rpMethod();
  for(const b of all('#controls [data-state]'))b.disabled=!!replayRow?.active
 }
}
rp('Form').onsubmit=async e=>{
 e.preventDefault();if(rpBusy)return;
 const hls=rpSelect.value==='hls'||(rpSelect.value==='link'&&TDReplay.matches(rp('Url').value));
 if(hls&&!TDReplay.matches(rp('Url').value)){rp('Status').textContent='Masukkan URL HTTPS .m3u8 yang valid.';return}
 if(hls&&TDReplay.matches(rp('Alt').value)){rp('Status').textContent='Pakai file unduhan terpisah atau kosongkan URL unduh.';return}
 const event=pick.value,type=hls?'link':rpSelect.value,h=Number(rp('Height').value)||720;
 let source=type==='link'?{type,h,url:rp('Url').value.trim(),download:rp('Alt').value.trim()}:{type,h,path:rp('Path').value.trim()};
 const file=rp('File').files[0];
 if(rpIsLink(type)){
  source={type,url:rp('Share').value.trim(),download:rp('Get').value.trim()};
  try{rpPreviewLink(type,source.url)}catch(err){rp('Status').textContent=err.message;return}
 }
 const note=(hls||rpIsLink(type))?' Link sumber dapat dibagikan di luar situs.'+(source.download?' Tombol unduh aktif.':' Tanpa tombol unduh.'):' Video dapat diunduh.';
 if(!confirm('Terbitkan replay “'+selected().title+'” '+(selected().free?'untuk umum':'untuk pemegang tiket acara ini')+'?'+note))return;
 rpLock(true);rp('Status').textContent='Menyiapkan replay…';
 try{
  if(type==='upload'){
   source=await rpUpload(file);
   rp('Method').value='storage';rp('Path').value=source.path;rp('Height').value=source.h
  }
  const result=await api('replay.publish',{event,source});
  if(event!==pick.value)return;
  replayRow=result.replay;rpView();msg('Replay terbit di /replay. Tiket lama tetap berlaku.')
 }catch(e){rp('Status').textContent=e.message}
 finally{rpLock(false)}
};
rp('Hide').onclick=()=>task(async()=>{
 const event=pick.value;
 if(!confirm('Sembunyikan replay? Tiket dan file tetap disimpan.'))return;
 await api('replay.hide',{event});
 if(pick.value===event){selected().replayActive=false;await select()}
},rp('Hide'));
window.addEventListener('beforeunload',e=>{if(rpBusy){e.preventDefault();e.returnValue=''}});


task(async()=>{if(!window.supabase||!window.SB_URL||!window.SB_ANON)throw Error('Periksa koneksi dan config.js.');sb=supabase.createClient(SB_URL,SB_ANON);await start()});
