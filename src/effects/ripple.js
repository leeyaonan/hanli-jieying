import {lightsFor,sheet,strips,poolOfLight} from './light.js'
import {V,smooth} from '../scene/math.js'
import roots from '../shaders/runoff.vert.glsl?raw'
import radiance from '../shaders/runoff.frag.glsl?raw'
import front from '../shaders/valleyFront.glsl?raw'
const swell=`
${front}
uniform float uRimGain;
uniform float uExpansion,uCurvature,uClock,uAxis;
varying vec3 vLocal;
varying float vCos;
void main(){
  float a=uv.x*6.283185;
  vec2 unit=vec2(cos(a),sin(a));
  #ifdef DOME
    float t=uv.y*2.401-.833;
    vec3 normal=vec3(cos(t)*unit.x,sin(t),cos(t)*unit.y);
    float tide=noise3(normal*3.42+.23*uClock)-.5;
    float fray=noise3(normal*11.41+.48*uClock)-.5;
    vec3 p=uCurvature*normal*(1.+.081*tide+.031*fray);
    p.y*=.961;
    p.y+=uAxis+43.;
    vLocal=normal;
  #else
    // Spend more rings near the lip, retaining a broad, broken wake inside.
    float v=uv.y-.682;
    float sk=v*(.34+1.26*abs(v));
    float theta=sn(unit*9.4+.43*uClock)-.5;
    float S=.865+sk;
    vec2 xz=unit*(frontRadius(unit)+sk*uExpansion);
    float raise=sin(6.3*S-.31*uClock+.38*theta)*.059*uExpansion;
    float y=uAxis+74.+raise+uExpansion*.039*theta;
    y+=.063*uExpansion*(1.-smoothstep(.19,.64,uv.y));
    float ridge=1.-smoothstep(.0,.114,abs(sk+.02));
    float curl=sn(unit*18.3+vec2(-.41,.26)*uClock);
    y+=uRimGain*uValleyFront.y*ridge*(.04+.586*curl*curl);
    vec3 p=vec3(xz.x,y,xz.y);
    vec3 normal=vec3(0.,1.,0.);
    vLocal=p;
  #endif
  vCos=dot(normal,normalize(cameraPosition-p));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const edge=`
${front}
uniform float uRimGain,uRimWidth;
uniform float uAureole,uCathedral,uClock,uExpansion;
varying vec3 vLocal;
varying float vCos;
void main(){
  #ifdef DOME
    vec3 p=vLocal;
    float t=.468*uClock;
    float h=p.y;
    float co=abs(vCos);
    // The expanding skirts pass through the camera. Fade by fragment
    // depth before the near plane cuts a whole triangle in a single frame.
    float depth=1./max(gl_FragCoord.w,1.e-6);
    if(h<=-.377||h>=.783||co<=.034||depth<=36.)discard;
    float m=f3(p*7.51+vec3(.71*t,.17*t,-.32*t));
    // A few separated skirts of light. Cut through both the grazing lip
    // and the interior, leaving open sky at the crown and between banks.
    float drift=.26*(uClock-94.);
    float knot=noise3(p*3.19+vec3(.31*drift,-.46*drift,.19*drift));
    float reach=.5+.5*sin(dot(p,vec3(6.1,3.9,-3.6))+drift+.82*m);
    float gust=mix(knot,reach,.418)+.36*(m-.5);
    float gap=smoothstep(.403,.638,gust)*(1.-smoothstep(.565,.871,h+.147*(m-.491)));
    gap*=1.-smoothstep(.561,.783,h);
    // Through a gap the far skirt is much fainter than the near one.
    gap*=.43+.57*smoothstep(-.11,.09,vCos);
    if(gap<=0.||m<=.16)discard;
    float cloud=f3(p*22.+m*2.47-.33*t);
    float lip=pow(sat(1.-co),3.1)*smoothstep(.027,.27,co);
    float crest=h+.154*(m-.48)+.198*(knot-.51)-.12;
    float rip=sd(crest,.022)+sd(crest+.296*(cloud-.51)-.163,.058);
    float fringe=sd(co-.226-.273*(m-.51),.112)*(.36+.89*cloud);
    float trace=sd(co-.186-.149*(m-.5),.064);
    float hoop=lip*(.081+.32*m+.183*cloud)+.409*rip+.189*fringe;
    hoop+=trace*(.293+.64*cloud);
    float curtain=sd(crest,.289)*(.19*m+.121*cloud);
    float alpha=uCathedral*gap*(curtain+hoop)*smoothstep(-.377,-.054,h);
    alpha*=smoothstep(36.,241.,depth);
    alpha*=smoothstep(.034,.16,co)*(.24+1.32*cloud)*smoothstep(.16,.49,m);
    vec3 color=mix(vec3(.068,.173,.526),vec3(.113,.481,.849),cloud);
  #else
    float t=uClock-83.1,r=length(vLocal.xz)/max(.1,uExpansion);
    vec2 radial=normalize(vLocal.xz);
    vec3 toEye=cameraPosition-vLocal;
    float opposing=dot(-radial,normalize(cameraPosition.xz+vec2(.001)));
    float remote=smoothstep(-.54,.47,opposing);
    float d=frontDistance(vLocal.xz)/max(.1,uExpansion);
    // Compute derivatives before masking either edge of the front.
    float pixel=min(.118,.48*fwidth(d));
    if(d>=.067||r<=.132||dot(toEye,toEye)<=7569.)discard;
    float s=f2(vLocal.xz*.009+vec2(.471*t,.184*t));
    float k=sn(radial*43.+vec2(r*1.113+t*.883,t*.706));
    float breakup=f2(vLocal.xz*.00436+vec2(.19*t,1.56*s));
    float w=sn(vLocal.xz*.023-.347*t);
    // Turbulent filaments stretch inward. Vary the number of bright
    // striations, rather than extruding an unbroken white circumference.
    float strand=sn(radial*68.+vec2(2.4*(s-.5)-3.1*d,.27*t-6.6*d+1.37*w));
    float eddy=smoothstep(.16,.83,.67*breakup+.33*k);
    float crest=d+.019*(s-.48)+.005*(strand-.55);
    // An oblique view compresses the radial band. Preserve the brightness
    // of the thick front without drawing it over foreground rock.
    float low=(1.-smoothstep(.09,.34,abs(vCos)))*(1.-.83*remote);
    low*=1.-smoothstep(86.53,88.71,uClock);
    float width=.00371*uRimWidth*(.53+1.22*k)*(1.+.69*low);
    float rim=sd(crest,width+pixel)*width/(width+pixel)+.19*sd(crest,.021*uRimWidth);
    float trail=(1.-smoothstep(-.21,.019,d))*smoothstep(.151,.726,r);
    float mist=smoothstep(.254,.831,breakup+.186*(w-.5));
    float rip=sd(crest+.024+.087*w,.011)*mist;
    float soft=trail*(.021+.222*mist+.079*k*k);
    float mask=(1.-smoothstep(.015,.067,d))*smoothstep(.132,.228,r);
    mask*=smoothstep(87.,518.,length(toEye));
    float scatter=.038+1.05*smoothstep(.264,.758,breakup+.36*(s-.46));
    float grazing=smoothstep(.016,.17,abs(vCos));
    float lip=(.76+.22*remote)*(.69+.31*grazing)*(.53+.77*k);
    float foam=sd(crest+.019+.074*strand*strand,.014+.026*eddy);
    float light=(rim*1.65+.31*rip)*lip*scatter;
    light+=low*(rim*3.12+sd(crest,.023)*.64)*(.41+.71*scatter)*(.48+.84*k);
    light+=foam*(.028+.436*eddy)*(.12+strand*strand+.55*k*k);
    light+=sd(d,.084)*(.061+.62*s*s)*(.45+.73*mist)+soft;
    float silhouette=1.-.87*smoothstep(.019,.081,pixel);
    float disperse=1.-.74*smoothstep(87.24,89.51,uClock);
    // On the far bank the line of sight crosses the windblown interior.
    // Break the crest into vapor where a curled sheet folds back on itself.
    float lee=smoothstep(.25,.958,opposing)*(1.-smoothstep(.59,.92,abs(vCos)));
    float air=smoothstep(.332,.781,.58*breakup+.254*k+.289*strand-.24*(w-.5));
    float fold=1.-smoothstep(.0037,.018,pixel);
    float through=mix(1.,.064+.697*air*air*(.23+.77*fold),lee);
    float alpha=uAureole*mask*uRimGain*light*silhouette*disperse*through;
    vec3 color=mix(vec3(.005,.624,.311),vec3(.216,1.38,1.17),.52*s+.23*breakup+.18*rim);
  #endif
  gl_FragColor=vec4(color,alpha);
}`
const spray=`
attribute vec4 aRand,aVary;
uniform float uClock,uAxis,uDraw,uCathedral,uExpansion,uAureole,uAscentPhase;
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
  // The base is inside the spray during ignition. Limit angular width
  // before a close sheet can fold into a hard triangle across the view.
  float proximity=uAscentPhase*(1.-smoothstep(205.,480.,length(cameraPosition.xz)));
  width=mix(width,min(width,.226*distance(cameraPosition,at)),proximity);
  at+=position.y*normal*width*p;
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  float strength=uDraw*uDraw*.163*smoothstep(80.94,82.71,uClock)+uAureole*.284+uCathedral*.383;
  strength*=1.-.78*proximity;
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
    const radius=.865*e.expansion
    s.uValleyFront.value.set(radius,Math.min(86,29+.035*radius),
      e.aureole*smooth(94,373,radius),e.axis+74+.059*e.expansion*Math.sin(6.3*.865-.31*p.t))
    over.visible=e.outwash>.001
    glare(ledge,0x62ffcc,e.outwash*.106,463,.092,1.693)
    ring.visible=e.aureole>.001
    shell.visible=e.cathedral>.001
    foam.visible=e.draw>.013||ring.visible||shell.visible
  }
}
