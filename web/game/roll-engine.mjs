import {roster,ids} from './collection.mjs'
// No client-provided timestamps, balances, prizes or card IDs in random draws.
export const ranks=['Common','Uncommon','Rare','Epic','Legendary','Mythic','Secret','Ayo Senyumlah','SS','Ultra']
export const prices=[60,250,900,4500,22000,115000,690000,2600000,5500000,25000000].map(v=>Math.ceil(v*1.25))
export const output=[1,5,15,55,200,760,2850,5200,8250,33000]
export const first=[4,18,74,390,1850,8600,51000,185000,390000,1100000]
export const tiers=['Silver','Gold','Nebula','Vortex','Proxy','Master','Eternal','Omnyx']
// Eternal I–III costs three times the corresponding Master I–III fee.
// Omnyx is a single, one-time ascension with a 500-billion-coin fee.
export const fees=[5,7.5,12,18,30,48,80,115,170,240,360,540,780,1080,1500,2100,2880,3960,6300,8640,11880].map(n=>n*1000000).concat(500000000000)
export const rankName=n=>n===22?'Omnyx':n?tiers[Math.floor((n-1)/3)]+' '+(1+(n-1)%3):'Belum berperingkat'
export const rankBonus=n=>Math.floor((n||0)/3)*10
export const skillCap=(s,i)=>i<2?5+Math.max(0,Math.floor(((s.ladder||0)-1)/3)):i===3?1:4+Number(s.ladder>=13)
export const needs={4:[[5,1]],7:[[5,2]],10:[[6,1],[5,2]],13:[[8,1],[6,1]],16:[[8,2],[6,2]],19:[[8,6],[6,6]]}
export function omnyxConsume(s){
 const official=s.owned.filter(o=>!o.custom&&ids.includes(o.member))
 const ultra=official.find(o=>o.rank===9)
 const ss=official.filter(o=>o.rank===8&&o.lv>=20).slice(0,2)
 return [ultra,...ss].filter(Boolean)
}
export function requirements(s,n){
 if(n===22){
  const official=s.owned.filter(o=>!o.custom&&ids.includes(o.member))
  const haveIndex=ids.filter(id=>(s.indexes?.roll?.[id]||s.index?.[id]||0)>0).length
  return [
   {label:'Kartu Ultra',count:1,have:official.filter(o=>o.rank===9).length},
   {label:'Kartu SS level 20',count:2,have:official.filter(o=>o.rank===8&&o.lv>=20).length},
   {label:'Indeks OshiRoll lengkap',count:ids.length,have:haveIndex}
  ]
 }
 return (needs[n]||[]).map(([k,count])=>({label:ranks[k],count,have:s.owned.filter(o=>!o.custom&&ids.includes(o.member)&&o.rank===k).length}))
}


export const skills=[
 ['Lucky Star','Naikkan peluang rarity tinggi secara bertahap.',[5000,25000,125000,625000,3125000,15000000,75000000,375000000,1875000000,9375000000,28125000000,84375000000]],
 ['Royalties','Tambah 15% penghasilan semua plot per level.',[5000,25000,125000,625000,3125000,15000000,75000000,375000000,1875000000,5625000000,16875000000,50625000000]],
 ['Ekspansi','Buka 1 plot tambahan per level.',[3500,18000,98000,480000,750000000]],
 ['Auto Roll','Sekali beli. Atur sendiri rarity yang menghentikan putaran.',[100000]],
 ['Multi Spin','Tambah satu kartu tiap spin, maksimal enam kartu di Proxy.',[15000,45000,135000,405000,500000000]]
]
export const quests=[
 ['placed',1,2,'Pasang kartu di plot'],
 ['earned',150,2,'Klaim 150 koin dari plot'],
 ['level',3,2,'Naikkan level kartu 3 kali'],
 ['guess',3,3,'Tebak 3 foto dengan benar'],
 ['puzzle',1,3,'Selesaikan satu puzzle'],
 ['tear',2,2,'Buka dua paket Brewek'],
 ['earned',6000,3,'Klaim total 6.000 koin'],
 ['level',12,3,'Naikkan level kartu 12 kali']
]
export const dayAt=ms=>new Date(ms+28800000).toISOString().slice(0,10)
export const weekAt=t=>{
 const d=new Date(dayAt(t)+'T00:00:00Z')
 d.setUTCDate(d.getUTCDate()-(d.getUTCDay()+6)%7)
 return d.toISOString().slice(0,10)
}
export const cleared=s=>quests.every(([k,n])=>(s.progress[k]||0)>=n)
const weekly=[
 ['spin',150,3500,'Lakukan 150 spin'],['bought',20,2500,'Beli 20 kartu'],
 ['guess',25,3000,'Tebak 25 gambar dengan benar'],['puzzle',10,4000,'Susun 10 puzzle'],
 ['tear',5,5000,'Buka 5 paket Brewek'],['level',30,5000,'Naikkan 30 level kartu']
]
function hourlyList(day,h){
 // Dua kelompok berselang-seling menjamin target jam berikutnya berbeda.
 const targets=[
 ['spin',12,'Lakukan {n} spin'],['guess',2,'Jawab {n} tebak gambar dengan benar'],
 ['bought',2,'Beli {n} kartu'],['puzzle',1,'Selesaikan {n} puzzle'],
 ['level',2,'Naikkan {n} level kartu'],['earned',1000,'Klaim {n} koin plot'],
 ['tear',1,'Buka {n} paket Brewek'],['placed',2,'Pasang kartu di plot {n} kali']
 ]
 let seed=Number(day.replaceAll('-',''))
 const rand=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(n*seed/4294967296)}
 for(let i=targets.length-1;i>0;i--){const j=rand(i+1);[targets[i],targets[j]]=[targets[j],targets[i]]}
 seed=(seed^Math.imul(h,2654435761))>>>0
 const pick=targets.slice((h%2)*4,(h%2)*4+4)
 pick.splice((Math.floor(h/2)+Number(day.slice(-2)))%4,1)
 return pick.map(([k,base,t])=>{const n=base+rand(base+1);return [k,n,k==='tear'?1200:400+100*rand(4),t.replace('{n}',n.toLocaleString('id-ID'))]})
}
function periods(s,t){
 const id=weekAt(t)
 if(s.weekly?.id!==id)s.weekly={id,list:weekly,progress:{},claimed:[]}
 const h=Math.floor(t/3600000)
 if(cleared(s)&&s.hourly?.id!==h)s.hourly={id:h,list:hourlyList(s.day,h),progress:{},claimed:[]}
}

export function create(now){
 return {ladder:0,at:now,cash:500,offer:null,lastRoll:0,serial:0,owned:[],slots:Array(8).fill(null),skill:[0,0,0,0,0],index:{},indexes:{roll:{},tear:{}},spins:0,day:dayAt(now),progress:{},claimed:[],games:{},stats:{},draws:0}
}
export function chances(luck,pack=false){
 luck=Math.min(luck,5)+Math.max(luck-5,0)*.08
 const w=[51999,28000,13000,5000,1500,400,82,24,7,0.6].map((n,i)=>n*(1+Math.max(0,i-1)*.035*luck))
 const total=w.reduce((a,b)=>a+b,0)
 const probs=w.map(n=>n/total)
 if(!pack)for(const k of [5,6,7,8]){probs[0]+=probs[k]*.2;probs[k]*=.8}
 return probs
}
export const cost=c=>Math.ceil(first[c.rank]*1.42**(c.lv-1))
export function baseRate(c){
 if(c.custom)return c.custom.income
 const meta=roster.find(m=>m.id===c.member)
 if(meta?.income!==undefined)return meta.income
 if(meta?.archive)return output[c.rank]
 return [2,5,12,30,100,750,2500,5200,8250,33000][c.rank]
}
export const cardPrice=c=>c.custom?Math.ceil(c.custom.price*1.25):(roster.find(o=>o.id===c.member)?.price??prices[c.rank])
export function boostAt(cfg,now){
 return cfg?.events?.find(e=>e.startms<=now&&now<e.endms)||{luck:1,income:1}
}
export function oddsFor(lv,cfg,now,pack=false){
 const personal=cfg?.personal
 const luck=Math.max(boostAt(cfg,now).luck,!pack&&personal?.startms<=now&&now<personal.endms?personal.luck:1)
 const basis=chances(lv,pack).map((p,i)=>p*(i<2?1:luck**(.35+(i-2)*.17)))
 const extra=(cfg?.cards||[]).filter(o=>o.weight&&o.active)
 const weights=basis.concat(extra.map(o=>o.weight/1000000*luck))
 const sum=weights.reduce((a,b)=>a+b,0)
 return {probs:weights.map(x=>x/sum),extra}
}
function elapsed(start,end,cfg){
 let ms=end-start
 for(const ev of cfg?.events||[])ms+=Math.max(0,Math.min(end,ev.endms)-Math.max(start,ev.startms))*(ev.income-1)
 return ms
}



export const rate=(s,c)=>Math.round(baseRate(c)*.85*(1+(c.lv-1)*.3)*(1+s.skill[1]*.15)*(1+rankBonus(s.ladder)/100)*100)/100
export const inSlot=(s,i)=>s.owned.find(c=>c.id===s.slots[i])
export const totalRate=s=>s.slots.reduce((n,id,i)=>n+(id?rate(s,inSlot(s,i)):0),0)
export const skillOpen=(s,k)=>k!==2||s.skill[1]>0
function check(v,t='Aksi tidak tersedia.'){if(!v)throw Error(t)}
export function update(original,now,cfg){
 const s=structuredClone(original)
 const t=Math.max(now,s.at)
 s.ladder??=0;s.stats??={};s.skill[3]??=0;s.skill[4]??=0;s.spins??=s.draws||0
 s.offers??=s.offer?[s.offer]:[]
 if(!s.index){
  s.index={}
  for(const card of s.owned)s.index[card.member]=(s.index[card.member]||0)+1
  const past=s.games.tear
  if(past?.done)s.index[past.member]=(s.index[past.member]||0)+1
 }
 if(!s.indexes){
  const legacy={...s.index},roll={},tear={}
  const add=(bucket,id)=>{
   if(!id||!(legacy[id]>0))return
   bucket[id]=(bucket[id]||0)+1
   if(!--legacy[id])delete legacy[id]
  }
  s.owned.forEach(c=>add(roll,c.member))
  const prev=s.games.tear
  if(prev?.done)(prev.pack||[prev.member]).forEach(id=>add(tear,id))
  s.indexes={roll,tear,legacy}
 }
 const end=Math.min(t,s.at+7200000)
 // milli-seconds × hundredths of a coin, keep the fractional part until claim.
 for(const id of s.slots)if(id){
  const c=s.owned.find(x=>x.id===id)
  c.bank=Math.min(8e15,c.bank+Math.round(rate(s,c)*100)*elapsed(Math.min(end,Math.max(s.at,c.since||0)),end,cfg))
 }
 s.at=t
 if(s.day!==dayAt(t)){s.day=dayAt(t);s.progress={};s.claimed=[];delete s.hourly}
 periods(s,t)
 return s
}
export const claimable=c=>Math.floor(c.bank/100000)
export const modes=[['Easy',10,1,3,18],['Medium',8,2,4,24],['Hard',6,3,5,32]]
export function act(original,m,now,random,ids,cfg){
 const s=update(original,now,cfg)
 const c=s.owned.find(o=>o.id===m.id),i=m.i
 const count=(k,n=1)=>{s.progress[k]=(s.progress[k]||0)+n;s.stats[k]=(s.stats[k]||0)+n
  for(const group of [s.weekly,s.hourly])if(group)group.progress[k]=(group.progress[k]||0)+n
 }
 const pay=n=>{check(s.cash>=n,'Koin belum cukup.');s.cash-=n}
 const slot=()=>check(Number.isInteger(i)&&i>=0&&i<s.slots.length)
 const shuffle=a=>{for(let j=a.length-1;j>0;j--){const k=random(j+1);[a[j],a[k]]=[a[k],a[j]]}return a}
 let award=0,msg='',frames=[]
 function finish(k,g,won){
  const d=g.level??0,[,target,stars]=modes[d]
  s.series??={}
  const prev=s.series[k]
  const run=won?(prev?.level===d?prev.run:0)+1:0
  s.series[k]={level:d,run:run%target}
  g.failed=!won;g.prize=run===target?stars:0
  award=g.prize
  if(won)count(k)
 }
 const pools=new Map()
 function pick(pack=false){
  const {probs,extra}=oddsFor(s.skill[0],pack?{events:cfg?.events}:cfg,s.at,pack)
  let x=random(10000000)/10000000,r=0
  while(r<probs.length-1&&x>=probs[r])x-=probs[r++]
  if(r>=ranks.length){const custom=extra[r-ranks.length];return {member:custom.id,custom,rank:custom.rank,lv:1}}
  if(!pools.has(r))pools.set(r,roster.filter(o=>ids.includes(o.id)&&(o.rank===r||o.rank===undefined)))
  const list=pools.get(r)
  check(list.length,'Rarity ini belum tersedia.')
  return {rank:r,member:list[random(list.length)].id,lv:1}
 }
 const index=(id,bucket)=>{const a=s.indexes[bucket];if(!a[id]&&ids.includes(id)){s.discoveryOrder??={};(s.discoveryOrder[bucket]??=[]).push(id)}a[id]=(a[id]||0)+1}
 switch(m.op){
 case 'resume':break
 case 'roll':{
  check(!m.auto||s.skill[3],'Beli Auto Roll dulu.')
  check(!s.lastRoll||s.at-s.lastRoll>=160,'Tunggu sebentar sebelum roll lagi.')
  const stop=m.auto?(m.stop??[3,4,5,6,7,8,9]):[]
  check(Array.isArray(stop)&&stop.length<=ranks.length&&stop.every(i=>Number.isInteger(i)&&ranks[i]))
  const economy=m.auto===true&&m.economy===true
  const rounds=m.auto?Math.min(economy?10:4,Math.max(1,Math.floor((s.at-s.lastRoll)/(economy?325:200)))):1
  for(let turn=0;turn<rounds;turn++){
   s.offers=Array.from({length:1+s.skill[4]},()=>pick())
   frames.push(s.offers)
   s.offer=s.offers[0];s.spins++;count('spin');s.draws+=s.offers.length
   if(s.offers.some(o=>o.rank===9||stop.includes(o.rank)))break
  }
  s.lastRoll=s.at;break}
 case 'buy':{
  const j=m.i??0,o=s.offers[j]
  check(Number.isInteger(j)&&j>=0&&o&&(o.custom||ids.includes(o.member)),'Roll kartu baru dulu.')
  check(s.owned.length<200,'Koleksi penuh. Lepas satu kartu dulu.')
  pay(cardPrice(o));index(o.member,'roll');count('bought')
  s.owned.push({...o,id:++s.serial,bank:0})
  s.offers.splice(j,1);s.offer=s.offers[0]||null;break}
 case 'place':{
  slot();check(c&&!s.slots.includes(c.id)&&!s.slots[i],'Pilih kartu cadangan dan plot kosong.')
  s.slots[i]=c.id;count('placed');msg='Kartu mulai menghasilkan koin.';break}
 case 'remove':
  slot();check(s.slots[i]);s.slots[i]=null;msg='Kartu kembali ke koleksi. Saldo kartu tetap tersimpan.';break
 case 'claim':{
  check(m.id===0||c)
  let amount=0
  for(const o of s.owned)if(!m.id||o.id===m.id){amount+=claimable(o);o.bank%=100000}
  check(amount>0,'Belum ada koin utuh untuk diklaim.')
  s.cash+=amount;count('earned',amount);msg='+'+amount.toLocaleString('id-ID')+' koin';break}
 case 'releaseMany':{
  check(Array.isArray(m.ids)&&m.ids.length>0&&m.ids.length<=s.owned.length&&m.ids.every(id=>Number.isSafeInteger(id)&&id>0),'Pilih kartu yang valid.')
  const take=new Set(m.ids),batch=s.owned.filter(o=>take.has(o.id))
  check(take.size===m.ids.length&&batch.length===take.size&&!s.slots.some(id=>take.has(id)),'Koleksi berubah atau kartu sedang dipasang. Tidak ada yang dilepas.')
  const payout=batch.reduce((n,o)=>n+Math.floor(cardPrice(o)*.4)+claimable(o),0)
  check(Number.isFinite(payout)&&payout>=0,'Nilai kartu tidak valid.')
  s.cash+=payout;s.owned=s.owned.filter(o=>!take.has(o.id))
  msg=batch.length+' kartu dilepas · +'+payout.toLocaleString('id-ID')+' koin';break}
 case 'release':
  check(c&&!s.slots.includes(c.id))
  s.cash+=Math.floor(cardPrice(c)*.4)+claimable(c)
  s.owned=s.owned.filter(o=>o.id!==c.id);msg='Kartu dilepas.';break
 case 'level':
  check(c&&c.lv<20,'Level maksimal 20.')
  pay(cost(c));c.lv++;count('level');msg='Level '+c.lv+' tercapai.';break
 case 'promote':{
  const n=s.ladder+1
  check(n<=fees.length&&m.target===n,'Cek ulang peringkat tujuan.')
  check(requirements(s,n).every(r=>r.have>=r.count),'Kartu syarat belum lengkap.')
  if(n===22){
   const consumed=omnyxConsume(s)
   check(consumed.length===3&&consumed[0].rank===9&&consumed.filter(o=>o.rank===8&&o.lv>=20).length===2,'Kartu pengorbanan Omnyx belum lengkap.')
   const removed=new Set(consumed.map(o=>o.id))
   s.owned=s.owned.filter(o=>!removed.has(o.id))
   s.slots=s.slots.map(id=>removed.has(id)?null:id)
  }
  pay(fees[n-1]);s.ladder=n;msg='Peringkat baru · '+rankName(n);break
 }
 case 'skill':
  check(Number.isInteger(i)&&i>=0&&i<skills.length&&s.skill[i]<skillCap(s,i),'Batas skill tercapai. Naik rank dulu.')
  check(Number.isInteger(i)&&skills[i]&&skillOpen(s,i))
  check(skills[i][2][s.skill[i]],'Level maksimal.');pay(skills[i][2][s.skill[i]]);s.skill[i]++
  if(i===2)s.slots.push(null)
  msg=skills[i][0]+' naik ke level '+s.skill[i];break
 case 'reward':{
  check(m.group==='weekly'||m.group==='hourly')
  const group=s[m.group]
  check(group&&group.id===m.period&&Number.isInteger(i)&&group.list[i]&&!group.claimed.includes(i),'Misi berubah atau sudah diklaim.')
  const [k,n,coins]=group.list[i]
  check(group.progress[k]>=n,'Misi belum selesai.')
  group.claimed.push(i);s.cash+=coins;msg='+'+coins.toLocaleString('id-ID')+' koin';break}
 case 'quest':{
  check(Number.isInteger(i)&&quests[i]&&m.day===s.day&&!s.claimed.includes(i),'Cek daftar misi hari ini.')
  const [k,n,a]=quests[i];check(s.progress[k]>=n,'Misi belum selesai.')
  s.claimed.push(i);award=a;break}
 case 'new':{
  const k=m.kind;check(['tear','puzzle','guess'].includes(k))
  const prev=s.games[k]
  check(!prev||prev.done||!ids.includes(prev.member),'Selesaikan ronde dulu.')
  const candidates=k==='guess'?ids.filter(id=>!roster.find(o=>o.id===id)?.noGuess):ids
  const list=shuffle(candidates.filter(id=>id!==prev?.member))
  const g=s.games[k]={member:list[0]||ids[0],started:s.at}
  if(k==='tear'){
   pay(10000)
   g.pack=Array.from({length:5},()=>pick(true).member);g.member=g.pack[0]
  }
  if(k!=='tear'){
   g.level=m.level??(m.n===4?1:0)
   check(Number.isInteger(g.level)&&modes[g.level])
   s.series??={}
   if(s.series[k]?.level!==g.level)s.series[k]={level:g.level,run:0}
  }
  if(k==='guess'){
   const label=id=>roster.find(o=>o.id===id).name.toLowerCase()
   const choices=new Map(shuffle(candidates.filter(id=>label(id)!==label(g.member))).map(id=>[label(id),id]))
   check(choices.size>0,'Minimal dua member.')
   g.options=shuffle([g.member,...[...choices.values()].slice(0,[3,5,7][g.level])])
  }
  if(k==='puzzle'){
   g.n=modes[g.level][3];g.limit=modes[g.level][4];g.turns=0;g.tiles=shuffle(Array.from({length:g.n*g.n},(_,j)=>j))
   if(g.tiles.every((x,j)=>x===j))g.tiles.reverse()
  }
  break}
 case 'answer':{
  const g=s.games.guess
  check(g&&!g.done&&g.options.includes(m.answer));g.done=true;g.answer=m.answer
  finish('guess',g,m.answer===g.member)
  break}
 case 'swap':{
  const g=s.games.puzzle
  check(g&&!g.done&&Array.isArray(m.moves)&&m.moves.length>0&&m.moves.length<=100)
  for(const [a,b] of m.moves){
   check(!g.done&&a!==b&&[a,b].every(v=>Number.isInteger(v)&&v>=0&&v<g.tiles.length))
   ;[g.tiles[a],g.tiles[b]]=[g.tiles[b],g.tiles[a]];g.turns++
   if(g.tiles.every((x,j)=>x===j)){g.done=true;finish('puzzle',g,true);break}
   if(g.turns>=g.limit){g.done=true;finish('puzzle',g,false);break}
  }
  break}
 case 'rip':{
  const g=s.games.tear;check(g&&!g.done&&Array.isArray(m.cuts)&&m.cuts.length===7)
  g.cuts=m.cuts.map((v,j)=>{check(Number.isInteger(v)&&v>=0&&v<=100);return Math.max(v,g.cuts?.[j]||0)})
  if(g.cuts.every(v=>v===100)){g.done=true;g.pack??=[g.member,...Array.from({length:4},()=>pick(true).member)];g.pack.forEach(id=>index(id,'tear'));count('tear')}
  break}
 default:throw Error('Aksi tidak dikenal.')
 }
 periods(s,s.at);return {state:s,msg,award,frames}
}
