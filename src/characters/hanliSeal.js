// Joint correction for the original faxiang.glb. All lengths are in model units.
// Uses the arm and wrist conventions of the MIT-licensed seal.js and palm.js.
import {Quaternion,Matrix4,Euler} from 'three'
import {V,rad,clamp,smooth} from '../scene/math.js'

const Q=()=>new Quaternion()
function palmFrame(axis,across,right){
  const d=V(...axis).normalize(),a=V(...across).normalize()
  const x=right?d:a, y=right?a:d
  const z=V().crossVectors(x,y).normalize()
  if(right)y.crossVectors(z,x)
  else x.crossVectors(y,z)
  return Q().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))
}

// The carpal uses its own spline in this rig. Fit all eleven skinning rails
// to the new palm, keeping the spline tangent to the forearm at its base.
function wristRails(get,hand,neutral){
  const length=hand.userData.length,inv=neutral.clone().invert()
  const x=V(1,0,0),dir=V(),v=V(),swing=Q(),twist=Q(),aim=Q()
  const links=Array.from({length:11},(_,i)=>get('BendR'+(i+1))).filter(Boolean).map(b=>{
    const d=b.userData.axial
    return {b,u:.5+.5*d/length,k:smooth(-.355,-.048,d)}
  })
  return ()=>{
    aim.copy(inv).multiply(hand.quaternion)
    dir.copy(x).applyQuaternion(aim)
    swing.setFromUnitVectors(x,dir)
    twist.copy(swing).invert().multiply(aim)
    if(twist.w<0)twist.set(-twist.x,-twist.y,-twist.z,-twist.w)
    const roll=2*Math.atan2(twist.x,twist.w)
    for(const {b,u,k} of links){
      b.quaternion.copy(neutral)
      if(u>0){
        v.copy(x).lerp(dir,u).normalize()
        b.quaternion.multiply(swing.setFromUnitVectors(x,v))
        b.position.copy(x).multiplyScalar(-length*(1-u)**2)
          .addScaledVector(dir,length*u*u).applyQuaternion(neutral).add(hand.position)
      }
      b.quaternion.multiply(twist.setFromAxisAngle(x,roll*k))
    }
  }
}

function solveArm(bones,get,side,neutral){
  const right=side==='R',sign=right?-1:1
  const upper=get('Upper'+side),fore=get('Arm'+side),elbow=get('Elbow'+side)
  const palm=get(right?'CarpalR':'PalmL')
  const base=upper.parent,root=upper.position
  const panel=new RegExp('^(Drape|Fell)'+side+'\\d+$')
  const rails=bones.filter(b=>b.parent===base&&panel.test(b.name))
    .map(b=>({b,u:smooth(.30,.71,Number(b.name.at(-1))/8)}))
  const carry=right?wristRails(get,palm,neutral):null
  // Palm axes differ. X follows the right fingers, Y the left.
  const goal=right
    ? palmFrame([.084,.978,.212],[-.582,.097,-.808],true)
    : palmFrame([-.947,.206,.245],[0,-.54,-.845],false)
  const delta=V(),axis=V(),a=V(),b=V(),old=V(),pole=V(),joint=V(),vec=V(),next=V()
  const inv=Q(),oldU=Q(),oldF=Q(),qU=Q(),qF=Q(),qP=Q(),rotate=Q(),local=Q()
  return (k,flick,orient)=>{
    if(!right&&!k&&!orient)return
    inv.copy(base.quaternion).invert()
    oldU.copy(upper.quaternion)
    oldF.multiplyQuaternions(oldU,fore.quaternion)
    qP.multiplyQuaternions(oldF,palm.quaternion)
    a.copy(fore.position).applyQuaternion(oldU)
    b.copy(palm.position).applyQuaternion(oldF)
    old.copy(root).add(a)
    if(right)delta.set(.109*k-.049*flick,.263*k+.128*flick,.046*k+.042*flick)
    else delta.set(.061*k,.260*k,.046*k)
    // Intersect the two arm-length spheres and swivel the previous elbow
    // on the resulting circle. The shoulder and both lengths stay fixed.
    axis.copy(a).add(b).add(delta.applyQuaternion(inv))
    const la=a.length(),lb=b.length(),r=clamp(axis.length(),Math.abs(la-lb)+1e-4,la+lb-1e-4)
    axis.normalize()
    const along=(la*la+r*r-lb*lb)/(2*r)
    pole.copy(a).addScaledVector(axis,-axis.dot(a)).normalize()
    pole.applyAxisAngle(axis,rad((right?-3:-15)*k))
    joint.copy(axis).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,la*la-along*along)))
    next.copy(axis).multiplyScalar(r).sub(joint)
    qU.setFromUnitVectors(a.normalize(),vec.copy(joint).normalize())
    qF.setFromUnitVectors(b.normalize(),vec.copy(next).normalize())
    joint.add(root)
    upper.quaternion.premultiply(qU)
    local.copy(upper.quaternion).invert()
    if(elbow)elbow.quaternion.premultiply(rotate.copy(qU).slerp(qF,.43).multiply(oldU).premultiply(local))
    oldF.premultiply(qF)
    fore.quaternion.multiplyQuaternions(local,oldF)
    // Roll into the target frame after compensating for forearm rotation.
    qP.slerp(rotate.copy(inv).multiply(goal),orient)
    palm.quaternion.copy(oldF).invert().multiply(qP)
    carry?.()
    // Carry the outer cloth with the elbow while preserving its animated lag.
    for(const {b:rail,u} of rails){
      rotate.copy(qU).slerp(qF,u)
      rail.position.sub(old).applyQuaternion(rotate).add(joint)
      rail.quaternion.premultiply(rotate)
      rail.position.add(vec.set(sign*.043*u*k,.022*u*k,(right ? .05 : .01)*u*k).applyQuaternion(inv))
    }
  }
}

function fingers(get){
  const goals=[]
  // Absolute flex angles on the right, small offsets over authored binds on
  // the left. The opening gesture is fully restored when the hold fades out.
  function digit(side,name,flex,splay=0,roll=0){
    flex.forEach((angle,i)=>{
      const b=get(name+side+(i+1))
      if(!b)return
      const rot=new Euler(rad(i?0:roll),rad(angle),rad(i?0:splay))
      goals.push({b,q:Q().setFromEuler(rot),relative:side==='L'})
    })
  }
  digit('R','Index', [-4,3,1],-3.55)
  digit('R','Middle',[-3,2,1],2.13)
  digit('R','Ring',  [96,76,56],4)
  digit('R','Little',[98,58,51],3)
  digit('R','Thumb', [28,39,8],-26,-50)
  digit('L','Index', [0],2.2)
  digit('L','Middle',[0],-2.2)
  digit('L','Ring',  [51,34,32])
  digit('L','Little',[52,34,26])
  digit('L','Thumb', [15,11,9],16)
  const delta=Q()
  return mix=>{
    if(!mix)return
    for(const {b,q,relative} of goals){
      if(relative)b.quaternion.multiply(delta.identity().slerp(q,mix))
      else b.quaternion.slerp(q,mix)
    }
  }
}

// Call reset() before the author's seek(), then update(fxTime, weight).
// Restore unchanged channels even if the mixer skipped a constant track.
export function bindHands(model){
  const skeleton=model.meshes?.find(m=>m.skeleton)?.skeleton
  const bones=skeleton?.bones||[],lookup=new Map(bones.map(b=>[b.name,b]))
  const get=name=>lookup.get(name)
  const idle=Object.assign(()=>{},{reset(){}})
  if(!['UpperR','UpperL','ArmR','ArmL','CarpalR','PalmL'].every(get))return idle
  const carpal=get('CarpalR')
  const bind=skeleton.boneInverses
  const wrist=bind?.[bones.indexOf(carpal)],fore=bind?.[bones.indexOf(carpal.parent)]
  if(!wrist||!fore||!(carpal.userData.length>0))return idle
  const mat=wrist.clone().invert().premultiply(fore)
  const neutral=Q();mat.decompose(V(),neutral,V())
  const arms=['R','L'].map(side=>solveArm(bones,get,side,neutral))
  const digits=fingers(get)
  const changes=bones.filter(b=>/^(Upper[RL]|Arm[RL]|Elbow[RL]|CarpalR|PalmL|BendR\d+|(?:Fell|Drape)[RL]\d+|(?:Index|Middle|Thumb|Ring|Little)[RL]\d)$/.test(b.name))
    .map(b=>({b,p:V(),q:Q(),outP:V(),outQ:Q()}))
  let applied=false
  function reset(force=true){
    if(!applied)return
    for(const {b,p,q,outP,outQ} of changes){
      if(force||b.position.equals(outP))b.position.copy(p)
      if(force||b.quaternion.equals(outQ))b.quaternion.copy(q)
    }
    applied=false
    model.root.updateMatrixWorld(true)
  }
  function update(t,weight=1){
    reset(false)
    const mix=clamp(Number(weight)||0,0,1)
    if(!mix||!(t>11.7&&t<17.92))return
    const k=mix*smooth(11.7,14.11,t)*(1-smooth(16.59,17.79,t))
    // At release only the right hand lifts clear of the opposite cuff.
    // Bring the separation in early when previewing a partial correction.
    const flick=(1-(1-mix)**5)*smooth(17.23,17.57,t)*(1-smooth(17.62,17.92,t))
    const hold=mix*smooth(12.15,14.30,t)*(1-smooth(16.77,17.58,t))
    for(const {b,p,q} of changes){p.copy(b.position);q.copy(b.quaternion)}
    for(const solve of arms)solve(k,flick,hold)
    digits(hold)
    for(const {b,outP,outQ} of changes){outP.copy(b.position);outQ.copy(b.quaternion)}
    model.root.updateMatrixWorld(true)
    applied=true
  }
  update.reset=reset
  return update
}
