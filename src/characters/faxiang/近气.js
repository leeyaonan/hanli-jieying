// 同一取源三角面上的散射团、离体涡丝与明暗碎点。按绝对时间重建，支持倒拖。
import {mist} from './灵体.js'
import {rail} from './星尘.js'
const io=mist+`
uniform float uWell,uLamp,uEcho,uH;
uniform vec3 uFocus;
uniform mat4 uChest;
varying vec3 X,Y;
varying vec2 st;
varying vec4 shade;
varying vec3 stage;
const vec3 ice=vec3(.034,.684,1.);
const vec3 leaf=vec3(.009,.972,.573);
const vec3 pale=vec3(.646,1.,.84);
const vec3 gold=vec3(1.,.713,.232);
`
const v=io+rail+`
attribute vec4 life;
attribute vec3 rad;
void main(){
 int id=int(position.z);
 uvec4 src=source4(id,0);
 int part=int(src.y);
 int zone=int(src.x);
 vec3 O=unpackPos(source4(id,1));
 bool hair=zone==1,gem=zone==2,silk=zone==3,sleeve=zone==4,hand=zone==5,hem=zone==6||zone==7;
 bool face=zone==0;
 vec3 N,prevN;
 float q=life.x,delay=life.y,hue=life.z,weight=life.w;
 float age=fract(uT*(.331+.41*delay)+q);
 float order=fract(3.91*q);
 float sep=uBreak>0.?shed(O,O):49.;
 float escape=max(0.,uNow-sep);
 float pulse=.23+.77*sq(sin(3.141593*age));
 float wake=smoothstep(.0,.37,escape);
 float longHair=hair?(1.-smoothstep(.63,.87,O.y)):0.;
 vec3 fresh=peg(id,min(uNow,sep),N);
 vec3 prev=peg(id,min(uNow,sep)-.068,prevN);
 vec3 momentum=clamp((fresh-prev)/.068,-1.12,1.12);
 vec3 wind=vec3(-.191+.21*sin(uT*1.32),.307-.47*longHair,-1.29);
 vec3 lift=vec3(.547*sin(q*12.64),.76+.24*sin(7.3*order),.16*cos(21.2*order));
 vec3 toss=normalize(fresh-vec3(0.,.59,.0)+N*.283+lift*.317);
 vec3 wind0=wind*(.18+.52*uGust*uWind)+.49*lift+.31*toss+.29*N;
 wind0+=vec3((hem||sleeve?.28:.086)*sign(O.x),hem?-.12:.21,.07);
 vec3 dir=normalize(wind0+.34*momentum);
 float time=mix(.033,.214,q)*age;
 vec3 origin=fresh+N*rad.z;
 float flowMask=sat(.47+.28*order+.19*uWind*uGust);
 float gust=uGust*uWind;
 float dissip=1.-smoothstep(.23+.31*q,1.07+.47*q,escape);
 vec3 V=normalize(uViewer-origin);
 float near=1.-smoothstep(.066,.29,length(uViewer-origin));
 float rim=1.-abs(dot(N,V));
 float side=sat(.29+.73*rim);
 float sg=smoothstep(-.55,.29,dot(V,N));
 float bloom=bell(length(uSource-fresh),.166);
 float goldArm=silk||sleeve?smoothstep(.38,.77,O.y):0.;
 float bottom=hem||sleeve?1.-smoothstep(.27,.61,fresh.y):0.;
 float hold=bell(uNow-15.72,1.84);
 float rest=sat(1.+uBirth-.48*(1.-O.y));
 float appear=(smoothstep(-.11,.23,density(fresh,O)+uBreak));
 float core=.46+.52*uPower+.18*uShock+.65*uEcho+.39*wake;
 vec3 t=textureLod(uNoise,O*vec3(1.84,1.34,1.61)+vec3(.073,-.084,.065)*uT,0.).rgb;
 float pool=smoothstep(.275,.784,.55*t.x+.36*t.y+.219*t.z);
 float power=(.23+1.31*pool*pool)*(.46+.69*weight)*(.61+.79*side);
 float amp=0.;
 vec3 color=mix(leaf,ice,smoothstep(.12,.92,hue));
 if(hair){
  float local=1.-smoothstep(.061,.18,O.z);
  color=mix(leaf,pale,.06+.46*weight);
  amp=(.088+.27*bloom+.061*hold)*(.51+.61*side)*(.41+.76*local);
 }else if(gem){
  color=mix(pale,gold,smoothstep(.46,.87,hue));
  amp=.078+.164*bloom;
 }else if(silk){
  color=mix(ice,pale,.13+.53*weight);
  color=mix(color,gold,smoothstep(.67,.757,hue));
  amp=.124+.11*order+.092*hold+.11*bottom;
 }else if(hand){
  color=mix(leaf,gold,.071+.68*smoothstep(.78,.96,hue));
  amp=.064+.088*hold+.09*uEcho+.054*uWarm;
 }else if(sleeve){
  color=mix(leaf,ice,.13+.246*uWarm+.16*hue);
  color=mix(color,gold,smoothstep(.88,.94,hue));
  amp=.137+.053*order+.12*bottom+.23*uEcho+.069*hold;
 }else if(hem){
  amp=.084+.22*bottom+.189*uEcho;
  color=mix(leaf,ice,.186+.284*uWarm);
 }else{
  color=mix(leaf,pale,.23+.43*weight);
  amp=.083*(.33+.93*rim);
 }
 // 腕后残留的粉金气团和肩袖一起过前景，使用离开表面前的历史位置。
 float palm=(hand||sleeve?1.:0.)*smoothstep(.142,.266,fresh.x)*bell(fresh.y-.698,.124);
 float gustPass=bell(uNow-29.16,.636)*palm;
 #ifdef THREAD
 gustPass*=.084;
 #else
 gustPass*=hand?.46:1.08;
 #endif
 color=mix(color,mix(leaf,gold,smoothstep(.238,.8,hue)),.88*gustPass);
 amp=amp*(1.-.36*uWarm*(hem||sleeve?1.:0.))+.45*gustPass*(.29+order)*(.26+pool);
 float m=position.x,wing=position.y;
 vec3 a=origin;
 vec3 noise=textureLod(uNoise,a*3.04+vec3(.21,.15,-.36)*uT,0.).rgb-.5;
 float span=rad.x*(1.+.72*gustPass);
 float size=rad.y*(1.+.46*gustPass);
 float fizzle=1.;
 float alpha=1.;
 a+=(.21*dir+.08*noise)*rad.x*age*age;
 a+=escape*(.319*momentum+(.55+1.13*hue)*toss+.26*wind0)+.16*escape*escape*lift;
 float z=length(uViewer-a);
 float px=z/(projectionMatrix[1][1]*max(uH,180.));
 #ifdef THREAD
 float yaw=3.9*q+uT*(.31+.54*delay);
 float trail=(.14+.86*m)*(.61+.476*age);
 float twist=9.19*m-yaw+2.*t.y;
 vec3 axis=normalize(cross(dir,vec3(.41,1.,.37)));
 vec3 across=cross(axis,dir);
 vec3 tau=axis*sin(twist)+across*cos(twist);
 vec3 curv=dir+.26*axis*cos(twist)-.26*across*sin(twist);
 vec3 ray=dir*trail+(.016+.073*order)*tau+.097*noise;
 float lag=.016+trail*(.052+.161*delay);
 vec3 then=peg(id,min(uNow,sep)-lag,prevN);
 vec3 arc=then+(momentum*.57*lag)+N*rad.z;
 vec3 root=mix(a,arc,.37*trail*(1.-wake));
 float scale=span*(.61+.36*gust+.46*uShock+.81*escape+.32*uEcho);
 vec3 p=root+ray*scale;
 vec3 acrossV=cross(normalize(uViewer-p),curv);
 float dotA=length(acrossV);
 float width=size*(.21+.91*sin(3.14159*m))*(.61+.53*uEcho+.36*gust);
 float radius=max(width,px*2.19);
 alpha=(width/radius)*smoothstep(.11,.52,dotA);
 X=p+(acrossV/max(.052,dotA))*radius*wing;
 Y=vec3(size,q,age);
 float open=sq(sin(3.1415926*age));
 pulse*=open;
 amp*=1.46+.92*uEcho;
 #else
 vec3 axis=cross(V,dir);
 vec3 major=normalize(cross(axis,V)+vec3(.00001,0.,.00001));
 vec3 across=cross(V,major);
 float len=1.+.31*gust+.32*uEcho+.22*wake;
 vec3 center=a+(noise*.217+.12*dir)*span;
 float expand=.43+.58*smoothstep(.0,.87,age);
 float longAxis=span*(.52+.64*length(axis));
 X=center+(major*(m*longAxis)+across*(size*wing))*len*expand;
 Y=V*size;
 alpha*=.37+.61*sg;
 pulse=sq(sin(3.1415926*age));
 #endif
 float far=.82+.38*smoothstep(.51,1.42,length(uViewer-uFocus));
 float intensity=amp*power*core*pulse*alpha*far*appear*dissip*rest*smoothstep(.043,.247,z);
 st=position.xy;
 float leaving=smoothstep(42.8,44.22,uNow)*(1.-smoothstep(47.42,48.51,uNow));
 float passing=bell(uNow-29.09,.744);
 float staticSeal=bell(uNow-15.91,2.01);
 intensity*=1.-(sleeve?.316:hand?.19:.0)*passing-(hand?.23:.0)*staticSeal;
 shade=vec4(color,intensity*(1.-.756*leaving-.32*uWarm)*uField*uSpirit);
 stage=vec3(weight,q,hue);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(X,1.);
}`
const f=io+`
float groove(float a,float s) {
 float k=min(.21,fwidth(a)*.61);
 return bell(a,.0+s+k)*s/(s+k);
}
void main(){
 float m=st.x,n=st.y;
 float hue=stage.z;
 vec3 turn=vec3(.077,-.102,.151)*uT;
 float a,b,c,light;
 vec3 color=shade.rgb;
 #ifdef THREAD
 vec3 p=X*5.271+turn*.67;
 a=cloud(p);
 b=cloud(p*1.79+turn+vec3(.12,.41,.07));
 c=texture(uNoise,p*2.3+turn*.31).a;
 float x=n+(a-.5)*.86+.12*(b-.5);
 float tip=smoothstep(.0,.23,m)*(1.-smoothstep(.61,1.,m));
 float ray=exp(-5.16*x*x)+.73*groove(x,.107);
 float dust=pow(c,5.)*.73*groove(x-.61*(b-.51),.29)*uDust;
 float fin=bell(m-.163-.61*Y.z,.21);
 float k=(.27+.75*fin)*(.51+.97*b)*(1.-smoothstep(.86,1.,abs(n)));
 light=(.59*ray+dust+.41*pow(a,2.))*k*tip;
 color=mix(color,pale,.18*fin);
 #else
 float k=dot(st,st);
 if(k>1.)discard;
 vec3 X1=X*2.32+turn;
 vec3 vortex=texture(uNoise,X1).gba-.5;
 a=cloud(X*3.17+vortex*.166+turn*.71);
 b=cloud((X-.46*Y)*4.26+vortex*.284+turn*.52);
 c=cloud((X+.36*Y)*7.83+vortex*.471+turn*1.17);
 float swirl=.57*a+.28*b+.15*c;
 float curl=groove(swirl-.497,.023)+.59*groove(swirl-.41,.026);
 float veil=groove(a-.53,.092)*(.41+.65*b);
 float strand=groove(b+.42*c-.74,.013);
 float power=.063+.55*sq(swirl)+.28*curl+.42*veil+.16*strand;
 light=exp(-3.61*k)*power*(1.-smoothstep(.48,.99,k));
 color=mix(color,pale,.09+.25*curl);
 #endif
 gl_FragColor=vec4(max(vec3(.0),color)*light*shade.a,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function geometry(T,random,trail,count,kind){
 const rng=random(kind?52181:253988)
 const arr=new Uint16Array(trail)
 const map=Array.from({length:8},()=>[])
 for(let i=0;i<count;i++){
  let z=arr[i*4],x=(arr[4*(count+i)]-32768)/30000,y=(arr[4*(count+i)+1]-32768)/30000,r=(arr[4*(count+i)+2]-32768)/30000
  if(z===0&&(Math.abs(x)<.031||y<.842))continue
  if(z===3&&y<.725&&rng()<.56)continue
  if(z===6&&y>.52&&rng()<.73)continue
  if(z===7&&y>.523)continue
  map[z].push(i)
 }
 const list=kind?[14,103,47,131,157,98,133,31]:[9,38,16,39,53,36,40,19]
 const p=[],rad=[],life=[],ix=[]
 const steps=kind?23:1
 for(let i=0;i<list.length;i++){
  for(let j=0;j<list[i];j++){
   const tags=map[i],id=tags[Math.floor(rng()*tags.length)]
   const a=[rng(),rng(),rng(),rng()]
   const ratio=[.22,.53,.51,.81,1.13,.48,1.27,1.11][i]
   const hair=i===1||i===2
   const s=ratio*(.068+.095*rng())
   const b=kind?(ratio*(.00073+.018*rng()**3)):(ratio*(.022+.064*rng()))
   const off=ratio*(hair?.002:.006)*(.53+1.1*rng())
   const k=p.length/3
   for(let t=0;t<=steps;t++)for(let h of [-1,1]){
    p.push(kind?t/steps:t*2-1,h,id);life.push(...a);rad.push(s,b,off)
    if(t>0&&h===1){
     let l=k+2*t;ix.push(l-2,l-1,l,l,l-1,l+1)
    }
   }
  }
 }
 let g=new T.BufferGeometry()
 for(let [name,array,n]of[['position',p,3],['rad',rad,3],['life',life,4]])g.setAttribute(name,new T.Float32BufferAttribute(array,n))
 g.setIndex(ix)
 return g
}
export function currents({T,common,make,random,trail,config}){
 const air=make(geometry(T,random,trail,config.trail.n,false),v,f,46)
 const line=make(geometry(T,random,trail,config.trail.n,true),v,f,47)
 air.name='浅雾 · 袖、发、衣下';line.name='余丝 · 肩掌风迹'
 line.material.defines={THREAD:1}
 for(const mesh of [air,line])mesh.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 return (a,o)=>air.visible=line.visible=o.atmosphere&&a.birth>-.36&&a.after+a.vis>.0001
}
