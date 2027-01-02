import {mist} from './灵体.js'
import {rail} from './星尘.js'

// 从云肩、袖口和外摆实面抽取三维曲线。沿同一条曲线渲染体光、断续细丝和离散微粒。
// 追溯实际出发姿势，风压控制起伏与尾端。采样只依赖两只时钟，允许直接倒带。
const V=mist+rail+`
uniform float uH;
uniform vec3 uFocus;
attribute vec4 arch;
attribute vec4 seed;
varying vec4 glow;
varying vec3 worldP;
varying vec2 ribbon;
varying float density0;
float ramp4(float f,float a,float b,float c,float d){
 return smoothstep(a,b,f)*(1.-smoothstep(c,d,f));
}
vec3 stream(vec3 p,float t,float u,vec4 wing,vec4 q,float lift){
 float k=wing.x,side=wing.z,A=wing.w;
 float phi=6.28318*A;
 float g=sin(3.14159*u);
 float spin=t*(.58+.39*A)-u*(3.29+3.07*A)+phi;
 float y=sin(spin+.32*sin(3.71*spin)),x=sin(1.64*spin+phi),z=cos(spin);
 float breath=uGust*uWind;
 float wave=(.37+.83*breath)*g;
 vec3 pos;
 if(k<.5){
  // 发肩之间向上卷起的短焰。根在云肩实面，梢端错开绕过耳后。
  vec3 goal=uFocus+vec3(side*(.062+.132*A),-.046+.188*A,-.046-.053*A);
  pos=mix(p,goal,u);
  pos+=g*vec3(side*(-.036+.082*A),.03*cos(phi),-.032);
  pos+=wave*vec3(side*(.018*x+.009*y),.021*z,.011*y);
 }else if(k<1.5){
  // 掠掌气迹，沿手背绕向后发。前段随真实臂速，尾幅卷到身后。
  float reach=.214+.458*A;
  pos=p+vec3(side*(.064+.216*A),-.106+.29*A,-reach)*u;
  pos+=g*vec3(side*(.018+.04*x),-.031+.031*z,.047*y);
  pos+=wave*vec3(.017*x,.059*y,-.127*g);
 }else if(k<2.5){
  // 云腰旋涡。宽束从袍缘向左右掠出，手掌和衣袖在上方投下断口。
  float angle=u*2.24+phi+sin(t*.44)*.27;
  float r=(.089+.478*A)*u;
  vec3 goal=p+vec3(r*cos(angle),u*(-.163+.38*A),r*sin(angle));
  pos=goal+wave*vec3(.043*y,.037*x,.066*z);
 }else if(k>3.5){
  // 离领而起的砂流，在耳侧向上翻折，过弯处减速。发亮的花簇随肩移动。
  float l=smoothstep(.02,.946,u);
  vec3 anchor=mix(p,uFocus,.43+.19*q.z);
  anchor+=vec3(side*(.029+.081*A),-.056+.052*y,.028+.069*A);
  vec3 cap=uFocus+vec3(side*(.077+.159*A),-.029+.157*A,-.071+.061*A);
  float swirl=9.42*u-t*(.613+.418*A)+phi;
  pos=mix(mix(p,anchor,smoothstep(.0,.523,u)),cap,smoothstep(.47,1.,u));
  pos+=g*vec3(side*(.012*x+.014*sin(swirl)),.011*cos(swirl)+.009*y,.011*z);
  pos+=vec3(.024*side,.014,.009)*l*wave;
 }else{
  // 旋出的碎光在身体前后形成一道不规则的边。
  float span=.049+.076*breath;
  pos=p+vec3(side*(.021+.234*A),-.112+.33*A,-.191-.111*A)*u;
  pos+=g*vec3(x*span,y*.054,z*.065);
 }
 vec3 d=vec3(x,y,z)*.014*u+.004*wave*vec3(sin(19.*u-t),cos(24.*u+phi),x);
 vec3 noise=textureLod(uNoise,.83*pos+.047*d+vec3(.014,-.057,.03)*t,0.).gbr-.5;
 vec3 secondary=textureLod(uNoise,2.64*pos+vec3(.061,-.137,-.078)*t+noise*.11,0.).gbb-.5;

 pos+=wave*(.041*noise+.009*secondary)+d;
 pos+=vec3(side*(.131+.148*A),.194+.431*A,-.373*abs(z))*lift*u;
 return pos;
}
void main(){
 float k=arch.x,side=arch.z,A=arch.w;
 float a=seed.x,b=seed.y,c=seed.z,d=seed.w;
 float clock=uT;
 float call=ramp4(uNow,6.8,9.33,12.87,14.36);
 float prayer=ramp4(uNow,13.77,14.45,17.06,17.77);
 float outburst=ramp4(uNow,17.64,18.95,22.81,23.56);
 float second=ramp4(uNow,22.84,23.81,26.34,26.99);
 float orbit=ramp4(uNow,26.43,27.55,31.67,33.74);
 float sidewise=ramp4(uNow,31.66,33.14,34.83,35.66);
 float amber=ramp4(uNow,34.61,35.45,42.08,43.79);
 float unwind=ramp4(uNow,42.44,44.72,47.611,48.98);
 float airLost=smoothstep(.36,1.064,uBreak);
 float release=smoothstep(43.52,47.87,uNow);
 float v=clock*(.379+.36*A)+A*21.071;
 float phase=fract(v+.18*b);
 float blink=.194+.81*sq(sin(3.141593*phase));
 float u=position.x;
 #ifdef DUST
   u=fract(u+clock*(.36+.47*a));
 #endif
 float u0=clamp(u,.0001,.9999);
 int id=int(arch.y);
 vec3 n;
 float leave=uNow-(.003+u0*(.171+.27*A))*(.37+orbit+.64*uGust);
 vec3 p=peg(id,leave,n);
 vec3 rest=unpackPos(source4(id,1));
 float lift=release*(.26+.67*A)+outburst*.46;
 float shift=.002;
 vec3 q=stream(p,clock,u0,arch,seed,lift);
 vec3 t1=stream(p,clock,u0+shift,arch,seed,lift);
 vec3 tangent=normalize(t1-q);
 vec3 V=normalize(uViewer-q);
 vec3 B=cross(tangent,V);
 float sideView=length(B);
 B/=max(.001,sideView);
 vec3 Y=cross(B,tangent);
 float far=length(q-uViewer);
 float fringe=sin(3.14159*u0);
 float wobble=.567+.43*cos(9.644*u0-4.6*v+3.37*b)+.12*sin(21.*u0+5.*b);
 float gate=smoothstep(.031,.33,sideView)*smoothstep(.078,.327,far);
 float material=smoothstep(-.08,.081,density(p,rest)+.286*release);
 float visible=gate*material*(1.-airLost)*(.77+.23*uPower);
 float pulse=ramp4(uNow,3.48,6.79,45.86,48.39);
 float h=0.;
 if(k>3.5)h=.143+.316*second+.293*prayer+.19*call-.092*sidewise-.069*amber-.087*orbit;
 else if(k<.5)h=.316+.47*second+.57*prayer+.39*call+.18*sidewise-.21*amber;
 else if(k<1.5)h=.032+.29*prayer+.67*orbit+.58*sidewise+.28*unwind;
 else if(k<2.5)h=.05+.44*orbit+.57*amber+.32*unwind+.47*call;
 else h=.032+.11*second+.31*call+.29*orbit+.41*sidewise+.54*unwind;
 vec3 tone=mix(vec3(.013,.832,.579),vec3(.073,.756,1.),smoothstep(.31,.68,A));
 tone=mix(tone,vec3(.262,1.08,.718),.53*amber+.57*unwind);
 tone=mix(tone,vec3(1.13,.493,.164),smoothstep(.81,.94,A)*.79);
 tone=mix(tone,vec3(.947,1.11,.917),.36*prayer+.37*smoothstep(.47,.94,wobble)+.13*sidewise);
 float pixels=projectionMatrix[1][1]*uH*.5/max(.05,far);
 float energy=visible*h*pulse*blink*pow(fringe,.59)*uSpirit;
 float radius=(.0021+.009*A)*mix(.87,1.54,1.-smoothstep(.6,1.6,k))*(.46+.81*fringe)*(.38+.84*wobble);
 #ifdef DUST
  float ang=6.28318*b+u0*6.91+clock*.84;
  float r=radius*pow(.036+d,1.72)*4.31;
  q+=(B*sin(ang)+Y*cos(ang))*r;
  q+=n*(c-.54)*r;
  float jewel=k>3.5?bell(u0-.49-.163*sin(clock*1.471+5.3*A),.107):.0;
  float px=(.000212+.000672*pow(c,2.61))*(.62+1.028*a)*pixels;
  px*=.971+.16*jewel;
  gl_PointSize=clamp(1.57*px,1.58,11.);
  float glint=.021+2.17*pow(sat(wobble),6.)+1.86*pow(a,5.);
  float soft=sq(sat(px/1.53));
  tone=mix(tone,vec3(1.31,.761,.392),smoothstep(.86,.984,c)*.41);
  float scatter=k<.5?1.991:(k<1.5?.71:.317);
  if(k>3.5){
   scatter=.518+.94*jewel;
   tone=mix(tone,vec3(1.236,1.11,.713),jewel*.376);
   q=mix(q,stream(p,clock,u0,arch,seed,lift),.41*jewel+.114);
  }
  glow=vec4(tone,energy*(.294+1.116*glint)*soft*uDust*scatter);
 #else
  float wing=position.y;
  float fine=smoothstep(.14,.82,b);
  float size=mix(radius,.00051+.001333*a,fine);
  float sz=max(size,1.77/pixels);
  vec3 dir=B*(.0122*(d-.5)*sin(6.7*u0+clock*1.31+6.16*c))+Y*(.0212*(c-.5)*cos(5.19*u0+clock*.93));
  q+=dir*(.41+.69*wobble)*fringe+wing*B*sz;
  float scatter=k<.5?1.17:(k<1.5?.49:.143);
  if(k>3.5)scatter=.71+.674*bell(u0-.467,.113);
  glow=vec4(tone,energy*mix(.181,.63,fine)*size/sz*uField*scatter);
  ribbon=vec2(wing,u0);
 #endif
 worldP=q;density0=wobble;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`
const F=mist+`
varying vec4 glow;
varying float density0;
varying vec3 worldP;
varying vec2 ribbon;
void main(){
 #ifdef DUST
   vec2 uv=gl_PointCoord*2.-1.;
   float w=dot(uv,uv);
   float mask=1.-smoothstep(.61,.985,w);
   float profile=exp(-w*5.91)+.096*exp(-2.76*w);
   float intensity=mask*profile;
 #else
   float wing=ribbon.x;
   vec3 u=worldP*2.793+vec3(.034,-.113,.037)*uT;
   vec4 base=texture(uNoise,u);
   float curl=cloud(u*2.06+.121*base.gba);
   float x=wing+.391*(curl-.5)+.517*(base.r-.5);
   float seam=bell(x,.116)*(.13+.87*pow(base.g,3.61));
   float hole=smoothstep(.47,.816,.42*curl+.54*base.g+.28*base.b);
   float intensity=(1.-smoothstep(.34,.991,abs(wing)))*(.77*seam+.31*bell(x,.54)+.11*bell(x+.26,.081));
   intensity*=.032+1.46*hole*hole+.36*pow(base.a,3.);
   intensity*=.09+.82*density0;
 #endif
 gl_FragColor=vec4(glow.rgb*max(.0,glow.a*intensity),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function streamers({T,make,common,config,trail,random}){
 const data=new Uint16Array(trail),n=config.trail.n,rng=random(12819175)
 const starts=[]
 for(const side of [-1,1]){
  const zones=[[],[],[],[]]
  for(let i=0;i<n;i++){
   const j=(i+n)*4,z=data[4*i],x=side*(data[j]-32768)/30000,y=(data[j+1]-32768)/30000
   if(x<.001)continue
   if(z===3&&y>.79&&x<.135)zones[0].push(i)
   if(z===4&&y<.584)zones[1].push(i)
   if((z===6||z===7)&&x>.052&&y>.292&&y<.64)zones[2].push(i)
   if((z===1||z===2||z===3)&&y>.79)zones[3].push(i)
  }
  for(const [k,list] of zones.entries()){
   if(!list.length)throw Error('缺少灵气起点 '+k)
   for(let m=0;m<[9,14,23,17][k];m++){
    const a=[k,list[Math.floor(rng()*list.length)],side,rng()]
    starts.push(a)
   }
  }
 }
 // 从真实前肩和胸前挑出三对相位不同的回转点。
 for(const side of [-1,1]){
  const sub=[]
  for(let i=0;i<n;i++){
   const k=4*(i+n),x=side*(data[k]-32768)/30000,y=(data[k+1]-32768)/30000,z=(data[k+2]-32768)/30000
   if(data[i*4]===3&&x>.061&&x<.129&&y>.751&&z>.021)sub.push(i)
  }
  if(!sub.length)throw Error('缺少前肩源面')
  for(let j=0;j<3;j++)starts.push([4,sub[Math.floor(rng()*sub.length)],side,(j+rng())/3])
 }
 const groups=[]
 for(const dust of [false,true]){
  const geom=new T.BufferGeometry(),idx=[],P=[],seed=[],arch=[]
  for(const a of starts){
   if(dust){
    const amount=[432,152,153,177,487][a[0]]
    for(let j=0;j<amount;j++){
     P.push(rng(),0,0);arch.push(...a)
     seed.push(rng(),rng(),rng(),rng())
    }
   }else{
    const N=40
    for(let j=0;j<4;j++){
     const q=[rng(),.296*j,rng(),rng()]
     for(let k=0;k<=N;k++){
      const offset=P.length/3
      if(k)idx.push(offset-2,offset-1,offset,offset,offset-1,offset+1)
      for(const s of [-1,1]){P.push(k/N,s,0);arch.push(...a);seed.push(...q)}
     }
    }
   }
  }
  for(const [key,arr,number] of [['position',P,3],['arch',arch,4],['seed',seed,4]])geom.setAttribute(key,new T.Float32BufferAttribute(arr,number))
  if(!dust)geom.setIndex(idx)
  const prefix=dust?'#define DUST\n':''
  const obj=make(geom,prefix+V,prefix+F,dust?45.9:44.1,dust)
  obj.name=dust?'云肩与袍角 · 散星':'云肩与袍角 · 流华'
  groups.push(obj)
 }
 return (a,opts)=>{
  const live=a.birth>-.37&&a.breakup<1.087
  groups[0].visible=live&&opts.atmosphere
  groups[1].visible=live&&opts.dust
 }
}
