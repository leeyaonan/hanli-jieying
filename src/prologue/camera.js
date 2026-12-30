import {angle,clamp,ease,forward,right,v,distance,heading,PI,lerp} from './arena.js'

import {portrait} from './portrait.js'
// The shake is entirely downstream of aim. It never feeds another hit-test.
export function prologueCamera(game,origin){
  const {m,f,court}=game
  const state={mode:1,pitch:.17,zoom:1,orbit:.78,shake:matchMedia('(prefers-reduced-motion: reduce)').matches?0:1}
  let pull=0,lift=0,side=.76,impulse=null,followDrop=0
  function choose(mode){
    if(game.arriving)return
    if(mode===3&&state.mode!==3)state.orbit=side
    state.mode=mode
    state.pitch=mode===1?.17:.166
    state.zoom=1
  }
  function center(){
    if(game.arriving)return
    game.aim=heading(m.p,f.p)
    state.orbit=.76
    state.pitch=state.mode===1?.17:.166
    state.zoom=1
    if(!m.action)m.yaw=game.aim
  }
  function turn(dx,dy){
    if(game.arriving&&!game.exploring)return
    const n=clamp(dx,-204,204)*.00265
    if(state.mode===3)state.orbit-=n
    else game.aim=angle(game.aim-n)
    state.pitch=clamp(state.pitch+clamp(dy,-190,190)*.0031,state.mode===1?-1.21:-.24,1.21)
  }
  function event(e){
    if(e.type==='hit'||e.type==='ground'){
      impulse={...e,t:game.elapsed}
    }
  }
  function reset(){
    choose(1)
    side=.76;pull=lift=followDrop=0;impulse=null
  }
  // Navigation follows the view, even when the orbit camera is looking
  // back at Mu. Walking and slap targeting still use game.aim.
  function viewYaw(){
    return game.aim+(state.mode===1?0:state.mode===3?state.orbit:side)
  }
  function update(dt){
    const lane=game.lane
    if(lane&&!lane.settled){
      lane.pitch??=state.pitch
      state.pitch=lerp(lane.pitch,.17,lane.pan)
      lane.settled=lane.pan===1
    }
    const d=distance(m.p,f.p),inFront=Math.abs(angle(heading(m.p,f.p)-game.aim))<.78
    const close=(1-ease(.96,2.65,d))*(inFront?1:0)
    const desired=lerp(.13,.76,close*(1-.93*m.walking))
    side=lerp(side,desired,1-Math.exp(-dt*5))
    const down=inFront&&(f.kind==='fly'||f.kind==='rise')
    const far=down?ease(.94,3.42,d):0
    const head=f.r.point('Head')
    const angleToHead=Math.atan2(1.59-head.y,Math.max(.66,distance(m.p,head)-.11))
    const track=down?clamp(angleToHead-.108,-.162,.69):0
    followDrop=lerp(followDrop,track,1-Math.exp(-dt*8))
    pull=lerp(pull,far,1-Math.exp(-dt*6))
    lift=lerp(lift,inFront?Math.min(.7,f.h):0,1-Math.exp(-dt*17))
  }
  function look(c,cover=false){
    const opening=cover||game.reveal<1
    const first=!cover&&state.mode===1&&(!opening||game.reveal>.785)
    c.userData.portrait=null
    m.first(first)
    const target=m.p.clone(),az=game.aim
    const p=state.pitch+(first?followDrop*(1-ease(.05,.46,Math.abs(state.pitch-.17))):0)
    const aspect=c.aspect
    let dolly=0,sway=0,nod=0,roll=0,fov=0
    if(impulse&&state.shake>0&&!cover){
      const t=game.elapsed-impulse.t
      const w=impulse.power
      const k=Math.exp(-t*(16.7-4.6*w))*state.shake
      const wave=Math.sin(t*63.2)*k
      if(impulse.type==='ground')nod=-wave*.122*w
      else{
        const recoil=Math.sin(t*39)*k
        sway=-wave*(first?.049:.159)*(1+w)
        dolly=(first?.072:.244)*recoil*(1+.71*w)
        nod=.035*wave*(.45+w)
        roll=recoil*(.017+.025*w)
        fov=-(1.75+2.98*w)*k
      }
    }
    c.userData.panorama=c.userData.spread=0
    c.near=first?.031:.056
    c.clearViewOffset()
    if(opening){
      target.copy(portrait(c,m,game.elapsed,cover?0:game.reveal,state.seed||0,m.yaw))
    }else if(first){
      c.position.copy(m.p).addScaledVector(forward(az),.112)
      c.position.y=1.603+clamp((m.r.point('Head').y-1.5)*.34,-.07,.047)+nod*.4
      c.position.addScaledVector(right(az),sway*.42).addScaledVector(forward(az),dolly*.38)
      target.copy(c.position).addScaledVector(forward(az),Math.cos(p))
      target.y-=Math.sin(p)
      c.fov=77
    }else{
      const orbit=state.mode===3
      const theta=viewYaw()
      const dir=forward(theta)
      const travel=clamp(distance(m.p,f.p)*.38,.18,.493)
      target.addScaledVector(forward(az),orbit?.22:travel+.77*pull)
      target.y=.925+.052*pull+.42*lift
      const radius=((orbit?3.64:3.34)+pull*1.27+.431*lift)*state.zoom
      const height=radius*Math.sin(p)+.193+pull*.516
      const length=radius*Math.cos(p)
      let free=length
      // Use a shorter boom at posts; cut before backing through an onlooker.
      const ray=dir.clone().negate()
      for(const wall of court.walls){
        const dx=wall.x-target.x,dz=wall.z-target.z
        const along=dx*ray.x+dz*ray.z
        if(along<.4||along>length+.64)continue
        const sq=dx*dx+dz*dz-along*along
        const w=wall.radius+(wall.person?.202:.175)
        if(sq>w*w||wall.person&&target.y+along/length*height>1.94)continue
        free=Math.min(free,Math.max(.7,along-Math.sqrt(w*w-sq)))
      }
      c.position.copy(target).addScaledVector(dir,-free+dolly)
      c.position.y=Math.max(.26,target.y+height*free/Math.max(.01,length))
      target.y+=nod
      target.addScaledVector(right(theta),sway)
      c.fov=(orbit?41:39.4)+4.8*pull+8*(1-free/Math.max(.01,length))
    }
    c.position.add(origin)
    c.lookAt(target.add(origin))
    c.rotateZ(roll)
    c.fov+=fov+clamp(1.22-aspect,0,.8)*22
    c.updateProjectionMatrix()
    c.updateMatrixWorld(true)
  }
  return Object.assign(state,{reset,choose,turn,center,event,look,update,viewYaw})
}
