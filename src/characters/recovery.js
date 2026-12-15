import {smooth,pulse} from '../scene/math.js'
import {curve} from '../timeline/curves.js'

// Shared clip clock. The head and loose locks retain the original pause
// at the end of S130, even as both arms finish their descent.
export function gestureTime(t){
  const open=smooth(17.585,18.438,t)
  const tail=1-smooth(18.438,20.97,t)
  const floatBack=pulse(26.78,31.93,32.04,36.34,t)
  return t+1.146*open*tail-2.01*floatBack
}

// Seconds in the original arm action. A small delay lets the lighter
// fabric and wrists overtake the arms, then catch up at rest.
export function armTime(t,keys,lag=0){
  if(!keys||t<=keys[1][0]||t>=keys.at(-2)[0])return t
  const delay=lag*pulse(22.44,24.79,29.01,35.6,t)
  return curve(keys,t-delay)
}

// Change key times once at load, without modifying the cached GLTF.
// The inverse map puts each original key on the shared mixer clock.
// No per-frame simulation or history is needed after a backwards seek.
export function descentClip(clip,keys){
  if(!keys)return clip
  const start=keys[1][0],end=keys.at(-2)[0]
  const cache=new Map()
  function at(sample,lag){
    if(sample<=start||sample>=end)return sample
    let knots=cache.get(lag)
    if(!knots)cache.set(lag,knots=new Map())
    if(!knots.has(sample)){
      let a=start,b=end
      for(let i=0;i<26;i++){
        const m=(a+b)*.5
        if(armTime(m,keys,lag)<sample)a=m
        else b=m
      }
      knots.set(sample,gestureTime((a+b)*.5))
    }
    return knots.get(sample)
  }
  const result=clip.clone()
  for(const track of result.tracks){
    const name=track.name.split('.')[0]
    if(!/^(Upper|Arm|Elbow|Fell|Drape|Palm|Tip|Thumb|Knuckle|Curl)/.test(name))continue
    const side=/L\d*$/.test(name) ? .124 : 0
    const lag=side+(/^(Palm|Tip|Thumb|Knuckle|Curl)/.test(name)?.156:0)
    track.times=track.times.map(t=>at(t,lag))
  }
  return result
}
