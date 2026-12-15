import {graph} from './graph.js'
import {ambientLevel,dialogueTrack,musicTrack,ascentTrack,startingOutput} from './dialogue.js'
import {pulse} from './pulse.js'
import {air} from './air.js'
import {thunder,currents,apparition} from './valley.js'
import {bystanders} from './people.js'
import {smooth,clamp} from '../scene/math.js'

export function createMix(ctx,output=ctx.destination){
  const g=graph(ctx)
  const {param,level,tone,pan,filter}=g
  const master=level(output)
  const limit=ctx.createDynamicsCompressor()
  limit.threshold.value=-11
  limit.knee.value=9
  limit.ratio.value=5
  limit.attack.value=.004
  limit.release.value=.237
  limit.connect(master)
  const ear=filter(limit,'lowpass',17500,.591)
  const world=level(ear,1)
  const speech=level(ear,1.12)
  const music=level(ear)
  const ascent=level(ear,.806)
  const stems={}
  const layers=Object.entries({air,thunder,currents,apparition,bystanders,pulse})
    .map(([name,create])=>create(g,stems[name]=level(world,1)))
  const ringL=tone(pan(limit,-.29),2831)
  const ringR=tone(pan(limit,.29),2843)
  let playing=false
  function enable(next,at=ctx.currentTime){
    if(playing===next)return
    playing=next
    param(master.gain,next?.74:0,at,next?.041:.009)
  }
  function update(p,at=ctx.currentTime,speed=1,voiced=false,scored=false,rising=false){
    const weight=clamp(p.senses.ringing,0,1)
    const filterHz=196+Math.min(17700,ctx.sampleRate*.435)*(1-weight)**3
    param(ear.frequency,filterHz,at,.009)
    const ambience=voiced?ambientLevel(p.track.sound):1
    const hearing=1-smooth(.01,.976,weight)
    const cue=p.track.cue
    // Set the flute above the headwind. Leave room for the spoken lines,
    // and let the score recede into the same ringing as the valley.
    const base=1.14-.52*smooth(51,60,cue)+.11*smooth(95,116,cue)
    // Make space for the sweep under the vocal. Follow recorded seconds
    // so a re-timed visual keeps the two real-world stems in sync.
    const t=p.track.sound
    const lift=rising?smooth(182.09,182.87,t)*(1-smooth(183.73,184.79,t)):0
    const valley=1-.16*smooth(181,197,cue)
    const ending=smooth(274.1,277.3,t)
    const quiet=(1.-.46*ending)*(1.-smooth(296.7,299.94,t))
    param(music.gain,scored?(base+.268*ending)*ambience*hearing*(1-.288*lift):0,at,.024)
    param(world.gain,ambience*hearing*(scored?.84:1)*valley*quiet,at,.011)
    const high=.0168*weight
    param(ringL.hz,2684+132*weight,at,.024)
    param(ringR.hz,2691+132*weight,at,.026)
    param(ringL.amp,high,at,.014)
    param(ringR.amp,high*.617,at,.016)
    for(const layer of layers)layer(p,at,speed)
  }
  return {ctx,master,world,speech,music,ascent,ear,stems,limit,enable,update}
}

export function soundtrack(initialMuted){
  let mix,ready,dialogue,music,ascent,muted=initialMuted,musicOn=true
  const context=()=>new AudioContext({latencyHint:'interactive'})
  // Let an idle context negotiate the output during GPU warm-up.
  // Only the entry gesture creates sources, connects nodes or calls resume.
  if(!muted && typeof AudioContext==='function'){
    try{
      ready=context()
      if(ready.state==='running')ready.suspend().catch(()=>{})
    }catch{ready=null}
  }
  function open(){
    try{
      if(!mix){
        mix=createMix(ready&&ready.state!=='closed'?ready:context())
        ready=null
        try{dialogue=dialogueTrack(mix.ctx,mix.speech)}catch{
          // Hosts without media element support can still run the scene mix.
        }
        try{music=musicTrack(mix.ctx,mix.music)}catch{musicOn=false}
        try{ascent=ascentTrack(mix.ctx,mix.ascent)}catch{ /* Optional sound effect. */ }
      }
      mix.ctx.resume().catch(()=>{})
    }catch{
      // Audio can be denied by an embedded host. The same clock still
      // drives the scene, captions and pressure even without an output.
    }
    return !!mix
  }
  function tick(p,paused,speed=1){
    if(!mix)return
    if(paused||muted)return silence()
    const {sound,shot}=p.track
    const rate=speed*(shot.soundOut-shot.soundIn)/(shot.end-shot.start)
    const voiced=dialogue?.follow(sound,rate)
    const scored=musicOn&&music?.follow(sound,rate)
    const rising=ascent?.follow(sound,rate)
    const gestureRate=speed*(shot.cueOut-shot.cueIn)/(shot.end-shot.start)
    mix.update(p,mix.ctx.currentTime,gestureRate,voiced,scored,rising)
    mix.enable(true)
  }
  function seek(){
    dialogue?.pause()
    music?.pause()
    ascent?.pause()
  }
  function silence(){
    seek()
    mix?.enable(false)
  }
  function toggle(){
    muted=!muted
    if(!muted)open()
    else silence()
    return muted
  }
  function toggleMusic(){
    musicOn=!musicOn
    if(!musicOn)music?.pause()
    return musicOn&&!music?.failed
  }
  return {open,tick,toggle,toggleMusic,silence,seek,
    get starting(){return !muted&&!!mix&&startingOutput(mix.ctx)},
    get musicOn(){return musicOn&&!music?.failed},
    get muted(){return muted},get mix(){return mix}}
}
