'use strict';
const $=q=>document.querySelector(q),tabs=[...document.querySelectorAll('[data-tab]')],dlg=$('dialog');
let sb,tab='online',data=null,busy=false,updated='',active=false;
const el=(t,v,cls='')=>{const a=document.createElement(t);a.textContent=v;a.className=cls;return a};
const date=v=>new Date(v).toLocaleString('id-ID',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const labels={online:['Nama','Email','Role','Halaman / Tab','Perangkat','IP','Aktif','Aksi'],blocks:['Nama','Berakhir','Aksi'],history:['Nama','Aktivitas','Perangkat','Waktu']};
async function api(op,extra={}){
 sb??=window.supabase.createClient(window.SB_URL,window.SB_ANON);
 const {data:{session}}=await sb.auth.getSession();
 if(!session)throw Error('Masuk lewat Panel admin terlebih dahulu.');
 const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'admin.monitor',op,...extra}),cache:'no-store',signal:AbortSignal.timeout(12000)});
 const d=await r.json();if(!r.ok)throw Error(d.error||'Periksa akses admin.');return d
}
function action(row,op,label){
 const b=el('button',label,op==='block'?'danger':'');
 b.onclick=()=>{
  $('dialog h2').textContent=label+' · '+row.name+'?';
  $('dialog p').textContent=op==='kick'?'Login ini akan dikeluarkan. Tiket tetap berlaku.':op==='unblock'?'Izinkan kembali akses streaming.':row.account?'Semua sesi streaming akun ini akan dibatasi. Tiket tetap berlaku.':'Hanya browser tamu ini yang dibatasi. Menghapus cookie dapat mengakhiri pembatasan.';
  $('dialog select').hidden=op!=='block';dlg.returnValue='';
  dlg.onclose=async()=>{if(dlg.returnValue!=='ok'||active)return;active=true;
   try{await api(op,{ref:row.ref,minutes:Number($('dialog select').value)});await refresh(true)}
   catch(e){$('#error').textContent=e.message}finally{active=false}
  };dlg.showModal()
 };return b
}
function render(){
 if(!data)return;
 const full=$('#details').checked,term=$('#q').value.trim().toLowerCase();
 $('#privacy').hidden=tab!=='online';
 $('#count').textContent=data.online.length+' online';
 tabs.forEach(b=>b.setAttribute('aria-selected',String(b.dataset.tab===tab)));
 const head=document.createElement('tr');for(const h of labels[tab])head.append(el('th',h));$('thead').replaceChildren(head);
 const fragment=document.createDocumentFragment();let shown=0;
 for(const r of data[tab]){
  const tr=document.createElement('tr');
  function cell(v,sub,cls=''){
   const td=document.createElement('td'),box=el('div',v||'—',cls);td.dataset.label=labels[tab][tr.children.length];if(sub)box.append(el('small',sub));td.append(box);tr.append(td);return box
  }
  cell(r.name||r.label,tab==='online'?(r.blocked?'Diblokir':r.watching?'Ruang nonton':'Menjelajah'):'');
  if(tab==='online'){
   cell(r.email?(full?r.email:'••••'):'—');const role=cell(r.account?'Viewer':'Tamu');if(r.member)role.append(el('span','MEMBER','memberTag'));cell(r.title,r.page);cell(r.device);
   cell(r.ip?(full?r.ip:'••••'):'—');cell(r.age+' dtk lalu','','good');
   const actions=cell(' ');if(r.account)actions.append(action(r,'kick','Putus sesi'));
   if(!r.blocked)actions.append(action(r,'block','Blokir'))
  }else if(tab==='blocks'){cell(date(r.until));cell(' ').append(action(r,'unblock','Buka blokir'))}
  else{cell(r.activity);cell(r.device);cell(date(r.at_time))}
  if(!term||tr.textContent.toLowerCase().includes(term)){fragment.append(tr);shown++}
 }
 $('tbody').replaceChildren(fragment);$('#tip').hidden=!!shown;$('#tip').textContent=term?'Tidak ada hasil.':'Belum ada data.';
 $('#stamp').textContent=shown+' baris · '+data.online.filter(r=>r.watching).length+' di ruang nonton · '+updated
}
async function refresh(force=false){
 if((busy||active||document.hidden||dlg.open)&&!force)return;
 busy=true;$('#refresh').disabled=true;
 try{data=await api('list');updated=new Date().toLocaleTimeString('id-ID');$('#panel').hidden=false;$('#error').textContent='';render()}
 catch(e){data=null;$('#panel').hidden=true;$('tbody').replaceChildren();$('#count').textContent='— online';$('#error').textContent=e.message}
 finally{busy=false;$('#refresh').disabled=false}
}
tabs.forEach(b=>b.onclick=()=>{tab=b.dataset.tab;$('#q').value='';render()});
$('#refresh').onclick=()=>refresh();$('#q').oninput=render;$('#details').onchange=render;
document.addEventListener('visibilitychange',()=>{if(document.hidden){$('#details').checked=false;render()}else refresh()});
setInterval(refresh,5000);refresh()
