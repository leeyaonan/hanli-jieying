import {NormalBlending} from 'three'
import {gorge} from './gorge.js'
import {V} from '../scene/math.js'
import {lightsFor,strips,flecks,sheet,poolOfLight} from './light.js'
import ribbon from '../shaders/confluence.vert.glsl?raw'
import glow from '../shaders/confluence.frag.glsl?raw'

const bowl=`
uniform float uClock,uFunnel,uAxis;
varying vec3 vPosition;
void main(){
  float r=uv.y;
  float theta=uv.x*6.2831853+1.32*log(r+.067)+.237*uClock;
  vec2 base=vec2(sin(theta),cos(theta));
  float radius=18.+r*721.;
  vec2 p=radius*base;
  float height=uAxis+6.+128.*r-161.*exp(-8.7*r);
  height+=r*33.*(sn(p*.009+uClock*.67)-.5);
  vec3 q=vec3(p.x,height,p.y);
  vPosition=q;
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`
// A continuous depression below the scattering layer. Looking down the
// axis, scattered light is lost into the lower, shadowed turn of the flow.
const throat=`
uniform float uFunnel,uAxis,uClock;
varying vec3 vPosition;
void main(){
  vec2 xy=vPosition.xz;
  float d=length(xy);
  float f=sn(xy*.021+uClock*.281);
  float h=1.-smoothstep(18.,219.,d+29.*(f-.5));
  vec3 eye=cameraPosition-vec3(0.,uAxis,0.);
  float k=smoothstep(.15,.59,normalize(eye).y)*(1.-smoothstep(761.,1671.,length(eye)));
  gl_FragColor=vec4(.002,.009,.009,k*h*uFunnel*uFunnel*.971);
}`
const vacuum=`
uniform float uFunnel,uClock,uAxis;
varying vec3 vPosition;
void main(){
  vec2 x=vPosition.xz;
  float d=length(x)/750.;
  float fade=smoothstep(.078,.221,d)*(1.-smoothstep(.397,.984,d))*uFunnel;
  vec2 dir=x/(length(x)+.0001);
  float spin=(uClock-76.)*.528+1.51*log(d+.074);
  mat2 m=mat2(cos(spin),sin(spin),-sin(spin),cos(spin));
  vec2 n=m*dir;
  vec2 p=(.62+d*2.61)*n;
  float t=.256*uClock;
  float f=f2(.781*p+t);
  vec2 swell=n3(1.76*p-t).rg-.5;
  vec2 wisps=n3(11.*p-2.86*t+swell).rg-.5;
  vec2 q=p+.49*swell+.093*wisps+.35*f;
  float arcs=f2(q*2.61+t*.41);
  float radial=sn(4.286*n+vec2(1.,3.4)*d+2.31*swell);
  float noise=sn(q*91.-2.*t);
  float j=sn(q*187.+t*11.);
  float heat=pow(sat(1.427*arcs-.091),4.);
  heat=(heat+.049*radial+.032)*(.881+.49*noise);
  vec3 colour=mix(vec3(.002,.411,.316),vec3(.057,.862,.91),radial);
  float gold=smoothstep(.593,.696,f2(1.51*p));
  colour=mix(colour,vec3(.753,.37,.223),gold);
  float seam=sd(arcs-.63,.051)+.5*sd(arcs-.542,.023);
  float alpha=fade*heat*(.308+.549*seam+1.93*pow(j,5.));
  gl_FragColor=vec4(colour,alpha);
}`
const spiral=`
uniform float uClock,uAxis,uFunnel;
varying vec3 vTint;
varying float vEnergy;
#ifdef DUST
uniform vec2 uCss;
#else
attribute vec4 aRand,aVary;
varying vec2 vUv;
varying float vId;
#endif
vec3 locus(float u,float id,float chaos,float speed) {
  float family=floor(6.*id);
  float variation=fract(id*6.)-.5;
  float phase=hash(1.315+family);
  float a=1.047198*family+.267*variation+1.103*log(u+.064)+(uClock-76.)*(.495+.127*phase+.03*speed);
  a+=.304*sin(7.*u+.719*uClock+phase*167.)+.168*sin(.591*uClock+4.*u+phase*37.);
  vec2 radial=vec2(sin(a),cos(a));
  vec2 transverse=vec2(radial.y,-radial.x);
  vec2 v=vec2(u*8.+uClock*.974,53.41*id+.364*uClock);
  vec2 flutter=(n3(v).rg-.5)+.286*(n3(v*3.823).rg-.5)+.111*(n3(v*11.476).rg-.5);
  float r=23.+u*571.+u*chaos*136.;
  vec2 p=(r+7.*chaos)*radial+transverse*(flutter.x*66.+chaos*27.)*(.442+.738*u);
  vec2 band=vec2(u*9.31+.618*uClock,phase*16.+variation*.71);
  vec2 eddy=n3(band).rg-.5+.462*(n3(3.942*band+uClock*.429).rg-.5);
  p+=(.2+.8*u)*(138.*eddy+42.*(n3(.106*p+uClock*.478).rg-.5));
  float y=uAxis+4.+u*121.-161.*exp(-8.2*u)+flutter.y*44.+chaos*(11.+u*58.);
  return vec3(p.x,y,p.y);
}
void main(){
  #ifdef DUST
    float id=floor(position.y*43.)/43.;
    float t=fract(position.x-uClock*(.082+.033*id));
    float u=pow(t,1.26);
    float chaos=position.z-.5;
    float shift=fract(5329.441*position.y)-.5;
    float rnd=fract(position.z*491.);
    vec3 q=locus(u,id,chaos*.691,hash(id));
    vec3 drift=vec3(shift,rnd-.5,fract(position.y*478.)-.5)*(14.+58.*u);
    q+=drift*.913;
    vec4 eye=viewMatrix*vec4(q,1.);
    float bright=fract(position.x*3317.23);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*(.184+1.219*bright*bright)/max(.1,-eye.z),1.,3.72);
    float lum=(.051+.711*bright*bright)*smoothstep(25.,207.,-eye.z);
    gl_Position=projectionMatrix*eye;
  #else
    float u=position.x;
    float id=aRand.x;
    float chaos=aVary.y-.5;
    float speed=aVary.w;
    vec3 q=locus(u,id,chaos,speed);
    vec3 direction=locus(u+.003,id,chaos,speed)-q;
    vec3 crossDir=normalize(cross(direction,cameraPosition-q));
    float thick=step(.39,aVary.x);
    float width=(.75+1.07*aRand.z+thick*(17.+70.*aVary.z))*(.457+.676*u);
    q+=crossDir*position.y*width;
    float lum=mix(.291,.042,thick)*(.113+1.39*aRand.w);
    lum*=.062+2.34*smoothstep(.27,.906,sn(vec2(u*11.+.961*uClock,8.6*id)));
    vUv=position.xy;
    vId=aRand.y;
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  #endif
  float f=hash(id+3.1);
  vTint=mix(vec3(.007,.542,.233),vec3(.029,.914,.862),hash(id*43.));
  if(f>.908)vTint=vec3(.973,.396,.18);
  vEnergy=lum*uFunnel*smoothstep(.077,.214,u)*(1.-smoothstep(.41,.989,u));
}`
const threads=`
uniform float uClock;
varying vec3 vTint;
varying float vEnergy;
#ifndef DUST
varying vec2 vUv;
varying float vId;
#endif
void main(){
  #ifdef DUST
  vec2 c=gl_PointCoord*2.-1.;
  float a=sat(1.-dot(c,c));
  #else
  if(vEnergy<=.00001){gl_FragColor=vec4(0.);return;}
  float w=vUv.y;
  vec2 x=vec2(vUv.x*26.+uClock*3.,w*3.13+vId*959.);
  float j=sn(x*.5)+.367*sn(x*3.)+.15*sn(21.*x);
  float a=ribbon(w,1.)*j*j*(.213+.891*sn(x*vec2(1.,5.7)));
  #endif
  gl_FragColor=vec4(vTint,vEnergy*a);
}`
export function makeConfluence({scene,s},broad){
  const [u,set]=lightsFor(s,'confluence draw funnel axis rapids outwash')
  const through=gorge(scene,u)
  const stream=strips(scene,'五色涌向药园',u,ribbon,glow,281,158,36347,32)
  const curtain=strips(scene,'山间翠涛',u,ribbon,glow,82,151,21889,33,{SHEET:1})
  const shadow=sheet(scene,'涡底背光',u,bowl.replace('18.+r*721.','r*739.'),throat,91,54,33)
  shadow.material.blending=NormalBlending
  const whorl=sheet(scene,'深涡',u,bowl,vacuum,157,71,34)
  const spiralBands=broad.ribbons('螺旋的白绿光带',u,spiral,threads,147,181,4082,36,(_,b,i)=>b.getX(i)>=.39)
  const dust=flecks(scene,'铜砂与青屑',u,spiral,threads,58351,37,{DUST:1})
  const glowAt=poolOfLight(scene,'灵气交汇',32,s.uAscentPhase)
  const origin=V()
  return ({energy:e})=>{
    set(e)
    s.uGorge.value=e.rapids
    through(e.rapids)
    stream.visible=e.confluence>.0001
    curtain.visible=e.draw>.0001
    shadow.visible=whorl.visible=spiralBands.visible=dust.visible=e.funnel>.0001
    glowAt(origin.set(0,e.axis+43,0),0x6affdf,.57*e.confluence*(1.-.97*e.funnel)*(1.-.628*e.outwash),984,.339)
  }
}
