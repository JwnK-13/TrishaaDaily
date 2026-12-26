import {height as hill,road,dice,around,clamp,dist,threat} from './basalt.mjs'
const sin=Math.sin,cos=Math.cos,pi=Math.PI
function tint(a,b,t){return (((a>>16)*(1-t)+(b>>16)*t)<<16)|((((a>>8)&255)*(1-t)+((b>>8)&255)*t)<<8)|((a&255)*(1-t)+(b&255)*t)}
const pixel=a=>0xff000000|((a&255)<<16)|(a&65280)|(a>>16)
export function renderer(canvas){
 const ctx=canvas.getContext('2d',{alpha:false})
 let W=0,H=0,buf,data,depth,cx,cz,cy,F,sky,C,S,time,screen,tiles=new Map(),fog
 const P=(x,y,z)=>[(x-cx)*C-(z-cz)*S,y-cy,(z-cz)*C+(x-cx)*S]
 function tri(a,b,c,color){
  if(a[2]<.35||b[2]<.35||c[2]<.35)return
  let x0=W/2+a[0]*F/a[2],x1=W/2+b[0]*F/b[2],x2=W/2+c[0]*F/c[2]
  let y0=sky-a[1]*F/a[2],y1=sky-b[1]*F/b[2],y2=sky-c[1]*F/c[2]
  if(y0>y1){[y0,y1]=[y1,y0];[x0,x1]=[x1,x0];[a,b]=[b,a]}
  if(y1>y2){[y1,y2]=[y2,y1];[x1,x2]=[x2,x1];[b,c]=[c,b]}
  if(y0>y1){[y0,y1]=[y1,y0];[x0,x1]=[x1,x0];[a,b]=[b,a]}
  if(y2<0||y0>=H||Math.min(x0,x1,x2)>W||Math.max(x0,x1,x2)<0||y2-y0<.01)return
  const dz=1/c[2]-1/a[2],dx=x2-x0,Z=1/a[2],col=pixel(color)
  for(let y=Math.max(0,Math.ceil(y0)),end=Math.min(H,Math.ceil(y2));y<end;y++){
   const t=(y-y0)/(y2-y0),up=y<y1,k=up?(y-y0)/(y1-y0):(y-y1)/(y2-y1)
   let l=x0+t*dx,r=up?x0+k*(x1-x0):x1+k*(x2-x1)
   let u=Z+t*dz,v=up?Z+k*(1/b[2]-Z):1/b[2]+k*(1/c[2]-1/b[2])
   if(l>r){[l,r]=[r,l];[u,v]=[v,u]}
   const start=Math.max(0,Math.ceil(l)),stop=Math.min(W,Math.ceil(r)),step=(v-u)/(r-l)
   let z=u+(start-l)*step
   for(let i=y*W+start,last=y*W+stop;i<last;i++,z+=step)if(z>=depth[i]){depth[i]=z;buf[i]=col}
  }
 }
 function quad(a,b,c,d,col){tri(a,b,c,col);tri(a,c,d,col)}
 function haze(col,z){return tint(col,fog,clamp((z-9)/61,0,.95))}
 function block(x,y,z,w,h,d,col,top=1,rot=0){
  const m=P(x,y,z)
  if(m[2]<.55||m[2]>74||Math.abs(m[0])*F>(W*.52*m[2]+(w+d)*F))return
  const cc=cos(rot),ss=sin(rot)
  function pt(i,j,k){const u=(i*w*k)/2,v=(j*d*k)/2;return P(x+cc*u+ss*v,y+(k===1?0:h),z+cc*v-ss*u)}
  const low=[pt(-1,-1,1),pt(1,-1,1),pt(1,1,1),pt(-1,1,1)]
  function high(i,j){const u=i*w*top/2,v=j*d*top/2;return P(x+cc*u+ss*v,y+h,z+cc*v-ss*u)}
  const b=[high(-1,-1),high(1,-1),high(1,1),high(-1,1)]
  const colors=[col,tint(col,0x0a1024,.39),tint(col,0x291634,.18),tint(col,0xffcb79,.18)]
  for(let i=0;i<4;i++){
   const j=(i+1)%4
   quad(low[i],low[j],b[j],b[i],haze(colors[i],m[2]))
  }
  quad(...b,haze(tint(col,0xffbe7e,.28),m[2]))
 }
 function glow(x,y,z,r,col,alpha){
  const [u,v,d]=P(x,y,z)
  if(d<.7)return
  const a=W/2+u*F/d,b=sky-v*F/d,R=Math.min(120,F*r/d)
  for(let j=Math.max(0,Math.floor(b-R));j<Math.min(H,b+R);j++)
   for(let i=Math.max(0,Math.floor(a-R));i<Math.min(W,a+R);i++){
    const k=i+j*W,t=1-((i-a)**2+(j-b)**2)/(R*R)
    if(t>0&&depth[k]<1/(d-r*.42))buf[k]=tint(buf[k]&0xffffff,pixel(col)&0xffffff,alpha*t*t*t)|0xff000000
   }
 }
 function background(yaw){
  const sun= Math.atan2(sin(.055-yaw),cos(.055-yaw)),sx=W/2+Math.tan(sun)*F,sy=sky-H*.193
  for(let j=0;j<Math.ceil(sky+H*.15);j++){
   const t=j/sky,shade=t<.53?tint(0x191934,0x934052,t/.53):tint(0x934052,0xffae59,Math.min(1,(t-.53)/.47))
   buf.fill(pixel(shade),j*W,(j+1)*W)
  }
  if(Math.abs(sun)<1.2){
   for(let y=0;y<sky;y++)for(let x=Math.max(0,Math.floor(sx-H*.36));x<Math.min(W,sx+H*.36);x++){
    const d=Math.hypot(x-sx,y-sy)/H
    if(d<.083)buf[y*W+x]=pixel(d<.075?0xffedb0:0xffc45a)
    else if(d<.36)buf[y*W+x]=0xff000000|tint(buf[y*W+x]&0xffffff,0x4993ff,Math.pow(1-d/.36,2)*.85)
   }
  }
  for(let x=0;x<W;x++){
   const a=Math.atan((x-W/2)/F)+yaw
   for(let j=0;j<3;j++){
    const peak=Math.max(0,1-Math.abs(Math.atan2(sin(a+.29),cos(a+.29)))*4)
    const m=sky-H*(.096-.033*j+.027*sin(a*14+j*4)+.012*sin(a*51+j)+.006*sin(a*137)+.004*sin(a*369)+(j===0?peak*.18:0))
    for(let y=Math.max(0,m|0);y<sky+H*.15;y++)buf[y*W+x]=pixel([0xa45351,0x723749,0x432b43][j])
   }
  }
  for(let y=Math.floor(sky+H*.15);y<H;y++)buf.fill(pixel(0x222231),y*W,(y+1)*W)
 }
 function terrain(x,z){
  const key=x+','+z
  let t=tiles.get(key)
  if(t)return t
  const h=hill(x,z),b=hill(x+1,z),c=hill(x+1,z+1),d=hill(x,z+1),r=dice(x,z)
  const path=Math.abs(x+.5-road(z+.5))<1.75+dice(z,x)*.6
  const volcanic=z>87,ash=x>26,leaf=x< -23
  let color=path?0x946346:volcanic?0x463345:ash?0x345058:leaf?0x444341:0x596139
  color=tint(color,0x11162e,clamp(.24+r*.23+(h-c)*.84,0,.86))
  t={x,z,h,b,c,d,r,path,color}
  tiles.set(key,t);return t
 }
 function gate(x,z,n,grand=false){
  const y=hill(x,z),w=grand?5.2:4.7,scale=grand?1.35:1
  for(const side of [-1,1]){
   const u=x+side*w,q=P(u,y,z)
   if(q[2]<7.5&&Math.abs(q[0])<2.5)continue
   for(let i=0;i<14;i++){
    const b=i%3===0?3.2:2.72,r=(1-i*.046)*scale
    block(u+side*i*.045,y-.6+i*.65*scale,z,b*r,.69*scale,b*r,i%3?0x3e3541:0x604334,.92)
    if(i%3===0)block(u+side*i*.045,y-.15+i*.65*scale,z,b*r+.08,.09,b*r+.08,0xce873b)
   }
   for(let i=0;i<4;i++)block(u+side*(1.2+i*.42),y+1.3+i*1.11,z,1.3,2.4,1.9,0x44323c,.25)
   block(u+side*.6,y+8.45*scale,z,1.45,2.9,1.45,0x322d38,.05)
   block(u-side*.43,y+2*scale,z-1.44*scale,.28,3,.25,0xffb340,.85)
   glow(u-side*.43,y+3*scale,z-1.5*scale,2.4,0xff8122,.46)
  }
 }
 function tree(x,y,z,r){
  const h=4+r*4
  block(x,y-.5,z,.45+r*.54,h,.6,0x33232f,.39)
  for(let i=0;i<6;i++){
   const a=i*2.4+r*6,xx=x+sin(a)*.97,zz=z+cos(a)*.97
   block(xx,y+h*.58+i*.46,zz,3.9-i*.32,1.55,3.5-i*.24,r<.3?0x992e21:r>.7?0x162e32:0x35302b,.32,a)
  }
  block(x,y+h-.6,z,2.8,2.2,2.65,r<.3?0xbb4421:0x263831,.15)
 }
 function shrine(x,z){
  const q=P(x,0,z);if(q[2]<8&&Math.abs(q[0])<5.4)return
  const y=hill(x,z)
  for(let i=0;i<8;i++){
   const w=10-i
   block(x,y+i*2-2,z,w*.72,2,w*.72,0x3a2635)
   block(x,y+i*2,z,w,1.35,w,0x252033,.34)
   block(x,y+i*2,z,w+.12,.12,w+.12,0xce7c37)
   block(x,y+i*2-.5,z-w*.37,.34,.57,.12,0xffbc4b)
  }
  block(x,y+15,z,.62,4,.62,0x6c3840,0)
 }

 function actor(x,z,a,id,walk,attack,flash,roll,big=false,enemy=false){
  const y=hill(x,z),r=big?2.04:enemy?.85:1,l=walk?sin(time*.017)*.186:0
  const cloth=enemy?[0x481f28,0x312642,0x2d2736][id]:[0x9f2521,0x234942,0x433887][id]
  const steel=enemy?0x424052:0x65717c,gold=0xe9a041
  const part=(u,v,k,w,h,d,color,t=1,ang=0)=>block(x+(u*cos(a)+k*sin(a))*r,y+v*r*(roll?.54:1),z+(k*cos(a)-u*sin(a))*r,w*r,h*r*(roll?.54:1),d*r,flash?0xffb67c:color,t,a+ang)
  part(0,.016,0,1.14,.018,.87,0x151323)
  for(const q of [-1,1]){
   part(.156*q,.02,q*l,.235,.67,.235,0x221c2a,.96)
   part(.156*q,.21,q*l,.25,.08,.25,gold)
   part(q*.325,.8,q*l*.35,.16,.55,.22,steel,1.15)
   part(q*.35,1.15,0,.32,.21,.42,0x393544,.74)
   part(q*.35,1.19,0,.33,.034,.43,gold)
  }
  part(0,.44,0,.68,.46,.45,cloth,.69);part(0,.87,0,.43,.46,.38,steel,1.34)
  part(0,.82,0,.57,.105,.46,0x322132);part(0,.89,0,.58,.04,.47,gold)
  part(0,1.31,0,.45,.43,.41,0x201928,.9)
  part(0,1.43,.2,.37,.11,.04,enemy?0xff5724:0xdbab7d)
  part(0,1.32,0,.62,.12,.54,cloth)
  part(0,1.72,-.07,.2,.17,.2,0x292035,.84)
  part(0,1.73,-.07,.21,.04,.21,gold)
  if(enemy){
   for(const d of [-1,1]){
    for(let i=0;i<(big?6:3);i++)part(d*(.19+i*.055),1.61+i*.086,0,.12,.13,.12,i%2?gold:0xfbe398,.74)
    if(big)for(let i=0;i<6;i++){
     const f=i*.19
     part(d*(.52+f),1.06+(id===1?f*.88:i*.07),-.2,.26,.38+f,.22,id===0?0x513225:id===1?0x487b88:0xa63926,.07)
    }
   }
  }else{
   for(let i=0;i<8;i++){
    const x0=-.025*i+Math.sin(time*.004+i*.4)*.035
    part(x0,1.2-i*.114,-.245-i*.039,.48+i*.024,.135,.079,cloth)
    part(x0-.19,1.21-i*.114,-.29-i*.039,.024,.139,.024,gold)
    if(i===3||i===4)part(x0,1.2-i*.114,-.29-i*.039,.115,.115,.025,gold)
   }
  }
  for(let i=0;i<(id===1?16:11);i++){
   const t=i*.094,ang=attack?1.3-attack*3:.73
   part(.42+sin(ang)*t,.89+(attack?.2:cos(ang))*t,.1+(attack?cos(ang)*t:.06*t),i===2?.31:.087,.108,.083,i===2?gold:id===1&&i<12?0x432536:0xdde7df)
  }
 }
 function ring(x,z,r,col){
  for(let i=0;i<54;i++){
   const a=pi*i/27,u=x+sin(a)*r,v=z+cos(a)*r
   block(u,hill(u,v)+.06,v,r*.134,.047,.09,col,1,a)
  }
 }
 return (s,yaw,t,walk,events=[],title=false)=>{
  if(W!==canvas.width||H!==canvas.height){
   W=canvas.width;H=canvas.height;data=ctx.createImageData(W,H);buf=new Uint32Array(data.data.buffer);depth=new Float32Array(W*H)
  }
  time=t;C=cos(yaw);S=sin(yaw);F=Math.min(W*.82,H*1.08);sky=H*.408;fog=0xbe7156
  const radius=W<H?7.4:6.65
  cx=s.x-S*radius;cz=s.z-C*radius;cy=hill(s.x,s.z)+3.18
  depth.fill(0);background(yaw)
  if(tiles.size>23000)tiles.clear()
  const brush=[]
  for(let i=-46;i<=46;i++)for(let j=-46;j<=46;j++){
   const x=Math.floor(cx)+i,z=Math.floor(cz)+j,d=(x-cx)*S+(z-cz)*C
   if(d<.6||d>45||Math.abs((x-cx)*C-(z-cz)*S)>d*W/(2*F)+1.8)continue
   const o=terrain(x,z),a=P(x,o.h,z),b=P(x+1,o.b,z),c=P(x+1,o.c,z+1),e=P(x,o.d,z+1)
   const col=haze(o.color,d)
   tri(a,b,c,col);tri(a,c,e,tint(col,0x261c33,.055))
   if(!o.path&&d<24)for(let m=0;m<3;m++){
    const xx=x+dice(x+m,z+41),zz=z+dice(z+m,x+53),h=hill(xx,zz)
    const size=.09+o.r*.34
    tri(P(xx-.09,h-.04,zz),P(xx+.09,h-.04,zz),P(xx+.09+sin(t*.002+x)*.07,h+size,zz),haze(m===1?0x998038:0x393c26,d))
   }
   if(!o.path&&o.r<.027&&Math.abs(x-road(z))>4.5&&Math.hypot(x-s.x,z-s.z)>4.6&&d>5&&Math.abs(x)>4)brush.push(o)
  }
  for(const o of brush)tree(o.x,o.h,o.z,o.r*36)
  for(const [x,z] of [[-13,33],[15,39],[-30,65],[8,83],[0,133]])shrine(x,z)
  for(const [x,z] of [[1,19],[0,53],[3,91]])if(Math.abs(z-s.z)<55)gate(x,z,0)
  const lights=[]
  for(const o of around(s.x,s.z,41)){
   const {x,z,k}=o,y=hill(x,z),d=dist(s,o)
   if(s.taken[o.id]>s.tick||d>40)continue
   if(k==='gate'){gate(x,z,o.t,true);continue}
   if(k==='foe')continue
   if(k==='fire'){
    for(let j=0;j<9;j++){
     const a=j*.698
     block(x+sin(a)*.58,y,z+cos(a)*.58,.36,.29,.37,0x493335,.78)
     block(x+sin(a)*.21,y+.13,z+cos(a)*.21,.31,.55+.48*sin(t*.006+j*3)**2,.31,j%2?0xff7c12:0xffff89,.07)
    }
    block(x,y,z,.1,1.9,.1,0xf1b560);block(x,y+1.52,z,.62,.08,.1,0xffce60)
    lights.push([x,y+.94,z,2.32,0xff7819,.67]);continue
   }
   const color={wood:0xc88136,leaf:0x87cd60,fruit:0xff5034,ore:0x83d9fd}[k]
   for(let j=0;j<4;j++)block(x+sin(j*2)*.27,y,z+cos(j*2)*.27,k==='wood'?.79:.43,.52+j*.07,.39,k==='ore'?0x6a7584:k==='wood'?0x744327:0x364923,.36,j)
   block(x,y+.85,z,.15,.2,.15,color,.5)
   lights.push([x,y+.95,z,.79,color,.55])
  }
  if(s.grave){const {x,z}=s.grave;block(x,hill(x,z),z,.12,6,.12,0xffdd58);lights.push([x,hill(x,z)+1,z,2,0xffcd54,.7])}
  for(const o of s.mobs){
   if(o.wind){
    if(o.style===2)for(let v=-6;v<=6;v+=.4)for(const i of [-1,1])for(const [dx,dz] of [[v,i*1.2],[i*1.2,v]])block(o.tx+dx,hill(o.tx+dx,o.tz+dz)+.07,o.tz+dz,.38,.06,.38,0xff5021)
    else{ring(o.tx,o.tz,o.style?5.6:o.big?3.5:1.85,0xff4524);if(o.style)ring(o.tx,o.tz,1.7,0xffaa36)}
   }
   actor(o.x,o.z,Math.atan2(s.x-o.x,s.z-o.z),o.t,o.cd===0,o.wind?.5:0,o.hit>1,false,o.big,true)
   if(!o.big){
    const p=P(o.x,hill(o.x,o.z)+2.2,o.z)
    if(p[2]>1)for(let j=0;j<20;j++)block(o.x+C*(j-10)*.048,hill(o.x,o.z)+2.2,o.z-S*(j-10)*.048,.052,.069,.05,j/20<o.hp/o.max?0xec573b:0x28162a)
   }
  }
  if(!title)actor(s.x,s.z,s.face,s.wp,walk,Math.min(1,s.cd/11),s.hit>2,s.roll)
  if(s.guard)ring(s.x,s.z,1.18,0x77f4ff)
  for(const [x,y,z,r,col,a] of lights)glow(x,y,z,r,col,a)
  for(const e of events){
   const f=(t-e.at)/450
   if(f<0||f>1)continue
   const slash=e.k==='slash'||e.k==='heavy'
   for(let j=0;j<22;j++){
    const a=slash?e.face+f*3-j*.06-1:j*2.4,d=slash?1.7+f:f*(.6+j%4*.29)
    block(e.x+sin(a)*d,e.y+(slash?1-f*.54:f*(j%6)*.4),e.z+cos(a)*d,.11,.068,.1,e.k==='hurt'?0xff3024:e.k==='heal'?0x89ffbc:0xffdb70)
   }
  }
  ctx.putImageData(data,0,0)
 }
}

