import {clamp,angle,distance,heading,exit,exitRadius,PI,ease} from './arena.js'
import {chainWindow} from './encounter.js'
import {icon,qualities} from '../ui/hud.js'
import './hud.css'

const help=[
  ['W A S D','移动'],['鼠标','转向或拖动环顾'],['左键','扇巴掌，点一次扇一下'],['右键','按住抡臂蓄力，松开扇出'],
  ['F','转向冯公子'],
  ['1 / 2 / 3','主观、跟随、环绕'],['滚轮','调节镜头距离'],['Tab','查看方位图'],['E','对话结束后在光圈内御毯离开'],
  ['Space','暂停或继续'],['Esc','释放鼠标或关闭面板'],['M / Q','声音、画质'],['H / R','隐藏界面、重来'],
]
const cloud='<svg viewBox="0 0 30 30" fill="none" stroke="#ffe3a0" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 18h14a4 4 0 1 0-4-4c0 1 1 2 2.2 2M6 14a5 5 0 0 1 5-4 7 7 0 0 1 13.2 2 5 5 0 0 1-1 10H10M16 25h5"/></svg>'
const names=['','主观','跟随','环绕']
const bearings=['前方','右前方','右侧','右后方','后方','左后方','左侧','左前方']
const shake=['关闭','轻微','标准']
export function prologueHud(main,game,camera,actions){
  const root=document.createElement('section')
  root.id='plaza'
  root.hidden=true
  root.innerHTML=`
    <div class="p-top">
      <div class="p-title"><i>序</i><span>落云宗</span><small>殿前广场</small></div>
      <div class="p-tools">
        <button data-cmd="camera" aria-label="切换视角">${icon('view')} <span></span></button>
        <button data-cmd="mute" aria-label="切换声音"></button>
        <button data-cmd="pause" aria-label="暂停">${icon('hold')}</button>
        <button data-cmd="help" aria-label="操作说明">${icon('help')}<span>操作</span></button>
      </div>
    </div>
    <div class="p-bottom">
      <div class="p-hints"><span><b>W A S D</b>移动</span><span><b>左键</b>扇巴掌</span><span><b>按住右键</b>抡臂蓄力</span></div>
      <button class="p-guide" data-cmd="map" title="查看方位图">
        <i class="p-compass">${cloud}<b>冯</b><i></i></i>
        <span><strong>御毯处</strong><small></small></span><kbd>Tab</kbd>
      </button>
    </div>
    <div class="p-tutorial" role="status" hidden>
      <div><i></i><span>冯公子又来纠缠</span><i></i></div>
      <strong><kbd>左键</kbd><span>扇他一巴掌</span></strong>
    </div>
    <div class="p-speech" hidden>
      <span></span><strong></strong>
    </div>
    <div class="p-chain" hidden aria-hidden="true">
      <svg viewBox="0 0 256 120" preserveAspectRatio="none">
        <path fill="#521111" d="M12 90 81 59 58 63 180 30 148 43 248 21 213 35 230 33 192 51 216 47 156 68 195 60 68 94 77 87 21 105 42 92Z"/>
        <path fill="#b44121" d="m29 97 36-23-12 2 34-13 50-8 87-26-43 22 14-2-71 23 15-1-59 17 5-5Z"/>
        <path fill="#ffcf80" d="m13 109 61-25 60-14 92-20-67 19-21 3-3 3-44 10 5-3-33 9Z"/>
        <path fill="#f6975e" d="m58 103 44-17 57-13-33 11-38 8ZM157 80l51-17-14 8Z"/>
      </svg>
      <b></b><em></em>
    </div>
    <div class="p-route" hidden><i></i>进入云纹光圈，按 E 御毯离开</div>
    <div class="p-notice" role="status"></div>
    <button class="p-exit" data-cmd="leave" hidden><kbd>E</kbd>御毯离开</button>
    <div class="p-halo" hidden><span>松开右键扇出</span><i></i></div>
    <div class="p-veil"></div>
    <dialog aria-label="序章选项">
      <button class="p-close" aria-label="关闭" data-cmd="close">${icon('close')}</button>
      <div class="p-heading">落云宗　·　互动序章</div>
      <div class="p-help" hidden>
        <h2>操作说明</h2>
        <div class="p-keys">${help.map(([k,t])=>'<div><kbd>'+k+'</kbd><span>'+t+'</span></div>').join('')}</div>
        <p>至少扇中冯公子一掌。等两人说完，进入云纹光圈，按 E 或点击「御毯离开」。</p>
      </div>
      <div class="p-map" hidden>
        <h2>殿前方位图</h2>
        <svg viewBox="-45 -41 90 83" aria-label="广场平面图" role="img">
          <defs>
            <pattern id="ripples" width="5" height="3" patternUnits="userSpaceOnUse">
              <path d="M0 2 Q1.25 1 2.5 2 T5 2" fill="none" stroke="#88cabc" stroke-width=".14" opacity=".53"/>
            </pattern>
          </defs>
          <g fill="none" stroke="#b69965" stroke-width=".19">
            <circle r="36"/><circle r="34.9"/><circle r="30" opacity=".38"/>
            <circle r="14" fill="#175150"/><circle r="13.4" fill="url(#ripples)"/>
            ${Array.from({length:16},(_,i)=>'<path d="M0 -14 V-34.9" transform="rotate('+i*22.5+')" opacity=".23"/>').join('')}
            ${[0,37,144,181,230,270,316].map(a=>'<path transform="rotate('+a+')" d="M-9 -36L-7 -37H7L9 -36V-32H-9Z M-8 -35H8" fill="#5c4d36"/>').join('')}
          </g>
          <g fill="#d8c99d" font-size="2.8" text-anchor="middle">
            <text y="-38">北</text><text y="40">南</text><text x="-39" y="1">西</text><text x="39" y="1">东</text>
            <text y="1">莲　池</text><text y="-29">殿　廊</text>
          </g>
          <g transform="translate(${exit.x} ${exit.z})">
            <circle r="${exitRadius+.65}" fill="#c1964a" stroke="#ffe3ac" stroke-width=".35"/>
            <path d="M0 -2V-6H-6" fill="none" stroke="#f6c792" stroke-width=".23"/>
            <text x="-1" y="-7.35" fill="#ffe2af" font-size="3.3" text-anchor="end">御毯处</text>
          </g>
          <circle class="p-feng" r=".99" fill="#9ecffe" stroke="#162e43" stroke-width=".23"/>
          <g class="p-me"><circle r="1.4" fill="#c7ffea" stroke="#0a433d" stroke-width=".31"/><path d="M0 -3.4L-1.18 -1.5H1.18Z" fill="#fff8de"/></g>
        </svg>
        <div class="p-legend"><span>慕沛灵</span><span>冯公子</span><span>御毯处</span></div>
      </div>
      <div class="p-pause" hidden><h2>已暂停</h2><p>扇中冯公子后，等两人说完，进入云纹光圈，按 E 御毯离开。</p></div>
      <div class="p-settings">
        <button data-cmd="shake"></button><button data-cmd="quality"></button>
        <button data-cmd="restart">重来</button><button data-cmd="close">继续</button>
      </div>
    </dialog>`
  main.append(root)
  const $=s=>root.querySelector(s),modal=$('dialog')
  const prompt=$('.p-exit'),guide=$('.p-guide'),switchView=$('[data-cmd="camera"]')
  const direction=$('.p-compass i'),readout=$('.p-guide small'),notice=$('.p-notice')
  const parts=[$('.p-top'),$('.p-bottom')],locationName=$('.p-guide strong')
  const helpKey=$('.p-tutorial kbd'),helpText=$('.p-tutorial strong span')
  const guideFirst=$('.p-tutorial'),meter=$('.p-halo')
  const speech=$('.p-speech'),speaker=speech.querySelector('span'),subtitle=speech.querySelector('strong')
  const route=$('.p-route'),chain=$('.p-chain'),number=chain.querySelector('b'),label=chain.querySelector('em')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
  let lastCount=0
  let panel='',hidden=false,until=0,remindUntil=0
  root.addEventListener('click',e=>{
    const b=e.target.closest('button')
    if(b)actions.command(b.dataset.cmd)
    if(e.target===modal&&e.clientX>0){
      const rect=modal.getBoundingClientRect()
      if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)actions.command('close')
    }
  })
  modal.addEventListener('cancel',e=>{e.preventDefault();actions.command('close')})
  function settings(){
    const muted=actions.muted()
    $('[data-cmd="mute"]').innerHTML=icon(muted?'muted':'sound')
    $('[data-cmd="mute"]').title=muted?'开启声音 · M':'静音 · M'
    $('[data-cmd="quality"]').textContent='画质　'+qualities[actions.quality()]
    $('[data-cmd="shake"]').textContent='震动　'+shake[Math.round(2*camera.shake)]
    $('[data-cmd="camera"] span').textContent=names[camera.mode]
  }
  function menu(kind){
    panel=kind
    if(!kind){
      if(modal.open)modal.close()
      return
    }
    for(const key of ['help','map','pause'])$('.p-'+key).hidden=key!==kind
    if(kind==='map'){
      const {m,f}=game
      $('.p-me').setAttribute('transform','translate('+m.p.x+' '+m.p.z+') rotate('+(180-m.yaw*180/PI)+')')
      $('.p-feng').style.display=game.arriving&&!game.lane?'none':''
      $('.p-feng').setAttribute('cx',f.p.x)
      $('.p-feng').setAttribute('cy',f.p.z)
    }
    settings()
    if(!modal.open)modal.showModal()
  }
  function say(text,expires=Infinity){
    notice.textContent=text
    until=Math.min(game.elapsed+1.36,expires)
    notice.style.opacity=1
  }
  // E outside the circle recalls the existing route hint. It must vanish
  // on entry in the very same frame as the interaction appears.
  function remindRoute(){remindUntil=game.elapsed+2.5}
  function feedback(blocked,near){
    const {elapsed:t,thought,chain:n}=game,age=t-game.hitAt,cue=thought||game.speech
    if(n!==lastCount){
      lastCount=n
      number.textContent=String(n)
      label.textContent=n===1?'HIT':'HITS'
      chain.classList.toggle('long',n>99)
    }
    chain.hidden=blocked||!n
    if(!chain.hidden){
      const end=ease(chainWindow-.28,chainWindow,age)
      const punch=reduced?0:Math.exp(-age*17)*Math.cos(age*29)
      chain.style.transform='translateY('+(-.09*end-.045*punch)+'em) scale('+(1+.31*punch)+')'
      chain.style.opacity=1-end
    }
    speech.hidden=blocked||!cue
    if(!speech.hidden){
      const time=t-cue.start
      const words=cue.then&&time>=cue.split?cue.then:cue.text
      speech.classList.toggle('thought',!!thought)
      const name=cue.name||''
      if(speaker.textContent!==name)speaker.textContent=name
      if(subtitle.textContent!==words)subtitle.textContent=words
      speech.style.opacity=ease(0,thought?.24:.082,time)*(1-ease(cue.duration-(thought?.23:.151),cue.duration,time))
    }
    const settled=game.story.complete()&&age>1.5&&!game.m.action
    const readyAt=Math.max(game.routeAt,game.hitAt+1.5)
    guide.classList.toggle('active',settled)
    route.hidden=blocked||near||!settled||(t-readyAt>5.8&&t>=remindUntil)
    if(!route.hidden)route.style.opacity=ease(0,.21,t-readyAt)
  }
  function paint(leaving){
    if(root.hidden)return
    if(game.elapsed>=until)notice.style.opacity=0
    const blocked=hidden||!!panel||leaving>0
    const unlocked=game.story.complete()
    const needsHit=game.story.needsHit()
    const target=unlocked?exit:game.f.p
    const d=distance(game.m.p,target)
    const targetYaw=heading(game.m.p,target)
    const near=game.canLeave()
    const inReach=needsHit&&game.facing().focus
    // Give him the floor, but keep the player in control. Guide them
    // back to him if they wandered to the exit without hitting him.
    guideFirst.hidden=blocked||!needsHit||!!game.m.action
    if(!guideFirst.hidden){
      const turn=Math.abs(angle(game.aim-targetYaw))>.65
      const key=inReach?'左键':turn?'F':'W'
      const message=inReach?'扇他一巴掌':turn?'转向冯公子':'走近冯公子'
      if(helpKey.textContent!==key)helpKey.textContent=key
      if(helpText.textContent!==message)helpText.textContent=message
      const fade=reduced?1:ease(0,.24,game.elapsed-game.askAt)
      guideFirst.style.opacity=fade
      guideFirst.style.transform='translateX('+(fade-1)*14+'px)'
    }
    root.toggleAttribute('data-arriving',game.arriving)
    root.toggleAttribute('data-listening',!game.hits&&!needsHit)
    if(switchView.disabled!==game.arriving)switchView.disabled=game.arriving
    guide.hidden=!unlocked&&(!needsHit||inReach)
    if(!guide.hidden){
      guide.classList.toggle('tracking',!unlocked)
      const name=unlocked?'御毯处':'冯公子'
      if(locationName.textContent!==name)locationName.textContent=name
      const az=angle(camera.viewYaw()-targetYaw)
      direction.style.transform='rotate('+az+'rad)'
      guide.classList.toggle('near',near)
      const side=bearings[(Math.round(az*4/PI)+8)%8]
      const text=near?'已到达':(unlocked?side+' · ':'')+(d<10?d.toFixed(1):Math.round(d))+' 米'
      if(readout.textContent!==text)readout.textContent=text
    }
    prompt.hidden=blocked||!near
    feedback(blocked,near)
    const opacity=clamp(1-leaving*3)*clamp((game.reveal-.85)/.15)
    for(const p of parts)p.style.opacity=hidden?0:opacity
    $('.p-veil').style.opacity=clamp((leaving-.48)/.33)
    meter.hidden=!game.charge||hidden||!!panel
    if(!meter.hidden){
      meter.style.setProperty('--charge',game.charge)
      meter.classList.toggle('full',game.charge>=1)
    }
  }
  function show(){
    hidden=false
    until=remindUntil=0
    speech.hidden=chain.hidden=route.hidden=guideFirst.hidden=true
    guide.classList.remove('active')
    root.hidden=false
    root.removeAttribute('data-clean')
    main.setAttribute('data-plaza','')
    settings()
    paint(0)
  }
  function clean(){hidden=!hidden;root.toggleAttribute('data-clean',hidden)}
  function hide(){menu('');root.hidden=true;main.removeAttribute('data-plaza')}
  return {show,hide,paint,settings,say,remindRoute,menu,clean,get panel(){return panel}}
}
