import {V,rad,smooth,pulse,bell,clamp} from '../scene/math.js'
import {curve,sample3} from '../timeline/curves.js'
import {edit} from '../timeline/score.js'
import terrace from '../data/attendance.json'
import {TERRACE,TERRACE_Z} from '../scene/shared.js'
const flight=edit.flight
export const TAKEOFF=V(...flight.course[0].slice(1))
export const LANDING=flight.course.at(-1)[0]
export const FRONT=flight.walk.at(-1)[0]
const before=V(),after=V()
const {walk}=flight
const mileage=[0]
const prev=V(),now=V()
for(let j=0;j<=Math.ceil(LANDING*25);j++){
  inAir(now,j/25)
  if(j>0)mileage.push(mileage[j-1]+now.distanceTo(prev))
  prev.copy(now)
}
export function inAir(out,t,route=flight) {
  sample3(out,route.course,t)
  const drift=pulse(3.19,5.1,118.51,LANDING,t)
  out.y+=drift*(.136*Math.sin(t*1.23)+.081*Math.sin(t*2.49))
  return out
}
export function onFoot(out,t) {
  const z=curve(walk,t)
  return out.set(curve(terrace.path,z),TERRACE,TERRACE_Z+z)
}
export function pathFrame(t,route=flight) {
  const landed=t>=LANDING
  const sample=landed?onFoot:inAir
  const p=sample(V(),t,route)
  sample(before,t-.035,route)
  sample(after,t+.035,route)
  const rate=after.sub(before).multiplyScalar(1/.07)
  const velocity=rate.length()
  const k=clamp(t*25,0,mileage.length-1)
  const j=Math.floor(k)
  const distance=mileage[j]+(k-j)*((mileage[j+1]??mileage[j])-mileage[j])
  const speed=landed?0:clamp(velocity/82,0,1.24)
  const foot=landed?clamp(velocity/1.59,0,1.05):0
  const yRise=1.41*pulse(3.03,3.518,3.538,3.939,t)+curve(route.escape,t,7)
  return {t,landed,p,velocity,speed,rate:rate.clone(),distance,foot,yRise,heading:rad(curve(route.bearing,t)),
    bank:rad(curve(route.bank,t)),pitch:rad(curve(route.gaze,t)),
    stride:(walk[0][1]-(p.z-TERRACE_Z))*Math.PI/flight.stepLength,
    wind:landed?.15:Math.min(1.11,smooth(.02,.8,speed)+pulse(57,59,61,68,t)*.25+.11)}
}
