// Local metres on the stone ring. +Z is the front of both imported rigs.
import {Vector3} from 'three'
export const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const PI=Math.PI
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const lerp=(a,b,t)=>a+(b-a)*t
export const smooth=t=>{t=clamp(t);return t*t*(3-2*t)}
export const ease=(a,b,t)=>smooth((t-a)/(b-a))
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const turn=(a,b,t)=>a+angle(b-a)*t
export const heading=(a,b)=>Math.atan2(b.x-a.x,b.z-a.z)
export const forward=yaw=>v(Math.sin(yaw),0,Math.cos(yaw))
export const right=yaw=>v(-Math.cos(yaw),0,Math.sin(yaw))
export const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const exit=v(28,0,-4.2)
export const exitRadius=1.08
// Keep the seal on the film's launch mark. Move the encounter together
// so the opening and R both give Mu a clear run across the stonework.
export const spawn=v(21.2,0,-4.8)
export const stepIn=.76
export const start=spawn.clone().add(v(0,0,-stepIn)) // Feng at arm's length

// Reserve the sweep of the silk as it unrolls, turns and dips back to the
// stone. Only Feng's landing route observes this. Players walk freely.
export const carpetPath=[
  [28.41,-4.2,2.38],[30.56,-4.13,2.31],[32.87,-4.06,2.51],
  [34.14,-3.074,2.096],[32.77,-.638,2.77],[30.26,.623,2.229],
  [29.4,-1.68,1.57],[32.45,1.71,2.49],
].map(([x,z,radius])=>({x,z,radius}))

// Stone pillars and flagpoles from court/palace. The galleries, pines and
// inner stone lip stay outside the walkable ring. Keep space on its east side.
const pillars=[]
for(let i=1;i<=8;i++){
  const a=i*PI/5+.21
  pillars.push({x:32.91*Math.cos(a),z:32.91*Math.sin(a),radius:.61})
}
for(const [x,z,r] of [[34.13,2.01,.61],[37.69,-16.36,.61],[36,6.96,.22],[22,23.31,.22],[16,-26.8,.22],[-19,30.61,.22]]){
  pillars.push({x,z,radius:r})
}
export const inner=14.26,outer=32.18
function rim(x,z){
  // Open terrace in front of the east gate.
  return outer+3.15*ease(.66,.91,x/Math.max(1,Math.hypot(x,z)))
}
export function arena(people=[]){
  const walls=[...pillars,...people.map(o=>({x:o.x,z:o.z,radius:o.radius+.055,person:true}))]
  function legal(p,r=.3,protect=false){
    const d=Math.hypot(p.x,p.z)
    if(d<inner+r||d>rim(p.x,p.z)-r)return false
    if(protect)for(const o of carpetPath)if(distance(p,o)<o.radius+r)return false
    for(const o of walls)if((p.x-o.x)**2+(p.z-o.z)**2<(o.radius+r)**2)return false
    return true
  }
  // Walk with a sliding response. Substep at the thinnest walls.
  // Reject remaining overlaps at narrow corners instead of popping through.
  function slide(p,delta,r=.285,other=[]){
    const steps=Math.max(1,Math.ceil(delta.length()/.075)),at=p.clone()
    for(let i=0;i<steps;i++){
      at.copy(p).addScaledVector(delta,1/steps)
      for(let n=0;n<3;n++){
        const d=Math.hypot(at.x,at.z)
        at.multiplyScalar(clamp(d,inner+r,rim(at.x,at.z)-r)/Math.max(1e-5,d))
        for(const list of [walls,other])for(const o of list){
          const x=at.x-o.x,z=at.z-o.z,w=r+o.radius
          if(x*x+z*z>=w*w)continue
          const k=(w+.0001)/Math.max(.0001,Math.hypot(x,z))-1
          at.x+=x*k;at.z+=z*k
        }
      }
      if(legal(at,r-.0002)&&other.every(o=>distance(at,o)>=o.radius+r-.0002))p.copy(at)
    }
    return p
  }
  // One shared swept disc for steps, falls and line-of-sight. Steps are
  // small compared with the thinnest pole and character collision radii.
  function reach(p,dir,limit,r=.31,protect=false){
    const count=Math.max(1,Math.ceil(limit/.06)),at=p.clone()
    let previous=clearance(at,r,protect)
    for(let i=1;i<=count;i++){
      at.copy(p).addScaledVector(dir,limit*i/count)
      if(!legal(at,r,protect)){
        // An actor already next to a wall can always move away from it.
        const gap=clearance(at,r,protect)
        if(previous>=0||gap<previous-.00001)return limit*(i-1)/count
        previous=gap
      }else previous=0
    }
    return limit
  }
  function clearance(p,r,protect){
    const d=Math.hypot(p.x,p.z)
    let gap=Math.min(d-inner,rim(p.x,p.z)-d)
    if(protect)for(const o of carpetPath)gap=Math.min(gap,distance(p,o)-o.radius)
    for(const o of walls)gap=Math.min(gap,distance(p,o)-o.radius)
    return gap-r
  }
  function clear(a,b,r=.035){
    const d=distance(a,b)
    return d<.001||reach(a,v(b.x-a.x,0,b.z-a.z).normalize(),d,r)>=d-.00001
  }
  return {walls,legal,slide,clear,reach}
}
