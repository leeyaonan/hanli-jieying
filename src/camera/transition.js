import {destination} from './director.js'

export const DISSOLVE=1.5

// Continue tracking both endpoints unless a cut would interrupt a
// director move, or another key was pressed while already in motion.
export function transition(stage,controls){
  let view=1,transition=null
  function anchor(at){
    const c=stage.camera
    const where=c.position.clone()
    const avatar=where.distanceTo(at)<76
    if(avatar)where.sub(at)
    return {where,avatar,rotation:c.quaternion.clone(),near:c.near,
      fov:c.userData.rawFov??c.fov,shift:c.userData.shift,
      panorama:c.userData.rawPanorama??c.userData.panorama,spread:c.userData.spread}
  }
  function select(n,at,time=0,speed=0){
    if(n===view)return
    const source=transition||view===5?anchor(at):undefined
    const plan=n===5?destination(time+DISSOLVE*speed):null
    transition={from:view,amount:0,source,plan}
    view=n
    controls.select(n)
  }
  function retime(at,time,speed){
    if(view!==5||!transition)return
    const plan=destination(time+(1-transition.amount)*DISSOLVE*speed)
    if(plan.cue===transition.plan.cue)return
    transition={from:5,amount:0,source:anchor(at),plan}
  }
  function sample(dt) {
    if(!transition)return
    transition.amount+=dt/DISSOLVE
    if(transition.amount>=1)transition=null
    return transition
  }
  return {
    select,retime,sample,
    get view(){return view},get active(){return !!transition},
    cut(n=view){transition=null;view=n;controls.select(n)},
  }
}
