import * as T from 'three'
import {U,V,rng} from '../scene/math.js'
import {HALL} from '../scene/shared.js'
import {lightsFor,poolOfLight,flecks,strips,additive} from './light.js'
import storm from '../shaders/crosswind.vert.glsl?raw'
import layers from '../shaders/crosswind.frag.glsl?raw'
import scatter from '../shaders/platform.vert.glsl?raw'
import flicker from '../shaders/platform.frag.glsl?raw'

function dust(scene,u){
  const g=new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1,1))
  const r=rng(76133)
  const count=197
  g.instanceCount=count
  const seeds=Float32Array.from({length:count*4},r)
  g.setAttribute('aVent',new T.InstancedBufferAttribute(seeds,4))
  const mat=additive(u,scatter,flicker,{MIST:1})
  mat.blending=T.NormalBlending
  const mesh=new T.Mesh(g,mat)
  mesh.frustumCulled=false
  mesh.name='地面扬尘'
  mesh.renderOrder=66
  scene.add(mesh)
  return mesh
}
export function overtake({scene,s,camera}){
  const [u,set]=lightsFor(s,'waveFront flareGreen debris airWave hiss hush')
  u.uPoint=U(V())
  u.uHall=U(HALL)
  const out=poolOfLight(scene,'绿球白核',61)
  const light=poolOfLight(scene,'绿球闪芒',63)
  const sky=strips(scene,'绿球白焰',u,storm,layers,129,59,78241,62,{IMPULSE:1})
  const fan=strips(scene,'迎向石台的波峰',u,storm,layers,351,97,6246,61)
  const sands=flecks(scene,'浪前花火',u,scatter,flicker,26104,71,{ASH:1})
  const edge=flecks(scene,'穿过身边的光屑',u,scatter,flicker,1746,72,{FLAKE:1})
  const jet=strips(scene,'破空闪丝',u,scatter,flicker,792,4,41671,72,{CINDER:1})
  const gusts=dust(scene,u)
  const surface=V()
  return p=>{
    const e=p.energy
    set(e)
    u.uPoint.value.copy(p.orbs[0].where)
    const a=e.flareGreen
    // Place the scattered flash just outside the shrinking sphere while
    // keeping its angular size. Putting the light at the centre would
    // leave a disk-shaped depth footprint in the middle of the flash.
    const origin=p.orbs[0].where
    const d=origin.distanceTo(camera.position)
    const ratio=Math.max(.13,1.-p.orbs[0].scale*1.081/Math.max(.01,d))
    surface.lerpVectors(camera.position,origin,ratio)
    out(surface,0x9bf3e7,1.481*a,1320*ratio,3.19)
    light(surface,0x8ecaff,1.093*a,2840*ratio,.026,1.81)
    sky.visible=a>.001
    fan.visible=e.airWave>.001
    jet.visible=sands.visible=e.debris>.001
    edge.visible=e.hiss>.001||e.hush>.001
    gusts.visible=e.hush>.001
  }
}
