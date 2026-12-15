import GUI from 'lil-gui'
import fixed from '../data/faxiang_params.json'
import {createStage} from '../render/stage.js'
import {manifestation,manifestationState} from '../characters/manifestation.js'
import {useLens,shotAt,toFrame,fromFrame,END,shots} from '../scene/lenses.js'
import {clamp} from '../scene/math.js'

const $=q=>document.querySelector(q)
const canvas=$('#world'), timeline=$('input[type=range]'), hud=$('.hud'),panel=$('#panel')
const modes={beauty:'能量体',plain:'无流纹',ink:'黑剪影'}
const params=structuredClone(fixed)
const flags=new URLSearchParams(location.search)
const qa=flags.has('qa')&&import.meta.env.DEV
let stage,fx,t=10.44,paused=true,mode='beauty',last,dirty=true
let offsets={yaw:0,pitch:0,zoom:1}
const reset=()=>{offsets={yaw:0,pitch:0,zoom:1};dirty=true}
const fmt=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+(n%60).toFixed(2).padStart(5,'0')
function sync(){
  stage.sync();fx.sync()
  dirty=true
}
function draw(){
  const a=manifestationState(t)
  stage.s.uClock.value=stage.s.uFlowTime.value=t+192.56
  const shot=useLens(stage.camera,t,params,offsets)
  fx.update(a)
  fx.render(mode,a)
  if(!hud.hidden){
    timeline.value=t
    timeline.style.setProperty('--p',(100*t/END)+'%')
    $('#id').textContent=shot.id
    $('#take').textContent=shot.name
    $('#source').textContent='原片 '+fmt((18487+25*t)/25)
    $('#clock').textContent=fmt(t)
    $('#mode').textContent=modes[mode]
    $('#play').classList.toggle('playing',!paused)
    $('#play').setAttribute('aria-label',paused?'播放':'暂停')
    for(const tick of $('#marks').children)tick.classList.toggle('hot',tick.dataset.id===shot.id)
  }
  dirty=false
}
function tick(now){
  if(last===undefined)last=now
  if(!paused){
    t=Math.min(END,t+Math.min(.1,(now-last)*.001))
    if(t>=END)paused=true
    dirty=true
  }
  last=now
  if(dirty)draw()
  requestAnimationFrame(tick)
}
function buildGui(){
  const labels={body:'法相 · 肤色与衣袍',corona:'背光 · 光轮与虹弧',emanation:'灵息 · 流光与微尘',atmosphere:'云海 · 大气透视',lens:'镜头 · 曝光与辉光'}
  const names={faceShade:'面部散射',browLight:'眉骨反光',faceDust:'面部晶尘',evaporation:'表面逸光',cluster:'雾粒尺度',cloudLight:'波面散射',filigree:'金线与金扣',hairContrast:'发丝反差',crossLight:'衣褶反光',falloff:'袍袖渐透',scatterDust:'晶尘闪烁',core:'内层青',flesh:'肌肤',depth:'交领深色',edge:'边缘光',hair:'发色',gilt:'金饰',eye:'眼光',opacity:'内层不透明度',skinOpacity:'掌面不透明度',hairLight:'发丝亮度',giltLight:'金边亮度',fresnel:'菲涅耳强度',fresnelPower:'边光锐度',formLight:'体面受光',scattering:'大气散射',flow:'疏流',flowScale:'流光频率',flowSpeed:'流光速度',dust:'表面尘',hemLow:'下摆消散起点',hemHigh:'下摆消散终点',breathe:'呼吸幅度',eyeLight:'开眼亮度',rim:'轮缘',heart:'轮心',sun:'日光',radius:'半径',offset:'背后距离',height:'中心高度',strength:'强度',width:'主轮缘宽',aura:'雾光',rays:'光束',spectrum:'虹彩',heat:'暖色亮度',spark:'明点色',streak:'丝带色',highlight:'高光色',amount:'微尘强度',size:'微尘大小',drift:'飘散速度',mist:'逸散雾',ribbons:'细流',surge:'气浪',release:'回流',shadow:'暗云',fire:'云隙',haze:'天色',aerial:'山雾',foreground:'过身薄云',sea:'云海浓度',rifts:'云隙反差',bloom:'辉光量',spread:'扩散宽度',threshold:'辉光阈值',exposure:'曝光',grain:'胶片颗粒',vignette:'暗角',shake:'显形震动',shafts:'体积光'}
  const gui=new GUI({container:panel,autoPlace:false,title:'法相天地 · 参数'})
  const limits={fresnelPower:9,flowScale:18,eyeLight:10,grain:.17,width:.18,opacity:1,skinOpacity:1,scattering:1,breathe:.4,threshold:3,exposure:2.7,radius:2.4,hemLow:.27,hemHigh:1.1}
  for(const [key,group] of Object.entries(params)){
    const fd=gui.addFolder(labels[key])
    for(const [field,v] of Object.entries(group)){
      const ctrl=typeof v==='string'?fd.addColor(group,field):fd.add(group,field,field==='hemLow'?-.62:0,limits[field]??3,.001)
      ctrl.name(names[field]||field).onChange(sync)
    }
    if(key!=='body')fd.close()
  }
  $('#save').onclick=()=>{
    const a=document.createElement('a')
    a.href=URL.createObjectURL(new Blob([JSON.stringify(params,null,2)+'\n'],{type:'application/json'}))
    a.download='faxiang_params.json';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),500)
  }
  $('#defaults').onclick=()=>{gui.reset();sync()}
  $('#close').onclick=()=>panel.hidden=true
  $('#tune').onclick=()=>panel.hidden=!panel.hidden
}
function setTime(n){t=clamp(n,0,END);dirty=true}
function bind(){
  for(const sh of shots){
    const tick=document.createElement('button')
    tick.dataset.id=sh.id;tick.tabIndex=-1
    tick.style.left=fromFrame(sh.keys[0][0])/END*100+'%'
    tick.setAttribute('aria-hidden','true')
    $('#marks').append(tick)
  }
  $('#play').onclick=()=>{if(t>=END)t=0;paused=!paused;dirty=true}
  $('#mode').onclick=()=>{mode=({beauty:'plain',plain:'ink',ink:'beauty'})[mode];dirty=true}
  $('#reset').onclick=reset
  timeline.oninput=()=>setTime(Number(timeline.value))
  addEventListener('keydown',e=>{
    if(e.target.closest('#panel') || e.metaKey || e.ctrlKey || e.altKey)return
    switch(e.code){
      case 'Space':$('#play').click();break
      case 'KeyH':hud.hidden=!hud.hidden;panel.hidden=true;break
      case 'KeyR':reset();break
      case 'KeyV':$('#mode').click();break
      case 'KeyG':$('#tune').click();break
      case 'ArrowRight':case 'ArrowLeft':{
        const dir=e.code==='ArrowRight'?1:-1
        const index=shots.indexOf(shotAt(t))
        if(e.shiftKey)setTime(t+dir/25)
        else {setTime(fromFrame(shots[clamp(index+dir,0,shots.length-1)].mark));reset()}
        break
      }
      default:return
    }
    e.preventDefault();dirty=true
  })
  canvas.onpointerdown=e=>canvas.setPointerCapture(e.pointerId)
  canvas.onpointermove=e=>{
    if(!canvas.hasPointerCapture(e.pointerId))return
    offsets.yaw-=e.movementX*.24;offsets.pitch=clamp(offsets.pitch+e.movementY*.21,-76,76);dirty=true
  }
  canvas.ondblclick=reset
  canvas.onwheel=e=>{e.preventDefault();offsets.zoom=clamp(offsets.zoom*Math.exp(e.deltaY*.0014),.38,2.7);dirty=true}
  addEventListener('resize',()=>{stage.resize();dirty=true})
  document.addEventListener('visibilitychange',()=>{last=undefined})
}
async function start(){
  stage=createStage(canvas,params)
  fx=await manifestation(stage,params)
  buildGui()
  bind()
  hud.hidden=qa
  if(flags.has('frame'))setTime(fromFrame(Number(flags.get('frame'))))
  sync()
  draw()
  $('#loading').remove()
  if(qa){
    window.__lab={stage,fx,params,sync,draw,shots,
      set(n,view='beauty',pose={}){
        paused=true;mode=view;reset()
        Object.assign(offsets,pose)
        setTime(n);draw()
        const info=stage.renderer.info.render
        return {time:t,shot:shotAt(t).id,dimensions:stage.dimensions(),calls:info.calls,triangles:info.triangles,stats:stage.valley.stats}
      },
      frame(n,...args){return this.set(fromFrame(n),...args)}}
  } else requestAnimationFrame(tick)
}
start().catch(err=>{console.error(err);$('#loading').textContent='初始化失败　'+err.message})
