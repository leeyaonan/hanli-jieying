import {Quaternion,Vector3} from 'three'
import {clamp,ease,lerp,PI,v,forward,angle,exit,distance,stepIn} from './arena.js'

export const reveal=1.42,callAt=7,walkIn=1.89,travel=1.96

// Choose a walk *at the call*, once we know where she has gone. Prefer
// the left off-screen entrance. Test the whole walk, not just the last
// footprint, and turn to the other shoulder if the terrace blocks it.
export function entrance(court,player,aim,side){
  let best
  for(let i=0;i<72;i++){
    const yaw=aim+side+Math.ceil(i/2)*(i%2?-1:1)*PI/36
    const dir=forward(yaw),stop=player.clone().addScaledVector(dir,stepIn)
    if(!court.legal(stop,.37)||!court.clear(player,stop,.22))continue
    const length=court.reach(stop,dir,travel,.37)
    const arc=angle(yaw-aim)
    // Keep his final position off the silk and leave room for the fall.
    const gap=distance(stop,exit)
    const score=Math.abs(Math.abs(arc)-side)+(arc<0?.62:0)
      +4*(travel-length)+4*Math.max(0,1.25-Math.abs(arc))
      +5*Math.max(0,1.35-gap)+(court.legal(stop,.37,true)?0:.7)
    if(!best||score<best.score)best={yaw:aim+arc,stop,length,score}
    if(score<.001)break
  }
  // Even at a narrow corner her incoming path leaves an open direction.
  if(!best){
    for(let i=0;i<72;i++){
      const yaw=aim+side+i*PI/36,dir=forward(yaw)
      const stop=player.clone().addScaledVector(dir,stepIn)
      if(!court.legal(stop,.285)||!court.clear(player,stop,.067))continue
      const length=court.reach(stop,dir,travel,.285)
      if(!best||length>best.length)best={yaw,stop,length}
    }
  }
  return best
}

const point=b=>b.getWorldPosition(new Vector3())
const rotation=b=>b.getWorldQuaternion(new Quaternion())
function spin(b,q){
  const parent=rotation(b.parent)
  const delta=parent.clone().invert().multiply(q).multiply(parent)
  b.quaternion.premultiply(delta)
  b.updateWorldMatrix(false,true)
}
function tilt(b,axis,amount){
  spin(b,new Quaternion().setFromAxisAngle(axis,amount))
}
function aim(b,child,goal){
  const p=point(b)
  spin(b,new Quaternion().setFromUnitVectors(point(child).sub(p).normalize(),goal.clone().sub(p).normalize()))
}

// The ankles have independent planted segments, not a pose loop sliding
// along with the hips. Solve both knees in world space on the actual rig.
function plant(b,name,desired,pole,roll,side){
  const thigh=b[name+'UpLeg'],shin=b[name+'Leg'],foot=b[name+'Foot']
  const origin=point(thigh),knee=point(shin),old=point(foot)
  const A=origin.distanceTo(knee),B=knee.distanceTo(old)
  const leg=desired.clone().sub(origin),d=clamp(leg.length(),.05,A+B-.0005)
  leg.normalize()
  const along=(A*A-B*B+d*d)/(2*d)
  pole.addScaledVector(leg,-leg.dot(pole)).normalize()
  const mid=origin.clone().addScaledVector(leg,along).addScaledVector(pole,Math.sqrt(Math.max(0,A*A-along*along)))
  const final=rotation(foot)
  aim(thigh,shin,mid)
  aim(shin,foot,desired)
  foot.quaternion.copy(rotation(shin).invert().multiply(new Quaternion().setFromAxisAngle(side,roll)).multiply(final))
  foot.updateWorldMatrix(false,true)
}
// Place five steps along the actual line, including the short return trip
// after a fall. Never drive a foot through its planted interval.
export function approachPose(f,origin,u,length=travel){
  const b=f.r.bones,phase=clamp(u)*5,step=Math.min(4,Math.floor(phase))
  const w=phase-step,k=Math.sin(PI*u),swing=Math.sin(PI*(phase-.44))*k
  const bob=.5-.5*Math.cos(2*PI*w)
  const front=forward(f.yaw),side=v(front.z,0,-front.x)
  const anchor=f.p.clone().add(origin).addScaledVector(front,-length*ease(0,1,u))
  const carrier=f.r.carrier
  carrier.position.addScaledVector(side,.043*swing)
  carrier.position.y-=k*(.033+.028*(1-bob))
  carrier.updateMatrixWorld(true)
  tilt(b.Spine,side,.089*k)
  tilt(b.Spine1,front,-.062*swing)
  tilt(b.Neck,side,-.059*k)
  tilt(b.Head,front,.062*k)
  const prints=[
    [.081,.081,.477*length,.477*length,length+.081,length+.081],
    [-.049,.199*length,.199*length,.755*length,.755*length,length-.049],
  ]
  for(let i=0;i<2;i++){
    const name=i===0?'Left':'Right',s=i===0?1:-1
    const print=prints[i],stride=print[step+1]-print[step]
    const air=stride?Math.sin(PI*w):0
    const goal=anchor.clone().addScaledVector(side,s*(.186-.072*k))
      .addScaledVector(front,lerp(print[step],print[step+1],ease(.02,.98,w)))
    goal.y+=.142+.074*air
    const pole=front.clone().addScaledVector(side,s*.17)
    pole.y=.2
    plant(b,name,goal,pole,-.176*air*Math.cos(PI*w),side)
    const gesture=i===1&&f.kind==='approach'?ease(.4,.73,u)*(1-ease(.8,1,u)):0
    tilt(b[name+'Arm'],side,.27*s*swing-.15*gesture)
    tilt(b[name+'ForeArm'],side,-.146*k-.71*gesture)
    tilt(b[name+'ForeArm'],front,-.38*gesture)
  }
  for(const [key,bone] of Object.entries(b)){
    if(!key.startsWith('FG_Ribbon_'))continue
    bone.rotation.x+=.039*k*Math.cos(phase*PI-Number(key.at(-1))*.68)
  }
  carrier.updateMatrixWorld(true)
}

// Solve each arm on the v005 bones. The elbow uses a downward pole
// and the pad normal controls twist independently of the fingertips.
function reachHand(b,side,dest,pole,fingers,normal,k){
  const hand=side+'Hand'
  const upper=b[side+'Arm'],elbow=b[side+'ForeArm'],wrist=b[hand]
  const origin=point(upper),mid=point(elbow)
  const a=origin.distanceTo(mid),c=mid.distanceTo(point(wrist))
  const axis=dest.clone().sub(origin),len=clamp(axis.length(),.048,a+c-.0002)
  axis.normalize()
  const along=(a*a-c*c+len*len)/(2*len)
  pole.addScaledVector(axis,-pole.dot(axis)).normalize()
  const control=origin.clone().addScaledVector(axis,along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along)))
  const q=rotation(wrist)
  aim(upper,elbow,control)
  aim(elbow,wrist,dest)
  aim(wrist,b[hand+'Middle1'],fingers)
  const dir=point(b[hand+'Middle1']).sub(point(wrist)).normalize()
  const width=point(b[hand+'Index1']).sub(point(b[hand+'Pinky1']))
  const pad=dir.clone().cross(width).normalize()
  if(side==='Right')pad.negate()
  normal.addScaledVector(dir,-normal.dot(dir)).normalize()
  const twist=Math.atan2(dir.dot(pad.clone().cross(normal)),pad.dot(normal))
  const target=rotation(wrist).premultiply(new Quaternion().setFromAxisAngle(dir,twist))
  wrist.quaternion.copy(rotation(elbow).invert().multiply(q.slerp(target,k)))
  wrist.updateWorldMatrix(false,true)
}

// Hold his left cheek when the player stops. The elbow drops below the
// hand while the fingertips find the temple. A new swing interrupts it.
function cradle(b,front,side,k){
  const goal=point(b.Head).addScaledVector(front,.121).addScaledVector(side,.105)
  goal.y-=.129
  const dest=point(b.LeftHand).lerp(goal,k).addScaledVector(front,.204*Math.sin(k*PI))
  const pole=side.clone().multiplyScalar(.61).addScaledVector(front,.293)
  pole.y=-1
  const fingers=goal.add(v(0,.18,0)).addScaledVector(front,-.064).addScaledVector(side,-.017)
  reachHand(b,'Left',dest,pole,fingers,side.clone().negate(),k)
  // The outer sleeve has its own weighted cuff and hanging panel. Keep
  // the panel below the raised forearm instead of flipping into his chin.
  const cuff=b.FG_Sleeve_Left_Cuff,drop=b.FG_Sleeve_Left_Drop
  const drape=(joint,x,y,z,roll)=>{
    const anchor=point(joint).addScaledVector(side,x*k).addScaledVector(front,z*k)
    anchor.y+=y*k
    joint.position.copy(joint.parent.worldToLocal(anchor))
    tilt(joint,front,roll*k)
  }
  drape(cuff,.036,-.021,.038,.89)
  drape(drop,.01,-.046,.081,2.31)
}

// Lift the case from his right sleeve. Keep the tray tied to the palm,
// even if a slap catches the hand on the way up or down.
export function offer(f,k,age){
  const {carrier,bones:b}=f.r,front=forward(f.yaw),side=v(front.z,0,-front.x)
  const beat=Math.sin((age-.51)*2.21)
  const goal=carrier.localToWorld(v(-.203+.006*beat,1.364+.006*beat,.136+.02*beat))
  const dest=point(b.RightHand).lerp(goal,k).addScaledVector(front,.079*Math.sin(k*PI))
  const pole=side.clone().multiplyScalar(-.69).addScaledVector(front,.28)
  pole.y=-1
  const fingers=dest.clone().addScaledVector(side,.146).addScaledVector(front,.119)
  fingers.y-=.014
  const normal=front.clone().multiplyScalar(.219)
  normal.y=1
  const open=ease(0,.43,k)
  reachHand(b,'Right',dest,pole,fingers,normal,open)
  // Relax the two inner fingers underneath the base, with the thumb
  // outside its front edge. The original idle hand curls into the tray.
  const straighten=(name,x,y,z)=>{
    const joint=b['RightHand'+name+'1'],child=b['RightHand'+name+'2']
    const from=point(joint),axis=point(child).sub(from).normalize()
    const desired=side.clone().multiplyScalar(x).addScaledVector(front,z)
    desired.y=y
    const delta=new Quaternion().setFromUnitVectors(axis,desired.normalize())
    spin(joint,new Quaternion().slerp(delta,open))
  }
  straighten('Thumb',.1,.13,.94)
  straighten('Ring',.88,-.18,.48)
  straighten('Pinky',.92,-.06,.42)
  straighten('Middle',.76,-.01,.65)
  const palm=point(b.RightHand).lerp(point(b.RightHandMiddle1),.86)
  palm.y+=.0247
  // The wide panel hangs below the forearm instead of reaching across
  // the gap to the player's fingers.
  const cuff=b.FG_Sleeve_Right_Cuff,drop=b.FG_Sleeve_Right_Drop
  tilt(cuff,side,.27*k)
  tilt(cuff,front,-.2*k)
  tilt(drop,side,.63*k)
  tilt(drop,front,-.47*k)
  return carrier.worldToLocal(palm)
}

// Turn the head before the shoulder and belt. The feet of the standing
// take stay planted. A launch blends into the captured v005 fall instead.
export function recoil(f){
  const b=f.r.bones,t=f.t,air=f.kind==='fly'
  const front=forward(f.yaw),side=v(front.z,0,-front.x)
  const snap=ease(0,.06,t)*(1-ease(.085,air?.287:.275,t))
  const shoulder=ease(.018,.115,t)*(1-ease(.123,air?.265:.323,t))
  const settle=air?0:ease(.209,.33,t)*(1-ease(.345,.57,t))
  const y=v(0,1)
  tilt(b.Spine,front,.145*shoulder-.035*settle)
  tilt(b.Spine1,side,-.12*shoulder+.047*settle)
  tilt(b.Spine2,y,-.335*shoulder)
  tilt(b.Neck,front,.217*snap)
  tilt(b.Neck,y,-.302*snap)
  tilt(b.Head,y,-.712*snap+.119*settle)
  tilt(b.Head,side,-.113*snap+.12*settle)
  tilt(b.RightArm,front,-.384*shoulder)
  tilt(b.LeftArm,side,.235*shoulder)
  tilt(b.LeftForeArm,side,-.46*shoulder)
  for(const name of ['FG_Ribbon_1_1','FG_Ribbon_2_1'])tilt(b[name],front,.43*shoulder-.193*settle)
  if(!air){
    const k=ease(.137,.474,t)*(1-ease(.686,1.027,t))*(1-f.interrupt)
    if(k>.001)cradle(b,front,side,k)
  }
}
