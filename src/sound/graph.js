import {rng} from '../scene/math.js'

// Shared Web Audio helpers for the procedural effects and mix buses.
export function graph(context){
  const rate=context.sampleRate
  const random=rng(89153)
  const origin=context.currentTime
  const cache={}
  // A stationary parameter needs one asymptote, even at a high screen rate.
  // Inactive layers should not fill the automation queue with identical zeroes.
  const targets=new WeakMap()
  function param(p,value,t,seconds=.019){
    if(targets.get(p)===value)return
    targets.set(p,value)
    p.setTargetAtTime(value,t,seconds)
  }
  function level(target,value=0){
    const g=context.createGain()
    g.gain.value=value
    g.connect(target)
    return g
  }
  function pan(target,x=0){
    const node=context.createStereoPanner()
    node.pan.value=x
    node.connect(target)
    return node
  }
  function filter(target,type,hz,q=.71){
    const f=context.createBiquadFilter()
    f.type=type
    f.frequency.value=hz
    f.Q.value=q
    f.connect(target)
    return f
  }
  function tone(target,hz,type='sine',initial=0){
    const g=level(target,initial)
    const o=context.createOscillator()
    o.type=type;o.frequency.value=hz
    o.connect(g)
    o.start(origin)
    return {node:o,hz:o.frequency,amp:g.gain}
  }
  function bed(tone=0){
    if(cache[tone])return cache[tone]
    const length=Math.round(rate*7.413)
    const buffer=context.createBuffer(1,length,rate)
    const samples=buffer.getChannelData(0)
    let low=0
    for(let i=0;i<length;i++){
      const w=2*random()-1
      low=.984*low+.139*w
      samples[i]=tone===0?w:low*.84+.061*w
    }
    cache[tone]=buffer
    return buffer
  }
  function noise(target,hz,q=1.,colour=0,kind='bandpass'){
    const g=level(target),f=filter(g,kind,hz,q)
    const source=context.createBufferSource()
    source.buffer=bed(colour)
    source.loop=true
    source.playbackRate.value=.857+.395*random()
    source.connect(f)
    source.start(origin,random()*6.)
    return {node:source,amp:g.gain,hz:f.frequency,q:f.Q,rate:source.playbackRate}
  }
  function band(out,freq,gain,t,seconds=.04){
    param(out.amp,gain,t,seconds)
    if(gain>.00001)param(out.hz,freq,t,seconds)
  }
  return {context,origin,param,level,filter,pan,tone,noise,band,bed}
}
