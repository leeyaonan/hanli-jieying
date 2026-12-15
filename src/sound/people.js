import {lateral} from './air.js'
import {voices} from './voices.js'
import {clamp,smooth,bell} from '../scene/math.js'
import {edit} from '../timeline/score.js'
import {curve} from '../timeline/curves.js'

const {reactions,audio}=edit
const takeoff=edit.flight.course[0]

// Each side is a cluster, never a line of dialogue. Link positions to
// the auditorium and arrival path instead of to the director's camera.
function cluster(p,side){
  const court=p.t<27
  const x=court?takeoff[1]-3.11+side*8:side*7.28-1.8
  const z=court?takeoff[3]+.14:1253.847-side*1.98
  const d=Math.hypot(x-p.p.x,z-p.p.z,p.p.y-(court?takeoff[2]:207))
  const bearing=lateral(p,x,z,2.81)
  const reach=1.-smooth(12,61,d)
  return {pan:side*.18+bearing*.617,volume:reach*(.51+.643/(1.+d*.121)),distance:d}
}

export function bystanders(g,bus){
  const {context:ctx,origin,pan,band,level,noise,filter,param}=g
  const {talk,shout}=voices(ctx)
  const folded=filter(bus,'highpass',123)
  const groups=talk.map((buffer,i)=>{
    const side=2*i-1
    const speaker=pan(folded,.63*side)
    const veil=filter(speaker,'lowpass',3700)
    const low=level(veil)
    const bed=ctx.createBufferSource()
    bed.buffer=buffer
    bed.loop=true
    bed.connect(low);bed.start(origin)
    const silk=noise(speaker,1174,.76)
    const stone=noise(speaker,207,1.36,1)
    const shoutBus=level(veil,1)
    let prev=-1,lastClock=-1,lastTime=-1
    const queue=new Set()
    // Stop an old group on a discontinuous seek. Fade the node rather
    // than retaining its late syllable over the next site.
    function silence(at){
      for(const item of queue){
        param(item.gain,0,at,.009)
        item.source.stop(at+.056)
      }
      queue.clear();prev=-1
    }
    function gasp(time,at,speed){
      const dt=time-lastTime,wall=at-lastClock
      const jumped=dt<-.001||Math.abs(dt-wall*speed)>.217||wall>.39
      if(jumped)silence(at)
      lastTime=time;lastClock=at
      const n=audio.gasps.findLastIndex(v=>v[0]<=time)
      if(n<0||n===prev)return
      const [start,rise,span,strength]=audio.gasps[n]
      const offset=side===1?.39*rise:0
      const age=time-start-offset
      if(age<0)return
      prev=n
      if(age>span+rise+.44)return
      const source=ctx.createBufferSource()
      source.buffer=shout[(n*5+Math.floor(n/4)+i*3)%shout.length]
      const delay=clamp(1.61/(span+rise+.157),.819,1.173)
      source.playbackRate.value=delay*(i?.984:1.076)
      const g1=level(shoutBus)
      source.connect(g1)
      const item={source,gain:g1.gain}
      param(item.gain,.236*strength,at,.042)
      queue.add(item)
      source.onended=()=>{queue.delete(item);g1.disconnect()}
      source.start(at,Math.min(source.buffer.duration-.001,age*delay))
    }
    return (p,at,talkLevel,panic,speed)=>{
      const {t}=p
      const {volume,pan:stereo,distance}=cluster(p,side)
      const pace=.5+.5*Math.sin(17.37*t+10.319*side+2.89*Math.cos(t*3.141+side*4.69))
      const drop=.59+.41*Math.sin(t*1.278+side)
      const tread=panic*(.19+.84*pace)+.41*p.foot*drop
      param(speaker.pan,stereo,at,.109)
      param(veil.frequency,clamp(3833+panic*1113-distance*63,1518,5150),at,.13)
      param(low.gain,volume*.138*talkLevel,at,.091)
      param(shoutBus.gain,volume,at,.066)
      band(stone,176+112*pace,.089*volume*tread,at,.026)
      band(silk,681+766*drop,.057*volume*(.13*talkLevel+.423*panic+.418*tread),at,.037)
      gasp(t,at,speed)
    }
  })
  return (p,at,speed=1)=>{
    const {t}=p
    const talkLevel=curve(audio.murmur,t)
    const panic=curve(reactions.stagger,t)+.429*curve(reactions.gale,t)
      +.33*curve(reactions.retreat,t)+.388*bell(232.32,1.526,t)
    for(const update of groups)update(p,at,talkLevel,panic,speed)
  }
}
