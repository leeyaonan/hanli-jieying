import {mist} from './灵体.js'
import {rail} from './星尘.js'

// 由腕、外袖、云肩及下摆发起的离体弧。每条主脉分叉的位置和相位同源，
// 可定格、回放或换到背面。明灭沿弧长传递，前后两次出射方向不同。
const vertex=mist+rail+`
uniform float uH;
uniform vec3 uHeart,uFocus;
attribute vec4 node;
attribute vec4 seed;
attribute vec4 twig;
varying vec3 flowPos;
varying vec4 glow;
varying vec3 coord;
float window4(float a,float b,float c,float d){
 return smoothstep(a,b,uNow)*(1.-smoothstep(c,d,uNow));
}
vec3 plasma(vec3 p,vec3 X,vec3 Y,vec3 Z,float u,float t,float spread){
 float k=seed.x,tone=seed.z;
 float s=node.z;
 float ang=6.283*seed.y;
 float arm=twig.x;
 float v=max(0.,u-arm);
 float scale=1./(.82+seed.y*.38);
 float phase=11.3*k+ang-.124*t;
 float lambda=(.43*sin(4.4*u*scale+phase)+.37*cos(8.12*u+.73*t+ang)+.19*sin(11.61*u-phase));
 vec3 a=vec3(u,1.3*k,seed.y)*vec3(.47,1.,1.)+vec3(-.231,.062,.093)*t;
 vec3 drift0=textureLod(uNoise,a,0.).rgg-.5;
 vec3 drift1=textureLod(uNoise,2.29*a+.07*drift0,0.).grb-.5;
 vec3 drift2=textureLod(uNoise,4.73*a+.11*drift1+vec3(.093,.034,-.017)*t,0.).gba-.5;
 vec3 drift3=textureLod(uNoise,11.51*a+.07*drift2,0.).grb-.5;
 vec3 d=drift0*.12+drift1*.039+drift2*.0113+drift3*.00293;
 float pulse=smoothstep(.0,.21,u)*(.43+.57*pow(max(0.,sin(2.93*u)),.675));
 vec3 q=p+X*(u+.056*lambda*pulse)*spread;
 q+=(Y*(.109*lambda+d.x)+Z*(.079*cos(6.4*u+ang-1.3*t)+d.y)+X*d.z)*pulse*spread;
 if(twig.w>.5){
  float roll=6.283*twig.y;
  float arc0=.11+.461*twig.z;
  vec3 branch=cos(roll)*Y+sin(roll)*Z;
  float zz=t*.19+.7*twig.z;
  vec3 bend=textureLod(uNoise,vec3(v*1.71-zz,v*2.16+3.*twig.z,roll+zz),0.).gba-.5;
  q+=spread*(branch*v*arc0+.062*smoothstep(.0,.21,v)*(bend+.47*d));
 }
 return q;
}
void main(){
 float u0=position.x,wing=position.y,track=position.z;
 float u=mix(twig.x,1.,u0);
 float side=node.z;
 float part=node.x;
 int id=int(node.y);
 float h=seed.x,m=seed.y,j=seed.z,o=seed.w;
 float time=uT;
 float early=window4(18.17,18.659,22.636,23.56);
 float lift=window4(41.961,43.877,47.71,48.76);
 float hot=window4(45.214,47.22,48.341,49.42);
 float stage=smoothstep(35.,43.,uNow);
 float late=smoothstep(44.33,47.36,uNow);
 float inner=window4(42.77,44.42,46.31,47.72);
 float loop=time*(.737+.724*h)+5.13*m+2.96*o;
 float life=fract(loop);
 float breath=pow(max(0.,sin(life*3.141592)),2.13);
 float jump=smoothstep(.046,.295,life)*(1.-smoothstep(.61,.986,life));
 float wave=smoothstep(-.13,.08,1.873*life-u)*(1.-smoothstep(.19,.78,1.369*life-u));
 float blink=.296+.53*wave+.36*breath+.23*sq(.5+.5*sin(time*14.1-10.1*u+6.28*m));
 vec3 n;
 vec3 p=peg(id,uNow-.13*u*(.461+h),n);
 vec3 r=unpackPos(source4(id,1));
 vec3 stem=mix(p,uHeart,.53*hot);
 float spiral=6.28*o+.77*sin(4.13*h+time*.37);
 float y=mix(-.63+1.42*h,-.061+1.251*h,stage)+late*.276;
 float horizontal=.14+1.1*m;
 vec3 dir=vec3(side*horizontal,y,.46*sin(spiral)-.196);
 if(part<.5)dir=vec3(side*(.19+.76*m),.281+1.166*h,-.149+.48*cos(spiral));
 if(part>2.5)dir.y-=.57*(1.-late);
 vec3 X=normalize(dir+.131*n);
 vec3 Y=normalize(cross(X,vec3(.137,.097,1.)));
 vec3 Z=cross(X,Y);
 float reach=(.216+.92*sq(j)+.171*h+.25*late)*(.49+.614*jump+.41*early);
 float amp=early*.633+lift*(.637+.562*late)+.43*hot;
 float len=reach*(.716+.231*late+.16*early-.37*inner*sq(o));
 vec3 q=plasma(stem,X,Y,Z,u,time,len);
 vec3 q1=plasma(stem,X,Y,Z,u+.0023,time,len);
 vec3 C=uViewer-q;
 float eye=length(C);
 vec3 tangent=normalize(q1-q);
 vec3 B=cross(C/max(.001,eye),tangent);
 float skew=length(B);
 B/=max(.001,skew);
 float h0=projectionMatrix[1][1]*uH*.5/max(.001,eye);
 float field=sin(3.14159*u0);
 float power=amp*(.206+.416*stage)*blink*(.067+.914*jump)*(.136+1.189*jump)*pow(max(.00001,field),.56);
 power*=uSpirit*smoothstep(.1,.34,eye)*smoothstep(.024,.311,skew)*(.84+.41*wave);
 power*=mix(.413,1.21,smoothstep(.17,.78,j));
 vec3 hue=mix(vec3(.006,.836,.524),vec3(.017,.596,1.21),smoothstep(.31,.73,m));
 hue=mix(hue,vec3(.117,.178,1.09),.34*smoothstep(.84,.97,m));
 hue=mix(hue,vec3(1.18,.731,.217),stage*smoothstep(.74,.997,X.y)*.81);
 hue=mix(hue,vec3(.764,1.057,.948),.041*jump+.14*wave+.091*hot);
 float width=(.00048+.00086*o+.000537*jump)*(.432+.58*field);
 float branch=step(.51,twig.w);
 width*=1.-.559*branch;
 power*=.56+.49*wave;
 float size=mix(width,width*13.41,track);
 float span=max(size,1.477/h0);
 power*=mix(.287,.158,track)*size/span*(1.-.64*branch);
 #ifdef EMBER
  vec2 offset=twig.yz*2.-1.;
  float px=(.00076+.00271*pow(track,3.1))*(.69+.934*wing)*h0;
  q+=(B*offset.x+cross(B,tangent)*offset.y)*(.0021+.058*sq(track))*(.27+.72*field);
  gl_PointSize=clamp(px*2.37,1.69,14.);
  power*=sq(sat(px/1.14))*(.93+3.33*pow(wing,4.))*uDust;
 #else
  q+=B*(wing*span);
  power*=uField;
 #endif
 flowPos=q;
 glow=vec4(hue,power);
 coord=vec3(wing,u0,track);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`
const frag=mist+`
varying vec3 flowPos;
varying vec4 glow;
varying vec3 coord;
void main(){
 vec3 u=flowPos*1.54+vec3(-.098,-.086,.021)*uT;
 vec3 a=texture(uNoise,u).rga;
 vec3 b=texture(uNoise,u*3.079+.116*a).rba;
 float gate=.14+.42*a.y+.44*sq(a.z)+.84*sq(b.y)+.51*pow(a.x,3.);
 float value;
 #ifdef EMBER
  vec2 xy=gl_PointCoord*2.-1.;
  float r=dot(xy,xy);
  value=exp(-r*5.81)*(1.-smoothstep(.53,.94,r));
 #else
  float w=coord.x;
  float rim=w+.263*(a.z-.5)+.411*coord.z*(b.x-.5);
  float veil=.48*bell(rim,.571)+.46*bell(rim+.079,.172)+.18*bell(rim-.339,.088);
  value=mix(bell(w,.52),veil,coord.z)*(1.-smoothstep(.521,.981,abs(w)));
 #endif
 gl_FragColor=vec4(glow.rgb*glow.a*value*gate,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function discharge({T,make,random,config,trail,common}){
 const rng=random(156028),n=config.trail.n,records=new Uint16Array(trail),groups=[]
 const paths=[]
 for(const side of [-1,1]){
  const M=[[],[],[],[]]
  for(let i=0;i<n;i++){
   const index=4*(n+i),part=records[i*4]
   const x=side*(records[index]-32768)/30000,y=(records[index+1]-32768)/30000
   if(x<.006)continue
   if(part===3&&y>.757)M[0].push(i)
   if(part===4&&y<.66)M[1].push(i)
   if(part===5)M[2].push(i)
   if((part===6||part===7)&&y>.26&&y<.67)M[3].push(i)
  }
  for(let k=0;k<M.length;k++){
   const zone=M[k]
   if(!zone.length)throw Error('出射缺少起点')
   for(let i=0;i<[7,9,6,8][k];i++){
    paths.push({node:[k,zone[Math.floor(rng()*zone.length)],side,i],seed:[rng(),rng(),rng(),rng()]})
   }
  }
 }
 for(const dust of [false,true]){
  const P=[],N=[],S=[],A=[],idx=[]
  for(const {node,seed} of paths){
   if(dust){
    for(let i=0;i<203;i++){
     P.push(rng(),rng(),rng());N.push(...node);S.push(...seed);A.push(0,rng(),rng(),0)
    }
   }else{
    for(let j=0;j<4;j++){
     const twig=j?[.096+.57*rng(),rng(),rng(),1]:[0,0,0,0]
     const seg=j?46:96
     for(const width of [0,1]){
      for(let i=0;i<=seg;i++){
       const b=P.length/3
       if(i)idx.push(b-2,b-1,b,b,b-1,b+1)
       for(const s of [-1,1]){
        P.push(i/seg,s,width);N.push(...node);S.push(...seed);A.push(...twig)
       }
      }
     }
    }
   }
  }
  const geom=new T.BufferGeometry()
  for(const [attr,X,num] of [['position',P,3],['seed',S,4],['node',N,4],['twig',A,4]])geom.setAttribute(attr,new T.Float32BufferAttribute(X,num))
  if(!dust)geom.setIndex(idx)
  const tag=dust?'#define EMBER\n':''
  const obj=make(geom,tag+vertex,tag+frag,dust?45.91:44.21,dust)
  obj.name=dust?'惊弦 · 星沫':'惊弦 · 腕袖分光'
  obj.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
  groups.push(obj)
 }
 return (a,o,t)=>{
  const active=(t>=17.872&&t<=23.661)||(t>=41.961&&t<=49.42)
  groups[0].visible=active&&o.atmosphere
  groups[1].visible=active&&o.dust
 }
}
