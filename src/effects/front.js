import * as T from 'three'
import {U,V} from '../scene/math.js'
import {inAir} from '../player/travel.js'
import {poolOfLight,strips,flecks} from './light.js'

const passing=`
attribute vec4 aRand,aVary;
uniform float uClock,uReach;
uniform vec3 uSource;
varying vec2 vStrip;
varying vec4 vBand;
varying float vDepth;
void main() {
  float u=position.x;
  float id=aRand.y*6.283;
  float stripe=step(.49,aRand.z);
  float thin=step(.76,aRand.z);
  float d=aRand.x*2.-1.;
  float local=uClock-58.97;
  float multiplier=mix(.33,1.73,aVary.z);
  float x=(u-.5)*182.*multiplier+23.*(aRand.w-.5);
  float wake=step(.496,aVary.w)*smoothstep(.017,.342,local);
  float z=uReach*(.813+.233*aVary.y)+16.7*d*abs(d)-.00037*x*x-wake*(7.+aVary.x*10.);
  vec2 ph=vec2(x*.043+id+local*.038,z*.061-1.73*local);
  float edge=.63+2.21*abs(d)+.083*abs(uReach)+.6*wake;
  float curl=(sn(ph)-.5)+.57*(sn(ph*3.13+4.)-.5)+.091*sin(x*.54+local*8.+id);
  float y=edge*(curl*.89+.84*sin(.131*x+id*.33+local*2.612));
  y+=d*1.22+.019*x+2.311*local+.011*uReach-.34*wake;
  float angle=id+.51*sin(x*.14+local*.43);
  float radius=mix(2.71+1.3*aVary.x,.38+.53*aVary.x,stripe);
  radius=mix(radius,.013+.072*aVary.y,thin);
  vec3 at=vec3(x,y,z);
  at.yz+=vec2(.676*cos(angle)+.729,sin(angle)*1.46)*radius*position.y*(1.+.27*curl);
  at.z+=.526*curl*edge;
  float q=.195;
  at.xz=mat2(cos(q),-sin(q),sin(q),cos(q))*at.xz;
  vec4 eye=viewMatrix*vec4(uSource+at,1.);
  gl_Position=projectionMatrix*eye;
  vStrip=vec2(x*.076,position.y);
  vBand=vec4(d,stripe,thin,id);
  vDepth=-eye.z;
}`
const scatter=`
uniform float uClock,uCrest;
varying vec2 vStrip;
varying vec4 vBand;
varying float vDepth;
void main(){
  float w=vStrip.t;
  float t=uClock-58.9;
  vec2 q=vec2(vStrip.s-t*1.36,vBand.w+w*.31);
  float noise=sn(q*2.77)+.38*sn(q*9.);
  float thread=sn(q*vec2(16.,41.)-t*.343);
  float thick=pow(sat(1.-abs(w)),1.53);
  float lobe=thick*(.076+noise*.71+.34*thread);
  float feather=smoothstep(.28,.75,noise)*smoothstep(.14,.79,thread);
  vec3 teal=mix(vec3(.012,.206,.145),vec3(.08,.613,.535),sat(.74*noise-.08));
  teal+=vec3(.143,.267,.174)*smoothstep(.511,1.1,noise)*vBand.y;
  float d=abs(vBand.x);
  float energy=mix(.088,.175,vBand.y)*mix(1.,2.86,vBand.z)*(1.19-.61*d);
  float a=smoothstep(.21,2.,vDepth)*uCrest*energy*(.31+1.487*smoothstep(.16,1.06,noise))*(lobe+feather*thick*.62);
  gl_FragColor=vec4(teal,a);
}`
const dustVertex=`
uniform float uReach,uClock,uCrest;
uniform vec3 uSource;
uniform vec2 uCss;
varying vec3 vTint;
varying float vSpark;
void main(){
  vec3 seed=position;
  float phase=uClock-58.94;
  float z=seed.z;
  float angle=seed.x*143.+phase*(.93+seed.z);
  float x=(seed.x-.5)*41.;
  vec3 d=vec3(x,(seed.y-.5)*(3.73+abs(x)*.44)+.488*phase,uReach*.719+(z-.5)*31.-.181*x);
  d.xy+=vec2(.851*cos(angle),sin(angle))*1.16;
  vec4 eye=viewMatrix*vec4(uSource+d,1.);
  gl_Position=projectionMatrix*eye;
  float rnd=fract(z*728.341);
  gl_PointSize=clamp(uCss.y*.087*(.091+rnd*rnd)/max(.01,-eye.z),1.,10.);
  vSpark=uCrest*smoothstep(.61,1.63,-eye.z)*(.34+.66*rnd);
  vTint=mix(vec3(.118,.851,.946),vec3(.274,1.3,.241),fract(seed.x*191.37));
}`
const dustFragment=`
varying vec3 vTint;
varying float vSpark;
void main(){
  vec2 q=gl_PointCoord-.5;
  float cut=abs(q.y-q.x*.45)*1.71+abs(q.x)*.86;
  gl_FragColor=vec4(vTint,vSpark*smoothstep(.12,.53,.61-cut));
}`
const fingerVertex=`
uniform float uClock,uFinger;
uniform vec3 uOne,uTwo;
uniform vec2 uCss;
varying float vFire;
void main(){
  float life=fract(position.x+uClock*(.63+.894*position.z));
  float phi=position.y*23.+life*4.+uClock*.52;
  vec3 q=mix(uOne,uTwo,position.z);
  float r=.003+.044*life*(.34+.66*position.x);
  q+=vec3(r*cos(phi),r*sin(phi)+life*life*.023,r*sin(position.z*32.+life*3.481));
  vec4 eye=viewMatrix*vec4(q,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp(uCss.y*(.00071+.0038*position.z*position.z)/max(.05,-eye.z),1.,8.61);
  vFire=uFinger*smoothstep(.076,.16,-eye.z)*sin(life*3.14159)*(.319+.381*sin(uClock*12.51+position.y*23.));
}`
const fingerFragment=`
varying float vFire;
void main(){
  vec2 q=2.*gl_PointCoord-1.;
  gl_FragColor=vec4(.237,1.86,1.23,max(.0,vFire)*sat(1.-dot(q,q)));
}`

export function firstWave({scene,s},mu) {
  const source=inAir(V(),58.933)
  source.y+=1.7
  const bands={...s,uSource:U(source),uCrest:U(0),uReach:U(0)}
  const sheet=strips(scene,'横贯云谷的青浪',bands,passing,scatter,71,121,4807,56)
  const spray=flecks(scene,'青浪中的飞屑',bands,dustVertex,dustFragment,5291,57)
  const first=poolOfLight(scene,'右手食指')
  const second=poolOfLight(scene,'右手中指')
  const nimbus=poolOfLight(scene,'指间青气')
  const summon=poolOfLight(scene,'召毯微光')
  const flash=poolOfLight(scene,'收起小瓶时的明灭')
  const one=V(),two=V(),middle=V()
  const hand={...s,uOne:U(one),uTwo:U(two),uFinger:U(0)}
  const stars=flecks(scene,'指间游光',hand,fingerVertex,fingerFragment,74,66)
  const jade=new T.PointLight(0x39ffdb,0,.41,1.74)
  jade.name='掌上的反光'
  scene.add(jade)
  const {joints}=mu.right
  return function update(p){
    const {t,energy:{crest,reach,finger,leading,jade:stow}}=p
    p.front=crest
    sheet.visible=spray.visible=crest>.0001
    bands.uCrest.value=crest
    bands.uReach.value=reach
    stars.visible=finger>.0001
    hand.uFinger.value=finger
    one.set(.007065952,-.020824969,.001183618).applyMatrix4(joints.Index3.matrixWorld)
    two.set(.012430757,-.026080966,.001575775).applyMatrix4(joints.Middle3.matrixWorld)
    middle.lerpVectors(one,two,.5)
    jade.intensity=.0035*finger
    jade.position.copy(middle)
    jade.position.y+=.014
    const power=finger*(.92+.087*Math.sin(t*11.42)+.06*Math.cos(t*21.6))
    first(one,0x51ffda,power*3.23,.101,1.81)
    second(two,0x56ffbc,power*2.36,.076,1.46)
    nimbus(middle,0x25eab7,power*.682,.387)
    middle.set(-.18,1.113,.277).applyMatrix4(mu.hero.matrixWorld)
    summon(middle,0x89ffde,leading*1.05,.36,.28,2.381)
    mu.vessel.group.getWorldPosition(middle)
    flash(middle,0xffcd63,stow*.94,.36,.75)
  }
}
