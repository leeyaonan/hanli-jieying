import * as T from 'three'
import {V,rad,smooth,pulse,clamp,lerp} from '../scene/math.js'
import {sample3,curve} from '../timeline/curves.js'
import positions from '../data/gestures.json'
import jade from '../data/flask.json'
import {edit} from '../timeline/score.js'
const cues={...positions,...edit.arms}

const frame=new T.Matrix4()
const X=V(1,0,0)
function pose(hand,dorsal){
  const x=V(...hand).normalize(),y=V(...dorsal).cross(x).normalize(),z=V().crossVectors(x,y)
  return new T.Quaternion().setFromRotationMatrix(frame.makeBasis(x,y,z))
}
const styles={}
for(const [id,[p,hand,n,grip,pole]] of Object.entries(cues.poses)){
  styles[id]={p,grip,pole,q:pose(hand,n)}
}
const q=new T.Quaternion(),fore=new T.Quaternion(),swing=new T.Quaternion()
const arm=V(),d=V(),p=V(),pole=V(),elbow=V(),heading=V(),dir=V()
const prev=V()
export function makeSleeve(model,side,body,material) {
  const name=side<0?'R':'L'
  const upper=body['Upper'+name],cuff=body['Cuff'+name]
  const {root,meshes}=model
  const joints={}
  root.traverse(o=>{if(o.isBone)joints[o.name]=o})
  const holder=new T.Group()
  if(side>0)holder.scale.x=-1
  holder.add(root);cuff.add(holder)
  for(const m of meshes){
    // The source includes extra elbow cloth. Compress the overlap length,
    // keeping the fabric's actual folds and the circumference at the seam.
    const g=m.geometry=m.geometry.clone()
    const a=g.attributes.position
    for(let j=0;j<a.count;j++){
      const x=a.getX(j)
      if(x>=0)continue
      const f=1.-smooth(-.179,-.014,x)
      const k=1.-.28*f
      a.setXYZ(j,x*.324,a.getY(j)*k,a.getZ(j)*k)
    }
    g.computeBoundingSphere()
    material(m,true,side<0)
  }
  const keys=cues[side<0?'right':'left'].map(([t,id])=>{
    const {p,grip,pole,q}=styles[id]
    return [t,...p,grip,...pole,q]
  })
  const rest=cuff.position.clone()
  const bicep=rest.length(),forearm=joints.Wrist.position.length()
  rest.normalize()
  const bones=['Index','Middle','Ring','Little'].map(k=>[1,2,3].map(i=>joints[k+i]))
  const shoulder=V(-.17,1.36,0)
  // Calibrate on the reimported skin, not just the centres of the bones.
  const clasp=Object.entries(jade.grip).flatMap(([name,chain])=>
    chain.map((v,i)=>[joints[name+(i+1)],new T.Quaternion().setFromEuler(new T.Euler(...v.map(rad)))]))
  function flex(grip,point,time,flow,cup) {
    const curl=.033*Math.sin(flow*2.36)*(1.-cup)
    const close=side>0?smooth(.446,1.225,grip):0
    for(let j=0;j<4;j++){
      const [a,b,c]=bones[j]
      const k=clamp((grip+curl)*(j===0?1.-point:1.)+(j>1?point*1.026:0.),.0,1.46)
      a.rotation.set(0,rad(lerp((31+3*j)*k,68+3*j,close)),rad((1.36-j)*2.7*(1.-k*.6)))
      b.rotation.y=rad(lerp((32+4*j)*k,79+3*j,close))
      c.rotation.y=rad(lerp((9+3*j)*k,41+2*j,close))
    }
    joints.Thumb1.rotation.set(rad(lerp(-24*grip,-19,close)),rad(lerp(-16*grip,36,close)),rad(lerp(-11*grip,4,close)))
    joints.Thumb2.rotation.set(0,rad(lerp(19*grip,-14,close)),rad(lerp(-16*grip,-7,close)))
    joints.Thumb3.rotation.y=rad(lerp(13*grip,-23,close))
    if(side<0){
      const [a,b,c,d]=cues.flask
      const holding=pulse(a-.222,b-.24,c+.154,d+.04,time)
      if(holding>0)for(const [joint,goal] of clasp)joint.quaternion.slerp(goal,holding)
    }
  }
  const last=keys.length-1
  function update(state,awareness=0){
    const {t,wind,foot,stride,flow=t}=state
    const idx=clamp(keys.findLastIndex(row=>row[0]<=t),0,last-1)
    const a=keys[idx],b=keys[idx+1],u=smooth(a[0],b[0],t)
    sample3(p,keys,t)
    sample3(pole,keys,t,5)
    q.copy(a[8]).slerp(b[8],u)
    const grip=curve(keys,t,4)
    const point=side<0?pulse(60.61,61.8,74.97,76.4,t):0
    const cup=side>0?pulse(16.21,16.74,25.92,26.66,t):0
    const free=(1.-smooth(.816,1.195,p.y))*(1.-smooth(.54,.8,grip))*(1.-cup)
    const sway=free*wind
    const foreStep=foot*side*Math.sin(stride+.33)
    // Loose wrist lags the shoulder. Keep the lifted hand close to the
    // sash; a gust should reach it later and much less strongly.
    const drift=flow*1.309+side*.782
    const buffet=Math.sin(drift)+.36*Math.sin(2.173*flow+side)
    p.z+=.027*sway*buffet+.089*foreStep
    p.y+=.008*sway*Math.sin(1.874*flow+side)+.02*Math.abs(foreStep)
    p.x-=.011*sway*(.74+.54*Math.cos(drift+.34))
    const amount=free*awareness*(1.-.61*foot)
    p.lerp(prev.set(...styles.peek.p),amount)
    q.slerp(styles.peek.q,amount)
    if(sway>0)q.multiply(swing.setFromEuler(wave.set(.064*sway*Math.sin(drift-.42),.071*sway*buffet,.029*sway*Math.sin(drift-.7))))
    const step=pulse(119.7,121.9,125.75,126.8,t)
    p.x-=step*.045*Math.cos(t*4.31+side)*side
    d.subVectors(p,shoulder)
    const length=clamp(d.length(),Math.abs(bicep-forearm)+.11,bicep+forearm-.0034)
    d.normalize()
    p.copy(shoulder).addScaledVector(d,length)
    pole.addScaledVector(d,-pole.dot(d)).normalize()
    const along=(bicep*bicep-forearm*forearm+length*length)/(2*length)
    const across=Math.sqrt(Math.max(0,bicep*bicep-along*along))
    elbow.copy(shoulder).addScaledVector(d,along).addScaledVector(pole,across)
    arm.subVectors(elbow,shoulder).normalize()
    if(side>0)arm.x*=-1
    upper.quaternion.setFromUnitVectors(rest,arm)
    cuff.quaternion.copy(upper.quaternion).invert()
    // Minimal wrist swing transports the hand's roll to the forearm.
    dir.subVectors(p,elbow).normalize()
    heading.copy(X).applyQuaternion(q)
    swing.setFromUnitVectors(heading,dir)
    fore.copy(swing).multiply(q)
    root.quaternion.copy(fore)
    joints.Wrist.quaternion.copy(fore).invert().multiply(q)
    const bend=joints.Wrist.quaternion.angleTo(identity)
    if(bend>1.21)joints.Wrist.quaternion.slerp(identity,1.-1.21/bend)
    flex(grip,point,t,flow,cup)
  }
  return {root,joints,keys,update,wrist:joints.Wrist,holder,model}
}
const identity=new T.Quaternion(),wave=new T.Euler()
