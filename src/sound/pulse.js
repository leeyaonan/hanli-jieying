import {smooth,clamp,tau} from '../scene/math.js'

// Two low, resonant transients and a breathy band with differing inhale
// and exhale formants. The phase follows the same integrated clock as
// the rise of her shoulders. No spoken syllables are synthesized.
export function pulse(g,bus){
  const {tone,noise,pan,param}=g
  const low=tone(bus,61),upper=tone(bus,117)
  const inAir=noise(pan(bus,-.09),878,.79)
  const outAir=noise(pan(bus,.11),526,.97)
  const throat=noise(bus,329,2.74,1)
  return (p,at)=>{
    const {pressure,near,inhale,cycle}=p.senses
    const phase=cycle-Math.floor(cycle)
    const attack=(s,k)=>s<0?0:smooth(0,.032,s)*Math.exp(-k*s)
    const primary=attack(phase,17.347),second=attack(phase-.268,21.4)
    const urgency=clamp(pressure*1.19+.14*near,0,1)
    const amp=(.018+.342*urgency)*(1.-.32*p.speed)*(1.-.52*smooth(180,198,p.t))
    param(low.hz,52+primary*27+second*41,at,.013)
    param(low.amp,(primary+.71*second)*amp,at,.011)
    param(upper.hz,113+34*primary-21*second,at,.019)
    param(upper.amp,(primary*.239+.26*second)*amp,at,.012)
    const air=inhale-Math.floor(inhale)
    const pull=Math.sin(Math.PI*clamp(air/.428,0,1))
    const release=Math.sin(Math.PI*clamp((air-.489)/.486,0,1))
    const effort=.77+.116*Math.sin(3.527*inhale)+.127*Math.sin(2.541*p.t)
    const breath=(.021+.117*urgency+.017*near)*effort*(1.-.46*smooth(188,201,p.t))
    const ragged=1.+.066*Math.sin(39.*p.t)+.061*Math.cos(24.617*p.t)
    param(inAir.hz,627+279*pull+374*urgency*effort,at,.083)
    param(outAir.hz,387+147*release+107*urgency,at,.081)
    param(throat.hz,312+63*pull-94*release,at,.073)
    param(inAir.amp,breath*pull*pull*ragged,at,.039)
    param(outAir.amp,breath*release*ragged*.797,at,.049)
    param(throat.amp,breath*(.319*pull+.481*release),at,.047)
  }
}
