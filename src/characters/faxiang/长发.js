// 沿 45/47 号后发和 46/49 号前发的真实环边生细束。第一个点落在根内。
// 三维主束保留原有遮挡。丝径低于像素时，展开到像素足迹并等比例减弱覆盖率。
import {ears} from './绕耳.js'
import {mist,dq} from './灵体.js'
const vert=mist+dq+`
uniform float uH,uLamp;
attribute vec4 joints,weights,twist;
attribute vec3 fibre,grain;
varying vec4 tone;
varying vec3 path;
varying float width;
void main(){
 vec4 refQ=texelFetch(uBones,ivec2(0,int(joints.x)),0);
 vec4 q=vec4(0.),d=vec4(0.);
 four(joints,weights,refQ,q,d);
 vec3 p=pose(position,q,d);
 vec3 T=normalize(qrot(normalize(q),fibre));
 float s=twist.x,t=twist.z;
 float a=grain.x,b=grain.y,g=grain.z;
 float back=step(.0001,twist.w);
 float tau=uT*(1.74+.16*g)-s*8.36+6.28*a;
 float fade=s*s*(1.83-.87*s);
 float w=abs(twist.w)*fade*uWind*min(1.18,uGust);
 p+=w*vec3(.67*sin(tau)+.34*sin(1.74*tau+.11*a),.74*cos(tau+.47)+.12*sin(1.53*tau),-.56+.67*sin(1.14*tau));
 vec3 V=normalize(uViewer-p);
 vec3 dir=cross(T,V);
 float proj=length(dir);
 float z=-(modelViewMatrix*vec4(p,1.)).z/length(modelMatrix[0].xyz);
 float px=max(.00001,z)/(max(uH,160.)*projectionMatrix[1][1]);
 float rad=t*(.38+.74*pow(max(0.,sin(3.14159*pow(s,.77))),.57))*(1.-smoothstep(.844,1.,s));
 float footprint=max(px*1.83,rad);
 vec3 v=p+dir*(footprint*twist.y/max(.03,proj));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
 vec3 light=normalize(uSource-p);
 vec3 H=normalize(light+V);
 float glint=pow(sat(1.-sq(dot(T,H))),7.5);
 float passage=bell(length(p-uSource),.216);
 float lift=pow(sat(.5+.5*cos(tau*.67+g)),4.);
 float pulse=sat(.39+.52*b+.23*g+.13*sin(s*9.2+6.28*a));
 vec3 jade=mix(vec3(.008,.259,.162),vec3(.052,.714,.449),g);
 vec3 glass=vec3(.59,1.,.831);
 float sun=(.63*lift+.45*glint+.92*passage)*uLamp;
 vec3 lightness=mix(jade,glass,.05+.53*sq(pulse)+.23*passage)*(.19+.57*pulse+.29*sun);
 lightness+=vec3(.27,1.,.676)*(.244*sun+.084*g);
 vec3 groove=vec3(.004,.087,.067)*(.58+.96*lift+.27*glint);
 vec3 col=mix(groove,lightness,smoothstep(.224,.44,b));
 col*=mix(vec3(.54,.79,.66),vec3(.55,.98,.87),back)*mix(vec3(1.),vec3(.59,.86,.77),uWarm);
 float coverage=min(1.,rad/footprint)*smoothstep(.054,.154,z)*smoothstep(.03,.41,proj);
 coverage*=smoothstep(.017,.11,s)*smoothstep(.0,.127,density(p,position));
 path=position;width=twist.y;
 float loop=bell(position.y-.893,.041)*bell(abs(position.x)-.045,.016)*bell(position.z-.019,.021);
 col*=1.-.73*loop;
 tone=vec4(col*vec3(.659,.941,.927)*(.27+.77*smoothstep(.136,.72,b)),coverage*(1.-.29*loop)*mix(.72,.75,back)*(1.-smoothstep(.321,.688,uBreak)));
}`
const frag=mist+`
varying vec3 path;
varying float width;
varying vec4 tone;
void main(){
 float a=1.-smoothstep(.043,.99,abs(width));
 vec4 grain=texture(uNoise,path*vec3(9.4,2.19,7.11)+uT*vec3(.009,-.11,.014));
 vec3 col=mix(tone.rgb,vec3(.203,.857,.593),.19)*(.75+.49*grain.g)+vec3(.43,1.,.81)*pow(grain.a,13.)*uDust*1.4;
 float turn0=smoothstep(27.,29.,uNow)*(1.-smoothstep(34.41,35.8,uNow));
 float silver0=pow(grain.g,3.)+.63*pow(grain.a,7.)*uDust;
 col+=vec3(.137,1.13,.851)*turn0*(.066+.31*silver0+.13*grain.b)*(.43+.49*grain.r);
 gl_FragColor=vec4(col*uSpirit,a*tone.a*.67);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function batches(m){
 const g=m.geometry,a=g.attributes
 const inv=[],next=[],cols=[]
 for(let i=0;i<a._fx.count;i++)inv[a._fx.getY(i)]=i
 const index=g.index.array
 for(let i=0;i<index.length;i+=3){
  const x=a._fx.getY(index[i]),y=a._fx.getY(index[i+1]),z=a._fx.getY(index[i+2])
  const lo=Math.min(x,y,z),hi=Math.max(x,y,z)
  next[lo]=Math.max(next[lo]||0,hi)
  if(y===x+1&&z>y+2)cols[x]=z-x-1
 }
 const parts=[]
 let start=0,max=-1
 for(let i=0;i<inv.length;i++){
  max=Math.max(max,next[i]||0)
  if(max!==i)continue
  const n=i-start+1,c=cols[start]
  if(n>=90&&n%c===0&&c>=5&&c<=8)parts.push([start,n/c,c])
  start=i+1
 }
 return {a,parts,inv}
}
export function locks({T,make,meshes,common,random}){
 const geom=new T.BufferGeometry(),rnd=random(5742)
 const data={position:[],fibre:[],grain:[],weights:[],joints:[],twist:[]},idx=[]
 const xyz=()=>new T.Vector3(),tau=2*Math.PI
 let total=0
 for(const id of [47,45,46,49]){
  const rear=id===47||id===45
  const m=meshes.find(v=>v.userData.part===id)
  const {a,parts,inv}=batches(m)
  const section=new Float32Array(a.position.count*4)
  if(parts.length!==(rear?22:7)||m.userData.sets!==1)throw Error('发束标架已变 '+id+' '+parts.length)
  for(const [start,count,c] of parts){
   const rings=[]
   for(let j=0;j<count;j++){
    const row=[],center=xyz()
    for(let k=0;k<c;k++){
     const index=inv[start+j*c+k]
     const p=xyz().fromBufferAttribute(a.position,index)
     center.add(p);row.push({index,p})
    }
    rings.push({center:center.divideScalar(c),row})
   }
   const tuft=rnd(),curl=rnd()*tau
   // 同一缕从根到末梢只有一个色阶。贴图拆点使用相同的截面坐标。
   for(let j=0;j<count;j++)for(let k=0;k<c;k++){
    const i=start+j*c+k
    section.set([Math.cos(tau*k/c),Math.sin(tau*k/c),j/(count-1),.26+.74*tuft],i*4)
   }
   const n=id===47?12:rear?6:11
   for(let i=0;i<n;i++){
    const first=c*((i+.92*rnd())/n),paths=[]
    const spread=.96+.38*rnd(),fluff=i===1&&tuft>.45
    const bend=fluff?.44+.19*rnd():.108+.179*rnd()
    const shade=.34*tuft+.66*rnd(),ph=rnd(),silk=rnd()
    const r0=(.000138+.000479*rnd()**2)*(id===47?1.46:rear?1.08:.91)
    const drift=(fluff?.012:.0021+.0021*rnd())*(rear?1.:-.13)
    for(let j=0;j<count;j++){
     const {center,row}=rings[j],s=j/(count-1)
     const q=first+c+bend*Math.sin(5.32*s+curl+.51*ph)+.078*Math.sin(13*s+curl)
     const u=q-Math.floor(q),p=row[Math.floor(q)%c],v=row[(Math.floor(q)+1)%c]
     const d=p.p.clone().lerp(v.p,u).sub(center)
     const aim=center.clone().addScaledVector(d,spread*(.11+1.03*Math.min(1.,s*12)))
     if(d.length()>.00001){
      const wisps=(.00028+.0019*silk+.00067*Math.sin(9.74*s+curl))*(rear?1.:.57)
      aim.addScaledVector(d.normalize(),Math.sin(s*Math.PI)*(fluff?.0071:wisps))
     }
     paths.push([aim,u<.5?p.index:v.index])
    }
    for(let j=0;j<count;j++){
     const [p,k]=paths[j],h=paths[Math.min(j+1,count-1)][0].clone().sub(paths[Math.max(j-1,0)][0]).normalize()
     const at=data.position.length/3
     for(const side of [-1,1]){
      data.position.push(p.x,p.y,p.z)
      data.fibre.push(h.x,h.y,h.z)
      data.grain.push(ph,shade,silk)
      data.twist.push(j/(count-1),side,r0,drift)
      for(let l=0;l<4;l++){data.weights.push(a.skinWeight.getComponent(k,l));data.joints.push(a.skinIndex.getComponent(k,l))}
     }
     if(j>0)idx.push(at-2,at-1,at,at,at-1,at+1)
    }
    total++
   }
  }
  const flow=new Float32Array(a.position.count*4)
  for(let j=0;j<a.position.count;j++){
   const k=a._fx.getY(j)*4
   flow.set(section.subarray(k,k+4),j*4)
  }
  m.geometry.setAttribute('_fx',new T.Float32BufferAttribute(flow,4))
 }
 total+=ears({T,data,idx,meshes,random})
 for(const [name,v] of Object.entries(data))geom.setAttribute(name,new T.Float32BufferAttribute(v,['fibre','grain','position'].includes(name)?3:4))
 geom.setIndex(idx)
 const m=make(geom,vert,frag,42)
 m.name='前缕与背发 · '+total+' 束生丝'
 m.material.blending=T.NormalBlending
 m.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 return a=>{m.visible=a.birth>-.39&&a.breakup<1.31}
}
