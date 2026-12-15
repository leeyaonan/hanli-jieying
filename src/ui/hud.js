import {score} from '../timeline/score.js'
import {clamp,pulse} from '../scene/math.js'

const notes='<path d="M9 17.5V5.8L20 3.3v11.9M9 9.4l11-2.5"/><g fill="currentColor" stroke="none"><ellipse cx="6.4" cy="17.9" rx="3.45" ry="2.72"/><ellipse cx="17.4" cy="15.5" rx="3.45" ry="2.72"/></g>'
const icons={
  notes,notesOff:notes+'<path d="M3 3l18 18" stroke="#10221e" stroke-width="4"/><path d="M3 3l18 18"/>',
  sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9q3 3 0 6M19 6q5 6 0 12"/>',
  muted:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l5 6m0-6-5 6"/>',
  play:'<path fill="currentColor" stroke="none" d="M6 3.7v16.6L20 12z"/>',
  hold:'<path stroke-width="3.2" d="M8.1 4.6v14.8m7.8-14.8v14.8"/>',
  again:'<path d="M4.3 10a8 8 0 1 1 .85 6M4.3 4.1V10H10"/>',
  help:'<rect x="2" y="5.3" width="20" height="13.4" rx="2"/><path d="M6 9h.7M10 9h.7M14 9h.7M18 9h.1M6 12h.7M10 12h.7M14 12h.7M18 12h.1M8.7 15.3h6.6"/>',
  view:'<path d="M4 5.5V3h4M16 3h4v4M20 17v4h-4M8 21H4v-4"/><path d="M2.5 12Q12 .6 21.5 12 12 23.4 2.5 12Z"/><circle cx="12" cy="12" r="2.75"/>',
  chevron:'<path d="m5 15 7-7 7 7"/>',
  close:'<path d="m6 6 12 12M6 18 18 6"/>',
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+icons[name]+'</svg>'
export const views=['','慕沛灵','环绕','近景','远景','导演']
export const qualities=['低','中','高']
const chapterIds='壹贰叁肆伍'
const pad=x=>String(x).padStart(2,'0')
export function clock(t){
  return pad(Math.floor(t/60))+':'+pad(Math.floor(t%60))
}
function button(parent,name,action){
  const node=document.createElement('button')
  node.type='button'
  node.textContent=name
  node.addEventListener('click',action)
  parent.append(node)
  return node
}
function setCaption(el,line){
  el.className=line?.placement==='postscript'?'postscript':line?.type==='心声'?'thought':''
  el.style.removeProperty('opacity')
  el.textContent=line?line.type==='心声'?line.text:line.speaker+'：'+line.text:''
}
export function hud(main,actions){
  const $=selector=>main.querySelector(selector)
  const bar=$('#hud'),dialog=$('#keys'),hint=$('#hint')
  const title=$('.chapter-name'),num=$('.chapter-id')
  const elapsed=$('.elapsed'),sub=$('#subtitle'),present=$('#preview')
  const range=$('#seek'),cc=$('#cc'),speed=$('#rate')
  const mute=$('#mute'),music=$('#music'),quality=$('#quality')
  const pause=$('#pause'),select=$('#camera-select'),choices=$('#choices')
  const tabs=[],track=$('.tick-marks')
  let hintTimer,holding=false,prevMute,prevMusic,prevQuality
  let prevStage,prevView,prevClock,prevStatus,prevRate,prevLine,prevCaptions
  $('#help').innerHTML=icon('help')
  $('#close-keys').innerHTML=icon('close')
  $('.total').textContent=clock(score.duration)
  range.max=score.duration
  const mark=t=>t/score.duration*100+'%'
  for(const stage of score.stages.slice(1)) {
    const b=document.createElement('b')
    b.style.left=mark(stage.start)
    track.append(b)
  }
  const end=score.byKey.get('afterword')
  const marker=document.createElement('b')
  marker.style.left=mark(end.start);track.append(marker)
  const words=$('#epigraph')
  let awakeUntil=0,lastPlate
  function wake(e){
    if(e.type==='pointermove'&&document.pointerLockElement)return
    awakeUntil=performance.now()+1860
    main.removeAttribute('data-quiet')
  }
  for(const event of ['pointermove','pointerdown','keydown'])main.addEventListener(event,wake)
  const fx=score.byKey.get('S125')
  const star=document.createElement('b')
  star.className='major';star.style.left=mark(fx.start);track.append(star)
  for(const {name,start} of [...score.stages.slice(0,4),{name:'法相显形',start:fx.start},score.stages[4]]){
    button($('.jump'),name,()=>{actions.jump(start);dialog.close()})
  }
  function menu(on){
    select.setAttribute('aria-expanded',String(on))
    choices.hidden=!on
  }
  for(let i=1;i<views.length;i++){
    const tab=button(choices,views[i],()=>{menu(false);actions.choose(i);select.focus({preventScroll:true})})
    const n=document.createElement('i');n.textContent=i
    tab.prepend(n)
    tab.setAttribute('aria-keyshortcuts',i)
    tabs[i]=tab
  }
  function say(text,ms=1620){
    clearTimeout(hintTimer)
    hint.textContent=text
    hint.classList.toggle('on',!!text)
    hintTimer=setTimeout(()=>hint.classList.remove('on'),ms)
  }
  function help(){
    menu(false)
    if(dialog.open){dialog.close();return}
    actions.panel(true)
    dialog.showModal()
  }
  dialog.addEventListener('close',()=>actions.panel(false))
  $('#close-keys').addEventListener('click',()=>dialog.close())
  dialog.addEventListener('click',e=>{
    const r=dialog.getBoundingClientRect()
    if(e.target===dialog&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))dialog.close()
  })
  pause.addEventListener('click',actions.toggle)
  speed.addEventListener('click',()=>actions.rate(1,true))
  cc.addEventListener('click',actions.captions)
  mute.addEventListener('click',actions.mute)
  music.addEventListener('click',actions.music)
  quality.addEventListener('click',actions.quality)
  $('#help').addEventListener('click',help)
  select.addEventListener('click',()=>menu(choices.hidden))
  document.addEventListener('pointerdown',e=>{if(!e.target.closest('.cameras'))menu(false)})
  function preview(pct){
    const value=clamp(pct,0,1)*score.duration
    const near=score.marks.findLast(m=>m.time<=value)
    const span=(range.getBoundingClientRect().width||1)
    const edge=Math.min(.43,78/span)
    present.style.left=100*clamp(pct,edge,1-edge)+'%'
    present.textContent=clock(value)+'　'+(near?.label||score.at(value).stage.name)
    present.hidden=false
  }
  function hover(e){
    const r=range.getBoundingClientRect()
    preview((e.clientX-r.left)/r.width)
  }
  range.addEventListener('pointermove',hover)
  range.addEventListener('pointerleave',()=>{if(!holding)present.hidden=true})
  range.addEventListener('pointerdown',e=>{
    if(e.button!==0)return
    holding=true
    range.setPointerCapture(e.pointerId)
    actions.scrub(true)
    hover(e)
  })
  function release(){
    if(!holding)return
    holding=false;present.hidden=true
    actions.scrub(false)
    range.blur()
  }
  for(const event of ['pointercancel','pointerup','lostpointercapture'])range.addEventListener(event,release)
  addEventListener('blur',release)
  range.addEventListener('input',()=>{
    preview(range.valueAsNumber/score.duration)
    actions.jump(range.valueAsNumber)
  })
  range.addEventListener('blur',()=>{present.hidden=true})
  range.addEventListener('keydown',e=>{
    const jump={ArrowLeft:-1,ArrowRight:1,ArrowDown:-5,ArrowUp:5}[e.code]
    if(!jump)return
    e.preventDefault()
    const time=clamp(range.valueAsNumber+jump*(e.shiftKey?.04:1.),0,score.duration)
    actions.jump(time)
    preview(time/score.duration)
  })
  function paint(player,{view,rate,paused,captions,muted,detail,musicOn,width,height}){
    const {stage,time}=player.track
    const quiet=time>=end.start-.94&&(time>=score.duration||!paused)&&!dialog.open&&
      !holding&&choices.hidden&&performance.now()>awakeUntil&&!bar.querySelector(':focus-visible')
    main.toggleAttribute('data-quiet',quiet)
    if(lastPlate!==player.epigraph){
      lastPlate=player.epigraph
      words.textContent=lastPlate?.join('，')??''
    }
    const visible=captions?player.line:null
    if(visible!==prevLine){
      setCaption(sub,visible);prevLine=visible
    }
    if(visible?.placement==='postscript'){
      const {start,end}=visible
      sub.style.opacity=.953*pulse(start,start+.58,end-.86,end,player.t)
    }
    if(stage!==prevStage) {
      num.textContent=chapterIds[stage.index]
      title.textContent=stage.name
      prevStage=stage
    }
    if(prevView!==view) {
      select.innerHTML=icon('view')+'<span>'+views[view]+'</span>'+icon('chevron')
      for(let k=1;k<tabs.length;k++)tabs[k].setAttribute('aria-pressed',String(k===view))
      prevView=view
      menu(false)
    }
    const name=clock(time)
    if(name!==prevClock){
      elapsed.textContent=name
      range.setAttribute('aria-valuetext',stage.name+' '+name)
      prevClock=name
    }
    if(prevRate!==rate){speed.textContent=rate+'×';speed.title='播放速度  ·  [ ]';prevRate=rate}
    if(!holding)range.value=time
    const pct=mark(time)
    bar.style.setProperty('--progress',pct)
    const status=time>=score.duration?'again':paused?'play':'hold'
    if(status!==prevStatus){
      pause.innerHTML=icon(status)
      pause.title={again:'从头播放',play:'继续',hold:'暂停'}[status]+'  ·  空格'
      pause.setAttribute('aria-label',pause.title)
      prevStatus=status
    }
    if(prevMusic!==musicOn){
      music.title=(musicOn?'关闭':'开启')+'配乐和歌曲  ·  B'
      music.innerHTML=icon(musicOn?'notes':'notesOff')
      music.setAttribute('aria-pressed',String(musicOn))
      prevMusic=musicOn
    }
    if(prevMute!==muted){
      mute.title=(muted?'恢复声音':'静音')+'  ·  M'
      mute.innerHTML=icon(muted?'muted':'sound')
      mute.setAttribute('aria-pressed',String(muted))
      prevMute=muted
    }
    const sizeKey=width+' × '+height
    if(detail!==prevQuality||quality.dataset.size!==sizeKey){
      quality.dataset.size=sizeKey
      const label=qualities[detail]+'画质'
      quality.dataset.detail=detail
      quality.querySelector('span').textContent=label
      quality.title=label+'　·　'+sizeKey+'　·　Q 切换至'+qualities[(detail+2)%3]+'画质'
      quality.setAttribute('aria-label',quality.title)
      prevQuality=detail
    }
    if(captions!==prevCaptions){
      cc.setAttribute('aria-pressed',String(captions))
      cc.title=(captions?'关闭':'开启')+'字幕  ·  T'
      prevCaptions=captions
    }
    bar.hidden=false
  }
  return {paint,say,menu,help,get dialog(){return dialog.open}}
}
