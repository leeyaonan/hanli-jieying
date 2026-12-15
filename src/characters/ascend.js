import {Euler,Quaternion} from 'three'
import {rad,V,smooth,pulse,bell,clamp} from '../scene/math.js'
import {armTime} from './recovery.js'
import {curve} from '../timeline/curves.js'

// All rotations are relative to the baked Studio rig. The root moves around
// the ribs. Shoulders, sleeve rails and loose locks share the same body tilt.
// Record the incoming joint values because AnimationMixer optimizes constant
// tracks, including when the player pauses or seeks across the unseal.
export function ascend(model,source,beats,settle,releaseCant){
  const bones=model.meshes.find(m=>m.skeleton)?.skeleton?.bones
  if(!bones||!beats)return source
  const find=name=>bones.find(b=>b.name===name)
  const spine=find('Spine'),head=find('Head')
  if(!head||!spine)return source
  const sides=['R','L'].map((side,i)=>({
    sign:i?1:-1,upper:find('Upper'+side),palm:find('Palm'+side),
    rails:bones.filter(b=>b.parent===spine&&(b.name.startsWith('Fell'+side)||b.name.startsWith('Drape'+side)))
  })).filter(k=>k.upper&&k.palm)
  const locks=bones.filter(b=>b.parent===spine&&b.name.startsWith('Loose'))
  // Locks 5 and 6 frame the face and should not be blown into the rear fan.
  const tails=Array.from({length:5},(_,j)=>locks.filter(b=>b.name.startsWith(`Loose${j}_`))
    .sort((a,b)=>Number(a.name.at(-1))-Number(b.name.at(-1))))
  // The original arm clip pauses partway down. Continue the arc through
  // this beat, then let the sleeve recover a few frames after the shoulder.
  const shoulder=t=>curve(beats,t,5)+(releaseCant?curve(releaseCant,t):0)
  const prior=V(),delta=V()
  const knuckle=find('Knuckle')
  const joints=[spine,head,...(knuckle?[knuckle]:[]),...locks,...sides.flatMap(k=>[k.upper,k.palm,...k.rails])]
  const saved=joints.map(b=>[b,V(),new Quaternion()])
  const pivot=V(.025,.91,-.073),q=new Quaternion(),axes=new Euler()
  const nod=new Quaternion(),rest=new Quaternion(),inverse=new Quaternion(),turn=new Quaternion()
  function rotation(x,y,z){
    axes.set(rad(x),rad(y),rad(z),'YXZ')
    return q.setFromEuler(axes)
  }
  // Studio's shoulder axes differ from those of the figure.
  function local(x,y,z){
    return turn.copy(inverse).multiply(rotation(x,y,z)).multiply(rest)
  }
  function around(b,p,r){
    b.position.sub(p).applyQuaternion(r).add(p)
    b.quaternion.premultiply(r)
  }
  function trailLocks(t){
    const drift=pulse(18.48,25.31,32.55,38.27,t)*.81
    if(drift<1e-6)return
    for(let j=0;j<tails.length;j++){
      const band=tails[j],phase=.832*t+j*1.41
      const shift=.113*Math.cos(phase+2.21)
      prior.copy(band[0].position)
      for(let i=1;i<band.length;i++){
        const b=band[i],u=i/5,lead=phase-5.31*u
        // Rotate the original segment. Retain each bone-to-bone distance.
        delta.subVectors(b.position,prior)
        prior.copy(b.position)
        const pitch=drift*(-.88+.98*smooth(.14,.67,u)+.214*Math.sin(lead)+shift)
        const yaw=drift*(.114*Math.cos(lead-.78)+(j%2?-.066:.074)*u)
        const bias=turn.setFromEuler(axes.set(pitch,yaw,0,'YXZ'))
        b.position.copy(band[i-1].position).add(delta.applyQuaternion(bias))
        b.quaternion.premultiply(bias)
        b.rotateY(drift*(.23+.22*u)*Math.sin(lead+j))
      }
    }
  }
  // The left palm and forearm in this rig share a local +Y axis. Ease
  // only the excess wrist bend out of the release. Preserve axial roll.
  const along=V(0,1,0),palmAxis=V(),relief=new Quaternion()
  function support(palm){
    palmAxis.copy(along).applyQuaternion(palm.quaternion)
    const a=Math.acos(clamp(palmAxis.y,-1,1)),limit=rad(67),soft=rad(12)
    if(a<=limit-soft)return
    const k=Math.max(0,(limit+soft-a)/(2*soft))
    const excess=a-limit+soft*k*k
    relief.setFromUnitVectors(palmAxis,along)
    turn.identity().slerp(relief,excess/a)
    palm.quaternion.premultiply(turn)
  }
  let applied=false
  return function sample(time,phase,t){
    if(applied)for(const [b,p,r] of saved){
      b.position.copy(p)
      b.quaternion.copy(r)
    }
    applied=false
    source(time,phase)
    if(t<=beats[0][0]||t>=beats.at(-1)[0])return
    for(const [b,p,r] of saved){
      p.copy(b.position)
      r.copy(b.quaternion)
    }
    applied=true
    rest.copy(spine.quaternion)
    inverse.copy(rest).invert()
    const chest=curve(beats,t,1),neck=curve(beats,t,2),look=curve(beats,t,3)
    const breath=pulse(6,10,42,47,t)*Math.sin(t*1.05-.8)
    const draw=bell(17.14,1.68,t)
    const release=bell(20.41,1.93,t)
    around(spine,pivot,rotation(chest+.36*breath,look*.28,breath*.34))
    spine.position.y+=draw*.029+release*.021+.008*breath
    spine.position.z+=curve(beats,t,4)
    const bend=nod.copy(local(neck+.41*breath,look,look*.16))
    head.quaternion.premultiply(bend)
    for(const b of locks){
      const knot=1.-smooth(0,3.57,Number(b.name.at(-1)))
      turn.identity().slerp(bend,knot)
      around(b,head.position,turn)
    }
    trailLocks(t)
    // Open both sides on the same breath. Keep a small lead on the right,
    // and let the outer edge of the sleeve trail the wrist on the way down.
    for(const {sign,upper,palm,rails} of sides){
      const u=t-(sign>0?.19:0)
      const cant=shoulder(u),sweep=curve(beats,u,6)
      const lift=curve(beats,u,7)
      const hand=armTime(u,settle,.156)
      const wide=pulse(18.19,21.51,31.8,38.5,hand)
      upper.position.y+=lift
      upper.position.z+=.037*wide
      upper.quaternion.premultiply(local(0,-sign*sweep,sign*cant))
      const lag=.21*wide+.092*pulse(22.8,24.2,26.61,29.6,u)
      const carry=local(0,-sign*curve(beats,u-lag,6),sign*shoulder(u-lag))
      for(const b of rails){
        b.position.y+=lift
        b.position.z+=.037*wide
        around(b,upper.position,carry)
      }
      palm.rotateY(rad(sign*(9.1*wide-13.*pulse(23.,26.67,29.,34.,hand))))
      palm.rotateX(rad(7.7*pulse(18.42,21.73,23.,28.,hand)))
      // Turn the palms up after the fingers have separated. Keep a loose
      // curl on the seal side. Return the saved pose even on a reverse seek.
      const unfold=pulse(18.55,21.86,30.38,37.75,hand)
      if(sign>0){
        palm.rotateX(rad(6.3*unfold))
        palm.rotateY(rad(-38.6*unfold))
        palm.rotateZ(rad(5.7*unfold))
        support(palm)
      }else{
        palm.rotateY(rad(-42.5*unfold))
        palm.rotateZ(rad(-7.8*unfold))
        knuckle?.rotateX(rad(-8.4*unfold))
        knuckle?.rotateY(rad(11.6*unfold))
        knuckle?.rotateZ(rad(-24.1*unfold))
      }
    }
    model.root.updateMatrixWorld(true)
  }
}
