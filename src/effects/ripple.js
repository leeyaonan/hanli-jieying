import {lightsFor,sheet,strips,poolOfLight} from './light.js'
import {V} from '../scene/math.js'
import roots from '../shaders/runoff.vert.glsl?raw'
import radiance from '../shaders/runoff.frag.glsl?raw'
const swell=`
uniform float uExpansion,uCurvature,uClock,uAxis;
varying vec3 vLocal;
varying float vCos;
void main(){
  float a=uv.x*6.283185;
  vec2 unit=vec2(cos(a),sin(a));
  #ifdef DOME
    float t=uv.y*2.401-.833;
    vec3 normal=vec3(cos(t)*unit.x,sin(t),cos(t)*unit.y);
    vec3 p=uCurvature*normal*(1.+.033*(noise3(normal*11.41+.48*uClock)-.5));
    p.y*=.961;
    p.y+=uAxis+43.;
    vLocal=normal;
  #else
    float u=uv.y;
    float S=.092+u*.997;
    float theta=sn(unit*9.4+.43*uClock)-.5;
    vec2 xz=unit*S*uExpansion;
    float raise=sin(6.3*S-.31*uClock+.38*theta)*.059*uExpansion;
    float y=uAxis+74.+raise+uExpansion*.039*theta;
    y+=.063*uExpansion*(1.-smoothstep(.19,.64,u));
    vec3 p=vec3(xz.x,y,xz.y);
    vec3 normal=vec3(0.,1.,0.);
    vLocal=p;
  #endif
  vCos=dot(normal,normalize(cameraPosition-p));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const edge=`
uniform float uAureole,uCathedral,uClock,uExpansion;
varying vec3 vLocal;
varying float vCos;
void main(){
  #ifdef DOME
    vec3 p=vLocal;
    float t=.468*uClock;
    float h=p.y;
    float m=f3(p*7.51+vec3(.71*t,.17*t,-.32*t));
    float cloud=f3(p*22.+m*2.47-.33*t);
    float snarl=smoothstep(.193,.91,m);
    float co=abs(vCos);
    float rip=sd(h+.18*(m-.48)-.134,.026)+sd(h+.367*(cloud-.51)-.267,.093);
    float lip=pow(sat(1.-co),3.1)*smoothstep(.013,.25,co);
    float beam=sd(h-.034,.42);
    float hoop=lip*(.06+snarl*.766+.478*cloud)+.431*rip;
    float curtain=beam*(.46*snarl+.241*cloud);
    float alpha=uCathedral*(curtain+hoop)*smoothstep(-.659,-.171,h)*(.394+.849*cloud)*smoothstep(.0,.12,co);
    vec3 color=mix(vec3(.089,.174,.551),vec3(.173,.451,.739),snarl);
  #else
    float t=uClock-83.1,r=length(vLocal.xz)/max(.1,uExpansion);
    vec2 radial=normalize(vLocal.xz);
    float theta=sn(radial*9.4+.43*uClock)-.5;
    float k=sn(radial*43.+vec2(r*1.113+t*.883,t*.706));
    float s=f2(vLocal.xz*.009+vec2(.471*t,.184*t));
    // A narrow moving front and a broken trail of scattered light.
    // Light from the far side is seen through the wave, the near side
    // scatters into the cloud below the viewer.
    vec3 toEye=cameraPosition-vLocal;
    float remote=smoothstep(-.29,.37,dot(-radial,normalize(cameraPosition.xz+vec2(.001))));
    float breakup=f2(vLocal.xz*.00436+vec2(.19*t,1.56*s));
    float w=sn(vLocal.xz*.023-.347*t);
    float d=r-.865+.005*theta+.014*(s-.48);
    float rim=sd(d,.00371)+.204*sd(d,.019);
    float trail=(1.-smoothstep(-.26,.0072,d))*smoothstep(.128,.725,r);
    float falls=sd(d,.091)*(.121+.371*k*k);
    float mist=smoothstep(.314,.791,breakup+.176*(w-.5));
    float soft=trail*(.011+.284*mist+.074*k*k);
    float mask=(1.-smoothstep(.013,.052,d))*smoothstep(.127,.227,r);
    mask*=smoothstep(67.,479.,length(toEye))*smoothstep(.012,.143,abs(vCos));
    float crest=(.038+.983*remote)*(.44+.39*s+.33*k);
    float alpha=uAureole*mask*((rim*1.3+falls*.879)*crest+soft);
    vec3 color=mix(vec3(.043,.621,.294),vec3(.37,1.14,.882),.74*s+.26*breakup);
  #endif
  gl_FragColor=vec4(color,alpha);
}`
const spray=`
attribute vec4 aRand,aVary;
uniform float uClock,uAxis,uDraw,uCathedral,uExpansion,uAureole;
varying vec4 vSet;
varying vec3 vTint;
void main(){
  float t=position.x;
  float theta=aRand.x*6.283185+.073*sin(3.1*t+uClock*.38+aRand.y*21.);
  float f=1.-aRand.w*aRand.w;
  float rise=mix(1.,.271,smoothstep(85.97,88.4,uClock));
  float lengthMax=mix(1311.,max(639.,uExpansion),rise);
  float d=t*lengthMax*(.384+.878*aRand.z);
  float burst=sin(t*5.87+aRand.z*18.52-.94*uClock);
  float h=62.+411.*aVary.z*smoothstep(.02,.84,t)+.273*d*(aVary.y-.5);
  h+=66.*burst+97.*t*t*f+51.*(sn(vec2(t*13.-uClock*.47,aRand.z*39.))-.5);
  theta+=.069*(sn(vec2(t*9.691-1.17*uClock,aRand.x*39.13))-.5);
  vec3 at=vec3(cos(theta)*d,uAxis+h-112.*f,sin(theta)*d);
  float curtain=step(.213,aRand.y);
  float width=(4.7+curtain*(38.+129.*aVary.x))*(.37+.9*t);
  vec3 tangent=vec3(cos(theta),.171+h*.000243,sin(theta));
  vec3 a=cross(tangent,normalize(cameraPosition-at));
  vec3 normal=mix(normalize(a+.0001),vec3(0.,1.,0.),curtain*.54);
  float p=smoothstep(.073,.52,length(a));
  at+=position.y*normal*width*p;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  float strength=uDraw*uDraw*.163*smoothstep(80.94,82.71,uClock)+uAureole*.284+uCathedral*.383;
  vSet=vec4(t,position.y,aRand.z,p*strength*(1.-.71*curtain)*smoothstep(61.,447.,distance(cameraPosition,at)));
  vec3 green=mix(vec3(.017,.466,.761),vec3(.031,1.57,.512),aRand.w);
  vTint=mix(green,vec3(.143,.447,.934),uCathedral*.791);
}`
const haze=`
uniform float uClock;
varying vec4 vSet;
varying vec3 vTint;
void main(){
  float t=vSet.x,w=vSet.y;
  vec2 uv=vec2(5.612*t-1.66*uClock,263.*vSet.z+.564*w);
  float broad=sn(uv);
  float scales=sn(uv*vec2(1.66,6.8)+broad*.59);
  float n=.49*broad+.316*scales+.194*sn(vec2(w*18.,t*24.-4.*uClock)+vSet.z*97.);
  float p=smoothstep(.027,.294,t)*(1.-smoothstep(.34,.969,t));
  float mask=ribbon(w,1.)*(.042+3.79*pow(n,3.61));
  gl_FragColor=vec4(vTint,mask*p*vSet.w);
}`
export function firstRipple({s,scene},broad){
  const [u,set]=lightsFor(s,'axis aureole expansion cathedral curvature draw outwash')
  const ring=sheet(scene,'青环扫过群山',u,swell,edge,192,38,43)
  const shell=sheet(scene,'青蓝弧顶',u,swell,edge,93,64,42,{DOME:1})
  const foam=strips(scene,'上卷的灵浪',u,spray,haze,183,74,13195,44)
  const over=broad.ribbons('绕峰上掠的青气',u,roots,radiance,148,84,51816,45,(_,b,i)=>b.getW(i)>=.324)
  const glare=poolOfLight(scene,'岩面反光',45)
  const ledge=V(-9,249,83)
  return p=>{
    const e=p.energy
    set(e)
    over.visible=e.outwash>.001
    glare(ledge,0x62ffcc,e.outwash*.106,463,.092,1.693)
    ring.visible=e.aureole>.001
    shell.visible=e.cathedral>.001
    foam.visible=e.draw>.013||ring.visible||shell.visible
  }
}
