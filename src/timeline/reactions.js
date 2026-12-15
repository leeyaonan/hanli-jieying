import {clamp,smooth,pulse,lerp} from '../scene/math.js'
import {HALL} from '../scene/shared.js'
import {BASIN} from '../scene/air/ranges.js'
import {edit} from './score.js'
import {curve} from './curves.js'
import map from '../data/attendance.json'

const r=edit.reactions
const midX=BASIN.x-HALL.x,midZ=BASIN.z-HALL.z

// Evaluate the wave at each person's feet. An absolute-time response avoids
// leaving someone crouched after the playhead goes back across a cut.
function gesture(o,t,x,z,out){
  const [base,jitter,depth]=r.delay
  const late=base+o.a*jitter+Math.max(o.z,0)*depth
  const outside=Math.abs(o.x)*.013
  const shock=t-late-outside
  const stagger=curve(r.stagger,shock)
  const frail=.53+.63*o.q
  const behind=smooth(.74,3.61,o.z)
  const duck=curve(r.crouch,t-2.16*late-.7*o.b)*(.13+.87*behind)
  const lose=duck*clamp(.428+o.c*.82+o.q*.611,0,1.128)
  const back=curve(r.retreat,shock)*(.626+.533*o.q)*(.428+.572*behind)
  const guard=curve(r.block,shock)
  const phase=t*(2.857+.714*o.q)+o.a*8.243+o.c*3.14
  const lurch=stagger*Math.sin(phase)
  const trend=.28*(o.b-.5)
  // The aisle is already present on approach. A few people register her
  // passing with their eyes, then shoulders. Keep both feet planted.
  const side=Math.tanh((o.x-x)*2.45)
  const ahead=o.z-z+.67+.48*(o.b-.5)
  const near=pulse(...r.entry,t)*(1.-smooth(.73,2.36,Math.abs(o.x-x)))*
    (.14+.86*smooth(.12,.77,o.a))
  const passing=near*(1.-smooth(.38,2.26,Math.abs(ahead)))
  const shoulder=near*(1.-smooth(.27,2.07,Math.abs(ahead-.51)))
  out.elevation=curve(r.look,t-late*.31)*(1.-passing*.57)-lose*.18
  out.yaw=-.387*side*passing+stagger*.476*Math.cos(phase)
  out.turn=.184*side*shoulder+trend*back+.064*lurch
  out.brace=clamp(guard*(.71+.495*o.b+.13*Math.cos(phase)+.151*smooth(.08,.31,o.c))+.045*shoulder,0,.991)
  out.bend=lose
  out.lean=curve(r.lean,shock)*frail+.604*lose+.043*shoulder
  out.list=trend*lose+.29*lurch+.162*guard*(o.c>.49?1:-1)
  out.x=o.x+back*(o.a-.5)*.42+.053*lurch
  out.z=o.z+back
  out.step=.11*stagger
  const gale=curve(r.gale,shock)
  if(gale>.001){
    const flinch=.19+.78*o.q
    const aversion=o.a>.5?1:-1
    const pace=1.-smooth(.15,.59,o.b)
    const high=o.c>.67?.27:1.
    out.lean+=gale*(.571*flinch-.17+.147*Math.sin(phase))
    out.bend+=gale*(.078+.116*o.c)*pace
    out.turn+=gale*aversion*(.16+.704*o.b+.247*Math.cos(phase))
    out.yaw-=gale*aversion*(.197+.551*o.c)
    out.elevation-=gale*(.616*flinch+.131-.18*o.a)
    out.list+=gale*aversion*(.113+.151*o.q)
    out.step+=gale*(.043+.103*pace)
    out.brace=lerp(out.brace,high*(.74+.284*o.b),gale)
  }
  // As light rises from behind the ledge the woman ahead turns,
  // and the disciple in blue crosses a few steps to the right.
  if(o.uid===11||o.uid===45||o.uid===10||o.uid===57){
    const a=curve(r.emergence,t)
    out.turn-=a*(o.uid===11?1.186:o.uid===45?.674:.968)
    out.yaw+=a*.624
    out.list-=a*.09
    out.step+=a*.138
    out.x+=a*(o.uid===11?.631:o.uid===45?.396:o.uid===10?-.233:.179)
    out.z+=a*(o.uid===11?.469:o.uid===45?-.31:0)
  }
  if(o.uid===12){
    const greeting=pulse(123.19,124.18,126.71,127.97,t)
    out.turn+=.326*greeting
    out.yaw-=.44*greeting
    out.elevation*=1.-.56*greeting
  }
  // In S089–090 the pair ahead turn in different directions; S133's
  // crossing follows the same identities from their actual positions.
  const glance=r.turnAside[o.uid]
  if(glance){
    out.yaw+=curve(glance,t,1)
    out.turn+=curve(glance,t,2)
    out.elevation+=curve(glance,t,3)
    out.list+=curve(glance,t,4)
  }
  const path=r.extras[o.uid]
  if(!path)return
  const weight=smooth(path[0][0]-.52,path[0][0],t)
  const lateWalk=smooth(227.67,228.45,t)*weight
  const taking=lateWalk*(1.-smooth(232.49,233.14,t))
  out.x=lerp(out.x,curve(path,t),weight)
  out.z=lerp(out.z,curve(path,t,2),weight)
  out.bend=lerp(out.bend,curve(path,t,3),lateWalk)
  out.lean=lerp(out.lean,curve(path,t,4),lateWalk)
  out.list+=curve(path,t,5)*weight
  out.turn-=.96*taking
  out.brace=lerp(out.brace,.87,taking)
  out.step+=taking*.181
}
function separate(a,x,z,gap,b=null){
  const u=a.x-x,v=a.z-z
  if(u>gap||u<-gap||v>gap||v<-gap)return
  const d2=u*u+v*v
  if(d2>=gap*gap)return
  if(d2<1e-9){a.x+=gap;return}
  const k=(gap/Math.sqrt(d2)-1)*(b?.5:1.)
  a.x+=u*k;a.z+=v*k
  if(b){b.x-=u*k;b.z-=v*k}
}
export function audience(people){
  const poses=people.map(person=>({person}))
  const pairs=[]
  for(const [i,a] of poses.entries())for(let j=i+1;j<poses.length;j++){
    const b=poses[j],u=a.person,v=b.person
    if(r.extras[i]||r.extras[j]||Math.abs(u.x-v.x)<1.71&&Math.abs(u.z-v.z)<2.31)
      pairs.push([a,b,u.radius+v.radius+.083])
  }
  const byId=o=>poses[o.uid]
  return (p,here)=>{
    const x=here.x-HALL.x,z=here.z-HALL.z
    for(const a of poses)gesture(a.person,p.t,x,z,a)
    for(let j=0;j<7;j++){
      for(const [a,b,gap] of pairs)separate(a,b.x,b.z,gap,b)
      for(const a of poses){
        const v=a.person
        const radius=v.radius+.064
        const dx=a.x-midX,dz=a.z-midZ
        const d=Math.hypot(dx,dz)
        const k=clamp(d,map.step+radius,map.outside-.345-radius)/d
        a.x=midX+dx*k;a.z=midZ+dz*k
        if(p.landed)separate(a,x,z,v.radius+.26+.058*smooth(128,129.5,p.t))
      }
    }
    for(const a of poses){
      a.dx=a.x-a.person.x;a.dz=a.z-a.person.z
    }
    return byId
  }
}
