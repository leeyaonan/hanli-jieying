// Centerline samples are positions, never persistent simulation state.
// Coordinates in metres from the support, increasing toward the free tail.
import * as T from 'three'
import {smooth,bell,pulse,rad} from '../../scene/math.js'
import {curve} from '../../timeline/curves.js'
import {edit} from '../../timeline/score.js'
const {sin,cos,abs}=Math
const resolution=64, count=12*resolution+1, anchor=3*resolution
export function makeSpine(){
  const data=new Float32Array(count*4)
  const map=new T.DataTexture(data,count,1,T.RGBAFormat,T.FloatType)
  map.name='弧长表 · 64/m';map.needsUpdate=true
  // RGBA32F with explicit lerp in the vertex shader, no float filter extension required.
  function recalc(p,u){
    const t=p.t,time=u.uClock.value,train=u.uTrain.value
    const wake=u.uWake.value,gust=u.uGust.value
    const amp=u.uWave.value,wind=u.uWindScale.value
    const bearing=edit.flight.bearing,now=curve(bearing,t)
    const end=2.945+5.41*train
    const early=pulse(11.72,12.28,13.2,13.92,t)
    u.uEarly.value=early
    const roll=(1.02*pulse(1.82,2.82,3.32,3.79,t)
      +1.21*early+.43*bell(12.27,.198,t)
      +1.17*pulse(58.19,58.82,58.94,59.06,t)
      +1.42*pulse(59.81,60.5,61.22,63.38,t))
    const force=(.48+.53*wake+.33*gust)*(.51+.49*wind)*u.uCloth.value
    const phase=3.83*time+.21*sin(time*1.26)+.61
    for(const dir of [1,-1]){
      let x=0,y=0,z=0
      for(let i=anchor;i>=0&&i<count;i+=dir){
        const s=(i-anchor-.5*dir)/resolution,tail=s>0
        const d=abs(s),free=smooth(.32,1.46,d),a=smooth(1.22,2.94,d)
        const q=2.28*s-phase+.21*sin(.83*s+.7*time)
        let elevation=free*(.312+(tail?.256:.091)*a)*(-.79*cos(q)-.175*cos(1.98*q-.83)-.18*sin(1.45*s-3.18*time))
        elevation=force*elevation*(1.-.35*train)*(1.-.52*early)
        if(tail){
          elevation+=.13*smooth(end-1.23,end,d)-.102*train*smooth(1.42,4.5,s)
          elevation-=.57*early*smooth(.26,1.52,d)*(1.-smooth(1.59,2.04,d))
          elevation-=.34*(1-u.uCloth.value)*a
          const curl=smooth(end-1.84+.44*early,end-.71+.18*early,s)
          elevation=elevation*(1.-.73*curl*Math.min(1,roll))+curl*roll*(1.-.16*smooth(end-.42,end,s))
        }else{
          elevation+=(.197+.072*cos(.57*phase)-.713*train)*(1.-.72*early)*smooth(.77,2.2,d)
          // Transfer the forward lift into the integrated arc instead of
          // lengthening the embroidery where the front rises into the wind.
          const r=Math.max(0,Math.min(1,(d-.61)/1.695))
          elevation-=(.081+.067*train)*6*r*(1-r)/1.695*u.uCloth.value
        }
        elevation*=Math.min(amp,1.56)
        const lag=s>.31?rad(now-curve(bearing,t-.135*(s-.31))):0
        const yaw=tail?free*(train*.136*a+lag+.04*wind*sin(.87*s-1.76*time)):0
        const step=dir/resolution
        if (i!==anchor){
          x+=step*sin(yaw)*cos(elevation)
          y+=step*sin(elevation)
          z-=step*cos(yaw)*cos(elevation)
        }
        const j=4*i
        data[j]=x;data[j+1]=y;data[j+2]=z;data[j+3]=yaw
      }
    }
    map.needsUpdate=true
  }
  return {map,recalc,data}
}
