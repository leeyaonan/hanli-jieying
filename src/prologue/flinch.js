import {BufferAttribute,Vector3,Vector4} from 'three'
import {marks} from './marks.js'
import {ease,clamp} from './arena.js'

// Feng v005 has a single skin with no face controls. Derive weights
// once, in the neutral standing pose. The runtime mesh stays skinned to
// the original head. Neither the model file nor its texture is edited.
export function flinch(f){
  const mesh=f.r.meshes[0],g=mesh.geometry,mat=mesh.material
  const weights=new BufferAttribute(new Float32Array(g.attributes.position.count*4),4)
  const rest=new BufferAttribute(new Float32Array(weights.count*3),3)
  const mouth=new BufferAttribute(new Float32Array(weights.count*3),3)
  const base=f.r.carrier.getWorldPosition(new Vector3()),p=new Vector3()
  for(let i=0;i<weights.count;i++){
    const {x,y,z}=mesh.getVertexPosition(i,p).applyMatrix4(mesh.matrixWorld).sub(base)
    rest.setXYZ(i,x*1000,(y-1.6)*1000,z*1000)
    if(y<1.509||y>1.681||z<.014)continue
    // The closed lip seam and jaw on this head lie at 1.573 and
    // 1.535 m. Attenuate lateral motion before reaching either cheek.
    const span=1-ease(.008,.033,Math.abs(x+.0042))
    const lip=y-1.5729-.028*x
    const jaw=(1-ease(-.0031,.0025,lip))*ease(1.509,1.54,y)*ease(.014,.053,z)
    const part=(.49+.51*span)*jaw
    const lift=span*ease(.056,.071,z)*ease(-.0006,.004,lip)*(1-ease(.004,.013,lip))
    mouth.setXYZ(i,.0016*lift-.0069*part,-.0021*part,span*(1-ease(.0004,.0037,Math.abs(lip)))*ease(.052,.067,z))
    const outer=x>0?x-.0275:-x-.036
    const center=(x>0?1.636:1.6344)+.091*outer
    const dy=y-center
    const falloff=(1-ease(.011,.023,Math.abs(outer)))*ease(.026,.048,z)
    const lid=clamp(-dy,-.007,.005)
    const squeeze=(lid-.0021)*(1-ease(.008,.023,Math.abs(dy)))
    const flush=1-ease(.008,.044,Math.hypot(x-.043,(y-1.601)*1.24,(z-.049)*.63))
    // A few millimetres at the cheekbone, tapering into the existing
    // lower lid. Stay clear of the jaw and the speaking mouth.
    const swelling=flush*ease(.014,.038,z)*ease(.009,.027,x)*ease(1.57,1.592,y)
    weights.setXYZW(i,squeeze*falloff,flush,swelling,x>0?falloff:0)
  }
  g.setAttribute('faceRest',rest)
  g.setAttribute('recoilMask',weights)
  g.setAttribute('speechMask',mouth)
  const value=new Vector4(0,0,0,0)
  f.marks=0
  const original=mat.onBeforeCompile
  mat.onBeforeCompile=(shader,renderer)=>{
    original.call(mat,shader,renderer)
    shader.uniforms.uFlinch={value}
    const common='uniform vec4 uFlinch; varying vec3 vFace; varying float vFlush,vMouth;\n'
    shader.vertexShader=common+'attribute vec4 recoilMask; attribute vec3 speechMask,faceRest;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
       vFace=faceRest;
       float narrow=.68*smoothstep(5.,12.,uFlinch.w)*recoilMask.w;
       transformed.y+=recoilMask.x*max(narrow,uFlinch.x);
       transformed.xyz+=vec3(.0047,.0014,.005)*recoilMask.z*smoothstep(2.,10.,uFlinch.w);
       transformed.yz+=speechMask.xy*uFlinch.z;
       vMouth=speechMask.z*uFlinch.z;
       vFlush=recoilMask.y*uFlinch.y;`)
    shader.fragmentShader=common+marks+shader.fragmentShader.replace(
      '#include <color_fragment>',`#include <color_fragment>
       diffuseColor.rgb=slapMarks(diffuseColor.rgb,vFace,uFlinch.w);
       diffuseColor.rgb*=1.-.88*vMouth;
       diffuseColor.rgb*=vec3(1.+.16*vFlush,1.-.34*vFlush,1.-.30*vFlush);`)
      // Gentle bounced light on the face under the awnings. Let direct
      // sunlight and the skin maps keep their original highlights.
      .replace('#include <opaque_fragment>',`
       float bounce=smoothstep(7.,49.,vFace.z)*(1.-smoothstep(68.,115.,abs(vFace.y)));
       float lit=dot(outgoingLight,vec3(.27,.62,.11))/max(.016,dot(diffuseColor.rgb,vec3(.27,.62,.11)));
       outgoingLight+=bounce*diffuseColor.rgb*vec3(.31,.274,.239)*max(0.,1.-lit*1.72);
       #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'feng-flinch'
  let age=10,heat=0,previous=0
  return {
    reset(){age=10;heat=previous=f.marks=0;value.set(0,0,0,0)},
    // The injury level is fixed at departure. Only these clocks still run.
    snapshot(){return {age,heat}},
    restore(state){age=state.age;heat=state.heat},
    hit(hits){
      previous=value.w
      f.marks=Math.min(hits,12)
      age=0
      heat=clamp(heat+.62)
    },
    tick(dt){
      age+=dt
      heat*=Math.exp(-dt*.69)
    },
    pose(){
      const blinkAt={greet:.91,gift:.48,father:2.97,boast:1.78,family:1.34,warning:2.51}[f.line]
      const ageInLine=blinkAt===undefined ? Infinity : Math.abs(f.speaking-blinkAt)
      const blink=Math.max(1-ease(.089,.191,age),.89*(1-ease(.012,.097,ageInLine)))
      const wince=.23*(1-ease(.319,.87,age))
      const level=previous+(f.marks-previous)*ease(0,.148,age)
      value.set(Math.max(.961*blink,wince),heat*ease(0,.119,age),f.mouth||0,level)
    },
  }
}
