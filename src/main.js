import {preparePrologue,prologue} from './prologue/index.js'
import {prepareVoices} from './sound/voices.js'
import {prepare} from './render/prepare.js'
import {cadence} from './render/cadence.js'
import {soundtrack} from './sound/player.js'
import {preloadModels} from './characters/asset.js'
import {makeWorld} from './scene/world.js'
import {LoadError} from './scene/loading.js'
import {inputs} from './player/look.js'
import {transition} from './camera/transition.js'
import {opening} from './ui/opening.js'
import {clamp} from './scene/math.js'

import {config,score} from './timeline/score.js'
import {hud,views,qualities} from './ui/hud.js'

const flags=new URLSearchParams(location.search)
const qa=import.meta.env.DEV&&flags.has('qa')
const canvas=document.querySelector('#world')
const main=canvas.parentElement
const loading=main.querySelector('#loading')
const {duration}=score
const speeds=[.25,.5,.75,1,1.25,1.5,2]
function tools(world) {
  const {stage}=world
  let last=()=>seek(21.7)
  function seek(time,view=1,options={}){
    last=()=>seek(time,view,options)
    const p=world.frame(time,view,options)
    const c=stage.camera
    const {calls,triangles}=stage.renderer.info.render
    return {time,calls,triangles,speed:p.speed,location:p.p.toArray(),pos:c.position.toArray(),rotation:c.rotation.toArray(),fov:c.fov}
  }
  last()
  window.__main={...world,seek}
  addEventListener('resize',()=>{stage.resize();last()})
}

function play(world,audio,assets){
  const {stage}=world
  const openingPage=opening(world,main)
  const prelude=assets?prologue(world,assets,{audio,main,canvas,beginFilm:()=>beginFilm(false),quality:()=>detail,changeQuality,sync}):null
  const budget=cadence(stage,config.dynamicResolution)
  let dirty=true,entered=false,paused=true,hidden=false,scrubbing=false,modal=false
  let time=0,previous=performance.now(),player
  let linger=0,rest=0
  let waitForOutputUntil=0
  let rate=1,captions=config.subtitles,detail=stage.quality
  const controls=inputs(canvas,state=>{
    main.dataset.view=state.mode
    main.toggleAttribute('data-drag',state.drag)
    main.toggleAttribute('data-lock',state.locked)
    dirty=true
  })
  const view=transition(stage,controls)
  if(prelude){
    const replay=document.createElement('button')
    replay.textContent='重回序章'
    replay.type='button'
    replay.className='back-to-plaza'
    replay.addEventListener('click',()=>location.reload())
    main.querySelector('#keys').append(replay)
  }
  const ui=hud(main,{
    choose,rate:changeRate,captions:toggleCaptions,mute:toggleMute,music:toggleMusic,quality:changeQuality,jump:moveTo,toggle,
    panel:on=>{modal=on;if(on)controls.release();sync()},
    scrub:on=>{scrubbing=on;if(on)controls.release();sync()},
  })
  addEventListener('resize',()=>{budget.reset();stage.resize();dirty=true})
  function sync(){
    budget.hold()
    if(isStopped())audio.silence()
    if(player&&view.active)view.retime(player.p,time,isStopped()?0:rate)
    previous=performance.now()
    dirty=true
  }
  function moveTo(t){
    audio.seek()
    time=clamp(t,0,duration)
    rest=linger=0
    // A jump immediately after entering can land in the middle of a line
    // before the output device wakes. Show the target now and keep its audio
    // intact. Never block normal entry or wait indefinitely for a device.
    waitForOutputUntil=time>0&&audio.starting?performance.now()+1800:0
    if(!time)world.walk.clear()
    if(time===duration)stop(true)
    if(view.active)view.cut()
    sync()
  }
  function stop(value){
    paused=value
    if(paused)controls.release()
    if(!hidden)ui.say(time===duration?'':value?'已暂停':'继续')
    sync()
  }
  function restart(){
    controls.center()
    world.walk.clear()
    moveTo(0)
    view.cut()
    stop(false)
  }
  function toggle(){
    if(time===duration)restart()
    else stop(!paused)
  }
  function changeRate(n,cycle=false){
    const idx=speeds.indexOf(rate)+n
    rate=speeds[cycle&&idx>=speeds.length?0:clamp(idx,0,speeds.length-1)]
    if(!hidden)ui.say(rate+'×')
    sync()
  }
  function toggleMute(){
    const off=audio.toggle()
    if(!hidden)ui.say(off?'已静音':'声音已开启')
    dirty=true
  }
  function toggleMusic(){
    const on=audio.toggleMusic()
    if(!hidden)ui.say(!on?'音乐已关闭':audio.muted?'音乐已开启　·　M 恢复声音':'音乐已开启')
    dirty=true
  }
  function changeQuality(){
    detail=(detail+2)%3
    if(!hidden)ui.say(qualities[detail]+'画质')
    dirty=true
  }
  function toggleCaptions(){
    captions=!captions
    if(!hidden)ui.say(captions?'字幕已开启':'字幕已关闭')
    dirty=true
  }
  function choose(n){
    if(n===view.view)return
    // The terrace and the director use different performances and scales.
    // Cut on the same cue instead of flying the camera through the rig.
    if(world.fx.active){
      view.cut(n)
      dirty=true
    }else view.select(n,player.p,time,isStopped()?0:rate)
    if(!hidden)ui.say(views[n])
  }
  function keydown(e){
    if(!entered||e.metaKey||e.ctrlKey||e.altKey||e.repeat||e.defaultPrevented)return
    const {code}=e
    if(code==='Slash'){
      e.preventDefault()
      ui.help()
      return
    }
    if(ui.dialog)return
    if(code==='Space')toggle()
    else if(code==='Escape')ui.menu(false)
    else if(code==='KeyR')restart()
    else if(code==='KeyT')toggleCaptions()
    else if(code==='KeyM')toggleMute()
    else if(code==='KeyB')toggleMusic()
    else if(code==='KeyQ')changeQuality()
    else if(code==='KeyF')controls.center()
    else if(code==='BracketLeft'||code==='BracketRight')changeRate(code==='BracketLeft'?-1:1)
    else if(code==='KeyH'){
      hidden=!hidden
      ui.say('')
      ui.menu(false)
      main.toggleAttribute('data-hidden',hidden)
    }else if(/^(Digit|Numpad)[1-5]$/.test(code))choose(Number(code.slice(-1)))
    else return
    if(code!=='Escape')e.preventDefault()
  }
  addEventListener('keydown',keydown)
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden&&entered&&!paused)stop(true)
    sync()
  })
  function isStopped(){return paused||modal||scrubbing}
  function render(dt){
    // Change both resolution and HUD on the same render tick. Resizing
    // the WebGL drawing buffer directly in a key event can flash a clear.
    if(detail!==stage.quality){
      budget.reset()
      stage.setQuality(detail)
    }
    budget.frame(dt,isStopped())
    const opts=controls.read(isStopped()?0:dt*rate)
    opts.blend=view.sample(dt)
    // A paused image, seek or camera transition must stand on its own.
    opts.continuous=!dirty&&!isStopped()&&!opts.blend
    if(time===duration)opts.linger=linger
    if(prelude)opts.plaza=prelude.film(time)
    player=world.frame(time,view.view,opts)
    audio.tick(player,isStopped(),rate)
    const [width,height]=stage.dimensions()
    ui.paint(player,{view:view.view,rate,paused,captions,detail,muted:audio.muted,musicOn:audio.musicOn,width,height})
    dirty=false
  }
  function beginFilm(capture){
    entered=true
    canvas.focus({preventScroll:true})
    audio.open()
    controls.enable(capture)
    paused=false
    // Optional scene link in playback seconds. Keep the normal entry
    // gesture for audio. A restart still begins at the carpet.
    const start=Number(flags.get('t'))
    if(start>0&&start<duration)moveTo(start)
    render(0)
    sync()
  }
  openingPage.start((capture,film)=>{
    if(!prelude||film){
      prelude?.skip()
      return beginFilm(capture)
    }
    canvas.focus({preventScroll:true})
    prelude.enter(capture)
    previous=performance.now()
  })
  function tick(now) {
    const waiting=now<waitForOutputUntil&&audio.starting
    const dt=waiting?0:clamp((now-previous)*.001,0,.12)
    // A queued animation timestamp can predate entering or seeking. Do
    // not backdate the new playhead and charge that time to the next tick.
    previous=Math.max(now,previous)
    if(!document.hidden){
      if(!entered){
        if(prelude){
          if(detail!==stage.quality){
            budget.reset()
            stage.setQuality(detail)
          }
          budget.frame(dt,prelude.paused)
          prelude.draw(dt,dirty)
        }else openingPage.cover(dt,dirty)
        dirty=false
      }else if(time===duration&&!modal&&!scrubbing&&!view.active){
        // Leave the mountain air alive behind the playhead. Idle at
        // half cadence, without advancing the script or resuming sound.
        rest+=dt
        if(dirty||rest>=.032){
          linger+=rest*.68
          render(rest)
          rest=0
        }
      }else if(!isStopped()||dirty||view.active){
        if(!isStopped()){
          time=Math.min(duration,time+dt*rate)
          if(time===duration)stop(true)
        }
        render(dt)
      }
    }
    requestAnimationFrame(tick)
  }
  if(import.meta.env.DEV&&flags.has('test'))window.__session={
    world,controls,view,moveTo,stop,choose,render,audio,prelude,
    get state(){return {entered,time,paused,hidden,captions,detail,muted:audio.muted,rate,scrubbing,modal,view:view.view,active:view.active,player,locked:controls.locked()}},
  }
  tick(previous)
}
async function start(){
  const show=n=>loading.style.setProperty('--load',n)
  show(.09)
  const independent=!qa&&!flags.has('t')
  let loaded=0,characters=0
  const progress=()=>show(.09+.326*(independent?.94*loaded+.06*characters:loaded))
  const models=preloadModels(n=>{loaded=n;progress()})
  const cast=independent?preparePrologue(n=>{characters=n;progress()}):null
  const ready=Promise.all([makeWorld(canvas,independent),models,cast])
  const audio=qa?null:soundtrack(!!config.muted)
  if(!qa)prepareVoices()
  const [world,,assets]=await ready
  show(.43)
  if(!qa||flags.has('warm'))await prepare(world,show)
  if(qa)tools(world)
  else play(world,audio,assets)
  loading.hidden=true
}
function showFailure(error){
  console.error(error)
  const known=error instanceof LoadError
  const code=known?error.code:'SCENE'
  const tips={
    MODEL_DOWNLOAD:error?.cause?.response?.status
      ?'请稍后重试。若仍失败，请反馈模型名称和 HTTP 状态码。'
      :'请检查网络连接后重试，若仍失败可尝试切换网络。',
    MODEL_DATA:'请重新加载。若仍失败，请反馈模型名称和错误码。',
    DECODER:'请检查网络连接，或换用新版浏览器重试。',
    WEBGL2:'请检查浏览器的图形加速设置，重启浏览器后再试。',
  }
  const title=document.createElement('strong')
  const hint=document.createElement('span')
  const detail=document.createElement('small')
  const retry=document.createElement('button')
  title.textContent=known?error.message:'场景初始化失败'
  hint.textContent=tips[code]||'请重新加载。若仍失败，请反馈错误码和控制台信息。'
  detail.textContent='错误码 '+code
  retry.type='button'
  retry.textContent='重新加载'
  retry.addEventListener('click',()=>location.reload())
  loading.dataset.error=code
  loading.setAttribute('role','alert')
  loading.replaceChildren(title,hint,detail,retry)
}
start().catch(showFailure)
