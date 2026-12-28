'use strict';
(()=>{
 const $=k=>document.getElementById('fb'+k),admin=!!document.getElementById('feedbackAdmin');
 const params=new URLSearchParams(location.search),target=params.get('acara')||'';
 const text=(tag,value,cls='')=>{const x=document.createElement(tag);x.textContent=value;x.className=cls;return x};
 const note=message=>{$('Notice').textContent=message};
 const date=value=>new Date(value).toLocaleString('id-ID',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
 if(!admin&&target==='piko'&&document.body.dataset.feedback!=='piko'){location.replace('/feedback-piko');return}
 let offset=0,epoch=0,mine=false,area=admin?'all':document.body.dataset.feedback||'streaming';
 async function api(action,data={}){
  data={...data,area};
  if(admin)return window.tdAdminApi('feedback.'+action,data);
  const r=await fetch('/api/stream',{method:'POST',headers:{'Content-Type':'application/json','X-TD':'1'},body:JSON.stringify({action:'feedback.'+action,...data}),cache:'no-store'});
  if(r.status===401){
   $('Login').hidden=false;$('Form').hidden=$('User').hidden=$('Mine').hidden=true;$('Ready').classList.add('guest');mine=false;offset=0;$('Items').replaceChildren();$('Heading').textContent='Feedback publik';
   throw Error('Masuk kembali untuk mengirim feedback.')
  }
  const x=await r.json();if(!r.ok)throw Error(x.error||'Feedback tidak tersedia.');return x
 }
 function row(item){
  const box=text('article','','fb-item');
  const head=text('div','','spread');
  head.append(text('strong','@'+item.username),text('small',date(item.created_at)));
  const meta=text('div','','row');
  const stars=text('span','★'.repeat(item.rating)+'☆'.repeat(5-item.rating),'fb-score');
  stars.setAttribute('aria-label',item.rating+' dari 5 bintang');
  meta.append(stars,text('span',item.reply?'Dibalas':'Menunggu balasan','pill '+(item.reply?'mint':'soft')));
  const sub=[item.fb_area==='piko'?'Piko':'Streaming',item.fb_topic||item.category,item.td_events?.title,item.fb_public?'Publik':'Pribadi'].filter(Boolean).join(' · ');
  box.append(head,meta,text('small',sub),text('p',item.body,'fb-body'));
  if(item.reply){
   const answer=text('div','','fb-answer');
   answer.append(text('strong','Admin TrishaaDaily'),text('p',item.reply,'fb-body'),text('small',date(item.replied_at)));
   box.append(answer)
  }
  if(admin){
   const line=text('div','','actions'),toggle=text('button',item.reply?'Edit balasan':'Balas','soft'),remove=text('button','Hapus','danger');
   const form=text('form',''),reply=text('textarea',''),save=text('button','Kirim balasan'),info=text('div','','notice');
   info.role='status';reply.required=true;reply.maxLength=2000;reply.rows=3;reply.value=item.reply||'';
   reply.placeholder=(item.fb_public?'Balasan publik untuk @':'Balasan pribadi untuk @')+item.username;reply.setAttribute('aria-label',reply.placeholder);
   form.hidden=true;form.append(reply,save);line.append(toggle,remove);box.append(line,form,info);
   toggle.onclick=()=>{form.hidden=!form.hidden;toggle.textContent=form.hidden?(item.reply?'Edit balasan':'Balas'):'Batal';if(!form.hidden)reply.focus()};
   async function mutate(action,body){
    save.disabled=remove.disabled=toggle.disabled=true;info.textContent='';
    try{await api(action,{id:item.id,...body});await refresh(action==='delete'?'Feedback dihapus.':'Balasan tersimpan.')}
    catch(e){info.textContent=e.message}
    finally{save.disabled=remove.disabled=toggle.disabled=false}
   }
   form.onsubmit=e=>{e.preventDefault();if(!reply.value.trim()){info.textContent='Isi balasan dulu.';return}mutate('reply',{text:reply.value.trim()})};
   remove.onclick=()=>{if(confirm('Hapus feedback dari @'+item.username+' beserta balasan admin? Tindakan ini tidak bisa dibatalkan.'))mutate('delete',{})}
  }
  return box
 }
 async function refresh(message=''){
  const seq=++epoch;
  $('Refresh').disabled=true;note('Memuat feedback…');
  try{
   const result=await api(admin||mine?'list':'public',{offset,pending:admin&&$('Pending').checked});
   if(seq!==epoch)return;
   if(!result.items.length&&offset){offset-=12;return refresh(message)}
   if(admin)$('Page').textContent='Halaman '+(1+offset/12);
   else{
    const selected=$('User').hidden?target:$('Event').value;
    const logged=!!result.username;
    $('Login').hidden=logged;$('Form').hidden=$('User').hidden=$('Mine').hidden=!logged;
    $('Ready').classList.toggle('guest',!logged);
    $('User').textContent=logged?'@'+result.username:'';
    $('Mine').textContent=mine?'Semua feedback':'Pesan saya';
    $('Heading').textContent=mine?'Pesan saya':'Feedback publik';
    $('Event').replaceChildren(new Option('Streaming secara umum',''),...result.events.map(e=>new Option(e.title,e.id,false,e.id===selected)))
   }
   $('Items').replaceChildren(...result.items.map(row));
   if(!result.items.length)$('Items').append(text('p',admin?($('Pending').checked?'Semua pesan sudah dibalas.':'Belum ada feedback masuk.'):'Feedback dan balasan admin akan muncul di sini.','fb-empty'));
   $('Prev').hidden=!offset;$('Next').hidden=!result.more;note(message)
  }catch(e){if(seq===epoch)note(message?message+' '+e.message:e.message)}
  finally{if(seq===epoch)$('Refresh').disabled=false}
 }
 $('Refresh').onclick=()=>refresh();
 $('Prev').onclick=()=>{offset=Math.max(0,offset-12);refresh()};
 $('Next').onclick=()=>{offset+=12;refresh()};
 if(admin){
  const filter=text('select','');
  filter.setAttribute('aria-label','Sumber feedback');
  filter.style.cssText='width:auto;max-width:100%;padding:9px 14px;border-radius:14px';
  filter.append(new Option('Semua sumber','all'),new Option('Streaming','streaming'),new Option('Piko','piko'));
  document.querySelector('#feedbackAdmin h2').textContent='Feedback';
  $('Page').before(filter);
  filter.onchange=()=>{area=filter.value;offset=0;refresh()};
  $('Pending').onchange=()=>{offset=0;refresh()};
  window.tdFeedbackAdmin=()=>{offset=0;return refresh()};return
 }
 $('Mine').onclick=()=>{mine=!mine;offset=0;refresh()};
 $('Enter').href=area==='piko'?'/streaming?masuk=feedback&ulasan=piko':'/streaming?masuk=feedback'+(target?'&ulasan='+encodeURIComponent(target):'');
 const scale=['Pilih 1 sampai 5 bintang','Sangat kecewa','Kurang puas','Cukup','Puas','Puas banget'];
 function paint(n){
  $('Scale').textContent=scale[n];
  Array.from($('Stars').children).forEach((star,i)=>star.classList.toggle('chosen',i<n))
 }
 for(let n=1;n<=5;n++){
  const label=text('label',''),input=document.createElement('input');
  input.type='radio';input.name='rating';input.value=n;input.required=true;
  input.setAttribute('aria-label',n+' bintang · '+scale[n]);input.onchange=()=>paint(n);
  label.append(input,text('span','★'));$('Stars').append(label)
 }
 $('Text').oninput=()=>{$('Chars').textContent=$('Text').value.length+'/1500'};
 $('Form').onsubmit=async e=>{
  e.preventDefault();const f=e.currentTarget,d=Object.fromEntries(new FormData(f));
  if(d.publish!=='on'){note('Setujui publikasi terlebih dahulu.');return}
  if(!d.text.trim()){note('Tulis pesan sebelum mengirim.');$('Text').focus();return}
  const button=f.querySelector('button');button.disabled=true;note('Mengirim…');
  try{
   await api('send',{...d,publish:d.publish==='on',rating:Number(d.rating)});mine=false;
   f.reset();paint(0);$('Text').oninput();offset=0;
   await refresh('Feedback terkirim. Terima kasih!');$('Notice').scrollIntoView({block:'nearest'})
  }catch(e){note(e.message)}
  finally{button.disabled=false}
 };
 window.addEventListener('pageshow',e=>{if(e.persisted)refresh()});
 refresh()
})();
