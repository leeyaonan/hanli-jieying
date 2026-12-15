import * as T from 'three'
import {V,U} from '../scene/math.js'
import {lightsFor,strips,flecks,poolOfLight} from './light.js'
import globe from '../shaders/orb.vert.glsl?raw'
import molten from '../shaders/fusion.frag.glsl?raw'
import light from '../shaders/jets.vert.glsl?raw'
import velvet from '../shaders/jets.frag.glsl?raw'
import noise from '../shaders/noise.glsl?raw'

export function fusion({scene,s}){
  const [u,set]=lightsFor(s,'orbitHeight solar incandescence nucleus plumeScale flareRadius erupt sparkGold burstHue foldAngle')
  u.uElement=U(4)
  const core=new T.Mesh(new T.SphereGeometry(1,128,94),new T.ShaderMaterial({
    uniforms:u,vertexShader:noise+globe,fragmentShader:noise+molten
  }))
  core.name='合一的彩球'
  scene.add(core)
  const mantle=strips(scene,'金化的球缘',u,light,velvet,284,81,82114,54,{CORONA:1})
  const jets=strips(scene,'近处的四色焰',u,light,velvet,418,94,53634,55)
  const sparks=flecks(scene,'向外扩散的星火',u,light,velvet,77428,56,{SPRAY:1})
  const rays=strips(scene,'金球迸射的光束',u,light,velvet,183,16,77568,57,{RAY:1})
  const broad=poolOfLight(scene,'球外金光',58)
  const flash=poolOfLight(scene,'爆心白光',59)
  return p=>{
    const e=p.energy
    set(e)
    // The camera and corona see the enlarged pearl. The original score
    // remains the source for the charge in the soundtrack.
    const size=e.nucleus*(1+.174*e.plumeScale),sun=e.solar,flare=e.erupt
    u.uNucleus.value=size
    const at=core.position.set(0,e.orbitHeight,0)
    const depth=e.incandescence
    s.uPlume.value.set(e.plumeScale*sun,e.orbitHeight,depth)
    p.nucleus={where:at,scale:size}
    core.visible=size>.33
    core.scale.setScalar(size)
    jets.visible=mantle.visible=sparks.visible=sun>.0001
    rays.visible=flare>.0001
    broad(at,0xffab35,sun*(.237+depth*.489)+.211*e.sparkGold,Math.max(98,size*12.61),.54,1.31)
    flash(at,0xffdc8c,Math.sqrt(flare)*3.113,e.flareRadius*1.033,1.683,1.164)
  }
}
