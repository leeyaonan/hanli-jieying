import * as T from 'three'
import {V,U,rad,smooth,lerp} from '../scene/math.js'
import {curve} from '../timeline/curves.js'
import {edit} from '../timeline/score.js'
import {lightsFor,poolOfLight,strips,flecks} from './light.js'
import globe from '../shaders/orb.vert.glsl?raw'
import fire from '../shaders/orb.frag.glsl?raw'
import route from '../shaders/trail.vert.glsl?raw'
import streak from '../shaders/trail.frag.glsl?raw'
import noise from '../shaders/noise.glsl?raw'

// The same four centres also drive the tracking camera. When looking up,
// the closer green orb projects above the more distant red one.
export function orbState(e,t,i,out=V()) {
  const element=edit.elements[i]
  const phase=Math.PI-e.orbitAngle-rad(element.angle)-(i===2?e.skew:0)
  const r=e.orbitRadius
  const forward=i===0?e.nearOrb:0
  out.set(r*Math.sin(phase),e.orbitHeight+Math.sin(phase*2.+1.71*i)*.022*r,r*Math.cos(phase))
  out.z+=forward*(r*.41)
  out.y+=forward*64.
  const scale=e.orbSize*curve(element.timing,t)*smooth(.002,.326,e.surface)*e.fadeOrb
  return {where:out,phase,scale}
}
export function orbs({scene,s}){
  const sphere=new T.SphereGeometry(1.,118,76)
  const [u,set]=lightsFor(s,'orbitAngle orbitHeight orbitRadius surface necklace nearOrb faults kindling orbWake flareGreen')
  const actors=edit.elements.map((element,i)=>{
    const center=V()
    const m={...u,uElement:U(i),uLow:U(V(...element.low)),uHot:U(V(...element.hot)),
      uSpark:U(V(...element.spark)),uTurn:U(0),uPosition:U(center),uSizeOrb:U(0)}
    const ball=new T.Mesh(sphere,new T.ShaderMaterial({uniforms:m,vertexShader:noise+globe,fragmentShader:noise+fire}))
    ball.name=element.name+'色灵气'
    scene.add(ball)
    const halo=poolOfLight(scene,element.name+'球周围的光晕',47)
    const ember=i===2?poolOfLight(scene,'初凝的赤色球光',49):null
    const stream=strips(scene,element.name+'球金尾',m,route,streak,89,68,7813+11*i,48)
    const motes=flecks(scene,element.name+'球明砂',m,route,streak,6186+132*i,49,{DUST:1})
    const girdle=strips(scene,element.name+'球表光弧',m,route,streak,i===0?63:32,71,65231+i*307,48,{BELT:1})
    return p=>{
      const {energy:e,t}=p
      const state=orbState(e,t,i,center)
      const {phase,scale}=state
      s.uGlobes.value[i].set(center.x,center.y,center.z,scale)
      const on=scale>.026
      ball.visible=motes.visible=stream.visible=on
      girdle.visible=on&&(i===0||t>121.||e.orbWake>.001)
      m.uTurn.value=phase
      m.uSizeOrb.value=scale
      ball.position.copy(center)
      ball.scale.setScalar(scale)
      ball.rotation.set(.191*Math.sin(t*.611+i),phase*.379+i*.561,.136*Math.sin(1.194*t+i))
      const back=i===0?.35:i===1?.243:i===2?.779:.613
      const amount=e.necklace*1.13*(1.-e.shellCloud*.71)*(1.-(1.-back)*e.orbWake)
      halo(center,element.aura,on?amount:0,scale*11.,0,1.17)
      if(ember)ember(center,0xffb95b,e.kindling*(3.1-1.26*e.surface),Math.max(82,scale*14.1),.577,1.2)
      return state
    }
  })
  return p=>{
    set(p.energy)
    p.orbs=actors.map(draw=>draw(p))
  }
}
