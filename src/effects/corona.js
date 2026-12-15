import * as T from 'three'
import {U,V,groupUniforms,updateUniforms,smooth,pulse} from '../scene/math.js'
import {HERO_UNIT} from '../scene/shared.js'
import noise from '../shaders/noise.glsl?raw'
import corona from '../shaders/corona.glsl?raw'
export function createCorona(stage,params) {
  const {s,camera,scene}=stage
  const base={...s,...groupUniforms(params.corona,'uRing'),uSpark:U(0)}
  function disc(billboard){
    const material=new T.ShaderMaterial({
      uniforms:{...base,uFacingDisc:U(+billboard)},
      vertexShader:`
        varying vec2 xy;
        void main(){
          xy=position.xy;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:noise+corona,
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,blending:T.AdditiveBlending,
    })
    const m=new T.Mesh(new T.PlaneGeometry(7.24,7.24),material)
    m.renderOrder=billboard===2?59:18+(billboard?1:0)
    m.name=billboard===2?'近侧虹弧':billboard?'气晕与金芒':'头后青轮'
    scene.add(m)
    return m
  }
  const slab=disc(false),mist=disc(true),prism=disc(2)
  const look=V()
  function update(a){
    slab.visible=mist.visible=a.vis>.001
    prism.visible=a.gold>.001
    if(!slab.visible)return
    const p=params.corona,u=HERO_UNIT
    const shift=.033*Math.sin(.81*a.t)+.043*smooth(11,15,a.t)
    slab.position.copy(s.uHero.value).addScaledVector(V(.058,p.height+shift,-p.offset),u)
    slab.rotation.set(.053*Math.cos(a.t*.47),.048*Math.sin(a.t*.4),0)
    slab.scale.setScalar(u*p.radius*(.925+.075*a.rise+.062*a.burst))
    mist.position.copy(s.uHero.value).addScaledVector(V(.06,p.height+.034+shift,0),u)
    look.subVectors(camera.position,mist.position).normalize()
    mist.position.addScaledVector(look,-u*.458)
    mist.quaternion.copy(camera.quaternion)
    mist.scale.setScalar(u*p.radius*(1.02+.054*a.burst))
    if(prism.visible){
      prism.position.copy(s.uHero.value).addScaledVector(V(.06,p.height+.053+shift,0),u)
      prism.position.addScaledVector(look,.611*u)
      prism.quaternion.copy(camera.quaternion)
      prism.scale.setScalar(u*p.radius)
    }
    base.uSpark.value=pulse(6.9,9.35,10.25,11.75,a.t)*.43+pulse(13.08,14,17.17,18.21,a.t)+
      pulse(22,25,32.55,34.1,a.t)*.37+pulse(32,34,39.71,42.74,a.t)*.53
  }
  return {sync(){updateUniforms(params.corona,base,'uRing')},update}
}
