(()=>{
 'use strict';
 const pc=k=>document.getElementById('pc'+k),api=(name,b)=>window.tdAdminApi('popup.'+name,b);
 let target='',slot=1,rows=[],image='',loaded=false,dirty=false,busy=false;
 const selected=()=>rows.find(r=>r.slot===slot);
 const eventMode=()=>pc('Target').value==='event';
 const destination=()=>eventMode()?pc('Event').value:pc('Target').value;
 const msg=t=>{pc('Status').textContent=t};
 function lock(on){
  busy=on;
  for(const k of ['Target','Event','Reload'])pc(k).disabled=on;
  for(const x of pc('Form').elements)x.disabled=on||!loaded;
  for(const x of pc('Slots').children)x.disabled=on
 }
 function render(){
  const t=pc('Title').value.trim(),d=pc('Desc').value.trim();
  pc('Name').textContent=t||'Judul pop-up';pc('Text').textContent=d;
  pc('Number').textContent='TRISHAADAILY'+(eventMode()?' / KARTU '+slot:'');
  pc('Img').hidden=pc('Photo').hidden=pc('ClearImage').hidden=!image;
  const limit=image?360:3000;
  pc('Desc').maxLength=limit;
  pc('Desc').rows=image?4:7;
  pc('Count').textContent=pc('Desc').value.length+' / '+limit+' karakter'+(image?' dengan foto':' tanpa foto');
  if(image&&pc('Img').getAttribute('src')!==image)pc('Img').src=image;
  if(!image)pc('Img').removeAttribute('src')
 }
 function choose(n){
  slot=n;dirty=false;
  const c=selected();image=c?.image||'';
  pc('Title').value=c?.title||'';pc('Desc').value=c?.description||'';pc('File').value='';
  pc('Heading').textContent='Kartu '+slot;pc('State').textContent=c?(c.enabled?'Tayang':'Disembunyikan'):'Kosong';
  pc('Save').textContent=c?'Simpan perubahan':'Terbitkan';
  pc('Toggle').hidden=pc('Delete').hidden=!c;pc('Toggle').textContent=c?.enabled?'Sembunyikan':'Tampilkan';
  pc('Slots').replaceChildren();
  for(let i=1;i<=(eventMode()?2:1);i++){
   const x=rows.find(r=>r.slot===i),button=document.createElement('button');
   button.type='button';button.setAttribute('aria-pressed',String(i===slot));
   button.textContent=i+' / '+(x?((x.enabled?'Tayang':'Tersembunyi')+' - '+x.title):'Kosong');
   button.onclick=()=>{if(i!==slot&&(!dirty||confirm('Buang perubahan yang belum disimpan?'))){choose(i);msg('')}};
   pc('Slots').append(button)
  }
  render()
 }
 async function run(fn){
  if(busy)return;
  lock(true);msg('');
  try{await fn()}catch(e){msg(e.message||'Gagal memuat kartu.');pc('Reload').hidden=loaded}
  finally{lock(false)}
 }
 function syncTarget(){
  pc('EventBox').hidden=!eventMode();
  pc('Hint').textContent=eventMode()?'Maksimal dua kartu per acara. Setelah kartu 1 ditutup, kartu 2 muncul. Hanya kartu yang tayang yang ditampilkan.':'Satu kartu untuk halaman ini. Simpan perubahan untuk memperbarui kartu yang sama.'
 }
 async function load(){
  target=destination();syncTarget();loaded=false;rows=[];choose(1);lock(true);
  pc('Reload').hidden=true;
  if(!target){msg('Belum ada acara. Buat acara di Streaming terlebih dahulu.');return}
  msg('Memuat kartu...');
  const data=await api('list',{target});
  rows=data.cards;loaded=true;choose(1);msg('Kartu muncul saat halaman pertama dibuka dan setiap refresh. Kembali ke halaman yang sama di tab ini tidak mengulang kartu.')
 }
 function change(){
  if(dirty&&!confirm('Buang perubahan yang belum disimpan?')){
   pc('Target').value=['home','stream'].includes(target)?target:'event';
   if(eventMode())pc('Event').value=target;
   syncTarget();return
  }
  void run(load)
 }
 pc('Target').onchange=pc('Event').onchange=change;
 window.tdPopupAdmin=()=>run(async()=>{
  if(dirty)return msg('Perubahan belum disimpan.');
  pc('Reload').hidden=true;loaded=false;
  const prior=pc('Event').value;
  const data=await window.tdAdminApi('list');
  const options=data.events.map(e=>new Option((e.replayActive?'[Replay] ':e.state==='live'?'[Live] ':e.state==='ended'?'[Selesai] ':'[Jadwal] ')+e.title+' / '+new Date(e.starts).toLocaleDateString('id-ID'),e.id));
  pc('Event').replaceChildren(...options);
  if(data.events.some(e=>e.id===prior))pc('Event').value=prior;
  await load()
 });
 pc('Reload').onclick=window.tdPopupAdmin;
 async function compress(f){
  if(!f||!['image/jpeg','image/png','image/webp'].includes(f.type)||f.size>15*1024*1024)throw Error('Gunakan JPG, PNG atau WebP hingga 15 MB.');
  const img=new Image(),url=URL.createObjectURL(f);
  try{
   img.src=url;await img.decode();
   if(!img.naturalWidth||img.naturalWidth*img.naturalHeight>55000000)throw Error('Resolusi terlalu besar. Coba foto lebih kecil.');
   const canvas=document.createElement('canvas');
   let scale=Math.min(1,1200/Math.max(img.naturalWidth,img.naturalHeight));
   for(let i=0;i<6;i++){
    canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='#fff4f8';ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.drawImage(img,0,0,canvas.width,canvas.height);
    const result=canvas.toDataURL('image/jpeg',.86-i*.045);
    if(result.startsWith('data:image/jpeg;')&&result.length<250000)return result;
    scale*=.83
   }
   throw Error('Foto terlalu besar setelah diperkecil.')
  }finally{URL.revokeObjectURL(url)}
 }
 pc('ClearImage').onclick=()=>{
  image='';pc('File').value='';dirty=true;render();msg('Foto dilepas. Simpan untuk menerapkan perubahan.')
 };
 pc('File').onchange=()=>{
  const f=pc('File').files[0];if(!f)return;
  pc('File').value='';
  if(pc('Desc').value.length>360){msg('Untuk menambah foto, ringkas deskripsi hingga 360 karakter. Teks tetap tersimpan di editor.');return}
  void run(async()=>{msg('Menyiapkan foto...');image=await compress(f);dirty=true;render();msg('Foto siap. Simpan untuk menerbitkan perubahan.')})
 };
 pc('Title').oninput=pc('Desc').oninput=()=>{dirty=true;render()};
 function draft(){
  const title=pc('Title').value.trim(),description=pc('Desc').value.trim();
  if(!title)throw Error('Isi judul terlebih dahulu.');
  return {slot,title,description,image:image||null,enabled:selected()?.enabled??true}
 }
 pc('Preview').onclick=()=>run(async()=>{
  const list=rows.filter(x=>x.slot!==slot&&x.enabled).concat(draft()).sort((a,b)=>a.slot-b.slot);
  window.tdCardPreview(list)
 });
 function apply(card){
  rows=rows.filter(r=>r.slot!==slot);
  if(card)rows.push(card);
  choose(slot)
 }
 pc('Form').onsubmit=e=>{
  e.preventDefault();
  void run(async()=>{
   const body=draft();
   const {card}=await api('save',{target,...body});apply(card);
   msg(card.enabled?'Kartu diterbitkan.':'Perubahan disimpan. Klik Tampilkan untuk menerbitkan.')
  })
 };
 pc('Toggle').onclick=()=>run(async()=>{
  if(dirty&&!confirm('Buang perubahan dan ganti status kartu tersimpan?'))return;
  const {card}=await api('toggle',{target,slot,enabled:!selected().enabled});
  apply(card);msg(card.enabled?'Kartu ditampilkan.':'Kartu disembunyikan.')
 });
 pc('Delete').onclick=()=>run(async()=>{
  if(!confirm('Hapus kartu '+slot+' dan fotonya?'))return;
  await api('remove',{target,slot});apply(null);msg('Kartu dihapus.')
 });
 window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue=''}});
 lock(false)
})();
