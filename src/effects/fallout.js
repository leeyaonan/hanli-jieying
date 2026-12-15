import * as T from 'three'
import {V,U} from '../scene/math.js'
import {HALL} from '../scene/shared.js'
import {lightsFor,flecks,strips,sheet} from './light.js'
import sky from '../shaders/ember.vert.glsl?raw'
import light from '../shaders/ember.frag.glsl?raw'

// The stage of S105 is already the mountain valley. The eye can turn
// away and follow the soot down from the burst to the edge of the terrace.
export function fallout({scene,s}){
  const [u,set]=lightsFor(s,'ashSize goldenDust dustShift fallout smokeGold aurora')
  u.uHall=U(HALL)
  const cloud=sheet(scene,'余烬云',u,sky,light,81,64,34,{DUST_CLOUD:1})
  const outer=sheet(scene,'天际金云',u,sky,light,74,58,33,{DUST_CLOUD:1,SIDE:1})
  for(const o of [cloud,outer]){
    o.material.blending=T.NormalBlending
    o.material.premultipliedAlpha=true
  }
  const top=flecks(scene,'满天金尘',u,sky,light,153419,62,{HIGH:1})
  const tinges=strips(scene,'浮空余焰',u,sky,light,145,128,65764,63,{RISER:1})
  const low=flecks(scene,'落上石台的星屑',u,sky,light,17964,64,{LOW:1})
  return p=>{
    set(p.energy)
    const {smokeGold,goldenDust,aurora,fallout}=p.energy
    cloud.visible=outer.visible=smokeGold>.001
    top.visible=goldenDust>.001
    low.visible=fallout>.001
    tinges.visible=aurora>.001
  }
}
