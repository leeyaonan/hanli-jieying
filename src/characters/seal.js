import {Euler,Quaternion} from 'three'
import {V,smooth,clamp,rad} from '../scene/math.js'
import {curve,sample3} from '../timeline/curves.js'

// Left palm passes in front of the standing fingers in the second seal.
// Drive the existing upper/forearm bones to the wrist targets, preserving
// both lengths, then restore the intended world orientation of each palm.
// Rows are local gesture time, wrist delta (model axes), elbow swivel and
// palm XYZ rotation in degrees. Nothing here creates or replaces a mesh.
function solveSide(bones,side,keys,depth){
  const get=name=>bones.find(b=>b.name===name+side)
  const upper=get('Upper'),arm=get('Arm'),elbow=get('Elbow'),palm=get('Palm')
  if(!upper||!arm||!palm||!keys)return
  const base=upper.parent
  const rails=bones.filter(b=>b.parent===base&&(b.name.startsWith('Fell'+side)||b.name.startsWith('Drape'+side)))
    .map(b=>[b,smooth(.69,1.31,.135+1.736*Number(b.name.at(-1))/8)])
  const affected=[upper,arm,palm,elbow,...rails.map(r=>r[0])].filter(Boolean)
  const backup=affected.map(b=>[b,V(),new Quaternion()])
  const shoulder=upper.position,oldElbow=V(),oldWrist=V(),target=V(),pivot=V(),axis=V()
  const a=V(),b=V(),u=V(),f=V(),pole=V(),rotation=new Euler()
  const basis=new Quaternion(),inverse=new Quaternion(),moveU=new Quaternion(),moveF=new Quaternion()
  const moveP=new Quaternion(),q=new Quaternion(),relative=new Quaternion(),joint=new Quaternion()
  const fullU=new Quaternion(),fullF=new Quaternion(),fullP=new Quaternion()
  let dirty=false
  function reset(){
    if(!dirty)return
    for(const [bone,pos,turn] of backup){bone.position.copy(pos);bone.quaternion.copy(turn)}
    dirty=false
  }
  function point(bone,out){
    return base.worldToLocal(bone.getWorldPosition(out))
  }
  function apply(t){
    if(t<=keys[0][0]||t>=keys.at(-1)[0])return
    for(const [bone,pos,turn] of backup){pos.copy(bone.position);turn.copy(bone.quaternion)}
    dirty=true
    point(arm,oldElbow)
    point(palm,oldWrist)
    base.getWorldQuaternion(basis)
    inverse.copy(basis).invert()
    a.subVectors(oldElbow,shoulder)
    b.subVectors(oldWrist,oldElbow)
    sample3(target,keys,t)
    if(depth){
      target.y+=curve(depth,t,1)
      target.z+=curve(depth,t,2)
    }
    target.applyQuaternion(inverse).add(oldWrist)
    axis.subVectors(target,shoulder)
    const la=a.length(),lb=b.length()
    const r=clamp(axis.length(),Math.abs(la-lb)+.0001,la+lb-.0001)
    axis.normalize()
    target.copy(shoulder).addScaledVector(axis,r)
    const along=(la*la+r*r-lb*lb)/(2*r)
    pole.copy(a).addScaledVector(axis,-axis.dot(a)).normalize()
    pole.applyAxisAngle(axis,rad(curve(keys,t,4)))
    pivot.copy(shoulder).addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,la*la-along*along)))
    u.subVectors(pivot,shoulder)
    f.subVectors(target,pivot)
    moveU.setFromUnitVectors(a.normalize(),u.normalize())
    moveF.setFromUnitVectors(b.normalize(),f.normalize())
    rotation.set(rad(curve(keys,t,5)),rad(curve(keys,t,6)),rad(curve(keys,t,7)))
    moveP.setFromEuler(rotation).premultiply(inverse).multiply(basis)
    fullU.copy(upper.quaternion)
    fullF.multiplyQuaternions(fullU,arm.quaternion)
    fullP.multiplyQuaternions(fullF,palm.quaternion)
    upper.quaternion.premultiply(moveU)
    relative.copy(upper.quaternion).invert()
    if(elbow){
      joint.copy(moveU).slerp(moveF,.42).multiply(fullU).premultiply(relative)
      elbow.quaternion.premultiply(joint)
    }
    fullF.premultiply(moveF)
    arm.quaternion.multiplyQuaternions(relative,fullF)
    palm.quaternion.copy(fullF).invert().multiply(moveP).multiply(fullP)
    // Carry both rails of the scanned sleeve around the same joint.
    // The sleeve's own animated lag and the shader wind remain active.
    for(const [bone,blend] of rails){
      q.copy(moveU).slerp(moveF,blend)
      bone.position.sub(oldElbow).applyQuaternion(q).add(pivot)
      bone.quaternion.premultiply(q)
    }
  }
  return {reset,apply}
}

export function separateHands(model,seek,track){
  const bones=model.meshes.find(m=>m.skeleton)?.skeleton?.bones
  if(!track||!bones)return seek
  const sides=['R','L'].map(side=>solveSide(bones,side,track[side],track.depth)).filter(Boolean)
  // The bent right fingers already open at the end of the GLB action.
  // Anticipate that same pose through S128 instead of flipping a clasped
  // palm upright in midair. Original joint rotations are local to the palm.
  const fingers=[]
  if(track.relax){
    seek(track.relax.at(-1)[0],track.relax.at(-1)[0])
    for(const b of bones)if(b.name==='Knuckle'||b.name==='Curl')
      fingers.push([b,b.quaternion.clone(),new Quaternion()])
  }
  const turn=track.turn&&['PalmL','TipL2','TipL3'].map(name=>bones.find(b=>b.name===name))
  const twist=turn?.every(Boolean)?turn.map(b=>[b,new Quaternion()]):null
  let easing=false,twisting=false
  return (sample,t)=>{
    // The mixer caches unchanged samples. Undo our layer before it reapplies
    // the clip and the earlier wrist layer, including on reverse seeks.
    if(twisting)for(const [b,old] of twist)b.quaternion.copy(old)
    for(const side of sides)side.reset()
    if(easing)for(const [b,,old] of fingers)b.quaternion.copy(old)
    seek(sample,t)
    const opening=fingers.length?curve(track.relax,t):0
    easing=opening>0
    if(easing)for(const [b,goal,old] of fingers){
      old.copy(b.quaternion)
      b.quaternion.slerp(goal,opening)
    }
    for(const side of sides)side.apply(t)
    // Turn about the long axis of the wrist rather than bending it
    // sideways. Fold the two short fingers at their own creases.
    twisting=twist&&t>track.turn[0][0]&&t<track.turn.at(-1)[0]
    if(twisting){
      for(const [b,old] of twist)old.copy(b.quaternion)
      turn[0].rotateY(rad(curve(track.turn,t,1)))
      turn[1].rotateX(rad(curve(track.turn,t,2)))
      turn[2].rotateX(rad(curve(track.turn,t,3)))
    }
    if(easing||twisting||(t>track.R[0][0]&&t<track.R.at(-1)[0]))model.root.updateMatrixWorld(true)
  }
}
