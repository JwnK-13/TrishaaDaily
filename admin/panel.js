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
async function photos(){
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
submit('#create',async(d,f)=>{const {event}=await api('create',{...d,input:d.input.trim().toLowerCase(),starts:new Date(d.starts).toISOString()});f.reset();await adminList(true,event.id);msg('Acara terjadwal. Token sudah bisa dibuat.')});
function clearCodes(){$('#codes').value='';$('#newCodes').hidden=true}
async function select(){
 clearCodes();const ev=selected();$('#controls').hidden=!ev;if(!ev)return;
 $('#connect').hidden=!!ev.input_id||ev.state!=='scheduled';$('#connect').reset();
 $('#state').textContent=labels[ev.state]+(ev.input_id?' · Terhubung':' · Belum ada input');$('#issue').hidden=ev.state==='ended';
 for(const b of all('[data-state]'))b.hidden=b.dataset.state===ev.state||(b.dataset.state==='live'&&!ev.input_id);
 offset=0;await passes()
}
pick.onchange=()=>task(select);
all('[data-state]').forEach(b=>b.onclick=()=>task(async()=>{
 if(!confirm('Ubah status '+selected().title+' menjadi '+labels[b.dataset.state]+'?'))return;
 await api('state',{event:pick.value,state:b.dataset.state});await adminList()
},b));
submit('#connect',async d=>{
 if(!confirm('Hubungkan input ini secara permanen ke acara yang dipilih?'))return;
 await api('connect',{event:pick.value,input:d.input.trim().toLowerCase()});await adminList();msg('Live Input terverifikasi.')
});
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
task(async()=>{if(!window.supabase||!window.SB_URL||!window.SB_ANON)throw Error('Periksa koneksi dan config.js.');sb=supabase.createClient(SB_URL,SB_ANON);await start()});
