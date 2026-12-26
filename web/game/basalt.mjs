export const roles=['Pendekar','Pemburu','Peramu'],weapons=['Golok','Tombak','Keris']
export const things=['Kayu','Bijih','Daun','Buah','Daging','Inti','Bekal','Jamu','Kunci']
export const forge=[
 ['Bekal buah',{3:2},6,1],['Sate rimba',{0:1,4:1},6,2],['Jamu pulih',{2:2},7,1],
 ['Kunci gerbang',{1:2,5:1},8,1],['Tombak',{0:3,1:1},'spear',1],['Keris',{1:3,5:2},'kris',1],
 ['Zirah sisik',{1:4,5:2},'armor',1],['Asah senjata',{0:1,1:3,5:2},'edge',1]]
export const altars=[[-37,46,'Resi Tanduk'],[48,69,'Ratu Kabut'],[0,112,'Maharaja Abu']]
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const dice=(x,z=0)=>{let n=Math.imul(x+119,1664525)^Math.imul(z+101,3812015801);n=Math.imul(n^(n>>>16),2246822519);return ((n^(n>>>13))>>>0)/4294967296}
export const height=(x,z)=>Math.sin(x*.096)*1.3+Math.sin(z*.095)*1.5+Math.sin((x-z)*.21)*.42+Math.sin((x+z)*.39)*.16
export const road=z=>2.8*Math.sin(z*.087)
export const area=(x,z)=>z>87?'Kaldera Sang Kala':x< -23?'Hutan Sungkai':x>26?'Pesisir Kabut':z< -25?'Padang Ilalang':'Lembah Sela'
export const maxHP=s=>100+(s.role===0?25:0)+s.vit*14
const marker=(x,z,k,t=0)=>({x,z,k,t,id:x+','+z+','+k})
const fixed=[marker(-3,2,'fire'),marker(3,4,'leaf'),marker(-2,6,'fruit'),marker(4,8,'ore'),marker(-4,9,'wood'),marker(2,11,'ore'),marker(4,14,'fruit'),marker(-5,13,'wood'),marker(-5,6,'leaf'),marker(-2,20,'foe',1),marker(4,25,'foe',0),marker(0,36,'fire'),marker(-32,34,'fire'),marker(42,56,'fire'),marker(0,98,'fire'),...altars.map(([x,z],i)=>marker(x,z,'gate',i))]
const pillars=[[1,19],[0,53],[3,91],...altars].flatMap(([x,z,name])=>[-1,1].map(dir=>[x+dir*(name?5.2:4.7),z,name?2.25:1.8]))
const walls=[...pillars,...[[-13,33],[15,39],[-30,65],[8,83],[0,133]].map(([x,z])=>[x,z,3.8])]
function solid(x,z){return walls.some(([u,v,r])=>Math.abs(x-u)<r&&Math.abs(z-v)<r)}
export function around(x,z,range){
 const out=fixed.filter(o=>Math.abs(x-o.x)<range&&Math.abs(z-o.z)<range)
 for(let i=Math.floor((x-range)/12);i<=Math.floor((x+range)/12);i++)for(let j=Math.floor((z-range)/12);j<=Math.floor((z+range)/12);j++){
  const a=i*12+2+Math.floor(8*dice(i,j)),b=j*12+2+Math.floor(8*dice(j+22,i)),h=dice(i+411,j-5)
  if(solid(a,b)||Math.hypot(a,b)<17||Math.abs(a-road(b))<2.6||fixed.some(o=>Math.hypot(o.x-a,o.z-b)<(o.k==='gate'?12:5)))continue
  out.push(marker(a,b,h<.24?'foe':h<.42?'fruit':h<.62?'ore':h<.78?'leaf':h<.97?'wood':'fire',Math.floor(dice(i-5,j)*3)))
 }
 return out
}
export const labels={leaf:'Petik daun',fruit:'Ambil buah',ore:'Tambang bijih',wood:'Kumpulkan kayu',fire:'Beristirahat',gate:'Buka segel',grave:'Pulihkan bara'}
export function focus(s){
 const a=around(s.x,s.z,4).filter(o=>o.k!=='foe'&&!(s.taken[o.id]>s.tick)&&!(o.k==='gate'&&s.boss[o.t]))
 if(s.grave)a.push(s.grave)
 return a.filter(o=>dist(s,o)<3.2).sort((a,b)=>dist(s,a)-dist(s,b))[0]
}
export function createGame(role){
 if(!Number.isInteger(role)||!roles[role])throw Error('Pilih asal.')
 const s={role,x:0,z:0,face:0,tick:0,vit:0,pow:0,wp:role,armor:0,edge:0,spear:+(role===1),kris:+(role===2),bag:[0,0,0,0,0,0,2,role===2?5:3,0],hp:100,sp:100,hunger:100,fire:{x:-3,z:2},taken:{},mobs:[],boss:[false,false,false],ash:0,level:1,kills:0,cd:0,roll:0,guard:0,stun:0,combo:0,chain:0,hit:0,note:'Cari api jingga, lalu susuri jalan ke utara.',until:60}
 s.hp=maxHP(s);return s
}
export function aim(s){return s.mobs.filter(o=>o.hp>0).sort((a,b)=>dist(s,a)-dist(s,b))[0]}
export const goal=s=>s.boss[0]&&s.boss[1]?2:s.boss[0]?1:0
export function threat(o,s){
 const d=Math.hypot(o.tx-s.x,o.tz-s.z)
 return o.style===1?d>=1.7&&d<5.6:o.style===2?Math.abs(o.tx-s.x)<1.2&&d<6||Math.abs(o.tz-s.z)<1.2&&d<6:d<(o.big?3.5:1.85)
}
function spawn(o){
 const big=o.k==='gate',hp=big?[220,275,450][o.t]:[32,50,62][o.t]
 return {...o,big,hp,max:hp,ox:o.x,oz:o.z,cd:big?22:7,wind:0,hit:0,style:0,round:0}
}
export function step(s,m,fx=()=>{}){
 if(!Array.isArray(m)||m.length!==4||m.some(n=>!Number.isInteger(n))||Math.abs(m[0])>100||Math.abs(m[1])>100||Math.abs(m[2])>315||m[3]<0||m[3]>29)throw Error('Input tidak valid.')
 const [x,z,a,k]=m,bag=s.bag,now=++s.tick
 const say=t=>{s.note=t;s.until=now+52}
 for(const f of ['roll','guard','cd','stun','hit','chain'])if(s[f]>0)s[f]--
 if(now%160===0){s.hunger=Math.max(0,s.hunger-2);if(!s.hunger)s.hp-=4}
 if(now%120===0)for(const id in s.taken)if(s.taken[id]<=now)delete s.taken[id]
 if(now%8===1){
  s.mobs=s.mobs.filter(o=>Math.hypot(s.x-o.ox,s.z-o.oz)<(o.big?29:23))
  for(const o of around(s.x,s.z,19))if(o.k==='foe'&&dist(s,o)<18&&!s.mobs.some(e=>e.id===o.id)&&!(s.taken[o.id]>now))s.mobs.push(spawn(o))
 }
 const enemy=aim(s)
 if(!s.stun){
  if(!s.roll){
   if(s.cd<=5||k===3)s.face=a/100
   if(k===3&&s.sp>=23){s.roll=8;s.sp-=23;s.guard=0;fx('roll')}
   else if(k===4&&s.sp>=14&&!s.guard){s.guard=6;s.sp-=14;fx('guard')}
  }
  const prevX=s.x,prevZ=s.z
  const speed=s.roll?.49:s.guard?.064:s.cd>5?.085:.193
  if(s.roll){s.x+=Math.sin(s.face)*speed;s.z+=Math.cos(s.face)*speed}
  else{const len=Math.max(100,Math.hypot(x,z));s.x+=x/len*speed;s.z+=z/len*speed}
  if(solid(s.x,prevZ))s.x=prevX
  if(solid(s.x,s.z))s.z=prevZ
  if((k===1||k===2)&&!s.cd&&!s.roll&&!s.guard){
   const heavy=k===2,reach=[2.9,4.3,2.35][s.wp],cost=heavy?31:[14,18,10][s.wp]
   if(s.sp>=cost){
    s.sp-=cost;s.cd=heavy?18:[10,13,7][s.wp];s.combo=s.chain?(s.combo+1)%3:0;s.chain=21
    if(enemy&&dist(s,enemy)<reach+.6)s.face=Math.atan2(enemy.x-s.x,enemy.z-s.z)
    fx(heavy?'heavy':'slash')
    for(const o of s.mobs){
     if(dist(o,s)>reach||Math.cos(s.face-Math.atan2(o.x-s.x,o.z-s.z))<-.12)continue
     const damage=Math.round(([17,16,12][s.wp]+s.pow*3+s.edge*4)*(heavy?2.1:s.combo===2?1.45:1)*(o.broken>0?1.65:1))
     o.hp-=damage;o.hit=4;fx('hit',o,damage)
     if(heavy&&!o.big){o.wind=0;o.cd=15}
     if(o.hp<=0){
      s.kills++;s.ash+=o.big?140:18;bag[5]++;bag[4]++
      if(o.big){s.boss[o.t]=true;s.ash+=o.t*30;say(altars[o.t][2]+' tumbang · Segel dipulihkan');fx('victory',o)}
      else{s.taken[o.id]=now+1500;say('+18 bara · 1 inti · 1 daging')}
     }
    }
    s.mobs=s.mobs.filter(o=>o.hp>0)
   }
  }
  if(k===5){
   const o=focus(s)
   if(!o)say('Dekati benda bercahaya.')
   else if(o.k==='fire'){
    if(enemy&&dist(enemy,s)<7)say('Musuh terlalu dekat.')
    else{s.fire={x:o.x,z:o.z};s.hp=maxHP(s);s.hunger=Math.max(s.hunger,55);s.sp=100;say('Api terikat · Titik kembali disimpan');fx('heal')}
   }else if(o.k==='grave'){s.ash+=s.grave.value;s.grave=null;say('Bara kembali.');fx('heal')}
   else if(o.k==='gate'){
    if(o.t===2&&(!s.boss[0]||!s.boss[1]))say('Kalahkan Resi Tanduk dan Ratu Kabut dulu.')
    else if(s.mobs.some(e=>e.big))say('Penjaga telah bangkit.')
    else if(!bag[8]&&!s['seal'+o.t])say('Tempa kunci di Tas · 2 bijih dan 1 inti.')
    else{
     if(!s['seal'+o.t])bag[8]--
     s['seal'+o.t]=true
     const b=spawn(o);b.z+=4;s.mobs.push(b);say(altars[o.t][2]+' bangkit');fx('roar')
    }
   }else{
    const i=['wood','ore','leaf','fruit'].indexOf(o.k)
    bag[i]+=2;s.taken[o.id]=now+1000;say('+2 '+things[i]);fx('take')
   }
  }
  if(k===6||k===7){
   const i=k===6?7:6
   if(bag[i]){bag[i]--;s.hp=Math.min(maxHP(s),s.hp+(i===7?s.role===2?80:55:12));if(i===6)s.hunger=Math.min(100,s.hunger+48);fx('heal');say(things[i]+' digunakan.')}
   else say('Persediaan habis. Buka Tas untuk meracik.')
  }
  if(k>=8&&k<=10){
   if(k===8||k===9&&s.spear||k===10&&s.kris){s.wp=k-8;say(weapons[s.wp]+' dipasang.')}
  }
  if(k>=11&&k<=12){
   if(dist(s,s.fire)>4)say('Kembali ke api terikat untuk naik tingkat.')
   else if(s.ash<s.level*25)say('Bara belum cukup.')
   else{s.ash-=25*s.level;s.level++;if(k===11){s.vit++;s.hp+=14}else s.pow++;say('Tingkat '+s.level);fx('heal')}
  }
  if(k===13&&!s.mobs.some(e=>dist(s,e)<9||e.big)){s.x=s.fire.x;s.z=s.fire.z+1;say('Kembali ke api.')}
  if(k>=20&&forge[k-20]){
   const [name,cost,item,n]=forge[k-20]
   if(typeof item==='string'&&s[item]>=(item==='edge'?4:1))say('Sudah maksimal.')
   else if(Object.keys(cost).some(i=>bag[i]<cost[i]))say('Bahan belum cukup.')
   else{for(const i in cost)bag[i]-=cost[i];if(typeof item==='number')bag[item]+=n;else s[item]+=n;say(name+' siap.');fx('take')}
  }
 }
 if(!s.roll&&!s.guard&&s.cd<5)s.sp=Math.min(100,s.sp+(s.hunger>0?1.65:.65))
 for(const o of s.mobs){
  const d=dist(o,s)
  if(o.hit)o.hit--
  if(o.broken>0){o.broken--;continue}
  if(o.cd>0)o.cd--
  if(o.wind){
   if(--o.wind===0){
    fx('impact',o)
    if(threat(o,s)&&!s.roll){
     if(s.guard){o.broken=25;s.sp=Math.min(100,s.sp+20);fx('parry');say('Tangkis sempurna · Serang balik!')}
     else{s.hp-=Math.max(2,(o.big?23+o.t*4:9+o.t*2)-s.armor*5);s.stun=3;s.hit=5;fx('hurt')}
    }
   }
  }else if(d<(o.big?5:2.1)&&!o.cd){
   o.tx=s.x;o.tz=s.z;o.style=o.big?(o.round++ + o.t)%3:0
   o.wind=o.big?(o.hp<o.max*.5?14:21):12;o.cd=o.wind+(o.big?18:24);fx('warn',o)
  }else if(d>(o.big?2.8:1.35)&&d<(o.big?26:10)){
   const speed=(o.big?.128:.101)/d;o.x+=(s.x-o.x)*speed;o.z+=(s.z-o.z)*speed
  }
 }
 if(s.hp<=0){
  if(s.ash)s.grave={...marker(s.x,s.z,'grave'),value:s.ash}
  s.ash=0;s.hp=maxHP(s);s.sp=100;s.hunger=Math.max(55,s.hunger);s.x=s.fire.x;s.z=s.fire.z+1;s.mobs=[];s.stun=0;say('Kembali ke api · Cari bara yang jatuh.');fx('death')
 }
}
export function journey(old,b,now){
 const prev=old?.saga===1
 if(b.saga!==1)throw Error('Versi berubah. Buka ulang /rimba.')
 const data={saga:1,rev:(old?.rev||0)+1,at:now,legacy:prev?old.legacy:old||null}
 if(!prev)return {data:{...data,state:createGame(b.role),credit:0},award:0}
 if(!Array.isArray(b.moves)||!b.moves.length||b.moves.length>160)throw Error('Paket gerak tidak valid.')
 data.credit=Math.min(12000,Math.max(0,now-old.at)+(old.credit||0))-50*b.moves.length
 if(data.credit< -2000)throw Error('Sinkronisasi terlalu cepat.')
 const s=data.state=structuredClone(old.state)
 for(const m of b.moves)step(s,m)
 const award=s.boss.reduce((v,k,i)=>v+(k&&!old.state.boss[i]?[5,8,12][i]:0),0)
 return {data,award}
}
