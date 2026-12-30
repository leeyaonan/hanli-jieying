import {lightsFor,sheet,strips,poolOfLight} from './light.js'
import {U,V,smooth} from '../scene/math.js'
import {valleyRelief,sampleRelief} from './valleyRelief.js'
import {valleyClouds} from './valleyClouds.js'
import roots from '../shaders/runoff.vert.glsl?raw'
import radiance from '../shaders/runoff.frag.glsl?raw'
import front from '../shaders/valleyFront.glsl?raw'
const swell=`
${front}
uniform float uRimGain;
uniform float uExpansion,uCurvature,uClock,uAxis;
varying vec3 vLocal;
varying float vCos;
#ifndef DOME
  ${sampleRelief}
  varying vec3 vSlope;
#endif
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
    // Fold the inner shoulder above the lip. Viewed across the valley,
    // this gives the wave a real cross section even at a grazing angle.
    vec3 rock=valleySlope(xz);
    vec2 slope=rock.yz;
    float bank=smoothstep(-211.,74.,rock.x-y);
    vSlope=vec3(dot(slope,vec2(-unit.y,unit.x)),dot(slope,unit),bank);
    float roll=1.-smoothstep(.0,.171,abs(sk+.071));
    float body=roll*(1.-smoothstep(-.063,.004,sk));
    float face=smoothstep(-.012,.047,sk)*(1.-smoothstep(.051,.097,sk));
    float high=sn(13.*unit+vec2(.32,-.46)*uClock+theta);
    float climb=bank*(.31+.69*max(.0,vSlope.y));
    float height=body*(.126+.427*high+.284*curl*curl)-face*.21;
    height+=climb*(.23*ridge+.42*roll);
    y+=uValleyFront.y*uRimGain*smoothstep(137.,431.,uValleyFront.x)*height;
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
#ifndef DOME
  varying vec3 vSlope;
#endif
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
    vec2 tangent=vec2(-radial.y,radial.x);
    float depthIn=smoothstep(-.014,.263,-d);
    float split=vSlope.x*(.38+.62*vSlope.z);
    float swirl=sn(radial*23.+vec2(d*12.+1.7*s,.47*t+6.4*d));
    vec2 path=radial+tangent*(.109*depthIn*split+.067*(s-.5)+.22*d*(swirl-.5));
    vec3 strokes=n3(48.*path+vec2(1.13*d-.23*t,-2.73*d+.41*t));
    float strand=sn(path*77.+vec2(1.21*(s-.5)-3.1*d,.27*t-6.6*d+.89*w));
    float eddy=smoothstep(.16,.83,.67*breakup+.33*k);
    float crest=d+.019*(s-.48)+.005*(strand-.55);
    // An oblique view compresses the radial band. Preserve the brightness
    // of the thick front without drawing it over foreground rock.
    float low=(1.-smoothstep(.09,.34,abs(vCos)))*(1.-.83*remote);
    low*=1.-smoothstep(86.53,88.71,uClock);
    float width=.0043*uRimWidth*(.59+1.21*k)*(1.+1.46*low);
    float rim=sd(crest,width+pixel)*width/(width+pixel)+.22*sd(crest,.024*uRimWidth);
    float trail=(1.-smoothstep(-.21,.019,d))*smoothstep(.151,.726,r);
    float mist=smoothstep(.254,.831,breakup+.186*(w-.5));
    float rip=sd(crest+.024+.087*w,.011)*mist;
    float soft=trail*(.021+.222*mist+.079*k*k);
    float mask=(1.-smoothstep(.015,.067,d))*smoothstep(.132,.228,r);
    mask*=smoothstep(87.,518.,length(toEye));
    float scatter=.038+1.05*smoothstep(.264,.758,breakup+.36*(s-.46));
    float grazing=smoothstep(.016,.17,abs(vCos));
    float lip=(.76+.22*remote)*(.69+.31*grazing)*(.53+.77*k);
    // Irregular crests break into broad jade fans, then into smaller
    // trailing veins. Flow around a buttress, thin in its lee.
    float surge=smoothstep(.31,.86,strokes.x+.36*(strand-.5)+.46*(s-.5));
    float foam=sd(crest+.023+.086*strand*strand,.016+.023*eddy);
    float billow=sd(crest+.021+.031*(strokes.y-.5),.024+.028*surge);
    float feather=sd(crest+.052+.083*swirl+.069*(strand-.5),.016+.039*strokes.x);
    float vein=sd(strokes.z+.27*(strand-.5)+.34*(w-.5)-.519,.051+.73*pixel);
    float rift=smoothstep(.295,.752,.46*s+.32*breakup+.22*swirl+.26*(w-.5));
    float light=(rim*1.87+.32*rip)*lip*scatter;
    light+=low*(rim*2.62+sd(crest,.04)*1.07)*(.44+.66*scatter)*(.48+.84*k);
    light+=foam*(.027+.445*eddy)*(.17+strand*strand+.51*k*k);
    light+=sd(d,.084)*(.061+.42*s*s)*(.45+.73*mist)+.57*soft;
    float brush=billow*(.046+.44*surge+.18*vein)*(.39+.57*mist+.38*low);
    brush+=feather*(.013+.37*surge*surge+.23*vein*surge)*(.31+.85*eddy);
    light+=brush*(.17+.87*rift);
    float pool=smoothstep(.12,.78,swirl+.36*(strokes.y-.5));
    light*=mix(.57+.53*rift+.22*surge,.21+.93*pool,.79*depthIn);
    light*=1.+vSlope.z*(.36*max(0.,vSlope.y)-.62*max(0.,-vSlope.y));
    float silhouette=1.-.87*smoothstep(.019,.081,pixel);
    float disperse=1.-.74*smoothstep(87.24,89.51,uClock);
    // On the far bank the line of sight crosses the windblown interior.
    // Break the crest into vapor where a curled sheet folds back on itself.
    float lee=smoothstep(.25,.958,opposing)*(1.-smoothstep(.59,.92,abs(vCos)));
    float air=smoothstep(.332,.781,.58*breakup+.254*k+.289*strand-.24*(w-.5));
    float fold=1.-smoothstep(.0037,.018,pixel);
    float through=mix(1.,.064+.697*air*air*(.23+.77*fold),lee);
    through*=1.-.69*remote*smoothstep(.002,.017,pixel);
    through*=1.-.58*remote*depthIn;
    float alpha=uAureole*mask*uRimGain*light*silhouette*disperse*through;
    // Folded sheets can overlap at grazing angles. Keep a pale lip on
    // the strongest crest without whitening the entire rolling shoulder.
    alpha/=1.+low*(.045+.24*smoothstep(1100.,1570.,uValleyFront.x))*alpha;
    float pearl=clamp(.112*s+.082*breakup+.78*rim+.15*foam+.059*vein,0.,1.);
    vec3 color=mix(vec3(.004,.677,.187),vec3(.326,1.39,1.138),pearl);
    color.b+=.227*strokes.y*surge;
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
export function firstRipple({s,scene,valley,clouds},broad){
  const [u,set]=lightsFor(s,'axis aureole expansion cathedral curvature draw outwash')
  u.uRelief=U(valleyRelief([valley.rock,scene.getObjectByName('航路近峰')]))
  const updateBank=valleyClouds(scene,u,clouds.atlas)
  const columns=288,rows=46,stride=6*columns
  const ring=sheet(scene,'青环扫过群山',u,swell,edge,columns,rows,43)
  // The innermost row stays below .107 even at maximum bend. The
  // fragment mask starts at .132. Preserve the leading index order.
  ring.geometry.setDrawRange(0,(rows-1)*stride)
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
    updateBank(ring.visible)
    shell.visible=e.cathedral>.001
    foam.visible=e.draw>.013||ring.visible||shell.visible
  }
}
