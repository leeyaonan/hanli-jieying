import {score,edit} from '../timeline/score.js'
import {orbState} from '../effects/orbs.js'
import {sample3,curve,linear} from '../timeline/curves.js'
import {useLens} from '../scene/lenses.js'
import params from '../data/faxiang_params.json'
import {HALL,HIGH_WATER,RAIL_SCALE} from '../scene/shared.js'
import {pi,rad,V,clamp,smooth} from '../scene/math.js'

const up=V(0,1,0),offset=V(),target=V(),origin=V()
function anchor(c,x=.5,y=.5){
  // Relax the offset on portrait screens so she stays inside the crop.
  const k=.24+.76*smooth(.55,1.41,c.aspect)
  c.userData.shift=[.5+(x-.5)*k,.5+(y-.5)*k]
}
function place(c,aim,fov,roll,x,y){
  c.lookAt(aim)
  c.rotateZ(rad(roll||0))
  c.fov=fov
  anchor(c,x,y)
}
// After leaving the scripted path, the original dolly may run directly
// through the person who's just stopped in its way. A higher portrait lens
// also keeps the foreground clear while she is standing in the back rows.
function crowdClearance(c,p,focus,portrait){
  if(!p.obstacles||c.position.y>HALL.y+4.6||Math.abs(c.position.z-HALL.z)>41)return
  const where=c.position
  const before=where.distanceTo(focus)
  if(portrait){
    const dx=where.x-focus.x,dz=where.z-focus.z
    const d=Math.hypot(dx,dz)
    if(d<.01)return
    let headroom=2.285
    // Keep a consistent side around static props throughout a take.
    // Project on the plane facing the subject instead of choosing a new
    // side when a rapidly turning lens crosses a narrow vertical pole.
    for(const item of p.obstacles){
      if(item.uid!==undefined)continue
      const rx=focus.x-item.position.x,rz=focus.z-item.position.z
      const radius=item.radius+.149
      const norm=Math.max(.01,Math.hypot(rx,rz))
      if(norm>radius+d+.61)continue
      const a=rx/norm,b=rz/norm
      const gap=norm+a*(where.x-focus.x)+b*(where.z-focus.z)
      if(gap>=radius)continue
      const shift=radius-gap
      where.x+=a*shift
      where.z+=b*shift
    }
    for(const item of p.obstacles){
      const w=item.position.x-focus.x,v=item.position.z-focus.z
      const along=(w*dx+v*dz)/d
      if(along<0||along>d+.93+item.radius)continue
      const across=Math.abs(w*dz-v*dx)/d
      if(item.uid!==undefined){
        const overlap=(1.-smooth(.19,.653,across))*smooth(.07,.491,along)*(1.-smooth(d,d+.64,along))
        const clearance=1.596+Math.min(2.14,(1.88*item.height-1.59)*d/Math.max(.45,along))
        headroom=Math.max(headroom,2.285+(clearance-2.285)*overlap)
      }
    }
    where.y=Math.max(where.y,HALL.y+headroom)
    c.fov=2*Math.atan(Math.tan(rad(c.fov)*.5)*before/where.distanceTo(focus))*180/pi
  }else{
    let rise=1.-smooth(.467,2.291,Math.hypot(where.x-p.p.x,where.z-p.p.z))
    for(const item of p.obstacles){
      if(item.uid===undefined)continue
      const gap=Math.hypot(where.x-item.position.x,where.z-item.position.z)
      rise=Math.max(rise,1.-smooth(.391,.811,gap))
    }
    where.y+=Math.max(0,HALL.y+2.34-where.y)*rise
  }
}
// A cut inside a 1.5 s manual camera move should not throw the moving
// camera to another side of the valley. Approach the opening pose of
// the destination shot, then follow its live motion from its first frame.
// Only the camera is anticipated. The action, lights and audio stay live.
export function destination(time){
  const {shot,original}=score.at(time)
  let def=edit.camera[shot.key]
  if(typeof def==='string')def=edit.camera[def]
  const start=def.next&&original>=def.next.keys[0][0]?def.next.keys[0][0]:shot.source
  const cue=shot.cueIn+(start-shot.source)/edit.fps
  const plan={cue,shot,focusTime:cue-score.byKey.get(edit.manifest.begin).cueIn}
  if(def.type==='orb'){
    const at={}
    for(const [key,rows] of Object.entries(edit.cues))at[key]=curve(rows,cue)
    plan.orb=orbState(at,cue,def.index)
  }
  if(def.type==='comet')plan.comet=sample3(V(),edit.flight.comet,cue)
  return plan
}
// Timed in source frames, including the head/tail trims from the edit list.
// A camera can span adjacent editorial cuts e.g. S009-through-bridge11.
export function direct(c,p,mu,plan){
  const waiting=plan&&p.t+1e-7<plan.cue
  const track=waiting?plan:p.track
  const {shot}=track
  let definition=edit.camera[shot.key]
  if(typeof definition==='string')definition=edit.camera[definition]
  if(!definition)throw Error('缺少机位 '+shot.key)
  const sync=definition.offset
  const start=sync??shot.source
  const frame=shot.source===null&&sync===undefined?track.cue:(track.cue-shot.cueIn)*edit.fps+start
  if(definition.next&&frame+1e-6>=definition.next.keys[0][0])definition=definition.next
  const {type,keys}=definition
  const fn=definition.linear?linear:curve
  const get=index=>fn(keys,frame,index)
  const optional=(index,value=0)=>keys[0].length>index?get(index):value
  c.near=definition.near??.097
  if(type==='manifest'){
    // Optional shot-specific framing. The rig, lighting and local clock remain shared.
    useLens(c,waiting?plan.focusTime:p.fx.t,params,{},keys?[definition]:undefined)
  }else if(type==='body'){
    const a=get(1)
    const d=get(2),height=get(3),h=get(4)
    const spin=definition.fixed?0:p.direction+pi
    c.position.copy(mu.hero.position).add(offset.set(Math.sin(a)*d,height,Math.cos(a)*d).applyAxisAngle(up,spin))
    target.set(optional(9),h,optional(10)).applyAxisAngle(up,spin).add(mu.hero.position)
    c.fov=get(5)
    crowdClearance(c,p,target,true)
    place(c,target,c.fov,optional(8),get(6),get(7))
  }else if(type==='orb'){
    const o=waiting?plan.orb:p.orbs[definition.index]
    const k=clamp(o.scale,definition.min??1.,999.)
    const a=o.phase+get(1)
    c.position.copy(o.where).addScaledVector(offset.set(Math.sin(a)*get(2),get(3),Math.cos(a)*get(2)),k)
    place(c,o.where,get(4),get(5),get(6),get(7))
  }else{
    if(type==='hall')origin.copy(HALL)
    else if(type==='avatar')origin.copy(mu.hero.position)
    else if(type==='comet')origin.copy(waiting?plan.comet:p.comet)
    else if(type==='world')origin.set(0,0,0)
    else throw Error('未知机位 '+type)
    c.position.set(get(1),get(2),get(3)).add(origin)
    target.set(get(4),get(5),get(6)).add(origin)
    // S125 leaves the crowd on the last rise. Keep the feet of its
    // dolly on the stone until the cut to the aerial portion of that rail.
    let zoom=1
    if(shot.key==='S125'){
      const lift=(RAIL_SCALE-1)*smooth(18625,18737,frame)
      target.y+=(target.y-HIGH_WATER)*lift
      const exit=smooth(18712,18742,frame)
      c.position.y+=(c.position.y-HIGH_WATER)*lift*exit
      c.position.z+=c.position.z*lift*exit
      zoom+=lift*(1-exit)*.52
    }else if(shot.key==='S133'){
      // Preserve the full knot above the bowed head while the lens stays
      // at knee height among the disciples in the foreground.
      target.y+=(target.y-HIGH_WATER)*(RAIL_SCALE-1)*1.172
      zoom+=.623*(RAIL_SCALE-1)
    }
    crowdClearance(c,p,target,false)
    place(c,target,get(7)*zoom,optional(10),optional(8,.5),optional(9,.5))
  }
}
