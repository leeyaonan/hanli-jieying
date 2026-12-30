import {Quaternion,Matrix4} from 'three'
import {rig} from './rig.js'
import {v,clamp,ease,spawn,PI} from './arena.js'
import {stance,basis,ready,idle,mix} from './poses.js'

const identity=new Quaternion()
const limb=/^(Thigh|Kneecap|Shin|Foot|Toe|Skirt|Silk|Panel|Pleat|Pelvis|MPL_patch_512)/
const fingers=/^(Palm|Thumb|Middle|Ring|Index|Little|Grip)/
const walkMask=ch=>limb.test(ch.name)?1:0
const clothMask=ch=>/^(Pony|Wisp|Tress|Mantle|Cape|Tassel|Fringe)/.test(ch.name)?1:0
const spine=['Root','Pelvis','Waist','Spine','Chest']
function arm(r,side){
  const b=r.bones,dir=side==='R'?-1:1
  const bone=k=>b[k+'_'+side]
  const upper=bone('UpperArm'),elbow=bone('Forearm'),hand=bone('Hand'),clavicle=bone('Clavicle')
  const axis=bone('Middle1').position.clone()
  const bind=basis(axis,v(-dir,0,0)),inverseBind=bind.clone().invert()
  const spread=[]
  if(side==='R'){
    // The open take still cups the fingertips. Extend them from the base
    // joints during a slap so the thumb clears his nose and the pad lands.
    const across=v(1).cross(axis).normalize()
    for(const [name,angle] of [['Thumb1',.563],['Index1',.325],['Middle1',.258],['Ring1',.136],['Little1',.133]]){
      spread.push({joint:bone(name),angle,axis:across})
    }
  }
  const lower=hand.position.clone(),top=elbow.position.clone()
  const a=top.length(),c=lower.length()
  const shape=side==='R'?'MPL_patch_128_':'MPL_patch_256_'
  const handMask=ch=>fingers.test(ch.name)&&ch.name.endsWith('_'+side)||ch.name.startsWith(shape)?1:0
  const sleeves=[1,2,3,4].map(i=>{
    const joint=bone('Sleeve'+i)
    return {joint,offset:joint.position.clone().sub(upper.position),amount:i*.15+.18}
  })
  const shoulder=bone('Shoulder'),deltoid=bone('Deltoid')
  const shoulderRest=upper.position.clone()
  const reach=new Matrix4(),clavRot=new Quaternion()
  function solve(pose,body,w,open=0){
    if(w<.001)return
    r.sample(3,1.74,w,handMask)
    if(pose.grip>.001)r.sample(3,82/25,w*pose.grip,handMask)
    if(open>0)for(const {joint,angle,axis} of spread){
      joint.quaternion.premultiply(new Quaternion().setFromAxisAngle(axis,open*angle))
    }
    // Solve in actor space. The elbow pole moves out for the slap. Rotate
    // existing bones only. Neither segment stretches when a hit is too far.
    const ahead=clamp((pose.p.z-.235)*2.55)
    clavicle.rotation.y-=dir*.154*ahead*w
    clavicle.rotation.z+=dir*.076*ahead*w
    clavicle.updateMatrix()
    reach.multiplyMatrices(body,clavicle.matrix)
    clavRot.setFromRotationMatrix(reach)
    const base=shoulderRest.clone().applyMatrix4(reach)
    const axis=pose.p.clone().sub(base)
    if(pose.wind){
      // Carry the orbit about the *animated* shoulder. Keep a small,
      // steady bend at the elbow through the entire rear half-turn.
      const {s,c:cos,weight}=pose.wind
      const dx=dir*(.43-.201*Math.max(0,cos)+.084*s)
      const radius=v(dx,s+.057,cos+.095).normalize().multiplyScalar(.459)
      axis.lerp(radius,weight)
    }
    const d=clamp(axis.length(),Math.abs(a-c)+.003,a+c-.001)
    axis.normalize()
    const along=(d*d+a*a-c*c)/(2*d)
    const height=Math.sqrt(Math.max(0,a*a-along*along))
    const pole=v(dir*(.32+pose.pole*1.42),-.92+pose.pole*.61,-.48)
    if(pose.wind){
      const {s,c,weight}=pose.wind
      pole.lerp(v(dir*1.21,.33*c,-.33*s),weight)
    }
    pole.addScaledVector(axis,-pole.dot(axis)).normalize()
    const upperDir=axis.clone().multiplyScalar(along).addScaledVector(pole,height)
    const lowerDir=axis.clone().multiplyScalar(d).sub(upperDir).normalize()
    const wrist=pose.q.clone().multiply(inverseBind)
    const rot=new Quaternion().setFromUnitVectors(top.clone().normalize(),upperDir.normalize())
    const armLocal=clavRot.clone().invert().multiply(rot)
    const fore=new Quaternion().setFromUnitVectors(lower.clone().normalize().applyQuaternion(rot),lowerDir).multiply(rot)
    if(pose.wind){
      // At the top of a full circle, a fixed inward palm forces the sleeve
      // through a 180° twist. Allow natural pronation. Keep the fingers in
      // the swing plane and capture the result for a release at any phase.
      const {weight}=pose.wind
      const lead=bone('Middle1').position.clone().normalize().applyQuaternion(fore)
      const aim=v(0,1).applyQuaternion(pose.q)
      const relaxed=new Quaternion().setFromUnitVectors(lead,aim).multiply(fore)
      wrist.slerp(relaxed,weight)
      pose.p=base.clone().addScaledVector(axis,d)
      pose.q=wrist.clone().multiply(bind)
    }
    // Split pronation over forearm, bracer, wrist and palm. A swing-twist
    // decomposition keeps the elbow in its plane throughout the turn.
    const delta=wrist.clone().multiply(fore.clone().invert())
    const qv=v(delta.x,delta.y,delta.z)
    const twist=2*Math.atan2(qv.dot(lowerDir)*Math.sign(delta.w),Math.abs(delta.w))
    const twistAmount=clamp(twist*.72,-1.36,1.36)
    const foreTwist=new Quaternion().setFromAxisAngle(lowerDir,twistAmount)
    fore.premultiply(foreTwist)
    const foreLocal=rot.clone().invert().multiply(fore)
    const handLocal=fore.clone().invert().multiply(wrist)
    upper.position.lerp(shoulderRest,w)
    upper.quaternion.slerp(armLocal,w)
    elbow.quaternion.slerp(foreLocal,w)
    hand.quaternion.slerp(handLocal,w)
    shoulder.position.lerp(shoulderRest,w)
    deltoid.position.lerp(shoulderRest,w)
    shoulder.quaternion.slerp(identity.clone().slerp(armLocal,.31),w)
    deltoid.quaternion.slerp(identity.clone().slerp(armLocal,.54),w)
    for(const {joint,offset,amount} of sleeves){
      const spin=identity.clone().slerp(armLocal,amount)
      joint.quaternion.slerp(spin,w)
      joint.position.lerp(offset.clone().applyQuaternion(spin).add(shoulderRest),w)
    }
    bone('ArmTwist').quaternion.slerp(identity,w)
    for(const [key,u] of [['ElbowIn',.62],['Elbow',.49],['ElbowOut',.45]]){
      bone(key).quaternion.slerp(identity.clone().slerp(foreLocal,u),w)
    }
    const unwind=new Quaternion().setFromAxisAngle(lower.clone().normalize(),-twistAmount*.46)
    bone('Bracer').quaternion.slerp(unwind,w)
    bone('Carpal').quaternion.slerp(identity.clone().slerp(handLocal,.45),w)
  }
  return solve
}

export function createMuRig(asset,origin){
  const r=rig(asset,origin),b=r.bones
  r.carrier.name='慕沛灵 · v004'
  const rest=r.remember()
  const lips=r.meshes.find(o=>o.morphTargetDictionary?.PartLips!=null)
  const R=arm(r,'R'),L=arm(r,'L')
  const m={r,p:spawn.clone(),yaw:PI,clock:0,windClock:0,stride:0,walking:0,action:null}
  const body=new Matrix4()
  const hiddenMeshes=r.meshes.filter(o=>/^MPL_patch_(04|05|06|16|20|24|1040|1044)_/.test(o.name))
  for(const o of r.meshes){
    // The camera can pass just in front of the bangs. Retain the actual arm,
    // palm and coat meshes in first person, not a second pair of hands.
    o.material.roughness=Math.max(.53,o.material.roughness)
  }
  // A separate write mask hides the face only from the eye. It still casts
  // its complete silhouette in the sun's independent depth pass.
  const hiddenMaterials=new Map()
  for(const mesh of hiddenMeshes){
    if(!hiddenMaterials.has(mesh.material))hiddenMaterials.set(mesh.material,mesh.material.clone())
    mesh.material=hiddenMaterials.get(mesh.material)
  }
  function first(on){
    m.eyes=on
    for(const mat of hiddenMaterials.values())mat.colorWrite=mat.depthWrite=!on
  }
  function pose(){
    const {clock:t,action,walking}=m
    const close=action?0:m.portrait||0
    const key=action?stance(action,m.guard):mix(idle,ready,m.guard??0)
    // Breath has no tracks for the clavicles. Always start the additive
    // pass at bind or the shoulders will drift on every rendered frame.
    r.blend(rest)
    r.sample(0,t%r.clips[0].duration)
    if(key.step>.001)r.sample(4,.666,key.step*(1-walking),walkMask)
    if(walking>0)r.sample(4,m.stride%1.2,walking,action?walkMask:null)
    const flow=clamp(.077+walking*.35+Math.abs(key.yaw)*.56+(action?.kind==='wind'?.32:0))
    r.sample(6,(m.windClock*.81)%r.clips[6].duration,flow,clothMask)
    // The idle take resamples all face keys each frame. Preserve the
    // original blink and resting expression when adding the voiced line.
    if(lips&&m.mouth)lips.morphTargetInfluences[lips.morphTargetDictionary.PartLips]+=.68*m.mouth
    const active=action?1:1-walking,lean=key.lean*active,yaw=key.yaw*active
    // Use the authored resting arms and fingers instead of a guard on
    // the title. The eyes lead a small shift in the chin and shoulders.
    if(close){
      const s=Math.sin(.932*t-.31),breathe=Math.sin(1.97*t)
      b.Pelvis.position.x+=close*(.014+.004*s)
      b.Waist.rotation.z+=close*.018
      b.Chest.rotation.z-=close*(.047+.007*breathe)
      b.Chest.rotation.y+=close*(.036+.021*s)
      b.Neck.rotation.y+=close*(.118+.009*s)
      b.Head.rotation.y+=close*(.194+.031*s)
      b.Head.rotation.z+=close*(.084+.012*Math.sin(.937*t))
      b.Head.rotation.x+=close*(.028+.018*Math.cos(1.3*t))
      for(const eye of [b.Eye_L,b.Eye_R])eye.rotation.y+=close*(.056+.019*Math.sin(1.041*t))
      b.UpperArm_L.rotation.z-=close*.046
      b.UpperArm_R.rotation.z+=close*.079
      b.UpperArm_R.rotation.x-=close*(.107+.021*s)
      b.Forearm_L.rotation.x-=close*(.145+.025*breathe)
      b.Hand_L.rotation.z-=close*.068
      b.Pony1.rotation.z-=close*.031
    }
    b.Pelvis.position.z+=key.shift*active
    if(action){
      const kick=action.kind==='wind'?Math.min(1,action.t*4):
        action.touch?clamp(1-Math.abs(action.t-action.touch-.016)/.164):0
      b.Pelvis.position.y-=kick*.006
      b.Pelvis.rotation.y+=.177*yaw
      b.Pelvis.position.x+=.024*yaw
    }
    b.Waist.rotation.x+=lean*.34
    b.Spine.rotation.x+=lean*.4
    b.Chest.rotation.x+=lean*.26
    b.Waist.rotation.y+=.24*yaw
    b.Spine.rotation.y+=.36*yaw
    b.Chest.rotation.y+=.4*yaw
    b.Spine.rotation.z+=key.roll*active
    b.Neck.rotation.y-=yaw*.34
    b.Head.rotation.y-=yaw*.57
    b.Neck.rotation.x-=lean*.41
    b.Head.rotation.x-=lean*.52
    // Secondary motion on the existing hanging hair and mantle.
    b.Pony1.rotation.x+=.052+lean*.15
    b.Pony2.rotation.z+=yaw*.27
    b.Cape.rotation.x+=lean*.3
    body.identity()
    for(const name of spine){b[name].updateMatrix();body.multiply(b[name].matrix)}
    const extend=action?.kind==='slap'?clamp(1.7-Math.abs(action.t-action.touch)/.077):0
    R(key.R,body,active*(1-close),extend)
    L(key.L,body,active*(1-close))
    // Interpolate the actual joints, not a straight line through the
    // shoulder, when the player releases during the rear half of a turn.
    if(action?.releasePose)r.blend(action.releasePose,1-ease(0,action.touch-.069,action.t))
    m.lastPose=key
    r.apply(m.p,m.yaw)
  }
  // Palm pad just below the middle finger, in the same coordinate system
  // as the cheek surface. Keep the cloth and loose fingers out of hit tests.
  function hand(){
    const w=r.point('Hand_R'),k=r.point('Middle1_R')
    const across=r.point('Index1_R').sub(r.point('Little1_R'))
    const normal=across.cross(k.clone().sub(w)).normalize()
    return w.lerp(k,.86).addScaledVector(normal,.017)
  }
  function reset(){
    m.p.copy(spawn)
    Object.assign(m,{portrait:0,guard:0,yaw:PI,clock:0,windClock:0,stride:0,walking:0,action:null})
    first(false)
    pose()
  }
  reset()
  return Object.assign(m,{pose,reset,first,hand})
}
