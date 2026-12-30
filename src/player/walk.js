import {V,clamp,lerp,smooth,pi} from '../scene/math.js'
import {TERRACE} from '../scene/shared.js'
import {BASIN} from '../scene/air/ranges.js'
import map from '../data/attendance.json'
import {edit} from '../timeline/score.js'

const character=.26
const inner=map.step+character
const outer=map.outside-.342-character
const stop=6.57
const aim=V(),last=V()
// XZ collision normals, projected repeatedly to slide tangentially along
// cloth, posts and the two arcs. Limit a substep to less than one shoe.
export function walker(crowd,site){
  const obstacles=site.blocks.map(({x,z,radius})=>({position:V(x+BASIN.x,TERRACE,z+BASIN.z),radius}))
  const solids=obstacles.concat(crowd.people)
  const here=V(),velocity=V(),safe=V()
  let active=false,phase=0,advance=0,left=0,backward=0
  function bound(p){
    const u=p.x-BASIN.x,v=p.z-BASIN.z
    const d=Math.max(.001,Math.hypot(u,v))
    const k=clamp(d,inner,outer)/d
    p.x=BASIN.x+u*k
    p.z=BASIN.z+Math.min(stop,v*k)
    p.y=TERRACE
  }
  function constrain(p){
    for(let j=0;j<9;j++){
      bound(p)
      let hit=false
      for(const entry of solids){
        const r=character+entry.radius
        const dx=p.x-entry.position.x,dz=p.z-entry.position.z
        if(Math.abs(dx)>r||Math.abs(dz)>r)continue
        const ds=dx*dx+dz*dz
        if(ds>=r*r-1e-7)continue
        if(ds<1e-13){p.z+=r;hit=true;continue}
        const force=r/Math.sqrt(ds)-1
        p.x+=dx*force;p.z+=dz*force
        hit=true
      }
      if(!hit)break
    }
    bound(p)
    return p
  }
  function clear(){
    active=false
    velocity.set(0,0,0)
    advance=left=backward=0
  }
  function move(p,{x=0,z=0,yaw=0,dt=0,push=0}={}){
    if(!p.landed){clear();return}
    if(!active&&!x&&!z&&!push)return
    if(!active){
      here.copy(p.p);active=true;phase=p.stride
    }
    const h=p.heading+yaw
    const right=Math.cos(h),back=Math.sin(h)
    aim.set(x*right+z*back,0,z*right-x*back)
    if(aim.lengthSq()>1)aim.normalize()
    aim.multiplyScalar(2.17*(1.-.44*smooth(.387,1.347,push)))
    // Ease the forward component of a held key, but allow a sideways
    // sidestep and never turn the character toward the blast.
    if(aim.z<0)aim.z*=1.-.942*smooth(.18,.87,push)
    aim.z+=push
    const seconds=Math.min(.151,dt)
    velocity.lerp(aim,1.-Math.exp(-seconds*15.24))
    if(velocity.lengthSq()<.00001)velocity.set(0,0,0)
    last.copy(here)
    const n=Math.ceil(velocity.length()*seconds/.062)||1
    for(let j=0;j<n;j++){
      safe.copy(here)
      here.addScaledVector(velocity,seconds/n)
      constrain(here)
      // Two overlapping personal spaces sometimes form a tight wedge.
      // A failed projection must not leave us on the far side of a robe.
      if(gap(here)<-.0001&&gap(safe)>=-.0001)here.copy(safe)
    }
    const distance=here.distanceTo(last)
    phase+=distance*Math.PI/edit.flight.stepLength
    if(seconds>0)advance=lerp(advance,clamp(distance/seconds/1.73,0,1.),1.-Math.exp(-seconds*19.))
    // Project the resolved step into the rider's frame. Keep its direction
    // while easing to rest, even when the next update has zero duration.
    if(distance>1e-6){
      const dx=(here.x-last.x)/distance,dz=(here.z-last.z)/distance
      const c=Math.cos(p.heading),s=Math.sin(p.heading)
      left=-dx*c+dz*s
      backward=dx*s+dz*c
    }
    p.walkLeft=left;p.walkBack=backward
    p.foot=advance;p.stride=phase
    p.velocity=seconds>0?distance/seconds:0
    p.p.copy(here)
  }
  function gap(pos) {
    const d=Math.hypot(pos.x-BASIN.x,pos.z-BASIN.z)
    let margin=Math.min(d-inner,outer-d,BASIN.z+stop-pos.z)
    for(const obj of solids)margin=Math.min(margin,Math.hypot(obj.position.x-pos.x,obj.position.z-pos.z)-character-obj.radius)
    return margin
  }
  return {move,clear,constrain,solids,here,velocity,gap,get active(){return active}}
}
