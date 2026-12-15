import {edit,score} from './score.js'
import {clamp,smooth,tau} from '../scene/math.js'
import {curve,linear} from './curves.js'

const {level,range,edge,rings,force,tremor}=edit.pressure
// Lengthen the distant gestures without stretching her breathing or pulse.
const pulse=edit.pressure.pulse.map(([t,...rates])=>[score.toRecording(t),...rates])

// Integrate the linearly changing tempo in beats, not frame increments.
// Seeking never starts a heart beat over or changes the breathing phase.
function cycles(channel){
  const sums=[0]
  for(let i=1;i<pulse.length;i++){
    const a=pulse[i-1],b=pulse[i]
    sums.push(sums[i-1]+(b[0]-a[0])*(a[channel]+b[channel])/120)
  }
  return t=>{
    const i=Math.max(0,pulse.findLastIndex(k=>k[0]<=t))
    const a=pulse[i],b=linear(pulse,t,channel)
    return sums[i]+(t-a[0])*(a[channel]+b)/120
  }
}
const pulseAt=cycles(1),airAt=cycles(2)
const radial=point=>Math.hypot(point.x,point.z)

// The terrace is over a kilometre across the ravine. Focus the last
// part of the gradient on the strip immediately behind its stone lip.
export function recoil(t,where){
  const d=radial(where)
  return d>=edge[1]?0:1.147*curve(force,t)*smooth(edge[1],edge[0],d)
}
export function perception(p){
  const {t}=p
  const d=radial(p.p)
  const reach=smooth(range[1],range[0],d)
  const lip=p.landed?smooth(1257.,1246.49,d):0
  const near=p.landed?smooth(edge[1],edge[0],d):0
  const field=curve(level,t)
  const peak=curve(tremor,t)
  const proximity=.251+.336*reach+.316*lip+.212*near
  const pressure=clamp(field*proximity,0,1)
  const shake=peak*proximity
  const air=p.track?.sound??score.toRecording(t)
  const cycle=pulseAt(air)+.107*near*field
  const u=cycle-Math.floor(cycle)
  const beat=Math.exp(-u*24.)+.48*Math.exp(-Math.abs(u-.271)*28.)
  const inhale=airAt(air)+.071*near*field
  const breath=Math.sin(inhale*tau)
  let ringing=0,flash=0
  for(const [strike,power,duration,glare] of rings){
    const elapsed=t-strike
    if(elapsed<-.123||elapsed>duration)continue
    const tail=elapsed/duration
    const recovery=1.-smooth(.38,1.,tail)
    ringing=Math.max(ringing,power*smooth(-.017,.041,elapsed)*recovery)
    const age=elapsed/(elapsed>0?.121:.047)
    flash=Math.max(flash,glare*Math.exp(-age*age))
  }
  return {pressure,shake,near,reach,cycle,beat,inhale,breath,ringing,flash,
    bpm:linear(pulse,air,1),rpm:linear(pulse,air,2)}
}
