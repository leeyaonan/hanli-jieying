import * as T from 'three'
import {U,V,pulse,smooth} from '../scene/math.js'
import {HERO_UNIT,HIGH_WATER} from '../scene/shared.js'
import noise from '../shaders/noise.glsl?raw'
import surge from '../shaders/surge.glsl?raw'
export function createSurge({camera,scene},shared) {
  const u={...shared,uPlumeAt:U(V()),uPlumeStrength:U(0),uPlumeReturn:U(0),uPlumeRadius:U(1)}
  const mat=new T.ShaderMaterial({uniforms:u,
    blending:T.AdditiveBlending,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 vRay;
      void main(){
        vec4 w=modelMatrix*vec4(position,1.);
        vRay=w.xyz-cameraPosition;
        gl_Position=projectionMatrix*viewMatrix*w;
      }`,
    fragmentShader:noise+surge})
  const sheet=new T.Mesh(new T.PlaneGeometry(2,2),mat)
  sheet.name='山口青白气浪'
  sheet.renderOrder=54
  scene.add(sheet)
  const toward=V()
  return function update({t}){
    const roar=pulse(18.35,19.911,21.46,23.64,t)
    const end=pulse(43.34,47.46,49.69,52.81,t)
    sheet.visible=(roar+end)>.0001
    if(!sheet.visible)return
    const reverse=smooth(48.13,53.06,t)
    const release=t>40
    const size=release?.67+1.04*end*(1.-.75*reverse):.14+3.47*smooth(18.27,22.46,t)
    const root=u.uPlumeAt.value
    root.set(0,HIGH_WATER+HERO_UNIT*(release?.314-.187*reverse:1.126),0)
    toward.subVectors(camera.position,root)
    const advance=Math.min(toward.length()*.44,size*1.06*HERO_UNIT)
    sheet.position.copy(root).addScaledVector(toward.normalize(),advance)
    sheet.quaternion.copy(camera.quaternion)
    sheet.scale.setScalar(size*3.02*HERO_UNIT)
    u.uPlumeRadius.value=size
    u.uPlumeReturn.value=release?1:0
    u.uPlumeStrength.value=roar*.184+end*.046
  }
}
