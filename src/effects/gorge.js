import {strips,flecks,poolOfLight} from './light.js'
import {V} from '../scene/math.js'

// The two streams that pass either side of the near waterfall in S027.
// Fixed to the valley. The fly-through, her slower approach and the orbit
// all traverse the same current, with the wider branches behind the crags.
const sweep=`
uniform float uClock,uRapids;
varying vec3 vFilament;
varying vec3 vColor;
#ifndef SPARK
attribute vec4 aRand,aVary;
#else
uniform vec2 uCss;
#endif
vec3 along(float t,float id,float strand){
  float family=floor(16.*id);
  float phase=hash(family+.813)*6.28;
  float offset=mod(family,2.)-.5;
  float time=uClock-77.68;
  float z=209.+4116.*t;
  float move=t*9.11+time*.751+phase;
  float spread=.234+.716*smoothstep(.0,.893,t);
  vec2 u=vec2(move,phase*3.76+strand*.24);
  vec2 flow=(n3(u).rg-.5)+.48*(n3(u*3.68).rg-.5)+.135*(n3(u*11.6).rg-.5);
  float side=(233.+488.*hash(family))*(.48+spread);
  float x=z*.186+offset*side+spread*(136.*sin(move*.71)+244.*flow.x+97.*(strand-.5));
  float y=259.+194.*t+spread*(126.*sin(move*1.243)+191.*flow.y+107.*sin(7.63*t+.24*time));
  y+=212.*t*hash(family+3.19)+66.*strand;
  return vec3(x,y,z);
}
void main(){
  #ifdef SPARK
    float id=floor(62.*position.x)/62.;
    float strand=position.y;
    float t=fract(position.z-(uClock-72.)*(.061+.076*position.y));
    vec3 q=along(t,id,strand);
    q+=vec3(fract(position.x*4317.),fract(position.z*173.),fract(position.x*173.34)) * 123. - 61.5;
    vec4 eye=viewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*eye;
    float size=fract(position.y*751.);
    gl_PointSize=clamp((.137+1.142*size)*uCss.y*projectionMatrix[1][1]/max(.1,-eye.z),1.,6.7);
    float level=(.283+.743*size)*smoothstep(38.,267.,-eye.z);
    vFilament=vec3(t,strand,id);
  #else
    float id=aRand.x;
    float strand=aRand.y;
    float t=position.x;
    vec3 q=along(t,id,strand);
    float d=distance(cameraPosition,q);
    vec3 tangent=normalize(along(t+.029,id,strand)-along(t-.029,id,strand));
    vec3 toEye=normalize(cameraPosition-q+.001);
    vec3 width=cross(tangent,toEye);
    float angle=length(width);
    width/=max(angle,.001);
    float thickness=step(.52,aVary.w);
    float radius=mix(1.12+3.47*aRand.z,47.+166.*aRand.z,thickness);
    float wave=sin(t*16.+id*218.+uClock*.341);
    vec3 wing=mix(width,normalize(vec3(.57*wave,1.,.21)),thickness*.877);
    float size=min(radius,d*.209)*(.782+.216*wave);
    vec3 vertex=q+position.y*size*wing;
    gl_Position=projectionMatrix*viewMatrix*vec4(vertex,1.);
    float upright=abs(dot(wing,width));
    float level=mix(.752,.371,thickness)*smoothstep(.023,.724,upright)*smoothstep(.056,.47,angle)*smoothstep(21.,152.,d);
    vFilament=vec3(t,position.y+.0,id);
  #endif
  float coast=smoothstep(.03,.231,t)*(1.-smoothstep(.708,.997,t));
  float grade=hash(id*27.);
  vec3 tint=mix(vec3(.011,.639,.339),vec3(.016,.728,.836),grade);
  if(grade>.926)tint=vec3(.826,.967,.212);
  float luster=.37+.77*strand;
  vColor=tint*uRapids*coast*level*luster;
}`
const filament=`
varying vec3 vFilament;
varying vec3 vColor;
uniform float uClock;
void main(){
  #ifdef SPARK
    vec2 d=gl_PointCoord*2.-1.;
    float a=1.-smoothstep(.1,.98,length(d));
  #else
    float x=vFilament.x,y=vFilament.y;
    float z=vFilament.z;
    float flow=x*16.1+1.678*(uClock-74.);
    float center=sn(vec2(flow,z*113.));
    float blur=sn(vec2(flow*2.78,3.47*y+z*121.));
    float detail=sn(vec2(flow*6.38,36.2*y+blur*1.06));
    float a=ribbon(y,1.)*pow(.812*center+.612*blur,2.3)*(.201+detail*.611);
  #endif
  gl_FragColor=vec4(vColor,a);
}`
// S027. The narrower gold thread bends against the water, while a
// packet of broad cold light curls over the lip of the exposed ridge.
const tributary=`
uniform float uClock,uRapids;
attribute vec4 aRand,aVary;
varying vec4 vJet;
varying vec3 vTint;
vec3 path(float x, float group, float seed){
  float bank=step(.22,group);
  float high=step(.419,group);
  float s=2.*bank-1.;
  float t=uClock*.74+x*3.81;
  float w=sin(t+group*11.)+.34*cos(t*2.18-12.*seed);
  float lift=smoothstep(.578,.72,group);
  float height=mix(-113.,171.+216.*seed+209.*lift,high)+93.*w;
  float turn=.82+.41*seed;
  float advance=x*mix(439.+168.*seed,18.+216.*seed,lift);
  float bend=1.-exp(-x*3.81);
  float rim=bank<.5?424.:365.+36.*group;
  float z=464.+x*371.*turn+41.*bend+22.*x*w;
  float y=rim+x*height+79.*sin(6.43*x+group*9.)*bend;
  float width=mix(41.,21.,bank);
  return vec3(-436.+s*(width+advance*turn+13.*w*bend),y,z);
}
void main(){
  float g=aRand.x;
  float t=position.x,w=position.y;
  float side=step(.216,g);
  float gold=step(.791,aVary.x)*(1.-step(.79,g));
  float seed=aRand.z;
  vec3 p=path(t,g,seed);
  vec3 tangent=normalize(path(t+.014,g,seed)-path(t-.014,g,seed));
  vec3 view=cameraPosition-p;
  float d=length(view);
  vec3 axis=cross(tangent,normalize(view));
  float face=length(axis);
  vec3 crossSection=axis/max(.0001,face);
  float lane=mix(69.+183.*aVary.y,13.+43.*aVary.w,gold);
  float width=lane*(.263+1.14*smoothstep(.0,.41,t));
  vec3 fold=normalize(vec3(0.,1.,.26*sin(t*5.+uClock*.416+g*45.)));
  p+=w*min(d*.346,width)*mix(crossSection,fold,.428);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  float dist=smoothstep(25.,161.,d)*(1.-smoothstep(1421.,3291.,d));
  float life=smoothstep(.012,.173,t)*(1.-smoothstep(.55,.997,t));
  float lum=uRapids*min(1.,uRapids)*life*dist*smoothstep(.09,.39,face)*(.141+.125*aRand.y);
  vJet=vec4(t,w,aVary.z,lum*(.49+.56*side)*(1.+1.48*gold));
  vTint=mix(vec3(.038,.371,.134),vec3(.019,.59,.397),aRand.w);
  vTint=mix(vTint,vec3(.489,.566,.063),gold);
}`
const current=`
varying vec4 vJet;
varying vec3 vTint;
uniform float uClock;
void main(){
  float t=vJet.x;
  float a=1.74*uClock+6.59*t;
  float phase=vJet.z*273.;
  float w=vJet.y;
  vec2 p=vec2(a,phase+w*1.894);
  float silk=sn(p)+.397*(sn(p*2.817)-.5);
  float d=w+.321*(silk-.5);
  float braid=sn(vec2(a*1.61+phase,d*21.6+phase));
  float noise=sn(vec2(p.x*3.11,d*86.+phase));
  float streak=sd(d-.133*(silk-.42),.219+.18*braid);
  float intensity=(.028+.67*silk*silk+.218*braid*braid)*(.61+.72*noise);
  float alpha=vJet.w*(.121+intensity)*(.6*ribbon(w,1.)+.642*streak)*(1.-smoothstep(.582,.998,abs(w)));
  gl_FragColor=vec4(vTint,alpha);
}`
export function gorge(scene,u) {
  const trail=strips(scene,'掠过飞泉的青流',u,sweep,filament,99,165,7291,38)
  const sparks=flecks(scene,'谷间浮光',u,sweep,filament,11273,39,{SPARK:1})
  const sweepOver=strips(scene,'瀑口回卷',u,tributary,current,35,81,6137,38)
  const source=poolOfLight(scene,'瀑口薄雾',39),crest=poolOfLight(scene,'峡间返光',39)
  const left=V(-462,476,517),right=V(-338,526,512)
  return bright=>{
    trail.visible=sparks.visible=sweepOver.visible=bright>.0001
    source(left,0x72fddd,.097*bright*bright*Math.min(1,bright),403,0,1.01)
    crest(right,0x67ffbe,.116*bright*bright*Math.min(1,bright),449,0,1.21)
  }
}
