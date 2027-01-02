import {mist} from './灵体.js'

// 由胸腹指向球面上的若干簇。每簇同时放出丝、鳞光和极暗的碎屑。
// 速度分为贴身的薄层、出射的长尾和抛远的离子，后两者在解体前转向上方。
const stage=mist+`
uniform vec3 uFocus,uHeart;
uniform float uH;
attribute vec4 wing,seed;
attribute vec3 heading;
varying vec4 tint;
varying vec3 X;
varying vec2 uv0;
varying vec2 rank;
float beat(float a,float b,float c,float d){
 return smoothstep(a,b,uNow)*(1.-smoothstep(c,d,uNow));
}
vec3 path(vec3 o,vec3 aim,float r,float v,float h,float t,float spread){
 float phase=seed.w*6.283;
 vec3 basis=normalize(cross(aim,vec3(.031,.999,.013)));
 vec3 roll=cross(aim,basis);
 float phase0=phase+(r*.86-v*.133)*(2.3+5.8*wing.x)+.71*sin((3.+wing.w)*r+t*.51);
 vec3 bend=basis*(sin(phase0)*.021+.011*sin(10.13*r-phase+1.71*t));
 bend+=roll*(cos(phase0)*.023+.009*cos(13.09*r-.92*phase-1.14*t));
 vec3 pos=aim*r;
 vec3 noise=textureLod(uNoise,pos*.49+aim*.49+vec3(.03,-.136,.038)*t,0.).rgb-.5;
 vec3 drift=textureLod(uNoise,pos*1.672+.133*noise+vec3(.047,-.267,.046)*t,0.).arg-.5;
 float streak=(.41+.83*seed.z)*(.92+1.28*spread);
 pos+=streak*(bend+.026*noise+.013*drift)*sat(7.*r);
 pos.y+=h*r*r*.102;
 return o+pos;
}
void main(){
 float x=position.x,b=position.y;
 float a=seed.x,c=seed.y,f=seed.z,g=seed.w;
 float first=beat(17.78,17.99,18.094,18.29);
 float second=beat(18.1,18.55,22.932,23.864);
 float third=beat(42.88,44.93,47.908,49.08);
 float outflow=beat(47.26,48.83,49.83,52.592);
 float linger=beat(23.,23.51,24.12,25.45);
 float burst=first*.46+second;
 float late=smoothstep(39.,42.,uNow);
 float phase=uT-18.12-24.79*late;
 float tight=beat(17.89,18.1,18.48,19.33)+linger*.67;
 float velocity=(.67+.82*c)*(1.+.27*first-.56*late+.83*outflow);
 float age=fract(phase*velocity+wing.z+.284*a+.244*c);
 float clock=age*age*.34+.66*age;
 float lift=smoothstep(.23,.847,heading.y);
 float sweep=smoothstep(44.33,48.27,uNow);
 float inner=.043+.127*a;
 float far=(.29+.97*g+.35*f)*(1.-.591*tight);
 float travel=inner+far*clock;
 float sail=wing.y;
 float mainRay=1.-smoothstep(.12,.28,sail);
 float shard=step(.73,sail);
 float dust=step(1.,sail);
 float length0=mix((.196+.415*a)*(.71+.84*c),.007+.114*a*a,smoothstep(.15,.63,sail))*(1.+.64*outflow);
 float segment=length0*(.43+.546*age)*(.79+.53*g)*(.83-.49*tight);
 float r=travel+segment*(x-.7);
 r=.014+.63*(r+sqrt(r*r+.00061));
 r*=1.+.19*third+.76*outflow;
 vec3 aim=normalize(heading+vec3(.012,.037*late*lift,.012)*sin(phase*.63+wing.w*21.));
 vec3 origin=mix(uHeart,uFocus,.08+.31*first+.18*linger);
 origin.y+=-.033*second+.112*third-.069*sweep;
 vec3 q=path(origin,aim,r,velocity,late*third,phase,late+.36*mainRay);
 vec3 d=normalize(path(origin,aim,r+.0026,velocity,late*third,phase,late+.36*mainRay)-q);
 vec3 view=uViewer-q;
 float dist=length(view);
 vec3 V=view/max(.001,dist);
 vec3 axis=cross(V,d);
 float facing=length(axis);
 vec3 U=axis/max(.001,facing);
 float pix=projectionMatrix[1][1]*uH*.5/max(.001,dist);
 float fade=pow(max(.0,sin(3.14159*age)),1.41);
 fade*=smoothstep(.053,.227,dist)*smoothstep(.082,.41,facing)*smoothstep(.014,.099,r);
 float acceleration=.039+.94*smoothstep(18.15,18.87,uNow);
 float power=(.079*first+second*acceleration+.161*third+.426*outflow+.031*linger)*fade;
 float span0=1.-smoothstep(.066,.333,abs(dot(V,aim))-.31);
 float fall=1.-smoothstep(.711,1.51,r*(1.-.57*outflow));
 float pulse=.23+.66*pow(.5+.5*sin(9.42*phase+31.*c),3.)+.73*a;
 float heat=wing.x;
 vec3 cold=mix(vec3(.006,1.169,.851),vec3(.036,.572,1.63),smoothstep(.28,.662,heat));
 cold=mix(cold,vec3(.259,.214,1.34),smoothstep(.69,.93,heat)*.673);
 cold=mix(cold,vec3(.042,.967,.381),smoothstep(.94,.99,heat));
 vec3 hot=mix(vec3(.447,1.26,1.16),vec3(1.76,1.443,.519),smoothstep(.369,.571,heat));
 vec3 tone=mix(cold,hot,(1.-smoothstep(.22,.68,r))*(.453+.42*wing.w));
 tone=mix(tone,vec3(1.627,1.038,.336),sat(.53*lift+.37*wing.w)*late*lift);
 tone=mix(tone,vec3(.824,1.33,1.15),.043*c*c+.11*shard);
 tone=mix(tone,mix(vec3(.082,1.41,.27),vec3(.933,.182,1.623),smoothstep(.463,.556,f)),.29*second*sq(a));
 power*=1.+.51*second+.27*outflow;
 float size=mix(.007+.037*sq(f),.00025+.00391*sq(f),smoothstep(.076,.476,sail));
 size=mix(size,.00018+.00111*a,shard);
 float wave=.49+.61*pow(max(.0,sin(3.14159*x)),.61);
 float width=max(size*wave,1.461/pix);
 float hold=smoothstep(.11,.58,dist);
 power*=uSpirit*fall*(.39+.67*span0)*(.29+.83*pulse)*hold;
 power*=mix(.09,1.,smoothstep(.05,.413,age));
 #ifdef CINDER
  float px=(.000617+.00277*pow(a,3.27))*(.57+.88*f)*pix;
  gl_PointSize=clamp(1.88*px,1.43,13.);
  q+=U*(.013+.037*f)*sin(626.7*c);
  power*=uDust*sq(sat(px/1.46))*(.14+.37*pulse+.88*pow(g,4.));
  #ifdef DARK
   tone=vec3(.003,.012,.013)*(.38+.933*f);
   power*=.41+.68*second;
  #else
   tone=mix(tone,hot,smoothstep(.52,.93,c)*.54);
   power*=2.01*pow(sat(.43+.72*a),2.);
  #endif
 #else
  q+=U*b*width;
  power*=uField*size/width*mix(.047,.33,1.-mainRay)*(.12+.71*g+.39*shard);
 #endif
 rank=vec2(mainRay,shard);
 uv0=vec2(x,b);
 tint=vec4(tone,power);
 X=q;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
}`
const light=mist+`
varying vec4 tint;
varying vec3 X;
varying vec2 uv0;
varying vec2 rank;
void main(){
 float mask;
 #ifdef CINDER
  vec2 uv=gl_PointCoord*2.-1.;
  float d=dot(uv,uv);
  #ifdef DARK
   mask=1.-smoothstep(.21,.86,d);
  #else
   mask=exp(-5.39*d)*(1.-smoothstep(.63,.98,d));
  #endif
 #else
  float x=uv0.x,w=uv0.y;
  vec4 n=texture(uNoise,X*2.38+vec3(.031,-.286,-.167)*uT);
  vec3 m=texture(uNoise,X*4.061+.124*n.agb+vec3(.087,-.15,-.142)*uT).gbb;
  float a=w+rank.x*(.66*(n.r-.5)+.27*(m.x-.5));
  float grain=smoothstep(.136,.728,.53*n.g+.29*m.y+.28*n.a);
  float seam=.19*bell(a-.31,.214)+.48*bell(a+.23,.071)+.63*bell(a,.31);
  float wing=mix(bell(a,.369),seam*grain,rank.x);
  float tip=smoothstep(.009,.386,x)*(1.-smoothstep(.77,.992,x));
  mask=wing*tip*(1.-smoothstep(.5,1.,abs(w)))*(.24+1.17*grain+.56*rank.y);
 #endif
 #ifdef DARK
  gl_FragColor=vec4(tint.rgb,sat(mask*tint.a));
 #else
  gl_FragColor=vec4(tint.rgb*tint.a*mask,1.);
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function flung({T,make,common,random}){
 const rng=random(2818942),axes=[],objects=[]
 const unit=(x,y,z)=>new T.Vector3(x,y,z).normalize()
 for(let j=0;j<171;j++){
  const theta=j*2.39996+.15*rng(),z=(rng()-.5)*1.72,r=Math.sqrt(1.-z*z)
  const axis=unit(r*Math.cos(theta),r*Math.sin(theta),z),h=rng(),t=rng(),g=rng()
  axes.push({axis,h,t,g})
 }
 for(let k=0;k<3;k++){
  let P=[],W=[],S=[],H=[],I=[]
  for(let j=0;j<axes.length;j++){
   const {axis,h,t,g}=axes[j]
   const n=[28,97,32][k]
   for(let i=0;i<n;i++){
    const s=[rng(),rng(),rng(),rng()]
    const size=k>0?1.21:(i+rng())/n
    const w=[h,size,t,g]
    const sigma=(.091+.124*rng())*(.087+size)
    const X=axis.clone().add(new T.Vector3(rng()-.5,rng()-.5,rng()-.5).multiplyScalar(sigma)).normalize()
    const n0=k>0?0:size<.29?19:size<.67?8:4
    for(let p=0;p<=n0;p++){
     const l=P.length/3
     if(p)I.push(l-2,l-1,l,l,l-1,l+1)
     for(let u=0;u<(k?1:2);u++){
      P.push(k?.5:p/n0,u*2-1,0)
      S.push(...s);W.push(...w);H.push(X.x,X.y,X.z)
     }
    }
   }
  }
  const geom=new T.BufferGeometry()
  for(const [tag,data,n]of[['position',P,3],['seed',S,4],['wing',W,4],['heading',H,3]])
   geom.setAttribute(tag,new T.Float32BufferAttribute(data,n))
  if(!k)geom.setIndex(I)
  const prefix=['','#define CINDER\n','#define CINDER\n#define DARK\n'][k]
  const m=make(geom,prefix+stage,prefix+light,44.23+.03*k,k>0)
  m.name=['出射 · 层光','出射 · 焰尖','出射 · 逆光尘屑'][k]
  if(k===2)m.material.blending=T.NormalBlending
  m.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
  objects.push(m)
 }
 return (a,opt,t)=>{
  const active=t>=17.78&&t<=25.45||t>=42.88&&t<=52.592
  for(let i=0;i<objects.length;i++)objects[i].visible=active&&(i===0?opt.atmosphere:opt.dust)
 }
}
