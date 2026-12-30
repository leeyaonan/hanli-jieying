import {Group,Object3D} from 'three'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {loadModel,getMuV4} from '../characters/asset.js'
import {PLAZA} from '../scene/air/ranges.js'
import {contacts} from '../characters/contacts.js'
import {arena,exit,ease,lerp,turn} from './arena.js'
import {createMuRig} from './mu.js'
import {createFeng} from './feng.js'
import {combat,maxRange} from './combat.js'
import {applause} from './applause.js'
import {effects} from './effects.js'
import {waypoint} from './waypoint.js'
import {prologueSound} from './audio.js'
import {plazaInput} from './input.js'
import {prologueHud} from './hud.js'
import {prologueCamera} from './camera.js'
import {portraitLighting} from './portrait.js'
import {plazaTakes} from './takes.js'
import fengURL from '../../assets/models/feng_v005.glb?url'

export async function preparePrologue(report){
  const [mu,feng]=await Promise.all([getMuV4(),loadModel(fengURL,'冯公子',e=>{
    if(e.total)report(Math.min(1,e.loaded/e.total))
  })])
  report(1)
  return [mu,feng].map(({scene:root,animations},i)=>{
    const meshes=[]
    root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
    return {root,meshes,animations:i===0?plazaTakes(animations):animations}
  })
}
export function prologue(world,assets,options){
  const {stage,crowd}=world,root=new Group()
  root.name='殿前 · 互动序章'
  root.position.copy(PLAZA)
  stage.scene.add(root)
  root.updateMatrixWorld(true)
  const court=arena(crowd.plaza)
  const smoothEdges=new ShaderPass(FXAAShader)
  smoothEdges.uniforms.resolution=stage.lens.uniforms.uPixel
  stage.composer.insertPass(smoothEdges,stage.composer.passes.indexOf(stage.lens))
  const originalGrain=stage.lens.uniforms.uLensGrain.value
  stage.lens.uniforms.uLensGrain.value=originalGrain*.42
  const m=createMuRig(assets[0],PLAZA),f=createFeng(assets[1],PLAZA,court,event)
  root.add(m.r.carrier,f.r.carrier)
  const portraitKey=portraitLighting(m.r.meshes)
  f.r.carrier.visible=false
  const shadows=contacts(root,2),stamp=new Object3D()
  const game=combat(m,f,court,event)
  game.cover=true
  game.advance(1/120)
  const camera=prologueCamera(game,PLAZA)
  const audience=applause(game,crowd.plaza,event)
  const events=[]
  let phase='cover',paused=false,leaving=0,filmTime=0,position,face
  const plaza={
    active:true,time:0,center:PLAZA.clone(),
    look(c){
      camera.look(c,phase==='cover')
      if(phase==='cover')marker.group.visible=false
      else marker.update(game.elapsed,phase==='leave'?leaving:0)
    },
    spectator:audience.spectator,
  }
  const {main,canvas,audio}=options
  const marker=waypoint(root)
  const fx=effects(root,game)
  const sfx=prologueSound(audio,game)
  const hud=prologueHud(main,game,camera,{command,muted:()=>audio.muted,quality:options.quality})
  const controls=plazaInput(canvas,game,camera,{playing:()=>phase==='play',blocked:()=>paused,command})
  let resumeLock=false
  function command(key){
    if(phase!=='play')return
    if(key==='leave'){
      if(game.arriving)return
      if(!game.hits)hud.say(game.story.needsHit()?'先扇中冯公子一巴掌':'冯师兄叫住了你')
      else if(!game.story.complete())hud.say('等这番话说完再走',game.routeAt)
      else if(!depart())hud.remindRoute()
      return
    }
    if(key==='help'||key==='map'||key==='pause'){
      resumeLock=controls.locked
      controls.release()
      paused=true
      hud.menu(key)
    }else if(key==='close'||key==='restart'){
      if(key==='restart'){
        controls.clear()
        reset()
      }
      hud.menu('')
      paused=false
      canvas.focus({preventScroll:true})
      if(resumeLock)controls.lock()
      resumeLock=false
    }else if(key==='mute')hud.say(audio.toggle()?'已静音':'声音已开启')
    else if(key==='quality')options.changeQuality()
    else if(key==='shake')camera.shake=camera.shake===1?.5:camera.shake===.5?0:1
    else if(key==='hide')hud.clean()
    else if(key==='center')camera.center()
    else if(key==='camera')camera.choose(camera.mode%3+1)
    else if(['first','follow','orbit'].includes(key))camera.choose(['','first','follow','orbit'].indexOf(key))
    sfx.enable(!paused)
    if(!paused)canvas.focus({preventScroll:true})
    hud.settings()
    options.sync()
  }
  function event(e){
    if(import.meta.env.DEV){
      events.push({...e,time:game.elapsed})
      if(events.length>320)events.shift()
    }
    if(e.type==='miss')hud.say(e.down?'等他站起来再扇':e.distance>maxRange?'走近冯公子再扇':'按 F 转向冯公子')
    sfx.event(e)
    fx.event(e)
    audience.event(e)
    camera.event(e)
  }
  function reset(){
    phase='play'
    paused=false
    events.length=0
    game.reset()
    audience.reset()
    camera.reset()
    sfx.stop()
    fx.reset()
    plaza.active=true
    plaza.time=0
    root.visible=m.r.carrier.visible=f.r.carrier.visible=true
    hud.show()
  }
  function enter(capture){
    camera.seed=(game.elapsed*.36)%(Math.PI*2)
    const clock=m.clock,windClock=m.windClock
    reset()
    m.clock=clock
    m.windClock=windClock
    game.greet()
    hud.paint(0)
    options.audio.open()
    sfx.enable(true)
    if(capture)controls.lock()
  }
  function depart(){
    if(phase!=='play'||paused||!game.canLeave())return false
    position=m.p.clone();face=m.yaw
    f.makeRoom()
    controls.release()
    // A deliberate exit takes priority even mid-swing. Never land a
    // queued hit while the camera moves onto the carpet.
    m.action=null
    f.interrupt=game.freeze=game.trail.length=0
    phase='leave';leaving=0
    return true
  }
  function paintShadows(){
    stamp.position.copy(m.p)
    stamp.position.y=.007
    stamp.scale.setScalar(1)
    if(!plaza.active)stamp.scale.setScalar(0)
    stamp.updateMatrix()
    shadows.setMatrixAt(0,stamp.matrix)
    stamp.position.copy(f.r.point('Hips'));stamp.position.y=.007
    stamp.scale.setScalar(lerp(1.076,.32,ease(.05,1.45,f.h)))
    stamp.updateMatrix()
    if(!f.r.carrier.visible)stamp.scale.setScalar(0)
    stamp.updateMatrix()
    shadows.setMatrixAt(1,stamp.matrix)
    shadows.instanceMatrix.needsUpdate=true
  }
  function paint(){
    smoothEdges.enabled=stage.quality>0
    plaza.center.copy(m.p).add(PLAZA)
    plaza.time=game.elapsed
    portraitKey.value=phase==='cover'?1:1-ease(.12,.62,game.reveal)
    f.r.carrier.visible=phase!=='cover'&&(!game.arriving||!!game.lane)
    paintShadows()
    fx.update(game.elapsed)
    hud.paint(phase==='leave'?leaving:0)
    world.frame(0,2,{plaza})
  }
  function advance(dt){
    game.cover=phase==='cover'
    game.advance(dt)
    camera.update(dt)
    audience.update()
    sfx.update(phase==='leave'?leaving+dt:0)
  }
  function draw(dt,dirty=false){
    if(phase==='film')return
    if(paused&&!dirty)return
    if(!paused)advance(dt)
    if(phase==='cover')options.main.querySelector('#title').hidden=false
    if(phase==='leave'&&!paused){
      leaving+=dt
      const u=ease(0,.64,leaving)
      m.p.lerpVectors(position,exit,u)
      m.yaw=turn(face,Math.PI/2,u)
      m.walking=Math.sin(Math.PI*u)*.85
      m.stride=u*.88
      m.pose()
      if(leaving>=.84){
        phase='film'
        filmTime=0
        plaza.active=false
        m.r.carrier.visible=false
        smoothEdges.enabled=false
        stage.lens.uniforms.uLensGrain.value=originalGrain
        sfx.finish()
        stage.camera.userData.portrait=null
        marker.group.visible=fx.group.visible=false
        hud.hide()
        main.setAttribute('data-arrive','')
        main.removeAttribute('data-lock')
        options.beginFilm()
        return
      }
    }
    paint()
  }
  function skip(){
    phase='skipped'
    root.visible=false
    smoothEdges.enabled=false
    stage.lens.uniforms.uLensGrain.value=originalGrain
    stage.camera.userData.portrait=null
    hud.hide()
  }
  function film(time){
    if(phase==='skipped')return
    // Continue the very same landing, recovery or step away from the rug.
    root.visible=time<12
    if(!root.visible)return
    const dt=Math.min(7,Math.max(0,time-filmTime))
    if(dt){
      for(let i=0;i<dt;i+=1/30)f.tick(Math.min(dt-i,1/30),m.p,false)
      game.elapsed+=dt
      f.pose()
    }
    filmTime=time
    plaza.time=game.elapsed
    paintShadows()
    return plaza
  }
  return {enter,skip,draw,film,game,fx,sfx,controls,command,camera,events,advance,paint,depart,reset,plaza,root,
    get phase(){return phase},get paused(){return paused},
    set paused(on){paused=on;if(on)game.cancel()},
  }
}
