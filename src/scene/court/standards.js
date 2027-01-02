import * as T from 'three'
import {U,V,tau} from '../math.js'
import noise from '../../shaders/noise.glsl?raw'

const cloth=`
attribute vec4 iHoist;
attribute vec4 iCloth;
uniform float uClock,uWind;
vec3 hang(vec3 q){
  float cs=cos(iHoist.w),sn=sin(iHoist.w);
  float l=1.-uv.y;
  float phi=uClock*1.96+iCloth.z+5.83*l+q.x*.73;
  float fold=sin(phi)+.22*sin(phi*1.61+q.x*4.92)+.107*sin(q.x*11.32+phi*1.95);
  float off=l*(fold*.23*uWind+.65*iCloth.w+.113*uWind);
  vec3 pos=vec3(q.x*iCloth.x+.134*l*fold, -l*iCloth.y+iCloth.y*(.237*off*off+.028*l*fold), off*iCloth.y*.622);
  return vec3(cs*pos.x+sn*pos.z,pos.y,cs*pos.z-sn*pos.x)+iHoist.xyz;
}`
export function standards(area,s,places,maps){
  const g=new T.PlaneGeometry(1,1,10,24)
  const m=new T.MeshStandardMaterial({color:0x324468,roughness:.591,side:T.DoubleSide})
  const z=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for(const mat of [m,z]){
    mat.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,s,maps,{uClock:s.uFlowTime})
      shader.vertexShader='varying vec2 vFlag;\n'+cloth+'\n'+shader.vertexShader
        .replace('#include <begin_vertex>','vec3 transformed=hang(position);vFlag=uv;')
      if(mat===m)shader.fragmentShader=noise+'uniform sampler2D uCarve;varying vec2 vFlag;uniform float uClock;\n'+shader.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 st=vFlag;
          float edge=min(1.-st.x,st.x);
          float trim=step(edge,.039)+step(st.y,.023)+step(.973,st.y);
          float curl=texture2D(uCarve,vec2(st.y*1.51,st.x)).r;
          vec2 p=vec2(st.x-.5,3.49*(st.y-.612));
          float a=atan(p.y,p.x);
          float d=length(p)+.037*cos(7.*a);
          float ring=smoothstep(.0,.41,.37-d)+step(abs(d-.347),.018);
          vec3 embroidery=mix(vec3(.212,.25,.246),vec3(.374,.297,.171),step(.09,trim));
          diffuseColor.rgb=mix(diffuseColor.rgb,embroidery,clamp(trim+.383*curl+.68*ring,0.,1.));
          diffuseColor.rgb*=.769+.271*sn(st*vec2(138.,574.));`)
        .replace('#include <normal_fragment_maps>',`normal=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition)));`)
    }
  }
  const flags=new T.InstancedMesh(g,m,places.length)
  const a=[],b=[]
  places.forEach(([x,y,z,theta,w,h,float],i)=>{
    a.push(x,y,z,theta);b.push(w,h,i*7.716,float)
    flags.setMatrixAt(i,new T.Matrix4())
  })
  g.setAttribute('iHoist',new T.InstancedBufferAttribute(new Float32Array(a),4))
  g.setAttribute('iCloth',new T.InstancedBufferAttribute(new Float32Array(b),4))
  flags.frustumCulled=false
  flags.customDepthMaterial=z;flags.castShadow=true;flags.receiveShadow=true
  flags.name='风幡'
  area.add(flags)
}
