import * as T from 'three'
import {lightsFor,sheet,strips,flecks,poolOfLight} from './light.js'
import {V} from '../scene/math.js'
import lift from '../shaders/vault.vert.glsl?raw'
import jade from '../shaders/vault.frag.glsl?raw'
import disperse from '../shaders/burst.vert.glsl?raw'
import starlight from '../shaders/burst.frag.glsl?raw'
import eddy from '../shaders/afterglow.vert.glsl?raw'
import aurora from '../shaders/afterglow.frag.glsl?raw'

export function skyward({scene,s}){
  const [u,set]=lightsFor(s,'dome domeSpan domeRise domeLift greenCore afterCap afterLift greenScatter husk crestWind')
  const vault=sheet(scene,'升起的碧绿光壳',u,lift,jade,197,96,45)
  const wave=sheet(scene,'柱身的第二层薄壳',u,lift,jade,149,82,46,{SHEAR:1})
  for(const part of [vault,wave]){
    part.material.blending=T.NormalBlending
    part.material.premultipliedAlpha=true
  }
  const mantle=strips(scene,'光壳的金色雨迹',u,disperse,starlight,327,84,7361,55)
  const column=sheet(scene,'绿穹升空后的白光',u,disperse,starlight,6,32,47,{JET:1})
  const spiral=strips(scene,'柱芯携起的流云',u,disperse,starlight,189,97,16394,56,{PLUME:1})
  const dust=flecks(scene,'绿穹上的晶尘',u,disperse,starlight,128613,57,{SHARDS:1})
  const curl=sheet(scene,'冲顶后裂成涡纹的绿气',u,eddy,aurora,123,74,48,{CLOUD:1})
  const shafts=strips(scene,'绿气散作细丝',u,eddy,aurora,23,76,8611,52,{STREAK:1})
  const flakes=flecks(scene,'冲顶后随流场翻卷的金尘',u,eddy,aurora,92491,58)
  const glint=poolOfLight(scene,'绿穹顶光',58)
  const shine=poolOfLight(scene,'破穹后辉光',59)
  const top=V(),mid=V()
  return p=>{
    const e=p.energy
    set(e)
    vault.visible=mantle.visible=e.dome>.0001
    wave.visible=e.afterCap>.0001
    spiral.visible=column.visible=e.greenCore>.001
    shafts.visible=e.husk>.001
    curl.visible=flakes.visible=e.husk>.001
    dust.visible=e.greenScatter>.001
    glint(top.set(0,e.domeLift+e.domeRise+18,0),0x83ffdd,.267*e.dome,1.87*e.domeSpan,.037,1.6)
    shine(mid.set(0,749,0),0x74ffc4,.311*e.greenCore,2938,.162)
  }
}
