import {opticalPath} from './光场.js'
import {mist} from './灵体.js'
// 同一阵旋风里先掠过头肩的近浪和随后向山谷推移的宽浪。半径、位置均为人物局部米。
// 由首面深度截断光程。相机在气团里时从眼前开始，在背面时先看到后颈的气。
const field=mist+`
uniform vec3 uBore;
uniform vec4 uSurge;
varying vec3 B;
varying vec2 project;
varying float depth;
`
const vertex=field+`
void main(){
 B=position;
 vec4 p=modelViewMatrix*vec4(B,1.);
 float scale=length(modelMatrix[0].xyz);
 project=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]/scale);
 depth=-p.z/scale;
 gl_Position=projectionMatrix*p;
}
`
const fragment=field+opticalPath+`
uniform float uHasLower;
uniform highp sampler2D uLower;
float fb(vec4 x){return dot(x,vec4(.49,.35,.112,.048));}
vec4 integrate(vec3 E,vec3 D,float start,float stop){
 float lift=uSurge.x,expand=uSurge.y,crest=uSurge.z;
 float phase=uT-17.89,span=uSurge.w;
 float stepLen=(stop-start)/14.;
 vec3 energy=vec3(0.);
 float remain=1.;
 float a=uT-18.48;
 for(int j=0;j<14;j++){
  float u=(float(j)+.5)/14.;
  vec3 p=E+D*mix(start,stop,u);
  float r=length(p);
  vec3 N=p/max(.0008,r);
  float height=smoothstep(-.175,-.041,p.y+.051*(.6*N.y+.71*N.z));
  float heave=sin(phase*4.71-9.73*r);
  vec3 wind=vec3(-.36,.271,.113)*phase;
  vec3 uv=(p-.23*wind)*1.29+N*(.052-.15*phase);
  vec4 a0=textureLod(uNoise,uv,0.);
  vec3 twist=(a0.gbr-.5)*.243;
  vec4 a1=textureLod(uNoise,1.83*uv+twist+.11*wind,0.);
  vec4 a2=textureLod(uNoise,p*4.51+.65*twist-.51*wind-N*.52*phase,0.);
  vec4 a3=textureLod(uNoise,p*8.13+.13*(a2.grb-.5)-N*.98*phase,0.);
  float g=fb(a0),b=fb(a1),c=fb(a2),e=fb(a3);
  float puff=.48*g+.25*b+.18*c+.09*e;
  float flare=smoothstep(.338,.705,puff);
  float yarn=bell(.57*b+.29*c+.14*e-.524,.048);
  float fray=bell(.32*c+.19*e+.49*b-.577,.026);
  float d=r+(.102+.13*r)*(g-.5)+.061*(c-.5)+.026*heave;
  float fade=1.-smoothstep(.84*span,span,r);
  // 第一层在脸前向两侧卷出，下缘更薄。第二层迎着衣肩冒起，留出中心和袖底。
  float lip=bell(d-crest,.041+.091*crest);
  float inside=bell(d,.122+.041*height);
  float edge=bell(d-.85*crest,.039);
  float front=lift*(.112+.888*height)*(.73*inside+.54*lip+.17*edge);
  float crosswind=expand*(.161+.839*height)*(.36*lip+.33*edge+.35*inside*bell(a,.151));
  float wisps=.52*yarn+.42*fray+.35*flare;
  float band=smoothstep(.43,.604,puff+.07*(e-.5));
  float glass=.062+.34*flare+(.46+.93*band)*wisps;
  float power=fade*glass*(front+crosswind);
  float scatter=1.-exp(-power*stepLen*5.86);
  float ice=smoothstep(.26,.75,g+.22*(b-.5));
  vec3 core=mix(vec3(.023,.29,.571),vec3(.231,.84,.783),ice);
  core=mix(core,vec3(.78,.85,.49),smoothstep(.47,.71,puff+.068*N.y));
  vec3 source=core*(.37+.61*flare+.91*lip*wisps);
  source+=vec3(.381,.669,1.19)*(.061+.37*yarn+.42*fray)*lip;
  source+=vec3(.68,.89,.745)*inside*(.121+.27*height);
  energy+=source*scatter*remain;
  remain*=1.-scatter;
 }
 return vec4(energy,1.-remain);
}
void main(){
 vec3 org=uViewer-uBore, ray=B-org;
 float len=length(ray);
 vec3 V=ray/len;
 float zoom=depth/len;
 float until=5.9;
 if(uHasLower>.5){
  float raw=texelFetch(uLower,surfacePixel(),0).r;
  until=project.y/min(-1.e-8,2.*raw-1.-project.x)/zoom;
 }
 float span=uSurge.w;
 vec3 invAxis=vec3(.748,.984,1.22);
 vec3 E=org*invAxis,D=V*invAxis;
 float proj=dot(E,D),l2=dot(D,D);
 float delta=proj*proj-l2*(dot(E,E)-span*span);
 if(delta<=0.)discard;
 float h=sqrt(delta);
 float start=max(.005,(-proj-h)/l2),stop=min(until,(-proj+h)/l2);
 if(stop<=start+.0002)discard;
#ifdef FX_INTEGRATE
 gl_FragColor=integrate(E,D,start,stop);
 pathLength=stop-start;
#else
 vec4 wave=samePath(stop-start) ? texture(uRadiance,gl_FragCoord.xy/uView) : integrate(E,D,start,stop);
 float alpha=wave.a*uField*mix(1.,.57,uTerrace);
 if(alpha<.0005)discard;
 float z=(start+.00003)*zoom;
 gl_FragDepth=.5+.5*(project.x+project.y/max(.00001,z));
 gl_FragColor=vec4(wave.rgb/max(.001,wave.a)*uSpirit,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
#endif
}
`
export function rollingCloud({T,lightField,common,make}){
 const center=new T.Vector3(),surge=new T.Vector4()
 common.uBore={value:center};common.uSurge={value:surge}
 const g=make(new T.SphereGeometry(1.19,32,20),vertex,fragment,48)
 g.name='散印 · 掠面与回卷'
 g.material.side=T.BackSide
 g.material.blending=T.NormalBlending
 lightField(g,'#define FX_INTEGRATE\n'+fragment,2,true)
 const S=(f,a,b)=>{const x=Math.max(0,Math.min(1,(f-a)/(b-a)));return x*x*(3-2*x)}
 return function(a,o,{focus,skull},t){
  const f=18487+25*t
  const lift=S(f,18932.64,18934.67)*(1-S(f,18936.36,18939.43))
  const expand=S(f,18944.08,18949.11)*(1-S(f,18949.14,18954.42))
  const second=S(f,18939,18944)
  const r=.057+.271*S(f,18932.48,18939.7)
  const crest=r*(1-second)+second*(.112+.56*S(f,18942,18959))
  const span=Math.min(.813,crest+.162)
  const wind=S(f,18931,18938)
  center.set(-.037*(1-wind),.89+.036*wind,.021+.012*wind).applyMatrix4(skull)
  center.lerp(focus,.19)
  surge.set(lift*1.42,expand*1.11,crest,span);g.position.copy(center)
  g.visible=o.atmosphere&&(lift+expand>.000001)
 }
}
