import {Frustum,Matrix4,ShaderMaterial} from 'three'
import {afterword} from '../effects/afterword.js'
import {flyingSilk} from '../effects/carpet.js'
import {createMu} from '../characters/mu.js'
import {gathering} from '../characters/gathering.js'
import {makeSites} from './court/precinct.js'
import {casterIndex} from '../render/caster.js'
import {readyForDetail} from '../render/detail.js'
import {cloudSea} from '../render/cloudPass.js'
import {createStage} from '../render/stage.js'
import params from '../data/faxiang_params.json'
import {pathFrame} from '../player/travel.js'
import {summitHall} from './air/summit.js'
import {runningWater} from './air/falls.js'
import {addRanges} from './air/ranges.js'
import {V,rad,pulse,smooth} from './math.js'
import {cameras} from '../camera/eyes.js'
import {walker} from '../player/walk.js'
import {originalFaxiang} from '../characters/asset.js'
import {remake} from '../characters/faxiang/index.js'
import {manifestation,manifestationState} from '../characters/manifestation.js'
import {score,config,edit,sayingAt,talking} from '../timeline/score.js'
import {perception,recoil} from '../timeline/pressure.js'
import {audience} from '../timeline/reactions.js'
import {atmosphere} from '../timeline/weather.js'
import {firstRipple} from '../effects/ripple.js'
import {windLines} from '../effects/wind.js'
import {returning} from '../effects/return.js'
import {skyward} from '../effects/skyward.js'
import {fallout} from '../effects/fallout.js'
import {fusion} from '../effects/fusion.js'
import {overtake} from '../effects/overtake.js'
import {maelstrom} from '../effects/maelstrom.js'
import {orbs} from '../effects/orbs.js'
import {makeDisk} from '../effects/disk.js'
import {cascade} from '../effects/cascade.js'
import {pillar} from '../effects/column.js'
import {makeConfluence} from '../effects/confluence.js'
import {firstWave} from '../effects/front.js'
// S082 looks down on the disk from above. A wisp below the disk should
// then scatter the incoming sky light before the disk is composed. From
// the terrace it still has to cross the figure and the distant hills.
// Cross-fade the same moving field across the two depth intervals.
function orderValleyMist({clouds,camera,scene,s}) {
  const above=clouds.foreground
  const below=above.clone()
  const old=above.material
  const near={value:0},far={value:0}
  below.material=new ShaderMaterial({
    vertexShader:old.vertexShader,fragmentShader:old.fragmentShader,
    uniforms:{...old.uniforms,uAirForeground:far},
    side:old.side,depthWrite:false,transparent:true,forceSinglePass:true
  })
  old.uniforms.uAirForeground=near
  below.name='光轮下的薄云'
  below.renderOrder=12
  scene.add(below)
  return p=>{
    const {orbitHeight,disk,skySea}=p.energy
    const sky=smooth(472,681,camera.position.y)
    const k=smooth(.028,.31,disk+skySea)*sky*smooth(-172.,-22.,camera.position.y-orbitHeight)
    near.value=(1-k)*s.uAirForeground.value
    far.value=k*s.uAirForeground.value
    above.visible=k<.9999
    below.visible=k>.0001
  }
}

export async function makeWorld(canvas,interactive=false) {
  const stage=createStage(canvas,params,{falls:runningWater,landmark:summitHall})
  const {s,camera}=stage
  const frustum=new Frustum(),viewProjection=new Matrix4()
  s.uJourney.value=1
  const volume=cloudSea(stage)
  const orderMist=orderValleyMist(stage)
  stage.setQuality(config.quality)
  await readyForDetail
  const ranges=addRanges(stage)
  const sites=makeSites(stage)
  const [rug,crowd,mu,fx,titles]=await Promise.all([
    flyingSilk(stage),gathering(stage,sites,interactive),createMu(stage),
    originalFaxiang?manifestation(stage,params):remake(stage,params),afterword(stage),
  ])
  const casting=casterIndex(stage,mu,crowd)
  const firstLight=score.byKey.get(edit.manifest.begin).cueIn
  const walk=walker(crowd,sites.garden),lenses=cameras(stage,mu,crowd.plaza)
  const react=audience(crowd.people)
  const weather=atmosphere(stage,volume,params)
  const wind=windLines(stage)
  const disk=makeDisk(stage),balls=orbs(stage),curtain=cascade(stage)
  const pulseWave=firstRipple(stage,volume.broad),spiral=maelstrom(stage),storm=overtake(stage),sun=fusion(stage)
  const after=fallout(stage),vault=skyward(stage),recall=returning(stage,volume)
  const wave=firstWave(stage,mu),gather=makeConfluence(stage,volume.broad),column=pillar(stage)
  function sample(time,mode=1,args={}) {
    const track=score.at(time)
    const p=pathFrame(track.cue)
    // The opening has a travelling foreground but no story progression.
    // Limit drift to the lit gap between the falls, including for a long idle.
    p.flow=p.t+(args.cover??args.linger??0)
    if(args.cover!==undefined){
      const advance=83*args.cover/(26+args.cover)
      p.distance+=advance
      p.p.addScaledVector(p.rate,advance/p.velocity)
      p.cover=args.cover
    }
    if(args.plaza?.active)p.flow=args.plaza.time
    s.uFlowTime.value=p.flow
    p.track=track
    p.line=sayingAt(p.t)
    const local=p.t-firstLight
    const apparition=manifestationState(local)
    p.fx=apparition
    if(originalFaxiang&&local<0)fx.update(apparition,{weather:false})
    weather(p)
    // The landscape can breathe on the last frame, while time, dialogue
    // and the camera stay at the end of the cut.
    s.uClock.value+=args.linger??0
    titles.update(p)
    // A common vertical track for the figure, halo, and particles against
    // the terrace skyline. It settles before the end of the rise (S125).
    apparition.base+=p.energy.summitOffset
    p.summit=s.uFocus.value.clone()
    p.summit.y+=apparition.elevation
    rug.update(p)
    const gesture=p.t>=116?react(p,walk.active?walk.here:p.p):undefined
    crowd.update(p,args.reaction?()=>args.reaction:gesture,args.plaza)
    const push=walk.active&&args.walk?.dt>0?recoil(p.t,walk.here):0
    walk.move(p,push?{...args.walk,push}:args.walk)
    // Expose live clearances only after WASD has taken over from S089.
    if(walk.active)p.obstacles=walk.solids
    p.push=push
    p.senses=perception(p)
    p.earYaw=p.heading+rad(args.first?.yaw??args.yaw??0)
    p.airflow=s.uWind.value
    s.uPressure.value=p.senses.pressure
    const first=mode===1&&!args.pose
    const awareness=first?smooth(18,71,-p.pitch*57.29578-(args.first?.pitch??args.pitch??0)):0.
    mu.update(p,{first,awareness,rug,speak:talking(p.t,p.line)})
    wind(p,first)
    wave(p)
    gather(p)
    column(p)
    curtain(p)
    pulseWave(p)
    disk(p)
    balls(p)
    spiral.sample(p)
    storm(p)
    sun(p)
    after(p)
    vault(p)
    recall(p)
    const view=originalFaxiang?args:fx.place(p,mode,args)
    mu.hero.visible=!args.plaza?.active
    if(args.plaza?.active){
      rug.platform.visible=false
      args.plaza.look(camera)
    }else lenses.aim(mode,p,view)
    if(local>=0){
      // Update the light field after the final camera pose has been resolved.
      s.uDay.value=0
      fx.update(apparition)
    }
    orderMist(p)
    const dist=camera.position.distanceTo(mu.head)
    const enabled=mode===1&&!args.pose?0:1
    const blur=args.plaza?.active?0:enabled*(1.-smooth(1.54,4.1,dist))*smooth(.47,1.06,dist)
    const focus=args.plaza?.active?camera.userData.portrait:null
    volume.focus(focus?.depth??dist,focus?.aperture??.0067*blur,p.energy.crestWind,fx.active?0:p.energy.releaseMist+p.energy.unseal)
    frustum.setFromProjectionMatrix(viewProjection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
    ranges.update(camera,frustum)
    if(args.plaza?.active)p.closeCourt=args.plaza.center
    sites.update(p,frustum)
    crowd.cull(p,frustum)
    return p
  }
  let previousView=null
  function frame(time,mode=1,args={}){
    const p=sample(time,mode,args)
    // First and third person can cut between eyes only a few metres apart.
    volume.continuous=!!args.continuous&&mode===previousView
    previousView=mode
    // Share the existing HDR edge pass for the moving ridge and treetops.
    if(!args.plaza?.active&&!fx.active)stage.smoothEdges.enabled=!p.landed&&stage.quality>0
    const {pressure,flash}=p.senses
    let eyes=mode===1&&!args.pose?1:0
    if(args.blend){
      const amount=smooth(0,1,args.blend.amount)
      eyes=eyes?amount:args.blend.from===1?1-amount:0
    }
    stage.render({before:spiral.scatter,speed:p.speed*eyes,pressure:eyes*pressure*.814,
      white:p.fx.white*(1.-.858*p.energy.unseal*(1.-eyes))+p.energy.white+flash*eyes})
    titles.paint()
    return p
  }
  return {stage,frame,sample,casting,fx,ranges,volume,sites,crowd,mu,rug,walk,lenses}
}
