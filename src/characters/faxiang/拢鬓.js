// v041 半束发。静置空间为毫米，+Z 朝前。冠面、额鬓和髻圈在两套表演中共用。
// 顶发共用从一侧鬓角至另一侧的连续横坐标。在同一曲面运丝，跨过网格边界时保持切向。
import {profile} from './冠径.js'
function value(x,y) {
 const {a,b,r}=profile
 const to=(d,[u,v],n)=>Math.min(n-1.00001,Math.max(0,(d-u)*(n-1)/(v-u)))
 const t=to(x,a,r.length),s=to(y,b,r[0].length)
 const i=t|0,j=s|0,A=t-i,B=s-j
 const g=k=>r[k][j]+B*(r[k][j+1]-r[k][j])
 return ((1-A)*g(i)+A*g(i+1))*.0001
}

const {sin,cos,PI,abs}=Math
const ease=(a,b,t)=>{const u=Math.min(1,Math.max(0,(t-a)/(b-a)));return u*u*(3-2*u)}
const mix=(a,b,t)=>a+(b-a)*t

// 以额头至枕骨为纵向截面。两侧相邻的绺共享分界，含进髻根前向耳后转弯。
const divisions=[-1,-.903,-.796,-.622,-.491,-.367,-.199,-.108,.021,.186,.28,.445,.588,.698,.862,1]
// 额前宽弧在左，外侧留小的反向挑丝。起伏在梳拢途中并入邻束。
function crownFlow(q,t){
 const arc=sin(PI*t)
 return q+arc*(.036*sin(7.1*q+3.9*t)+.011*cos(12.4*q-8.5*t))*(1-q*q)
}
function scalp(T,q,t,bind=false){
 const f=crownFlow(q,t)
 const wave=cos(14.1*f+1.27*sin(5*f+1.5)+.46*sin(7*t+2*f))
 const ridge=.47+.35*wave+.16*cos(34.6*f+1.22*wave+6*t)+.08*sin(68*q-4.6*t)
 const h=abs(q)
 const start=.415+.202*h-.013*q
 const finish=2.576+.26*h
 const arc=mix(start,finish,t)
 const open=.71+.601*ease(0,.39,t)+.062*sin(PI*t)
 const close=ease(.781,1,t)
 // 鬓发从耳前朝髻根收拢，留在额前的头发分在这条走线之外。
 const draw=ease(.02,.32,t)*(1-ease(.57,.78,t))
 const latitude=q*mix(open,.471,close)
    +(bind ? 0 : .024*q*h*h*draw+.072*(1-h*h)*(1-ease(.07,.45,t)))
    +(.068*sin(5.2*t-1.2)+.025*sin(8*t+q*6))*(1-h*h)
    +.032*sin(6*t+q*11)*sin(PI*t)
 // 头骨剖面来自贴发实面。把上层发髻的张力分散到整个拱顶，鬓角保持向后的弧度。
 const dx=sin(latitude)*sin(arc),dy=cos(latitude)*sin(arc),dz=cos(arc)
 const a=Math.atan2(dy,dz),b=Math.asin(dx)
 const r=.4*value(a,b)+.15*(value(a-.048,b)+value(a+.048,b)+value(a,b-.04)+value(a,b+.04))
 const loft=(1.34+ridge*(1.1+.47*cos(6*q))+.37*sin(6*t+13*q))*ease(0,.105,t)*(1-ease(.87,1,t))
 const p=new T.Vector3(dx*52*r,917+dy*80*r,12+dz*73*r)
 // 拢起的发层在额顶、耳上分别支起，逐渐回落到扎口。各束的拱高和拱心错开。
 const crest=.5+.5*cos(17.6*f+1.33*sin(5.1*f+2.17)+1.81*sin(3.6*t+2*f))
 const bridge=ease(.009,.16,t)*(1-ease(.29+.16*h,.69,t))
 const relief=bridge*(1.22+2.05*crest*crest+1.12*h)+draw*(h*h*1.69-.45)
 p.addScaledVector(new T.Vector3(dx*1.35,dy,dz).normalize(),bind ? loft : loft+relief)
 // 到枕骨上方逐渐放平，贴过两耳，避免进髻时向上翻出一角。
 p.y-=ease(.56,.93,h)*ease(.63,.82,t)*(1-ease(.91,1,t))*Math.max(0,p.y-938)
 // 额峰处底发由多片叠成。让外束翻出发根，再贴回头骨，压住底发的直切口。
 const lift=ease(946,965,p.y)*(1-ease(966,984,p.y))*(1-ease(9,29,abs(p.x)))*ease(51,73,p.z)
 p.z+=lift*(Math.max(0,82.85-.013*p.x*p.x-p.z)+.88*ridge)
 if(!bind)p.z-=(1-ease(0,.074,t))*(6.15+3.6*h)
 // 耳上最后一层的下沿转到内侧，让紧束的底发托住它。
 if(!bind)p.x-=q*ease(.87,1,h)*draw*4.75
 const tied=ease(.803,1,t)
 p.lerp(new T.Vector3(q*10.1,951.2-13*h,-49.6+.9*h),tied)
 return p
}

// 韩立右额（正面看在画面左边）的主束先翻离发根，再从偏分处斜跨前额，垂到颊前。
// 另一侧从分缝向鬓角回掠。每侧两束较短的侧发逐次后退，露出眼尾和耳廓。
// 每行给出轴心与椭圆截面的两个半径。回折髻在金簪下方，末端折回发根内。
const shapes=[
 [5,.84,[
  [4.1,947.5,73.7,1.84,1.37],[8.2,963.1,83.8,3.94,2.94],[1.2,972.8,89.2,5.96,3.78],
  [-14.6,967,87.9,7.14,4.36],[-27.9,952.8,83.2,7.18,4.28],[-35.6,935,78.1,6.23,3.81],
  [-37.8,915.4,74.7,4.73,2.84],[-37.4,897.8,72.4,2.53,1.43],[-32.4,882,70.7,.06,.08]
 ]],
 [57,.48,[
  [.7,948.2,73.7,.7,.73],[-3.9,962.7,82.2,3.38,2.61],[-15.4,970.5,81.1,6.34,3.34],
  [-28.5,963.7,78.7,7.08,4.09],[-38.2,946.8,74.3,6.08,3.91],[-42.8,927,67,5.59,2.62],
  [-43.4,911,63.3,3.15,1.4],[-42.9,893.2,61.4,.08,.07]
 ]],
 [60,.61,[
  [-9,958,73,.9,.7],[-21,970.2,74.5,3.6,3.2],[-34.7,959.7,68.7,5.1,4.2],
  [-44.1,948.2,59,6.3,3.4],[-47.8,933,51.7,5.7,3.3],[-48.7,919,47.2,3.38,2.35],
  [-47.2,911,44.8,1.78,1.1],[-45.6,905.2,43.7,.05,.06]
 ]],
 [8,.79,[
  [8,947.6,73.8,1.4,1.14],[16.6,960.9,81.1,3.58,2.82],[26.4,962.1,79.3,5.48,3.88],
  [33.2,951.3,73.1,6.47,4.58],[38.7,934.7,65.2,6.36,4.19],[41,915.3,57.6,5.72,3.68],
  [39.1,896.3,53.4,3.49,2.24],[34.6,874.7,52.8,.055,.07]
 ]],
 [58,.47,[
  [9.6,956,73.5,2,1.2],[17.8,967.3,77.6,4.66,3.14],[29.2,965.7,71.9,6.84,4.3],
  [38.4,952.5,64.7,7.32,4.23],[43,936.1,54.7,7.3,4.02],[45.4,919.8,44.6,6.13,3.57],
  [45.5,909.5,40.8,3.38,2.24],[44.2,895.8,36.4,.09,.07]
 ]],
 [61,.66,[
  [11.8,954.7,71.8,2,1.3],[23,964.5,69,4,3.04],[35.7,960.2,61.2,5.81,3.84],
  [44.5,949.4,50.2,7.71,4.23],[47.8,936.1,37.5,7.61,3.67],[48.4,925.3,31.4,5.38,2.84],
  [47,917.7,31.1,2.09,1.24],[45.2,908,28.1,.08,.07]
 ]],
 [3,.77,[[0,950,-44,8,4],[0,942,-55,11.7,5.9],[0,936,-64,13.6,5.9],[0,925,-70,15.2,6.7],[0,915,-69,15.3,7.1],[0,910,-60,14.8,6.4],[0,916,-54,12.1,5.5],[0,930,-52,10.8,5],[0,944,-49,9,4]]]
]

// 每个发束为一片隆起的发面或一个闭合截面。额角的碎绺由主束截面派生，梢部渐细。
function underLocks(T,patch){
 // 发际从额心向两侧扇开，根部穿进头皮，末端藏入大弧。上层分线与发际互相错开。
 const count=12
 for(let i=0;i<count;i++){
  patch(55,5,.48+.27*cos(3.7*i),i,25,7,(s,t)=>{
   // 根区宽度先窄后宽，发根各自从头皮里冒出来，再向分线聚合。
   const root=(i+.5)*2/count-1
   const fan=mix(.47+.24*sin(2.48*i),1.4,ease(0,.31,t))
   const q=root+2*(s-.5)*fan/count,x=23*q+1.36+.62*sin(i*5.12)
   const crest=sin(PI*t)
   const y=948.8-2.09*Math.exp(-(((q-.15)*3.42)**2))+.45*cos(16*root)+.69*sin(7*q+1.7*i)
   const z=75.62-.0105*x*x+.37*(948-y)
   // 分线偏向韩立左侧，近根先向上长，再分别折入两侧主束内。
   const sweep=2*ease(.14,.42,root)-1
   const fade=1-ease(.4,1,abs(root))
   const curl=((sweep>0 ? 4.61 : .23)+.114*x+1.84*cos(i*2.3))*fade
   const p=new T.Vector3(x+(8.75*sweep-1.33)*fade*t*t+curl*crest,
    y+t*(26.5-7*abs(q))+(1.51+1.35*sin(i*3.4))*crest,
    z+crest*(8.92+sin(PI*s)*.5+1.13*cos(3.56*i)+.0026*x*x)-t**3*8.86)
   return [p,s,t]
  })
 }
 // 贴着耳垂后方拐向锁骨，埋进双肩前发。根不随披发离开，梢跟 Temple1。
 for(const dir of [-1,1])for(let i=0;i<2;i++){
  const path=[[41,932,-5],[46,913,-4],[49,898,2],[50.3,888,13],[51,881,22],[52.5,860,31],[52,841,41],[51,827,50],[47,810,60]]
  const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(dir*(x-1.8*i),y+2*i,z-8*i)))
  patch(55,6,.6+.19*i,12+i,36,12,(s,t)=>{
   const p=curve.getPoint(t),d=curve.getTangent(t)
   const b=d.clone().cross(new T.Vector3(dir,0,.27)).normalize(),u=b.clone().cross(d).normalize()
   const th=(s-.5)*PI*2+.16*sin(6*t-i)
   const w=.007+ease(.014,.344,t)*(1-ease(.5,1,t))
   p.addScaledVector(b,8.3*w*sin(th)).addScaledVector(u,3.2*w*cos(th))
   return [p,s,t]
  })
 }
 // 松发自耳后向外覆住后枕，再顺颈背转向肩后。两侧共用同一梳法，由原披发骨骼带动。
 for(const dir of [-1,1])for(let i=0;i<5;i++){
  // 耳后两层相叠成一个主束，里层压在主束下面，转过肩头才逐渐打开。
  const angle=i*.196
  const paths=[
   [36-4*i,947,-2-5*i],[46.3-4*i,929,-5-10*i],[49-4.6*i,906,-4-11*i],
   [52-5*i,877,-14-12*i],[60-5.7*i,847,-33-10*i],[68-6.7*i,812,-59-7*i],
   [74-8*i,774,-80-6*i],[74-8.1*i,745,-85-7*i],[70-8*i,711,-91-6*i]
  ]
  const curve=new T.CatmullRomCurve3(paths.map(([x,y,z])=>new T.Vector3(x*dir,y,z)))
  patch(55,4,[.91,.79,.41,.34,.51][i],i+3,36,12,(s,t)=>{
   const p=curve.getPoint(t),d=curve.getTangent(t)
   const n=new T.Vector3(dir*(1-angle),0,-.34-angle).normalize()
   const b=d.clone().cross(n).normalize()
   const u=b.clone().cross(d).normalize()
   const wave=ease(0,.178,t)*(1-ease(.447+.041*(i%3),1,t))+.012
   const arch=sin(PI*t)
   const tuck=[0,-1.4,1.8,-.7,.9][i]
   p.z+=arch*(tuck+1.7*sin(t*6+dir*.55+i*1.43))
   p.x+=dir*arch*(tuck+.84*sin(t*6.7+dir+i))
   const th=(s-.5)*PI*2+.18*sin(4.6*t+i)
   const width=[9.7,7.8,8.4,8,7.4][i]+arch*(2.4+.97*sin(5*t+i))
   p.addScaledVector(b,width*wave*sin(th)).addScaledVector(u,(i===0?3.24:3.62)*wave*cos(th))
   return [p,s,t]
  })
 }
}
// 少量上层发绕过分缝，起止点都埋入冠面。每绺的方向、覆盖范围和抬高量随头骨定义。
function veil(T,patch){
 // 起点、终点、横向偏转、开始和结束进度、半宽、离面高度、透光。
 const paths=[
  [-.92,-.7,.085,.102,.74,2.02,2.09,.68],[-.56,-.89,.068,.11,.89,1.14,2.46,.83],
  [-.55,-.29,-.116,.077,.67,2.47,2.53,.59],[-.32,-.53,.024,.21,.83,.49,3.18,.73],
  [-.13,-.05,.079,.043,.67,1.27,2.51,.74],[-.09,-.13,-.082,.27,.96,.62,2.23,.44],
  [.18,-.074,.077,.11,.67,1.68,2.12,.71],[.11,.26,-.046,.17,.79,.56,2.54,.54],
  [.29,.31,.042,.16,.92,1.63,2.34,.82],[.43,.52,.082,.085,.62,1.84,2.33,.76],
  [.74,.45,-.083,.084,.74,2.19,2.68,.49],[.56,.73,.113,.11,.87,.96,2.67,.65],
  [.93,.73,-.019,.091,.8,2.06,2.48,.57],[.82,.95,.043,.15,.89,1.27,2.28,.54]
 ]
 for(const [index,[start,end,shift,from,to,width,rise,light]] of paths.entries()){
  patch(55,7,light,index,32,6,(s,t)=>{
   // 发际向后分层交错，外层跨过鬓角，在耳上方逐渐收紧。
   const arch=sin(PI*t),q=mix(start,end,t)+arch*shift
   const v=mix(from,to,t)
   const p=scalp(T,q,v)
   const a=scalp(T,q+.001,v).sub(scalp(T,q-.001,v)).normalize()
   const d=scalp(T,q,v+.001).sub(scalp(T,q,v-.001))
   const n=a.clone().cross(d).normalize()
   const angle=(s-.5)*PI*2
   const profile=.017+arch*(.92+.22*sin(5*t+index))
   // 外层绕过相邻发束再埋回去。近额、耳上抬离的距离随扎紧程度逐渐减小。
   const archLift=ease(.015,.15,v)*(1-ease(.43,.68,v))*(.47+.31*cos(4.2*index))
   p.addScaledVector(a,width*profile*(1+1.05*archLift)*sin(angle))
   p.addScaledVector(n,-.71+rise*arch*(1+archLift)+(.35+.33*archLift+.17*width)*profile*cos(angle))
   return [p,s,t]
  })
 }
}
// 发髻下垂的里层跨过左右两片背发。两侧沿用原有披发骨链，中缝处把风动分摊到左右。
function nape(T,patch){
 const guides=[
  [[-8,930,-45],[-12,901,-47],[-16,852,-66],[-19,798,-92],[-26,712,-118],[-21,629,-143],[-30,566,-157],[-32,515,-147]],
  [[2,928,-47],[0,900,-49],[2,859,-65],[6,781,-98],[-3,709,-126],[3,650,-143],[-3,565,-154],[1,481,-146]],
  [[8,932,-43],[9,903,-48],[17,850,-70],[24,792,-91],[19,719,-116],[25,646,-135],[17,579,-143],[21,524,-140]]
 ]
 for(const [i,path] of guides.entries()){
  const curve=new T.CatmullRomCurve3(path.map(p=>new T.Vector3(...p)))
  patch(55,8,[.58,.81,.65][i],i,42,16,(s,t)=>{
   const p=curve.getPoint(t),d=curve.getTangent(t)
   // 根在髻下，腰部藏进旧背发之间，末端轻薄地接住分叉。
   p.z+=ease(.16,.58,t)*(12+3*cos(5*t+i))
   const n=new T.Vector3((i-1)*.42,0,-1)
   const b=d.clone().cross(n).normalize(),u=b.clone().cross(d).normalize()
   const w=.005+ease(.005,.22,t)*(1-ease(.57+.044*i,.999,t))
   const th=PI*2*(s-.5)+.35*sin(6*t+i)
   p.addScaledVector(b,(15.5+5*sin(PI*t))*w*sin(th)).addScaledVector(u,(6+.73*i)*w*cos(th))
   return [p,s,t]
  })
 }
}
// v040 的额鬓导线只用于计算绑定空间的横向坐标。发面的行列和取样坐标沿用原版，
// 在此空间判定松发归属，发根抬高、发梢前移时，亮点仍跟着原先那一绺头发。
const bindGuides={
 5:[[3.5,947,74,2.7,1.9],[.7,956,81,4.2,3.1],[-10,965,84.2,5.7,3.7],[-22,961.8,82,6.7,4.1],[-33,950.2,75,7.1,4.6],[-38,934,69,5.8,3.6],[-39,916,66,4.1,2.6],[-37.5,894,63,1.69,.87],[-35,875,58,.06,.08]],
 57:[[3,952,72,1.4,1.1],[-5,961,80.4,4.7,3.6],[-15,968,77,6.4,3.6],[-30,960,72,6.9,4.1],[-41,944,63,6.5,3.7],[-43,927,56,4.4,2.7],[-42,916,54,2.2,1.55],[-40,904,52,.08,.07]],
 60:[[-5,954,75,.9,.7],[-19,967,71,3.6,3],[-32,961,65,5.1,4.2],[-42,949,55,6.3,3.4],[-47,933,46,5.7,3.3],[-47,920,41,3.2,2.5],[-46,914,41,1.66,1.3],[-44.6,906,40,.05,.06]],
 8:[[2,947,73.4,2.4,1.3],[11,954,77,3.4,3],[21,956,76,4.3,3.2],[31,950,71,4.7,3.5],[36,937,65,4.2,3.2],[38.5,921,61,3.1,2.2],[36,911,57,1.1,.8],[34,896,55,.055,.07]],
 58:[[3,947,73.3,2,1.2],[13,958,77,4.7,3.1],[24,963,73,6.5,4.3],[35,955,65,6.4,3.7],[42,942,56,6.2,3.4],[44,924,48,5.7,3.7],[43,914,47,2.31,1.65],[41,905,46,.09,.07]],
 61:[[6,951,72,2,1.3],[19,962,73,4,3],[31,962,62,5.8,3.9],[41,952,53,6.4,4],[46,939,43,6,3.4],[47,923,36,4.2,2.9],[46,915,35,1.8,1.2],[45,912,31,.08,.07]]
}
function sections(T,id,points,bind=false){
 const bun=id===3
 const curve=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x,y,z)))
 const sizes=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(p[3],p[4],0)),false,'catmullrom',.36)
 return Array.from({length:49},(_,j)=>{
  const t=j/48
  const c=curve.getPoint(t),d=curve.getTangent(t),size=sizes.getPoint(t)
  const n=bun?new T.Vector3(1,0,0):new T.Vector3(.84*c.x,Math.max(0,c.y-928)*.88,c.z-13).normalize()
  const across=d.clone().cross(n).normalize()
  if(!bun&&!bind){
   // 发束翻到耳前时，宽面从额头顺势转到侧面。梢部的截面松开，留出眼尾。
   const turn=ease(.27,.72,t)*(1-.58*ease(.81,1,t))
   const twist=id===8 ? .76 : id===5 ? -.28 : (id===58||id===61 ? .34 : -.25)
   across.applyAxisAngle(d,turn*twist)
  }
  const up=across.clone().cross(d).normalize()
  return {c,across,up,w:bun?size.y:size.x,h:bun?size.x:size.y}
 })
}
export function groom(T,patch){
 underLocks(T,patch)
 veil(T,patch)
 nape(T,patch)
 for(let j=0;j<divisions.length-1;j++){
  const l=divisions[j],r=divisions[j+1]
  patch(55,1,.58+.18*sin(6*(l+r)+.75),j,52,10,(s,t,row,bind)=>{
   // 细发可顺皮面越过原来的分缝，顶发两侧止于鬓线。
   const q=Math.max(-1,Math.min(1,mix(l,r,s)))
   return [scalp(T,q,t,bind),s,t,crownFlow(q,t)]
  })
 }
 for(const [id,tone,points] of shapes){
  const bun=id===3
  const rows=sections(T,id,points)
  const rest=bun ? rows : sections(T,id,bindGuides[id],true)
  const point=(angle,j,spread=1,bind=false)=>{
   const {c,across,up,w,h}=(bind?rest:rows)[j]
   return c.clone().addScaledVector(across,sin(angle)*w*spread).addScaledVector(up,cos(angle)*h*spread)
  }
  patch(bun?55:id,bun?3:2,tone,id,48,20,(s,t,j,bind)=>{
   const angle=(s-.5)*2*PI
   const roll=bun?0:(.37*sin(4*t+id)+.09*cos(10*t+id))
   return [point(angle+roll,j,1,bind),s,t]
  })
  if(bun)continue
  if(id===5||id===8){
   // 偏分的翻折处露出短根，细缕向不同高度并入主鬓。起点与末端收在下层。
   const sign=id===5?-1:1
   for(const [i,[side,len,height]] of [[.55,23,1.78],[-.5,16,2.52],[1.39,28,1.16],[-1.25,21,1.45],[.16,12,2.01]].entries()){
    patch(id,2,.69+.22*sin(i*2.19+id),id+15+i,len,5,(s,t,j)=>{
     const angle=(s-.5)*2*PI
     const lift=sin(PI*t)
     const a=side*sign-.56*sign*lift+.29*sin(i+t*5.4)
     const p=point(a,j,.65+(.45+.15*sin(i*3.9))*lift)
     p.addScaledVector(rows[j].up,height*lift)
     // 起点落到主束内侧的发际，再贴着翻折处并回去。
     const inside=(1-ease(0,.64,t))*(1-t)
     p.x+=sign*inside*(1.77*i-.68)
     p.y-=lift*(1.95+1.21*cos(i*3))
     p.z-=inside*inside*(i*.59+1.4)
     const width=.017+(.187+.067*sin(i*3.3))*lift
     p.addScaledVector(rows[j].across,width*cos(angle)).addScaledVector(rows[j].up,width*sin(angle))
     return [p,s,t*.76]
    })
   }
  }
  for(const [k,dir] of [-1,1].entries()){
   const steps=id<10?47-k:38+(id+3*k)%8
   patch(id,2,k?.64:.84,id+7+k,steps,5,(s,t,j)=>{
    const angle=(s-.5)*PI*2,side=dir*(.83+.54*sin(5.23*t+.71*id))
    const spread=.85+(.28+.26*sin(5*t+id+dir))*sin(PI*t)
    const p=point(side,j,spread)
    const lift=sin(PI*t)
    p.addScaledVector(rows[j].up,(id<10?1.65:.79)*lift*lift)
    const wispy=(.051+(id<10?.42:.23)*lift)*(1-ease(.74,1,t))
    p.addScaledVector(rows[j].across,wispy*cos(angle)).addScaledVector(rows[j].up,wispy*sin(angle))
    return [p,s,t]
   })
  }
 }
}
