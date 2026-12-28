import * as T from 'three'
import {V,U,pulse} from '../scene/math.js'

// A bias-cut over-sleeve. The elbow and palm define its moving axis. Pressure
// at the wrist gathers the pleats, gravity pulls the loose fold down. Form
// the cross section in model space and never sample the screen or video.
const form=`
  uniform vec3 uElbowL,uElbowR,uWristL,uWristR;
  uniform float uFxTime,uGather;
  vec3 envelope(float s,float t,float sign){
    vec3 E=sign>0.?uElbowL:uElbowR;
    vec3 W=sign>0.?uWristL:uWristR;
    vec3 axis=normalize(W-E);
    vec3 outwards=normalize(cross(axis,vec3(0.,1.,0.)));
    vec3 up=cross(outwards,axis);
    float a=t*6.2831853;
    float ease=smoothstep(-.01,.23,s)*(1.-smoothstep(.68,1.01,s));
    float lining=smoothstep(.87,1.,s);
    float dist=mix(-.193,sign>0.?1.147:1.003,s)-.126*lining;
    float spin=a+sign*(.29*sin(6.38*s)+.092*sin(uFxTime*2.3));
    float ridge=6.28*(3.933*s+.23*sin(3.*a-4.1*s)+.133*sin(2.*a+2.*s-.73*uFxTime));
    float lip=smoothstep(.73,.864,s)*(1.-smoothstep(.873,.976,s));
    float opening=smoothstep(.78,1.,s);
    float edge=.017*cos(11.*spin)+.026*sin(5.*spin+s*1.7)+.012*sin(18.*spin-5.*s);
    float folds=.026*cos(ridge)+.023*sin(5.*spin+1.8*s)+.012*sin(8.*a-.35*uFxTime-.65*ridge);
    float crossFold=sin(12.*spin+7.4*sin(5.*s-2.*a));
    float radius=.071+uGather*(ease*(.072+.89*folds+.015*crossFold)+(.032+edge*.66)*lip+.011);
    radius*=1.-.67*lining;
    // Gather slightly more on the thumb side of the right cuff. This
    // leaves room for the left little finger to curl behind the wrist.
    float tuck=sign<0.?smoothstep(.63,.85,s)*(1.-smoothstep(.92,1.,s))*
      smoothstep(.36,.95,cos(a-1.23)):0.;
    radius-=.049*tuck*uGather;
    dist-=.048*tuck*uGather;
    float splay=(.113+.043*sin(3.*a+7.*s-.72*uFxTime))*(.42+.84*ease);
    float weight=.5-.5*cos(a);
    float sag=(splay+.067*opening)*weight*weight*smoothstep(.01,.29,s)*(1.-lining);
    float cuff=.034*lip*cos(5.*a+7.*s);
    float hem=sign>0.?.022:-.017;
    vec3 c=mix(E,W,dist+cuff+hem*weight);
    c+=up*(-.045*ease+radius*cos(a)-uGather*sag);
    c+=outwards*(radius+.013*ease)*sin(a);
    c+=axis*.028*ease*sin(4.*a+4.2*s+.56*uFxTime);
    return c;
  }
`
const surface=form+`
  attribute float aSide;
  varying vec3 vNormal,vV;
  varying vec2 vUV;
  varying float vSide;
  void main(){
    vUV=uv;
    vSide=aSide;
    vec3 p=envelope(uv.x,uv.y,aSide);
    vec3 ds=envelope(uv.x+.001,uv.y,aSide)-p;
    vec3 dt=envelope(uv.x,uv.y+.001,aSide)-p;
    vNormal=normalize(normalMatrix*normalize(cross(dt,ds)));
    vec4 eye=modelViewMatrix*vec4(p,1.);
    vV=-eye.xyz;
    gl_Position=projectionMatrix*eye;
  }`
const fragment=`
  varying vec3 vNormal,vV;
  varying vec2 vUV;
  varying float vSide;
  uniform float uBlack,uGather,uPatterns,uFxTime,uVis;
  float rnd(vec2 p){
    vec3 p3=fract(p.xyx*vec3(.1031,.1413,.1537));
    p3+=dot(p3,p3.zxy+19.82);
    return fract((p3.x+p3.y)*p3.z);
  }
  void main(){
    float a=vUV.y*6.2831853,s=vUV.x;
    float opacity=smoothstep(.022,.131,s)*(1.-smoothstep(.946,1.002,s));
    opacity*=uVis*smoothstep(.03,.71,uGather);
    if(opacity<.008)discard;
    vec3 N=normalize(vNormal),V=normalize(vV);
    float facing=abs(dot(N,V));
    float horizon=pow(1.-facing,2.34);
    float light=.5+.5*dot(N,normalize(vec3(-.46,.52,.69)));
    float phase=18.*s+2.7*sin(3.*a-4.*s)+1.21*sin(8.*a+6.*s)-.47*uFxTime;
    float curve=cos(phase);
    float edge=pow(1.-abs(sin(phase)),6.1);
    float pulse=sin(3.*a-4.3*s+.91*uFxTime);
    float thread=139.*a+46.*s+4.*sin(phase)+6.6*sin(4.*a-5.*s);
    float weft=.5+.5*sin(thread)*(1.-smoothstep(.33,2.9,fwidth(thread)));
    float q=s+vSide;
    float dust=rnd(floor(vec2(q,vUV.y)*vec2(317.,412.)));
    float spark=smoothstep(.965,.999,dust)*(.14+pow(.5+.5*sin(6.1*uFxTime+86.*dust),5.));
    float vein=.5+.5*cos(phase*2.+a+1.51*sin(a*4.+.3*uFxTime));
    float flare=pow(vein,9.)*(.27+.66*weft)*(.36+.51*light);
    float lip=smoothstep(.825,.856,s)*(1.-smoothstep(.872,.91,s));
    vec3 c=vec3(.004,.023,.021)*(.61+.41*light+.28*pulse+.17*curve);
    c+=vec3(.012,.048,.042)*(.14+.74*light*light+.32*weft*light+.38*lip);
    c+=vec3(.72,1.,.858)*(.244*horizon+.008*weft+.29*edge+.13*lip+.21*flare)*(.71+.4*curve);
    c+=vec3(.48,.95,.891)*uPatterns*(3.19*spark+.017*weft*weft+.011*dust)*(.44+light);
    float strata=cos(147.*s+39.*sin(2.*a-5.*s)+10.*sin(6.*a+9.*s));
    float seam=pow(.5+.5*strata,3.)*smoothstep(.35,.67,.5+.5*cos(4.*a+4.*s));
    c+=vec3(.42,.96,.827)*(.099*seam+.434*edge+.27*horizon)*(.22+.78*dust);
    c*=1.-.56*smoothstep(.885,.985,s);
    if(uBlack>.5)c=vec3(0.);
    gl_FragColor=vec4(c,uBlack>.5?1.:opacity*mix(.87,.978,horizon));
  }`
export function gatheredCuffs(model,group,uniforms){
  const joints=new Map(model.meshes[0].skeleton.bones.map(b=>[b.name,b]))
  const nodes=[joints.get('ArmL'),joints.get('ArmR'),joints.get('PalmL'),joints.get('PalmR')]
  const locations=nodes.map(()=>V())
  const uv=[],positions=[],side=[],index=[]
  const cols=58,rows=92
  for(const flip of [-1,1]){
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const a=side.length,b=a+cols+1
      side.push(flip)
      positions.push(0,0,0)
      uv.push(i/cols,j/rows)
      if(i<cols&&j<rows)index.push(a,b,a+1,b,b+1,a+1)
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('aSide',new T.Float32BufferAttribute(side,1))
  geometry.setIndex(index)
  const amount=U(0)
  const mat=new T.ShaderMaterial({uniforms:{...uniforms,uGather:amount,
    uElbowL:U(locations[0]),uElbowR:U(locations[1]),uWristL:U(locations[2]),uWristR:U(locations[3])},
    vertexShader:surface,fragmentShader:fragment,transparent:true,depthWrite:true,side:T.FrontSide})
  const cuff=new T.Mesh(geometry,mat)
  cuff.name='交腕垂袖'
  cuff.frustumCulled=false
  cuff.renderOrder=41.7
  group.add(cuff)
  cuff.visible=false
  return (t,enabled)=>{
    amount.value=pulse(11.88,13.85,16.82,17.66,t)
    cuff.visible=enabled&&amount.value>.001
    if(!cuff.visible)return
    nodes.forEach((b,i)=>group.worldToLocal(b.getWorldPosition(locations[i])))
  }
}
