import * as T from 'three'
import noise from '../shaders/noise.glsl?raw'
import sky from '../shaders/sky.glsl?raw'
import {makeBackdrop} from './shared.js'
import {U,V,C} from './math.js'

export function addSky(scene,shared) {
  const inv=U(new T.Matrix4())
  const mat=new T.ShaderMaterial({
    uniforms:{...shared,uInv:inv},
    depthTest:true,depthWrite:false,
    vertexShader:`
      varying vec3 vRay;
      uniform mat4 uInv;
      void main() {
        vec3 ndc=(uInv*vec4(position.xy,1.,1.)).xyz;
        vRay=ndc*mat3(viewMatrix);
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:noise+'\n'+sky,
  })
  // At far depth, draw after opaque peaks and before transparent wisps.
  // Hidden sky pixels can then skip the procedural cloud layers.
  const dome=makeBackdrop(mat,1000)
  dome.onBeforeRender=(r,s,c)=>inv.value.copy(c.projectionMatrixInverse)
  scene.add(dome)
  const air=new T.HemisphereLight(0xc9e9ff,0x627067,1.75)
  const sun=new T.DirectionalLight(0xffe5b8,3.65)
  sun.position.copy(shared.uSunVec.value).multiplyScalar(1200)
  const bounce=new T.DirectionalLight(0x73dfd7,.25)
  bounce.position.copy(V(-3,4,2))
  scene.add(air,sun,bounce,sun.target)
  const blue=C(0xccefff),teal=C(0x88b6c3),white=C(0xffecce),gold=C(0xffd390)
  return {sun,air,bounce,update(){
    const dark=shared.uWeather.value, burst=shared.uPointGlow.value
    air.intensity=1.4-.98*dark+.65*burst
    air.color.copy(blue).lerp(teal,dark)
    sun.color.copy(white).lerp(gold,dark)
    sun.intensity=3.34-1.88*dark+.48*burst
    bounce.color.copy(shared.uFlashColor.value)
    bounce.intensity=.125+burst*1.9
    sun.position.copy(sun.target.position).addScaledVector(shared.uSunVec.value,1200)
  }}
}
