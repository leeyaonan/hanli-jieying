// 伴随提腕、破印和翻袖的星流。真实顶点的上一时刻给出惯性方向，
// 同股粒子共用出发点和时间，再分别偏离中心线。回放、暂停和拖动没有历史依赖。
import {mist} from './灵体.js'
import {rail} from './星尘.js'
const vertex=mist+rail+`
uniform float uH,uLamp,uEcho;
attribute vec4 traillet;
attribute vec4 dustlet;
varying vec3 tint;
varying vec3 flash;
varying vec2 axis;
float gate(float t,float a,float b,float c,float d){
 return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));
}
void main(){
 int id=int(position.x);
 float k=position.y;
 float hand=1.-step(.5,k), hem=step(.5,k)*(1.-step(1.5,k)),top=step(1.5,k)*(1.-step(2.5,k)),hair=step(2.5,k);
 float t=uNow;
 float calm=gate(t,6.72,9.82,11.31,12.8);
 float rise=gate(t,11.24,13.87,17.04,17.91);
 float tear=gate(t,17.19,17.79,18.19,19.117);
 float shoulder=gate(t,22.91,23.32,26.74,27.61);
 float fan=gate(t,26.68,28.22,29.44,30.18);
 float snap=gate(t,29.47,30.98,31.53,32.83);
 float vigil=gate(t,32.83,34.09,41.47,43.39);
 float surge=gate(t,42.37,44.52,45.88,47.23);
 float lead=position.z;
 float nearHand=fan*step(0.,lead);
 float elbow=snap*step(0.,lead);
 float strength=hand*(.41*calm+1.11*rise+1.21*tear+1.02*nearHand+.86*elbow+.34*vigil+1.08*surge)
             +hem*(.52*calm+.78*rise+1.046*tear+1.61*nearHand+.91*elbow+.36*vigil+.98*surge)
             +top*(.82*calm+.47*rise+.515*tear+.72*shoulder+.39*fan+.34*snap+.684*vigil+.72*surge)
             +hair*(.46*calm+.81*rise+.49*shoulder+.63*snap+.32*vigil+.531*surge+.32*tear);
 if(strength<.0005){gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;}
 float a=traillet.x,b=traillet.y,c=traillet.z,d=traillet.w;
 float j=dustlet.x,q=dustlet.y,z=dustlet.z,r=dustlet.w;
 float phi=6.283185*(d+j*.07);
 float life=fract(a+.21*j+uT*(.523+.72*b+.015*q));
 float lag=life*(.114+.213*c)*(.63+.88*tear+.59*fan+.69*snap+.37*surge);
 float time=clamp(t-lag,0.,53.88);
 vec3 n,n1;
 vec3 start=peg(id,time,n);
 vec3 old=peg(id,time-.068,n1);
 vec3 vel=(start-old)/.068;
 vel=vel/max(1.,length(vel)*.42);
 vec3 rest=unpackPos(source4(id,1));
 vec3 drift=vec3(.21*lead,.63,-.56-.33*uWind*uGust);
 vec3 normal=normalize(n*.52+drift*.27+vec3(cos(phi),sin(phi),sin(2.27*phi))*.43);
 vec3 binorm=normalize(cross(normal,vec3(.015,1.,.03))+.00031);
 vec3 ortho=cross(normal,binorm);
 float turn=phi+life*(3.6+6.7*d)+.68*sin(5.16*life+phi)+.23*sin(12.*life+q);
 float ramp=smoothstep(.06,.78,life);
 float radius=.0028+.018*ramp+.0031*b+.01*sq(life);
 float size=(.31+.91*d)*(.22*hand+.81*hem+1.38*top+.39*hair);
 size+=.41*nearHand+.29*elbow+.78*tear+.32*surge;
 vec3 curl=textureLod(uNoise,start*3.17+vec3(.03,.067,-.011)*time,0.).gbr-.5;
 vec3 arc=binorm*cos(turn)+ortho*sin(turn);
 vec3 p=start+.0012*n+.0028*normal;
 p+=vel*lag*(.68-.5*life);
 p+=size*(radius*arc+(.023*normal+.033*curl)*life+(.075*drift+.019*normal)*sq(life));
 // 同一股内核紧凑，外缘松散；反转处把下一拍的飞屑留在风后。
 float grain=(.00061+.0079*q*q+.017*z*z*z)*(.37+size)*(.64+life);
 vec3 scatter=vec3(cos(q*73.1),sin(46.81*r),cos(53.67*z));
 p+=scatter*grain+n*(.00056+.002*q);
 float perspective=length(uViewer-p);
 float far=smoothstep(.57,1.57,perspective);
 float speed=smoothstep(.14,1.34,length(vel));
 float port=(.22+.77*r)*sin(6.13*uT+24.71*a+7.2*z);
 float light=sq(.49+.51*port)*(.12+.66*q);
 float spark=pow(r,9.);
 float bead=.18+1.09*sq(z)+1.73*spark;
 float size0=(.00049+.00109*z+.0019*spark)*(.9+.91*far+.39*speed+.23*light);
 vec4 view=modelViewMatrix*vec4(p,1.);
 float depth=-view.z/length(modelMatrix[0].xyz);
 float px=.5*projectionMatrix[1][1]*uH*size0/max(.018,depth);
 float diam=clamp(px*(1.+.29*speed+.26*spark),2.14,.019*uH);
 float weight=sq(sin(3.141593*life))*min(1.,sq(px/diam));
 weight*=strength*(.23+.97*light+1.49*spark+.58*c)*bead;
 weight*=smoothstep(.092,.21,depth)*(.83+.81*far);
 weight*=smoothstep(-.14,.027,density(start,rest))*(1.-smoothstep(.44,.97,uBreak));
 weight*=1.-.61*hair*(1.-far);
 weight*=1.+.74*calm+.31*rise+.62*shoulder+.23*elbow;
 weight*=1.-.27*surge;
 weight*=1.-.401*nearHand;
 weight*=1.-.57*calm*hand;
 weight*=.79+.24*sq(z)+.17*spark;
 weight*=.34+.76*smoothstep(-.18,.361,dot(n,normalize(uViewer-p)))+.23*ramp;
 vec3 teal=vec3(.012,.809,.671),ice=vec3(.37,1.21,1.14),gold=vec3(1.39,.703,.147);
 vec3 base=mix(teal,ice,.11+.58*q+.29*spark);
 vec3 flame=mix(gold,vec3(1.31,1.104,.34),.17+.72*light);
 float fleck=smoothstep(.38,.77,.49*a+.64*b+.22*rise+.11*nearHand+.108*vigil-.33*hair-.21*top+.13*(z-.5)-.091*hand);
 tint=mix(base,flame,fleck);
 tint=mix(tint,vec3(.093,.58,1.6),top*smoothstep(.46,.77,b)*.81);
 tint=mix(tint,vec3(.61,1.3,1.317),surge*.81);
 tint=mix(tint,vec3(1.41,1.36,1.24),(.14+.21*light)*spark);
 flash=vec3(weight*uSpirit*uDust*.86,.23+.94*speed,spark);
 vec3 track=mat3(modelViewMatrix)*(vel*.54+normal*.24+drift*.12);
 axis=normalize(vec2(track.x,-track.y)+vec2(.00001));
 gl_Position=projectionMatrix*view;
 gl_PointSize=diam;
 if(weight<.00031)gl_Position=vec4(2.,2.,2.,1.);
}`
const fragment=`
varying vec3 tint,flash;
varying vec2 axis;
void main(){
 vec2 q=2.*gl_PointCoord-1.;
 float u=dot(q,axis),v=dot(q,vec2(-axis.y,axis.x)),r=dot(q,q);
 float k=1.+.73*flash.y;
 float core=exp(-13.1*(u*u/k+v*v*k));
 float haze=.19*exp(-4.3*r);
 float flare=.28*flash.z*(exp(-27.*abs(q.x))+exp(-31.*abs(q.y)))*exp(-2.34*r);
 gl_FragColor=vec4(tint*min(4.,flash.x)*(core+haze+flare)*(1.-smoothstep(.46,1.,r)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function drifts({T,make,config,trail,random,common}){
 const {n}=config.trail
 const ids=[[],[],[],[]],pool=new Uint16Array(trail,0,8*n),rand=random(19341)
 for(let id=0;id<n;id++){
  const key=pool[4*id],o=4*(id+n),x=(pool[o]-32768)/30000,y=(pool[o+1]-32768)/30000
  if(key===5&&y>.448)ids[0].push(id)
  if(key===4&&y<.719)ids[1].push(id)
  if(key===3&&Math.abs(x)>.089)ids[2].push(id)
  if(key===1&&(y>.915||Math.abs(x)>.039&&y>.71))ids[3].push(id)
 }
 const g=new T.BufferGeometry(),P=[],A=[],B=[]
 for(const [k,pool0] of ids.entries()){
  if(!pool0.length)throw Error('星流取源为空')
  const n=[237,354,213,169][k]
  for(let i=0;i<n;i++){
   const id=pool0[Math.floor(rand()*pool0.length)],side=pool[(id+config.trail.n)*4]<32768?-1:1
   const seed=[rand(),rand(),rand(),rand()],size=9+Math.floor(27*rand()**1.7)
   for(let j=0;j<size;j++){
    P.push(id,k,side)
    A.push(...seed);B.push((j+rand())/size,rand(),rand(),rand())
   }
  }
 }
 for(const [key,array,size] of [['position',P,3],['traillet',A,4],['dustlet',B,4]])g.setAttribute(key,new T.Float32BufferAttribute(array,size))
 const obj=make(g,vertex,fragment,45.1,true)
 obj.name='掌印、袖腹和肩发的成束飞星'
 obj.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 return (a,o,t)=>{obj.visible=o.dust&&t>6.72&&t<47.23}
}
