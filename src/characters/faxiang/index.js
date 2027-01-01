import {HERO_UNIT,HIGH_WATER} from '../../scene/shared.js'
import {smooth} from '../../scene/math.js'
import {LoadError} from '../../scene/loading.js'
import {loadFaxiang} from '../asset.js'
import {station} from './台前.js'
import {shotAt,lens,inWorld,orbit} from './机位.js'

const size=HERO_UNIT*1.88
const glow={strength:.33,radius:.51,threshold:.72}

// The director take settles into the valley, sinks at the seal and
// rises again in the recoil. The terrace take has its own world track.
function stageY(y,t){
  const sink=168*smooth(9.6,13.16,t)*(1-smooth(15.08,17.18,t))
    +165*smooth(19.57,21.75,t)*(1-smooth(28,33.42,t))
  return y-sink+(-235-y)*smooth(29.66,35.07,t)+552*smooth(41.97,45.12,t)
    -175*Math.exp(-Math.pow((t-45.71)/1.873,4))
}

export async function remake(stage,params){
  const [{createHanLi,duration},data]=await Promise.all([import('./法相.js'),loadFaxiang()])
  const {s,scene,bloom,camera,smoothEdges}=stage
  let actor
  try{
    actor=createHanLi({scene,...data})
  }catch(cause){
    throw new LoadError('MODEL_DATA','韩立法相装配失败',cause)
  }
  const {root}=actor
  root.visible=false
  const normal={strength:params.lens.bloom,radius:params.lens.spread,threshold:params.lens.threshold}

  function place(p,mode,args){
    const a=p.fx,{t}=a
    // Keep the existing envelope for sound. The apparition optics supply their
    // own rise, breakup, flash and light in place of the legacy effects.
    a.white=0
    const y=HIGH_WATER+a.elevation+p.energy.summitOffset
    a.base=y
    s.uHero.value.set(0,y,0)
    s.uFxTime.value=t
    s.uVis.value=s.uGold.value=s.uBreak.value=s.uWaves.value=0
    // Subtracting two absolute cues can put the first afterword frame
    // a few ulps before 53.92. Use the cut's time tolerance.
    const active=t>=0&&t<duration-1e-8
    if(active!==root.visible){
      Object.assign(bloom,active?glow:normal)
      root.visible=active
      smoothEdges.enabled=active
    }
    if(!active)return args
    const terrace=mode===1||mode===4
    if(terrace){
      const track=station(t)
      root.position.copy(track.origin)
      root.quaternion.copy(track.attitude)
      root.scale.setScalar(track.unit)
      a.base=track.origin.y
    }else{
      a.base=stageY(y,t)
      s.uHero.value.y=a.base
      root.position.set(0,a.base,0)
      root.quaternion.identity()
      root.scale.setScalar(size)
    }
    actor.common.uTerrace.value=Number(terrace)
    actor.update(t)
    if(args.pose||terrace)return args

    if(mode===5){
      const shot=shotAt(t)
      // These wide shots use the surrounding film's own camera.
      if((shot===125&&t<4.36)||shot===134||shot===136)return args
      return {...args,...inWorld(lens(t),a.base,size)}
    }
    if(mode===2){
      // Preserve the interactive orbit, including its terrain guard.
      p.summit.y=Math.max(HIGH_WATER,a.base+size*(actor.focus.y-.26))
    }else if(mode===3){
      // The head starts inside the mountain. Stay on the high rail until
      // it clears the ridge, then track it until the last flecks disperse.
      const weight=smooth(7.42,10.46,t)*(1-smooth(46.6,49.35,t))
      if(!weight)return args
      const {x,y,z}=actor.focus
      const near=orbit([0,16*Math.sin(.22*t),-6,.84,35,x,y-.075,z])
      a.close={weight,...inWorld(near,a.base,size)}
    }
    return args
  }
  function update(){
    if(!root.visible)return
    actor.before(camera)
    if(!actor.power)return
    s.uFocus.value.copy(actor.focus).applyMatrix4(root.matrixWorld)
    s.uVis.value=actor.visiblePower
    s.uGold.value=.31*actor.gold
    s.uBreak.value=actor.breakup
    s.uWaves.value=actor.wave
    s.uPointGlow.value+=actor.power*.213
    s.uFlashColor.value.lerp(actor.color,(.58-.32*actor.gold)*actor.visiblePower)
  }
  return {actor,place,update,get active(){return root.visible}}
}
