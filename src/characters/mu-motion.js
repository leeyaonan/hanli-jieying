import * as T from 'three'
import {clamp,smooth,pulse,pi,rad} from '../scene/math.js'
import {curve} from '../timeline/curves.js'
import {edit} from '../timeline/score.js'

const {posture}=edit
const loop=(time,duration)=>time-Math.floor(time/duration)*duration
// The two fingers reach the light at frames 86–115. Keep the longer
// hesitation and follow-through when mapping the eight-second take.
const sense=[[60.61,0],[65,86/25],[67,115/25],[73,172/25],[76.4,210/25]]
const shade=[[138.2,0],[139.9,1.6],[145.7,4.37],[148.33,6.88],[149.95,8.6]]

export function muMotion(root,animations,body,meshes){
  const mixer=new T.AnimationMixer(root)
  const clips=Object.fromEntries(animations.map(clip=>[clip.name.split('_')[2],clip]))
  const actions={}
  function add(name,clip){
    const action=mixer.clipAction(clip).setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true
    actions[name]=action
  }
  for(const name of ['Call','Flight','Pour','Turn','Wind','Shock','Sense','Land','Walk','Breath','Shade','Expression']){
    add(name,clips[name])
  }
  add('Tail',clips.Flight.clone())
  // The terrace controller has already moved the outer group. Keep the
  // weight transfer in the legs but never apply the same displacement twice.
  for(const name of ['SideL','SideR','Recede']){
    const clip=clips[name]
    add(name,new T.AnimationClip(name,clip.duration,clip.tracks.filter(t=>t.name!=='Root.position')))
  }
  const layers=[]
  function layer(name,time,weight){
    if(weight>0)layers.push({action:actions[name],time,weight})
  }
  function flight(time,weight){
    const phase=loop(time-18.91,7.52)
    const incoming=smooth(0,.48,phase)
    layer('Flight',phase,weight*incoming)
    layer('Tail',7.52+phase,weight*(1-incoming))
  }
  function ground(p,weight){
    const {t,flow=t,stride,foot,walkLeft=0,walkBack=0}=p
    const walk=clamp(foot,0,1)
    const shielding=pulse(138.2,139.06,149.01,149.95,t)
    const startled=pulse(168,168.92,174.6,175.4,t)
    // At the terrace lip the second recoil catches her upright. Use
    // frames 24–42 of Shock to open the arms, skipping the aerial dive.
    const balance=.85*pulse(171.97,173.11,173.58,174.86,t)
    const still=weight*(1-walk)
    const gust=curve(posture.gust,t)*pulse(149.9,153,242,246,t)
    const breeze=loop(flow-149.9,8.4)
    const crosswind=still*(1-shielding-startled)*gust*pulse(0,.8,7.6,8.4,breeze)

    layer('Breath',loop(flow,6.4),still*(1-shielding-startled)-crosswind)
    layer('Wind',breeze,crosswind)
    layer('Shade',curve(shade,t),still*shielding)
    layer('Expression',t-168,still*startled*(1-balance))
    layer('Shock',.96+.72*smooth(171.97,174.86,t),still*startled*balance)
    // p.stride advances by pi for each .697 m travelled, including
    // collision-limited steps and the recoil from the wave.
    const step=stride/pi
    const side=walkLeft*walkLeft
    const retreat=Math.max(0,walkBack)**2
    const moving=weight*walk
    layer('Walk',loop(step*.6,4.8),moving*Math.max(0,1-side-retreat))
    const shortPhase=loop(step,1)*clips.Recede.duration
    layer(walkLeft>0?'SideL':'SideR',shortPhase,moving*side)
    layer('Recede',shortPhase,moving*retreat)
    return weight-still*(shielding+startled*balance)
  }
  function sequence(p){
    const {t,flow=t}=p
    if(p.cover!==undefined){flight(flow,1);return 0}
    if(t>=118.92){
      const land=smooth(118.92,119.26,t)
      const step=smooth(120.33,121.08,t)
      flight(flow,1-land)
      layer('Land',t-118.92,land*(1-step))
      return ground(p,step)
    }
    const call=1-smooth(5.03,5.6,t)
    const pour=pulse(11.68,12.18,26.33,26.88,t)
    const turn=pulse(31,31.72,38.8,39.8,t)
    const wind=pulse(38.8,39.8,46.5,47.2,t)
    const check=smooth(60.61,62.1,t)
    const shock=smooth(57.6,58.15,t)*(1-check)
    const inspect=check*(1-smooth(75.7,76.4,t))
    layer('Call',t,call)
    layer('Pour',t-11.68,pour)
    layer('Turn',t-31,turn)
    layer('Wind',t-38.8,wind)
    layer('Shock',t-57.6,shock)
    layer('Sense',curve(sense,t),inspect)
    const glide=Math.max(0,1-call-pour-turn-wind-shock-inspect)
    flight(flow,glide)
    return glide*.68
  }

  // An absolute clock allows scrubbing, skipped cuts and replay. Restore
  // the unmodified sample first: AnimationMixer skips unchanged tracks.
  const faces=meshes.filter(m=>m.morphTargetDictionary?.PartLips!==undefined)
    .map(m=>({index:m.morphTargetDictionary,values:m.morphTargetInfluences,saved:m.morphTargetInfluences.slice()}))
  const head=body.Head.quaternion.clone()
  let active=[]
  return function pose(p,speak=0){
    body.Head.quaternion.copy(head)
    for(const {values,saved} of faces)for(let i=0;i<values.length;i++)values[i]=saved[i]
    layers.length=0
    const aim=sequence(p)
    if(layers.length!==active.length||layers.some(({action},i)=>action!==active[i])){
      mixer.stopAllAction()
      active=layers.map(({action})=>action.reset().play())
    }
    for(const {action,time,weight} of layers){
      action.paused=true
      action.time=clamp(time,0,action.getClip().duration)
      action.setEffectiveWeight(weight)
    }
    mixer.update(0)
    head.copy(body.Head.quaternion)
    const {t}=p
    if(aim){
      body.Head.rotateY(rad(curve(posture.look,t,2))*aim)
      body.Head.rotateX(-rad(curve(posture.look,t,1))*aim)
      body.Head.rotateZ(rad(curve(posture.look,t,3))*aim)
    }
    // Keep the authored, signed shape weights intact during the pour.
    const blink=curve(posture.eyelids,t)
    const jaw=clamp(curve(posture.lips,t)+speak*.108,0,1)
    const concern=curve(posture.concern,t)
    for(const {index,values,saved} of faces){
      for(let i=0;i<values.length;i++)saved[i]=values[i]
      if(t>=11.68&&t<=26.88)continue
      values[index.Blink_L]=Math.max(values[index.Blink_L],blink)
      values[index.Blink_R]=Math.max(values[index.Blink_R],blink)
      values[index.PartLips]=Math.max(values[index.PartLips],jaw)
      values[index.Concern]=Math.max(values[index.Concern],concern)
    }
    return faces[0].values[faces[0].index.PartLips]
  }
}
