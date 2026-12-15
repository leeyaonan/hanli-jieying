import shots from '../data/faxiang_cameras.json'
import timeline from '../data/timeline.json'
import {curve} from '../timeline/curves.js'
import {clamp,lerp,rad,V,pulse} from './math.js'
import {HIGH_WATER, HERO_UNIT} from './shared.js'
export {shots}
export const fromFrame=frame=>(frame-18487)/25
export const toFrame=time=>Math.round(time*25+18487)
export const END=53.92
export function shotAt(t,list=shots){
  const f=Math.floor(t*25+.0001)+18487
  return list.findLast(shot=>shot.keys[0][0]<=f)||list[0]
}
export function lensAt(t,list=shots){
  const f=t*25+18487
  const shot=shotAt(t,list)
  const ks=shot.keys
  // Ease the palm fly-by into the reverse angle without a velocity
  // discontinuity at the tightest point of the orbit.
  if(shot.eased)return {shot,key:ks[0].map((_,j)=>j?curve(ks,f,j):f)}
  const i=clamp(ks.findLastIndex(k=>k[0]<=f),0,ks.length-2)
  const a=ks[i],b=ks[i+1]
  const u=clamp((f-a[0])/(b[0]-a[0]),0,1)
  const key=a.map((x,j)=>lerp(x,b[j],u))
  return {shot,key}
}
const center=V(),ray=V()
export function useLens(camera,t,params,overrides={},list=shots){
  const {shot,key}=lensAt(t,list)
  const [,yaw,pitch,extent,x,y,h,fov]=key
  const shake=params.lens.shake*pulse(3.4,5.46,7.3,10.38,t)
  const yawRad=rad(yaw+(overrides.yaw||0)+shake*.094*Math.sin(t*9.15))
  const angle=rad(clamp(pitch+(overrides.pitch||0),-82,82))
  const dist=HERO_UNIT*extent/(2*Math.tan(rad(fov)*.5))
  // The extended sweep lifts the whole figure including the trailing
  // robes. Both the inspection rig and director follow the same track.
  const elevation=curve(timeline.manifest.elevation,t)
  center.set(x*HERO_UNIT,HIGH_WATER+h*HERO_UNIT+elevation,-y*HERO_UNIT)
  ray.set(Math.sin(yawRad)*Math.cos(angle), Math.sin(angle),Math.cos(yawRad)*Math.cos(angle))
  camera.position.copy(center).addScaledVector(ray,dist)
  camera.near=1.45
  camera.fov=clamp(fov*(overrides.zoom||1),9,85)
  camera.lookAt(center)
  camera.rotateX(.0025*shake*Math.cos(10.3*t))
  camera.rotateZ(.0019*shake*Math.sin(9.82*t))
  camera.updateProjectionMatrix()
  return shot
}
