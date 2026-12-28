window.tdUpdatePanel=async function(host,zone,sb){
 const piko=zone==='piko',name=piko?'Piko':'TrishaaDaily',other=piko?'TrishaaDaily':'Piko'
 const root=document.createElement('div')
 host.replaceChildren(root)
 const ui=root.attachShadow({mode:'open'})
 ui.innerHTML=`<style>
 :host{display:block;--tone:${piko?'#7351cf':'#ab3369'};--tint:${piko?'#9878ff21':'#ff8abc1c'}}
 section{font:14px/1.55 system-ui;max-width:760px;border:1px solid #92889f45;border-radius:22px;padding:clamp(16px,4vw,30px);background:var(--tint)}
 small{letter-spacing:1.6px;font-size:11px;font-weight:750}h2{margin:4px 0;font-size:26px}p{margin:6px 0 16px}
 fieldset{padding:0;margin:0;border:none;min-width:0}label{display:flex;align-items:center;gap:12px;padding:12px 14px;border:1px solid #9489ac52;border-radius:14px;margin-bottom:8px;cursor:pointer}
 label:has(:checked){background:var(--tint);border-color:var(--tone)}b{display:block;font-size:15px}input{accent-color:var(--tone);flex:none}
 .row{display:flex;gap:8px;flex-wrap:wrap}.row label{flex:1;min-width:106px}button{font:inherit;font-weight:700;border-radius:22px;padding:10px 18px;background:transparent;border:1px solid #988bab88;color:inherit;cursor:pointer}
 #send{background:var(--tone);color:white;border:none}output{display:block;margin-top:14px}button:disabled{opacity:.5}
 </style><section><small>${name.toUpperCase()} / UPDATE WEB</small><h2>Pembaruan ${name}</h2>
 <p>Berlaku untuk ${piko?'Playland dan semua halaman game':'beranda dan halaman streaming'}. Pengunjung ${other} hanya melihat ajakan opsional.</p>
 <form hidden><fieldset><div class="row"><label><input type="radio" name="trigger" value="auto">Otomatis</label><label><input type="radio" name="trigger" value="manual">Manual</label></div>
 <p id="hint"></p>
 <label><input type="radio" name="mode" value="silent"><span><b>Silent</b>Tunggu 10 detik tanpa interaksi, lalu hitung mundur 5 detik.</span></label>
 <label><input type="radio" name="mode" value="optional"><span><b>Optional</b>Pengunjung memilih kapan memuat ulang.</span></label>
 <label><input type="radio" name="mode" value="force"><span><b>Force</b>Hitung mundur 5 detik tanpa tombol tunda. Tetap tunggu aktivitas penting selesai.</span></label>
 <div class="row"><button type="submit">Simpan pengaturan</button><button type="button" id="send">Kirim</button></div>
 </fieldset></form><output role="status">Memuat pengaturan…</output></section>`
 const $=s=>ui.querySelector(s),form=$('form'),out=$('output'),send=$('#send')
 async function request(data={}){
  const {data:{session}}=await sb.auth.getSession()
  if(!session)throw Error('Masuk lagi sebagai pemilik.')
  const res=await fetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'owner',op:'zoneUpdate',zone,...data}),signal:AbortSignal.timeout(13000)})
  const result=await res.json()
  if(!res.ok&&result.error==='Permintaan tidak valid.')throw Error('Versi panel dan API belum cocok. Muat ulang panel setelah deployment selesai.')
  if(!res.ok||result.zone!==zone)throw Error(result.error||'Periksa pemasangan update-zona.sql.')
  return result
 }
 function render(r){
  form.elements.trigger.value=r.automatic?'auto':'manual'
  form.elements.mode.value=r.mode
  form.hidden=false;form.onchange()
  out.textContent=r.sent_at?'Kiriman terakhir · '+r.sent_mode+' · '+new Date(r.sent_at).toLocaleString('id-ID'):'Belum ada kiriman manual.'
 }
 form.onchange=()=>{
  send.hidden=form.elements.trigger.value==='auto'
  $('#hint').textContent=send.hidden?'Setelah disimpan, perubahan area ini terdeteksi saat deploy berhasil.':'Simpan untuk mematikan deteksi otomatis area ini. Kirim sekaligus menyimpan dan memberi tahu tab yang sudah terbuka.'
 }
 async function save(sendNow){
  const mode=form.elements.mode.value,automatic=form.elements.trigger.value==='auto'
  if(sendNow&&(automatic||!confirm('Kirim '+mode.toUpperCase()+' ke '+name+' sekarang?')))return
  $('fieldset').disabled=true
  try{const r=await request({mode,automatic,send:sendNow});render(r);out.textContent=(sendNow?'Notifikasi dikirim. ':'Pengaturan disimpan. ')+out.textContent}
  catch(e){out.textContent=e.message}finally{$('fieldset').disabled=false}
 }
 form.onsubmit=e=>{e.preventDefault();save(false)}
 send.onclick=()=>save(true)
 try{render(await request())}catch(e){out.textContent=e.message}
}
