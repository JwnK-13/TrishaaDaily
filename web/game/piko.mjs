import {inStrike,outer,tileID,region,entrance,tierName,migrate,heroes,buildings,people,recipes,story,lore,hash,gap,river,zone,elevation,ground,objectAt,objective,camps,stones,altars,startWorld,maxlife,near,step,dirs,journey} from './rimba-engine.mjs'
import {rankName,skillCap,rankBonus,tiers,modes,cleared,weekAt,cardPrice,oddsFor,boostAt,ranks,prices,output,first,skills,quests,dayAt,create,chances,cost,rate,inSlot,totalRate,skillOpen,claimable,update} from './roll-engine.mjs?v=eco10'
import {roster,pool,ids,ayoIds} from './collection.mjs?v=ayo-community1'
const embedded={}
const coverURL='oshitalk-cover.jpg'
const newPages=['roll','tebak','puzzle','brewek']
const names={tebak:'Tebak gambar',puzzle:'Puzzle',brewek:'Brewek',chat:'Community Chat',showcase:'Pameran Kartu',cardnews:'Kabar Kartu'}
const gameIds={tebak:'guess',puzzle:'puzzle',brewek:'tear'}
const navs={draw:'Roll',plot:'Plot',album:'Koleksi',tree:'Skill',path:'Rank',tasks:'Misi'}
const money=n=>Number(n).toLocaleString('id-ID',{maximumFractionDigits:2})
const personFor=id=>roster.find(o=>o.id===id)||{name:'Arsip',photo:'',archive:true}
const fullName=id=>esc(personFor(id).name)
const src=id=>embedded[id]||'cards/'+encodeURIComponent(personFor(id).photo)
const fic=pool.some(o=>o.demo)
const sample=fic?'Potret demo fiktif':(pool[0].rank!==undefined?ids.length+' kartu · 10 rarity':'Foto lokal')
const example=j=>ids[j%ids.length]
const imageTag=(id,cls='')=>id.startsWith('c-')?`<img class="${cls}" draggable="false" alt="" data-photo="${id}">`:`<img class="${cls}" draggable="false" alt="" src="${src(id)}">`

const coin='<i class="coin" aria-label="Koin"></i>'
const logoMark=`<svg viewBox="0 0 36 36" width="32" height="32" fill="none"><g transform="rotate(-17 18 18)" stroke="currentColor" stroke-width="2.7"><rect x="5" y="5" width="21" height="25" rx="4"/><rect x="10" y="9" width="21" height="25" rx="4" transform="rotate(30 20 22)" fill="var(--paper)"/></g><path d="M21 12Q21 20 29 21Q21 22 21 30Q20 22 13 21Q20 20 21 12" fill="currentColor"/></svg>`
let s,rev,offset=0,tab='draw',choosing=null,focusSlot=null,opened=null,reveal=false,selected=-1,odds=false,lock=false,profileMeta=null
const time=()=>Date.now()+offset
const emptySlot=state=>state.slots.indexOf(null)
function applyData(data,now){
 offset=now-Date.now()
 rev=data?.rev||0
 s=data?.state||create(now);s.skill[3]??=0;s.skill[4]??=0;s.spins??=s.draws||0;s.stats??={}
}
function dayReady(state){return quests.filter(([k,n],i)=>state.progress[k]>=n&&!state.claimed.includes(i)).length}
function banner(){
 return `<div class="balance">${rankChip(s.ladder)}<span>${coin} <b>${money(s.cash)}</b></span><span>+${money(totalRate(s)*boostAt(cfg,time()).income)}/dtk</span><a href="/bintang">★ ${me.u.balance}</a></div>`
}
let catalog=false,tier=-1,preview=null
const fixedSet=pool.some(o=>o.rank!==undefined)
const variant=id=>esc(personFor(id).version||'')
const focal=id=>id==='secret-shani'?83:id==='ss-melody'?6:32
const cardName=id=>fullName(id)+(variant(id)?' · '+variant(id):'')
function rangeFor(i){
 const values=pool.filter(o=>o.rank===i).map(o=>Math.round(o.income*85)/100)
 if(!values.length)return money(rate({skill:[0,0]}, {rank:i,member:example(0),lv:1}))
 const lo=Math.min(...values),hi=Math.max(...values)
 return money(lo)+(lo===hi?'':'–'+money(hi))
}
function frame(k,border='rarity'){
 if(!k)return ''
 const edge=[
  '',
  'M0 18V5Q0 0 5 0H18',
  'M0 22V9L9 0H22M3 12L12 3',
  'M0 24V13L5 8V4H9L13 0H25M1 10L10 1M6 14L13 7',
  'M0 26V16Q0 8 7 7Q8 0 16 0H29M3 17Q2 11 10 10Q11 2 17 3M0 8L8 0',
  'M0 30V18L4 14V7L9 3H16L19 0H34M1 15L10 6L19 4L8 12L5 21L1 23M1 8L8 1',
  'M0 40V21L4 16L2 11L10 2L16 4L21 0H37M2 27L9 9L26 3L14 12L11 18M2 4L12 14L19 11M4 32V24L9 18',
  'M0 42V23Q7 19 4 13Q2 6 10 6Q6 1 20 3L25 0H39M2 29L10 12Q13 9 19 10Q21 6 28 6M2 14Q15 18 15 4',
  'M0 44V21L5 16V7L7 5H16L21 0H44M1 30L10 21V10H21L30 1M2 17L17 2M5 5L10 10',
  'M0 46V22L7 15V7L15 7L22 0H46M2 32L13 21V11H23L34 1M3 14L18 0M4 5L12 13'
 ]
 const diamond=k>=3?'<path fill="currentColor" stroke="none" d="M3 0L6 3 3 6 0 3Z M0 23L1.5 26 0 29 -1.5 26Z"/>':''
 const extra=k>4?'<path fill="currentColor" stroke="none" d="M13 10Q13 16 18 16Q13 16 13 22Q13 16 8 16Q13 16 13 10Z"/>':''
 const corner=`<path d="${edge[k]||edge[6]}"/>${diamond}${extra}`
 const jewel=k>=8?'<path fill="currentColor" d="M39 134L37 127L44 131L50 124L56 131L63 127L61 134Z"/>':k===7?'<path fill="currentColor" d="M43 134L50 128L57 134L50 139Z"/>':k>=4?'<path fill="currentColor" d="M44 132L50 128L56 132L50 136Z"/>':''
 const effects=k===6
  ?'<path class="frameBolt" d="M13 18L25 8L20 25L31 20L15 42L19 27L10 31Z M78 88L90 76L85 94L96 89L80 111L84 96L75 100Z"/><path class="frameBolt" d="M7 67L16 58L13 72L21 68L9 85Z"/>'
  :k===7
  ?'<path class="ayoFiligree" d="M12 18Q28 6 42 15Q50 21 58 15Q73 6 88 18M12 122Q28 134 42 125Q50 119 58 125Q73 134 88 122"/><path class="ayoMark" d="M50 9L53 16L61 18L53 21L50 29L47 21L39 18L47 16Z"/>'
  :k===8
  ?'<ellipse class="frameOrbit" cx="50" cy="70" rx="43" ry="59"/><path class="frameShard" d="M8 49L14 38L20 51L14 64ZM80 91L87 78L94 93L87 106ZM42 8L50 1L58 8L50 16Z"/>'
  :k===9
  ?'<path class="framePrism" d="M10 19L17 5L24 19L17 33ZM76 112L84 96L92 112L84 128ZM42 132L50 119L58 132L50 139Z"/><ellipse class="ultraOrbit" cx="50" cy="70" rx="47" ry="64"/>'
  :''
 const adminMotif=border==='admin'?'<path d="M24 10L34 20L50 5L66 20L76 10L72 34H28Z" fill="currentColor" stroke="#fff1bd" stroke-width=".8"/><path d="M17 42Q7 70 22 105M83 42Q93 70 78 105" stroke="currentColor" stroke-width="2" fill="none"/>':''
 const exclusiveMotif=border==='exclusive'?'<path d="M50 4L57 19L74 11L69 29L91 31L75 43L91 57L70 61L78 81L58 73L50 94L42 73L22 81L30 61L9 57L25 43L9 31L31 29L26 11L43 19Z" fill="none" stroke="currentColor" stroke-width="1.3" opacity=".9"/>':''
 return `<svg aria-hidden="true" class="inlay ${border==='admin'?'inlayAdmin':border==='exclusive'?'inlayExclusive':''}" viewBox="0 0 100 140" fill="none" stroke="currentColor" stroke-width=".6" stroke-linejoin="round">
 <rect x="2.3" y="2.3" width="95.4" height="135.4" rx="4" opacity=".65"/>
 ${['translate(2 2)','translate(98 2) scale(-1 1)','translate(2 138) scale(1 -1)','translate(98 138) scale(-1 -1)'].map(t=>`<g transform="${t}">${corner}</g>`).join('')}${jewel}${effects}${adminMotif}${exclusiveMotif}</svg>`
}
function artCard(c,style=''){
 if(c.custom&&!roster.some(m=>m.id===c.member))roster.push(c.custom)
 const k=c.rank,meta=personFor(c.member),border=['admin','exclusive'].includes(c.custom?.border)?c.custom.border:'rarity'
 const borderFx=border==='admin'?'<i class="borderAura"></i><i class="borderCrown">♛</i>':border==='exclusive'?'<i class="borderAura"></i><i class="borderPearl">✧</i>':''
 const gems=k>=8?Array.from({length:k>=9?8:6},(_,j)=>`<i class="spark" style="--x:${[5,89,8,93,6,80,94,49][j]}%;--y:${[26,83,91,16,66,5,56,96][j]}%;--wait:-${(j*.47).toFixed(2)}s"></i>`).join(''):k===7?Array.from({length:3},(_,j)=>`<i class="spark ayoSpark" style="--x:${[12,88,50][j]}%;--y:${[16,84,5][j]}%;--wait:-${(j*.63).toFixed(2)}s"></i>`).join(''):''
 return `<div class="print grade${k} ${border!=='rarity'?'frame-'+border:''} ${style}" style="--focal:${focal(c.member)}%" aria-label="${cardName(c.member)} · ${label(c)}">
 <div class="innerprint">${imageTag(c.member)}<div class="etch"></div>
 <div class="byline"><small>${label(c)}</small><b style="font-size:${Math.min(13.6,115/meta.name.length)}cqw">${fullName(c.member)}</b>
 ${variant(c.member)?`<span>${variant(c.member)}</span>`:''}</div></div>
 ${frame(k,border)}${k>=8&&border==='rarity'?`<svg class="crestRails" viewBox="0 0 100 140" preserveAspectRatio="none" aria-hidden="true">${[0,1,2,3].map(j=>`<g transform="translate(${j%2*100} ${j>1?140:0}) scale(${j%2?-1:1} ${j>1?-1:1})"><path d="M2 67V18L18 2H41M4 53V24L24 4H34M2 14L7 9V3H14L9 7H3Z"/><path fill="currentColor" d="${k===9?'M1 40L4 32L7 40L4 48ZM4 12L12 4L12 9L9 12Z':'M1 40L4 34L5 44L3 49ZM3 4H11L3 12Z'}"/></g>`).join('')}</svg>`:''}${borderFx}${k===9?'<svg class="prism" viewBox="0 0 100 20" aria-hidden="true"><path d="M0 8H29L36 12H64L71 8H100M16 5L35 5L50 18L65 5H84" fill="none" stroke="#fff6cf"/><path d="M32 6L41 1H59L68 6L50 19Z" fill="#f2c6ff" stroke="#fffbd7"/><path d="M32 6L49 6L41 1M49 6L68 6L59 1M49 6L50 19L39 6" fill="#faffff"/><path d="M50 19L59 6H68" fill="#98e7ff"/></svg>':''}${gems}</div>`
}
function exhibit(id,r,j){
 const o=pool.find(a=>a.id===id)||pool[j%pool.length]
 return artCard({member:o.id,rank:o.rank??r})
}
function fan(){
 return `<div class="fan" aria-hidden="true">${exhibit('secret-zee',6,5)}${exhibit('ss-melody',8,3)}${exhibit('ayo-senyumlah-trisha',7,1)}</div>`
}
let book='roll'
function inBook(id){
 const idx=s.indexes?.[book]||{}
 return idx[id]||0
}
function shelf(){
 const order=new Map((s.discoveryOrder?.[book]||[]).map((id,i)=>[id,i]))
 const list=pool.filter(o=>tier<0||tier===o.rank).sort((a,b)=>a.rank-b.rank||Number(!inBook(a.id))-Number(!inBook(b.id))||(order.get(a.id)??-1)-(order.get(b.id)??-1))
 const books={roll:'OshiRoll',tear:'Brewek'}
 if(Object.keys(s.indexes?.legacy||{}).length)books.legacy='Arsip lama'
 return `<div class="line linehead"><div><h2>Indeks kartu</h2><p>${pool.filter(o=>inBook(o.id)).length} dari ${pool.length} kartu · ${book==='roll'?'Beli kartu melalui Roll':book==='tear'?'Buka paket di Brewek':'Temuan lama yang asalnya tidak tercatat'}</p></div><a class="muted" href="/brewek">Brewek ↗</a></div>
 <div class="filters">${Object.entries(books).map(([key,name])=>`<button data-do="book" data-book="${key}" class="${key===book?'picked':'muted'}">${name}</button>`).join('')}<button class="muted" data-do="mine">Koleksi saya</button></div>
 <div class="filters">${['Semua',...ranks].map((r,i)=>`<button class="sub ${tier===i-1?'picked':'muted'}" data-do="tier" data-num="${i-1}">${r}</button>`).join('')}</div>
 <div class="plots catalog">${list.map(o=>inBook(o.id)?`<button class="slot full" data-do="view" data-num="${pool.indexOf(o)}">${artCard({rank:o.rank,member:o.id})}<small>${ranks[o.rank]} · ×${inBook(o.id)}</small></button>`:`<div class="slot full"><div class="unknown" aria-label="Belum ditemukan">?</div><small>${ranks[o.rank]} · #${String(pool.indexOf(o)+1).padStart(3,'0')}</small></div>`).join('')}</div>`
}

function inspect(o){
 return `<div class="detail inspect">${artCard({rank:o.rank,member:o.id})}<div class="detailcopy"><span class="tag">Katalog · ${ranks[o.rank]}</span><h2>${fullName(o.id)}</h2><b>${variant(o.id)}</b><span>Lv. 1 · +${money(Math.round(o.income*85)/100)} koin/dtk</span><span>Harga · ${coin} ${money(cardPrice({member:o.id,rank:o.rank}))}</span><small>Pratinjau kartu. Kartu bisa dibeli saat muncul di Roll.</small></div></div>`
}

function portrait(){return `<div class="standin">${imageTag(ids.find(x=>x.includes('mythic-trisha'))||example(0))}</div><img alt="OshiTalk" src="${coverURL}" onload="this.previousElementSibling.hidden=true" onerror="this.hidden=true">`}
function skyline(){return ''}
function gameLogo(key){
 const paths={
  tebak:'<circle cx="29" cy="29" r="16"/><path d="M40 40L54 54M22 29h14M29 22v14"/><path d="M43 10l2 5 5 2-5 2-2 5-2-5-5-2 5-2z"/>',
  puzzle:'<path d="M12 12h12c-2-8 10-8 8 0h12v12c8-2 8 10 0 8v12H32c2-8-10-8-8 0H12V32c8 2 8-10 0-8z"/>',
  brewek:'<path d="M14 8h30l5 6v32H14z"/><path d="M20 18h18M20 25h18M20 32h12"/><path d="M36 8v12l5-4 5 4V8"/>'
 }
 return `<svg viewBox="0 0 64 64" aria-hidden="true" class="gameLogo"><defs><linearGradient id="g${key}" x2="1" y2="1"><stop stop-color="#f8c6e0"/><stop offset="1" stop-color="#8e77df"/></linearGradient></defs><rect x="3" y="3" width="58" height="58" rx="18" fill="url(#g${key})" opacity=".24"/><g fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${paths[key]}</g></svg>`
}
function ayoEvent(){
 const found=ayoIds.filter(id=>((s.indexes?.roll||s.index||{})[id]||s.indexes?.tear?.[id]||0)>0).length
 const done=found===ayoIds.length
 return `<a class="ayoEvent ${done?'complete':''}" href="/ayo-senyumlah"><div><small>EVENT KOLEKSI · SERIES 02</small><h2>Ayo Senyumlah Collection</h2><p>${done?'Koleksi lengkap! Lihat hadiahmu di halaman event.':'Lengkapi semua kartu Ayo Senyumlah untuk meraih title, achievement, dan satu tiket show.'}</p><div class="eventMeter"><i style="width:${found/Math.max(1,ayoIds.length)*100}%"></i></div><small>${found} / ${ayoIds.length} kartu ditemukan</small></div><div class="eventSeal"><b>✦</b><span>${done?'COLLECTOR':'COLLECT'}</span></div></a>`
}
function lobby(){
 const u=me.u
 main.innerHTML=`<div class="line userline"><a href="/profil?dari=piko" class="who" title="Profil Piko"><i>${esc(me.name[0].toUpperCase())}</i><div><b>${esc(me.name)}</b>${titleChip(profileMeta?.selectedTitle)}<small>Lv. ${1+Math.floor(u.earned/50)} · ${money(u.balance)} ★ · Misi ${u.today}/20</small></div></a><a href="/roll#tasks" class="missionlink">Misi harian ${dayReady(s)?' · '+dayReady(s):'↗'}</a></div>
 <a class="feature" href="/roll"><div class="featuretext"><span class="overline">TRISHAADAILY &nbsp; / &nbsp; CARD STUDIO</span><h1>Oshi <em>Roll</em></h1><p>Kumpulkan kartu, susun plot, dan bangun koleksi favoritmu.</p><strong class="primary">${s.draws?'Lanjut main':'Mulai main'} &nbsp; →</strong></div>${fan()}<span class="legend">${sample}</span></a>
 ${ayoEvent()}
  <div class="communityLinks"><a href="/chat">Community Chat <span>↗</span></a><a href="/pameran">Pameran Kartu <span>↗</span></a><a href="/kabar-kartu">Kabar Kartu <span>↗</span></a><a href="/leaderboard">Leaderboard <span>↗</span></a></div>
  <section class="ideas"><div><strong>Punya ide atau menemukan bug?</strong><p>Bantu kami memperbaiki Piko. Saran dan laporanmu bisa dibaca pemain lain.</p></div><a class="primary" href="/feedback-piko">Kirim feedback ↗</a></section>
  <a class="portal" href="/rimba"><canvas width="530" height="145" id="previewRPG"></canvas><div><small>ACTION RPG &nbsp; / &nbsp; PIXEL SURVIVAL</small><b>Sumpah Bara</b></div><strong>Main ↗</strong></a>
  <div class="line sectionline"><h2>Mini games</h2><span>Playland Arcade</span></div>
  <div class="minis">${[['tebak','Kenali pola'],['puzzle','Susun potongan'],['brewek','Buka booster']].map(([key,sub],j)=>`<a href="/${key}"><div class="mini m${j}">${gameLogo(key)}</div><div><small>0${j+1} &nbsp;/&nbsp; ${sub}</small><h3>${names[key]} ↗</h3></div></a>`).join('')}</div>
 <a class="oshi" href="/sela"><div class="photoframe">${portrait()}</div><div class="grow"><span class="overline">Ruang obrolan</span><h2>Chat OshiTalk</h2><p>Sedang dalam tahap pengembangan.</p></div><strong>↗</strong></a>`
 const thumb=$('previewRPG')
 if(thumb?.getContext)Promise.all([import('./basalt.mjs'),import('./basalt-view.mjs')]).then(([g,v])=>{thumb.width=530;thumb.height=230;v.renderer(thumb)(g.createGame(0),0,300,false)}).catch(()=>{})
}
let auto=false,spinTimer,stops=[3,4,5,6,7,8,9],settings=false,lastStart=0
const offers=()=>s.offers||[s.offer].filter(Boolean)
const prefKey=()=> 'td-autostop-v2:'+me.name
function loadStops(){
 try{const saved=localStorage.getItem(prefKey()),a=JSON.parse(saved??localStorage.getItem('td-autostop:'+me.name));if(Array.isArray(a)&&a.every(n=>Number.isInteger(n)&&ranks[n]))stops=saved===null?[...new Set([...a,9])]:a}catch{}
}
const matchStop=()=>offers().some(c=>c.rank===9||stops.includes(c.rank))
function autoStop(){nextInterval=1300;auto=false;clearTimeout(spinTimer)}
function spinControls(){
 return `<div class="spinBar"><span><b>×${1+s.skill[4]} kartu</b> · ${money(s.spins)} spin</span><a href="/roll#index">Indeks kartu ↗</a></div>`
}
function autoTools(){
 if(!s.skill[3])return '<button class="muted" data-do="tree">Buka Auto Roll · 100.000</button>'
 return `<div class="autoRow"><button data-do="auto" class="${auto?'hot':'muted'}">${auto?'◼ Stop Auto':'▶ Auto Roll'}</button><button class="muted" data-do="prefs" aria-expanded="${settings}">⚙ Auto Stop</button></div>
 <small>Mode hemat · Hingga 10 putaran per grup. Stop menampilkan hasil akhir grup. Pilih Auto Stop untuk menyimpan tawaran target. Ultra selalu berhenti.</small>
 <small class="spinHint">Berhenti di ${stops.map(i=>ranks[i]).join(', ')||'tombol Stop saja'}.</small>
 ${settings?`<fieldset class="stopList"><legend>Hentikan jika salah satu kartu ini muncul</legend>${ranks.map((r,i)=>`<label><input type="checkbox" data-stop="${i}" ${stops.includes(i)?'checked':''}>${r}</label>`).join('')}<small>Tiap centang berlaku sendiri. Tersimpan di perangkat ini.</small></fieldset>`:''}`
}
mainStopListener()
function mainStopListener(){
 document.addEventListener('change',e=>{
  const n=e.target.dataset?.stop
  if(n===undefined||page!=='roll'||!s.skill[3])return
  stops=ranks.map((_,i)=>i).filter(i=>i===+n?e.target.checked:stops.includes(i))
  try{localStorage.setItem(prefKey(),JSON.stringify(stops))}catch{}
  game()
  main.querySelector('[data-stop="'+n+'"]')?.focus()
 })
}
function multi(){
 return spinControls()+`<div class="deals">${offers().map((o,i)=>`<div>${artCard(o)}<small>+${money(liveRate(s,o))}/dtk</small><button data-do="buy" data-num="${i}" ${cardPrice(o)>s.cash?'disabled':''}>Beli · ${money(cardPrice(o))}</button></div>`).join('')}</div><div class="rollDock"><button data-do="roll">Roll lagi · Gratis</button>${autoTools()}<button class="text" data-do="odds">Peluang</button></div>`
}
let nextInterval=1300
function spinLoop(){
 clearTimeout(spinTimer)
 if(!auto)return
 if(tab!=='draw'||document.hidden||matchStop())return autoStop()
 spinTimer=setTimeout(()=>{
  if(!auto||document.hidden||tab!=='draw')return autoStop()
  if(lock||busy)return spinLoop()
  playMove({op:'roll',auto:true,economy:true,stop:[...stops]})
 },Math.max(180,nextInterval-(performance.now()-lastStart)))
}
const waitRoll=ms=>new Promise(done=>window.setTimeout(done,ms))
function paintRoll(cards){
 const stage=main.querySelector('.deals,.expo')
 if(!stage)return
 stage.classList.add('speedReveal')
 const prints=stage.querySelectorAll('.print')
 if(prints.length===cards.length){
  prints.forEach((node,i)=>{node.outerHTML=artCard(cards[i])})
 }else if(stage.classList.contains('deals')){
  stage.innerHTML=cards.map(o=>'<div>'+artCard(o)+'</div>').join('')
 }else stage.innerHTML=artCard(cards[0])+'<small></small>'
}

document.addEventListener('visibilitychange',()=>{
 if(page!=='roll'||!s)return
 if(document.hidden){autoStop();return}
 if(tab==='draw')game()
 checkpoint()
})
async function checkpoint(){
 if(lock||auto||busy||!me?.u||!s||document.hidden||page!=='roll'||time()-s.at<45000)return
 lock=true
 try{await action({op:'resume'});tick()}catch(e){if(e.status===409)location.reload();else notice(e.message)}finally{lock=false}
}
setInterval(checkpoint,60000)
function chips(roles){
 return roles.map(t=>'<span class="tdTag" data-kind="'+esc(t.label.toLowerCase())+'" style="--shade:'+(/^#[0-9a-f]{6}$/i.test(t.color)?t.color:'#7452be')+'">'+esc(t.label)+'</span>').join('')
}
function face(name,photo){
 return '<i class="tdFace">'+(photo&&photo.startsWith('data:image/jpeg;base64,')?'<img src="'+esc(photo)+'" alt="">':esc(name.charAt(0).toUpperCase()))+'</i>'
}
function publicCard(x){
 const d=document.createElement('dialog')
 d.className='tdPublic'
 d.innerHTML='<form method="dialog"><button class="muted">Tutup</button></form>'+face(x.username,x.photo)+'<h2>@'+esc(x.username)+'</h2><div>'+titleChip(x.title)+rankChip(x.ladder)+chips(x.roles)+'</div><p>Oshi · '+esc(x.oshi||'Belum diisi')+'</p>'
 document.body.append(d);d.onclose=()=>d.remove();d.showModal()
}
function roleDirectory(desk,call){
 function resetRank(a){
  const scope=a?'one':'all',word=a?'RESET':'RESET SEMUA RANK'
  const target=a?'@'+a.username+' (UID '+a.td_uid+')':'SEMUA pemain, termasuk yang tidak tampil di hasil pencarian'
  const confirmation=prompt('Reset rank '+target+'? Semua bonus rank akan hilang. Pemain harus membuka rank lagi dari awal. Koin tidak dikembalikan. Kartu, skill, plot dan saldo tetap. Tindakan ini tidak bisa dibatalkan.\n\nKetik '+word+' untuk melanjutkan.')
  if(confirmation===null)return
  if(confirmation!==word)return notice('Konfirmasi tidak sesuai. Reset dibatalkan.')
  task(async()=>{
   const {affected}=await call('resetRank',{scope,person:a?.td_uid??null,confirmation})
   notice(affected?'Rank direset untuk '+affected+' pemain.':'Tidak ada rank aktif untuk direset.')
   if(a)await detail()
   else await listing()
  })
 }

 let q='',start=0,selected='',tags=[],selectedDraft=null
 const listing=async()=>{
  const r=await call('directory',{q,start});tags=r.tags
  desk.innerHTML='<h2>Profil pemain</h2><form id="lookupP" class="tdFlex"><input type="search" placeholder="Username, email atau UID" aria-label="Cari profil" maxlength="100"><button>Cari</button></form><section class="tdPeople">'+r.items.map(a=>'<button class="muted" data-person="'+esc(a.td_uid)+'"><b>@'+esc(a.username)+'</b><small>'+esc(a.td_email||'Tanpa email')+'</small><div>'+chips(tags.filter(t=>a.piko_tags.includes(t.id)))+'</div></button>').join('')+'</section><div class="tdFlex"><button id="prevP" class="muted">Sebelumnya</button><span>Halaman '+(start/12+1)+'</span><button id="nextP" class="muted">Berikutnya</button></div><details class="orReset"><summary>Reset rank massal</summary><p>Reset berlaku untuk semua akun, termasuk yang tidak tampil di sini.</p><button id="resetAllRanks" type="button">Reset semua rank</button></details>'
  $('resetAllRanks').onclick=()=>resetRank(null)
  if(!r.items.length)desk.querySelector('.tdPeople').textContent='Tidak ada akun yang cocok.'
  const search=$('lookupP');search.elements[0].value=q
  search.onsubmit=e=>{e.preventDefault();q=search.elements[0].value.trim();start=0;task(listing)}
  $('prevP').disabled=!start;$('nextP').disabled=!r.more
  $('prevP').onclick=()=>task(async()=>{start-=12;await listing()})
  $('nextP').onclick=()=>task(async()=>{start+=12;await listing()})
  desk.querySelectorAll('[data-person]').forEach(b=>b.onclick=()=>task(async()=>{selected=b.dataset.person;await detail()}))
 }
 async function detail(){
  const {account:a,game:g,claims,tags:catalog}=await call('playerDetail',{person:selected})
  tags=catalog;selectedDraft=new Set(a.piko_tags)
  const s=g?.games?.studio?.state||{},stats=s.stats||{}
  const metrics={'Bintang':g?.balance,'Total diperoleh':g?.earned,'Koin':s.cash,'Spin':s.spins??s.draws,'Kartu':s.owned?.length,'Brewek':stats.tear,'Tebakan benar':stats.guess,'Puzzle selesai':stats.puzzle}
  desk.innerHTML='<div><button id="backP" class="muted">← Semua profil</button></div><div class="tdFlex">'+face(a.username,a.td_photo)+'<div class="tdBio"><h2>@'+esc(a.username)+'</h2>'+rankChip(s.ladder)+'<p>'+esc(a.td_email||'Tanpa email')+' · Oshi '+esc(a.td_oshi||'belum diisi')+'</p><code>'+esc(a.td_uid)+'</code></div></div>'+
   '<section class="box stack"><h3>Role Piko</h3><small>Centang beberapa tag. Lepas centang untuk mencabut. Tag tampil di leaderboard dan tidak memberi akses admin.</small><div id="tagChoices" class="tdFlex"></div><div class="tdFlex"><button id="saveTags">Simpan role</button><button class="muted" id="clearTags">Kosongkan pilihan</button></div>'+
   '<form id="makeTag" class="tdFlex"><input name="label" placeholder="Nama role baru" aria-label="Nama role" maxlength="28" required><input type="color" value="#7550cd" name="color" aria-label="Warna role"><button class="muted">Buat role</button></form></section>'+
   (g?'<h3>Statistik game</h3><div class="tdPeople">'+Object.entries(metrics).map(([k,v])=>'<div class="box"><small>'+k+'</small><h3>'+money(v||0)+'</h3></div>').join('')+'</div>':'<p>Belum mengaktifkan Piko.</p>')+'<div id="rawP"></div>'
  const toggle=document.createElement('button')
  toggle.className='muted'
  toggle.textContent=a.piko_hidden?'Tampilkan lagi di leaderboard':'Sembunyikan dari leaderboard'
  toggle.onclick=()=>task(async()=>{
   if(!confirm(toggle.textContent+' · @'+a.username+'? Skor dan rank tetap tersimpan.'))return
   await call('visibility',{person:a.td_uid,hidden:!a.piko_hidden});await detail();notice('Tampilan leaderboard diperbarui.')
  })
  desk.querySelector('.tdBio').append(toggle)
  if(s.ladder){
   const reset=document.createElement('button')
   reset.className='orResetButton';reset.type='button';reset.textContent='Reset rank @'+a.username
   reset.onclick=()=>resetRank(a)
   desk.querySelector('.tdBio').append(reset)
  }
  function choices(){
   $('tagChoices').innerHTML=tags.map(t=>'<label><input type="checkbox" value="'+esc(t.id)+'" '+(selectedDraft.has(t.id)?'checked':'')+'>'+chips([t])+'</label>').join('')
   $('tagChoices').onchange=e=>{const x=e.target;selectedDraft[x.checked?'add':'delete'](x.value)}
  }
  choices()
  $('backP').onclick=()=>task(listing)
  $('clearTags').onclick=()=>{selectedDraft.clear();choices()}
  $('saveTags').onclick=()=>task(async()=>{
   await call('setTags',{person:selected,version:a.piko_version,tags:[...selectedDraft]})
   notice('Role @'+a.username+' disimpan.');await detail()
  })
  $('makeTag').onsubmit=e=>{
   e.preventDefault();const form=e.target
   task(async()=>{const {tag}=await call('newTag',Object.fromEntries(new FormData(form)));tags.push(tag);selectedDraft.add(tag.id);choices();form.reset();notice('Role dibuat. Klik Simpan role untuk memasangnya.')})
  }
  for(const [title,val] of Object.entries({'Bintang harian':{tanggal:g?.day_key,jumlah:g?.today},...g?.games,'Riwayat Kios':claims})){
   const box=document.createElement('details'),head=document.createElement('summary'),pre=document.createElement('pre')
   head.textContent=title==='studio'?'OshiRoll & Brewek · data lengkap':title
   box.append(head,pre);box.ontoggle=()=>{if(box.open&&!pre.textContent)pre.textContent=JSON.stringify(val,null,2)}
   $('rawP').append(box)
  }
 }
 return listing()
}


async function board(){
 const profiles=new Map()
 let revision=0
 async function hydrate(){
  const run=++revision
  const buttons=Array.from(main.querySelectorAll('[data-person-board]'))
  for(let i=0;i<buttons.length;i+=8){
   const pack=buttons.slice(i,i+8)
   const users=pack.map(b=>b.dataset.personBoard).filter(n=>!profiles.has(n))
   if(users.length)try{
    const r=await api('playerCards',{users})
    if(run!==revision)return
    for(const item of r.items)profiles.set(item.username,item)
   }catch{if(run===revision)notice('Profil pemain belum termuat. Klik Perbarui.');return}
   for(const button of pack){
    const user=button.dataset.personBoard,item=profiles.get(user)
    if(!item)continue
    button.disabled=false
    button.innerHTML=face(user,item.photo)+'<span><b>'+esc(user)+(user===me.name?' · Kamu':'')+'</b>'+titleChip(item.title)+(col==='ladder'?'':rankChip(item.ladder))+chips(item.roles)+'</span>'
    button.onclick=()=>publicCard(item)
   }
  }
 }

 const b=await api('board')
 const modes={roll:['OshiRoll','cash','ladder','best','spins'],guess:['Tebak Gambar','guess'],puzzle:['Puzzle','puzzle'],tear:['Brewek','tear']}
 const labels={ladder:'Rank',cash:'Koin terbanyak',best:'Best Card',spins:'Spin terbanyak',guess:'Jawaban benar',puzzle:'Puzzle selesai',tear:'Paket dibuka'}
 let k='roll',col='cash'
 function render(){
  const rows=b.result[col]||[]
  main.innerHTML=`<div class="line gamebar"><a href="/piko">← Playland</a><button id="refreshBoard" class="muted">Perbarui</button></div>
  <section class="rankHero"><small>TRISHAADAILY &nbsp; / &nbsp; PIKO</small><h1>Leaderboard</h1><span>50 terbaik + posisi kamu · ${new Date(b.at).toLocaleTimeString('id-ID')}</span></section>
  <div class="filters">${Object.keys(modes).map(m=>`<button class="${k===m?'picked':'muted'}" data-mode="${m}">${modes[m][0]}</button>`).join('')}</div>
  <div class="filters">${modes[k].slice(1).map(m=>`<button class="sub ${col===m?'picked':'muted'}" data-col="${m}">${labels[m]}</button>`).join('')}</div>
  <p>${col==='ladder'?'Rank tertinggi dulu. Rank yang sama diurutkan menurut username.':col==='best'?'Kartu koleksi aktif berdasarkan rarity, level, lalu pendapatan dasar. Kartu buatan admin tidak dihitung.':col==='spins'?'Satu spin dihitung sekali, termasuk Multi Spin.':col==='cash'?'Saldo koin OshiRoll yang sudah diklaim.':'Total sepanjang permainan.'}</p>
  <div class="ranking">${rows.map(({pos,user,value:v})=>`<div class="${user===me.name?'mine':''}"><b>#${pos}</b><button disabled class="tdPerson" data-person-board="${esc(user)}">${face(user)}<span>${esc(user)}${user===me.name?' · Kamu':''}</span></button><strong>${col==='ladder'?rankChip(v):col==='best'?fullName(v.member)+' · '+ranks[v.rank]+' Lv.'+v.lv:money(v)}</strong></div>`).join('')||'<p>Belum ada skor. Jadilah yang pertama!</p>'}</div>`
  main.querySelectorAll('[data-mode]').forEach(x=>x.onclick=()=>{k=x.dataset.mode;col=modes[k][1];render()})
  main.querySelectorAll('[data-col]').forEach(x=>x.onclick=()=>{col=x.dataset.col;render()})
  hydrate();$('refreshBoard').onclick=async()=>{try{Object.assign(b,await api('board'));profiles.clear();render()}catch(e){notice(e.message)}}
 }
 render()
 let loadingBoard=false
 const monitor=setInterval(async()=>{
  if(loadingBoard||document.hidden||document.querySelector('dialog[open]'))return
  loadingBoard=true
  try{
   const next=await api('board')
   if(JSON.stringify(next.result)!==JSON.stringify(b.result)){Object.assign(b,next);render()}
  }catch{}finally{loadingBoard=false}
 },35000)
 window.addEventListener('pagehide',()=>clearInterval(monitor),{once:true})
}


function offer(){
 if(offers().length>1)return multi()

 const c=s.offer
 return spinControls()+`<section class="drawzone">
 <div class="expo ${reveal?'reveal':''}">${c?artCard(c):fan()}<small>${c&&personFor(c.member).demo?'Potret demo fiktif':!c?sample:''}</small></div>
 <div class="descrip"><div class="line"><span class="overline">SERIES ${c?.member?.includes('-s2-')?'02':'01'} &nbsp; / &nbsp; ${String(s.draws).padStart(3,'0')}</span><button class="text" data-do="odds">Peluang ↗</button></div>
 ${c?`<h1>${fullName(c.member)}</h1>${variant(c.member)?`<b class="choicesLabel">${variant(c.member)}</b>`:''}<div class="line"><span class="band grade${c.rank}">${label(c)}</span><b>+${money(liveRate(s,c))} koin/dtk</b></div>
 <p>${cardPrice(c)>s.cash?'Kurang '+money(cardPrice(c)-s.cash)+' koin. Tawaran tetap ada sampai lu roll lagi.':'Beli lalu pilih plot. Roll lagi akan mengganti tawaran ini.'}</p>
 <button data-do="buy" ${cardPrice(c)>s.cash?'disabled':''}>Beli kartu &nbsp; · &nbsp; ${coin} ${money(cardPrice(c))}</button>`:`<h1>Oshi <em>Roll</em></h1><p>Roll gratis untuk melihat kartu. Beli yang kamu suka, lalu pasang di plot untuk menghasilkan koin.</p>`}
 <button class="${c?'muted':''}" data-do="roll">${c?'Roll lagi':'Roll pertama'} &nbsp; ✦ &nbsp; Gratis</button>
 ${autoTools()}<div class="line"><small>${s.owned.length} kartu · ${s.slots.filter(Boolean).length}/${s.slots.length} plot</small>${fixedSet?'<button class="text" data-do="shelf">Indeks ↗</button>':''}</div>
 </div></section>`
}
function priceRange(i){
 const values=pool.filter(o=>o.rank===i).map(o=>o.price??prices[i])
 return [...new Set([Math.min(...values),Math.max(...values)])].map(money).join(' – ')
}
function oddsTable(){
 const {probs,extra}=oddsFor(s.skill[0],cfg,time())
 return `<h2>Peluang roll</h2><p>Lucky Star Lv. ${s.skill[0]} · Luck aktif ${Math.max(boostAt(cfg,time()).luck,cfg.personal?.startms<=time()&&time()<cfg.personal.endms?cfg.personal.luck:1)}×</p><div class="tablewrap"><table><thead><tr><th>Jenis</th><th>Peluang</th><th>Harga</th><th>Dasar/dtk</th></tr></thead><tbody>${probs.map((v,i)=>{
 const o=extra[i-ranks.length]
 return `<tr><td>${o?esc(o.label+' · '+o.name):ranks[i]}</td><td>${+(100*v).toPrecision(4)}%</td><td>${o?money(Math.ceil(o.price*1.25)):priceRange(i)}</td><td>${o?money(Math.round(o.income*85)/100):rangeFor(i)}</td></tr>`
 }).join('')}</tbody></table></div>`
}
function plots(){
 return `<div class="line linehead"><div><h2>Plot aktif</h2><p>Ketuk kartu untuk klaim, upgrade, atau simpan ke koleksi.</p></div><button data-do="claim" data-num="0">Klaim semua · <span id="sum">0</span></button></div>
 <div class="plots">${s.slots.map((id,i)=>{
 const c=inSlot(s,i)
 return `<button class="slot ${id?'full':''}" data-do="${c?'open':'vacant'}" data-num="${id||i}"><span class="slotname">PLOT ${String(i+1).padStart(2,'0')}</span>${c?artCard(c)+`<b>${coin} <span data-bank="${c.id}"></span></b><small>Lv.${c.lv} · +${money(liveRate(s,c))}/dtk</small>`:'<span class="plus">＋</span><small>Pasang kartu</small>'}</button>`
 }).join('')}</div><p class="tip">Koin terus menumpuk saat kamu pergi. Kartu di koleksi berhenti menghasilkan. Sisa koin lama tetap bisa diklaim.</p>`
}
let albumFilter='',albumQuery=''
let picking=false,dupes=false
const selectedCards=new Set()
const sameCard=c=>JSON.stringify([c.member,c.rank,c.custom?.id||null])
function filterAlbum(){
 const counts=new Map()
 for(const c of s.owned)counts.set(sameCard(c),(counts.get(sameCard(c))||0)+1)
 const visible=[]

 let total=0
 for(const el of main.querySelectorAll('[data-find]')){
  const c=s.owned.find(c=>c.id===Number(el.dataset.num))
  const ok=(!dupes||counts.get(sameCard(c))>1)&&(!albumFilter||el.dataset.rarity===albumFilter)&&el.dataset.find.includes(albumQuery.trim().toLowerCase())
  el.hidden=!ok
  if(ok){total++;visible.push(c)}
  if(picking)el.setAttribute('aria-pressed',String(selectedCards.has(c.id)))
 }
 if($('releaseBatch')){
  const b=$('releaseBatch')
  b.disabled=!selectedCards.size;b.textContent='Lepas ('+selectedCards.size+')'
 }
 if($('albumCount'))$('albumCount').textContent=total?total+' kartu':'Tidak ada kartu yang cocok.'
}
document.getElementById('main').addEventListener('input',e=>{
 if(e.target.id==='findCard')albumQuery=e.target.value
 else if(e.target.id==='rarePick')albumFilter=e.target.value
 else return
 selectedCards.clear();filterAlbum()
})
function album(){
 if(catalog&&fixedSet)return shelf()

 return `<div class="line linehead"><div><h2>${focusSlot===null?'Koleksi':'Pilih kartu untuk plot '+(focusSlot+1)}</h2><p>${s.owned.length} / 200 kartu · ${new Set(s.owned.map(o=>o.member)).size} potret berbeda</p></div><div class="book">${fixedSet?'<button data-do="shelf">Indeks kartu</button>':''}<button class="muted" data-do="draw">Roll gratis</button></div></div>
 <div class="albumTools"><input type="search" id="findCard" aria-label="Cari kartu" value="${esc(albumQuery)}" placeholder="Cari nama atau seri kartu"><select id="rarePick" aria-label="Filter rarity"><option value="">Semua rarity</option>${ranks.map((v,i)=>`<option value="${i}" ${String(i)===albumFilter?'selected':''}>${esc(v)}</option>`).join('')}</select><small id="albumCount"></small></div>
 <div class="batchBar"><button class="muted" data-do="dupes" aria-pressed="${dupes}">Duplikat saja</button>${focusSlot===null?`<button class="muted" data-do="batch">${picking?'Batal':'Pilih beberapa'}</button>${picking?'<button data-do="extras" class="muted">Pilih salinan ekstra</button><button id="releaseBatch" data-do="confirmBatch">Lepas</button>':''}`:''}</div>
 ${picking?'<small>Pilih salinan ekstra menyisakan satu kartu level tertinggi atau kartu di plot. Mengubah filter membatalkan pilihan.</small>':''}
 <div class="plots">${[...s.owned].sort((a,b)=>a.rank-b.rank||a.id-b.id).map(c=>`<button data-rarity="${c.rank}" data-find="${esc([c.custom?.name,personFor(c.member).name,personFor(c.member).version,c.custom?.label,ranks[c.rank]].join(' ').toLowerCase())}" class="slot full" ${picking&&s.slots.includes(c.id)?"disabled":""} data-do="open" data-num="${c.id}">${artCard(c)}<b>Lv.${c.lv} · +${money(liveRate(s,c))}/dtk</b><small>${s.slots.includes(c.id)?'Plot '+(s.slots.indexOf(c.id)+1):'Cadangan'}</small></button>`).join('')}</div>
 ${!s.owned.length?'<div class="void">Belum ada kartu. Roll gratis dulu, lalu beli kartu dengan koin.</div>':''}`
}
function details(c){
 const index=s.slots.indexOf(c.id),active=index>=0
 return `<div class="detail">${artCard(c)}<div class="detailcopy"><small>${active?'Plot '+(index+1):'Koleksi'} · ${label(c)}</small><h2>${fullName(c.member)}</h2><span>${variant(c.member)}</span><b>Lv. ${c.lv} / 20 · +${money(liveRate(s,c))}/dtk</b>
 <button data-do="claim" data-num="${c.id}" class="muted">Klaim ${coin} <span data-bank="${c.id}"></span></button>
 ${c.lv<20?`<button data-do="level" data-num="${c.id}" ${cost(c)>s.cash?'disabled':''}>Upgrade · ${coin} ${money(cost(c))}</button><small>Berikutnya +${money(liveRate(s,{...c,lv:c.lv+1}))}/dtk</small>`:'<b>Level maksimum</b>'}
 ${active?`<button class="muted" data-do="remove" data-num="${index}">Simpan ke koleksi</button>`:`<button data-do="choose" data-num="${c.id}">Pilih plot →</button><button data-do="release" data-num="${c.id}" class="text">Lepas · +${money(Math.floor(cardPrice(c)*.4))} koin</button>`}</div></div>`
}
function slotPicker(){
 return `<h2>Pasang ${fullName(choosing.member)}</h2><p>Pilih satu plot kosong.</p><div class="slotpick">${s.slots.map((id,i)=>`<button class="${id?'muted':''}" data-do="place" data-num="${i}" ${id?'disabled':''}>${i+1} ${id?'✓':'＋'}</button>`).join('')}</div>${emptySlot(s)<0?'<p>Semua plot terisi. Simpan salah satu kartu ke koleksi dulu.</p>':''}`
}
function rankChip(n){
 if(!n||n>22)return ''
 const i=n===22?7:Math.floor((n-1)/3)
 return '<span class="tdRank tier'+i+'"><i aria-hidden="true">'+['◆','♛','✧','♨','◈','✵','❧','∞'][i]+'</i>'+rankName(n)+'</span>'
}
const metals=[
 ['#f8ffff','#a3c6ea','#3a527f','#112644'],
 ['#fffaec','#ffce51','#b5651c','#411c16'],
 ['#fff2ff','#dd94ff','#7737df','#2c115e'],
 ['#fffdcf','#ffac29','#e53b17','#500b1c'],
 ['#f6ffff','#4efffa','#147088','#0a1c43'],
 ['#fffede','#ffdf83','#bc6d30','#32183f'],
 ['#f1fff5','#62e5a1','#08794d','#062b20'],
 ['#f7edff','#b48aff','#4b168f','#11051f']
]
let crestSerial=0
function crest(n){
 const k=Math.floor((n-1)/3),step=(n-1)%3+1,[light,mid,deep,ink]=metals[k],id='oshicrest'+(++crestSerial)
 const metal='url(#'+id+')'
 const wings=[
 'M91 95L22 65L40 101L88 122 M87 129L45 110L62 135L94 150',
 'M95 93L8 43L27 90L84 116 M82 122L29 98L49 126L90 147 M91 154L56 137L77 160L109 174',
 'M93 110Q51 108 21 48Q16 113 80 131Q31 125 19 111Q48 157 103 153',
 'M106 158Q14 152 37 70Q49 118 68 109Q40 70 86 32Q70 73 115 98',
 'M90 88L44 53H11L47 96H28L52 120H85V131H42L82 158H104V118H72L58 104H90',
 'M104 84Q50 74 3 16L16 67L75 106L15 78L34 112L89 139L38 121L60 150L105 168L71 161L102 186L129 191',
 'M103 93Q50 24 7 42L31 70L81 104L19 92L48 125L96 143L54 139L79 174L124 184',
 'M150 8L173 48L219 24L193 73L244 94L188 111L216 163L163 142L150 210L137 142L84 163L112 111L56 94L107 73L81 24L127 48Z'
 ][k]
 const gem=[
 'M150 76L186 108L150 157L114 108ZM150 93L129 110L150 138L171 110Z',
 'M106 92L132 109L150 76L168 109L194 92L181 136H119ZM122 142H178V150H122Z',
 'M150 64Q157 104 195 112Q157 120 150 160Q143 120 105 112Q143 104 150 64Z',
 'M151 61Q183 94 160 113Q179 110 181 90Q206 132 152 160Q96 144 118 94Q124 113 138 114Q125 92 151 61Z',
 'M118 78H181L192 92L161 122H143L150 113H134V144L118 157ZM135 94V108H153L167 94ZM167 120H184L151 157H136Z',
 'M150 66L165 94L193 82L178 123L150 159L122 123L107 82L135 94ZM150 96L133 115L150 139L167 115Z',
 'M150 56L168 91L208 82L185 117L204 151L164 141L150 180L136 141L96 151L115 117L92 82L132 91Z',
 'M150 42L172 82L218 76L188 112L211 157L165 143L150 194L135 143L89 157L112 112L82 76L128 82Z'
 ][k]
 const wing='<path d="'+wings+'" fill="'+metal+'" stroke="'+ink+'" stroke-width="3"/><path d="'+wings+'" fill="none" stroke="'+light+'" opacity=".74"/>'
 const extra=[
 '<path d="M150 93V138L129 110Z" fill="'+mid+'"/>',
 '<path d="M150 102L160 117L150 130L140 117Z" fill="'+ink+'"/>',
 '<g transform="rotate(-23 150 115)"><ellipse cx="150" cy="115" rx="109" ry="24" fill="none" stroke="'+mid+'" stroke-width="3"/><circle cx="48" cy="107" r="6" fill="white"/></g>',
 '<path d="M150 156Q126 142 151 113Q150 129 164 127Q166 144 150 156Z" fill="#fff9ca"/>',
 '<path d="M89 94H124M152 129H217M56 118H110" stroke="#ff439a" stroke-width="4"/><path d="M90 137H140M186 102H247" stroke="#70ffff" stroke-width="3"/>',
 '<path d="M102 53L88 15L128 41L150 4L172 41L212 15L198 53L150 36Z" fill="'+metal+'" stroke="'+light+'"/><path d="M150 100L162 115L150 133L138 115Z" fill="#e79bff"/>',
 '<path d="M102 53L88 15L128 41L150 4L172 41L212 15L198 53L150 36Z" fill="'+metal+'" stroke="'+light+'"/><path d="M150 100L162 115L150 133L138 115Z" fill="#b6ffd2"/><circle cx="150" cy="115" r="78" fill="none" stroke="'+light+'" stroke-width="2" stroke-dasharray="4 8"/>',
 '<path d="M150 5L177 47L226 29L197 78L246 112L190 126L206 183L155 153L150 225L145 153L94 183L110 126L54 112L103 78L74 29L123 47Z" fill="'+metal+'" stroke="'+light+'" stroke-width="3"/><path d="M150 55L171 91L150 132L129 91Z" fill="'+ink+'" stroke="'+light+'" stroke-width="3"/><circle cx="150" cy="115" r="92" fill="none" stroke="'+mid+'" stroke-width="4" stroke-dasharray="5 7"/>'
 ][k]
 return '<svg class="orCrest" viewBox="0 0 300 236" aria-hidden="true"><defs><linearGradient id="'+id+'" x2=".35" y2="1"><stop stop-color="'+light+'"/><stop offset=".35" stop-color="'+mid+'"/><stop offset=".5" stop-color="'+light+'"/><stop offset=".72" stop-color="'+deep+'"/><stop offset="1" stop-color="'+mid+'"/></linearGradient></defs>'+
 wing+'<g transform="translate(300 0) scale(-1 1)">'+wing+'</g>'+
 '<path d="M150 27L221 74L212 140L150 204L88 140L79 74Z" fill="'+metal+'" stroke="'+light+'" stroke-width="2"/>'+
 '<path d="M150 42L209 80L201 135L150 188L99 135L91 80Z" fill="'+ink+'"/><path d="M150 48L201 83L195 132L150 178L105 132L99 83Z" stroke="'+mid+'" fill="none"/>'+
 '<path d="M150 42L209 80L150 115L91 80Z" fill="'+deep+'" opacity=".42"/><path d="'+gem+'" fill-rule="evenodd" fill="'+metal+'"/>'+extra+
 [0,1,2].map(i=>'<path transform="translate('+(123+i*27)+' '+(i===1?221:207)+')" d="M0 -11L10 0L0 11L-10 0Z" fill="'+(i<step?metal:ink)+'" stroke="'+mid+'" stroke-width="2"/>').join('')+'</svg>'
}
function rankPanel(){
 const n=s.ladder||0
 return '<div class="tdPath"><section class="tdSummit">'+(!n?
 '<button data-do="promote">Buka Rank</button>':
 '<small>OSHIROLL　/　RANK SAYA</small>'+crest(n)+'<h2>'+rankChip(n)+'</h2><p>Bonus pendapatan +'+rankBonus(n)+'% · Batas upgrade baru Lv. '+skillCap(s,0)+'</p>'+(n===22?'<b>THE ABSOLUTE · Peringkat tertinggi</b>':'<button data-do="promote">Naik rank</button>'))+'</section></div>'
}
async function rankPrompt(){
 const d=$('panel'),body=d.querySelector('.panelbody')
 body.textContent='Memeriksa rank…'
 d.showModal()
 try{
  const q=await api('rankQuote')
  if(!d.open||!d.isConnected)return
  if(q.rev!==rev){body.textContent='Progres berubah. Muat ulang halaman dulu.';return}
  const disabled=q.cash<q.fee||q.req.some(r=>r.have<r.count)
  const isOmnyx=q.target===22
  const sacrifice=isOmnyx?'<section class="omnyxSacrifice"><b>⚠ PENGORBANAN PERMANEN</b><p>Kartu berikut akan dihapus dari koleksi dan plot, dan tidak dapat dikembalikan:</p><ul>'+(q.consume||[]).map(c=>'<li>'+esc(c.name)+' · '+esc(c.rarity)+' '+(c.lv?'Lv. '+c.lv:'')+'</li>').join('')+'</ul><small>Indeks yang sudah terbuka tetap tersimpan. Pastikan keputusanmu sebelum melanjutkan.</small></section>':''
  body.innerHTML='<div class="orQuote '+(isOmnyx?'orQuoteOmnyx':'')+'"><h2>'+rankChip(q.target)+'</h2><p>Saldo '+money(q.cash)+' koin</p>'+
   q.req.map(r=>'<p>'+(r.have>=r.count?'✓ ':'')+esc(r.label)+' · '+r.have.toLocaleString('id-ID')+' / '+r.count.toLocaleString('id-ID')+'</p>').join('')+sacrifice+
   '<p><button '+(disabled?'disabled':'')+'>'+(isOmnyx?'Lanjutkan ke Konfirmasi Omnyx':'Bayar '+money(q.fee)+' koin')+'</button></p>'+
   (q.cash<q.fee?'<p>Kurang '+money(q.fee-q.cash)+' koin</p>':'')+'</div>'
  body.querySelector('button').onclick=()=>{
   if(lock||disabled||!d.open)return
   if(isOmnyx&&!confirm('KONFIRMASI OMNYX\n\nKartu Ultra dan dua kartu SS Lv.20 akan DIKONSUMSI PERMANEN dari koleksi dan plot. Koin 500.000.000.000 juga akan dibayar. Indeks tetap tersimpan.\n\nLanjutkan?'))return
   d.close();playMove({op:'promote',target:q.target})
  }
 }catch(e){body.textContent=e.message}
}
function rankShow(n,play){
 return new Promise(resolve=>{
  const special=n===22,tier=special||n%3===1,reduce=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const d=document.createElement('dialog')
  let timer
  function end(){clearTimeout(timer);d.remove();resolve()}
  try{
   const k=Math.floor((n-1)/3),color=metals[k][1]
   d.className='orShow'+(tier?' orBig':'')+(special?' orOmnyx':'')
   d.style.setProperty('--shine',color)
   d.setAttribute('aria-label','Rank baru '+rankName(n))
   const particles=Array.from({length:special?112:tier?36:18},(_,i)=>'<i style="--angle:'+i*137.5+'deg;--reach:'+(26+i%7*5)+'vmin;--lag:'+i%5*.046+'s"></i>').join('')
   d.innerHTML='<div class="orSky" aria-hidden="true"><div></div>'+particles+'</div>'+
    (n>1?'<div class="orOld">'+crest(n-1)+'</div>':'')+
    '<div class="orNew"><small>'+(special?'ASCENSION AWAKENED':n===1?'RANK TERBUKA':tier?'TIER BARU':'NAIK TINGKAT')+'</small>'+crest(n)+'<strong>'+rankName(n)+'</strong><p>'+
    (special?'THE ABSOLUTE · Kamu telah mencapai puncak OshiRoll.':n===1?'Perjalananmu dimulai':tier?'Batas skill naik ke Lv. '+(5+k)+(n===13?' · Ekspansi dan Multi Spin terbuka':''):n%3===0?'Bonus pendapatan +'+rankBonus(n)+'%':'Tingkat kedua tercapai')+'</p></div><button>Lanjut</button>'
   document.body.append(d);d.oncancel=e=>{e.preventDefault();end()}
   d.querySelector('button').onclick=end
   d.showModal()
   timer=setTimeout(end,reduce?2100:special?10500:tier?4100:2450)
   play(n,reduce?0:special?1.8:tier?1.03:.46)
  }catch{end()}
 })
}


function rankFx(tone,n,hit){
 if(n===22){
  tone(42,2.8,hit,'sine',.38,24);tone(64,2.4,hit+.12,'triangle',.22,32);tone(98,2.2,hit+.28,'sine',.2,49)
  for(const [i,f] of [196,294,392,587,784,1175,1568].entries()){tone(f,1.65,hit+.52+i*.095,'sine',.22/(i+1),f*1.008);tone(f*1.5,1.25,hit+.7+i*.08,'triangle',.07, f*1.02)}
  for(let j=0;j<36;j++)tone(900+(j*173%1800),.28,hit+.85+j*.045,'sine',.035,1800+(j%5)*180)
  return
 }
 const tier=Math.floor((n-1)/3),big=n%3===1,root=380+tier*37+(n-1)%3*18
 if(hit){
  tone(115,hit,0,'sine',.33,720)
  tone(350,hit,0,'triangle',.1,1780)
  for(let j=0;j<(big?9:4);j++)tone(420+j*105,.14,j*.095,'triangle',.09,1420+j*60)
 }
 tone(206,.58,hit,'sine',.55,38)
 tone(86,.72,hit,'triangle',.32,45)
 for(const [i,x] of [1,1.5,2,3.02,4.07].entries()){
  tone(root*x,big?1.7:.94,hit+.012*i,'sine',.23/(i+1),root*x*.996)
  if(big)tone(root*x*1.006,1.4,hit+.115,'triangle',.085)
 }
 for(let j=0;j<(big?14:6);j++)tone(1080+(j*637%1500),.21,hit+j*.056,'sine',.056,2150+(j%4)*100)
}

function tree(){
 return `<div class="linehead"><h2>Skill tree</h2><p>Bonus permanen untuk koleksi ini. Gunakan koin dari plot untuk naik level.</p></div><div class="branches">${skills.map(([name,note,steps],i)=>{
 const lv=s.skill[i],limit=Math.max(lv,skillCap(s,i)),locked=lv>=limit&&limit<steps.length;steps=steps.slice(0,limit);const fee=steps[lv]
 return `<div class="branch"><i>${['✧','↗','⊞','↻','×'][i]}</i><h3>${name}</h3><p>${note}</p><div class="nodes">${steps.map((_,j)=>`<b class="${j<lv?'lit':''}">${j+1}</b>`).join('')}</div><small>Lv. ${lv} / ${steps.length}</small>
 <button data-do="skill" data-num="${i}" ${!fee||fee>s.cash||!skillOpen(s,i)?'disabled':''}>${!skillOpen(s,i)?'Butuh Royalties Lv. 1':fee?'Upgrade · '+money(fee):locked?(i<2?'Butuh '+tiers[limit-4]:'Butuh Proxy'):'Maksimal'}</button></div>`
 }).join('')}</div>`
}
function missions(){
 function list(group,rows,progress,claimed){
  return '<div class="quests">'+rows.map(([k,n,a,t],i)=>{
   const got=claimed.includes(i),v=Math.min(n,progress[k]||0)
   return `<div class="quest"><div class="grow"><b>${esc(t)}</b><div class="meter"><i style="width:${v/n*100}%"></i></div><small>${money(v)} / ${money(n)}</small></div><button class="sub" data-do="${group==='day'?'quest':'reward'}" data-group="${group}" data-num="${i}" ${got||v<n?'disabled':''}>${got?'Diambil ✓':'Klaim '+money(a)+(group==='day'?' ★':' koin')}</button></div>`
  }).join('')+'</div>'
 }
 const h=s.hourly,w=s.weekly
 return `<div class="linehead"><h2>Misi harian</h2><p>Reset 00.00 WITA · Maksimal 20 ★ per hari</p></div>
 ${list('day',quests,s.progress,s.claimed)}
 <div class="missionTitle"><h2>Bonus per jam</h2>${h?'Ganti pukul '+new Date((h.id+1)*3600000).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Makassar'})+' WITA':'Selesaikan semua misi harian untuk membuka 3 misi acak.'}</div>
 ${h?list('hourly',h.list,h.progress,h.claimed):''}
 <div class="missionTitle"><h2>Misi mingguan</h2>Reset setiap Senin pukul 00.00 WITA</div>
 ${w?list('weekly',w.list,w.progress,w.claimed):''}`
}
setInterval(async()=>{
 if(page!=='roll'||!s||tab!=='tasks'||document.hidden||busy||lock)return
 const t=time()
 if(dayAt(t)===s.day&&weekAt(t)===s.weekly?.id&&(!cleared(s)||s.hourly?.id===Math.floor(t/3600000)))return
 lock=true
 try{await action({op:'resume'});game()}catch(e){notice(e.message);if(e.status===409)location.reload()}finally{lock=false}
},3000)

function game(){
 if(page!=='roll')return mini()
 main.innerHTML=`<div class="line gamebar"><a href="/piko">← Playland</a>${banner()}</div>
 <div class="tabs">${Object.keys(navs).map(k=>`<button data-do="${k}" class="${tab===k?'on':''}">${navs[k]}${k==='tasks'&&dayReady(s)?'<sup>●</sup>':''}</button>`).join('')}</div>
 <section class="studio">${({draw:offer,album,plot:plots,tree,path:rankPanel,tasks:missions})[tab]()}</section>
 <dialog id="panel"><button class="close" aria-label="Tutup" data-do="close">×</button><div class="panelbody"></div></dialog>`
 if($('findCard'))filterAlbum()
 const d=$('panel')
 d.onclose=()=>{if(d.isConnected){choosing=opened=null;preview=null;odds=false}}
 if(choosing||opened||odds||preview){
  d.querySelector('.panelbody').innerHTML=preview?inspect(preview):odds?oddsTable():choosing?slotPicker():details(s.owned.find(c=>c.id===opened))
  d.showModal()
 }
 if(reveal){
  const panel=main.querySelector('.expo')
  if(panel)setTimeout(()=>panel.classList.remove('reveal'),890)
 }
 reveal=false;tick()
}
function tick(){
 if(!s||page!=='roll'||tab!=='plot'&&!opened)return
 const state=update(s,time(),cfg)
 if($('sum'))$('sum').textContent=money(state.owned.reduce((n,o)=>n+claimable(o),0))
 document.querySelectorAll('[data-bank]').forEach(el=>{const c=state.owned.find(o=>o.id===+el.dataset.bank);if(c)el.textContent=money(claimable(c))})
}
setInterval(tick,400)
window.addEventListener('focus',()=>{if(page==='roll'&&s&&dayAt(time())!==s.day)location.reload()})
async function action(move){
 const result=await api('studio',{move,rev,compact:move.op==='roll'})
 if(result.delta){
  Object.assign(s,result.delta)
  s.owned.forEach((c,i)=>c.bank=result.banks[i])
  result.data={state:s,rev:result.rev,added:0}
 }
 applyData(result.data,result.now)
 me.u.games.studio=result.data
 me.u.balance+=result.data.added;me.u.today+=result.data.added
 if(result.msg&&move.op!=='promote')setTimeout(()=>notice(result.msg),50)
 if(result.data.added)notice('Bintang diperoleh · +'+result.data.added+' ★')
 return result.frames||[]
}
document.getElementById('main').addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]')
 if(!b||busy||b.disabled)return
 const op=b.dataset.do,i=Number(b.dataset.num)
 if(op==='auto'&&auto){
  autoStop()
  if(lock)b.textContent='Menyelesaikan putaran…'
  else game()
  return
 }
 if(lock)return
 if(op==='auto'){
  if(!s.skill[3])return
  if(matchStop())return notice('Kartu pilihan sudah muncul. Beli, ubah centang, atau roll manual dulu.')
  settings=false;auto=true;game();spinLoop();return
 }
 if(auto)autoStop()
 if(op in navs||['shelf','vacant'].includes(op)){selectedCards.clear();picking=dupes=false}
 if(op==='dupes'){dupes=!dupes;selectedCards.clear();b.setAttribute('aria-pressed',String(dupes));return filterAlbum()}
 if(op==='batch'){picking=!picking;selectedCards.clear();return game()}
 if(picking&&op==='open'){
  if(s.slots.includes(i))return
  if(selectedCards.has(i))selectedCards.delete(i);else selectedCards.add(i)
  return filterAlbum()
 }
 if(picking&&op==='extras'){
  selectedCards.clear()
  const kept=new Set(),active=c=>s.slots.includes(c.id)
  const visible=new Set([...main.querySelectorAll('[data-find]')].filter(x=>!x.hidden).map(x=>Number(x.dataset.num)))
  for(const c of [...s.owned].sort((a,b)=>Number(active(b))-Number(active(a))||b.lv-a.lv||a.id-b.id)){
   const key=sameCard(c)
   if(kept.has(key)&&!active(c)&&visible.has(c.id))selectedCards.add(c.id)
   kept.add(key)
  }
  if(!selectedCards.size)notice('Tidak ada salinan ekstra di luar plot.')
  return filterAlbum()
 }
 if(picking&&op==='confirmBatch'){
  const batch=s.owned.filter(c=>selectedCards.has(c.id))
  const coins=batch.reduce((n,c)=>n+Math.floor(cardPrice(c)*.4)+claimable(c),0)
  const rare=batch.filter(c=>c.rank>=8||c.lv>1||c.custom).length
  if(!batch.length||!confirm('Lepas permanen '+batch.length+' kartu untuk '+coins.toLocaleString('id-ID')+' koin?'+(rare?'\nTermasuk '+rare+' kartu SS, Ultra, admin atau di atas Lv. 1.':'')+'\nKartu yang dipajang akan hilang dari pameran. Indeks tetap tersimpan.'))return
  return playMove({op:'releaseMany',ids:[...selectedCards]})
 }
 if(op==='prefs'){settings=!settings;game();return}
 if(op==='book'){book=b.dataset.book;tier=-1;game();return}
 if(op==='reward')return playMove({op,i,group:b.dataset.group,period:s[b.dataset.group]?.id})
 if(op==='quest')return playMove({op,i,day:s.day})
 if(op==='odds')game()

 if(op==='close'){opened=choosing=null;preview=null;odds=false;$('panel').close();return}
 if(op==='shelf'){book='roll';tab='album';catalog=true;tier=-1;return game()}
 if(op==='mine'){catalog=false;return game()}
 if(op==='tier'){tier=i;return game()}
 if(op==='view'){if(inBook(pool[i]?.id))preview=pool[i];return game()}
 if(op==='promote')return rankPrompt()
 if(op in navs){catalog=false;tab=op;focusSlot=null;return game()}
 if(op==='odds'){odds=true;return game()}
 if(op==='vacant'){catalog=false;focusSlot=i;tab='album';return game()}
 if(op==='open'){
  if(focusSlot!==null&&!s.slots.includes(i)){choosing=s.owned.find(c=>c.id===i);return playMove({op:'place',i:focusSlot,id:i})}
  opened=i;return game()
 }
 if(op==='choose'){choosing=s.owned.find(c=>c.id===i);return game()}
 if(op==='release'&&!confirm('Lepas kartu selamanya? Kamu mendapat 40% harga awal dan saldo koin utuh kartu.'))return
 if(op==='roll'&&offers().some(c=>c.rank>=3)&&!confirm('Ganti semua tawaran termasuk kartu langka?'))return
 await playMove({op,i,id:op==='place'?choosing.id:i,day:s.day})
})

function starFlight(canvas,started){
 const g=canvas.getContext('2d',{alpha:false})
 if(!g)return ()=>{}
 const tau=Math.PI*2,clamp=n=>Math.max(0,Math.min(1,n)),dots=Array.from({length:260},()=>[Math.random(),Math.random(),Math.random()])
 const colors=['#ff99da','#84eaff','#fff1a6','#bfaaff','#91ffe3']
 let frame
 function glow(x,y,r,color,power=1){
  const f=g.createRadialGradient(x,y,0,x,y,r)
  f.addColorStop(0,color);f.addColorStop(1,color+'00')
  g.globalAlpha=clamp(power);g.fillStyle=f;g.fillRect(x-r,y-r,r*2,r*2);g.globalAlpha=1
 }
 function comet(x,y,angle,len,r,color){
  g.save();g.translate(x,y);g.rotate(angle)
  const f=g.createLinearGradient(-len,0,0,0)
  f.addColorStop(0,color+'00');f.addColorStop(.82,color);f.addColorStop(1,'#ffffff')
  g.fillStyle=f;g.beginPath();g.moveTo(-len,0);g.lineTo(0,-r);g.lineTo(0,r);g.fill()
  glow(0,0,6*r,color);glow(0,0,2*r,'#ffffff')
  g.restore()
 }
 function paint(now){
  const t=(now-started)/1000,scale=Math.min(1.6,1400/Math.max(innerWidth,innerHeight))
  const w=Math.round(innerWidth*scale),h=Math.round(innerHeight*scale),d=Math.min(w,h),l=Math.hypot(w,h)
  if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  g.fillStyle='#070821';g.fillRect(0,0,w,h)
  g.save();g.translate(w/2,h*.47)
  g.globalCompositeOperation='lighter'
  const charge=clamp((t-1.2)/1.65),burst=Math.max(0,t-2.85)
  glow(0,0,l*.63,'#2944ad',.8-.4*clamp(burst))
  glow(0,0,d*.8,'#932569',charge*.62)
  for(const [a,b,c] of dots){
   const theta=a*tau+t*.05,dist=(b+.04)*l*.58
   g.fillStyle=colors[Math.floor(c*5)]
   g.globalAlpha=.55+.4*Math.sin(t*3+a*300)
   g.fillRect(Math.cos(theta)*dist,Math.sin(theta)*dist,2*c+.5,2*c+.5)
  }
  g.globalAlpha=1
  if(t<1.65){
   for(let i=0;i<105;i++){
    const z=i/105,r=d*(.04+z*z*.86),a=t*2.5+z*6+i%3*tau/3
    glow(Math.cos(a)*r,Math.sin(a)*r*.8,r*.54+6,i%2?'#45abff':'#715aff',.49*clamp((1.65-t)*3))
   }
  }
  if(t<2.85){
   const u=clamp((t-1.12)/1.35),x=-w*.6*(1-u),y=-h*.43*(1-u)
   if(t>1.12)comet(x,y,Math.atan2(h*.43,w*.6),l*.5,d*.013,charge>.6?'#ff9842':'#65eaff')
   const n=t<1.12?.5+t*.4:charge**3
   glow(0,0,d*.32,charge>.6?'#ff9353':'#8eeaff',n)
   for(let i=0;i<12;i++)comet(0,0,i*tau/12+t*.57,d*n*(i%3?.23:.58),d*.009*n,colors[i%5])
  }else{
   for(let i=0;i<55;i++){
    const a=i*2.4+burst*.08,r=(1-Math.exp(-burst*3))*l*(.17+dots[i][1]*.46)
    comet(Math.cos(a)*r,Math.sin(a)*r,a,Math.max(0.1,r*.81*Math.exp(-burst*1.9)),d*.008*Math.exp(-burst*1.6),colors[i%5])
   }
   glow(0,0,l,'#ffffff',1-burst*1.9)
   for(let i=0;i<46;i++){
    const [a,b,c]=dots[i],x=(a-.5)*w,y=((b+burst*(.08+c*.21))%1-.5)*h
    g.save();g.translate(x,y);g.rotate(6*c+burst*3);g.fillStyle=colors[i%5];g.fillRect(-2,-4,4,9*c+2);g.restore()
   }
  }
  g.restore()
  if(t<6.7)frame=requestAnimationFrame(paint)
 }
 frame=requestAnimationFrame(paint)
 return ()=>cancelAnimationFrame(frame)
}
function ultraScene(card,index,total){
 return new Promise(resolve=>{
  const box=document.createElement('dialog')
  if(!box.showModal||document.hidden)return resolve()
  const quiet=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let timer,end,stop,shown=false
  function close(){
   clearTimeout(timer);clearTimeout(end);stop?.();box.remove();resolve()
  }
  try{
   box.className='tdCinema'
   box.setAttribute('aria-label','Kartu Ultra')
   box.innerHTML='<canvas aria-hidden="true"></canvas><section><small>OSHIROLL　/　PRISMATIC'+(total>1?'　'+index+' / '+total:'')+'</small><strong>ULTRA</strong>'+artCard(card)+'<b>'+fullName(card.member)+'</b></section><button type="button">Lewati</button>'
   document.body.append(box)
   const button=box.querySelector('button')
   function show(){
    if(shown)return
    shown=true;clearTimeout(timer);box.classList.add('tdShown')
    button.textContent=index<total?'Kartu berikutnya':'Lihat hasil'
    end=setTimeout(close,4100)
    try{sound.play('card',8)}catch{}
   }
   button.onclick=()=>{if(shown)return close();stop?.();box.querySelector('canvas').hidden=true;box.querySelector('canvas').style.display='none';show()}
   box.oncancel=e=>{e.preventDefault();close()}
   box.showModal();watchPhotos()
   if(quiet)show()
   else{
    const cancel=starFlight(box.querySelector('canvas'),performance.now())
    stop=cancel
    timer=setTimeout(show,3100)
   }
  }catch{close()}
 })
}
const ultraQueue=[]
let celebrating=false,waitingForReveal=false
let omnyxQueue=[],omnyxShowing=false
function omnyxBanner(msg){
 omnyxQueue.push(msg)
 if(omnyxShowing)return
 function next(){
  if(!omnyxQueue.length){omnyxShowing=false;return}
  omnyxShowing=true
  const [player,...parts]=omnyxQueue.shift().split(' · ')
  const banner=document.createElement('aside');banner.className='tdOmnyxJackpot';banner.setAttribute('role','status')
  banner.innerHTML='<div class="omnyxSigil" aria-hidden="true">∞</div><div><small>GLOBAL ANNOUNCEMENT · THE ABSOLUTE</small><strong>OMNYX ASCENDED</strong><p><b></b> telah mencapai rank tertinggi OshiRoll.</p><em></em></div>'
  banner.querySelector('b').textContent=player;banner.querySelector('em').textContent=parts.join(' · ')
  document.body.append(banner);setTimeout(()=>{banner.remove();next()},9800)
 }
 next()
}
function ultraBanner(msg){
 ultraQueue.push(msg)
 if(celebrating)return
 function next(){
  if(!ultraQueue.length){celebrating=false;return}
  celebrating=true
  // A modal cutscene hides the banner. Start its full timer only after reveal.
  if(waitingForReveal||document.hidden||document.querySelector('dialog[open]')){
   setTimeout(next,200)
   return
  }
  const [player,...parts]=ultraQueue.shift().split(' · ')
  const banner=document.createElement('aside')
  banner.className='tdJackpot';banner.setAttribute('role','status')
  banner.innerHTML='<i aria-hidden="true">✦</i><div><small>GLOBAL　/　OSHIROLL</small><strong>ULTRA DROP</strong><div><b></b> mendapatkan <em></em>!</div></div>'
  banner.querySelector('b').textContent=player
  banner.querySelector('em').textContent=parts.join(' · ')
  document.body.append(banner)
  setTimeout(()=>{banner.remove();next()},6300)
 }
 next()
}


async function playMove(m){
 if(lock)return
 lock=true
 try{
  if(m.op==='roll'){
   const start=performance.now(),delay=Math.max(0,lastStart+210-start)
   main.classList.add('rolling')
   if(delay)await waitRoll(delay)
   if(m.auto&&(!auto||document.hidden)){main.classList.remove('rolling');game();return}
   lastStart=performance.now()
   sound.play('roll')
   waitingForReveal=true
   const frames=await action(m)
   if(m.auto&&auto)nextInterval=3250+Math.random()*120
   const frameDelay=m.auto&&frames.length?Math.max(175,Math.min(310,(nextInterval-(performance.now()-lastStart)-225)/frames.length)):235
   main.classList.remove('rolling')
   if(!document.hidden){
    for(const cards of frames){
     if(!auto||document.hidden)break
     paintRoll(cards)
     await waitRoll(frameDelay)
    }
    const rest=(m.auto?170:200)-(performance.now()-start)
    if(rest>0)await waitRoll(rest)
   }
   reveal=true
   const best=Math.max(...offers().map(o=>o.rank))
   const ultras=offers().filter(o=>o.rank===9)
   if(ultras.length){
    for(const [i,c] of ultras.entries())await ultraScene(c,i+1,ultras.length)
   }else if(!m.auto||matchStop())sound.play('card',best)
   waitingForReveal=false
   if(m.auto&&matchStop()){autoStop();notice('Auto Stop · '+ranks[offers().find(o=>o.rank===9||stops.includes(o.rank)).rank])}
   }else if(m.op==='promote'){
   await action(m)
   if(s.ladder===m.target)await rankShow(s.ladder,(n,t)=>sound.play('rank',n,t))
  }else{await action(m);sound.play(m.op)}

  if(m.op==='releaseMany'){picking=false;selectedCards.clear()}
  if(m.op==='buy'&&!offers().length){catalog=false;choosing=s.owned.at(-1);tab='album'}
  if(['place','remove','release'].includes(m.op)){
   opened=choosing=focusSlot=null;tab=m.op==='release'?'album':'plot'
  }
  game();spinLoop()

 }catch(e){main.classList.remove('rolling');autoStop();notice(e.message);game();if([401,409].includes(e.status))setTimeout(()=>location.reload(),1100)}
 finally{waitingForReveal=false;lock=false}
}



let hint=0,peek=false
function mini(){
 const k=gameIds[page],g=s.games[k],success=s.stats[k]||0
 let content=''
 if(!g||!ids.includes(g.member)){
  const logoKey=k==='guess'?'tebak':k==='puzzle'?'puzzle':'brewek'
  content=`<div class="ministart">${gameLogo(logoKey)}<p>${({guess:'Tebak nama dari potongan foto. Gunakan petunjuk kalau perlu.',puzzle:'Ketuk dua potongan untuk menukar posisinya sampai gambar utuh.',tear:'Sobek segel foil lalu tarik kartu dari bungkusnya.'})[k]}</p></div>`
 }else if(g.done){
  const won=!g.failed&&(k!=='guess'||g.answer===g.member)
  content=`<div class="solved">${k==='tear'?artCard({member:g.member,rank:personFor(g.member).rank??0}):imageTag(g.member)}<h2>${won?'✦ ':''}${fullName(g.member)}</h2><p>${!won?(k==='puzzle'?'Langkah habis.':'Belum tepat.')+' Rentetan direset.':k==='puzzle'?'Selesai dalam '+g.turns+' langkah.':k==='tear'?'Kartu terbuka! Main Oshi Roll untuk mengoleksinya.':'Tebakan kamu tepat!'}</p></div>`
 }else if(k==='guess'){
  content=`<div class="guess" style="--scale:${[[2.1,1.45,1],[3.6,2.6,1.9],[5.4,4.3,3.3]][g.level??0][hint]}">${imageTag(g.member)}</div><div class="answers">${g.options.map(id=>`<button data-answer="${esc(id)}">${fullName(id)}</button>`).join('')}</div><button id="hint" class="text" ${hint===2?'disabled':''}>Lihat lebih luas · ${2-hint} petunjuk</button>`
 }else if(k==='puzzle'){
  const n=g.n
  content=`<div class="line"><b>${g.turns} / ${g.limit||"∞"} langkah</b><button id="peek" class="muted sub">${peek?'Kembali':'Intip foto'}</button></div>
  <div class="pieces" style="--n:${n}">${g.tiles.map((t,i)=>{
   const v=peek?i:t
   return `<button data-piece="${i}" aria-label="Petak ${i+1}" class="${selected===i?'marked':''}" ${peek?'disabled':''}><img draggable="false" alt="" src="${src(g.member)}" style="--focal:${focal(g.member)}%;left:-${(v%n)*100}%;top:-${Math.floor(v/n)*100}%"></button>`
  }).join('')}</div><p>Pilih dua potongan untuk ditukar.</p>`
 }else{
  content=packMarkup(g)
 }
 if(k==='tear'&&g?.done){
  content='<h2>Masuk indeks</h2><div class="deals">'+(g.pack||[g.member]).map((member,i)=>`<div style="animation-delay:${i*.12}s">${artCard({member,rank:personFor(member).rank})}</div>`).join('')+'</div>'
 }
 if(k==='tear'&&(!g||g.done||!ids.includes(g.member)))content+=`<p>5 kartu untuk indeks bersama. Kartu paket tidak menghasilkan koin plot.</p><button data-new="3" ${s.cash<10000?'disabled':''}>Buka 5 kartu · 10.000 koin</button>`
 if(k!=='tear'){
  const series=s.series?.[k],level=g?.level??series?.level??0,run=series?.run||0
  const [name,goal,stars]=modes[level]
  content=`<section class="series"><b>${name} · ${run}/${goal} beruntun</b> <span>+${stars} ★</span><progress value="${run}" max="${goal}"></progress>
   ${g?.capped?'Batas bintang harian tercapai.':g?.prize?'Berhasil! +'+g.prize+' ★':k==='puzzle'?'Selesaikan sebelum langkah habis.':'Jawaban salah mengulang rentetan.'}</section>`+content
  if(!g||g.done||!ids.includes(g.member))content+=`<div class="levels">${modes.map(([label,target,reward,size,limit],i)=>`<button data-new="${i}" class="${level===i?'':'muted'}">${label}<small>${k==='puzzle'?size+'×'+size+' · '+limit+' langkah':(2.1+i*1.5+(i===2?.3:0)).toFixed(1)+'× zoom'}<br>${target} benar · +${reward} ★</small></button>`).join('')}</div><p>Ganti level mereset rentetan game ini. Batas bersama misi harian 20 ★ per hari.</p>`
 }
 main.innerHTML=`<div class="line gamebar"><a href="/piko">← Playland</a><a href="/roll#tasks">Misi · ${me.u.balance} ★</a></div>
 ${k==='tear'?`<div class="spinBar"><a href="/roll">← OshiRoll · ${money(s.cash)} koin</a><a href="/roll#index-brewek">Indeks Brewek ↗</a></div>`:''}
 <div class="minigame ${k==='tear'&&g?.done?'booster':''}"><span class="overline">${sample} &nbsp; / &nbsp; ${success} sukses</span><h1>${names[page]}</h1>${content}</div>`
 async function submit(m){
  if(lock)return
  lock=true
  try{await action(m);if(m.op!=='rip')sound.play(m.op);selected=-1;hint=0;peek=false;mini()}
  catch(e){notice(e.message);if(e.status===409||e.status===401)setTimeout(()=>location.reload(),900);else mini()}
  finally{lock=false}
 }
 main.querySelectorAll('[data-new]').forEach(b=>b.onclick=()=>{
  const level=+b.dataset.new
  if(k!=='tear'&&s.series?.[k]?.run&&level!==s.series[k].level&&!confirm('Ganti level dan ulang rentetan dari nol?'))return
  submit({op:'new',kind:k,level})
 })
 main.querySelectorAll('[data-answer]').forEach(b=>b.onclick=()=>submit({op:'answer',answer:b.dataset.answer}))
 if($('hint'))$('hint').onclick=()=>{hint++;mini()}
 if($('peek'))$('peek').onclick=()=>{peek=!peek;selected=-1;mini()}
 main.querySelectorAll('[data-piece]').forEach((b,i)=>b.onclick=()=>{
  if(lock)return
  if(selected===i||selected===-1){selected=selected===i?-1:i;b.classList.toggle('marked',selected===i);return}
  submit({op:'swap',moves:[[selected,i]]})
 })
 if(g&&!g.done&&$('envelope'))bindPack(g,submit)
}
document.documentElement.dataset.theme=localStorage.getItem('td-play-theme')||'light'
function theme(){
 const dark=document.documentElement.dataset.theme==='dark'
 document.getElementById('theme').textContent=dark?'☀':'☾'
 document.getElementById('theme').ariaLabel=dark?'Ganti ke mode terang':'Ganti ke mode gelap'
}
theme()
document.getElementById('theme').onclick=()=>{
 const val=document.documentElement.dataset.theme==='dark'?'light':'dark'
 localStorage.setItem('td-play-theme',val);document.documentElement.dataset.theme=val;theme()
}
async function timed(promise,ms=12000){
 let timer
 try{return await Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Server belum merespons. Periksa koneksi atau status layanan.')),ms)})])}
 finally{clearTimeout(timer)}
}
async function pikoFetch(url,options){
 const ctrl=new AbortController(),t=setTimeout(()=>ctrl.abort(),16000)
 try{
  const res=await fetch(url,{...options,signal:ctrl.signal})
  if(res.status>=500||res.status===429){
   const ayo=res.headers?.get?.('x-ayo-error')
   if(ayo&&/^[A-Z0-9]{3,12}$/.test(ayo))throw Error('Klaim belum terkonfirmasi [AYO-'+ayo+']. Coba lagi sebentar.')
   const code=(res.headers?.get?.('x-vercel-error')||'').replace(/[^A-Za-z0-9_-]/g,'').slice(0,60)
   throw Object.assign(Error('Layanan Piko belum tersedia (HTTP '+res.status+' '+code+'). Tunggu sebentar sebelum mencoba lagi.'),{status:res.status})
  }
  return res
 }catch(e){if(e.name==='AbortError')throw Error('Server tidak merespons dalam 16 detik. Periksa progres sebelum mengulang aksi.');throw e}
 finally{clearTimeout(t)}
}
async function adminGame(){
 main.innerHTML='<div class="box narrow">Memeriksa sesi admin…</div>'
 if(!window.supabase||!window.SB_URL||!window.SB_ANON){main.textContent='Koneksi ke login admin belum tersedia. Cek config.js dan koneksi internet.';return}
 const sb=window.supabase.createClient(window.SB_URL,window.SB_ANON)
 async function checkAdmin(){
  const {data:{session}}=await timed(sb.auth.getSession())
  if(session){
   const r=await pikoFetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'owner'})})
   if(r.ok)return dashboard(sb)
   main.innerHTML=`<div class="box stack narrow"><span class="tag">TrishaaDaily Playland</span><h1>${r.ok?'Admin Game':'Akses ditolak'}</h1><p>${r.ok?'Login pemilik terverifikasi. Fitur pengelolaan game akan hadir di tahap berikutnya.':'Gunakan akun pemilik yang sama dengan panel utama.'}</p><a href="/piko">Ke Playland →</a><button id="adminOut">Keluar dari sesi admin</button></div>`
   $('adminOut').onclick=async()=>{await sb.auth.signOut({scope:'local'});location.reload()}
  }else{
   main.innerHTML='<form class="box login stack" id="signin"><span class="tag">TrishaaDaily Playland</span><h1>Admin Game</h1><p>Masuk dengan akun admin website.</p><label>Email<input type="email" name="email" autocomplete="username" required></label><label>Password<input type="password" name="password" autocomplete="current-password" required></label><button>Masuk</button></form>'
   $('signin').onsubmit=e=>{e.preventDefault();task(async()=>{const {error}=await sb.auth.signInWithPassword(Object.fromEntries(new FormData($('signin'))));if(error)throw Error('Login admin gagal. Cek akun dan koneksi.');await checkAdmin()})}
  }
 }
 try{await checkAdmin()}catch(e){
  main.innerHTML='<div class="box narrow stack"><h2>Admin Game belum termuat</h2><p>'+esc(e.message)+'</p><button id="retryAdmin">Coba lagi</button></div>'
  $('retryAdmin').onclick=()=>task(adminGame)
 }
}


const $=id=>document.getElementById(id),main=$('main'),page=document.body.dataset.page
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const titles={roll:1,tebak:1,puzzle:1,brewek:1}
let me,busy=false,timer
const menu=document.querySelector('header nav')
if(menu&&!menu.querySelector('a[href="/#saluran"]')){
 const channel=document.createElement('a');channel.href='/#saluran';channel.textContent='Saluran'
 menu.insertBefore(channel,menu.querySelector(':scope > .spot'))
 menu.closest('header').classList.add('playNav')
}
const activePath={showcase:'/pameran',cardnews:'/kabar-kartu'}[page]||(titles[page]?'/piko':'/'+page);document.querySelector('nav a[href="'+activePath+'"]')?.classList.add('on')
function notice(t){
 const d=document.querySelector('dialog[open]')
 if(d){d.querySelector('.toast')?.remove();const n=document.createElement('div');n.className='toast';n.textContent=t;d.append(n);setTimeout(()=>n.remove(),2200);return}
 clearTimeout(timer);$('notice').hidden=false;$('notice').textContent=t;timer=setTimeout(()=>$('notice').hidden=true,6000)}
async function task(fn){
 if(busy)return
 busy=true;main.inert=true
 try{await fn()}catch(e){notice(e.message);if(e.status===401||e.status===409)await init().catch(()=>{})}
 finally{main.inert=false;busy=false}
}
async function api(action,data={},route='piko'){
 const res=await pikoFetch('/api/'+route,{method:'POST',headers:{'Content-Type':'application/json','x-td':'1'},body:JSON.stringify({action,...data,...(route==='piko'&&action!=='me'?{account:me.name}:{})})})
 const r=await res.json().catch(()=>({error:'Periksa koneksi dan API.'}))
 if(!res.ok||r.error)throw Object.assign(Error(r.error||'Gagal terhubung'),{status:res.status})
 return r
}
function gate(){
 const ready=!!me.name
 main.innerHTML=`<div class="login stack"><div class="hero">${skyline()}<small class="tag">TrishaaDaily</small><h1>${page==='sela'?'Chat OshiTalk':'Playland'}</h1></div>
 <div class="box stack"><h2>${ready?'Hai, '+esc(me.name)+'!':'Satu akun buat semuanya'}</h2>
 <p>${ready?'Aktifkan profil dengan akun streaming yang sedang masuk.':'Progres game, tiket, dan obrolan terhubung ke akun streaming kamu.'}</p>
 <button id="join">Gunakan akun streaming</button>
 ${ready?'':`<div class="row"><button class="soft grow" id="login">Masuk</button><button id="register" class="hot grow">Buat akun</button></div>
 <form id="account" hidden><label>Username<input name="username" autocomplete="username" required pattern="[a-zA-Z0-9_]{3,24}" maxlength="24" placeholder="huruf, angka, atau _"></label>
 <label id="pikoMail" hidden>Email<input type="email" name="email" required disabled autocomplete="email" maxlength="254"></label><a href="/profil?dari=piko#lupa" id="forgotPiko">Lupa password?</a><label>Password<input type="password" required name="password" minlength="8" maxlength="128" placeholder="Minimal 8 karakter"></label>
 <button id="submit"></button><small>Akun baru otomatis terhubung ke Streaming.</small></form>`}</div></div>`
 const join=async()=>{await api('join');await init()}
 $('join').onclick=()=>ready?task(join): (notice('Kamu belum login. Masuk dengan akun streaming atau buat akun dulu ya.'),$('login').click())
 if(!ready)for(const a of ['register','login'])$(a).onclick=()=>{
  const f=$('account');f.hidden=false;$('submit').textContent=a==='login'?'Masuk & lanjutkan':'Buat akun & lanjutkan'
  $('pikoMail').hidden=f.elements.email.disabled=a==='login';$('forgotPiko').hidden=a!=='login';f.elements.password.autocomplete=a==='login'?'current-password':'new-password'
  f.onsubmit=e=>{e.preventDefault();task(async()=>{me=await api(a,Object.fromEntries(new FormData(f)),'stream');await join()})}
 }
}
let lastShop=0
async function shop(){
 lastShop=Date.now()
 const {items,claims,balance,reward}=await api('shop');me.u.balance=balance
 main.innerHTML=`<section class="stack narrow"><div class="hero">${skyline()}<small class="tag">Kios Bintang</small><h1>★ ${me.u.balance}</h1></div>
 <button id="reloadKios" class="muted">Perbarui Kios</button><p>Tiket langsung membuka show untuk akun ini. Penukaran berlaku sekali per show dan tidak bisa dipindahkan.</p>
 ${reward?reward.used_at?`<a class="voucher" href="/streaming/${esc(reward.show_id)}">Tiket Ayo Senyumlah · ${esc(reward.show_title)} ↗</a>`:'<div class="voucher"><b>1 tiket Ayo Senyumlah</b><br>Pilih show berbayar terjadwal atau live yang masih punya stok. Saldo Bintang tetap utuh.</div>':''}
 ${items.map((x,i)=>{
 const when=x.starts?new Date(x.starts).toLocaleString('id-ID',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Makassar'})+' WITA':'Replay'
 const button=x.mode==='free'||x.owned?`<a href="/streaming/${esc(x.id)}">${x.owned?'Tiket saya':'Gratis'} ↗</a>`:x.mode==='pending'?'<span class="tag">Menunggu harga</span>':`<button data-offer="${i}" ${!x.stock||x.cost>me.u.balance?'disabled':''}>${x.stock?'Tukar '+x.cost+' ★':'Habis'}</button>`
 const redeem=reward&&!reward.used_at&&!x.owned&&x.mode==='sale'&&x.stock>0&&['live','scheduled'].includes(x.state)
 return `<article class="showPass">${x.cover?`<img alt="" loading="lazy" src="${esc(x.cover)}">`:'<div class="passStar">✦</div>'}<div><small>${x.state==='live'?'● LIVE · ':''}${when}</small><h3>${esc(x.title)}</h3>${x.mode==='sale'?'<small>Sisa '+x.stock+' tiket</small>':''}<div class="passActions">${button}${redeem?`<button class="muted" data-voucher="${i}">Pakai tiket event</button>`:''}</div></div></article>`
 }).join('')||'<div class="box">Belum ada jadwal streaming.</div>'}

 <h2>Riwayat penukaran</h2>${claims.map(x=>`<a class="box line" href="/streaming/${esc(x.event)}">${esc(x.title)} · −${x.cost} ★ <small>${new Date(x.at_time).toLocaleDateString('id-ID')} →</small></a>`).join('')||'<small>Belum ada tiket yang ditukar.</small>'}<a href="/piko">← Main lagi</a></section>`
 for(const b of main.querySelectorAll('[data-voucher]'))b.onclick=()=>task(async()=>{
  const x=items[b.dataset.voucher]
  if(!confirm('Gunakan 1 tiket Ayo Senyumlah untuk '+x.title+'? Pilihan ini tidak bisa diubah.'))return
  await api('ayoRedeem',{event:x.id});await shop();notice('Akses show sudah aktif!')
 })
 $('reloadKios').onclick=()=>task(init)
 main.querySelectorAll('[data-offer]').forEach(el=>el.onclick=()=>task(async()=>{
  const x=items[el.dataset.offer]
  if(confirm('Tukar '+x.cost+' Bintang untuk '+x.title+'?')){
   await api('buy',{event:x.id,cost:x.cost});await init();notice('Tiket aktif! Buka show dari riwayat.')
  }
 }))
}
async function compress(file){
 if(!file||!/^image\/(jpeg|png|webp)$/.test(file.type)||file.size>6000000)throw Error('Pilih JPG, PNG, atau WebP maksimal 6 MB.')
 const im=await createImageBitmap(file),scale=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas')
 c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale))
 c.getContext('2d').drawImage(im,0,0,c.width,c.height);im.close()
 const result=c.toDataURL('image/jpeg',.76)
 if(result.length>930000)throw Error('Foto terlalu besar. Coba foto lain.')
 return result
}
async function sela(){
 const head=`<div class="row"><div class="avatar">${portrait()}</div><div><h2>Trisha AI</h2><small>Simulasi buatan fans · Bukan member asli</small></div></div>`
 if(location.hash!=='#trisha'){
  main.innerHTML=`<section class="narrow stack"><div class="hero">${skyline()}<span class="tag">TrishaaDaily</span><h1>Chat OshiTalk</h1></div>
  <h2>Mau ngobrol sama siapa?</h2><article class="box stack">${head}<p>Lembut, suka bercanda, kadang jahil dikit. Cerita soal hari kamu atau tunjukin foto favoritmu.</p><a class="btn hot" href="#trisha">Buka obrolan →</a></article></section>`
  return
 }
 const {history}=await api('history')
 main.innerHTML=`<section class="box stack narrow"><div class="line"><a href="/sela#pilih">← Karakter</a><button class="soft sub" id="clear">Hapus riwayat</button></div>${head}
 <div class="talk" id="talk" aria-live="polite"></div>
 <details><summary>Privasi & batas chat</summary><small>Pesan dan foto untuk AI dikirim ke OpenAI. Jangan kirim data pribadi, foto sensitif, atau foto orang tanpa izin. Website menyimpan 12 pasang pesan terakhir dan nama file album, tanpa menyimpan foto unggahan. Balasan bisa keliru. Kuota 12 permintaan per akun per hari, termasuk foto album. Admin database dapat membaca riwayat. OpenAI dapat menyimpan log keamanan hingga 30 hari secara default. Hapus riwayat hanya berlaku di website ini.</small></details>
 <label><input type="checkbox" id="agree"> <small>Aku setuju pesan dan foto diproses oleh OpenAI.</small></label>
 <img hidden alt="Lampiran" id="preview"><div class="row"><label class="pick" for="pic">+ Foto</label><input hidden id="pic" type="file" accept="image/jpeg,image/png,image/webp"><button id="remove" hidden class="sub soft">Lepas</button>
 ${me.album?'<button id="album" class="sub soft">Foto acak dari album</button>':''}</div>
 <form class="row" id="send"><textarea rows="2" class="grow" maxlength="600" placeholder="Tulis cerita kamu…" id="msg"></textarea><button ${me.ready?'':'disabled'}>Kirim</button></form><small id="status">${me.ready?'':'AI belum diaktifkan admin.'}</small></section>`
 const talk=$('talk'),pic=$('pic'),msg=$('msg')
 let image=''
 function render(h){
  talk.replaceChildren()
  if(!h.length)talk.textContent='Mulai obrolan baru di sini ♡'
  for(const m of h){
   const el=document.createElement('div');el.className='bubble'+(m.role==='user'?' me':'');el.textContent=m.content
   if(m.photo&&/^[\w-]+\.(jpg|png|webp)$/.test(m.photo)){const im=new Image();im.src='/sela-album/'+m.photo;im.alt='Album komunitas';im.onload=()=>talk.scrollTop=talk.scrollHeight;el.append(im)}
   talk.append(el)
  }
  talk.scrollTop=talk.scrollHeight
 }
 render(history)
 function reset(){image='';pic.value='';$('preview').removeAttribute('src');$('preview').hidden=$('remove').hidden=true}
 $('remove').onclick=reset
 pic.onchange=()=>task(async()=>{const f=pic.files[0];reset();if(f){image=await compress(f);$('preview').src=image;$('preview').hidden=$('remove').hidden=false}})
 $('clear').onclick=()=>task(async()=>{if(confirm('Hapus riwayat Trisha AI dari akun ini?')){await api('clear');reset();msg.value='';render([])}})
 const send=photo=>task(async()=>{
  if(!$('agree').checked)return notice('Baca privasi dan centang persetujuan dulu.')
  if(!photo&&!image&&!msg.value.trim())return notice('Isi pesan atau pilih foto.')
  $('status').textContent='Menunggu balasan…'
  try{
   const r=await api('say',{consent:true,photo,text:photo?'':msg.value,image:photo?'':image})
   render(r.history);if(!photo){msg.value='';reset()}
  }finally{$('status').textContent=''}
 })
 $('send').onsubmit=e=>{e.preventDefault();send(false)}
 if($('album'))$('album').onclick=()=>send(true)
}
async function dashboard(sb){
 const call=async(op,data={})=>{
  const {data:{session}}=await timed(sb.auth.getSession())
  if(!session)throw Error('Login lagi sebagai admin.')
  const r=await pikoFetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'owner',op,...data})})
  const out=await r.json()
  if(!r.ok)throw Error(out.error||'Akses ditolak.')
  return out
 }
 let skip=0,chosen='',query='',view='Pemain'
 const pages=['Pemain','Profil','Kios','Oshi Roll','Event','Pengumuman','Log','Update Web']
 main.innerHTML=`<div class="line" style="flex-wrap:wrap"><h1>Admin Game</h1><button class="muted" id="adminOut">Keluar</button></div><div class="filters">${pages.map(k=>`<button class="muted" data-view="${k}">${k}</button>`).join('')}</div><section id="desk" class="box stack"></section>`
 $('adminOut').onclick=async()=>{await sb.auth.signOut({scope:'local'});location.reload()}
 const desk=$('desk')
 const refreshButton=document.createElement('button');refreshButton.className='text';refreshButton.textContent='Perbarui'
 refreshButton.onclick=()=>task(draw);$('adminOut').before(refreshButton)
 const input=(n,label,props='')=>`<label>${label}<input required name="${n}" ${props}></label>`
 const num=(n,label,value,min,max)=>input(n,label,`type="number" min="${min}" max="${max}" value="${value}"`)
 const bind=(id,op,ask,prepare=async x=>x)=>{
  const f=$(id)
  f.onsubmit=e=>{e.preventDefault();task(async()=>{
   const raw=Object.fromEntries(new FormData(f))
   for(const el of f.querySelectorAll('input[type=number]'))raw[el.name]=el.valueAsNumber
   const payload=await prepare(raw)
   if(ask&&!confirm(typeof ask==='function'?ask(payload):ask))return
   const result=await call(op,{...payload,uid:f.dataset.uid||=crypto.randomUUID()})
   notice(op==='card'&&payload.mode!=='roll'?'Hadiah dikirim ke '+result.value+' pemain.':op==='stars'?'Saldo baru '+result.value+' ★':'Berhasil disimpan.')
   await draw()
  })}
 }
 async function profile(){
  cfg=await call('config');catalogue()
  const account=chosen,p=await call('profile',{target:account}),s=p.state
  if(account!==chosen||!$('info'))return
  const owned=s?.owned||[],rollIndex=s?.indexes?.roll||{},known=new Set([...Object.keys(rollIndex).filter(id=>(Number(rollIndex[id])||0)>0),...owned.filter(c=>!c.custom&&ids.includes(c.member)).map(c=>c.member)])
  const discovered=pool.filter(c=>known.has(c.id)).length,missing=pool.length-discovered
  const optionLabel=c=>`${ranks[c.rank]} · ${c.name}${c.version?' — '+c.version:''}`
  const customRoll=(cfg?.cards||[]).filter(c=>c.active&&Number(c.weight)>0)
  $('info').innerHTML=`<h2>${esc(chosen)} · ${money(p.balance)} ★</h2><p>${money(s?.cash||0)} koin tersimpan · ${owned.length} kartu · ${s?.draws||0} roll</p>
  <section class="adminGrant box stack">
   <h3>Luck pribadi · OshiRoll</h3>
   <p id="privateStatus">Memeriksa bonus…</p>
   <form class="stack" id="privateForm">
    ${num('luck','Pengali Luck (2–10.000×)',2,2,10000)}
    <div class="tdDuration"><div>${num('hours','Jam',1,0,168)}${num('minutes','Menit',0,0,59)}</div><div>${[1,2,6,12,24].map(x=>'<button type="button" class="muted" data-h="'+x+'">'+x+' jam</button>').join('')}</div></div>
    <small>Maksimal 7 hari. Hanya @${esc(account)} yang menerima notifikasi. Pengali tertinggi antara Luck pribadi dan global yang berlaku.</small>
    <button class="hot" id="privateGive" disabled>Berikan Luck</button>
    <button class="muted" type="button" id="privateStop" hidden>Cabut Luck pribadi</button>
   </form>
  </section>
  <form id="stars" class="row">${num('delta','Perubahan bintang (+/−)',1,-100000,100000)}<button>Ubah saldo</button></form>
  <section class="adminGrant box stack">
   <div class="line" style="flex-wrap:wrap;align-items:center"><div><h3>Hadiah kartu OshiRoll</h3><small>${discovered}/${pool.length} indeks OshiRoll ditemukan · ${Math.max(0,200-owned.length)} slot koleksi tersedia</small></div><span class="tag">Admin only</span></div>
   <form id="grantCardForm" class="stack">
    <label>Kartu dari katalog roll<select name="member" required><optgroup label="Kartu resmi OshiRoll">${pool.map(c=>`<option value="${c.id}">${esc(optionLabel(c))}</option>`).join('')}</optgroup>${customRoll.length?`<optgroup label="Kartu custom yang aktif di Roll">${customRoll.map(c=>`<option value="${c.id}">${esc(optionLabel(c))} · Custom</option>`).join('')}</optgroup>`:''}</select></label>
    <div class="adminGrantFields">
     <label>Level kartu<input name="level" type="number" min="1" max="20" value="1" required></label>
     <label>Jumlah kartu<input name="quantity" type="number" min="1" max="10" value="1" required></label>
    </div>
    <button class="hot">Berikan kartu pilihan</button>
   </form>
   <div class="adminGrantAll">
    <div><b>Lengkapi seluruh indeks</b><small>Berikan semua kartu katalog yang belum tercatat. Kartu yang sudah dimiliki tidak digandakan. Kartu tambahan masuk koleksi pada Lv. 1.</small></div>
    <button type="button" id="grantAllCards" ${missing===0?'disabled':''}>${missing?`Berikan ${missing} kartu tersisa`:'Indeks sudah lengkap ✓'}</button>
   </div>
  </section>
  <p>Hapus satu kartu dari plot atau koleksi. Riwayat indeks tetap ada.</p><div class="plots catalog">${[...owned].sort((a,b)=>(s.slots.includes(a.id)?s.slots.indexOf(a.id):999)-(s.slots.includes(b.id)?s.slots.indexOf(b.id):999)).map(c=>`<div class="slot full">${artCard(c)}<small>Lv. ${c.lv} · ${s.slots.includes(c.id)?'Plot '+(1+s.slots.indexOf(c.id)):'Koleksi'}</small><button type="button" class="removeCard" data-remove="${c.id}">Hapus kartu</button></div>`).join('')}</div>`
  const fLuck=$('privateForm')
  function showLuck({bonus}){
   if(!fLuck.isConnected)return
   $('privateGive').disabled=false
   $('privateGive').textContent=bonus?'Ganti Luck':'Berikan Luck'
   $('privateStop').hidden=!bonus
   $('privateStatus').textContent=bonus?'Luck '+money(bonus.luck)+'× sampai '+new Date(bonus.endms).toLocaleString('id-ID'):'Belum ada Luck pribadi yang aktif.'
  }
  const changeLuck=(mode,data={})=>call('privateLuck',{mode,target:account,...data})
  changeLuck('status').then(showLuck).catch(()=>{if(fLuck.isConnected)$('privateStatus').textContent='Luck belum tersedia. Cek SQL Luck pribadi dan koneksi.'})
  for(const b of fLuck.querySelectorAll('[data-h]'))b.onclick=()=>{fLuck.elements.hours.value=b.dataset.h;fLuck.elements.minutes.value=0}
  fLuck.onsubmit=e=>{e.preventDefault();task(async()=>{
   const {hours,minutes,luck}=fLuck.elements
   const data=durationMinutes({hours:hours.valueAsNumber,minutes:minutes.valueAsNumber,luck:luck.valueAsNumber})
   if(!confirm('Berikan Luck '+data.luck+'× kepada @'+account+' selama '+hours.value+' jam '+minutes.value+' menit? Bonus pribadi sebelumnya akan diganti.'))return
   showLuck(await changeLuck('give',data));notice('Luck pribadi aktif untuk @'+account)
  })}
  $('privateStop').onclick=()=>task(async()=>{
   if(confirm('Cabut Luck pribadi @'+account+'?')){showLuck(await changeLuck('stop'));notice('Luck pribadi dicabut.')}
  })
  $('grantCardForm').onsubmit=e=>{e.preventDefault();task(async()=>{
   const f=e.currentTarget.elements,member=f.member.value,level=f.level.valueAsNumber,quantity=f.quantity.valueAsNumber
   const meta=pool.find(c=>c.id===member)||customRoll.find(c=>c.id===member)
   if(!meta)throw Error('Kartu tidak ditemukan atau sudah tidak aktif di Roll.')
   if(!confirm(`Berikan ${quantity}× ${optionLabel(meta)} kepada @${account}, Lv. ${level}? Kartu akan masuk koleksi dan indeks OshiRoll.`))return
   const result=await call('grantCards',{target:account,mode:'single',member,level,quantity})
   notice(`${result.granted} kartu berhasil diberikan kepada @${account}.`)
   if(chosen===account)await profile()
  })}
  $('grantAllCards').onclick=()=>task(async()=>{
   if(!missing)return
   if(!confirm(`Lengkapi indeks OshiRoll @${account}? ${missing} kartu resmi yang belum tercatat akan diberikan ke koleksi pada Lv. 1. Kartu yang sudah dimiliki tidak dihapus atau digandakan.`))return
   const result=await call('grantCards',{target:account,mode:'all'})
   notice(result.granted?`${result.granted} kartu diberikan. Indeks ${result.complete?'sudah lengkap':'berhasil diperbarui'}.`:'Indeks sudah lengkap.')
   if(chosen===account)await profile()
  })
  $('info').querySelectorAll('[data-remove]').forEach(button=>button.onclick=()=>task(async()=>{
   const c=s.owned.find(o=>o.id===Number(button.dataset.remove)),slot=s.slots.indexOf(c.id)
   if(chosen!==account||!confirm('Hapus '+(c.custom?.name||personFor(c.member).name)+' #'+c.id+' dari '+account+' ('+(slot<0?'Koleksi':'Plot '+(slot+1))+')? Koin yang belum diklaim pada kartu ini hilang. Indeks tetap tersimpan.'))return
   await call('removeCard',{target:account,card:c.id,member:c.member,slot,lv:c.lv})
   notice('Kartu dihapus. Indeks tetap tersimpan.')
   if(chosen===account)await profile()
  }))
  bind('stars','stars',d=>`Ubah saldo ${chosen} sebesar ${d.delta} ★?`,async d=>({...d,target:chosen}))
 }
 async function draw(){
  main.querySelectorAll('[data-view]').forEach(b=>b.classList.toggle('picked',b.dataset.view===view))
  if(view==='Update Web'){
   if(typeof window.tdUpdatePanel!=='function')await import('/update-panel.js?v=zones2')
   if(view==='Update Web')return window.tdUpdatePanel(desk,'piko',sb)
   return
  }
  if(view==='Profil')return roleDirectory(desk,call)
  if(view==='Kios'){
   const {events}=await call('storeList')
   desk.innerHTML=`<h2>Kios Bintang</h2><p>Jadwal baru otomatis muncul di Kios. Isi harga dan stok, lalu simpan untuk membuka penukaran. Stok adalah jumlah tiket yang masih tersedia. Menyembunyikan acara tidak mencabut akses yang sudah dimiliki.</p>
   <input id="findShow" type="search" placeholder="Cari judul atau ID acara" aria-label="Cari acara">
   <small id="foundShows"></small><div id="offers" class="stack"></div>`
   function renderOffer(x,i){
    const o=x.offer,blocked=x.free?'Acara gratis':x.state==='ended'&&!x.replay?'Replay belum aktif':''
    const form=document.createElement('form')
    form.className='box stack'
    form.innerHTML=`<div class="line" style="flex-wrap:wrap"><b style="flex:1">${esc(x.title)}</b><span class="tag">${blocked||(!o?'Menunggu harga':!o.active?'Tersembunyi':o.stock?'Tampil':'Tampil · habis')}</span></div>
    <small>${new Date(x.starts).toLocaleString('id-ID')} · ${esc(x.state)}${x.replay?' · Replay aktif':''} · ${esc(x.id)}</small>
    ${blocked&&!o?.active?'<p>Hanya acara bertoken yang tersedia dapat ditampilkan.</p>':`<div style="display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(min(170px,100%),1fr))">
    ${num('cost','Harga (★)',o?.cost??'',1,100000)}${num('stock','Sisa tiket',o?.stock??'',0,2147483647)}
    </div><div class="line" style="flex-wrap:wrap"><label style="display:flex;align-items:center;margin:0"><input type="checkbox" name="active" style="width:20px;height:20px" ${(!o||o.active)&&!blocked?'checked':''} ${blocked?'disabled':''}> Aktifkan penukaran di Kios</label><button>Simpan</button></div>`}`
    form.onsubmit=e=>{e.preventDefault();task(async()=>{
     const f=form.elements
     const res=await call('storeSave',{event:x.id,active:f.active.checked,cost:f.cost.valueAsNumber,stock:f.stock.valueAsNumber,previous:o})
     x.offer=res.offer
     form.replaceWith(renderOffer(x,i));notice(x.title+' · Pengaturan Kios tersimpan.')
    })}
    form.dataset.title=(x.title+' '+x.id).toLowerCase()
    return form
   }
   $('offers').append(...events.map(renderOffer))
   const filter=()=>{
    let count=0
    for(const f of $('offers').children){
     const visible=f.dataset.title.includes($('findShow').value.trim().toLowerCase())
     f.style.display=visible?'':'none';if(visible)count++
    }
    $('foundShows').textContent=count+' dari '+events.length+' acara streaming'
   }
   $('findShow').oninput=filter;filter();return
  }
  if(view!=='Pemain'&&view!=='Log'){cfg=await call('config');catalogue()}
  if(view==='Pemain'||view==='Log'){
   const {users,log}=await call('users',{query,skip})
   if(view==='Log'){desk.innerHTML='<h2>10 aksi terakhir</h2>'+(log||[]).map(l=>`<p>${new Date(l.stamp).toLocaleString('id-ID')} · ${esc(l.op)} · ${esc(l.target||'')} ${l.delta??''}</p>`).join('');return}
   desk.innerHTML=`<form id="search" class="row"><input placeholder="Cari username" name="query" value="${esc(query)}"><button>Cari</button></form><div class="people">${users.map((u,i)=>`<button class="line muted" data-user="${i}"><b>${esc(u.username)}</b><small>${u.total} kartu · ${u.balance} ★</small></button>`).join('')||'Belum ada profil game.'}</div>
   <div class="line"><button class="text" id="prev" ${skip?'':'disabled'}>← Kembali</button><button class="text" id="more" ${users.length<60?'disabled':''}>Berikutnya →</button></div><section id="info"></section>`
   $('search').onsubmit=e=>{e.preventDefault();query=e.target.elements.query.value.trim();skip=0;chosen='';task(draw)}
   $('prev').onclick=()=>{skip-=60;task(draw)};$('more').onclick=()=>{skip+=60;task(draw)}
   desk.querySelectorAll('[data-user]').forEach(b=>b.onclick=()=>task(async()=>{chosen=users[b.dataset.user].username;await profile();$('info').scrollIntoView()}))
   if(chosen)await profile()
  }else if(view==='Oshi Roll'){
   desk.innerHTML=`<h2>Kartu edisi khusus</h2><form class="maker" id="maker">
   <div><div id="proof"><div class="ghost">Pratinjau kartu</div></div>${input('photo','Foto publik','type="file" accept="image/*"')}</div><div class="stack">
   ${input('name','Nama kartu','maxlength="24"') }${input('label','Nama rarity','maxlength="16" placeholder="Misalnya Aurora"')}
   <label>Rarity kartu<select name="rank">${ranks.map((r,i)=>`<option value="${i}">${r}</option>`).join('')}</select></label>
   <label>Border khusus admin<select name="border"><option value="rarity">Border rarity bawaan</option><option value="admin">ADMIN · Obsidian Gold</option><option value="exclusive">EXCLUSIVE · Aurora Pearl</option></select></label>
   ${num('income','Koin dasar/dtk (bebas; pendapatan turun 15%)',50,1,Number.MAX_SAFE_INTEGER)}<small>Nominal tidak lagi dibatasi 100.000. Batas teknis angka aman sistem: 9.007.199.254.740.991 koin/detik.</small>${num('price','Harga dasar (harga beli naik 25%)',500,0,1000000000)}
   <label>Distribusi<select name="mode"><option value="roll">Masuk pool roll</option><option value="all">Hadiah semua pemain saat ini</option><option value="single">Hadiah satu username</option></select></label>
   ${input('target','Username','maxlength="80"') }${num('weight','Bobot roll per sejuta bobot normal',10000,1,1000000)}<small id="estimate"></small>
   <button>Terbitkan kartu</button></div></form><h3>Kartu khusus</h3>${cfg.cards.map((o,i)=>`<div class="line"><b>${esc(o.name)} · ${esc(o.label)}</b>${o.weight?`<button class="muted" data-tog="${i}">${o.active?'Tarik dari roll':'Aktifkan roll'}</button>`:'Hadiah'}</div>`).join('')}`
   const form=$('maker'),el=form.elements
   let jpg='',generation=0
   const show=()=>{
    const mode=el.mode.value
    el.target.parentElement.hidden=el.target.disabled=mode!=='single'
    el.weight.parentElement.hidden=el.weight.disabled=mode!=='roll'
    const w=+el.weight.value
    $('estimate').textContent=mode==='roll'?'Peluang dasar '+(w*100/(1000000+w+cfg.cards.reduce((n,x)=>n+(x.active?x.weight:0),0))).toFixed(5)+'% sebelum event.':'Plot penuh? Kartu masuk koleksi. Nilai lepas 40% harga.'
    if(jpg){embedded.preview=jpg;const obj={id:'preview',name:el.namedItem('name').value||'Nama',label:el.label.value||'Edisi',border:el.border.value}
     const c={member:'preview',rank:+el.rank.value,custom:obj}
     const j=roster.findIndex(x=>x.id==='preview');if(j<0)roster.push(obj);else roster[j]=obj
     $('proof').innerHTML=artCard(c)}
   }
   el.photo.onchange=async()=>{
    const seq=++generation;jpg='';$('proof').textContent='Menyiapkan foto…'
    try{
     const img=await createImageBitmap(el.photo.files[0]),cv=document.createElement('canvas')
     cv.width=450;cv.height=630
     const z=Math.max(450/img.width,630/img.height)
     cv.getContext('2d').drawImage(img,(450-img.width*z)/2,(630-img.height*z)*.32,img.width*z,img.height*z)
     img.close();if(seq!==generation)return
     jpg=cv.toDataURL('image/jpeg',.84);if(jpg.length>=260000)jpg=cv.toDataURL('image/jpeg',.58)
     show()
    }catch{$('proof').textContent='Pilih JPG atau PNG yang valid.'}
   }
   form.oninput=show;show()
   bind('maker','card',d=>d.mode==='all'?'Bagikan ke SEMUA profil game sekarang?':'Terbitkan kartu ini?',async d=>{
    if(!jpg)throw Error('Tunggu pratinjau foto.')
    delete d.photo;return {...d,rank:+d.rank,jpg}
   })
   desk.querySelectorAll('[data-tog]').forEach(b=>b.onclick=()=>task(async()=>{const o=cfg.cards[b.dataset.tog];await call('toggle',{uid:crypto.randomUUID(),active:!o.active,id:o.id});await draw()}))
  }else if(view==='Event'){
   const x=boostAt(cfg,Date.now())
   desk.innerHTML=`<h2>Bonus global</h2><p>${x.luck}× luck · ${x.income}× pendapatan ${x.endms?'sampai '+new Date(x.endms).toLocaleString('id-ID'):''}</p>
   <form id="bonus" class="stack">${num('luck','Pengali luck',2,1,10000)}${num('income','Pengali pendapatan',1,1,10000)}<div class="tdDuration"><div>${num('hours','Jam',1,0,168)}${num('minutes','Menit',0,0,59)}</div><div>${[1,2,6,12,24].map(h=>'<button type="button" class="muted" data-hour="'+h+'">'+h+' jam</button>').join('')}</div><small>Durasi maksimal 7 hari. Untuk 30 menit, isi 0 jam dan 30 menit.</small></div>
   <small>Event baru mengganti yang berjalan. Luck meningkatkan bobot rarity dan kartu khusus, bukan jaminan hasil.</small><button>Mulai event</button></form><button class="muted" id="stop">Hentikan event</button>`
   const form=$('bonus')
   for(const b of form.querySelectorAll('[data-hour]'))b.onclick=()=>{
    form.elements.hours.value=b.dataset.hour
    form.elements.minutes.value=0
   }
   bind('bonus','boost',x=>'Mulai event Luck '+x.luck+'× dan pendapatan '+x.income+'× selama '+Math.floor(x.minutes/60)+' jam '+(x.minutes%60)+' menit? Event lama akan diganti.',durationMinutes)
   $('stop').onclick=()=>task(async()=>{await call('boost',{uid:crypto.randomUUID(),minutes:0,income:1,luck:1});await draw()})
  }else{
   desk.innerHTML=`<h2>Pesan global Playland</h2><form class="stack" id="post">${input('msg','Pengumuman','maxlength="240"') }${num('minutes','Durasi (menit)',30,1,10080)}<button>Siarkan</button></form><button class="muted" id="stop">Tarik pengumuman</button>`
   bind('post','say','Umumkan kepada semua pemain?')
   $('stop').onclick=()=>task(async()=>{await call('clear',{uid:crypto.randomUUID()});notice('Pengumuman ditarik.')})
  }
 }
 main.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{view=b.dataset.view;task(draw)})
 await draw()
}

const localMode=false,tracks={'menu': '/menu.mp3', 'roll': '/roll.mp3'}
const sound=(()=>{
 let ctx,bgm,vol=+(localStorage.getItem('tdvol')??32),fx=+(localStorage.getItem('tdfx')??65),mix,beat=0
 const music=page==='roll'?'roll':page==='rimba'||page==='admingame'?null:'menu'
 function unlock(){
  try{
   if(!ctx){ctx=new AudioContext();mix=ctx.createGain();mix.connect(ctx.destination)}
   mix.gain.value=.6
   ctx.resume().catch(()=>{})
   if(music&&vol&&!document.hidden){
    if(!bgm){bgm=new Audio(tracks[music]);bgm.loop=true}
    bgm.volume=vol/100
    if(bgm.paused)bgm.play().catch(()=>{})
   }else bgm?.pause()
  }catch{}
 }
 function tone(hz,d=.15,start=0,type='sine',amp=.18,end=hz,song=false){
  if(!ctx||document.hidden||!(song?vol:fx))return
  const t=ctx.currentTime+start,o=ctx.createOscillator(),g=ctx.createGain()
  o.type=type;o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(end,t+d)
  g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(amp*(song?vol:fx)/100,t+.009);g.gain.exponentialRampToValueAtTime(.0001,t+d)
  o.connect(g).connect(mix);o.start(t);o.stop(t+d+.01)
 }
 function play(name,r=0,hit=0){
  if(!ctx||!fx)return
  if(name==="rank")return rankFx(tone,r,hit)
  if(['guard','burst','dash','slash','chop','roar','boss','hurt'].includes(name)){
   const low=['roar','boss','hurt'].includes(name),metal=name==='guard'
   const len=low?.68:metal?.34:.16
   const samples=ctx.createBuffer(1,Math.ceil(ctx.sampleRate*len),ctx.sampleRate),pcm=samples.getChannelData(0)
   let last=0
   for(let i=0;i<pcm.length;i++){
    last+=(Math.random()*2-1-last)*(low?.035:.44)
    pcm[i]=last*Math.min(1,i/100)*Math.pow(1-i/pcm.length,3)*fx/100*(low?1.1:.37)
   }
   const puff=ctx.createBufferSource();puff.buffer=samples;puff.connect(mix);puff.start()
   if(metal){tone(1220,.32,0,'sine',.24,1040);tone(2660,.21,.025,'sine',.09,2600)}
   else tone(low?108:name==='dash'?380:260,len,0,'triangle',.3,low?32:72)
   return
  }
  const notes={roll:[240,320,480,640,860],buy:[523,784,1046],place:[440,660],claim:[960,1440,1920,1440,1920],level:[392,523,659,784,1047],skill:[330,494,659,988,1318],quest:[523,659,784,1047,1568],remove:[660,440],release:[820,520,310],new:[330,495],answer:[440,554,660],swap:[560,720],heal:[330,392,494,660],craft:[740,493,987],enter:[392,294],tear:[460,920,1380]}
  if(name==='card'){
   const song=[[440,660],[523,784],[554,830,1108],[440,554,659,880],[392,494,587,784,1175],[294,440,587,698,880,1175,1760],[277,415,554,659,831,1109,1319,1661],[392,494,587,784,988,1175,1568,1976,2349]][r]
   song.forEach((f,i)=>{tone(f,.52,.25+i*.083,'triangle',.32);if(r>=5)tone(f/2,.76,.34+i*.083,'sine',.25)})
   if(r>=3)tone(185,.6,.18,'sine',.48,44)
   if(r>=5){[1,1.5,2,3].forEach(x=>tone(song[0]*x,1.55,.85,'triangle',.23));for(let i=0;i<(r-4)*7;i++)tone(1230*2**(i%6/6),.3,.84+i*.049,'sine',.085)}
  }else if(notes[name])notes[name].forEach((n,i)=>tone(n,.3,i*(name==='roll'?.042:.078),'triangle',.32))
  else if(name==='rip'||name==='chop'||name==='slash'){
   for(let j=0;j<9;j++)tone(200+Math.random()*1700,.052,.011*j,'sawtooth',.045,75)
   tone(name==='chop'?200:640,.13,0,'triangle',.32,68)
  }else if(['hurt','boss','roar','kill'].includes(name)){tone(170,.36,0,'sawtooth',.18,38);tone(100,.58,.02,'sine',.42,32);if(name==='boss'||name==='roar')for(let j=0;j<6;j++)tone(250-j*22,.62,j*.12,'triangle',.34,41)}
  else tone(700,.07,0,'sine',.14,420)
 }
 function melody(fight=false){
  if(!ctx||!vol)return
  const k=beat++%32,f=fight?147:196,scale=fight?[0,2,3,7,8]:[0,2,4,7,9]
  const note=i=>f*2**(scale[i]/12)
  if(k%4===0)tone(note([0,3,4,1,0,4,3,0][k/4])/2,1.45,0,'triangle',.3,undefined,true)
  const i=[0,2,3,4,3,-1,2,1,0,-1,1,3,2,1,-1,-1,3,4,3,1,0,-1,2,4,3,1,2,1,0,-1,-1,-1][k]
  if(i>=0){tone(note(i)*2,.71,0,'sine',.31,undefined,true);tone(note(i)*4,.19,0,'triangle',.1,undefined,true)}
  if(fight)tone(108,.22,0,'triangle',.26,47,true)
 }
 const btn=document.createElement('button'),panel=document.createElement('dialog')
 btn.className='audioBtn';btn.textContent='♫';btn.title='Atur suara'
 panel.className='soundBox';panel.innerHTML=`<h2>Suara</h2><label>Musik<input type="range" value="${vol}" id="bgv"></label><label>Efek<input type="range" value="${fx}" id="fxv"></label><button>Tutup</button>`
 $('theme').before(btn);document.body.append(panel)
 btn.onclick=()=>{unlock();panel.showModal()}
 panel.querySelector('button').onclick=()=>panel.close()
 $('bgv').oninput=e=>{vol=+e.target.value;localStorage.setItem('tdvol',vol);unlock()}
 $('fxv').oninput=e=>{fx=+e.target.value;localStorage.setItem('tdfx',fx);play('click')}
 document.addEventListener('pointerdown',unlock,true);document.addEventListener('keydown',unlock,true)
 document.addEventListener('visibilitychange',()=>{if(document.hidden){bgm?.pause();ctx?.suspend()}else if(ctx)unlock()})
 if(music&&vol&&navigator.userActivation?.hasBeenActive)unlock()
 return {play,melody,settings:()=>btn.click()}
})()


function durationMinutes({hours,minutes,...other}){
 const value=hours*60+minutes
 if(!Number.isInteger(hours)||!Number.isInteger(minutes)||hours<0||minutes<0||minutes>59||value<1||value>10080)throw Error('Pilih durasi dari 1 menit sampai 168 jam.')
 return {...other,minutes:value}
}
function eventClock(ms){
 const t=Math.max(0,Math.ceil(ms/1000))
 return [Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(x=>String(x).padStart(2,'0')).join(':')
}
function eventData(ev){
 const luck=Number(ev.luck),income=Number(ev.income)
 if(!ev.endms||!(luck>1||income>1))return null
 const labels=[]
 if(luck>1)labels.push('Luck '+money(luck)+'×')
 if(income>1)labels.push('Pendapatan '+money(income)+'×')
 return {id:[ev.startms,ev.endms,luck,income].join('/'),tone:labels.length===2?'dual':luck>1?'luck':'income',labels}
}
let activeEvent='',eventTimer,eventBar,eventToast
let lastPersonal='',personalBar
function paintPersonal(now){
 const b=cfg.personal
 if(!b||now<b.startms||now>=b.endms){
  if(lastPersonal){personalBar?.remove();personalBar=null;lastPersonal='';notice('Luck pribadi sudah berakhir.')}
  return
 }
 const id=[b.startms,b.endms,b.luck].join('/')
 if(lastPersonal!==id){
  lastPersonal=id
  personalBar?.remove()
  personalBar=document.createElement('aside')
  personalBar.className='tdBoost luck'
  personalBar.innerHTML='<div class="tdBoostCopy"><div class="tdBoostOver">KHUSUS UNTUKMU · OSHIROLL</div><div class="tdBoostTitle">Luck pribadi '+money(b.luck)+'×</div><small></small></div><div class="tdBoostClock">Sisa waktu<time></time></div><div class="tdBoostTrack"></div>'
  if(['roll','piko'].includes(page))main.before(personalBar)
  const key='td-private-luck:'+me.name
  let seen=false
  try{seen=sessionStorage.getItem(key)===id;sessionStorage.setItem(key,id)}catch{}
  if(!seen)notice('Admin memberi kamu Luck '+money(b.luck)+'× di OshiRoll!')
 }
 const globalLuck=boostAt(cfg,now).luck
 personalBar.querySelector('small').textContent=globalLuck>b.luck?'Luck global '+money(globalLuck)+'× lebih tinggi dan sedang dipakai.':'Aktif untuk roll manual dan Auto Roll.'
 personalBar.querySelector('time').textContent=eventClock(b.endms-now)
 personalBar.querySelector('.tdBoostTrack').style.transform='scaleX('+((b.endms-now)/(b.endms-b.startms))+')'
}
function paintEvent(){
 if(document.hidden||!me?.u)return
 const now=time(),ev=boostAt(cfg,now),info=eventData(ev)
 paintPersonal(now)
 const id=info?.id||''
 if(id!==activeEvent){
  activeEvent=id
  eventBar?.remove();eventToast?.remove()
  eventBar=eventToast=null
  if(!info)return
  const symbol=info.tone==='income'?'<ellipse cx="20" cy="14" rx="14" ry="7"/><path d="M6 14v12a14 7 0 0 0 28 0V14M6 20a14 7 0 0 0 28 0"/>':'<path fill="currentColor" stroke="none" d="M19 18C-6 19 8-5 17 10Q24 0 28 9Q31 16 21 18Q36 7 37 20Q37 30 27 26Q29 39 19 34Q14 31 19 21Q8 37 3 26Q0 17 19 18"/><path d="M20 19Q20 32 9 37"/>'
  function panel(toast){
   const el=document.createElement('aside')
   el.className='tdBoost '+info.tone+(toast?' tdBoostPop':'')
   el.innerHTML='<svg aria-hidden="true" width="40" height="40" viewBox="0 0 40 40" stroke="currentColor" stroke-width="2" fill="none">'+symbol+'</svg><div class="tdBoostCopy"><div class="tdBoostOver">'+(toast?'EVENT ADMIN · OSHIROLL':'EVENT AKTIF')+'</div><div class="tdBoostTitle">'+info.labels.map(x=>'<span>'+x+'</span>').join('')+'</div></div><div class="tdBoostClock">Sisa waktu<time></time></div><div class="tdBoostTrack"></div>'
   if(toast){
    el.setAttribute('role','status')
    el.insertAdjacentHTML('beforeend','<button type="button" aria-label="Tutup pengumuman">×</button>')
    const close=()=>{el.remove();if(eventToast===el)eventToast=null}
    el.querySelector('button').onclick=close
    document.body.append(el);setTimeout(close,8500)
   }else main.before(el)
   return el
  }
  if(['piko','roll','brewek'].includes(page))eventBar=panel(false)
  const key='td-boost:'+me.name
  let seen=false
  try{seen=sessionStorage.getItem(key)===id}catch{}
  if(!seen){
   eventToast=panel(true)
   try{sessionStorage.setItem(key,id)}catch{}
  }
 }
 if(!info)return
 for(const node of [eventBar,eventToast])if(node){
  node.querySelector('time').textContent=eventClock(ev.endms-now)
  node.querySelector('.tdBoostTrack').style.transform='scaleX('+Math.min(1,(ev.endms-now)/Math.max(1,ev.endms-ev.startms))+')'
 }
}
function trackEvent(){
 if(!eventTimer){
  eventTimer=setInterval(paintEvent,1000)
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)pulse()})
 }
 paintEvent()
}

let synced=false,lastBoost;let cfg={cards:[],events:[]},version,after=0,polling=false
const label=c=>esc(c.custom?.label||personFor(c.member).label||ranks[c.rank])
const liveRate=(s,c)=>rate(s,c)*boostAt(cfg,time()).income
function catalogue(){
 for(const o of cfg.cards){
  if(!roster.some(x=>x.id===o.id))roster.push(o)
 }
}
const observer=new IntersectionObserver(entries=>entries.forEach(({target:t,isIntersecting:seen})=>{
 if(!seen)return
 observer.unobserve(t)
 const id=t.dataset.photo
 if(embedded[id]){t.src=embedded[id];return}
 fetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1'},body:JSON.stringify({action:'image',id})}).then(r=>r.json()).then(o=>{if(o.jpg)t.src=embedded[id]=o.jpg}).catch(()=>{})
}))
const watchPhotos=()=>document.querySelectorAll('img[data-photo]:not([src])').forEach(el=>observer.observe(el))
new MutationObserver(watchPhotos).observe(main,{childList:true,subtree:true})
const feed=document.createElement('div')
feed.className='feed';feed.setAttribute('aria-live','polite');document.body.append(feed)
function flash(msg,kind){
 if(kind!=='admin'&&typeof msg==='string'&&msg.startsWith('✦ OMNYX ✦ @'))return omnyxBanner(msg.slice('✦ OMNYX ✦ '.length))
 if(kind!=='admin'&&typeof msg==='string'&&msg.startsWith('✦ ULTRA ✦ @'))return ultraBanner(msg.slice('✦ ULTRA ✦ '.length))
 const el=document.createElement('p');el.textContent=msg;el.className=kind
 feed.append(el)
 setTimeout(()=>el.remove(),kind==='admin'?12000:5500)
}
let retryNewsAt=0,newsFailures=0
let newsCursor=0,liveNews=false,reading=false,again=false,lastNews=0,newsTimer,newsStarted=false
const received=new Map(),pendingRoll=[]
function drainRoll(){
 while(pendingRoll.length&&feed.querySelectorAll('p.roll').length<3){
  const p=document.createElement('p')
  p.className='roll';p.textContent=pendingRoll.shift()
  feed.append(p)
  setTimeout(()=>{p.remove();drainRoll()},pendingRoll.length>3?1800:4200)
 }
}
function showNews(rows){
 // Pulse and bulletins can return the same record, even out of order.
 for(const item of rows){
  const id=Number(item.id)
  if(!Number.isSafeInteger(id)||id<=0||received.has(id))continue
  after=Math.max(after,id)
  received.set(id,Date.now())
  if(item.kind && item.kind!=='roll')continue
  if(typeof item.msg==='string' && (item.msg.startsWith('✦ ULTRA ✦ @')||item.msg.startsWith('✦ OMNYX ✦ @')))flash(item.msg,'roll')
 }
}
async function readNews(){
 if(!me?.u||document.hidden)return
 if(reading){again=true;return}
 reading=true;lastNews=Date.now()
 try{
  let cursor=Math.max(0,newsCursor-16)
  for(;;){
   const {items,admin,winners=[]}=await api('bulletins',{after:cursor});festivalNews(winners)
   const prev=feed.querySelector('[data-broadcast]')
   if(prev&&prev.dataset.broadcast!==String(admin?.id))prev.remove()
   if(admin&&prev?.dataset.broadcast!==String(admin.id)){
    const p=document.createElement('p')
    p.dataset.broadcast=String(admin.id);p.className='admin';p.textContent=admin.msg
    feed.prepend(p)
    setTimeout(()=>{p.hidden=true},15000)
   }
   showNews(items)
   if(items.length)newsCursor=Math.max(newsCursor,items.at(-1).id)
   if(items.length<100||items.at(-1).id<=cursor)break
   cursor=items.at(-1).id
  }
  newsFailures=0;retryNewsAt=0
 }catch{
  lastNews=Date.now()
  retryNewsAt=lastNews+Math.min(90000,5000*2**Math.min(5,newsFailures++))+Math.random()*2000
 }finally{reading=false;if(again){again=false;wakeNews()}}
}
function wakeNews(){
 if(newsTimer||document.hidden||Date.now()<retryNewsAt)return
 newsTimer=setTimeout(()=>{newsTimer=null;readNews()},Math.max(100,2800-(Date.now()-lastNews))+Math.random()*500)
}
function startNews(){
 if(newsStarted||localMode||page==='admingame')return
 newsStarted=true
 document.addEventListener('visibilitychange',wakeNews)
 window.addEventListener('online',wakeNews)
 window.addEventListener('focus',wakeNews)
 setInterval(()=>{if(Date.now()-lastNews>=(liveNews?23000:12500))wakeNews()},500)
 wakeNews()
 function connect(){
  if(!window.SB_URL||!window.SB_ANON||!window.supabase){if(document.readyState!=='complete')window.addEventListener('load',connect,{once:true});return}
  try{
   const client=window.supabase.createClient(window.SB_URL,window.SB_ANON,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}})
   client.channel('piko-notices-v1').on('postgres_changes',{event:'UPDATE',schema:'public',table:'td_piko_signal'},wakeNews)
   .on('postgres_changes',{event:'UPDATE',schema:'public',table:'piko_feed_tick'},payload=>{if(page==='cardnews')window.dispatchEvent(new Event('pikoTick'));if(!document.hidden)scheduleFestival(payload.new?.ayo_revision)})
   .subscribe(status=>{liveNews=status==='SUBSCRIBED';if(liveNews)wakeNews()})
  }catch{liveNews=false}
 }
 if(window.supabase)connect()
 else{
  const script=document.createElement('script')
  script.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js'
  script.onload=connect;document.head.append(script)
 }
}


async function pulse(){
 if(localMode||!me?.u||document.hidden||polling||busy||!['piko','roll','brewek','tebak','puzzle','bintang'].includes(page))return
 polling=true
 try{
  const r=await api('pulse',{after})
  showNews(r.news||[])
  const refresh=version!==r.version&&['roll','brewek','piko'].includes(page)
  if(refresh){
   const next=await api('config')
   const changed=synced&&JSON.stringify(cfg.cards)!==JSON.stringify(next.cards)
   cfg=next;catalogue();version=r.version;synced=true
   if(changed)flash('Pengaturan kartu telah diperbarui.','admin')
  }
  if(!refresh&&r.personal!==undefined)cfg.personal=r.personal
  paintEvent()
  if(busy||lock)return
  const dirty=r.balance!==me.u.balance||lastBoost!==boostAt(cfg,time()).endms;lastBoost=boostAt(cfg,time()).endms
  me.u.balance=r.balance
  if(page==='rimba'||page==='leaderboard')return
  if(r.rev!==rev){
   const x=await api('me')
   if(!x.u||x.name!==me.name||lock||busy)return
   me=x;applyData(x.u.games.studio,x.now)
   if(page==='brewek'&&!$('envelope'))mini()
  }else if(!dirty&&!refresh)return
  if(page==='roll'){
   if(auto||document.activeElement?.id==='findCard')return
   if(!$('panel')?.open)game()
   else $('panel').addEventListener('close',()=>{if(!lock&&!busy)game()},{once:true})
  }
  if(dirty&&['tebak','puzzle','brewek'].includes(page)){
    const a=main.querySelector('.gamebar a:last-child');if(a)a.textContent='Misi · '+r.balance+' ★'
  }
  if(page==='piko'){lobby();if(localMode)photoTools()}
  if(page==='bintang'&&(dirty||Date.now()-lastShop>30000))await shop()
 }catch{}finally{polling=false}
}
if(!localMode&&page!=='admingame'){setInterval(pulse,22000+Math.random()*3000);window.addEventListener('focus',pulse)}
function packMarkup(g){
 return `<div class="envelope" id="envelope">
 <div class="pull">${artCard({member:g.member,rank:personFor(g.member).rank??0})}</div>
 <div class="wrap"><div class="seal"></div><div class="foilLogo">TD <span>STUDIO</span></div><div class="foilStar">✦</div><b>Afterglow</b><small>PHOTO SERIES &nbsp; / &nbsp; 01</small><small>1 PHOTO CARD</small></div>
 <div class="tearline"></div><div class="notch">➜</div>
 </div><p id="helpPack">Geser segel atas dari kiri ke kanan.</p><button class="muted sub" id="assist">Buka segel</button>`
}
function bindPack(g,submit){
 const pack=$('envelope'),btn=$('assist')
 let cut=Math.min(1,(g.cuts?.[0]||0)/100),lift=0,grab=null,saved=cut===1,finished=false
 const paint=()=>{
  pack.style.setProperty('--cut',cut*100+'%')
  pack.style.setProperty('--lift',lift*100+'%');pack.style.setProperty('--fade',Math.max(0,(lift-.56)/.44))
  pack.classList.toggle('unsealed',cut===1)
  btn.textContent=cut===1?'Tarik kartu':'Buka segel'
  if(cut===1)$('helpPack').textContent='Tarik kartunya ke atas!'
 }
 function seal(){
  if(saved||lock)return
  saved=true;cut=1;paint();sound.play('rip')
  submit({op:'rip',cuts:[100,0,0,0,0,0,0]})
 }
 function finish(){
  if(lock||finished)return
  finished=true;lift=1;paint();sound.play('tear')
  setTimeout(()=>submit({op:'rip',cuts:Array(7).fill(100)}),400)
 }
 btn.onclick=()=>saved?finish():seal()
 pack.onpointerdown=e=>{
  if(lock||finished||!e.isPrimary)return
  const r=pack.getBoundingClientRect()
  if(!saved&&(e.clientY>r.top+r.height*.29||e.clientX>r.left+r.width*(cut+.32)))return
  grab={x:e.clientX,y:e.clientY,r,start:cut};pack.setPointerCapture(e.pointerId)
 }
 pack.onpointermove=e=>{
  if(!grab||!e.isPrimary)return
  if(saved)lift=Math.max(0,Math.min(1,(grab.y-e.clientY)/grab.r.height*2.6))
  else{
   const p=cut;cut=Math.min(1,Math.max(cut,grab.start+(e.clientX-grab.x)/grab.r.width*1.25))
   if(Math.floor(cut*6)>Math.floor(p*6))sound.play('rip')
  }
  paint()
 }
 pack.onpointerup=pack.onpointercancel=pack.onlostpointercapture=()=>{
  if(!grab)return
  grab=null
  if(saved&&lift>.52)return finish()
  if(!saved&&cut>.83)return seal()
  lift=0;paint()
 }
 paint()
}

// Original isometric pixel scenery, drawn in integer world pixels.
function scene(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 let c=ctx,W,H,T,meX,meY,room,frame=0
 const cache=new Map()
 function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))}
 function oval(x,y,a,b,col){
  for(let j=-b;j<=b;j++){
   const d=Math.round(a*Math.sqrt(1-(j/(b+.35))**2));box(x-d,y+j,2*d+1,1,col)
  }
 }
 function diamond(x,y,w,h,col){for(let j=-h;j<h;j++){const d=Math.round(w*(1-Math.abs(j+.5)/h));box(x-d,y+j,d*2,1,col)}}
 function line(x,y,u,v,col,w=1){const n=Math.max(Math.abs(u-x),Math.abs(v-y),1);for(let i=0;i<=n;i++)box(x+(u-x)*i/n,y+(v-y)*i/n,w,w,col)}
 function stamp(id,w,h,x,y,fn){
  if(!cache.has(id)){
   const img=document.createElement('canvas');img.width=w;img.height=h
   const tmp=c;c=img.getContext('2d');fn();c=tmp;cache.set(id,img)
  }
  c.drawImage(cache.get(id),Math.round(x),Math.round(y))
 }
 function pos(x,y){return [Math.round(W/2+16*(x-y-meX+meY)),Math.round(H*.52+8*(x+y-meX-meY)-(room<0?(elevation(x,y)-elevation(meX,meY))*5:0))]}
 const green=['#669852','#72a156','#7ba658','#6b9b50'],sun=['#a3bc61','#b3c966','#d0d973','#99ba51']
 function palm(a,b,n){
  stamp('lontar'+n,74,90,a-37,b-83,()=>{
   oval(38,82,17,5,'#19353663')
   const ht=47+n*6
   for(let i=0;i<ht;i++){
    const x=34+Math.round(Math.sin(i/22)*6)
    box(x,82-i,6,1,'#472f27');box(x+1,82-i,3,1,i%6<2?'#d89550':'#9e6238')
   }
   const cx=37+Math.round(Math.sin(ht/22)*6),cy=82-ht
   for(let k=0;k<12;k++){
    const dir=k%2?1:-1,l=11+hash(k,n)*16
    for(let i=0;i<l;i++){
     const t=i/l,u=cx+dir*i,v=cy-15*Math.sin(t*2.55)+t*(k*2-7)
     const len=1+Math.floor(7*(1-t))
     box(u,v,1,len+1,'#193e35');box(u,v,1,len,k%3===0?'#95a939':k%3===1?'#387043':'#659137')
     if(i%4!==0)box(u,v,1,1,'#dae469')
    }
   }
   for(let i=0;i<3;i++)oval(cx+i*3-3,cy+2-i,2,3,'#774126')
  })
 }
 function wilderness(s,put){
  const {u,v}=region(s.x,s.y)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   const r=region(u+i*32,v+j*32),light=['#ffcd73','#a9e388','#ff8655','#86f5ff'][r.t]
   for(const point of [r.fire,r.ruin]){
    const [x,y]=point,[a,b]=pos(x,y)
    if(!outer(x,y)||a< -75||b< -40||a>W+75||b>H+105)continue
    const shrine=point===r.ruin
    put(x,y,()=>{
     if(Math.abs(a-W/2)<43&&b>H*.52+2&&b<H*.52+80)c.globalAlpha=.23
     diamond(a,b,47,20,'#121e2e55')
     if(shrine){
      const asleep=s.down['seal'+r.id]>s.t
      for(let n=0;n<4;n++){
       diamond(a,b-n*4,43-n*5,19-n*2,'#262b35')
       diamond(a,b-n*4-2,43-n*5,19-n*2,'#727271')
      }
      for(const d of [-1,1]){
       for(let k=0;k<13;k++){
        const w=14-Math.floor(k*.84)+(k%4===0?3:0),xx=a+d*(w/2+9),yy=b-17-k*4
        box(xx-w/2,yy,w,4,'#242835');box(xx-w/2,yy,w,1,'#ad9366')
        box(xx-w/2+1,yy+1,w*.6,2,d===1?'#41414a':'#726859')
        if(k%3===0)box(xx,yy,2,2,asleep?'#413647':light)
       }
       diamond(a+13*d,b-70,3,8,'#d6a966')
      }
      const dy=b-31+Math.sin(T/310)*3
      diamond(a,dy,7,12,'#202133');diamond(a,dy,5,9,asleep?'#615761':light);diamond(a,dy,3,6,'#423335')
      if(!asleep)for(let z=0;z<15;z++)box(a+Math.sin(z*29+T/760)*26,b-6-(z*11+T/48)%56,1,2,light)
     }else{
      for(let k=-2;k<=2;k++){box(a+k*10,b-36,4,36,'#422e22');box(a+k*10,b-36,1,36,'#d19752')}
      for(let k=0;k<7;k++)box(a-25,b-13+k*2,51,2,k%2?'#754229':'#b07240')
      box(a-19,b-35,39,22,'#563328');box(a-6,b-31,12,18,'#221e28')
      for(const d of [-1,1]){
       box(a+d*14-3,b-30,6,9,'#ffd785');box(a+d*14,b-30,1,9,'#a05730')
       for(let k=0;k<35;k++){
        const h=Math.floor(k*.58-5*Math.pow(k/34,6))
        box(a+k*d,b-55+h,1,8,'#281f2a')
        box(a+k*d,b-55+h,1,5,k%4===0?'#db9052':'#a45133')
        box(a+k*d,b-56+h,1,1,light)
       }
      }
      diamond(a,b-56,3,7,'#dfaf59')
      oval(a,b+6,8,3,'#552e27')
      for(let k=0;k<13;k++)box(a+Math.sin(k)*4,b+6-(T/65+k*7)%12,2,3,k%2?'#ff8733':'#ffed89')
     }
     c.globalAlpha=1
     if(gap(s,{x,y})<6)label(a,b-80,shrine?'Candi':'Pondok')
    })
   }
  }
 }
 function climate(s){
  const r=region(s.x,s.y),rain=r.t===1||r.t===3
  box(0,0,W,H,['#ffc35a19','#04244139','#65203833','#07485e24'][r.t])
  for(let i=0;i<(rain?76:31);i++){
   const x=(hash(i,5)*W+T*(rain?.037:.016))%W,y=(hash(19,i)*H+T*(rain?.23:.022))%H
   if(rain)line(x,y,x+2,y+7,'#ccfaff65')
   else box(x,y+Math.sin(T/310+i)*7,2,1,r.t===2?'#ff9d49':'#ffefa7')
  }
 }


 function tile(x,y){
  const [a,b]=pos(x,y)
  if(a< -18||a>W+18||b< -24||b>H+12)return
  const g=room<0?ground(x,y):'floor'
  const seed=Math.floor(hash(y,x+101)*12),high=y<15,shade=hash(x+2,y+1)>.6
  stamp(g+seed+high,34,27,a-17,b-8,()=>{
   let col=g==='path'?['#deb379','#e4bd84','#edca92'][seed%3]:g==='water'?'#2d9290':g==='bridge'?'#ba7044':g==='rock'?'#918b88':g==='edge'?'#385b53':g==='floor'?'#c58a57':g==='rice'?'#86aa44':high?'#88906d':green[seed%4]
   const palette={meadow:['#b49a59','#bda45b','#c7aa60'],grove:['#306056','#396459','#426e5a'],jade:['#47877a','#459586','#568e75']}
   if(palette[g])col=palette[g][seed%3]
   if(high)for(let j=6;j>0;j--)diamond(17,8+j,16,8,'#685758')
   diamond(17,8,16,8,col)
   for(let i=0;i<8;i++){
    let dx=Math.floor(hash(i,seed)*18)-9,dy=Math.floor(hash(seed,i)*7)-3
    box(17+dx,8+dy,i%3+1,1,i%2?'#fff5ad42':'#2939412b')
   }
   if(g==='floor'||g==='bridge'){line(1,8,16,15,'#8f5336');line(17,0,32,7,'#e7ab6a');line(9,12,24,5,'#57394155')}
   if(g==='grass'||g==='rice'||palette[g]){
    for(let j=0;j<(g==='rice'?5:2);j++){
     const m=10+j*3,n=8+(j%2)*2
     box(m,n,4,1,'#548045');box(m+1,n-3,1,3,'#a9cc59');box(m+3,n-2,1,2,'#c6d876')
     if(seed===1)box(m+1,n-4,2,2,j?'#fff7c5':'#f5b0a1')
    }
   }
  })
  if(g==='water'){box(a+Math.sin(T/600+y)*6,b,6,1,'#96e2ce');box(a-7,b+3,3,1,'#53b8b1')}
 }
 function tree(a,b,n){
  stamp('tree'+n,64,78,a-32,b-69,()=>{
   oval(31,67,24,7,'#123b3466');box(26,32,12,35,'#4d3730');box(28,39,5,27,'#935634');box(28,53,2,9,'#c38149')
   line(30,53,14,40,'#563632',4);line(34,48,45,35,'#573a31',4)
   const colors=[['#224d43','#276046','#458146','#78a74c','#b2ce60'],['#154847','#195847','#277451','#4a9854','#88bd53'],['#503932','#903f29','#c05b2f','#e68d39','#ffcf63'],['#233f46','#335849','#416a50','#619053','#9cb95a']][n%4]
   for(const [x,y,r] of [[33,38,20],[18,35,15],[47,31,14],[29,23,20],[32,14,12]]){
    oval(x,y+3,r,Math.floor(r*.72),colors[0]);oval(x,y,r-1,Math.floor(r*.73),colors[1])
    for(let i=0;i<29;i++){
     const dx=Math.floor((hash(i+x,y+n)*2-1)*(r-3)),dy=Math.floor((hash(i+y,x)*2-1)*Math.sqrt(r*r-dx*dx)*.62)
     oval(x+dx,y+dy,2+i%4,2,colors[dy>4?1:dy+dx*.38< -6?3:2])
     if(dy+dx*.3< -4)box(x+dx-2,y+dy-1,3,2,colors[4])
    }
   }
  })
 }
 function house(a,b,j){
  c.save()
  if([2,3,5].includes(j)){c.translate(a*2,0);c.scale(-1,1)}
  const roof=['#933e31','#aa4733','#2f6d69','#514957','#963939','#a76130'][j]
  stamp('house'+j,132,112,a-67,b-87,()=>{
   diamond(66,79,63,30,'#28393466')
   for(let i=0;i<48;i++){
    const y=31+Math.floor(i/2)
    box(16+i,y,1,39,i%9<2?'#6b3a29':'#d69b58')
    box(64+i,55-Math.floor(i/2),1,39,i%9<2?'#522e2c':'#935334')
    box(16+i,y+34,1,4,'#69372b');box(64+i,89-i*.5,1,4,'#452c2c')
   }
   for(const x of [22,44,79,94]){
    const y=x<64?44+(x-16)*.5:67-(x-64)*.5
    box(x,y,12,15,'#512d28');box(x+2,y+2,8,10,'#ffd56a');box(x+5,y+2,2,11,'#744231');box(x+1,y+6,10,2,'#744231')
   }
   box(48,62,16,26,'#4d3129');box(51,64,10,23,'#794333');box(58,77,2,2,'#ffc355')
   for(let i=0;i<59;i++){
    const x=6+i,y=34+i*.48
    box(x,y-8,1,13,'#442739');box(65+i,53-i*.48,1,12,'#442739')
   }
   for(let i=0;i<29;i++){
    const x=34-i,y=6+i
    line(x,y,x+58,y+28,i%5===0?'#662f2e':roof,3)
    
    if(i%4===0)line(x,y,x+57,y+28,j===2?'#76a990':'#e1864a')
   }
   line(33,4,93,33,'#592e2d',4);line(33,3,93,32,'#f6af62',2)
   line(6,35,64,63,'#f3aa54',2);line(64,63,123,34,'#c57c46',2)
   for(let i=0;i<=29;i++)line(93-i,34+i,93+i,34,i%5?'#864332':'#572e2a',2)
   line(92,33,64,62,'#efb765',2);line(92,33,121,34,'#dc8846',2)
   for(let i=0;i<12;i++){
    const u=7+5*i,v=35+i*2.4
    box(u,v,4,2,'#e09d61');box(u,v+2,3,2,'#753c30')
    box(122-5*i,v,3,2,'#e8b177')
   }
   if(j===0||j===4){
    for(let h=0;h<15;h++){
     const w=10+h*2
     line(61-w,13+h,61,19+h*1.8,'#4a2c2d',4)
     line(61,19+h*1.8,61+w,13+h,'#612e2b',4)
     if(h%3===0){line(61-w,12+h,61,18+h*1.8,'#d78143');line(61,18+h*1.8,61+w,12+h,'#b45e31')}
    }
    diamond(61,11,4,8,'#ffcf69')
   }
   if(j===1||j===2){
    for(let i=0;i<10;i++){const u=13+i*5,v=43+i*2.45;box(u,v,5,9,i%2?'#ffe6ad':j===1?'#cb4143':'#338375')}
    box(32,64,16,15,'#462637');box(38,66,4,10,'#fff3ca');box(35,69,10,4,'#fff3ca')
   }
   if(j===3){box(24,9,14,20,'#563b3b');for(let i=0;i<4;i++)box(25,11+i*5,12,3,'#916053');box(22,8,18,4,'#392838')}
   if(j===4){line(92,30,92,4,'#40282f',2);box(94,5,18,6,'#c33e33');box(94,11,18,6,'#ffeec6')}
   for(const x of [16,66]){const y=44+(x-16)*.49;box(x,y,1,8,'#4a2d2d');oval(x,y+10,4,5,'#cf3d21');box(x-2,y+7,4,6,'#ffba42')}
   if(j===5)for(let i=0;i<12;i++)box(12+i*4,48+i*2,4,9,i%2?'#ffdb88':'#447864')
  })
  if(j===3)for(let i=0;i<4;i++)oval(a-38+Math.round(Math.sin(T/620+i)*3),b-79-(i*6+T/160)%25,3+i,2+i,'#f1dcc659')
  c.restore()
 }
 const skin=['#c84236','#327596','#734f95','#d78236','#518955','#9d5159']
 function actor(x,y,j,walk=false,blade=0,dir=3){
  c.save()
  if(dir>=5){c.translate(2*x,0);c.scale(-1,1);dir=8-dir}
  const back=dir<2,side=dir===2
 
  const foot=walk?Math.round(Math.sin(T/65)*2):0,cloth=skin[j%6]
  oval(x,y,8,3,'#1e302e66');y-=Math.abs(foot)>1?1:0
  box(x-5,y-6+foot,4,6,'#3f2c2c');box(x+1,y-6-foot,4,6,'#3f2c2c')
  box(x-6,y-14,12,10,'#382833');box(x-5,y-14,10,8,cloth);box(x-5,y-8,10,2,'#ffce6d')
  box(x-8,y-13,3,6,cloth);box(x+5,y-13,3,6,cloth);box(x-8,y-9,3,3,'#efa461');box(x+6,y-9,3,3,'#efa461')
  oval(x,y-19,8,7,'#332533');box(x-6,y-21,12,8,'#f1ab71');box(x-3,y-20,9,6,'#ffcf93')
  box(x-7,y-24,14,5,'#422838');box(x-6,y-22,5,5,'#422838');box(x-5,y-24,7,2,'#734438')
  if(back){
   box(x-7,y-22,14,9,'#382432');box(x-6,y-19,9,2,'#583345')
   box(x-4,y-13,8,6,'#774736');box(x-3,y-12,6,2,'#ffc56b')
   if(dir===1)box(x+6,y-18,2,4,'#fdbd87')
  }else{
   if(side){box(x-7,y-21,9,8,'#402433');box(x+7,y-16,2,2,'#ef965c')}
   else box(x+(dir===4?-4:-2),y-18,2,3,'#221d2a')
   box(x+(dir===4?2:5),y-18,2,3,'#221d2a')
   box(x-4,y-11,8,1,'#fdc465')
   for(let i=0;i<3;i++)box(x-4+i*3,y-9,1,2,'#602f32')
  }
  if(j===1){box(x-8,y-23,16,3,'#f1bc44');box(x-9,y-25,17,2,'#d95331')}
  else if(j>2){oval(x,y-24,11,3,'#855136');oval(x,y-25,10,3,'#e7ae55');oval(x,y-28,5,2,'#ffe084')}
  else{oval(x-6,y-25,4,4,'#332533');box(x-8,y-23,5,3,cloth);box(x-6,y-24,2,2,'#ffdf76')}
  if(j<3){
   if(dir===0||dir===4)c.translate(-2,dir===4?6:-4)
   const L=[7,10,11,16][blade],color=['#c3d7c3','#eafafa','#ff9b3b','#64f1e3'][blade]
   line(x+7,y-8,x+8+L,y-12-L,'#493641',3)
   line(x+8,y-9,x+9+L,y-13-L,color,blade===3?1:2)
   line(x+6,y-13,x+12,y-8,'#eab347',1)
   if(blade>=2)box(x+9+L,y-13-L,3,3,'#fffdbc')
  }
  c.restore()
 }
  function guardian(x,y,b,s,col){
  const k=b.k,hot=b.wind>0,ink='#201f32',gold=hot?'#fff9db':'#ffc362',light=['#5bffcc','#ff8d3b','#ffe2a8','#80ffff','#c3ef67'][k-5]
  const flap=Math.round(5*Math.sin(T/180)),lift=k===7?flap-5:0
  y+=lift
  if(k===9){
   for(let j=0;j<14;j++){
    const ang=j*.31-.44,dx=Math.round(34*Math.cos(ang)),dy=Math.round(28*Math.sin(ang))
    line(x,y-10,x+dx,y-dy-12,ink,5)
    diamond(x+dx,y-dy-12,5,10,j%2?'#416d4f':'#769440');diamond(x+dx,y-dy-15,2,5,light)
   }
  }
  if(k===5||k===8){
   for(let j=17;j>0;j--){
    const u=x+Math.round(Math.sin(j*.21+T/730)*j*2),v=y-j*(k===8?2:1)
    oval(u,v,13-j*.52,8-Math.floor(j*.31),ink)
    oval(u,v-1,11-j*.49,7-Math.floor(j*.31),col)
    diamond(u,v-5,4,3,light)
   }
  }
  for(const d of [-1,1]){
   for(let j=0;j<7;j++){
    const u=x+d*(k===7?51-j*4:32-j),v=y-27+5*j+flap
    line(x+d*9,y+j,u,v,ink,6)
    line(x+d*10,y+j,u,v,col,4)
    line(u,v,u-6*d,v+3,j%2?light:gold,2)
   }
   if(k===6||k===9){
    oval(x+d*21,y+6,10,11,ink);oval(x+d*21,y+4,8,10,col)
    for(let j=0;j<3;j++)line(x+d*(16+j*4),y+8,x+d*(17+j*4),y+16,gold,2)
   }
  }
  oval(x,y,19,18,ink);oval(x,y-1,17,16,col)
  for(const d of [-1,1]){
   for(let j=0;j<3;j++){
    const u=x+d*(5+j*5)
    line(u,y-10,u+d*(2+j*3),y-29+3*j,ink,5)
    line(u,y-11,u+d*(2+j*3),y-30+3*j,j===1?gold:light,3)
    line(x+d*2,y-1+j*4,x+d*15,y-7+j*4,ink,3)
   }
   line(x+d*4,y,x+d*11,y-4,hot?'#ff462d':'#ffffca',3)
   box(x+d*8,y-2,1,3,ink)
  }
  diamond(x,y-13,6,9,ink);diamond(x,y-14,4,7,gold);diamond(x,y-14,2,4,light)
  if(k===8){
   for(const d of [-1,1])for(let h=0;h<22;h++){
    const u=x+d*(12+h),v=y+Math.sin(h*.27+T/260)*5-h/2
    box(u,v,2,2,'#83f7e2');box(u,v-18,2,5,'#dbcb9b')
   }
   diamond(x,y+6,12,9,ink);diamond(x,y+4,10,7,'#72bab5');box(x-7,y+6,14,2,ink)
  }else if(k===5){
   oval(x,y+10,18,9,ink);oval(x,y+7,16,7,col)
   for(let j=-3;j<=3;j++)box(x+j*4,y+12,2,3+Math.abs(j%2)*2,'#fff4cf')
   for(const d of [-1,1])box(x+d*8,y+5,3,2,ink)
  }else if(k===7){diamond(x,y+9,8,12,gold);line(x,y+7,x,y+18,'#bd5229',2)}
  else{
   box(x-10,y+7,21,7,ink)
   for(const d of [-1,1])line(x+d*8,y+6,x+d*6,y+16,'#fff6d6',3)
   for(let j=0;j<5;j++)box(x-6+j*3,y+8,2,3,gold)
  }
  for(let j=0;j<10;j++)box(x+Math.sin(j*7+T/350)*24,y+13-(j*13+T/36)%49,2,2,light)
  box(x-23,y-36,46,4,ink);box(x-22,y-35,44*Math.max(0,b.hp/b.max),2,light)
 }


 function mob(x,y,b,s){
  const boss=b.k>=5,k=b.k,R=boss?19:k===0?5:9,col=b.red>=s.t?'#fff4dc':['#ffefcd','#774434','#6ea940','#904256','#70475b','#26796c','#9e3529','#bf692a','#306c87','#468048'][k]
  oval(x,y,R+3,4,'#1b304066');y-=R+Math.round(Math.sin(T/230+b.id)*1.5)
  if(k===0){box(x,y-8,3,4,'#c03d30');box(x+4,y,5,3,'#ffac26')}
  if(k===2)for(let j=-1;j<=1;j++){diamond(x+j*5,y-10,4,6,j===0?'#ceee64':'#509c50');box(x+j*5,y-12,1,5,'#397544')}
  if(k===3)for(let d of [-1,1]){line(x+d*4,y-6,x+d*11,y-14,'#f7ce81',3);box(x+d*11,y-16,2,4,'#fff4be')}
  if(k===4)for(let j=0;j<7;j++)diamond(x+Math.round(Math.sin(j)*8),y-10-j%4,2,Math.round(4+Math.sin(T/100+j)*3),'#ff8c46')
  if(boss)return guardian(x,y,b,s,col)
  oval(x,y,R+1,R,'#322837');oval(x,y,R,R-1,col)
  oval(x-2,y-R*.6,Math.ceil(R*.61),Math.ceil(R*.23),'#fff2be55')
  for(const d of [-1,1]){
   box(x+d*R*.47-1,y-2,boss?5:2,boss?6:3,k<2?'#302635':'#ffe275')
   if(boss){box(x+d*R*.47,y,2,4,'#de5334');line(x+d*9,y-3,x+d*16,y-8,'#38243d',3)}
  }
  if(k===1||k===3){
   for(const side of [-1,1]){box(x+side*6-1,y-10,4,5,col);box(x+side*7,y+4,2,4,'#fff0c4')}
  }
  if(k===2){line(x,y-7,x-4,y-13,'#225737',2);oval(x-5,y-13,3,2,'#d8e25d')}
  if(k===4){for(let j=-2;j<=2;j++)box(x+j*3,y-9-Math.abs(j),2,5,'#ff7542');box(x-3,y+2,7,1,'#ffae4e')}
  if(k===1)box(x-4,y+2,9,5,'#e49378')
  if(boss||b.hp<b.max){box(x-R,y-R-7,2*R,3,'#3e2d32');box(x-R,y-R-7,Math.max(0,b.hp/b.max)*R*2,2,'#ff7863')}
 }
 function label(x,y,str){
  c.font='bold 9px monospace';c.textAlign='center';const w=c.measureText(str).width
  box(x-w/2-3,y-9,w+6,12,'#2e2026da');c.fillStyle='#ffe2a1';c.fillText(str,x,y)
 }
 function interior(j){
  for(let i=1;i<=9;i++)for(let k=1;k<=9;k++)tile(i,k)
  for(let i=1;i<=9;i++)for(const [a,b] of [[i,1],[1,i]]){
   const [x,y]=pos(a,b);box(x-12,y-48,24,49,j%2?'#784637':'#865239');box(x-11,y-46,21,39,'#cc925b')
   if(i%3===0){box(x-7,y-40,14,20,'#493431');box(x-5,y-38,10,14,'#f9cc65');box(x,y-38,1,14,'#543531')}
  }
  const [x,y]=pos(5,5)
  diamond(x,y,49,25,['#865039','#934331','#287568','#50394b','#a74233','#386981'][j]);diamond(x,y,40,20,'#efbc70');diamond(x,y,37,18,'#874436')
  if(j)actor(...pos(5,2),j+3)
  for(let i=3;i<=7;i++){
   const [u,v]=pos(i,3);box(u-11,v-13,23,15,'#60382f');diamond(u,v-14,21,9,j?'#bf7946':'#f3b664')
   if(j===2||j===1)oval(u,v-19,4,5,j===2?'#68c887':'#ffde86')
   if(j===3)line(u-6,v-17,u+7,v-23,'#bbe0d8',3)
   if(j===5)box(u-5,v-23,11,9,'#e99c42')
  }
  if(j===4)label(x,y-64,'LURAH')
  label(...pos(5,10),'Keluar')
 }
 function vista(){
  const cx=Math.round(W*(W>H?.71:.63)),cy=Math.round(H*.35)
  stamp('sky'+W+':'+H,W,H,0,0,()=>{
   const sky=['#20253e','#323350','#454063','#694968','#905574','#b36371','#d47b66','#f29466','#ffb464','#ffcd7c','#ffce85']
   for(let i=0;i<sky.length;i++)box(0,i*H*.052,W,H*.052+2,sky[i])
   for(let i=0;i<90;i++)box(hash(i,9)*W,hash(i,12)*H*.29,i%5?1:2,1,'#ffe9b890')
   for(let r=4;r>0;r--)oval(cx,cy,Math.round(H*(.12+r*.018)),Math.round(H*(.12+r*.018)),'#ffcd7318')
   oval(cx,cy,Math.round(H*.117),Math.round(H*.117),'#ffdf92')
   for(let i=0;i<47;i++){const y=H*(.24+hash(i,4)*.27),x=W*hash(i,7);box(x-28,y,9+hash(i,9)*68,1+i%3,'#ffd29656')}
   for(let j=0;j<4;j++){
    const color=['#aa6061','#744c5b','#483b50','#263543'][j]
    for(let x=0;x<W;x++){
     const y=H*(.5+j*.084+.032*Math.sin(x/29+j*5)+.046*Math.sin(x/47+j*3))-(j===0?Math.max(0,H*.22-Math.abs(x-cx+65)*.62):0)-hash(x,j)*4
     box(x,y,1,H,color)
     if(j>1&&x%5===0){const h=4+hash(x,j)*12;diamond(x,y,5,Math.floor(h),color)}
    }
   }
   const y=H*.64,ink='#29263a',edge='#a66153'
   for(let d=-1;d<=1;d++){
    const x=cx+d*38,v=y+Math.abs(d)*13,h=d===0?5:3
    box(x-17,v-28,35,43,ink);box(x-17,v-28,3,43,edge)
    for(let i=0;i<h;i++){
     const w=22-i*3,r=v-30-i*8
     box(x-w,r,2*w+1,4,ink);box(x-w+3,r-5,2*w-5,6,ink)
     for(const f of [-1,1]){box(x+f*(w-1),r-4,2,6,ink);box(x+f*(w-2),r-7,2,5,ink)}
     box(x-w,r,1+w*.6,1,edge)
    }
    diamond(x,v-32-8*h,4,11,ink)
    box(x-4,v-17,9,18,'#da7344');diamond(x,v-17,4,6,'#ffa84c');box(x-2,v-14,4,15,'#ffce72')
    for(let k=0;k<7;k++)box(x-18-k,v+2*k,37+2*k,2,k%2?'#5c4050':ink)
   }
   for(let i=0;i<32;i++){const y=H*.68+i*H*.01;box(0,y,W,Math.ceil(H*.011),i<7?'#374151':'#213745');box(cx-32+hash(i)*50,y,hash(i,3)*35+3,1,'#e99c606e')}
   for(let i=0;i<150;i++){
    const x=W*hash(i,31),y=H*(.64+hash(i,9)*.38)
    if(Math.abs(cx-x)<(y-H*.58)*.63)continue
    oval(x,y,Math.floor(9+hash(i)*20),Math.floor(7+hash(i)*10),['#1d3642','#18303b','#102831'][i%3])
   }
   for(let d of [-1,1]){
    const side=d===1?0:W
    for(let j=0;j<5;j++){
     const x=side+d*hash(j,55)*W*.13
     line(x,H,x+d*22,-10,'#10242e',7+j*2)
     for(let n=0;n<5;n++)line(x+10,H*(.2+n*.12),x+d*(25+hash(n,j)*51),H*(.11+n*.12),'#10242e',3)
    }
    for(let i=0;i<120;i++){const x=hash(i,8)*W*.39;oval(side+d*x,hash(i,54)*H*.27*(1-x/W*2.4),10+i%13,8+i%7,i%3?'#102730':'#1b323a')}
   }
  })
  for(let j=0;j<6;j++){const x=cx+54-j*8+Math.sin(T/1200+j)*3,y=cy-21+Math.abs(j-3)*3;for(let f of [-1,1])line(x,y,x+f*3,y-1.5-Math.sin(T/170+j)*1.5,'#573048')}
  for(let i=0;i<36;i++){let x=W*hash(i,11)+Math.sin(T/740+i*8)*7,y=H*(.67+hash(i,29)*.34)-((T/85+i*13)%43);oval(x,y,3,3,'#ffcd5324');box(x,y,1+i%2,1+i%2,'#ffd982')}
 }
 function landmarks(s,put){
  const list=[...camps,...altars,...stones]
  for(let i=0;i<list.length;i++){
   const [x,y,name,k]=list[i],[a,b]=pos(x,y)
   if(a< -52||b< -16||a>W+52||b>H+86)continue
   put(x,y,()=>{
    const camp=i<4,altar=i>=4&&i<7,lit=camp|| (altar?!s.bosses[k]:i-7<s.trace),col=camp?'#ff9842':altar?'#f5895d':'#6ff2d0'
    oval(a,b,15,6,'#132c3877')
    if(camp){
     for(let r=4;r>0;r--)oval(a,b,9*r,5*r,'#ffb72b1c')
     for(let j=0;j<12;j++)oval(a+10*Math.cos(j*.524),b+Math.sin(j*.524)*4,3,2,j%2?'#887877':'#514454')
     for(let d of [-1,1])line(a-8,b+d*3,a+8,b-d*3,'#643326',3)
     for(let j=-3;j<=3;j++){const h=Math.round(8+3*Math.sin(T/110+j)+hash(j,Math.floor(T/90))*5-Math.abs(j));diamond(a+j*1.6,b-h/2-2,3,Math.floor(h/2),'#fe6735');box(a+j,b-h*.54-1,2,h*.48,'#ffeb86')}
     for(let j=0;j<7;j++)box(a+Math.sin(T/410+j*11)*7,b-(T/85+j*5)%28,1,2,'#ffe88a')
    }else{
     for(let d of altar?[-1,1]:[0]){
      const u=a+13*d
      for(let j=0;j<3;j++){box(u-10+j,b-4-j*3,21-j*2,4,'#2b3945');box(u-10+j,b-5-j*3,21-j*2,2,'#82957c')}
      box(u-6,b-26,13,16,'#364855');box(u-5,b-25,3,16,'#666d66')
      box(u-8,b-28,17,4,'#293448');box(u-7,b-29,15,2,'#97a57c')
      diamond(u,b-31,5,6,'#4b5355')
      diamond(u,b-18,3,5,lit?col:'#dbb968');box(u,b-20,1,5,'#fffacc')
      for(let i=0;i<5;i++)box(u-8+hash(i,x)*12,b-4-i*2,3,3,'#488054')
     }
     if(altar&&lit)for(let j=0;j<12;j++)box(a+Math.cos(j+T/480)*6,b-((j*3+T/62)%34),1,2,col)
    }
    if(gap(s,{x,y})<=5)label(a,b-(camp?34:43),camp?'Api '+name:altar?'Segel '+name:name)
   })
  }
  if(s.lost){const [x,y]=pos(s.lost.x,s.lost.y);diamond(x,y-11,6,10,'#ffc35d');label(x,y-27,'Keping')}
 }
 function forest(){
  const light=Math.sin(T/4200)*13
  for(let j=0;j<8;j++){
   const x=W*hash(j,12)+light
   for(let k=0;k<6;k++)line(x+k*3,0,x+k*3-H*.38,H,'#ffe6a007',3)
  }
  for(let i=0;i<32;i++){
   const x=(W*hash(i,4)+T/48)%W,y=(H*hash(i,8)+T/83)%H
   box(x,y,3,1,'#ffcf68');box(x+1,y-1,1,1,'#fdd793')
  }
 }

 function draw(s,T0,px,py,effects,walk,title=false){
  W=canvas.width;H=canvas.height;T=T0;meX=px;meY=py;room=s.room;frame++
  c.imageSmoothingEnabled=false
  if(title){vista();return}
  box(0,0,W,H,room>=0?'#32202b':'#30534c')
  const guards=s.beasts.filter(m=>m.hp>0&&m.k>=5&&gap(s,m)<12).map(m=>pos(m.x,m.y))
  const items=[],put=(x,y,fn)=>items.push([x+y,fn])
  if(room>=0)interior(room)
  else{
   let r=Math.ceil(W/64+H/32)+3
   for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
    const x=Math.floor(px)+i,y=Math.floor(py)+j
    tile(x,y)
    const [a,b]=pos(x,y)
    if(a< -50||b< -10||a>W+50||b>H+75)continue
    if(s.down[tileID(x,y)]>s.t)continue
    const k=objectAt(x,y)
    if(k==='kayu')put(x,y,()=>{
     if((b>H*.52-12&&Math.abs(a-W/2)<34&&b<H*.52+80)||guards.some(([u,v])=>b>=v-24&&b<v+80&&Math.abs(a-u)<48))c.globalAlpha=.15
     const q=outer(x,y)?region(x,y).t:-1,seed=hash(y,x)
     if((q===0||q===3)&&seed<.54)palm(a,b,Math.floor(hash(x+3,y)*4))
     else tree(a,b,q<0?Math.floor(seed*9):[[2,0,6,3],[1,3,5,0],[2,3,6,7],[0,4,5,3]][q][Math.floor(seed*4)])
     c.globalAlpha=1
    })
    if(k==='besi')put(x,y,()=>{oval(a,b,10,5,'#564759');oval(a,b-3,9,6,'#81797f');oval(a-2,b-6,6,3,'#b5afb1');box(a-5,b-8,3,2,'#e8e6cb')})
    if(k==='daun')put(x,y,()=>{oval(a,b-2,6,4,'#356639');box(a-3,b-6,3,4,'#c8df57');box(a+1,b-7,4,3,'#ffae49')})
   }
   landmarks(s,put);wilderness(s,put)
   buildings.forEach(([x,y,name],j)=>{
    const [a,b]=pos(x,y)
    put(x,y,()=>{const hidden=px+py<x+y&&Math.abs(a-W/2)<64&&b>H*.52-15&&b<H*.52+92;if(hidden)c.globalAlpha=.1
     house(a,b,j);c.globalAlpha=1;if(!hidden)label(a,b-89,name)})
   })
   people.forEach(([x,y,name],j)=>put(x,y,()=>{const [a,b]=pos(x,y);actor(a,b,j+3);label(a,b-35,name+(s.done[j]===s.period?'':' !'))}))
   for(const b of s.beasts)if(b.hp>0){
    const [x,y]=pos(b.x,b.y)
    if(b.wind){
     const reach=b.pattern==='cross'?4:b.pattern==='ring'?3:b.k>=5?2:1
     for(let i=-reach;i<=reach;i++)for(let j=-reach;j<=reach;j++){
      const tx=b.target.x+i,ty=b.target.y+j
      if(!inStrike({x:tx,y:ty},b))continue
      const [u,v]=pos(tx,ty)
      diamond(u,v,16,8,'#d7362899');diamond(u,v,14,7,b.wind<2?'#ffcf64c9':'#8122289c')
      diamond(u,v,Math.max(1,13-b.wind*2),Math.max(1,6-b.wind),'#ff9d5bba')
     }
    }
    if(b.stun)label(x,y-(b.k>=5?80:35),'✦')
    if(x>=-45&&x<W+45&&y>=-30&&y<H+60)put(b.x,b.y,()=>{mob(x,y,b,s);if(b.k>=5)label(x,y-68,b.name)})
   }
  }
  put(px+.2,py,()=>{
   const [u,v]=pos(px,py)
   if(s.dodge>=s.t)oval(u,v-12,14,18,'#91fbe694')
   if(s.guard>=s.t){oval(u,v-14,16,19,'#80fcf488');diamond(u,v-14,12,16,'#dcffed88')}
   actor(u,v,s.hero,walk,s.blade,s.face??4)
  })
  items.sort((a,b)=>a[0]-b[0]).forEach(it=>it[1]())
  if(room<0){
   buildings.forEach((_,j)=>{
    const [u,v]=pos(...entrance(j))
    if(Math.abs(u-W/2)>12||Math.abs(v-H*.52)>10){
     diamond(u,v,7,4,'#693f28');diamond(u,v-1,6,3,'#ffe289')
     diamond(u,v-8+Math.sin(T/350)*2,3,4,'#fffaaf')
    }
   })
   const n=near(s)
   let marker=n[0]==='door'?buildings[n[2]]:n[0]==='npc'?people[n[2]]:n[0]==='take'?[n[2].x,n[2].y]:null
   if(marker){const [u,v]=pos(...marker);diamond(u,v-29+Math.sin(T/180)*2,5,4,'#573523');diamond(u,v-30+Math.sin(T/180)*2,4,3,'#ffdf61')}
  }
  if(room<0){
   for(const b of s.beasts)if(b.wind&&b.hp>0&&gap(s,b)<10){
    const [a,b0]=pos(px,py)
    if(inStrike(s,b))label(a,b0-40,'ELAK')
   }
   if(zone(s.x,s.y)==='Hutan Damar')forest()
   if(outer(s.x,s.y))climate(s)
   const night=Math.max(0,-Math.cos(s.t/500))
   if(near(s)[0]!=='door'&&(outer(s.x,s.y)||s.stage<5||!s.bosses[7])){
    const goal=objective(s)[2]
    const [u,v]=pos(...goal),r=Math.atan2(v-H*.52,u-W/2)
    if(Math.hypot(u-W/2,v-H*.52)>45){
     const ax=W/2+Math.cos(r)*39,ay=H*.52+Math.sin(r)*39
     for(const side of [-1,1])line(ax,ay,ax-7*Math.cos(r+side*.65),ay-7*Math.sin(r+side*.65),'#ffed8e',2)
    }
   }
   box(0,0,W,H,'rgba(27,26,79,'+night*.48+')')
   for(let i=0;i<37;i++)box((hash(i)*W+T*.012)%W,(hash(19,i)*H+T*.008)%H,2,1,night>.2?'#ffe98b':'#ffed917e')
  }
  for(const e of effects){
   const t=(T-e.at)/e.life
   if(t<0||t>1)continue
   const [a,b]=pos(e.x,e.y)
   c.globalAlpha=1-t
   if(e.k==='slash'&&e.damage)label(a,b-26-18*t,'-'+e.damage)
   if(e.k==='slash')for(let j=0;j<40;j++){const q=j*.066+t*4;box(a+Math.cos(q)*23,b-10+Math.sin(q)*15,4,3,'#fff7c0')}
   if(e.k==='guard'||e.k==='burst'||e.k==='dash')for(let i=0;i<60;i++){
    const r=(e.k==='burst'?78:15)*t
    box(a+Math.cos(i*.106)*r,b+Math.sin(i*.106)*r*.52-5,3,3,'#89fff4')
   }
   if(e.k==='hurt')box(0,0,W,H,'#e942414a')
   if(e.k==='boss')for(let j=0;j<96;j++)box(a+Math.cos(j)*84*t,b+Math.sin(j)*39*t,4,3,'#ff723f')
   for(let i=0;i<(e.k==='boss'?48:14);i++){
    const d=t*(10+hash(i,5)*(e.k==='boss'?72:25))
    box(a+Math.cos(i*5)*d,b-12+Math.sin(i*5)*d-t*18,3,3,['heal','level'].includes(e.k)?'#86ffc0':i%2?'#fff1ac':'#ff833c')
   }
   c.globalAlpha=1
  }
 }
 return draw
}

function adventure(){
 document.body.classList.add("adventure");main.innerHTML=`<section id="world">
 <canvas id="view"></canvas><div id="hud"></div><div id="rmsg"></div>
 <div id="playkeys" hidden><section class="compass"><b id="loc"></b><canvas id="radar" width="120" height="120"></canvas><small id="saved"></small></section><div id="enemy" hidden></div><div id="pad"><i></i></div><div class="moves"><button id="food">Nasi</button><button id="pot">Jamu</button><button id="guard">Tangkis</button><button id="dash">Elak</button><button id="burst">Jurus</button><button id="use">Aksi</button><button id="hit">Serang
</button></div></div>
 <div class="hudbar"><button id="snd">♫</button><button id="fs">⛶</button><button id="map">Peta</button><button id="bag">Tas</button><button id="pause">Ⅱ</button></div>
 <section id="overlay"></section></section>`
 window.addEventListener('beforeunload',e=>{if(!error&&(pending.length||saving)){e.preventDefault();e.returnValue=''}})
 const canvas=$('view'),draw=scene(canvas),overlay=$('overlay'),pad=$('pad'),keys=new Set()
 let saved=me.u.games.rimba,w=structuredClone(saved?.state||startWorld(0,time())),last=0,at=0,musicAt=0,x=w.x,y=w.y,room=w.room
 let playing=false,joystick=-1,hit=false,commands=[],pending=[],saving=null,screen='',error='',nextHero=w.hero
 migrate(w);x=w.x;y=w.y;room=w.room
 const effects=[]
 function size(){
  const z=Math.max(1.55,Math.min(5,Math.max(innerWidth/620,innerHeight/440)))
  canvas.width=Math.round(innerWidth/z);canvas.height=Math.round(innerHeight/z)
 }
 size();window.addEventListener('resize',size)
 function effect(k,p=w,damage=0){
  if(k==='event'){flash(p.name+' muncul di '+p.area+' ('+p.x+', '+p.y+')!','admin');sound.play('roar');return}
  sound.play(k)
  effects.push({k,damage,x:p?.x??w.x,y:p?.y??w.y,at:performance.now(),life:k==='boss'?910:380})
 }
 function reset(){keys.clear();joystick=-1;hit=false;pad.firstChild.style.transform='';commands=[]}
 window.addEventListener('blur',reset)
 function flush(){
  if(saving)return saving
  if(!pending.length||error)return Promise.resolve()
  const moves=pending.splice(0,50)
  saving=api('rimba',{rev:saved.rev,moves}).then(r=>{
   saved=r.data;me.u.balance=r.balance
   if(r.award)flash('Pusaka Senja · +'+r.award+' ★ ke Kios','admin')
   w=structuredClone(saved.state)
   for(const c of pending)step(w,c,Math.floor(time()/1800000))
  }).catch(e=>{error=e.message;menu('error')}).finally(()=>saving=null)
  return saving
 }
 async function sync(){while((saving||pending.length)&&!error)await flush()}
 function resume(){
  reset();screen='';playing=true;overlay.hidden=true;$('playkeys').hidden=false;last=performance.now();hud()
 }
 function enqueue(cmd){if(commands.length<4)commands.push(cmd)}
 const weaponNames=['Parang','Golok baja','Keris bara','Tombak naga']
 const items={
  kayu:['Kayu','Tebang pohon untuk bahan bakar dan gagang senjata.','#bc7341','M2 11L11 2H14V5L5 14H2ZM4 10H8V12H4Z'],
  besi:['Besi','Tambang dari batu atau beli di pandai besi.','#99b6ca','M1 10L5 5H13L15 10L12 13H2Z'],
  daun:['Daun','Petik tumbuhan untuk meracik jamu.','#86bf67','M2 13V8L7 3L14 2L13 9L9 12H5V14Z'],
  daging:['Daging','Bahan untuk nasi bakar.','#cf6853','M1 12L5 8V5L8 2H13L15 5V9L11 12H7L4 15Z'],
  inti:['Inti','Energi hutan dari monster yang dikalahkan.','#48cfc2','M8 1L14 7V10L8 15L2 10V7Z'],
  taring:['Taring','Pusaka penjaga untuk membuat tombak.','#ffe4be','M3 2H13L12 8L8 13L3 15L6 9Z'],
  nasi:['Nasi bakar','Memulihkan 45 kenyang dan 14 HP.','#a0c96c','M1 9L5 4L13 3L15 9L10 13H3Z'],
  jamu:['Jamu','Memulihkan HP. Ayu mendapat pemulihan lebih besar.','#ec6450','M6 1H11V6L14 9V13L12 15H4L2 13V9L6 6Z']
 }
 let selectedItem='nasi'
 function icon(k){
  const [,,fill,d]=items[k]
  return `<svg viewBox="0 0 16 16" width="30" height="30" shape-rendering="crispEdges" aria-hidden="true"><path fill="${fill}" stroke="#0f191c" stroke-width="1" d="${d}"/><path d="M5 9H7V7H8V5H11" fill="none" stroke="#ffedb2" stroke-width="1.2"/><path fill="#2b14244d" d="M4 11H12V13H4Z"/></svg>`
 }
 function inventory(btn){
  const item=items[selectedItem],points=w.lv-1-w.might-w.vigor
  return `<div class="packhead"><div><small>PERBEKALAN &nbsp; / &nbsp; ${heroes[w.hero][0]}</small><h2>Tas perantau</h2></div>${btn('resume','Tutup ×')}</div>
   <div class="bagGrid"><div>
   <div class="itemgrid">${Object.keys(items).map(k=>`<button data-r="item-${k}" class="${selectedItem===k?'now':''}">${icon(k)}<span>${items[k][0]}</span><b>${w.bag[k]}</b></button>`).join('')}</div>
   <div class="itemNote"><b>${item[0]} × ${w.bag[selectedItem]}</b><p>${item[1]}</p>${w.bag[selectedItem]&&['nasi','jamu'].includes(selectedItem)?btn(selectedItem==='nasi'?'food':'pot','Gunakan'):''}</div>
   <h3>Peralatan</h3><p>${['Tanpa zirah','Rompi rotan','Zirah lava','Jubah penjaga'][w.armor]} · Pertahanan +${4*w.armor}</p>
   <div class="equip">${w.weaponBag.map(n=>btn('w'+n,(w.blade===n?'◆ ':'')+weaponNames[n])).join('')}</div>
   <h3>Bakat · ${points} poin</h3><p>Serangan +${3*w.might} · HP +${12*w.vigor} · ${w.cash} keping</p>
   ${points>0?btn('power','+3 serangan')+btn('vital','+12 HP'):''}
   </div><div class="forge"><h3>Racik & tempa</h3><p>Kunci candi ${w.key||0} · Relik ${w.relics||0}</p>
   ${recipes.map(([name,need,k,n],i)=>{
    const done=k==='armor'&&w.armor>=n||k==='blade'&&w.weaponBag.includes(n)
    const enough=Object.keys(need).every(v=>w.bag[v]>=need[v])
    return `<button data-r="c${i}" ${done||!enough?'disabled':''}><b>${name}</b><span>${done?'Sudah dimiliki':Object.entries(need).map(([v,c])=>items[v][0]+' '+w.bag[v]+'/'+c).join(' · ')}</span></button>`
   }).join('')}
   ${w.trace===3||outer(w.x,w.y)?btn('home','Pulang ke pondok · 30 dtk'):''}</div></div>`
 }
 function radar(){
  const mini=$('radar'),g=mini.getContext('2d'),[cx,cy]=w.room<0?[w.x,w.y]:buildings[w.room]
  function mark(x,y,col,r=2){g.fillStyle=col;g.fillRect(59+(x-y-cx+cy)*3-r,59+(x+y-cx-cy)*3-r,2*r+1,2*r+1)}
  g.fillStyle='#122927';g.fillRect(0,0,120,120)
  for(let x=cx-11;x<=cx+11;x++)for(let y=cy-11;y<=cy+11;y++){
   const k=ground(x,y)
   mark(x,y,({edge:'#0e1923',path:'#9e885d',water:'#36657a',house:'#f6bf69',bridge:'#b56937',rock:'#676063'})[k]||(objectAt(x,y)==='kayu'?'#244b42':'#3e6350'),3)
  }
  if(outer(cx,cy)){const r=region(cx,cy);mark(...r.fire,'#89f5d1',3);mark(...r.ruin,'#ff9354',3)}
  camps.forEach(([x,y])=>mark(x,y,'#ff9349',3))
  w.beasts.filter(b=>b.hp>0&&b.power).forEach(b=>mark(b.x,b.y,'#f86f6b',2))
  const [a,b]=objective(w)[2];mark(a,b,'#ffeb6f',3)
  if(w.lost)mark(w.lost.x,w.lost.y,'#eba25d',3)
  mark(cx,cy,'#112529',4);mark(cx,cy,'#fffbed',2)
 }

 const side=()=>w.side?'Untuk '+people[w.side.i][2]+' · '+w.side.n+' '+w.side.k:'Sapa warga bertanda ! untuk tugas tambahan.'

 function menu(mode){
  playing=false;reset();hud();screen=mode;overlay.hidden=false;$('playkeys').hidden=true
  const j=w.stage
  const btn=(cmd,l)=>`<button data-r="${cmd}">${l}</button>`
  let body=''
  if(mode==='title')body=`<small>✦ &nbsp; TRISHAADAILY &nbsp; / &nbsp; RPG NUSANTARA</small><h1>Pusaka<br><em>Senja</em></h1><p>Dari Damar hingga candi di seberang rawa. Tentukan jalurmu sendiri.</p>
  ${saved?`<p>${heroes[w.hero][0]} · Lv. ${w.lv} · ${story[j][0]}</p>`:''}
  ${btn(saved?'resume':'heroes',saved?'Lanjutkan perjalanan':'Mulai perjalanan')}${btn('help','Cara main')}${btn('exit','← Playland')}`
  else if(mode==='heroes')body=`<h2>Pilih perantau</h2><p>Satu karakter per akun. Pilihan tersimpan setelah kamu mulai.</p>${heroes.map(([n,d],i)=>btn('hero'+i,n+' · '+d)).join('')}${btn('title','Kembali')}`
  else if(mode==='map')body=`<h2>Peta perantau · ${w.room<0?w.x+', '+w.y:buildings[w.room][2]}</h2><canvas id="chart" width="256" height="256"></canvas>
  <p>Putih = kamu · Emas = rumah · Toska = api · Merah = altar · Ungu = tujuan. Arah utara peta menuju kanan atas layar.</p>
  <h3>${objective(w)[0]}</h3><p>${objective(w)[1]} (${objective(w)[2].slice(0,2).join(', ')}).</p><p>${side()}</p>
  <p>Titik kembali · ${w.post?'Pondok '+w.post.join(', '):'Api '+camps[w.rest][2]}${w.lost?' · Keping jatuh di '+w.lost.x+', '+w.lost.y:''}</p>${btn('resume','Tutup')}`
  else if(mode==='bag')body=inventory(btn)
  else if(mode==='help')body=`<h2>Bekal perantau</h2><p>WASD / panah atau stik sentuh untuk bergerak. E untuk interaksi. B untuk tas dan M untuk peta. Q makan, R minum jamu.</p>
  <p>Ikuti panah emas. Di Hutan Damar sentuh batu Embun, Daun, lalu Surya. Istirahat di api untuk menyimpan titik kembali. Temui Lurah di Balai desa.</p>
  <p>Spasi menyerang. Shift mengelak searah hadap. Tekan G menjelang serangan masuk untuk menangkis, lalu balas dengan serangan ganda. F melepas jurus saat fokus penuh.</p>
  <p>Keluar dari Laras ke arah mana pun. Ikuti jalan menuju pondok untuk memulihkan tenaga. Cari inti dari monster, kumpulkan kayu dan besi, lalu buat Kunci candi lewat Tas. Setiap candi menyimpan satu relik. Tombol pulang ada di Tas.</p>
  <p>Aktifkan altar saat siap. Jika kalah, kembali ke tempat tumbang untuk memulihkan keping sebelum jatuh lagi. Jeda dan simpan sebelum keluar.</p>${btn(saved?'pause':'title','Kembali')}`
  else if(mode==='error')body=`<h2>Sinkronisasi terhenti</h2><p>${esc(error)} Progres terakhir yang dikonfirmasi tetap tersimpan.</p>${btn('reload','Muat ulang')}`
  else body=`<h2>Istirahat</h2><p>${objective(w)[1]}</p><p>${side()}</p>${btn('resume','Lanjut')}${btn('map','Peta & misi')}${btn('help','Cara main')}${btn('title','Simpan & menu utama')}${btn('exit','Simpan & kembali ke Playland')}`
  overlay.className=mode
  overlay.innerHTML=`<div class="wood">${body}</div>`
  if(mode==='map'){
   const c=$('chart').getContext('2d')
   const ox=w.room<0?w.x-32:0,oy=w.room<0?w.y-32:0
   function dot(x,y,col,r=2){x-=ox;y-=oy;c.fillStyle=col;c.fillRect(x*4-r+2,y*4-r+2,r*2,r*2)}
   for(let i=ox;i<ox+64;i++)for(let k=oy;k<oy+64;k++)dot(i,k,({water:'#288597',path:'#d6b772',rock:'#8d8479',bridge:'#a65d3a'})[ground(i,k)]||'#477458')
   for(let a=ox-32;a<ox+64;a+=32)for(let b=oy-32;b<oy+64;b+=32){
    const q=region(a,b)
    if(outer(...q.fire)){dot(...q.fire,'#89f5d1',4);dot(...q.ruin,'#ff6751',4)}
   }
   buildings.forEach(([x,y])=>dot(x,y,'#ffd444',5));people.forEach(([x,y])=>dot(x,y,'#70eafe',3));w.beasts.filter(b=>b.hp>0&&b.k>=5).forEach(b=>dot(b.x,b.y,'#ff6851',5))
   camps.forEach(([x,y])=>dot(x,y,'#89f5d1',3))
   altars.forEach(([x,y])=>dot(x,y,'#ff6751',3))
   dot(...objective(w)[2].slice(0,2),'#ce74ff',4)
   dot(...(w.room<0?[w.x,w.y]:buildings[w.room].slice(0,2)),'white',4)
  }
  if(mode!=='error')flush()
 }
 overlay.onclick=async e=>{
  const op=e.target.closest("button")?.dataset.r
  if(!op||overlay.inert)return
  if(op.startsWith('item-')){selectedItem=op.slice(5);return menu('bag')}
  if(op==='reload')return location.reload()
  sound.play('click')
  if(op.startsWith('hero')&&op.length===5){
   overlay.inert=true
   try{nextHero=+op[4];const r=await api('rimba',{hero:nextHero,rev:0});saved=r.data;w=structuredClone(saved.state);resume();effect('level')}
   catch(e){error=e.message;menu('error')}finally{overlay.inert=false}return
  }
  if(op==='title'||op==='exit'){overlay.inert=true;await sync();overlay.inert=false;if(error)return}
  if(op==='exit'){if(localMode){location.hash='/piko';return}location.href='/piko';return}
  if(op==='resume')return resume()
  if(/^w[0-3]$/.test(op)||op==='food'||op==='pot'||op==='home'||op==='power'||op==='vital'||/^c\d/.test(op)){resume();enqueue(op);return}
  menu(op)
 }
 $('snd').onclick=()=>{if(playing)menu('pause');sound.settings()}
 $('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{flash('Gunakan mode layar penuh browser.','admin')}}
 for(const k of ['pause','bag','map'])$(k).onclick=()=>{if(saved&&!error)menu(k)}
 for(const k of ['use','food','pot','dash','burst','guard'])$(k).onclick=()=>enqueue(k)
 $('hit').onpointerdown=e=>{e.target.setPointerCapture(e.pointerId);hit=true;enqueue('hit')}
 $('hit').onpointerup=$('hit').onlostpointercapture=()=>hit=false
 function stick(e){
  const r=pad.getBoundingClientRect(),a=e.clientX-r.left-r.width/2,b=e.clientY-r.top-r.height/2
  const m=Math.atan2(b,a)
  joystick=Math.hypot(a,b)>7?(Math.round(m*4/Math.PI)+10)%8:-1
  pad.firstChild.style.transform=`translate(${Math.cos(m)*28}px,${Math.sin(m)*28}px)`
 }
 pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);stick(e);if(joystick>=0)enqueue("m"+joystick)}
 pad.onpointermove=e=>{if(pad.hasPointerCapture(e.pointerId))stick(e)}
 pad.onlostpointercapture=()=>{joystick=-1;pad.firstChild.style.transform=''}
 document.addEventListener('keydown',e=>{
  if(document.querySelector('dialog[open]')||!saved||error)return
  const k=e.key.toLowerCase()
  if(!e.repeat&&k==='escape')return playing?menu('pause'):resume()
  if(!playing)return
  if(k===' '||k.startsWith('arrow'))e.preventDefault()
  if(!e.repeat&&["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"].includes(k)){keys.add(k);if(!commands.length)enqueue(command())}else keys.add(k)
  if(!e.repeat){if(k==='m'||k==='b')menu(k==='m'?'map':'bag')
   if(k==='g')enqueue('guard');if(k==='shift')enqueue('dash');if(k==='f')enqueue('burst')
   if(['e','q','r',' '].includes(k))enqueue(({e:'use',q:'food',r:'pot',' ':'hit'})[k])
  }
 })
 document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()))
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)menu('pause')})
 function command(){
  if(commands.length)return commands.shift()
  const has=(a,b)=>+(keys.has(a)||keys.has(b))
  const u=has('d','arrowright')-has('a','arrowleft'),v=has('s','arrowdown')-has('w','arrowup')
  if((hit||keys.has(' '))&&!w.wait)return 'hit'
  if(u||v)return 'm'+((Math.round(Math.atan2(v,u)*4/Math.PI)+10)%8)
  return joystick>=0?'m'+joystick:'idle'
 }
 function hud(){
  const b=w.room<0&&w.beasts.find(b=>b.k>=5&&b.hp>0&&gap(w,b)<8)
  $('hud').hidden=!playing;$('rmsg').hidden=!playing
  if(!playing)return
  const [goal,note]=objective(w),loc=w.room<0?zone(w.x,w.y):buildings[w.room][2]
  const bar=(n,v,max)=>`<div class="gauge ${n}"><i style="width:${Math.max(0,Math.min(100,100*v/max))}%"></i></div>`
  $('food').textContent='Nasi '+w.bag.nasi;$('pot').textContent='Jamu '+w.bag.jamu
  $('use').textContent=({take:'Ambil',door:'Masuk',out:'Keluar',npc:'Sapa',camp:'Rehat',shelter:'Rehat',ruin:'Candi',altar:'Altar',stone:'Sentuh',shop:'Pilih'})[near(w)[0]]||'Aksi'
  $('hud').innerHTML=`<section class="vitals"><strong>${tierName(w)}</strong><section><b>${heroes[w.hero][0]} <span>Lv. ${w.lv} · ${w.life}/${maxlife(w)}</span></b>${bar('hp',w.life,maxlife(w))}${bar('energy',w.stamina,100)}${bar('spirit',w.focus,100)}<small>Kenyang ${w.hunger}% · XP ${w.xp}/${w.lv*36}</small></section></section>
  <section class="objective"><small>◆ &nbsp; ${outer(w.x,w.y)&&w.room<0?'EKSPEDISI':'MISI UTAMA'}</small><h3>${goal}</h3><p>${note}</p></section>`
  $('loc').textContent=loc+'  ·  '+w.x+', '+w.y
  $('saved').textContent=(saving?'Menyimpan…':pending.length?'Berjalan':'Tersimpan')+' · '+money(w.cash)+' keping'
  $('enemy').hidden=!b
  if(b)$('enemy').innerHTML=`<b>${b.name} ${b.stun?'· GOYAH':b.wind?(b.pattern==='ring'?'· CINCIN':b.pattern==='cross'?'· SILANG':'· MENGINCAR'):b.hp<b.max*.45?'· MURKA':''}</b>${bar('hp',b.hp,b.max)}`
  if(innerWidth>=940)radar()
  $('rmsg').textContent=w.counter>=w.t?'Serang balik · 2× kerusakan':w.t-w.msgAt<21?w.message:near(w)[0]!=='walk'?near(w)[1]:note
  $('guard').disabled=w.stamina<22||w.guardCD>w.t
  $('dash').disabled=w.stamina<35;$('burst').disabled=w.focus<100;$('burst').textContent=w.focus===100?'Jurus siap':'Jurus '+w.focus+'%'
  $('use').textContent=near(w)[0]==='walk'?'Aksi':near(w)[1];$('food').textContent='Nasi '+w.bag.nasi;$('pot').textContent='Jamu '+w.bag.jamu
 }

 function loop(now){
  requestAnimationFrame(loop)
  if(now-at<30||document.hidden)return
  at=now
  if(playing&&now-last>=200&&pending.length<45){
   last=now
   const cmd=command(),amount=w.stars
   step(w,cmd,Math.floor(time()/1800000),effect)
   pending.push(cmd)
   if(w.room!==room||gap({x,y},w)>3){room=w.room;x=w.x;y=w.y}
   if(pending.length>19||w.stars!==amount||['use','pot','food'].includes(cmd)||cmd[0]==='c')flush()
  }
  if(now>musicAt){const fight=playing&&w.room<0&&w.beasts.some(b=>b.power&&b.hp>0&&gap(w,b)<5)
   sound.melody(fight);musicAt=now+(fight?220:385);hud()}
  while(effects.length&&now-effects[0].at>1000)effects.shift()
  const walk=Math.abs(w.x-x)+Math.abs(w.y-y)>.13
  x+=(w.x-x)*.36;y+=(w.y-y)*.36
  draw(w,now,x,y,effects,walk,screen==='title'||screen==='heroes')
 }
 menu('title');requestAnimationFrame(loop)
}


function titleChip(title){
 return title?`<span class="tdTitle ${title==='Ayo Senyumlah Collector'?'ayoCollector':''}">${esc(title)}</span>`:''
}
async function communityChat(){
 main.innerHTML=`<section class="communityPage stack"><div class="communityHead"><div><small>TRISHAADAILY / PLAYLAND</small><h1>Community Chat</h1><p>Ngobrol bareng pemain Playland. Tetap santun dan jangan bagikan data pribadi.</p></div><span class="liveDot">● ONLINE</span></div>
 <style>
#communityFeed{overflow-x:hidden}
#communityFeed [data-msg]{touch-action:pan-y pinch-zoom;position:relative;transition:transform .21s cubic-bezier(.2,.85,.3,1.25)}
#communityFeed [data-msg].pulling{transition:none;user-select:none}
#communityFeed .pulling:before{content:"↩";position:absolute;left:-42px;top:calc(50% - 16px);width:32px;height:32px;border-radius:50%;background:#59586d;color:white;display:grid;place-items:center;font-size:21px;transition:scale .14s}
#communityFeed .pulling.ready:before{background:#a799fe;color:#211c44;scale:1.16}
#pinStrip:not([hidden]){display:flex;align-items:center;gap:10px;border-radius:10px;border-left:4px solid #ab96ff;background:#9982ff1c;padding:10px 14px;overflow-wrap:anywhere}
#pinStrip div{flex:1;min-width:0;max-height:8em;overflow:auto;white-space:pre-wrap}
#pinStrip button{padding:6px 9px;font-size:12px}
@media(prefers-reduced-motion:reduce){#communityFeed [data-msg]{transition:none}}
</style><aside id="pinStrip" hidden aria-live="polite"></aside>
 <div id="communityFeed"  class="communityFeed"><p class="muted">Memuat percakapan…</p></div>
 <form id="communityForm" class="communityComposer"><div id="replyBox" hidden></div><textarea name="body" rows="2" maxlength="400" placeholder="Tulis pesan untuk komunitas…" required></textarea><div class="line"><small>400 karakter · Gunakan akun TrishaaDaily yang sama</small><button>Kirim</button></div></form></section>`
 const feed=$('communityFeed'),form=$('communityForm')
 let last='',replyTo=null,messages=[],touch
 const quote=x=>`<blockquote><b>${esc(x.username)}</b><div>${esc(x.body.slice(0,120))}</div></blockquote>`
 function reply(row){
  const x=messages.find(m=>m.id===Number(row?.dataset.msg))
  replyTo=x?.id??null
  const box=$('replyBox');box.hidden=!x
  box.innerHTML=x?quote(x)+'<button type="button" aria-label="Batalkan balasan">×</button>':''
  if(x)form.elements.body.focus()
 }
 $('replyBox').onclick=e=>{if(e.target.closest('button'))reply(null)}
 const strip=$('pinStrip')
 let owner=false,client,pinBusy=false
 async function pinCall(op,data={}){
  if(!window.supabase||!window.SB_URL||!window.SB_ANON)return
  client??=window.supabase.createClient(window.SB_URL,window.SB_ANON)
  const {data:{session}}=await client.auth.getSession()
  if(!session)return
  const r=await pikoFetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'owner',op,...data})})
  if(!r.ok)throw Error('Gagal menyematkan. Periksa sesi owner dan pesan.')
  return r.json()
 }
 strip.onclick=feed.onclick=async e=>{
  const pinBtn=e.target.closest('[data-pin]')
  if(pinBtn&&owner&&!pinBusy){
   pinBusy=true
   try{if(!(await pinCall('pinChat',{id:Number(pinBtn.dataset.pin),set:!pinBtn.hasAttribute('data-unpin')}))?.ok)throw Error('Login ulang di Admin Game.');await load()}
   catch(err){notice(err.message)}finally{pinBusy=false}
   return
  }

  if(e.target.closest('[data-reply]'))reply(e.target.closest('[data-msg]'))
  const link=e.target.closest('[data-jump]')
  if(link){
   const el=$('msg'+link.dataset.jump)
   if(!el)return notice('Pesan lama berada di luar percakapan yang dimuat.')
   el.scrollIntoView({block:'center',behavior:'smooth'});el.animate([{opacity:.4},{opacity:1}],600)
  }
 }
 function finish(e,commit=false){
  if(!touch||e.pointerId!==touch.id)return
  const t=touch;touch=null
  t.row.classList.remove('pulling','ready');t.row.style.transform=''
  if(commit&&t.ready)reply(t.row)
 }
 feed.addEventListener('pointerdown',e=>{
  const row=e.target.closest('[data-msg]')
  if(touch||!row||!e.isPrimary||e.button!==0||e.target.closest('button,a,input'))return
  touch={id:e.pointerId,row,x:e.clientX,y:e.clientY}
 })
 feed.addEventListener('pointermove',e=>{
  const t=touch;if(!t||t.id!==e.pointerId)return
  const dx=e.clientX-t.x,dy=Math.abs(e.clientY-t.y)
  if(!t.drag){
   if(dy>8&&dy>dx||dx< -8)return finish(e)
   if(dx<8)return
   t.drag=true;t.row.setPointerCapture(e.pointerId);t.row.classList.add('pulling')
  }
  t.ready=dx>=60
  t.row.classList.toggle('ready',t.ready)
  t.row.style.transform='translateX('+Math.max(0,Math.min(88,dx>60?60+(dx-60)*.22:dx))+'px)'
 })
 window.addEventListener('pointerup',e=>finish(e,true))
 window.addEventListener('pointercancel',e=>finish(e))
 window.addEventListener('blur',()=>{if(touch)finish({pointerId:touch.id})})
 const render=(items,pin)=>{
  if(touch)return
  const banner=pin?`<div><strong>⚑ Disematkan · ${esc(pin.username)}</strong><br>${esc(pin.body)}</div>${items.some(x=>x.id===pin.id)?`<button data-jump="${pin.id}">Lihat</button>`:''}${owner?`<button data-pin="${pin.id}" data-unpin>Lepas</button>`:''}`:''
  if(strip.innerHTML!==banner)strip.innerHTML=banner
  strip.hidden=!pin
  messages=items
  const html=items.map(x=>`<article id="msg${x.id}" data-msg="${x.id}" class="communityMessage ${x.viewer===me.uid?'mine':''}">
   ${face(x.username,x.photo)}
   <div class="communityMessageBody"><div class="communityBy"><b>${esc(x.username)}</b>${titleChip(x.title)}${chips(x.roles||[])}<time>${new Date(x.created_at).toLocaleTimeString('id-ID',{hour:'2-digit',minute:'2-digit'})}</time></div>
   ${x.quote?`<button type="button" class="quoteLink" data-jump="${x.quote.id}">${quote(x.quote)}</button>`:x.reply_to?'<small>Pesan asal sudah dihapus</small>':''}
   <p>${esc(x.body)}</p><button class="replyBtn" data-reply>↩ Balas</button>${owner&&pin?.id!==x.id?`<button class="replyBtn" data-pin="${x.id}">Sematkan</button>`:''}</div></article>`).join('')
  if(html!==last){const near=feed.scrollHeight-feed.scrollTop-feed.clientHeight<100;feed.innerHTML=html||'<p class="muted">Belum ada pesan. Jadilah yang pertama menyapa!</p>';if(near)feed.scrollTop=feed.scrollHeight;last=html}
 }
 let seq=0,chatBusy=false
 const load=async()=>{const n=++seq;chatBusy=true;try{const r=await api('chatList');if(n===seq)render(r.items||[],r.pin)}catch(e){if(!last)feed.textContent=e.message}finally{if(n===seq)chatBusy=false}}
 await load()
 async function checkOwner(){try{if((await pinCall('pinCheck'))?.allowed){owner=true;await load()}}catch{}}
 if(window.supabase)checkOwner()
 else document.querySelector('script[src*="supabase-js"]')?.addEventListener('load',checkOwner,{once:true})
 form.onsubmit=e=>{e.preventDefault();task(async()=>{
  const body=form.elements.body.value.trim();if(!body)return
  await api('chatSend',{body,replyTo});reply(null);form.reset();await load();feed.scrollTop=feed.scrollHeight
 })}
 const refresh=()=>{if(!document.hidden&&!busy&&!chatBusy)load()}
 const poll=setInterval(refresh,6500+Math.random()*800)
 window.addEventListener('pagehide',()=>clearInterval(poll),{once:true})
}
async function showcasePage(){
 main.innerHTML=`<section class="communityPage stack"><div class="communityHead"><div><small>TRISHAADAILY / PLAYER COLLECTIONS</small><h1>Pameran Kartu</h1><p>Pajang sampai tiga kartu favoritmu. Pemain lain bisa memberi like dan favorit.</p></div><a class="muted" href="/profil?dari=piko#gameMeta">Atur kartu saya ↗</a></div><div id="showcaseFeed" class="showcaseFeed"><p class="muted">Memuat pameran…</p></div></section>`
 async function pinCall(op,data={}){
  if(!window.supabase||!window.SB_URL||!window.SB_ANON)return
  client??=window.supabase.createClient(window.SB_URL,window.SB_ANON)
  const {data:{session}}=await client.auth.getSession()
  if(!session)return
  const r=await pikoFetch('/api/piko',{method:'POST',headers:{'Content-Type':'application/json','x-td':'1',Authorization:'Bearer '+session.access_token},body:JSON.stringify({action:'owner',op,...data})})
  if(!r.ok)throw Error('Gagal menyematkan. Periksa sesi owner dan pesan.')
  return r.json()
 }
 let client,owner=false,offset=0,current=[]
 const pager=document.createElement('div')
 pager.className='galleryPager'
  const feed=$('showcaseFeed')
 const render=items=>{
  if(!items.length){feed.innerHTML='<div class="void">Belum ada pemain yang memajang kartu. Jadilah yang pertama!</div>';return}
  feed.innerHTML=items.map(player=>`<article class="showcasePlayer ${player.pinned?'featuredGallery':''}">
   ${player.pinned||owner?`<div class="pinLine">${player.pinned?'<b>◆ Disematkan</b>':''}${owner?`<button class="muted" data-feature="${player.viewer}">${player.pinned?'Lepas pin':'Sematkan'}</button>`:''}</div>`:''}
   <div class="showcaseOwner">${face(player.username,player.photo)}<div><b>${esc(player.username)}</b><div>${titleChip(player.title)}${chips(player.roles||[])}</div><small>Oshi · ${esc(player.oshi||'Belum diisi')}</small></div></div>
   <div class="showcaseCards">${player.cards.map(card=>`<div class="showcaseCard">${artCard(card)}<div class="showcaseReactions"><button data-react="like" data-owner="${player.viewer}" data-card="${card.id}" ${player.viewer===me.uid?'disabled':''} class="${card.liked?'picked':''}">♥ ${card.likes}</button><button data-react="favorite" data-owner="${player.viewer}" data-card="${card.id}" ${player.viewer===me.uid?'disabled':''} class="${card.favorited?'picked':''}">✦ ${card.favorites}</button></div></div>`).join('')}</div>
  </article>`).join('')
 }
 feed.after(pager)
 async function load(start=offset){
  const r=await api('showcaseList',{offset:start})
  if(start&&!r.items.length)return load(0)
  offset=start;current=r.items;render(current);watchPhotos()
  pager.innerHTML=`<button class="muted" data-step="-10" ${offset?'':'disabled'}>← Sebelumnya</button><span>Hal. ${offset/10+1}</span><button class="muted" data-step="10" ${r.more?'':'disabled'}>Berikutnya →</button>`
  pager.hidden=!offset&&!r.more
 }
 pager.onclick=e=>{const b=e.target.closest('[data-step]');if(b&&!b.disabled)task(async()=>{await load(offset+Number(b.dataset.step));feed.scrollIntoView({block:'start'})})}
 try{await load()}catch(e){feed.textContent=e.message}
 async function checkGallery(){try{if((await pinCall('pinCheck'))?.allowed){owner=true;render(current);watchPhotos()}}catch{}}
 if(window.supabase)checkGallery()
 else document.querySelector('script[src*="supabase-js"]')?.addEventListener('load',checkGallery,{once:true})
 feed.onclick=e=>{
 const card=e.target.closest('.showcaseCard .print')
 if(card){
  const dialog=document.createElement('dialog');dialog.className='galleryZoom'
  const close=document.createElement('button');close.textContent='Tutup'
  dialog.append(card.cloneNode(true),close);document.body.append(dialog)
  dialog.onclick=()=>dialog.close();dialog.onclose=()=>dialog.remove();dialog.showModal();return
 }
 const pin=e.target.closest('[data-feature]')
 if(pin&&owner)return task(async()=>{
  const p=current.find(x=>x.viewer===pin.dataset.feature)
  if(!p||!confirm(p.pinned?'Lepas pin pameran ini?':'Sematkan pameran '+p.username+' di urutan pertama dan ganti pin lama?'))return
  if(!(await pinCall('pinGallery',{viewer:p.viewer,set:!p.pinned}))?.ok)throw Error('Masuk kembali sebagai owner.')
  await load(0);feed.scrollIntoView({block:'start'})
 })
 const b=e.target.closest('[data-react]');if(!b||b.disabled)return;task(async()=>{
  await api('showcaseReact',{owner:b.dataset.owner,card:Number(b.dataset.card),reaction:b.dataset.react});await load()
 })}
}
async function cardNewsPage(){
 main.innerHTML=`<section class="communityPage stack"><div class="communityHead"><div><small>TRISHAADAILY / GLOBAL DROPS</small><h1>Kabar Kartu</h1><p>25 kartu langka terbaru dari seluruh pemain. Diperbarui otomatis.</p></div><span class="liveDot">GLOBAL FEED</span></div><div id="cardNewsFeed" class="cardNewsFeed"><p class="muted">Memuat kabar…</p></div></section>`
 const feed=$('cardNewsFeed')
 let latest=0,loading=false,again=false,ultra=false,iteration=0
 const tabs=document.createElement('div')
 tabs.className='batchBar';feed.before(tabs)
 tabs.innerHTML='<button aria-pressed="true">Semua</button><button aria-pressed="false">✦ Ultra</button>'
 tabs.onclick=e=>{
  if(e.target.tagName!=='BUTTON')return
  const next=e.target===tabs.lastElementChild
  if(ultra===next)return
  ultra=next;iteration++;latest=0;feed.textContent='Memuat kabar...'
  for(const b of tabs.children)b.setAttribute('aria-pressed',String(b===e.target))
  updateFeed()
 }
 async function updateFeed(){
 if(!feed.isConnected||document.hidden)return
 if(loading){again=true;return}
 loading=true
 const request=iteration
 try{
  const {items,unchanged}=await api('cardNews',{latest,ultra})
  if(request!==iteration)return
  if(unchanged)return
  feed.innerHTML=items.slice(0,25).map(x=>`<article class="cardNewsItem">
   <div class="cardNewsUser">${face(x.username,x.photo)}<div><b>${esc(x.username)}</b><div>${titleChip(x.title)}${chips(x.roles||[])}</div><small>${new Date(x.created_at).toLocaleString('id-ID')}</small></div><span class="band grade${x.rank}">${esc(ranks[x.rank]||'Kartu')}</span></div>
   <div class="cardNewsCard">${artCard({member:x.member,rank:x.rank,custom:x.custom})}<div><small>BERHASIL MENDAPATKAN</small><h2>${esc(x.custom?.name||personFor(x.member).name)}</h2><b>${esc(x.custom?.label||ranks[x.rank])}</b><p>${x.rank===9?'Ultra':x.rank===8?'SS':x.rank===7?'Ayo Senyumlah':x.rank===6?'Secret':'Kartu langka'} · OshiRoll</p></div></div>
  </article>`).join('')||'<div class="void">Belum ada kabar kartu langka. Semoga drop pertamamu segera muncul!</div>'
  latest=items[0]?.id||0;watchPhotos()
 }catch(e){if(!latest&&request===iteration)feed.textContent=e.message}finally{loading=false;if(again){again=false;setTimeout(updateFeed,request===iteration?3500:0)}}
 }
 let queued
 window.addEventListener('pikoTick',()=>{
  if(!queued&&!document.hidden)queued=setTimeout(()=>{queued=null;updateFeed()},3500+Math.random()*900)
 })
 document.addEventListener('visibilitychange',updateFeed)
 const tick=setInterval(updateFeed,16000+Math.random()*2000)
 window.addEventListener('pagehide',()=>clearInterval(tick),{once:true})
 await updateFeed()
}

let ayoRevision,ayoTimer
const festivalStart=Date.now()
function scheduleFestival(rev){
 if(rev==null||String(rev)==='0'||String(rev)===ayoRevision)return
 ayoRevision=String(rev)
 clearTimeout(ayoTimer)
 ayoTimer=setTimeout(async()=>{
  try{festivalNews((await api('ayoFeed')).winners)}
  catch{wakeNews()}
 },320+Math.random()*180)
}
const festivalSeen=new Set(),festivalQueue=[]
let showingFestival=false
function festivalNews(rows){
 for(const row of rows){
  if(!row.name||row.age>(Date.now()-festivalStart)/1000+15)continue
  const id=row.name+'|'+Date.parse(row.at)
  if(festivalSeen.has(id))continue
  festivalSeen.add(id)
  const key='ayoReward:'+id
  try{if(sessionStorage.getItem(key))continue;sessionStorage.setItem(key,'1')}catch{}
  festivalQueue.push(row.name)
 }
 if(showingFestival)return
 function next(){
  if(!festivalQueue.length){showingFestival=false;return}
  showingFestival=true
  if(document.hidden||document.querySelector('dialog[open],.tdJackpot,.tdBoostPop')){setTimeout(next,350);return}
  const el=document.createElement('aside')
  el.className='ayoNotice';el.setAttribute('role','status')
  el.innerHTML='<span aria-hidden="true">☀</span><div><small>AYO SENYUMLAH  /  KOLEKSI LENGKAP</small><strong></strong>berhasil mengklaim hadiah Collector!</div>'
  el.querySelector('strong').textContent='@'+festivalQueue.shift()
  document.body.append(el)
  setTimeout(()=>{el.remove();next()},6500)
 }
 next()
}
async function ayoPage(){
 const initial=await api('ayoStatus')
 const found=initial.found;let reward=initial.reward
 const got=new Set(found),total=ayoIds.length,left=total-got.size
 const ready=total>0&&left===0
 main.innerHTML=`<div class="line gamebar"><a href="/piko">← Playland</a><a href="/roll">OshiRoll ↗</a></div>
 <section class="ayoSky"><div><small>PIKO　 /　 EVENT KOLEKSI　 02</small>
 <h1>Ayo Senyumlah!</h1><p>Kumpulkan kartu berbeda lewat OshiRoll dan Brewek. Duplikat dihitung sekali.</p>
 <div class="ayoNumbers"><b>${got.size} / ${total}</b><span>${left?'Kurang '+left+' kartu':'Koleksi lengkap!'}</span></div>
 <progress value="${got.size}" max="${total}" aria-label="Progres koleksi"></progress></div>
 <div class="ayoFan" aria-hidden="true">${[0,Math.floor(total/2),total-1].map(i=>imageTag(ayoIds[i])).join('')}</div></section>
 <div class="filters" id="ayoTabs"><button data-tab="rewards">Hadiah</button><button data-tab="book">Indeks Ayo Senyumlah</button><button data-tab="missing">Belum punya (${left})</button></div>
 <section id="ayoPane"></section>`
 function show(tab){
  for(const b of $('ayoTabs').children){b.className=b.dataset.tab===tab?'picked':'muted';b.setAttribute('aria-pressed',String(b.dataset.tab===tab))}
  const pane=$('ayoPane')
  if(tab!=='rewards'){
   pane.innerHTML='<div class="plots catalog">'+ayoIds.filter(id=>tab==='book'||!got.has(id)).map(id=>`<div class="slot full">${got.has(id)?artCard({rank:7,member:id}):'<div class="unknown">?</div>'}<b>${fullName(id)}</b><small>${got.has(id)?'Terkumpul':'Belum ditemukan'}</small></div>`).join('')+'</div>'
   if(tab==='missing'&&!left)pane.textContent='Semua kartu sudah terkumpul!'
   return
  }
  pane.innerHTML=`<div class="ayoPrizes">
   <div><i>✦</i><small>TITLE EKSKLUSIF</small><b>Ayo Senyumlah Collector</b><p>Pilih di profil untuk memakainya.</p></div>
   <div><i>✺</i><small>ACHIEVEMENT · MYTHIC</small><b>Ayo Senyumlah</b><p>Terpajang di daftar pencapaianmu.</p></div>
   <div><i>★</i><small>TIKET SHOW</small><b>1 tiket pilihan</b><p>Tukar di Kios untuk show terjadwal atau live yang tersedia.</p></div>
  </div>
  <div class="ayoClaim">${reward?`<button type="button" disabled aria-disabled="true" class="ayoTaken">✓ Hadiah sudah diambil</button><a href="/profil?dari=piko#gameMeta">Buka profil ↗</a><a href="/bintang">${reward.used_at?'Tiket sudah dipakai':'Pilih show di Kios'} ↗</a>`:`<button id="claimAyo" ${ready?'':'disabled'}>${ready?'Klaim semua hadiah':'Kumpulkan '+left+' kartu lagi'}</button>`}</div>`
  if($('claimAyo'))$('claimAyo').onclick=()=>task(async()=>{
   const btn=$('claimAyo')
   if(btn.disabled)return
   btn.disabled=true
   btn.textContent='Memeriksa hadiah…'
   let result
   let failure
   try{result=await api('ayoClaim')}catch(e){failure=e}
   reward=result?.reward
   if(!reward){
    for(const delay of [0,900,2400]){
     if(delay)await new Promise(r=>setTimeout(r,delay))
     const state=await api('ayoStatus').catch(()=>null)
     if(state?.reward){reward=state.reward;break}
     if(failure?.status===400)break
    }
   }
   if(!reward){
    btn.disabled=false
    btn.textContent='Klaim semua hadiah'
    throw failure||Error('Klaim belum terkonfirmasi. Coba lagi sebentar.')
   }
   show('rewards')
   notice('Hadiah sudah diklaim! Title dan achievement ada di Profil. Tiket tersedia di Kios.')
   if(reward.claimed_at&&(!result?.already||result.recovered))festivalNews([{name:me.name,at:reward.claimed_at}])
   try{localStorage.setItem('td-ayo-sync',String(Date.now()))}catch{}
   wakeNews()
  })
 }
 $('ayoTabs').onclick=e=>{if(e.target.dataset.tab)show(e.target.dataset.tab)}
 show('rewards')
}


async function init(){
 try{
  me=await api('me')
  profileMeta=null
  if(me.u&&page==='piko')profileMeta=await api('profileMeta').catch(()=>null)
  if(page!=='piko'&&typeof window.dispatchEvent==='function'&&typeof CustomEvent==='function')window.dispatchEvent(new CustomEvent('td-account-updated'))
  $('out').hidden=!me.name
  const avatar=$('tdAvatar')
  if(avatar?.toggleAttribute){
   avatar.href=me.name?'/profil?dari=piko':'#account'
   avatar.title=me.name?'Profil @'+me.name:'Masuk'
   avatar.setAttribute('aria-label',avatar.title)
   avatar.toggleAttribute('data-user',!!me.name)
   avatar.removeAttribute('data-photo');avatar.style.backgroundImage=''
   avatar.querySelector('span').textContent=me.name?me.name[0].toUpperCase():''
   avatar.onclick=me.name?null:e=>{e.preventDefault();$('login')?.click();$('account')?.elements.username.focus()}
  }
  if(me.name&&!document.getElementById('pikoProfileLink')?.href&&$('out').insertAdjacentHTML)$('out').insertAdjacentHTML('beforebegin','<a id="pikoProfileLink" href="/profil?dari=piko">Profil</a>')
  if(!me.u)return gate()
  if(!localMode&&['roll','brewek','piko'].includes(page)){cfg=await api('config');catalogue()}
  applyData(me.u.games.studio,me.now);if(!localMode){trackEvent();if(document.head)startNews();setTimeout(pulse,7500+Math.random()*3500)}
  if(page==='rimba')return adventure()
 if(page==='leaderboard')return await board()
 if(page==='roll'){
  loadStops();if(location.hash==='#ayo-event'){location.replace('/ayo-senyumlah');return}else if(location.hash.startsWith('#index')){tab='album';catalog=true;book=location.hash==='#index-brewek'?'tear':'roll'}
  if(!me.u.games.studio||!s.indexes||time()-s.at>10000)await action({op:'resume'})
 }
  if(page==='roll'&&location.hash.includes('tasks'))tab='tasks'
  if(!localMode&&avatar)api('profile.get',{},'stream').then(v=>{
   if(v.username===me.name&&v.td_photo){
    avatar.style.backgroundImage='url("'+v.td_photo+'")';avatar.setAttribute('data-photo','')
    const label=avatar.querySelector('span');if(label)label.textContent=''
   }
  }).catch(()=>{})
  if(page==='piko')lobby()
  else if(page==='sela')await sela()
  else if(page==='bintang')await shop()
  else if(page==='chat')await communityChat()
  else if(page==='showcase')await showcasePage()
  else if(page==='cardnews')await cardNewsPage()
  else if(page==='ayo')await ayoPage()
  else {resumeUpdatedRoll();game();if(auto)spinLoop()}
 }catch(e){if(e.status===403&&e.message.startsWith('Akun streaming')){$('out').hidden=false;$('out').textContent='Keluar dari akun streaming'}main.innerHTML='<div class="box stack"><p>'+esc(e.message)+'</p><a href="/streaming">Ke Streaming</a><a href="'+location.pathname+'">Coba lagi</a></div>'}
}
$('out').onclick=()=>task(async()=>{await api('logout',{},'stream');location.reload()})
window.addEventListener('hashchange',()=>location.reload())
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
if(page==='admingame')task(adminGame);else task(init)



function resumeUpdatedRoll(){
 if(page!=='roll'||!window.TDUpdates)return
 try{
  const data=JSON.parse(sessionStorage.getItem('td:resume-spin'))
  sessionStorage.removeItem('td:resume-spin')
  if(data&&data.id===document.querySelector('script[data-release]')?.dataset.release&&Date.now()-data.at<90000&&data.name===me.name&&data.uid===me.uid&&tab==='draw'&&!document.hidden&&s.skill[3]&&!matchStop()&&!offers().some(o=>o.rank===9))auto=true
 }catch{}
}
if(window.TDUpdates){
 window.TDUpdates.blocked=()=>{
  if(busy||lock||waitingForReveal||page==='rimba'||settings&&page==='roll')return true
  const g=gameIds[page]&&s?.games?.[gameIds[page]]
  return !!(g&&!g.done&&ids.includes(g.member))||!!document.querySelector('#replyBox:not([hidden]),#envelope')
 }
 window.TDUpdates.commit=id=>{
  if(page==='roll'&&auto){
   try{sessionStorage.setItem('td:resume-spin',JSON.stringify({id,name:me.name,uid:me.uid,at:Date.now()}))}catch{return false}
   autoStop()
  }
  return true
 }
}
