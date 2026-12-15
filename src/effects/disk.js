import * as T from 'three'
import {lightsFor,sheet,strips,flecks} from './light.js'
import travel from '../shaders/disk.vert.glsl?raw'
import fade from '../shaders/globeFade.glsl?raw'
import thread from '../shaders/disk.frag.glsl?raw'
const band=`
uniform float uOrbitHeight,uOrbitRadius,uOrbitAngle,uClock,uBlossom;
varying vec3 vPoint;
varying float vFade;
varying vec3 vWorld;
void main(){
  float theta=uv.x*6.283185;
  float d=uv.y;
  vec2 r=vec2(sin(theta),cos(theta));
  #ifdef CURTAINS
    float width=.47+.161*sin(3.*theta+.129*uClock);
    float radial=mix(width,1.221,d)+.044*sin(4.*theta+6.*d-.81*uClock);
    float altitude=d*1.413;
    vec3 at=vec3(r.x*radial,(altitude-.891),r.y*radial);
    vPoint=at;
    at.y*=min(1.11,749./uOrbitRadius);
    vFade=smoothstep(.001,.361,d)*(1.-smoothstep(.66,1.,d));
  #elif defined(HALO)
    #ifdef INNER
      float radius=.751+.573*d;
    #else
      float radius=1.368+.819*d;
    #endif
    float h=r.y*radius*.941;
    vec2 horizontal=normalize(vec2(cameraPosition.z,-cameraPosition.x)+.000001);
    vec3 at=vec3(horizontal.x*r.x*radius,h-.071,horizontal.y*r.x*radius);
    vPoint=vec3(r.x,r.y,d);
    vFade=smoothstep(.0,.313,d)*(1.-smoothstep(.64,1.,d));
  #else
    float radius=.083+1.31*d;
    vec3 at=vec3(r.x*radius,.019*sin(2.*theta-.33*uClock)*radius,r.y*radius);
    vPoint=at;
    vFade=smoothstep(.0,.071,d)*(1.-smoothstep(.897,1.,d));
  #endif
  vec3 q=vec3(0.,uOrbitHeight,0.)+uOrbitRadius*at;
  vWorld=q;
  vFade*=smoothstep(22.,109.,distance(cameraPosition,q));
  gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
}`
const gleam=`
uniform float uClock,uOrbitGold,uVeil,uDisk,uWheel,uBlossom;
varying vec3 vPoint;
varying float vFade;
void main() {
  float d=length(vPoint.xz);
  vec2 p=vPoint.xz/max(.01,d);
  float spin=-uClock*.479;
  vec2 c=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
  float k=sn(c*6.711);
  float y=vPoint.y;
  #ifdef CURTAINS
    float t=uClock;
    float drape=f3(vec3(p*6.+vec2(.0,y*1.64),t*.216+y*.219));
    float f=sn(c*21.+vec2(2.7*y,-3.71*y));
    float curve=sn(p*77.+vec2(.0,t*1.293+y*1.03));
    float light=smoothstep(.241,.821,drape+.161*f)*(.427+1.273*curve*curve);
    vec3 col=mix(vec3(.017,.13,.379),vec3(.071,.877,1.07),curve);
    float beam=sd(drape-.57,.036)*.216+pow(sat(f-.07),3.)*.421;
    float a=(.076+beam)*light*uVeil;
    a*=.13+.87*smoothstep(107.5,113.,uClock);
  #else
    float interior=sd(d-.503,.153),large=sd(d-.986,.129);
    float wash=sd(d-1.019,.313);
    float g=sn(vec2(d*87.+.49*k,.431*uClock));
    float glow=sn(c*3.73+1.8*d);
    float fine=sn(vec2(231.*d+2.76*k,g+.319*uClock));
    float m=sd(d-.371,.005)+sd(d-.569,.008)+sd(d-.941,.007)+sd(d-1.153,.004);
    float a=(.177*interior+.643*large)*(.17+g*g+fine*fine)*(.41+glow);
    a+=.054*wash+1.061*m*(.411+g);
    a*=uDisk;
    a*=1.-.881*smoothstep(122.,130.,uClock)*(1.-smoothstep(.681,.891,d));
    vec3 blue=mix(vec3(.042,.351,.741),vec3(.151,.734,.789),g);
    vec3 gold=mix(vec3(.034,.093,.696),vec3(1.591,.722,.196),smoothstep(.077,.831,g+.382*glow));
    vec3 col=mix(blue,gold,uOrbitGold);
    float tide=(1.-smoothstep(108.,110.,uClock))*uWheel;
    float azimuth=dot(p,normalize(cameraPosition.xz+.00001));
    float lit=smoothstep(-.33,.83,azimuth);
    vec3 sapphire=mix(vec3(.026,.171,.859),vec3(.143,.947,1.83),smoothstep(.25,.74,glow)*g*g);
    float frost=sd(d-.819-.023*k,.049)+.297*sd(d-.869,.168);
    float blueRun=sd(d-.717,.0076)+.41*sd(d-.683,.031);
    col*=mix(vec3(1.),vec3(.567,.757,1.42),tide);
    col*=1.+tide*(-.539+1.08*lit);
    float gleam=sd(d-.996,.13)*uOrbitGold;
    float sheen=.7+.5*fine;
    float broken=sn(c*3.1+vec2(.381*uClock,.169*d)+.49*glow);
    col*=1.-uWheel*.481;
    col*=1.+uBlossom*(.356+.35*g+.377*glow);
    vec3 streaks=mix(vec3(.013,.637,.688),sapphire,smoothstep(.37,.71,uOrbitGold));
    float vigour=.136+.939*broken+.79*glow*glow;
    vec3 skim=(streaks*(frost+.36*blueRun)*vigour*.481+vec3(.023,.073,.191)*wash)*sheen;
    skim+=gleam*vec3(1.81,.747,.329)*m*.49;
    vec3 fleck=skim*lit*tide*uDisk;
  #endif
  #ifdef CURTAINS
    gl_FragColor=vec4(col,a*vFade*globeFade());
  #else
    float cover=smoothstep(mix(.091,.001,uWheel),mix(.463,.156,uWheel),d)*(1.-smoothstep(1.14,1.391,d))*vFade;
    float opacity=min(.854,(.761+.586*uVeil)*(.731+.087*k)*cover*smoothstep(.0,.831,uDisk));
    opacity=mix(opacity,.981*cover,uWheel);
    vec3 sea=mix(vec3(.002,.007,.042),vec3(.002,.009,.049)*(.46+g*.481+glow*.851),uWheel);
    gl_FragColor=vec4((col*a*.48+fleck)*vFade+sea*opacity,opacity)*globeFade();
  #endif
}`
// A broken refraction arc around the valley in S081 and S088.
const rainbow=`
uniform float uOuterHalo,uClock,uBlossom;
varying vec3 vPoint;
varying float vFade;
void main(){
  float h=vPoint.y;
  float d=vPoint.z;
  float fog=f2(vec2(vPoint.x*11.46,h*5.7+uClock*.346));
  float slit=sd(d-.431,.193);
  float light=(.176+.519*fog)*slit+.04*sd(d-.331,.415);
  float a=smoothstep(.173,.696,fog)*(1.-smoothstep(-.24,.531,h));
  vec3 hue=mix(spectral(.897-d*.817),vec3(.73,.84,.96),.57);
  float beam=sd(d-.439,.103)+.341*sd(d-.39,.27);
  float shine=sd(h+.129,.251);
  #ifdef INNER
    hue=mix(hue,vec3(.147,.783,1.21),.582);
    light=.53*beam*shine*uBlossom;
    a=.37+.67*fog;
  #else
    hue=mix(hue,vec3(.283,.697,1.13),.326);
    light+=.424*beam*shine;
    a=.32*a+.68*(.421+.71*fog)*(1.-smoothstep(.02,.63,h));
  #endif
  gl_FragColor=vec4(hue,light*uOuterHalo*vFade*a);
}`
export function makeDisk({scene,s}){
  const [u,set]=lightsFor(s,'orbitAngle orbitRadius orbitHeight disk orbitGold outerHalo veil blossom wheel')
  const sheen=sheet(scene,'金盘',u,band,fade+gleam,211,17,43)
  sheen.material.blending=T.NormalBlending
  sheen.material.premultipliedAlpha=true
  const arcs=strips(scene,'旋动的金丝与银丝',u,travel,fade+thread,219,93,21357,46)
  const stars=flecks(scene,'环上辉尘',u,travel,fade+thread,24554,47,{SPARK:1})
  const rain=sheet(scene,'柱边青幔',u,band,fade+gleam,157,33,44,{CURTAINS:1})
  const halo=sheet(scene,'山际断虹',u,band,rainbow,209,16,37,{HALO:1})
  const inner=sheet(scene,'虹内折光',u,band,rainbow,143,14,37,{HALO:1,INNER:1})
  return p=>{
    const e=p.energy
    set(e)
    sheen.visible=arcs.visible=stars.visible=e.disk>.001
    rain.visible=e.veil>.001
    halo.visible=e.outerHalo>.001
    inner.visible=halo.visible&&e.blossom>.001
  }
}
