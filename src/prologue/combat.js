import {forward,right,heading,distance,angle,ease,lerp,clamp,turn,exit,exitRadius,stepIn,v} from './arena.js'
import {turns,fullWind,idle,ready,mix} from './poses.js'
import {reveal,walkIn,callAt,entrance} from './approach.js'
import {encounter} from './encounter.js'

const epsilon=1e-7
// Frame the cloud seal ahead on the right, halfway between the W and W+D paths.
// Both pass beside it during the thoughts. Keep the cover's original angle.
const outlookOffset=Math.PI/8
const portraitArc=2.523-outlookOffset
const powerAt=held=>held>=fullWind-epsilon?1:clamp(held/fullWind)
export const maxRange=1.82
const up=v(0,1)
// Nearest separation of two moving points. Both endpoints come from the
// actual animated bones/vertices, with substeps surrounding the contact.
function swept(a,b,x,y){
  const start=a.clone().sub(x),delta=b.clone().sub(y).sub(start)
  const u=clamp(-delta.dot(start)/Math.max(1e-10,delta.lengthSq()))
  return start.addScaledVector(delta,u).length()
}

export function combat(m,f,court,notify){
  const game={m,f,elapsed:0,reveal:1,arriving:false,exploring:false,lane:null,freeze:0,hits:0,aim:m.yaw,charge:0}
  game.outlook=heading(m.p,exit)+outlookOffset
  const story=encounter(game)
  const input={x:0,z:0}
  const trail=[]
  const emit=e=>notify({time:game.elapsed,yaw:m.yaw,...e})
  let approachStep=0,queue=null,stepSound=0,run=0
  function reset(){
    story.reset()
    m.reset()
    f.reset()
    Object.assign(game,{cover:false,elapsed:0,reveal:1,arriving:false,exploring:false,lane:null,freeze:0,hits:0,aim:m.yaw,charge:0})
    trail.length=0
    queue=null
    stepSound=run=input.x=input.z=0
  }
  function greet(){
    game.reveal=0
    game.arriving=true
    game.lane=null
    approachStep=0
    game.aim=game.outlook
    m.yaw=game.outlook+portraitArc
    m.portrait=1
    m.pose()
    story.begin()
    f.approach(0)
    f.pose()
  }
  function introduction(){
    game.reveal=clamp(game.elapsed/reveal)
    game.exploring=game.reveal===1&&game.elapsed<callAt
    if(game.reveal<1)m.yaw=game.outlook+portraitArc*(1-ease(.01,.77,game.reveal))
    if(game.elapsed<callAt)return
    // The footpath starts from her current position, even with W held
    // since the title. Only the short turn and five steps take control.
    if(!game.lane){
      const lane=entrance(court,m.p,game.aim,Math.PI-game.outlook)
      game.lane={...lane,from:game.aim,body:m.yaw}
    }
    const lane=game.lane,u=clamp((game.elapsed-callAt)/walkIn)
    lane.pan=ease(.103,.849,u)
    game.aim=turn(lane.from,lane.yaw,lane.pan)
    m.yaw=turn(lane.body,lane.yaw,ease(.133,.87,u))
    f.approach(u,lane)
    const foot=Math.floor(u*5+.1)
    if(foot>approachStep)emit({type:'step',at:f.p.clone(),visitor:true})
    approachStep=foot
    if(u<1)return
    game.arriving=false
    f.pose()
    // Keep one buffered slap, including an early right-button release.
    if(queue)execute(queue)
  }
  function cancel(){
    input.x=input.z=0
    queue=null
    if(m.action?.kind==='wind'){
      m.action=null
      trail.length=0
    }
    game.charge=0
  }
  function setAxes(x,z){
    input.x=x;input.z=z
  }
  function facing(){
    const d=distance(m.p,f.p),yaw=heading(m.p,f.p)
    const cone=1.225-.39*ease(1.02,maxRange,d)
    const standing=f.kind!=='fly'&&(f.kind!=='rise'||f.t>1.647)
    const focus=standing&&d<=maxRange&&Math.abs(angle(yaw-game.aim))<=cone&&court.clear(m.p,f.p,.067)
    return {d,focus,yaw:focus?yaw:game.aim}
  }
  function execute(cmd){
    const aim=facing()
    if(m.action)m.pose()
    const from=m.action?m.lastPose:mix(idle,ready,m.guard)
    const common={from,t:0,initial:m.yaw,facing:aim.yaw,focus:aim.focus}
    queue=null
    const right=cmd.kind==='charge'
    if(right&&cmd.up===undefined){
      m.action={...common,kind:'wind',down:cmd.down,cycle:-1}
      return
    }
    // Every release is one physical swing. Holding can add weight and
    // distance to a hit, never range to the hand itself.
    const releasePose=m.action?.kind==='wind'?m.r.remember():null
    const power=right?powerAt(cmd.up-cmd.down):0
    game.charge=0
    const step=aim.focus?Math.max(0,aim.d-stepIn):0
    const touch=(right?.154+.028*power:.146)+.062*ease(.16,1.06,step)
    const stop=.061+.052*power
    const end=touch+.298+.132*power
    m.action={...common,kind:'slap',right,power,touch,stop,end,step,stride:0,releasePose}
    if(aim.focus&&f.kind==='return'){f.kind='idle';f.t=0}
  }
  function press(key){
    const a=m.action
    if(key==='release'){
      if(queue?.kind==='charge'&&queue.up===undefined)queue.up=game.elapsed
      else if(a?.kind==='wind')execute({kind:'charge',down:a.down,up:game.elapsed})
      return
    }
    if(key!=='light'&&key!=='charge')return
    if(a?.kind==='wind'||queue?.kind==='charge')return
    const cmd={kind:key,down:game.elapsed}
    if(game.arriving)queue=cmd
    else if(!a||a.t>=a.touch+.119&&!game.freeze)execute(cmd)
    else queue=cmd
  }
  function lineUp(a,dt){
    if(a.kind==='wind'){
      const aim=facing()
      a.focus=aim.focus
      a.facing=aim.yaw
      m.yaw=turn(m.yaw,a.facing,1-Math.exp(-dt*21))
      return
    }
    m.yaw=turn(a.initial,a.facing,ease(0,a.touch*.74,a.t))
    f.interrupt=a.focus&&!a.checked?ease(0,a.touch*.81,a.t):0
    if(a.step>0&&a.t<=a.touch){
      const dir=forward(a.facing),u=ease(.003,a.touch*.868,a.t)
      const n=Math.min(Math.max(0,distance(m.p,f.p)-stepIn),a.step*(u-a.stride))
      if(n>.000001){
        const free=court.reach(m.p,dir,n,.285)
        const dest=m.p.clone().addScaledVector(dir,free)
        if(court.clear(dest,f.p,.046))m.p.copy(dest)
        if(a.step>.23&&!a.stepped&&u>.58){
          a.stepped=true
          emit({type:'plant',at:m.p.clone(),dir})
        }
      }
      a.stride=u
    }
  }
  function sample(a){
    f.pose()
    // Calibrate the wrist from the cheek, then cap the adjustment so a
    // distant or grounded target can never stretch Mu's arm.
    const face=f.cheekHit(),head=f.r.point('Head')
    if(a.focus&&a.t<=a.touch+epsilon){
      const offset=face.clone().sub(m.p).applyAxisAngle(up,-m.yaw)
      a.fit=offset.sub(v(-.045,1.605,.708)).clamp(v(-.052,-.1,-.091),v(.074,.048,.024))
    }
    m.pose()
    const hand=m.hand()
    if(!a.checked&&a.t+epsilon>=a.touch){
      a.checked=true
      const last=a.prev||{hand,face,head}
      const gap=swept(last.hand,hand,last.face,face)
      const side=swept(last.hand,hand,last.head,head)
      const aligned=Math.abs(angle(heading(m.p,f.p)-m.yaw))<.55
      const open=court.clear(m.p,hand,.045)&&court.clear(m.p,f.p,.067)
      if(a.focus&&aligned&&open&&(gap<.073||side<.155)){
        a.hit=true
        game.hits++
        game.freeze=a.stop
        const at=gap<.073?face:hand
        f.hit(m.yaw,a.power,m.p,game.hits)
        story.impact(f.kind==='fly')
        emit({type:'hit',kind:'slap',at,power:a.power,right:a.right,gap})
      }else{
        game.chain=0
        emit({type:'miss',at:hand,down:f.kind==='fly'||f.kind==='rise',distance:distance(m.p,f.p)})
      }
    }
    a.prev={hand,face,head}
  }
  // Sample at simulation rate so 30 Hz and 120 Hz draw the same path.
  function trace(a,power){
    const t=game.elapsed,last=trail.at(-1)
    if(last&&t-last.t<.0078&&!game.freeze)return
    m.pose()
    const root=m.r.point('Hand_R'),tip=m.r.point('Middle3_R')
    trail.push({t,root,tip,wind:a.kind==='wind',power})
    if(trail.length>32)trail.shift()
  }
  function attack(a,dt){
    a.t+=dt
    lineUp(a,dt)
    if(a.kind==='wind'){
      const count=turns(a.t)
      game.charge=powerAt(game.elapsed-a.down)
      const cycle=Math.floor(count-.249)
      if(cycle>a.cycle){
        a.cycle=cycle
        emit({type:'wind',at:m.p.clone(),power:game.charge})
      }
      trace(a,game.charge)
      if(!a.charged&&game.charge>=1){
        a.charged=true
        emit({type:'full',at:m.p.clone()})
      }
      return
    }
    if(!a.swung&&a.t+epsilon>=a.touch-.09){
      a.swung=true
      emit({type:'swing',at:m.p.clone(),power:a.power})
    }
    if(!a.checked&&a.t+epsilon>=a.touch-.036)sample(a)
    if(a.t>=a.touch-.087&&a.t<=a.touch+.103)trace(a,a.power)
    if(queue&&a.t+epsilon>=a.touch+.119)execute(queue)
    else if(a.t+epsilon>=a.end)m.action=null
  }
  function tick(dt){
    game.elapsed+=dt
    m.windClock+=dt
    if(game.cover){
      game.aim=game.outlook
      m.yaw=game.outlook+portraitArc
    }
    m.portrait=game.cover?1:1-ease(.23,.85,game.reveal)
    // Her hands come up for a swing and settle again after the last
    // follow-through. The other actor's proximity never raises a guard.
    m.guard=lerp(m.guard,m.action?1:0,1-Math.exp(-dt*(m.action?14:6.8)))
    if(game.arriving)introduction()
    story.tick()
    if(game.freeze>epsilon){
      game.freeze=game.freeze-dt<=epsilon?0:game.freeze-dt
      return
    }
    const a=m.action
    const free=!game.arriving||game.exploring
    const move=free&&!!(input.x||input.z)&&(!a||a.kind==='wind'||a.t>=a.touch+.153)
    run=move?run+dt:0
    const speed=game.exploring?1.25:lerp(1.36,3.27,ease(.014,.29,run))
    const amount=move?speed*dt*(a?.kind==='wind'?.6:1):0
    if(move&&a?.kind==='slap'&&!queue)m.action=null
    if(!m.action&&free&&!game.cover){
      const desired=move?game.aim-Math.atan2(input.x,input.z):game.aim
      m.yaw=turn(m.yaw,desired,1-Math.exp(-dt*18))
    }
    m.walking=lerp(m.walking,move?1:0,1-Math.exp(-dt*(a?48:18)))
    if(m.walking<.001)m.walking=0
    m.clock+=dt
    if(!game.arriving)f.tick(dt,m.p)
    if(amount){
      const dir=forward(game.aim).multiplyScalar(input.z).addScaledVector(right(game.aim),input.x).normalize()
      const p=m.p.clone()
      court.slide(m.p,dir.multiplyScalar(amount),.285,game.exploring?[]:f.obstacles())
      const d=distance(p,m.p)
      m.stride+=d/.697*.6
      stepSound+=d
      if(stepSound>=.697){stepSound-=.697;emit({type:'step',at:m.p.clone()})}
    }else if(f.kind==='rise')court.slide(m.p,v(),.285,f.obstacles())
    if(m.action)attack(m.action,dt)
  }
  function advance(dt){
    while(dt>epsilon){
      const a=m.action
      let h=Math.min(dt,1/120)
      if(game.arriving){
        for(const mark of [reveal,callAt,callAt+walkIn])if(mark>game.elapsed+epsilon)h=Math.min(h,mark-game.elapsed)
      }
      if(game.freeze>epsilon)h=Math.min(h,game.freeze)
      else if(a?.kind==='slap'){
        for(const mark of [a.touch-.036,a.touch,a.touch+.119,a.end]){
          if(mark>a.t+epsilon)h=Math.min(h,mark-a.t)
        }
      }
      tick(h)
      dt-=h
    }
    m.pose()
    f.pose()
  }
  function canLeave(){
    return story.complete()&&distance(m.p,exit)<=exitRadius+epsilon
  }
  return Object.assign(game,{court,input,trail,story,reset,greet,cancel,press,setAxes,advance,canLeave,facing})
}
