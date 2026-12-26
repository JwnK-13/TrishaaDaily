// Pusaka Senja. One immutable world layout and one authoritative simulation.
export const heroes=[['Laras','Penjaga · +35 nyawa'],['Bayu','Pendekar · +5 serangan'],['Ayu','Peramu · ramuan ganda']]
export const buildings=[
 [29,34,'Pondokmu','Tidur'],[34,32,'Warung Ibu','Beli nasi · 5 keping'],[39,32,'Jamu Sari','Beli jamu · 9 keping'],
 [39,39,'Pandai besi','Beli besi · 6 keping'],[34,42,'Balai desa','Bicara dengan Lurah'],[43,35,'Pasar sore','Jual 2 kayu · 8 keping']]
export const people=[[32,36,'Ratri'],[38,35,'Pak Damar'],[42,39,'Sinta']]
export const recipes=[
 ['Nasi bakar',{daging:1,kayu:1},'nasi',2],
 ['Jamu merah',{daun:2},'jamu',1],
 ['Golok baja',{kayu:3,besi:2},'blade',1],
 ['Keris bara',{inti:4,besi:4,kayu:3},'blade',2],
 ['Tombak naga',{taring:1,inti:7,besi:5},'blade',3],
 ['Rompi rotan',{kayu:6,daun:3},'armor',1],
 ['Zirah lava',{inti:6,besi:4},'armor',2]]
export const story=[
 ['Pelita padam','Temui Lurah di Balai desa.'],
 ['Api pertama','Serahkan 3 kayu dan 2 daun ke Lurah.'],
 ['Bisik sungai','Buat golok baja dan kalahkan 3 monster. Kembali ke Lurah.'],
 ['Penjaga rawa','Kalahkan Baya di barat. Temui Lurah.'],
 ['Jantung Merapi','Kalahkan Kala di utara lalu kembali ke Balai desa.'],
 ['Fajar Laras','Pelita menyala lagi. Buru penjaga langka dan bantu warga.']]
export const lore=['Pelita desa padam sejak dua penjaga mengamuk. Bantu aku menyalakannya kembali.','Minyaknya cukup, tapi gerombolan hutan mengikuti aroma pelita.','Jejak mereka menuju sarang Baya di seberang sungai.','Baya bebas dari kutukannya. Kini bebaskan Kala di puncak.','Cahaya kembali ke Laras. Rumah ini selalu terbuka untukmu.']
export function hash(x,y=0){let n=Math.imul(x+9281,374761393)+Math.imul(y+349,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296}
export const gap=(a,b)=>Math.max(Math.abs(a.x-b.x),Math.abs(a.y-b.y))
export const river=y=>19+Math.round(Math.sin(y*.2)*2)
export const zone=(x,y)=>y<=13?'Puncak Bara':x<19?'Rawa Puspa':x>=47||y>45||y<24?'Hutan Kenari':'Desa Laras'
export const elevation=(x,y)=>y<16?Math.floor((17-y)/3):0
export function ground(x,y){
 if(x<1||x>62||y<1||y>62)return 'edge'
 if(Math.abs(x-river(y))<=1)return Math.abs(y-36)<=1||Math.abs(y-12)<=1?'bridge':'water'
 if(buildings.some(([a,b])=>Math.abs(x-a)<=1&&y<=b&&y>=b-2))return 'house'
 if(Math.abs(y-36)<=1||Math.abs(x-29)<=1||Math.abs(y-12)<=1||Math.abs(x-53)<=1||x>=31&&x<=44&&y>=30&&y<=43)return 'path'
 if(y<=13)return 'rock'
 if(x>=22&&x<=27&&y>=38&&y<=44)return 'rice'
 return 'grass'
}
export function entrance(i){
 const [x,y]=buildings[i]
 return [2,3,5].includes(i)?[x+2,y-1]:[x,y+1]
}
export const safeZone=(x,y)=>x>=22&&x<=46&&y>=25&&y<=46
export const tierName=s=>['E','D','C','B','A','S'][Math.min(5,Math.floor((s.lv-1)/3)+Number(!!s.bosses[5])+Number(!!s.bosses[6]))]
export function objectAt(x,y){
 const g=ground(x,y)
 if((y===36&&x===9)||x===29&&y===6)return '';if(!['grass','rock'].includes(g)||people.some(([a,b])=>a===x&&b===y))return ''
 if(x===26&&y===34||x===27&&y===33)return 'kayu'
 if(x===27&&y===35||x===25&&y===34)return 'daun'
 if(buildings.some(([a,b])=>Math.abs(x-a)<=2&&y>=b-3&&y<=b+1))return ''
 if(x===25&&y===35)return 'kayu'
 if(x===25&&y===33||x===26&&y===32)return 'besi'
 const h=hash(x,y)
 return h<(g==='rock'?.13:.055)?'besi':h<(g==='rock'?.15:x>46||x<17||y<24?.36:.23)?'kayu':h<.39?'daun':''
}

const species=[['Ayam',14,0],['Babi hutan',30,0],['Lumut',38,6],['Rangga',64,10],['Arang',86,13],['Baya',300,17],['Kala',620,24],['Garuda senja',820,28],['Naga embun',490,21],['Raja lumut',330,18]]
function enemy(x,y,k,id){
 const [name,hp,power]=species[k]
 return {id,x,y,k,name,hp,max:hp,power,homeX:x,homeY:y,cool:0,until:0}
}
export function eventOf(period){
 const a=Math.floor(hash(period,1)*3),spot=[[53,36],[10,12],[29,52]][Math.floor(hash(period,8)*3)]
 return {...enemy(...spot,a+7,80),area:zone(...spot)}
}
export function startWorld(hero,now){
 const beasts=[enemy(9,36,5,0),enemy(29,6,6,1),enemy(26,41,0,2),enemy(29,20,2,3),enemy(50,36,2,4)]
 for(let i=5;i<53;i++){
  const x=3+Math.floor(hash(i,57)*56),y=3+Math.floor(hash(i,38)*56)
  if(['house','water'].includes(ground(x,y))||objectAt(x,y)||safeZone(x,y)||beasts.some(m=>gap(m,{x,y})<(m.k>=5?10:5))||[[53,36],[10,12],[29,52]].some(([a,b])=>Math.max(Math.abs(x-a),Math.abs(y-b))<7))continue
  const k=zone(x,y)==='Desa Laras'?i%2:i%6===0?1:y<14?4:2+i%2
  beasts.push(enemy(x,y,k,i))
 }
 const period=Math.floor(now/1800000)
 beasts.push(eventOf(period))
 return {edition:2,face:4,stamina:100,focus:0,might:0,vigor:0,hero,period,beasts,x:29,y:36,room:-1,t:0,life:hero===0?135:100,hunger:100,bag:{kayu:0,besi:0,daun:0,daging:0,inti:0,taring:0,nasi:3,jamu:hero===2?4:2},cash:20,lv:1,xp:0,blade:0,armor:0,stage:0,side:null,done:{},down:{},kills:0,bosses:{},wait:0,stars:0,message:'Bekal siap. Temui Lurah di Balai desa.',msgAt:0}
}
export const maxlife=s=>(s.hero===0?135:100)+(s.lv-1)*9+(s.vigor||0)*12
const close=(s,a,d=1)=>a.findIndex(([x,y])=>gap(s,{x,y})<=d)
export function near(s){
 if(s.room>=0)return s.y>=8?['out','Keluar']:s.y<5?['shop',buildings[s.room][3]]:['walk','Dekati meja atau pintu']
 const j=buildings.findIndex(([x,y])=>Math.abs(s.x-x)<=2&&s.y>=y-3&&s.y<=y+1)
 if(j>=0)return ['door','Masuk '+buildings[j][2],j]
 const i=close(s,people)
 if(i>=0)return ['npc','Sapa '+people[i][2],i]
 let best
 for(let x=s.x-1;x<=s.x+1;x++)for(let y=s.y-1;y<=s.y+1;y++){
  const k=objectAt(x,y),id=x*100+y
  if(k&&!(s.down[id]>s.t)&&(!best||gap(s,{x,y})<gap(s,best)))best={k,x,y,id}
 }
 return best?['take',({kayu:'Tebang pohon',daun:'Petik daun',besi:'Tambang besi'})[best.k],best]:['walk','Dekati objek']
}
function open(x,y,s){
 if(s.room>=0)return x>=1&&x<=9&&y>=3&&y<=9&&!(y===3&&x>=3&&x<=7)
 if(['house','edge','water'].includes(ground(x,y)))return false
 return !['kayu','besi'].includes(objectAt(x,y))||s.down[x*100+y]>s.t
}
export function migrate(s){
 if(s.edition===2)return s
 const fresh=startWorld(s.hero,s.period*1800000)
 for(const m of fresh.beasts){
  const old=s.beasts.find(o=>o.id===m.id&&o.k===m.k)
  if(old){m.hp=old.hp;m.until=old.until}
 }
 Object.assign(s,{beasts:fresh.beasts,edition:2,face:4,stamina:100,focus:0,might:0,vigor:0})
 if(s.side&&s.side.i>=people.length)s.side.i=0
 if(!open(s.x,s.y,s)){s.x=29;s.y=36;s.room=-1}
 return s
}
export function step(s,cmd,period,fx=()=>{}){
 migrate(s)
 if(s.period!==period){s.period=period;s.beasts=s.beasts.filter(b=>b.id!==80);s.beasts.push(eventOf(period));fx('event',eventOf(period))}
 const say=m=>{s.message=m;s.msgAt=s.t}
 const gain=n=>{s.xp+=n;while(s.xp>=s.lv*36){s.xp-=s.lv*36;s.lv++;s.life=maxlife(s);fx('level')}}
 function award(n){s.stars+=n;fx('quest');return '  +'+n+' ★'}
 function trade(cost){
  if(Object.keys(cost).some(k=>s.bag[k]<cost[k])){say('Bahan belum cukup.');return false}
  for(const k in cost)s.bag[k]-=cost[k]
  return true
 }
 function chief(){
  const j=s.stage
  if(j===5){say(story[5][1]);return}
  if(j===1&&!trade({kayu:3,daun:2})||j===2&&(!s.blade||s.kills<3)||j===3&&!s.bosses[5]||j===4&&!s.bosses[6]){say(story[j][1]);return}
  s.stage++;gain(18);s.cash+=12;s.bag.jamu++;say(lore[j]+award(j<3?1:2))
 }
 function interact(){
  const [op,text,i]=near(s)
  if(op==='door'){s.room=i;s.x=5;s.y=7;fx('enter');say('Dekati meja di belakang. Keluar lewat sisi depan.')}
  else if(op==='out'){[s.x,s.y]=entrance(s.room);s.room=-1;fx('enter')}
  else if(op==='take'){
   s.down[i.id]=s.t+550;s.bag[i.k]++;gain(3);say('+1 '+i.k);fx('chop',i)
  }else if(op==='shop'){
   const j=s.room
   if(j===4)return chief()
   if(!j){s.life=maxlife(s);s.hunger=Math.max(40,s.hunger);say('Beristirahat di pondok.');fx('heal')}
   else if(j===5){if(trade({kayu:2})){s.cash+=8;say('+8 keping');fx('claim')}}
   else {const price=[0,5,9,6][j],k=['','nasi','jamu','besi'][j]
    if(s.cash<price)return say('Keping belum cukup.')
    s.cash-=price;s.bag[k]++;say('+1 '+k);fx('buy')}
  }else if(op==='npc'){
   const name=people[i][2]
   if(s.side){
    if(s.side.i!==i)return say('Selesaikan tugas dari '+people[s.side.i][2]+' dulu.')
    if(!trade({[s.side.k]:s.side.n}))return say(name+' menunggu '+s.side.n+' '+s.side.k)
    s.done[i]=s.period;s.side=null;gain(24);s.cash+=15;say(name+' berterima kasih. +15 keping.'+award(1))
   }else if(s.done[i]===s.period)say('Mampir lagi setelah pergantian event.')
   else{const k=['daun','kayu','daging','besi'][Math.floor(hash(s.period,i)*4)]
    s.side={i,k,n:k==='daging'?1:2};say(name+' membutuhkan '+s.side.n+' '+k+'. Bawa kembali ke sini.')}
  }else say(text)
 }
 s.t++
 if(s.t%50===0){if(s.hunger)s.hunger--;else s.life-=4;if(s.hunger>65)s.life=Math.min(maxlife(s),s.life+2)}
 if(s.wait)s.wait--
 s.stamina=Math.min(100,s.stamina+4)
 if(cmd==='power'||cmd==='vital'){
  if(s.might+s.vigor>=s.lv-1)return say('Naik level untuk membuka poin bakat.')
  if(cmd==='power')s.might++;else{s.vigor++;s.life+=12}
  say('Bakat meningkat!');fx('level')
 }else if(cmd==='dash'){
  if(s.stamina<35)say('Stamina belum cukup.')
  else{
   s.stamina-=35;s.dodge=s.t+2
   const [dx,dy]=dirs[s.face]
   for(let j=0;j<3;j++){if(!open(s.x+dx,s.y+dy,s))break;fx('dash',{x:s.x,y:s.y});s.x+=dx;s.y+=dy}
  }
 }else if(cmd.startsWith('m')){
  s.face=+cmd[1]
  const [a,b]=dirs[+cmd[1]],x=s.x+a,y=s.y+b
  if(open(x,y,s)){s.x=x;s.y=y}
  else if(a&&b&&open(x,s.y,s))s.x=x
  else if(a&&b&&open(s.x,y,s))s.y=y
 }else if(cmd==='use')interact()
 else if(cmd==='home'&&s.t>=(s.returnAt||0)){s.room=-1;s.x=29;s.y=36;s.returnAt=s.t+150;fx('enter')}
 else if(cmd==='food'||cmd==='pot'){
  const k=cmd==='food'?'nasi':'jamu'
  if(trade({[k]:1})){s.hunger=Math.min(100,s.hunger+(k==='nasi'?45:0));s.life=Math.min(maxlife(s),s.life+(k==='nasi'?14:s.hero===2?100:56));fx('heal');say('Memakai '+k)}
 }else if(cmd[0]==='c'){
  const [name,cost,k,n]=recipes[+cmd[1]]
  if((k==='blade'||k==='armor')&&s[k]>=n)say('Sudah memakai peralatan setara atau lebih baik.')
  else if(trade(cost)){if(k in s.bag)s.bag[k]+=n;else s[k]=n;fx('craft');say(name+' siap.')}
 }
 if(s.room===-1){
  if((cmd==='hit'||cmd==='burst')&&!s.wait&&(cmd!=='burst'||s.focus>=100)){
   const burst=cmd==='burst'
   if(burst){s.focus=0;fx('burst')}
   s.wait=2
   const mob=s.beasts.filter(b=>b.hp>0&&gap(b,s)<=(burst?5:s.blade===3?3:2)).sort((a,b)=>gap(a,s)-gap(b,s)||b.k-a.k)[0]
   const damage=(10+s.lv*2+3*s.might+[0,9,22,39][s.blade]+(s.hero===1?5:0))*(burst?4:1)
   if(mob){
    const dx=mob.x-s.x,dy=mob.y-s.y
    s.face=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+11)%8
    if(!burst)s.focus=Math.min(100,s.focus+20)
   }
   fx('slash',mob,mob?damage:0)
   if(mob){
    mob.hp-=damage;mob.red=s.t+1
    if(mob.hp<=0){
     const k=mob.k;mob.until=s.t+(k<5?325:1600)
     gain(k<2?6:k<5?16:85)
     if(k<2){s.bag.daging++;say('+1 daging')}
     else{s.kills++;s.bag.inti++;s.cash+=4;say('+1 inti · +4 keping')}
     if(k>=5){
      s.bosses[k]=1;s.bag.taring++;s.cash+=50
      const reward=[5,9,16,12,10][k-5]
      say(mob.name+' tumbang! +1 taring · +50 keping'+award(reward));fx('boss',mob)
     }else fx('kill',mob)
    }
   }
  }
  for(const b of s.beasts){
   if(b.hp<=0){if(s.t>=b.until&&b.id!==80){Object.assign(b,enemy(b.homeX,b.homeY,b.k,b.id));b.wind=0}continue}
   const d=gap(b,s)
   if(d>11)continue
   if(b.power&&safeZone(s.x,s.y)){b.wind=0;continue}
   if(b.cool)b.cool--
   if(b.wind){
    b.wind--
    if(!b.wind){fx('boss',b);if(gap(s,b.target)<=2&&!(s.dodge>=s.t)){s.life-=Math.max(2,b.power*2-s.armor*6);fx('hurt')}}
    continue
   }
   if(b.k>=5&&d<=5&&!b.cool){b.wind=6;b.target={x:s.x,y:s.y};b.cool=14;fx('roar',b);continue}
   if(b.power&&d<=1&&!b.cool&&!(s.dodge>=s.t)){s.life-=Math.max(1,b.power-4*s.armor);b.cool=7;fx('hurt',b)}
   if(s.t%(b.power?4:12)!==b.id%(b.power?4:12))continue
   const chase=b.power&&d<=6
   const [dx,dy]=chase?[Math.sign(s.x-b.x),Math.sign(s.y-b.y)]:dirs[Math.floor(hash(s.t,b.id)*8)]
   const x=b.x+dx,y=b.y+dy
   if(open(x,y,s)&&!(b.power&&safeZone(x,y))&&!s.beasts.some(o=>o.hp>0&&o.x===x&&o.y===y)&&gap({x,y},{x:b.homeX,y:b.homeY})<(b.k>=5?4:6)&&gap({x,y},s)>0){b.x=x;b.y=y}
  }
 }
 if(s.life<=0){s.room=-1;s.x=29;s.y=36;s.life=maxlife(s);s.hunger=65;s.cash=Math.floor(s.cash*.9);say('Kembali ke pondok. Kehilangan 10% keping.');fx('hurt')}
}
export const dirs=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]
export function journey(old,b,now){
 const period=Math.floor(now/1800000)
 if(!old){
  if(!Number.isInteger(b.hero)||!heroes[b.hero])throw Error('Pilih karakter.')
  return {data:{state:startWorld(b.hero,now),rev:1,at:now,credit:0},award:0}
 }
 const moves=b.moves
 if(!Array.isArray(moves)||!moves.length||moves.length>50||moves.some(x=>typeof x!=='string'||!/^(m[0-7]|c[0-6]|hit|power|vital|dash|burst|use|pot|food|home|idle)$/.test(x)))throw Error('Langkah tidak dikenal.')
 const budget=Math.min(13000,Math.max(0,now-old.at)+(old.credit||0))-moves.length*200
 if(budget< -1800)throw Error('Sinkronisasi terlalu cepat. Coba lagi.')
 const s=structuredClone(old.state),before=s.stars
 for(const move of moves)step(s,move,period)
 return {data:{state:s,rev:old.rev+1,at:now,credit:budget},award:s.stars-before}
}

