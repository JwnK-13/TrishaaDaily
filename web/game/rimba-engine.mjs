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
 ['Zirah lava',{inti:6,besi:4},'armor',2],
 ['Lontong daun',{daun:3,kayu:1},'nasi',1],
 ['Kunci candi',{besi:2,kayu:2,inti:1},'key',1],
 ['Jubah penjaga',{taring:2,besi:8,inti:10},'armor',3]]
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
// Regions beyond Laras are generated from their signed coordinates.
// Each contains two through roads, a shelter, a garden and a sanctuary.
export const outer=(x,y)=>x<0||y<0||x>63||y>63
export const tileID=(x,y)=>outer(x,y)?x+','+y:x*100+y
const names=['Savana Lontar','Hutan Kabut','Karang Hitam','Telaga Nilam']
export function region(x,y){
 const a=Math.floor(x/32),b=Math.floor(y/32)
 const u=a*32,v=b*32,t=Math.floor(hash(a*17,b*11)*4)
 const flip=a===b?0:Math.floor(hash(b+4,a+7)*4),dx=flip&1?24:8,dy=flip&2?24:8
 return {u,v,t,name:names[t],fire:[u+dx,v+dy],ruin:[u+32-dx,v+32-dy],id:a+':'+b}
}
function wildGround(x,y){
 const {u,v,t}=region(x,y),i=x-u,j=y-v
 if((i%8===0||j%8===0)&&hash(Math.floor(x/8),Math.floor(y/8))>.4)return 'path'
 if(i%8&&j%8&&(i-13)**2+(j-20)**2<([6,9,4,14][t]))return 'water'
 return ['meadow','grove','rock','jade'][t]
}
function wildItem(x,y){
 const {u,v,t,fire,ruin}=region(x,y),i=x-u,j=y-v
 if(radius(x,y,...ruin)<4||radius(x,y,...fire)<2)return ''
 if(i===10&&j===9)return 'daun'
 if(i===11&&j===9)return 'kayu'
 if(i===12&&j===9)return 'besi'
 if(i%8===0||j%8===0||wildGround(x,y)==='water')return ''
 const h=hash(x,y)
 return h<.085?'daun':h<(t===2?.26:.14)?'besi':h<[.21,.52,.29,.34][t]?'kayu':''
}
function explore(s){
 const r=region(s.x,s.y)
 if(s.walkedAt===s.x+','+s.y)return
 s.walkedAt=s.x+','+s.y
 s.beasts=s.beasts.filter(b=>!b.wild||radius(s.x,s.y,b.homeX,b.homeY)<37)
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
  const x=r.u+32*i,y=r.v+32*j
  for(const [dx,dy,k] of [[8,16,0],[24,8,1],[16,16,2+r.t%3],[8,24,3],[16,24,4]]){
   const a=x+dx,b=y+dy,id=tileID(a,b)
   if(!outer(a,b)||safeZone(a,b)||radius(a,b,...region(a,b).ruin)<5||radius(s.x,s.y,a,b)>17||s.beasts.some(m=>m.wild===id)||s.down[id]>s.t)continue
   s.beasts.push({...enemy(a,b,k<2?k:2+(region(a,b).t+dy/8)%3,100+Math.floor(hash(a,b)*100000)),wild:id})
  }
 }
}


export const zone=(x,y)=>outer(x,y)?region(x,y).name:x>=30&&x<=44&&y>=14&&y<=24?'Hutan Damar':y<=13?'Puncak Bara':x<19?'Rawa Puspa':x>=47||y>45||y<24?'Hutan Kenari':'Desa Laras'
export const elevation=(x,y)=>y<16?Math.min(5,Math.floor((17-y)/3)):0
export function ground(x,y){
 if(outer(x,y))return wildGround(x,y)
 if(x===0||y===0||x===63||y===63)return 'path'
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
export const camps=[[34,19,'Damar'],[31,37,'Laras'],[14,34,'Puspa'],[26,12,'Bara']]
export const altars=[[9,36,'Baya',5,3],[29,6,'Kala',6,4],[53,48,'Garuda Senja',7,5]]
export const stones=[[31,21,'Embun'],[38,21,'Daun'],[35,24,'Surya']]
const sites=[...camps,...altars,...stones]
const radius=(x,y,u,v)=>Math.max(Math.abs(x-u),Math.abs(y-v))
export const safeZone=(x,y)=>outer(x,y)?radius(x,y,...region(x,y).fire)<=3:x>=22&&x<=46&&y>=25&&y<=46||x>=29&&x<=43&&y>=14&&y<=26||camps.some(([a,b])=>radius(x,y,a,b)<=2)
export function objective(s){
 if(s.room<0&&outer(s.x,s.y)){
  const r=region(s.x,s.y),boss=s.beasts.find(b=>b.seal&&b.hp>0)
  if(boss)return [boss.name,'Hindari area merah, tangkis lalu balas.',r.ruin]
  if(s.down['seal'+r.id]>s.t)return ['Candi pulih','Cari candi di wilayah lain atau istirahat.',r.fire]
  if(!s.key)return ['Ekspedisi','Tempa kunci di tas · 2 kayu, 2 besi, 1 inti.',r.fire]
  return ['Candi sunyi','Gunakan kunci di candi untuk memanggil penjaga.',r.ruin]
 }
 if(s.trace<3)return ['Jejak pelita', 'Sentuh batu Embun → Daun → Surya',stones[s.trace]]
 if(s.stage===1&&(s.bag.kayu<3||s.bag.daun<2))return ['Api pertama','Kayu '+Math.min(3,s.bag.kayu)+'/3 · Daun '+Math.min(2,s.bag.daun)+'/2',[26,34]]
 if(s.stage===2&&(!s.blade||s.kills<3))return ['Bisik sungai',s.blade?'Buru monster '+s.kills+'/3':'Tempa golok di Tas',s.blade?[50,36]:[25,33]]
 if(s.stage>=3&&s.stage<=5&&!s.bosses[s.stage+2]){
  const a=altars[s.stage-3]
  return ['Segel '+a[2],s.beasts.some(b=>b.k===a[3]&&b.hp>0)?'Kalahkan '+a[2]:'Aktifkan altar '+a[2],a]
 }
 return [story[s.stage][0],story[s.stage][1],entrance(4)]
}
export const tierName=s=>['E','D','C','B','A','S'][Math.min(5,Math.floor((s.lv-1)/3)+Number(!!s.bosses[5])+Number(!!s.bosses[6]))]
export function objectAt(x,y){
 if(outer(x,y))return wildItem(x,y)
 const g=ground(x,y)
 if(sites.some(([u,v])=>radius(x,y,u,v)<=1)||x===35&&y>=19&&y<=29||x===53&&y===48||x===50&&y===36||x===48&&y===29||x===50&&y===41)return ''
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

export function startWorld(hero,now){
 const beasts=[enemy(26,41,0,2),enemy(50,36,2,3),enemy(48,29,2,4),enemy(50,41,3,5)]
 for(let i=6;i<72;i++){
  const x=4+Math.floor(hash(i,57)*55),y=4+Math.floor(hash(i,38)*55)
  if(['house','water'].includes(ground(x,y))||objectAt(x,y)||safeZone(x,y)||beasts.some(m=>gap(m,{x,y})<6)||altars.some(([u,v])=>radius(u,v,x,y)<9)||camps.some(([u,v])=>radius(u,v,x,y)<6))continue
  beasts.push(enemy(x,y,i%4===0?1:y<14?4:2+i%2,i))
 }
 const period=Math.floor(now/1800000)
 return {edition:3,trace:0,rest:0,weaponBag:[0],face:4,stamina:100,focus:0,might:0,vigor:0,hero,period,beasts,x:35,y:20,room:-1,t:0,life:hero===0?135:100,hunger:100,bag:{kayu:0,besi:0,daun:0,daging:0,inti:0,taring:0,nasi:3,jamu:hero===2?4:2},cash:20,lv:1,xp:0,blade:0,armor:0,stage:0,side:null,done:{},down:{},kills:0,bosses:{},wait:0,stars:0,message:'Hutan Damar · Ikuti panah emas ke batu Embun.',msgAt:0}
}
export const maxlife=s=>(s.hero===0?135:100)+(s.lv-1)*9+(s.vigor||0)*12
const close=(s,a,d=1)=>a.findIndex(([x,y])=>gap(s,{x,y})<=d)
export function near(s){
 if(s.room>=0)return s.y>=8?['out','Keluar']:s.y<5?['shop',buildings[s.room][3]]:['walk','Dekati meja atau pintu']
 if(s.lost&&gap(s,s.lost)<=1)return ['recover','Ambil keping']
 if(outer(s.x,s.y)){
  const r=region(s.x,s.y)
  if(radius(s.x,s.y,...r.fire)<=1)return ['shelter','Singgah di pondok',r]
  if(radius(s.x,s.y,...r.ruin)<=1)return ['ruin','Periksa candi',r]
 }
 const camp=close(s,camps)
 if(camp>=0)return ['camp','Istirahat',camp]
 const stone=close(s,stones)
 if(stone>=0&&s.trace<3)return ['stone','Sentuh '+stones[stone][2],stone]
 const altar=close(s,altars)
 if(altar>=0)return ['altar','Altar '+altars[altar][2],altar]
 const j=buildings.findIndex(([x,y])=>Math.abs(s.x-x)<=2&&s.y>=y-3&&s.y<=y+1)
 if(j>=0)return ['door','Masuk '+buildings[j][2],j]
 const i=close(s,people)
 if(i>=0)return ['npc','Sapa '+people[i][2],i]
 let best
 for(let x=s.x-1;x<=s.x+1;x++)for(let y=s.y-1;y<=s.y+1;y++){
  const k=objectAt(x,y),id=tileID(x,y)
  if(k&&!(s.down[id]>s.t)&&(!best||gap(s,{x,y})<gap(s,best)))best={k,x,y,id}
 }
 return best?['take',({kayu:'Tebang pohon',daun:'Petik daun',besi:'Tambang besi'})[best.k],best]:['walk','Dekati objek']
}
function open(x,y,s){
 if(s.room>=0)return x>=1&&x<=9&&y>=3&&y<=9&&!(y===3&&x>=3&&x<=7)
 if(['house','edge','water'].includes(ground(x,y)))return false
 return !['kayu','besi'].includes(objectAt(x,y))||s.down[tileID(x,y)]>s.t
}
export function migrate(s){
 if(s.edition===3)return s
 const fresh=startWorld(s.hero,s.period*1800000)
 Object.assign(s,{edition:3,beasts:fresh.beasts,face:s.face??4,stamina:s.stamina??100,focus:s.focus??0,might:s.might||0,vigor:s.vigor||0,weaponBag:[...new Set([0,s.blade])],trace:s.stage?3:0,rest:s.stage?1:0})
 if(!s.stage){s.x=35;s.y=20;s.room=-1;s.message=fresh.message;s.msgAt=s.t}
 if(s.side&&s.side.i>=people.length)s.side.i=0
 if(!open(s.x,s.y,s)){s.x=29;s.y=36;s.room=-1}
 return s
}
export function inStrike(s,b){
 const dx=Math.abs(s.x-b.target.x),dy=Math.abs(s.y-b.target.y)
 if(b.pattern==='cross')return Math.min(dx,dy)===0&&Math.max(dx,dy)<=4
 if(b.pattern==='ring')return Math.max(dx,dy)>=2&&Math.max(dx,dy)<=3
 return Math.max(dx,dy)<=(b.k>=5?2:1)
}
export function step(s,cmd,period,fx=()=>{}){
 migrate(s)
 s.period=period
 if(s.t%64===0)for(const k in s.down)if(s.down[k]<=s.t)delete s.down[k]
 if(s.room<0&&outer(s.x,s.y))explore(s)
 else if(s.room>=0||radius(s.x,s.y,32,32)<16){s.walkedAt=null;s.beasts=s.beasts.filter(b=>!b.wild)}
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
  if(s.room<0&&outer(s.x,s.y)){
  const r=region(s.x,s.y),boss=s.beasts.find(b=>b.seal&&b.hp>0)
  if(boss)return [boss.name,'Hindari area merah, tangkis lalu balas.',r.ruin]
  if(s.down['seal'+r.id]>s.t)return ['Candi pulih','Cari candi di wilayah lain atau istirahat.',r.fire]
  if(!s.key)return ['Ekspedisi','Tempa kunci di tas · 2 kayu, 2 besi, 1 inti.',r.fire]
  return ['Candi sunyi','Gunakan kunci di candi untuk memanggil penjaga.',r.ruin]
 }
 if(s.trace<3)return say('Bangunkan tiga batu di Hutan Damar dulu.')
  if(j===5){say(story[5][1]);return}
  if(j===1&&!trade({kayu:3,daun:2})||j===2&&(!s.blade||s.kills<3)||j===3&&!s.bosses[5]||j===4&&!s.bosses[6]){say(story[j][1]);return}
  s.stage++;gain(18);s.cash+=12;s.bag.jamu++;say(lore[j]+award(j<3?1:2))
 }
 function interact(){
  const [op,text,i]=near(s)
  if(op==='recover'){s.cash+=s.lost.value;say('Kembali +'+s.lost.value+' keping');s.lost=null;fx('claim')}
  else if(op==='shelter'){
   s.post=i.fire;s.life=maxlife(s);s.stamina=100;s.hunger=Math.max(50,s.hunger)
   say('Pondok '+i.name+' · Titik kembali tersimpan.');fx('heal')
  }else if(op==='ruin'){
   if(s.down['seal'+i.id]>s.t)return say('Candi sedang beristirahat.')
   if(s.beasts.some(b=>b.k>=5))return say('Kalahkan penjaga dulu.')
   if(!s.key)return say('Buat Kunci candi di Tas. Bersiap untuk bertarung.')
   s.key--;const b=enemy(i.ruin[0]+1,i.ruin[1],8+i.t%2,92)
   b.cool=9;b.seal=i.id;s.beasts.push(b);fx('roar',b);say(b.name+' bangkit!')
  }else if(op==='camp'){
   s.post=null
   s.rest=i;s.life=maxlife(s);s.stamina=100;s.hunger=Math.max(35,s.hunger)
   say('Api '+camps[i][2]+' · Titik kembali disimpan.');fx('heal')
  }else if(op==='stone'){
   s.trace=i===s.trace?s.trace+1:i===0?1:0
   if(s.trace===3){s.bag.daun+=2;s.bag.jamu++;gain(15);say('Pelita bangkit! +2 daun dan 1 jamu. Temui Lurah.');fx('level')}
   else{say('Urutan '+s.trace+'/3 · Cari '+stones[s.trace][2]);fx('claim')}
  }else if(op==='altar'){
   const [x,y,name,k,required]=altars[i]
   if(s.bosses[k])return say('Penjaga telah dibebaskan.')
   if(s.stage<required)return say('Segel masih terkunci. Ikuti misi dulu.')
   if(s.beasts.some(b=>b.k>=5))return say('Pertarungan masih berlangsung.')
   const b=enemy(x,y,k,90+i);b.cool=9
   s.beasts.push(b);say(name+' terbangun. Jauhi tanda merah!');fx('roar',b)
  }else if(op==='door'){s.room=i;s.x=5;s.y=7;fx('enter');say('Dekati meja di belakang. Keluar lewat sisi depan.')}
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
 if(cmd==='guard'){
  if(s.stamina>=22&&!(s.guardCD>s.t)){s.stamina-=22;s.guard=s.t+2;s.guardCD=s.t+6;fx('guard')}
 }else if(cmd.startsWith('w')&&s.weaponBag.includes(+cmd[1])){s.blade=+cmd[1];say('Senjata dipasang.')}
 else if(cmd==='power'||cmd==='vital'){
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
 else if(cmd==='home'&&(s.trace===3||outer(s.x,s.y))&&s.t>=(s.returnAt||0)){s.room=-1;s.x=s.trace===3?29:35;s.y=s.trace===3?36:20;s.returnAt=s.t+150;fx('enter')}
 else if(cmd==='food'||cmd==='pot'){
  const k=cmd==='food'?'nasi':'jamu'
  if(trade({[k]:1})){s.hunger=Math.min(100,s.hunger+(k==='nasi'?45:0));s.life=Math.min(maxlife(s),s.life+(k==='nasi'?14:s.hero===2?100:56));fx('heal');say('Memakai '+k)}
 }else if(cmd[0]==='c'){
  const [name,cost,k,n]=recipes[+cmd[1]]
  if(k==='blade'&&s.weaponBag.includes(n)||k==='armor'&&s[k]>=n)say('Sudah memakai peralatan setara atau lebih baik.')
  else if(trade(cost)){if(k in s.bag)s.bag[k]+=n;else if(k==='key')s.key=(s.key||0)+1;else s[k]=n;if(k==='blade')s.weaponBag.push(n);fx('craft');say(name+' siap.')}
 }
 if(s.room===-1){
  s.beasts=s.beasts.filter(b=>b.k<5||b.hp>0&&radius(b.homeX,b.homeY,s.x,s.y)<=10)
  function strike(b,n){
   if(s.dodge>=s.t)return
   if(s.guard>=s.t){b.stun=8;b.wind=0;s.counter=s.t+8;s.focus=Math.min(100,s.focus+25);fx('guard',b);say('Tangkisan! Balas sekarang.');return}
   s.life-=n;fx('hurt',b)
  }
  if((cmd==='hit'||cmd==='burst')&&!s.wait&&(s.stamina>=10||cmd==='burst')&&(cmd!=='burst'||s.focus>=100)){
   const burst=cmd==='burst'
   if(burst){s.focus=0;fx('burst')}
   s.wait=2;if(!burst)s.stamina-=10
   const mob=s.beasts.filter(b=>b.hp>0&&gap(b,s)<=(burst?5:s.blade===3?3:2)).sort((a,b)=>gap(a,s)-gap(b,s)||b.k-a.k)[0]
   const damage=(10+s.lv*2+3*s.might+[0,9,22,39][s.blade]+(s.hero===1?5:0))*(burst?4:s.counter>=s.t?2:1)
   if(mob){
    const dx=mob.x-s.x,dy=mob.y-s.y
    s.face=(Math.round(Math.atan2(dy,dx)*4/Math.PI)+11)%8
    s.counter=0;if(!burst)s.focus=Math.min(100,s.focus+20)
   }
   fx('slash',mob,mob?damage:0)
   if(mob){
    mob.hp-=damage;mob.red=s.t+1
    if(mob.hp<=0){
     const k=mob.k;mob.until=s.t+(k<5?325:1600)
     if(mob.wild)s.down[mob.wild]=mob.until
     gain(k<2?6:k<5?16:85)
     if(k<2){s.bag.daging++;say('+1 daging')}
     else{s.kills++;s.bag.inti++;s.cash+=4;say('+1 inti · +4 keping')}
     if(k>=5){
      s.bosses[k]=1;s.bag.taring++;s.cash+=50
      if(mob.seal){s.down['seal'+mob.seal]=s.t+1800;s.relics=(s.relics||0)+1;s.bag.besi+=3}
      const reward=mob.seal?0:[5,9,16,12,10][k-5]
      say(mob.name+' tumbang! +1 taring · +50 keping'+(reward?award(reward):' · +1 relik dan 3 besi'));fx('boss',mob)
     }else fx('kill',mob)
    }
   }
  }
  for(const b of s.beasts){
   if(b.hp<=0){if(s.t>=b.until&&b.k<5&&radius(s.x,s.y,b.homeX,b.homeY)>7){Object.assign(b,enemy(b.homeX,b.homeY,b.k,b.id));b.wind=0}continue}
   const d=gap(b,s)
   if(d>11)continue
   if(b.power&&safeZone(s.x,s.y)){b.wind=0;continue}
   if(b.stun){b.stun--;continue}
   if(b.cool)b.cool--
   if(b.wind){
    b.wind--
    if(!b.wind){
     fx(b.k>=5?'boss':'slash',b.target)
     if(inStrike(s,b))strike(b,Math.max(2,b.power*(b.k>=5?2:1)-s.armor*4))
    }
    continue
   }
   if(b.power&&d<=(b.k>=5?5:1)&&!b.cool){
    const rage=b.k>=5&&b.hp<b.max*.45
    b.round=(b.round||0)+1
    b.pattern=b.k>=5&&b.round%2===0?(b.k%2?'cross':'ring'):'smash'
    b.wind=b.k>=5?(rage?4:6):3;b.target={x:s.x,y:s.y};b.cool=b.k>=5?(rage?10:15):8
    if(b.k>=5)fx('roar',b)
    continue
   }
   if(s.t%(b.power?4:12)!==b.id%(b.power?4:12))continue
   const chase=b.power&&d<=6
   const [dx,dy]=chase?[Math.sign(s.x-b.x),Math.sign(s.y-b.y)]:dirs[Math.floor(hash(s.t,b.id)*8)]
   const x=b.x+dx,y=b.y+dy
   if(open(x,y,s)&&!(b.k<5&&altars.some(([a,c])=>radius(a,c,x,y)<7))&&!(b.power&&safeZone(x,y))&&!s.beasts.some(o=>o.hp>0&&o.x===x&&o.y===y)&&gap({x,y},{x:b.homeX,y:b.homeY})<(b.k>=5?4:6)&&gap({x,y},s)>0){b.x=x;b.y=y}
  }
 }
 if(s.life<=0){
  const value=Math.ceil(s.cash*.1)
  if(value)s.lost={x:s.room<0?s.x:29,y:s.room<0?s.y:36,value}
  s.cash-=value;s.room=-1;[s.x,s.y]=s.post||camps[s.rest];s.life=maxlife(s);s.hunger=65;s.stamina=100
  s.beasts=s.beasts.filter(b=>b.k<5)
  say('Kembali ke api. '+(value?'Ambil '+value+' keping di lokasi jatuh.':''));fx('hurt')
 }

}
export const dirs=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]]
export function journey(old,b,now){
 const period=Math.floor(now/1800000)
 if(!old){
  if(!Number.isInteger(b.hero)||!heroes[b.hero])throw Error('Pilih karakter.')
  return {data:{state:startWorld(b.hero,now),rev:1,at:now,credit:0},award:0}
 }
 const moves=b.moves
 if(!Array.isArray(moves)||!moves.length||moves.length>50||moves.some(x=>typeof x!=='string'||!/^(m[0-7]|c[0-9]|guard|w[0-3]|hit|power|vital|dash|burst|use|pot|food|home|idle)$/.test(x)))throw Error('Langkah tidak dikenal.')
 const budget=Math.min(13000,Math.max(0,now-old.at)+(old.credit||0))-moves.length*200
 if(budget< -1800)throw Error('Sinkronisasi terlalu cepat. Coba lagi.')
 const s=structuredClone(old.state),before=s.stars
 for(const move of moves)step(s,move,period)
 return {data:{state:s,rev:old.rev+1,at:now,credit:budget},award:s.stars-before}
}

