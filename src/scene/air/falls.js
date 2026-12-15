import * as T from 'three'
import noise from '../../shaders/noise.glsl?raw'

// A broken sill, folded jets accelerated in free fall, then spray.
// The drop is parameterised by sqrt(height), so the lip gets more detail
// and the wave packet travels linearly in time, not in vertical distance.
const vertex=`
  varying vec3 vSheet;
  varying float vDistance;
  void main(){
    float q=1.-uv.y;
    float a=q*q;
    float x=uv.x-.5;
    float phase=modelMatrix[3].x*.42;
    float w=sin(x*13.4+phase)+.41*cos(x*41.7-phase*.31);
    float depth=length(modelMatrix[2].xyz);
    float curl=(1.-exp(-36.*q));
    float width=length(modelMatrix[0].xyz);
    float k=width/depth;
    float lip=.031*sin(7.74*x+phase)+.021*w;
    float z=k*(-.436+.446*curl+.079*w+.262*a*sin(phase));
    z+=q*(.066+.41*k)*(.97+.118*w)+.021*a;
    vec3 pt=vec3(x*(.742+.113*q+.168*a)+.034*w*q,.5-a+lip*k,z);
    vec4 world=modelMatrix*vec4(pt,1.);
    vSheet=vec3(x,q,phase);
    vDistance=length(world.xyz-cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`
const fragment=noise+`
  varying vec3 vSheet;
  varying float vDistance;
  uniform float uClock,uWeather,uPointGlow;
  uniform vec3 uFlashColor;
  void main(){
    float q=vSheet.y,phase=vSheet.z;
    float y=q*q;
    float t=uClock;
    float travel=8.9*q-2.41*t;
    float x=vSheet.x;
    float grain=sn(vec2(x*14.03+phase,.713*travel));
    float bend=sn(vec2(11.56*x+phase,q*3.72-.863*t));
    x+=.021*(grain-.5)+.057*q*(bend-.5);
    float braid=sn(vec2(7.54*x+phase,q*1.12-.084*t));
    float drop=sn(vec2(31.2*x+1.73*phase,travel*.952));
    float fibre=sn(vec2(77.4*x+phase,travel*1.893));
    float thread=sn(vec2(132.5*x+phase,travel*4.63));
    float channel=smoothstep(.092,.667,.737*braid+.277*drop+.071*grain);
    float dense=.43*channel+.14*grain+.32*drop+.178*fibre;
    float slick=pow(abs(fibre-.71*thread),1.82);
    float folded=.16+.949*smoothstep(.228,.959,dense)+.31*slick;
    float face=1.-smoothstep(.293,.531,abs(x)+.162*(.58-channel));
    float mist=smoothstep(.47,.953,y);
    float brink=smoothstep(.0,.061,q);
    float foam=(.427+.573*drop)*exp(-q*9.5);
    float froth=(.43*drop+.39*thread+.18*grain)*mist;
    float light=folded+.21*foam+.084*drop+.186*froth;
    float distant=smoothstep(541.,1743.,vDistance);
    float opacity=brink*face*(.147+.757*channel+.13*fibre+.16*foam);
    opacity*=1.-smoothstep(.641,.997,y+.091*(.5-grain));
    vec3 bright=mix(vec3(.154,.241,.292),vec3(.754,.876,1.),smoothstep(.242,1.14,light));
    vec3 dark=mix(vec3(.007,.021,.038),vec3(.093,.142,.223),pow(max(.0,light),1.58));
    float shade=(1.02-.54*y)*(.62+.53*sn(vec2(phase+2.3*x,y*.8)));
    vec3 water=mix(bright*vec3(.234,.273,.334),dark*vec3(.589,.725,.964),uWeather)*shade;
    water+=uPointGlow*uFlashColor*(.009+.069*light);
    water+=uWeather*vec3(.037,.061,.126)*exp(-3.*q)*dense;
    water=mix(water,mix(vec3(.377,.469,.532),vec3(.046,.065,.077),uWeather),distant*.513);
    gl_FragColor=vec4(water,min(.971,opacity)*(.781-.214*distant));
  }
`
// Shared with placement of crowns, so neither side of a visual cut
// has bushes growing across the spillway. Keep the banks irregular.
const dawn=[
  [465.7,533.8,3479.7,11.4,26.3,-.722],
  [458.4,503.1,3493,14.7,23.6,-.803],
  [485.4,478.2,3509,15.4,45,-.674],
  [502.1,472.4,3506,5.1,42.4,-.621]
]
const wall=[
  [-439,423,451,34,137,.231],
  [-460,422,451,8.3,123,.212],
  [-419,420,448,11.3,126,.086]
]
const banks=[...dawn,...wall].map(([x,y,z,w,h,a])=>({x,y,z,w,h,c:Math.cos(a),s:Math.sin(a)}))
export function onShore(x,y,z,size){
  if(x>380&&x<580&&z>3425&&z<3580||x>-535&&x< -337&&z>381&&z<555){
    for(const l of banks){
      if(y>l.y+.19*size||y+size<l.y-l.h)continue
      const u=x-l.x,v=z-l.z
      if(Math.abs(l.c*u-l.s*v)>.51*l.w+.49*size)continue
      const d=l.s*u+l.c*v
      if(d>-.28*l.w-.26*size&&d<.78*l.w+.192*l.h+.58*size)return false
    }
  }
  return true
}
export function runningWater(scene,s,anchors,route=false){
  const geo=new T.PlaneGeometry(1,1,26,38)
  const mat=new T.ShaderMaterial({
    uniforms:{...s,uClock:s.uFlowTime},transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,vertexShader:vertex,fragmentShader:fragment,
  })
  function add(x,y,z,w,h,angle){
    const mesh=new T.Mesh(geo,mat)
    mesh.position.set(x,y-h*.5,z)
    mesh.scale.set(w,h,h)
    mesh.rotation.y=angle
    mesh.name='云瀑'
    mesh.renderOrder=7
    scene.add(mesh)
  }
  for(const [x,y,z,w,h,angle] of anchors){
    if(!route&&x===-441){
      // S027: contiguous shelves on the west face, a broken edge
      // on screen right and a narrow, shaded jet on the other side.
      for(const sheet of wall)add(...sheet)
    }else if(!route&&x===332){
      add(336,303,771,4.1,52,.379)
    }else add(x,y,z,w,h,angle)
  }
  if(route){
    // S018: the waterfall faces seen looking across the light.
    for(const sheet of dawn)add(...sheet)
  }
}
