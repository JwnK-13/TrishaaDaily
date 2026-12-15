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
async function tab(t){
 for(const b of all('[data-tab]')){const on=b.dataset.tab===t;b.classList.toggle('active',on);$('#'+b.dataset.tab).hidden=!on}
 if(t==='gallery')await photos();
 else if(t==='replay')await replays();
 else if(t==='schedule')await tdLoad();
 else if(t==='tdNews')await loadNews();
 else await adminList(t==='live')
}
all('[data-tab]').forEach(b=>b.onclick=()=>task(()=>tab(b.dataset.tab)));
async function start(){
 const {session}=await unwrap(sb.auth.getSession());if(!session)return;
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
 pick.replaceChildren(...events.map(e=>new Option(e.title+' · '+new Date(e.starts).toLocaleString('id-ID'),e.id)));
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
function renderSource(){
 const type=source.value,video=type==='video',local=video||type==='photo';
 $('#linksBox').hidden=local;$('#filesBox').hidden=!local;
 field('youtube').disabled=local;asset.disabled=!local;
 asset.multiple=video;asset.accept=video?'video/mp4':'image/jpeg,image/png,image/webp';
 $('#fileHint').textContent=video?'Pilih 1–5 MP4 sekaligus, maks. 50 MB per file. Gunakan video yang sama dengan resolusi berbeda. MP4 H.264 + AAC disarankan.':'Pilih satu JPG, PNG atau WebP, maks. 50 MB.';
 $('#existing').textContent=savedMedia?.kind===type?'Tersimpan · '+savedMedia.files.map(f=>f.h?f.h+'p':'Foto').join(' / ')+'. Kosongkan untuk mempertahankan file. Pilihan baru mengganti semua versi.':'';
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
 version++;editor.reset();savedMedia=ev?.media||null;source.value=savedMedia?.kind||(ev?.youtube_vod?'vod':'live');renderSource();editId=ev?.id||null;cover=ev?.cover_path||null;ratio=ev?.cover_ratio||null;imageBlob=null;
 field('title').value=ev?.title||'';field('starts').value=ev?localDate(ev.starts):'';
 field('youtube').value=ev?.youtube_id?'https://youtu.be/'+ev.youtube_id:'';
 field('description').value=ev?.description||'';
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
 const data={event,title:d.title,description:d.description,youtube:d.youtube,starts:new Date(d.starts).toISOString(),cover,ratio:aspect};
 const kind=source.value,files=[...asset.files];data.vod=kind==="vod";
 const lock=[source,asset,pick,$('#cancelEdit'),$('#editEvent'),$('#removePhoto'),$('#poster')];lock.forEach(x=>x.disabled=true);
 try{
  data.media=await uploadMedia(kind,files);
  if(blob){
   const name='stream-covers/'+crypto.randomUUID()+'.jpg';
   msg('Mengunggah poster…');
   await unwrap(sb.storage.from('photos').upload(name,blob,{contentType:'image/jpeg',cacheControl:'3600'}));
   cover=data.cover=name;imageBlob=null
  }
  const result=await api(event?'edit':'create',data);
  loadForm();await adminList(true,result.event.id);msg(event?'Perubahan disimpan. Token lama tetap berlaku.':'Acara dibuat. Pilih jumlah token di bawah.');
  $('#pick').scrollIntoView({block:'center'})
 }finally{lock.forEach(x=>x.disabled=false);asset.disabled=!["video","photo"].includes(source.value)}
});
function clearCodes(){$('#codes').value='';$('#newCodes').hidden=true}
async function select(){
 clearCodes();const ev=selected();$('#controls').hidden=!ev;if(!ev)return;
 $('#state').textContent=labels[ev.state]+(ev.media?' · '+(ev.media.kind==='photo'?'Foto':'MP4'):ev.youtube_id?' · YouTube':' · Link belum diisi');
 $('#viewEvent').href='/streaming/'+ev.id;
 $('#issue').hidden=ev.state==='ended';
 for(const b of all('[data-state]'))b.hidden=b.dataset.state===ev.state||(b.dataset.state==='live'&&!ev.media&&!ev.youtube_id);
 offset=0;await passes()
}
pick.onchange=()=>{if(editId&&editId!==pick.value)loadForm();task(select)};
all('[data-state]').forEach(b=>b.onclick=()=>task(async()=>{
 if(!confirm('Ubah status '+selected().title+' menjadi '+labels[b.dataset.state]+'?'))return;
 await api('state',{event:pick.value,state:b.dataset.state});await adminList()
},b));
submit('#issue',async d=>{
 if($('#codes').value&&!confirm('Sudah menyalin kode sebelumnya? Kode lama akan disembunyikan.'))return;
 const ev=selected();pick.disabled=true;
 try{
 const {codes}=await api('issue',{event:ev.id,count:Number(d.count)});
 $('#batchTitle').textContent=ev.title+' · '+codes.length+' token';$('#codes').value=codes.join('\n');$('#newCodes').hidden=false;offset=0;await passes()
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
const newsAudience=v=>v==='stream'?'Streaming & panggung':'Semua kecuali katalog';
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
   item.append(el('strong',state+' · '+newsAudience(row.audience)),el('p',row.body),el('small',tdFmt(row.starts_at)+' hingga '+tdFmt(end)));
   actions.append(btn('Pakai ulang',async()=>{
    nf.body.value=row.body;nf.minutes.value=String(row.minutes);nf.audience.value=row.audience;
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
  output.textContent=input.starts_at?'Dijadwalkan untuk '+tdFmt(row.starts_at):'Pesan terkirim ke '+newsAudience(input.audience).toLowerCase()+'.';
  newsForm.reset();newsChanged();await loadNews()
 }catch(err){output.textContent='Cek riwayat sebelum mencoba lagi. '+err.message}
 finally{newsBusy=false;previewNews()}
};
setInterval(()=>{if(!document.hidden&&!$('#app').hidden&&!$('#tdNews').hidden&&!$('#newsList').contains(document.activeElement))loadNews()},30000);

task(async()=>{if(!window.supabase||!window.SB_URL||!window.SB_ANON)throw Error('Periksa koneksi dan config.js.');sb=supabase.createClient(SB_URL,SB_ANON);await start()});
                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               