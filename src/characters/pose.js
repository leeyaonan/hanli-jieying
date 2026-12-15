import {Quaternion} from 'three'
import {V,pulse,rad} from '../scene/math.js'

// Swing the S128 elbow around the shoulder–wrist line. This rotates the
// scanned skeleton and bound sleeve without moving the wrist centre. Turn
// the existing palms and close the last two fingers independently for the
// second seal. Restore first as AnimationMixer can cache unchanged samples.
export function elbowSwing(model) {
  const bones=model.meshes.find(m=>m.skeleton)?.skeleton?.bones||[]
  const get=name=>bones.find(b=>b.name===name)
  const upper=get('UpperR'), wrist=get('PalmR')
  const plain=t=>model.seek(t)
  if(!upper||!wrist)return plain
  const base=upper.parent
  const panel=bones.filter(b=>b.parent===base && /^(FellR|DrapeR)/.test(b.name))
  const adjustments=[
    ['PalmR',-1.4,-54,0],['Knuckle',-49,-5,-4],['Curl',-14,-8,-16],
    ['PalmL',8,23,4],['TipL2',-19,0,-1.6],['TipL3',-22,0,1.1],['ThumbL',-10,0,2],
  ].map(([name,...r])=>[get(name),...r.map(rad)]).filter(row=>row[0])
  const backups=[...new Set([...panel,upper,wrist,...adjustments.map(row=>row[0])])].map(b=>[b,V(),new Quaternion()])
  const axis=V(),p=V(),hand=new Quaternion(),swing=new Quaternion(),parent=new Quaternion()
  let changed=false
  return function seek(sample,time) {
    if(changed)for(const [bone,pos,q] of backups){
      bone.position.copy(pos)
      bone.quaternion.copy(q)
    }
    changed=false
    model.seek(sample)
    const beat=pulse(15.87,17.53,17.83,19.27,time)
    const cross=pulse(11.48,14.531,16.84,19.96,time)
    const lift=pulse(11.648,14.71,16.92,20.036,time)
    if(!beat && !cross && !lift)return
    for(const [bone,pos,q] of backups){
      pos.copy(bone.position)
      q.copy(bone.quaternion)
    }
    changed=true
    wrist.getWorldQuaternion(hand)
    wrist.getWorldPosition(p)
    axis.copy(base.worldToLocal(p)).sub(upper.position).normalize()
    swing.setFromAxisAngle(axis,rad(12.8)*beat)
    upper.quaternion.premultiply(swing)
    for(const b of panel) {
      b.position.sub(upper.position).applyQuaternion(swing).add(upper.position)
      b.quaternion.premultiply(swing)
    }
    wrist.parent.getWorldQuaternion(parent)
    wrist.quaternion.copy(parent).invert().multiply(hand)
    for(const [bone,x,y,z] of adjustments){
      const k=bone.name.endsWith('L')||bone.name.startsWith('Tip')?lift:cross
      bone.rotateX(x*k);bone.rotateY(y*k);bone.rotateZ(z*k)
    }
    model.root.updateMatrixWorld(true)
  }
}
