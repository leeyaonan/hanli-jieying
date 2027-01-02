import {opticalPath} from './光场.js'
// 以骨盆以下为中心的有限灵气。沿观察射线取样，只积分到实景或法相首面。
// 同一场有内核、迎风弧与拖向身后的大涡，转到侧后方能看见距离。
import {mist} from './灵体.js'
import {softDepth} from './透层.js'
const io=mist+`
uniform float uEcho,uWell;
uniform vec3 uBase;
varying vec3 B;
varying vec2 project;
varying float depth;
`
const v=io+`
void main(){
 B=position;
 vec4 p=modelViewMatrix*vec4(B,1.);
 float scale=length(modelMatrix[0].xyz);
 project=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]/scale);
 depth=-p.z/scale;
 gl_Position=projectionMatrix*p;
}`
const restore=io+softDepth+`
void main(){
 if(uHasSolid<.5||uHasLower<.5)discard;
 vec3 V=B-(uViewer-uBase);
 float L=length(V);
 gl_FragDepth=readVeil(V/L,depth/L,true,ivec2(gl_FragCoord.xy));
 gl_FragColor=vec4(0.);
}`
const f=io+softDepth+opticalPath+`
const vec3 cyan=vec3(.003,.962,.62);
const vec3 blue=vec3(.006,.354,.846);
const vec3 mistBlue=vec3(.14,.89,.97);
const vec3 leaf=vec3(.213,1.,.512);
const vec3 gold=vec3(1.,.68,.14);
float flow(vec4 n){return dot(n,vec4(.51,.28,.13,.08));}
vec4 air(vec3 p,vec3 drift){
 vec3 k=p;
 float h=k.y;
 float rr=length(k.xz);
 float radial=rr+.18*k.z;
 float turn=uT*.237+h*1.34+.94*rr;
 float c=cos(turn),s=sin(turn);
 k.xz=mat2(c,s,-s,c)*k.xz;
 vec3 t0=vec3(-.012,-.087,.09)*uT;
 vec3 key=k*vec3(1.,.56,1.16)+drift;
 vec4 low=textureLod(uNoise,key*.537+.13*t0,0.);
 vec3 rot=low.gbr-.5;
 vec4 belly=textureLod(uNoise,key+rot*.242+t0*.289,0.);
 vec4 high=textureLod(uNoise,.81*k+rot*.16+1.3*belly.gbr+t0*.173,0.);
 vec4 fold=textureLod(uNoise,2.31*key+rot*.357+.143*belly.gab+t0*.58,0.);
 float a=flow(low),b=flow(belly),d=flow(fold);
 float detail=.46*a+.34*b+.20*d;
 float roll=.57*b+.31*d+.12*high.r;
 float stream=smoothstep(.373,.744,detail+.24*(roll-.5));
 float surge=bell(h+.071-.57*(a-.47)-.37*(b-.46)+.091*k.x,.113+.213*roll);
 float near=bell(radial-.063,.226+.12*uEcho);
 float floor0=bell(h+.108+.14*(b-.5),.237);
 float flare=bell(radial-.347,.189)*(.16+.84*floor0);
 float stem=bell(h-.109+.068*rot.y,.197)*near;
 float core=bell(h+.104,.214)*near;
 float wind=(.56+.73*roll)*(.24+.58*min(1.,uGust*uWind)+.68*uEcho);
 float clear=1.-smoothstep(.49,.782,radial);
 float above=1.-smoothstep(.167-.042*uWarm,.422-.091*uWarm,h-.25*(a-.5));
 float below=smoothstep(-.411,-.24,h);
 float dens=(.42*stem+.84*core+.61*flare+.22*floor0)*clear*(.18+.76*surge);
 float bank=(.34+.76*stream)*(.32+1.01*roll)*above*below;
 float edge=bell(roll-.54,.038)*smoothstep(.42,.66,d);
 float rise=bell(radial-.206-.187*(.16-h)-.193*(b-.51),.041+.093*roll)*bell(h+.041,.22);
 float tail=bell(k.z+.113,.234)*floor0;
 float shell=bell(h-.108+.22*rr-.126*k.z+.134*rot.y,.029);
 float shine=bell(radial-.325,.132)*(.33+.67*stream)*shell;
 vec3 tone=mix(blue,cyan,smoothstep(.28,.724,a+.28*rot.z));
 vec3 base=mix(cyan,leaf,.26+.49*stream);
 float scatter=pow(sat(.071+.59*stream+.51*roll),3.);
 float sheet=(.48*rise+.37*shine+.34*tail)*bank*wind;
 vec3 col=tone*dens*(.36+.61*scatter)*bank;
 col+=mix(mistBlue,base,sat(.47+rot.y))*sheet*(.43+.58*scatter)*clear;
 col+=mix(leaf,gold,smoothstep(.623,.869,d+.22*high.b))*(.86*edge+1.68*pow(d,7.))*dens*scatter;
 col+=mix(mistBlue,cyan,roll)*(.12+.73*pow(high.a,6.))*stream*rise*clear*below;
 col+=base*shine*(.36+.94*uWarm)*bank;
 float dust=pow(high.a,15.)*pow(fold.b,4.);
 col+=vec3(.71,1.,.84)*dust*sheet*1.35*uDust;
 return vec4(col,bank*dens+sheet*.51);
}
vec4 integrate(vec3 eye,vec3 D,vec3 scale,float lo,float stepLen){
 vec3 drift=vec3(.029,-.118,.074)*uT;
 vec4 sum=vec4(0.);
 for(int i=0;i<11;i++){
  vec3 p=eye+D*(lo+(float(i)+.5)*stepLen);
  float fade=1.-smoothstep(.573,.976,dot(p*scale,p*scale));
  if(fade<.008)continue;
  vec4 gas=air(p,drift);
  sum+=gas*(stepLen*fade*exp(-1.82*sum.a));
 }
 return sum;
}
void main(){
 vec3 eye=uViewer-uBase;
 vec3 V=B-eye;
 float L=length(V);
 vec3 D=V/L;
 vec3 scale=vec3(1./.94,1./.565,1./1.019);
 vec3 ray=D*scale,org=eye*scale;
 float a=dot(ray,ray),b=dot(ray,org),c=dot(org,org)-1.;
 float square=b*b-a*c;
 if(square<=0.)discard;
 float h=sqrt(square);
 float lo=max(.001,(-b-h)/a),hi=(-b+h)/a;
 if(hi<=lo)discard;
 float z=depth/L;
 if(uHasLower>.5&&uHasSolid>.5){
  float val=readVeil(D,z,false,surfacePixel());
  float mid=project.y/min(-1.e-9,(2.*val-1.)-project.x)/z;
  hi=min(hi,mid);
  if(hi<=lo)discard;
 }
 float stepLen=(hi-lo)/11.;
#ifdef FX_INTEGRATE
 gl_FragColor=integrate(eye,D,scale,lo,stepLen);
 pathLength=hi-lo;
#else
 vec4 sum=samePath(hi-lo) ? texture(uRadiance,gl_FragCoord.xy/uView) : integrate(eye,D,scale,lo,stepLen);
 float show=smoothstep(-.16,.61,uBirth)*(1.-smoothstep(.073,.974,uBreak));
 float att=(.742-.409*uWarm+.26*uWell-.204*uEcho+.16*uShock)*show*uSpirit*uField;
 float near=mix(.281,.93,smoothstep(.149,.716,length(eye)));
 if(uTerrace>.5){
  float seal=smoothstep(7.2,8.45,uNow)*(1.-smoothstep(16.7,17.54,uNow));
  near*=(1.13+1.61*uEcho)*(1.-.69*seal);
 }
 att*=1.-.534*uEcho-.269*uWarm;
 vec3 col=sum.rgb*att*near*mix(vec3(1.),vec3(.431,.724,.884),uWarm);
 // 远山遮住衣摆处保留回流，云带上缘让出手印。
 float alpha=1.-exp(-sum.a*.83*att*near);
 float z0=max(.001,(lo+min(.0001,.29*stepLen))*z);
 gl_FragDepth=.5+.5*(project.x+project.y/z0);
 gl_FragColor=vec4(col,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
#endif
}`
export function roots({T,lightField,make,common}){
 const center=new T.Vector3()
 common.uBase={value:center}
 const shell=make(new T.SphereGeometry(1.035,39,26),v,f,43)
 shell.name='云根 · 腰下回流'
 Object.assign(shell.material,{side:T.BackSide,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
 lightField(shell,'#define FX_INTEGRATE\n'+f,u=>u.uTerrace.value?3:2,true)
 const veil=make(new T.SphereGeometry(1.043,31,24),v,restore,42.75)
 veil.name='薄纱 · 宿主大气透层'
 Object.assign(veil.material,{side:T.BackSide,colorWrite:false,depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,blending:T.NoBlending})
 return (a,o,pelvis)=>{
  center.set(0,.37,-.014).applyMatrix4(pelvis)
  center.y+=.016*a.echo-.037*a.warm
  // 随骨盆把体积雾抬到束带下，避免从台上看到完整直立的下摆。
  if(common.uTerrace.value){
   center.y+=.148+.126*a.echo
   center.z+=.036+.044*a.echo
  }
  veil.position.copy(center);veil.visible=a.birth>-.44&&a.breakup<1.37
  shell.position.copy(center)
  shell.visible=o.atmosphere&&a.birth>-.16&&a.breakup<.974
 }
}
