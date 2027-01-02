import {mist,dq} from './灵体.js'
import {groom} from './拢鬓.js'
import {hairSurface} from './发色.js'

// 将新发面放回各自的原分件。首面深度和颜色共享几何，风场、签名和原始骨骼表都不变。
// 原第 75 件保留为贴头暗层。金簪、原髻的簪饰及第 06 件混合网格不参加重梳。
export function buildLocks(T,filaments){
 const batches=new Map()
 groom(T,(id,kind,tone,seed,rows,cols,at)=>{
  filaments?.lay(id,kind,tone,seed,rows,cols,at)
  if(!batches.has(id))batches.set(id,{position:[],uv:[],flow:[],index:[],swing:[]})
  const g=batches.get(id),offset=g.swing.length
  for(let j=0;j<=rows;j++)for(let k=0;k<=cols;k++){
   const [p,u,v,flow=0]=at(k/cols,j/rows,j)
   const i=offset+j*(cols+1)+k
   const d=Math.min(1,Math.max(0,(945-p.y)/58))
   const fall=Math.min(1,Math.max(0,(900-p.y)/(kind===6?57:52)))
   const w=kind===2?d*d*(3-2*d):kind===4||kind===6?fall*fall*(3-2*fall):0
   g.position.push(.001*p.x,.001*p.y,.001*p.z)
   g.uv.push(u,v);g.flow.push(kind,seed,tone,flow);g.swing.push(w)
   if(j&&k){
    const a=i-cols-2,b=a+1,c=i-1
    g.index.push(a,b,c,c,b,i)
   }
  }
 })
 return batches
}

export function crown({T,meshes,make,common,random}){
 const parts=new Map(meshes.map(m=>[m.userData.part,m]))
 const skull=parts.get(75).skeleton
 const boneOf=name=>{
  const ix=skull.bones.findIndex(b=>b.userData.bone===name)
  if(ix<0)throw Error('发束缺少骨骼 '+name)
  return ix
 }
 const head=boneOf('Head'),left=boneOf('Locks1.L'),right=boneOf('Locks1.R')
 const lTemple=boneOf('Temple1.L'),rTemple=boneOf('Temple1.R')
 const lEnd=boneOf('Locks2.L'),rEnd=boneOf('Locks2.R')
 const stars=hairStars(T,head,random(40670))
 const filaments=threads(T,head,random(3753),boneOf,stars)
 for(const [id,g] of buildLocks(T,filaments)){
  const mesh=parts.get(id),geo=new T.BufferGeometry()
  const bone=boneOf(id===5||id===57||id===60?'Bangs.R':'Bangs.L')
  if(mesh.userData.sets!==1||mesh.skeleton.bones[head].userData.bone!=='Head')throw Error('发束骨架不匹配 '+id)
  const joints=[],weights=[]
  for(const [i,w] of g.swing.entries()){
   if(g.flow[i*4]===8){
    const y=g.position[i*3+1]
    const blend=x=>{const a=Math.min(1,Math.max(0,x));return a*a*(3-2*a)}
    const low=blend((.77-y)/.166),upper=blend((.904-y)/.065)
    const leftShare=blend(.5+g.position[i*3]/.078)
    const a=leftShare,b=1-a
    if(y>.77){
     joints.push(head,left,right,0)
     weights.push(1-upper,a*upper,b*upper,0)
    }else{
     joints.push(left,right,lEnd,rEnd)
     weights.push(a*(1-low),b*(1-low),a*low,b*low)
    }
    continue
   }
   const rt=g.position[i*3]<0
   const second=g.flow[i*4]===4?(rt?right:left):g.flow[i*4]===6?(rt?rTemple:lTemple):bone
   joints.push(head,second,0,0);weights.push(1-w,w,0,0)
  }
  geo.setIndex(g.index)
  geo.setAttribute('position',new T.Float32BufferAttribute(g.position,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(g.uv,2))
  geo.setAttribute('_fx',new T.Float32BufferAttribute(g.flow,4))
  geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joints,4))
  geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4))
  geo.computeVertexNormals()
  mesh.geometry.copy(geo)
  mesh.material.fragmentShader=hairSurface
 }
 for(const id of [75,45,46,47,48,49,52,53,54,56,59]){
  parts.get(id).material.fragmentShader=hairSurface
 }
 const hair=make(filaments.create(),vert,frag,42)
 hair.name='半束盘发 · v038 交叠细丝'
 hair.material.blending=T.NormalBlending
 hair.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 const sparks=make(stars.create(),starVert,starFrag,43,true)
 sparks.name='半束盘发 · v040 发间星芒'
 sparks.onBeforeRender=hair.onBeforeRender
 return (a,opts)=>{
  hair.visible=a.birth>-.392&&a.breakup<.49
  sparks.visible=hair.visible&&opts.dust
 }
}

// 顺着同一个椭圆截面抽丝。发根埋入原束，只有少数边丝的梢部能离开表面。
// 轴线和体积发束使用相同的双四元数，抬头、前倾与转身时没有第二套姿态。
const vert=mist+dq+`
uniform float uH,uLamp;
attribute vec4 lock;
attribute vec4 comb;
attribute vec3 tangent0;
attribute vec2 hairBone;
varying vec4 vBeam;
varying vec2 vCoord;
varying vec3 vRest0;
void main(){
 vec4 ref=texelFetch(uBones,ivec2(0,int(hairBone.x)),0);
 vec4 q=vec4(0.),d=vec4(0.);
 joint(hairBone.x,1.-comb.z,ref,q,d);
 joint(hairBone.y,comb.z,ref,q,d);
 vec3 p=pose(position,q,d);
 vec3 tangent=qrot(normalize(q),tangent0);
 float s=lock.x;
 float sway=comb.w*uWind*uGust*s*s;
 p+=sway*vec3(.00084*sin(uT*2.19+comb.y+s*3.),.00026,-.00081);
 vec3 dir=normalize(uViewer-p),axis=cross(dir,tangent);
 float proj=length(axis);
 float z=-(modelViewMatrix*vec4(p,1.)).z/length(modelMatrix[0].xyz);
 float px=max(.000001,z)/(max(160.,uH)*projectionMatrix[1][1]);
 float r=lock.z*(.08+.93*pow(max(0.,sin(3.14159*s)),.46));
 float width=max(1.53*px,r);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p+axis*(width*lock.y/max(.02,proj)),1.);
 float sun=bell(length(p-uSource)-.034,.124)*uLamp;
 float shine=pow(sat(1.-sq(dot(tangent,normalize(dir+normalize(uSource-p))))),6.);
 float spot=.51+.49*cos(s*8.3+comb.y+.87*sin(uT*.71+comb.y));
 float ink=smoothstep(.248,.811,comb.x+.108*spot);
 vec3 c=mix(vec3(.0006,.016,.013),vec3(.134,.755,.461),ink*ink);
 c+=vec3(.45,.87,.702)*sq(sq(ink))*(.104+.47*spot+.216*sun+.19*shine);
 c*=.054+.96*smoothstep(.051,.278,s);
 float alpha=smoothstep(.02,.41,proj)*min(1.,r/width)*lock.w;
 alpha*=smoothstep(.042,.193,s)*(1.-smoothstep(.814,.99,s))*smoothstep(.014,.129,density(p,position))*(1.-smoothstep(.018,.487,uBreak));
 vBeam=vec4(c,alpha);vCoord=lock.xy;vRest0=position;
}`
const frag=mist+`
varying vec4 vBeam;
varying vec2 vCoord;
varying vec3 vRest0;
void main(){
 vec4 g=texture(uNoise,vRest0*15.+vec3(-.022,.038,-.023)*uT);
 float a=vBeam.a*(1.-smoothstep(.19,.979,abs(vCoord.y)));
 float cold=1.-smoothstep(26.45,29.18,uNow);
 float sharp=smoothstep(.46,.76,.65*g.a+.35*g.g);
 float dust=pow(g.a,6.)*uDust;
 vec3 col=vBeam.rgb*(.56+.68*g.g)+vec3(.85,1.23,1.13)*dust;
 col+=vec3(.67,1.54,1.05)*cold*(.07+.71*sharp+1.15*dust)*smoothstep(.018,.49,vBeam.g);
 col*=1.-.33*smoothstep(7.18,8.95,uNow)*(1.-smoothstep(10.56,13.41,uNow));
 gl_FragColor=vec4(col*uSpirit,a);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

// 粒子锚在梳好的发面，使用独立的随机序列，保持原细丝的走向与风动。
// 峰顶较密，两鬓与耳后零落。每条路径上的亮点随对应的发骨运动。
function hairStars(T,head,rnd){
 const pos=[],normals=[],ties=[],seeds=[]
 function lay(kind,rows,at,joint){
  const top=kind===1,front=kind===2
  if(!top&&!front&&kind!==4&&kind!==6)return
  const lanes=top?5:front?7:2
  for(let i=0;i<lanes;i++){
   const lane=(i+rnd())/lanes,phase=6.28318*rnd()
   const count=Math.floor((top?11:front?10:7)*(.54+rnd()))
   for(let k=0;k<count;k++){
    const t=.046+.836*rnd(),j=Math.floor(t*rows)
    const u=lane+.042*Math.cos(phase+t*6.72)+.068*(rnd()-.5)
    const s=top?Math.min(.996,Math.max(.004,u)):.22+.56*u
    const sample=(x,r,bind=false)=>at(x,r/rows,r,bind)[0]
    const p=sample(s,j).lerp(sample(s,j+1),t*rows-j)
    const across=sample(s+.003,j).sub(sample(s-.003,j))
    const tangent=sample(s,j+1).sub(sample(s,j-1))
    const n=across.cross(tangent).normalize()
    const f=top?0:Math.min(1,Math.max(0,front?(945-p.y)/58:(900-p.y)/(kind===6?57:52)))
    // 只在绑定空间划分离丝区，变形后的坐标仍用于贴附和运动。
    const bindX=(top||front) ? sample(s,j,true).lerp(sample(s,j+1,true),t*rows-j).x : p.x
    const loose=Math.abs(bindX)>32&&rnd()<.36
    pos.push(.001*p.x,.001*p.y,.001*p.z)
    normals.push(n.x,n.y,n.z)
    ties.push(head,joint,f*f*(3-2*f))
    seeds.push(rnd()*6.28318,rnd(),rnd(),loose?.45+.55*rnd():0)
   }
  }
 }
 function create(){
  const geo=new T.BufferGeometry()
  for(const [k,v,n] of [['position',pos,3],['normal',normals,3],['tie',ties,3],['seed',seeds,4]]){
   geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
  }
  return geo
 }
 return {lay,create}
}

const starVert=mist+dq+`
uniform float uH,uLamp;
attribute vec3 tie;
attribute vec4 seed;
varying float energy;
void main(){
 vec4 ref=texelFetch(uBones,ivec2(0,int(tie.x)),0);
 vec4 q=vec4(0.),d=vec4(0.);
 joint(tie.x,1.-tie.z,ref,q,d);
 joint(tie.y,tie.z,ref,q,d);
 vec3 root=pose(position,q,d);
 vec3 axis=qrot(normalize(q),normal);
 float air=seed.w,cycle=fract(uT*(.22+.18*seed.z)+seed.y);
 float facing=dot(axis,normalize(uViewer-root));
 vec3 p=root+axis*(.00054+.00081*seed.z+.025*air*cycle);
 p.y+=air*cycle*.007;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float depth=-mv.z/length(modelMatrix[0].xyz);
 float diameter=.00106+.00109*sq(seed.y)+.00119*air;
 diameter*=1.-.21*smoothstep(10.,13.,uNow);
 float px=.5*uH*projectionMatrix[1][1]*diameter/max(.03,depth);
 gl_PointSize=clamp(px,2.65,13.);
 gl_Position=projectionMatrix*mv;
 float phase=.5+.5*sin(seed.x+uT*(1.8+2.47*seed.z));
 float flare=.64+1.92*sq(phase)+.55*seed.y;
 float show=smoothstep(-.26,.16,facing)*smoothstep(.012,.181,density(root,position));
 show*=1.-smoothstep(.018,.482,uBreak);
 show*=1.-.87*smoothstep(26.5,30.3,uNow);
 show*=1.-.62*smoothstep(16.62,18.,uNow)*(1.-smoothstep(18.54,20.3,uNow));
 if(air>0.)show*=(.68+.55*(1.-smoothstep(9.,14.,uNow)))*sin(3.14159*cycle)*(1.-smoothstep(.49,.92,facing));
 energy=flare*show*sq(sat(px/gl_PointSize))*(.69+.54*uLamp)*uSpirit*uDust;
}`
const starFrag=`
varying float energy;
void main(){
 vec2 u=2.*gl_PointCoord-1.;
 float r=dot(u,u);
 float spot=(exp(-10.2*r)+.092*exp(-3.2*r))*(1.-smoothstep(.69,1.,r));
 gl_FragColor=vec4(vec3(.86,1.31,1.15)*energy*spot,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`

function threads(T,head,rnd,boneOf,stars){
 const pos=[],dirs=[],lock=[],comb=[],bone=[],indices=[]
 function lay(id,kind,tone,seed,rows,cols,at){
  if(cols<7||kind===8)return
  const cap=kind===1,fringe=kind===2,neck=kind===4||kind===6
  const n=cap?29+Math.round(7*Math.sin(1.71*seed)):fringe?(id<10?89:58):neck?(kind===4?11:9):kind===3?77:13
  let joint=head
  if(fringe)joint=boneOf(id===5||id===57||id===60?'Bangs.R':'Bangs.L')
  if(neck)joint=boneOf((kind===4?'Locks1.':'Temple1.')+(at(.5,.5,rows/2)[0].x<0?'R':'L'))
  stars.lay(kind,rows,at,joint)
  for(let i=0;i<n;i++){
   const u=(i+rnd())/n,r=rnd(),ph=rnd()*Math.PI*2
   const wisp=(fringe||cap)&&rnd()<(fringe?.112:.067)
   const lane=.5+.5*Math.cos(u*(fringe?17.8:7.3)+seed*2.914)
   const shade=.435*rnd()+.14*tone+.246*lane+(fringe?.061:neck?.078:.023)
   const radius=(.000068+.000222*r*r)*(wisp?.73:1.)
   const lift=wisp?1.26+2.28*r:neck?.68+.86*r:.49+.74*r
   const path=[]
   // 顶发靠邻束的发面支撑。绺内的细发小幅横移，较松的几根可跨过分界再贴回去。
   const drift=cap?(wisp?.61:.18+.17*r):fringe?.06:.04
   const sample=(x,t,j)=>at(cap?x:Math.min(.99999,Math.max(.00001,x)),t,j)[0]
   for(let j=0;j<=rows;j++){
    const t=j/rows,arch=Math.sin(Math.PI*t)
    const s=u+drift*(Math.cos(t*5.7+ph)+.43*Math.sin(8.4*t+.7*ph))*arch
    const p=sample(s,t,j)
    const d=sample(s+.002,t,j).sub(sample(s-.002,t,j))
    const a=Math.max(0,j-1),b=Math.min(rows,j+1)
    const tangent=sample(s,b/rows,b).sub(sample(s,a/rows,a))
    const normal=d.cross(tangent).normalize()
    p.addScaledVector(normal,-.26+(lift+.33*Math.cos(t*8.41+ph))*arch**.65)
    path.push(p)
   }
   for(let j=0;j<=rows;j++){
    const t=j/rows,p=path[j],d=path[Math.min(rows,j+1)].clone().sub(path[Math.max(j-1,0)]).normalize()
    const f=Math.max(0,Math.min(1,neck?(900-p.y)/(kind===6?57:52):(945-p.y)/58))
    const i0=pos.length/3
    for(const side of [-1,1]){
     pos.push(.001*p.x,.001*p.y,.001*p.z);dirs.push(d.x,d.y,d.z)
     lock.push(t,side,radius,.57+.29*r)
     comb.push(shade,ph,fringe||neck?f*f*(3-2*f):0,wisp&&fringe?1:0)
     bone.push(head,joint)
    }
    if(j)indices.push(i0-2,i0-1,i0,i0,i0-1,i0+1)
   }
  }
 }
 function create(){
  const geo=new T.BufferGeometry()
  for(const [k,v,n] of [['position',pos,3],['tangent0',dirs,3],['lock',lock,4],['comb',comb,4],['hairBone',bone,2]]){
   geo.setAttribute(k,new T.Float32BufferAttribute(v,n))
  }
  geo.setIndex(indices)
  return geo
 }
 return {lay,create}
}
