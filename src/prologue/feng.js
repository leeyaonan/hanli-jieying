import {start,exit,stepIn,v,forward,heading,distance,angle,clamp,turn,ease,lerp,PI} from './arena.js'
import {rig} from './rig.js'
import {flinch} from './flinch.js'
import {approachPose,travel,recoil,offer} from './approach.js'
import {offerTiming} from './encounter.js'
import {pillCase} from './gift.js'

// Absolute frames of the six 30 fps v005 takes. The right hand catches
// his weight at F143. Keep the hand support and rise in the same take.
const first=[1,37,73,118,167,215]
const recovery=[[0,143],[.216,156],[.39,167],[.64,186],[.887,208],[1.09,224],[1.374,241],[1.75,262],[2.08,286]]
function gettingUp(t){
  for(let i=1;i<recovery.length;i++){
    const [a,x]=recovery[i-1],[b,y]=recovery[i]
    if(t<=b)return lerp(x,y,(t-a)/(b-a))
  }
  return 286
}
export function createFeng(asset,origin,court,emit){
  const r=rig(asset,origin),b=r.bones
  r.carrier.name='冯公子 · v005'
  const f={r,p:start.clone(),yaw:0,h:0,kind:'idle',t:0,frame:1,interrupt:0}
  const showCase=pillCase(r.carrier)
  let move=null,face,giftAtHit=0,leaving=false
  // Actual vertex on his left cheek. The back of his head is used only
  // if a player circles him before he can turn.
  const cheekHit=()=>r.vertex(616)
  function clip(frame){
    let i=0
    while(i<5&&frame>=first[i+1])i++
    r.sample(i,(frame-first[i])/30)
    f.frame=frame
  }
  function pose(){
    const {kind,t}=f
    if(kind==='fly'){
      const u=clamp(t/move.duration)
      clip(lerp(119,143,u**1.26))
      const lift=Math.sin(PI*u)
      b.LeftUpLeg.rotation.x-=.26*lift
      b.RightUpLeg.rotation.x+=.18*lift
      b.LeftLeg.rotation.x+=.31*lift
      b.RightLeg.rotation.x+=.14*lift
      b.LeftArm.rotation.z-=.17*lift
      b.RightArm.rotation.z+=.18*lift
    }else if(kind==='rise')clip(gettingUp(t))
    else{
      clip(1)
      if(kind==='idle'){
        b.Spine.rotation.x+=.011*Math.sin(t*2.6)
        b.Head.rotation.x+=.017*Math.cos(t*1.81)
        const s=f.speaking
        if(f.line==='greet'){
          const lean=ease(0,.44,s)*(1-ease(1.02,1.67,s))
          b.Spine1.rotation.x+=.047*lean
          b.Head.rotation.z+=.075*lean
          b.Head.rotation.x+=.042*lean*Math.sin(4.58*s)
        }
        if(f.offering){
          const glance=ease(0,.47,f.offering)*(1-ease(1.24,2.1,f.offering))
          b.Head.rotation.x+=.019*glance
          b.Neck.rotation.y-=.106*glance
          b.Spine1.rotation.x+=.051*glance
        }
        if(f.line==='father'){
          const lift=ease(.25,1.33,s)*(1-ease(2.68,3.56,s))
          b.Head.rotation.x-=.117*lift
          b.Head.rotation.z-=.061*lift
          b.Spine1.rotation.x-=.056*lift
          b.Spine2.rotation.y-=.101*lift
          b.Neck.rotation.y+=.058*lift
          b.LeftArm.rotation.z-=.092*lift
        }
        if(f.line==='boast'){
          // He lifts his chin on "only son", then leans in to ask.
          const pride=ease(0,.83,s)*(1-ease(1.47,2.21,s))
          const near=ease(1.88,2.91,s)*(1-ease(3.52,4.04,s))
          const beat=Math.sin(4.27*s)*Math.sin(Math.PI*clamp(s/4.05))
          b.Spine1.rotation.x+=.103*near-.046*pride
          b.Spine2.rotation.y+=.157*pride-.077*near
          b.Neck.rotation.y-=.112*pride-.057*near
          b.Head.rotation.x+=.028*beat-.096*pride-.066*near
          b.Head.rotation.z+=.091*near-.048*pride
          b.RightArm.rotation.x-=.086*pride+.093*near
          b.RightForeArm.rotation.x-=.32*pride+.197*near
        }
      }
    }
    r.apply(f.p,f.yaw,f.h)
    face?.pose()
    if(kind==='approach'||kind==='return')approachPose(f,origin,f.progress,kind==='return'?move.length:f.travel)
    else if(kind==='aside')approachPose(f,origin,f.progress,move.length/move.cycles)
    else if(kind==='slapped'||kind==='fly')recoil(f)
    const struck=kind==='slapped'||kind==='fly'
    const age=struck?giftAtHit:f.offering
    const {open,withdraw,end}=offerTiming
    const k=ease(0,open,age)*(1-ease(withdraw,end,age))*(struck?1-ease(0,.268,t):1)
    showCase(k>0?offer(f,k,age):null,k)
  }
  function approach(u,lane){
    f.progress=u
    f.kind=u<1?'approach':'idle'
    f.yaw=lane?angle(lane.yaw+PI):0
    f.travel=lane?.length??travel
    f.p.copy(lane?.stop??start).addScaledVector(forward(f.yaw),-f.travel*(1-ease(0,1,u)))
    f.t=0
  }
  function reset(){
    f.p.copy(start)
    Object.assign(f,{yaw:0,h:0,t:0,frame:1,kind:'idle',interrupt:0,progress:0,mouth:0,speaking:0,offering:0,line:''})
    move=null
    leaving=false
    giftAtHit=0
    face?.reset()
    pose()
  }
  function hit(yaw,power,player,hits){
    giftAtHit=f.offering
    face.hit(hits)
    f.t=f.interrupt=0
    if(power<.47){
      f.kind='slapped'
      return
    }
    // The full slap takes him two metres diagonally away. Check the space
    // behind his heels as well, including the clearance of the flying rug.
    const dir=forward(yaw+.122)
    const length=lerp(.72,2,power)
    const room=court.reach(f.p,dir,length+1.19,.535,true)
    const n=clamp(room-1.19,0,length)
    const from=f.p.clone(),to=from.clone().addScaledVector(dir,n)
    move={from,to,player:player.clone(),yaw:f.yaw,face:yaw+PI,
      duration:lerp(.327,.487,power),peak:lerp(.17,.447,power),power}
    f.kind='fly'
  }
  // A player can stop right on the silk during the silent introduction.
  // If the new meeting place overlaps the flight path, back away on the
  // same planted steps once they actually choose E. Bystanders never move.
  function makeRoom(){
    leaving=true
    if(f.kind==='rise'||f.kind==='fly'||f.kind==='slapped')return
    const away=heading(exit,f.p)
    if(court.legal(f.p,.4,true))return
    for(let length=.82;length<=6.5;length+=.14){
      for(let i=0;i<48;i++){
        const yaw=away+Math.ceil(i/2)*(i%2?-1:1)*PI/24
        const dir=forward(yaw),to=f.p.clone().addScaledVector(dir,length)
        if(!court.legal(to,.45,true)||!court.clear(f.p,to,.34))continue
        const nearest=f.p.clone().addScaledVector(dir,clamp(exit.clone().sub(f.p).dot(dir),0,length))
        if(distance(nearest,exit)<Math.min(.71,distance(f.p,exit))-.001)continue
        const cycles=Math.ceil(length/2.63)
        move={from:f.p.clone(),to,length,cycles,yaw:f.yaw,face:yaw+PI,duration:Math.min(2.48,.51+.387*length)}
        f.kind='aside'
        f.progress=1
        f.t=0
        return
      }
    }
  }
  function stand(player,returning){
    f.kind='idle'
    f.t=0
    // Walk back to the place he was slapped from only if she stayed.
    // Never follow her around the square or into the departure area.
    if(leaving)return makeRoom()
    if(!returning||distance(player,move.player)>.52)return
    // A held W can leave her at the collision radius, inside the usual
    // palm distance. End the same return path a little earlier in that case.
    const dir=forward(heading(f.p,move.from))
    const inset=Math.max(0,stepIn-distance(move.from,player))
    const length=distance(f.p,move.from)-inset
    // The player can now start the encounter inside the flyover area.
    // He may retrace that same route before takeoff, never cross a wall.
    const protect=court.legal(move.from,.314,true)
    if(length<.62||court.reach(f.p,dir,length,.314,protect)<length-.001)return
    const to=move.from.clone().addScaledVector(dir,-inset)
    move={from:f.p.clone(),to,length,foot:0,duration:.51+.468*length}
    f.yaw=heading(f.p,move.to)
    f.progress=0
    f.kind='return'
  }
  function tick(dt,player,returning=true){
    f.t+=dt
    face.tick(dt)
    const {kind,t}=f
    if(kind==='idle'||kind==='slapped'){
      const desired=heading(f.p,player)
      if(distance(f.p,player)<3.4){
        const diff=clamp(angle(desired-f.yaw),-dt*5.8,dt*5.8)
        f.yaw+=diff
      }
      if(kind==='slapped'&&t>1.04){
        f.t=0;f.kind='idle'
        if(leaving)makeRoom()
      }
    }else if(kind==='aside'){
      const u=clamp(t/move.duration)*move.cycles,cycle=Math.min(Math.floor(u),move.cycles-1)
      f.progress=1-(u-cycle)
      f.yaw=turn(move.yaw,move.face,ease(0,.28,t))
      f.p.lerpVectors(move.from,move.to,(cycle+ease(0,1,1-f.progress))/move.cycles)
      if(!f.progress){f.kind='idle';f.t=0}
    }else if(kind==='fly'){
      const u=clamp(t/move.duration)
      f.p.lerpVectors(move.from,move.to,1-(1-u)**1.52)
      f.h=move.peak*4*u*(1-u)
      f.yaw=turn(move.yaw,move.face,ease(0,.93,u))
      if(u>=1-1e-7){
        f.h=0
        f.kind='rise'
        f.t=0
        pose()
        const at=r.point('RightHand')
        at.y=.022
        if(returning)emit({type:'ground',at,power:move.power})
      }
    }else if(kind==='rise'){
      if(t>=recovery.at(-1)[0])stand(player,returning)
    }else if(kind==='return'){
      const u=f.progress=clamp(t/move.duration)
      const at=move.from.clone().lerp(move.to,ease(0,1,u))
      const stop=!returning||distance(at,player)<.705||distance(move.to,player)>1.47
      if(!stop)f.p.copy(at)
      const foot=Math.floor(u*5+.1)
      if(!stop&&foot>move.foot)emit({type:'step',at:f.p.clone(),visitor:true})
      move.foot=foot
      if(u>=1||stop){f.t=0;f.kind='idle'}
    }
  }
  // Cache only the motion state at each 30 Hz boundary of the twelve-second
  // handoff. Sample the remainder from that boundary, never from the last
  // render. Replay and reverse seeks preserve the actual landing and marks.
  function takeoff(player){
    function capture(){
      const {yaw,h,kind,t,progress}=f
      return {body:{yaw,h,kind,t,progress},at:f.p.clone(),move:move&&{...move},face:face.snapshot()}
    }
    const frames=[capture()]
    return time=>{
      const i=Math.floor(time*30)
      const state=frames[Math.min(i,frames.length-1)]
      Object.assign(f,state.body)
      f.p.copy(state.at)
      move=state.move&&{...state.move}
      face.restore(state.face)
      while(frames.length<=i){
        tick(1/30,player,false)
        frames.push(capture())
      }
      const remainder=time-i/30
      if(remainder>0)tick(remainder,player,false)
      pose()
    }
  }
  function obstacles(){
    const root={x:f.p.x,z:f.p.z,radius:.412}
    if(f.kind!=='rise')return [root]
    const hips=r.point('Hips'),upper=r.point('Spine2')
    return [root,{x:hips.x,z:hips.z,radius:.228},{x:upper.x,z:upper.z,radius:.278}]
  }
  reset()
  face=flinch(f)
  return Object.assign(f,{pose,reset,approach,tick,hit,cheekHit,obstacles,makeRoom,takeoff})
}
