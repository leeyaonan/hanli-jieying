import {edit} from './score.js'
import {curve,sample3} from './curves.js'
import {C,smooth,clamp} from '../scene/math.js'

const keys=edit.weather
const colours=keys.tint.map(([t,hex])=>[t,C(hex)])
const curves=Object.entries(edit.cues)
export function atmosphere(stage,volume,params) {
  const {s}=stage
  return p=>{
    const {t}=p,storm=curve(keys.storm,t)
    const i=clamp(colours.findLastIndex(([x])=>x<=t),0,colours.length-2)
    const start=colours[i],end=colours[i+1]
    const levels={}
    for(const [id,points] of curves)levels[id]=curve(points,t)
    p.energy=levels
    s.uClock.value=t
    s.uSummitLight.value=levels.summitLight
    s.uUmbra.value=levels.umbra
    s.uSkyReach.value=levels.skyReach
    // The shell pulses twice, but its filament (S110) persists between
    // pulses. Its sound and the outer sheet still follow greenCore.
    const trail=levels.jadeThread
    s.uVault.value.set(levels.goldShaft,Math.max(trail,levels.greenCore*smooth(183.116,183.26,t)))
    s.uJourney.value=curve(keys.journey,t)
    volume.enabled=s.uJourney.value>.002
    s.uAirSea.value=params.atmosphere.sea*(1-.836*s.uJourney.value)
    s.uWeather.value=storm
    s.uDay.value=1-storm
    sample3(s.uSunVec.value,keys.sun,t).normalize()
    sample3(s.uStone.value,keys.stone,t)
    s.uWind.value=curve(keys.wind,t)
    s.uPointGlow.value=curve(keys.glow,t)
    s.uRift.value=curve(keys.rifts,t)
    sample3(s.uFocus.value,keys.focus,t)
    s.uFlashColor.value.copy(start[1]).lerp(end[1],smooth(start[0],end[0],t))
    p.wind=clamp(p.wind+.71*levels.crest,0,1.57)
  }
}
