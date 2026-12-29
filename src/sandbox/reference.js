import timeline from '../data/timeline.json'
import {END,toFrame} from '../scene/lenses.js'
import {clamp} from '../scene/math.js'
import {views,matchedView,orbitView,placePortrait} from './portraitLens.js'
import './reference.css'

// The lab runs on the episode clock. The five-minute recording stretches
// individual shots, so its position is approximate and its speed varies.
const first=toFrame(0), cuts=[]
let time=0
for(const shot of timeline.shots){
  if(shot.source>=first&&shot.source<first+END*timeline.fps){
    const start=(shot.source-first)/timeline.fps
    const end=start+(shot.to-shot.from)/timeline.fps
    cuts.push({start,end,time,rate:shot.duration/(end-start)})
  }
  time+=shot.duration
}
// END is an exclusive edit boundary. Freeze on the last actual episode frame.
const last=toFrame(END)-1
function sourceFrame(t){
  return Math.min(last,first+Math.floor(Math.max(0,t)*timeline.fps+.0001))
}
function cue(t,p2,paused){
  const at=Math.min(t,END-1/timeline.fps)
  if(!p2){
    const frame=sourceFrame(at)
    return {time:paused?(frame+.25)/timeline.fps:first/timeline.fps+at,display:frame/timeline.fps,rate:1}
  }
  const cut=cuts.findLast(s=>s.start<=at)
  return {time:cut.time+(at-cut.start)*cut.rate+.0625,rate:cut.rate}
}
export function reference({flags,hud,anchor,canvas,reset,refresh}){
  const mount=document.createElement('section')
  mount.id='reference'
  mount.hidden=true
  mount.innerHTML=`
    <video playsinline muted preload="metadata" aria-label="本地视频参考"></video>
    <div class="ref-controls">
      <button data-file="episode" title="按原片帧号定位">第 156 话</button>
      <button data-file="p2" title="按原项目剪辑时长估算位置">UP 主 P2</button>
      <span class="ref-time"></span>
      <button id="overlay" hidden title="O 叠看同帧模型，按住 B 只看原片">叠看</button>
    </div>
    <div class="ref-status" hidden role="status"></div>
    <button class="choose-file" hidden>选择本地视频</button>
    <input type="file" accept="video/*" aria-label="本地对照视频" hidden>`
  const video=mount.querySelector('video'),pick=mount.querySelector('input')
  const status=mount.querySelector('.ref-status'),fileButton=mount.querySelector('.choose-file')
  const time=mount.querySelector('.ref-time')
  const overlay=mount.querySelector('#overlay')
  let mixing=flags.get('overlay')==='1',layer
  function switchOverlay(){
    if(!active||overlay.hidden)return false
    mixing=!mixing
    refresh()
    return true
  }
  overlay.onclick=switchOverlay
  // Copy only the paused 3D output, immediately after WebGL renders it.
  // No extra video decoder or readback is needed during playback.
  function mixFrame(available){
    if(!available&&overlay.hidden&&!layer)return
    overlay.hidden=!available
    overlay.setAttribute('aria-pressed',String(available&&mixing))
    if(!available||!mixing){
      layer?.remove()
      layer=undefined
      return
    }
    if(!layer){
      layer=document.createElement('canvas')
      layer.setAttribute('aria-hidden','true')
      mount.append(layer)
    }
    if(layer.width!==canvas.width)layer.width=canvas.width
    if(layer.height!==canvas.height)layer.height=canvas.height
    const context=layer.getContext('2d',{alpha:false})
    if(!context){
      mixing=false
      mixFrame(false)
      return
    }
    context.drawImage(canvas,0,0)
    layer.hidden=video.seeking||video.readyState<2
  }
  addEventListener('keydown',e=>{
    if(layer&&e.code==='KeyB'&&!e.ctrlKey&&!e.altKey&&!e.metaKey)mount.classList.add('peek')
  })
  const unpeek=()=>mount.classList.remove('peek')
  addEventListener('keyup',e=>{if(e.code==='KeyB')unpeek()})
  addEventListener('blur',unpeek)
  const label=document.createElement('span')
  label.className='ref-model'
  const title=document.createElement('span'),lens=document.createElement('button')
  lens.id='profile'
  lens.title='L 按近眼、耳朵、鼻尖与下巴估算观察机位'
  lens.hidden=true
  const cameraView=document.createElement('select')
  cameraView.id='camera-view'
  cameraView.setAttribute('aria-label','切换模型观察角度')
  cameraView.add(new Option('自由视角',''))
  const angles=views.slice()
  if(flags.get('view')==='custom'){
    const yaw=clamp(Number(flags.get('yaw'))||0,-180,180)
    const pitch=clamp(Number(flags.get('pitch'))||0,-65,65)
    angles.push(['custom','自定角度',yaw,pitch])
  }
  for(const [id,name] of angles)cameraView.add(new Option(name,id))
  cameraView.hidden=!anchor
  cameraView.value=angles.some(([id])=>id===flags.get('view'))?flags.get('view'):''
  label.append(title,lens,cameraView)
  hud.append(label)
  let aligned=flags.get('align')==='1'
  const customFrame=Number(flags.get('frame'))
  let adjusted=flags.get('view')==='adjust'
  function resetLens(){
    adjusted=aligned=false
    cameraView.value=''
  }
  function switchLens(){
    if(lens.hidden||!active)return false
    adjusted=false
    aligned=!aligned||!!cameraView.value
    cameraView.value=''
    reset()
    refresh()
    return true
  }
  lens.onclick=switchLens
  cameraView.onchange=()=>{
    if(cameraView.value)adjusted=aligned=false
    cameraView.blur()
    reset()
    refresh()
  }
  function place(camera,n,offsets,paused){
    if(!anchor||!active){lens.hidden=true;return}
    const profile=!p2&&matchedView(first+n*timeline.fps,paused)
    const choice=angles.find(([id])=>id===cameraView.value)
    const match=aligned&&!choice
    lens.hidden=!profile
    lens.setAttribute('aria-pressed',String(match))
    lens.textContent=match?'还原机位':'对齐机位'
    if(choice)placePortrait(camera,anchor,orbitView(choice[2],choice[3]),offsets)
    else if(match&&profile){
      const view=profile.slice()
      if(adjusted&&paused&&sourceFrame(n)===customFrame){
        for(const [i,k] of ['yaw','pitch','roll'].entries()){
          const value=Number(flags.get(k))
          if(flags.has(k)&&Number.isFinite(value))view[i]=clamp(value,-180,180)
        }
      }
      placePortrait(camera,anchor,view,offsets)
    }
  }
  document.body.insertBefore(mount,hud)
  const button=document.querySelector('#compare')
  button.hidden=false
  let active=false,p2=false,ready=false,blocked=false
  // URLs come only from files selected in this tab. A clean checkout
  // never probes the server or a neighbouring folder for video files.
  const chosen={}
  function sync(n,paused,enabled,groomed){
    if(!active)return
    const at=cue(n,p2,paused)
    const mark=at.display??at.time
    const m=Math.floor(mark/60),s=(Math.floor(mark*100+.0001)/100-m*60).toFixed(2)
    time.textContent=(p2?'约 ':'')+String(m).padStart(2,'0')+':'+s.padStart(5,'0')
    mount.classList.toggle('clean',hud.hidden)
    title.textContent=enabled?(groomed?'实时 3D · 新发型':'实时 3D · 原发型'):'实时 3D · 原版'
    if(!ready)return
    if(paused&&!video.paused)video.pause()
    if(video.playbackRate!==at.rate)video.playbackRate=at.rate
    if((paused||!video.seeking)&&Math.abs(video.currentTime-at.time)>(paused?.002:.10))video.currentTime=at.time
    mixFrame(paused&&!p2&&aligned&&!lens.hidden&&!cameraView.value)
    if(!paused&&video.paused&&!blocked){
      video.play().catch(e=>{if(e.name==='NotAllowedError')blocked=true})
    }
  }
  function load(){
    mixFrame(false)
    const id=p2?'p2':'episode'
    ready=blocked=false
    video.pause()
    video.muted=true
    video.style.visibility='hidden'
    status.hidden=false
    status.textContent='正在定位画面'
    fileButton.hidden=true
    pick.value=''
    for(const b of mount.querySelectorAll('[data-file]'))b.setAttribute('aria-pressed',String(b.dataset.file===id))
    if(!chosen[id]){
      video.removeAttribute('src')
      video.load()
      return problem()
    }
    video.src=chosen[id]
  }
  function problem(){
    mixFrame(false)
    ready=false
    video.style.visibility='hidden'
    status.hidden=false
    status.textContent=p2?'请选择 UP 主的五分钟 P2 录像':'请选择第 156 话正片'
    fileButton.hidden=false
  }
  video.onloadedmetadata=()=>{
    if(!active)return
    if(!Number.isFinite(video.duration)||video.duration<=cue(END,p2,true).time)return problem()
    ready=true
    refresh()
  }
  video.onseeked=()=>{
    if(!ready)return
    if(layer)layer.hidden=video.seeking
    video.style.visibility=''
    status.hidden=true
  }
  video.onerror=problem
  fileButton.onclick=()=>pick.click()
  pick.onchange=()=>{
    const file=pick.files[0],id=p2?'p2':'episode'
    if(!file)return
    if(chosen[id]?.startsWith('blob:'))URL.revokeObjectURL(chosen[id])
    chosen[id]=URL.createObjectURL(file)
    load()
  }
  for(const b of mount.querySelectorAll('[data-file]'))b.onclick=()=>{
    if(p2===(b.dataset.file==='p2')){
      if(ready)pick.click()
      return
    }
    p2=!p2;load();refresh()
  }
  function toggle(){
    active=!active
    document.body.classList.toggle('comparing',active)
    button.setAttribute('aria-pressed',String(active))
    button.textContent=active?'收起对照':'视频对照'
    mount.hidden=!active
    if(active)load()
    else{
      mixFrame(false)
      ready=false
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    refresh()
  }
  button.onclick=toggle
  p2=flags.get('compare')==='p2'
  if(p2||flags.get('compare')==='1')toggle()
  return {sync,toggle,sourceFrame,place,switchLens,resetLens,switchOverlay}
}
