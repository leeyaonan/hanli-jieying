import timeline from '../data/timeline.json'
import {END,toFrame} from '../scene/lenses.js'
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
export function reference({flags,hud,refresh}){
  const mount=document.createElement('section')
  mount.id='reference'
  mount.hidden=true
  mount.innerHTML=`
    <video playsinline muted preload="metadata" aria-label="本地视频参考"></video>
    <div class="ref-controls">
      <button data-file="episode" title="按原片帧号定位">第 156 话</button>
      <button data-file="p2" title="按原项目剪辑时长估算位置">UP 主 P2</button>
      <span class="ref-time"></span>
    </div>
    <div class="ref-status" hidden role="status"></div>
    <button class="choose-file" hidden>选择本地视频</button>
    <input type="file" accept="video/*" aria-label="本地对照视频" hidden>`
  const video=mount.querySelector('video'),pick=mount.querySelector('input')
  const status=mount.querySelector('.ref-status'),fileButton=mount.querySelector('.choose-file')
  const time=mount.querySelector('.ref-time')
  const label=document.createElement('span')
  label.className='ref-model'
  hud.append(label)
  document.body.insertBefore(mount,hud)
  const button=document.querySelector('#compare')
  button.hidden=false
  let active=false,p2=false,ready=false,blocked=false
  // URLs come only from files selected in this tab. A clean checkout
  // never probes the server or a neighbouring folder for video files.
  const chosen={}
  function sync(n,paused,enabled){
    if(!active)return
    const at=cue(n,p2,paused)
    const mark=at.display??at.time
    const m=Math.floor(mark/60),s=(Math.floor(mark*100+.0001)/100-m*60).toFixed(2)
    time.textContent=(p2?'约 ':'')+String(m).padStart(2,'0')+':'+s.padStart(5,'0')
    mount.classList.toggle('clean',hud.hidden)
    label.textContent=enabled?'实时 3D · 新版脸模':'实时 3D · 原版脸模'
    if(!ready)return
    if(paused&&!video.paused)video.pause()
    if(video.playbackRate!==at.rate)video.playbackRate=at.rate
    if((paused||!video.seeking)&&Math.abs(video.currentTime-at.time)>(paused?.002:.10))video.currentTime=at.time
    if(!paused&&video.paused&&!blocked){
      video.play().catch(e=>{if(e.name==='NotAllowedError')blocked=true})
    }
  }
  function load(){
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
  return {sync,toggle,sourceFrame}
}
