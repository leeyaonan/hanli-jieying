import {Quaternion,Euler} from 'three'
import {V,clamp,smooth,pulse,rad} from '../scene/math.js'
import {armTime} from './recovery.js'
import {curve} from '../timeline/curves.js'

// The standing seal turns over the supporting palm, releases and descends.
// Unwrap the original guide's axial rotation. Follow the returning arm back
// into a neutral wrist instead of rolling through another full revolution.
const twist=[
  [0,-43],[10.85,-43],[12.85,-60],[15.77,-76],[16.86,-80],
  [17.41,-64],[18.04,8],[18.96,41],[20.68,46],[23.74,51],
  [27.4,56],[30.4,53],[32.94,46],[35.51,1],[37.98,-57],[48,-53],
]

// X points down the digit, Y towards the thumb and Z out of the back
// of the hand. Each row is three flexion angles, spread, then opposition.
// Each digit has its own release time relative to the standing seal.
const digits=[
  ['Index',  [-5,2,0,-1.9,0], [-3,17,5,9,0], [10,14,5,2,0]],
  ['Middle', [-3,0,-2,.1,0],  [0,18,6,2,0],  [11,21,7,1,0]],
  ['Ring',   [57,78,36,0,0],  [1,18,10,-5.2,0],   [15,24,11,-2,0]],
  ['Little', [61,76,32,-2,0], [1,14,8,-10.5,0],   [19,26,13,-6,0]],
  ['Thumb',  [9,19,7,-28,-34],[-14,6,0,-8,-4],[2,6,9,-4,-14]],
]

// The support hand is fitted to PalmL in Blender. Its local X points
// down each finger as on the right, but Y points towards the little finger.
// Rows: MCP / PIP / DIP flexion, splay and thumb opposition in degrees.
const support=[
  ['Index',  [5,7,3,1,-1],  [0,11,5,4.8,0],     [9,15,9,1,0]],
  ['Middle', [4,9,5,0,0],   [0,13,6,1.6,0],     [13,20,10,0,0]],
  ['Ring',   [5,11,5,-1,0], [2,15,7,-2.3,0],    [16,23,13,-2,0]],
  ['Little', [7,12,7,-2,0], [4,17,8,-6,0],   [18,27,13,-5,0]],
  ['Thumb',  [-9,8,5,-25,-32],[-12,6,0,-14,-9],[0,10,8,-9,-16]],
]

function supportingHand(find) {
  if(!find('MiddleL3'))return
  const chains=support.map(([key,...angles],i)=>({
    chain:[1,2,3].map(n=>{const b=find(key+'L'+n);return [b,b.quaternion.clone()]}),
    lag:i===4?.044:i*.084,thumb:i===4,angles,
  }))
  const q=new Quaternion(),rot=new Euler()
  return t=>{
    const press=pulse(11.27,14.69,16.62,17.98,t)
    for(const {chain,lag,thumb,angles:[seal,open,rest]} of chains){
      const stretch=smooth(16.81+lag,19.58+lag,t)
      const fall=smooth(31.86+lag,37.96+lag,t)
      const angle=(i,u)=>rad(seal[i]+u*(open[i]-seal[i])+fall*(rest[i]-open[i]))
      const touch=rad(press*(thumb?3.5:-1.5))
      for(let i=0;i<3;i++){
        const [b,bind]=chain[i]
        const flex=angle(i,i?smooth(16.81+lag+.13*i,19.58+lag+.13*i,t):stretch)
        const a=i?rot.set(0,flex,0):rot.set(-angle(4,stretch),flex+touch,-angle(3,stretch))
        b.quaternion.copy(bind).multiply(q.setFromEuler(a))
      }
    }
  }
}

export function articulate(model,source,settle){
  const bones=model.meshes[0]?.skeleton?.bones||[]
  const find=name=>bones.find(b=>b.name===name)
  const pressLeft=supportingHand(find)
  const hand=find('CarpalR'),guide=find('PalmR')
  if(!hand||!guide)return source
  const base=hand.quaternion.clone(),neutral=base.clone().invert()
  const length=hand.userData.length,center=hand.position.clone()
  const bind=new Quaternion().fromArray(hand.userData.guide)
  const rails=bones.filter(b=>/^BendR\d+$/.test(b.name))
    .map(b=>{
      const d=b.userData.axial
      return {b,d,u:.5+.5*d/length,weight:smooth(-.355,-.048,d)}
    })
  const fingers=digits.map(([k,...angles],i)=>({
    bones:[1,2,3].map(n=>find(k+'R'+n)),angles,lag:i===4?.12:i*.051,straight:i<2,thumb:i===4,
  }))
  const aim=new Quaternion(),swing=new Quaternion(),r=new Quaternion()
  const x=V(1,0,0),dir=V(),v=V(),angles=new Euler()
  function orient(b,u,roll){
    b.quaternion.copy(base)
    if(u>0){
      v.copy(x).lerp(dir,u).normalize()
      b.quaternion.multiply(r.setFromUnitVectors(x,v))
    }
    b.quaternion.multiply(r.setFromAxisAngle(x,roll))
  }
  return (sample,phase,clock)=>{
    source(sample,phase,clock)
    const t=armTime(clock,settle,.156)
    pressLeft?.(armTime(clock,settle,.28))
    // Hand and guide are siblings in the forearm frame. No camera-space
    // corrections, no accumulation on top of the previous render.
    aim.copy(neutral).multiply(guide.quaternion).multiply(bind)
    dir.copy(x).applyQuaternion(aim)
    const bend=Math.acos(clamp(dir.x,-1,1))
    const wide=pulse(18.17,21.78,31.59,36.24,t)
    // Ease into the wrist limit without a velocity discontinuity.
    const limit=rad(81.4),zone=rad(9.6)
    const a=clamp((bend-limit+zone)/(2*zone),0,1)
    const angle=(Math.min(bend,limit+zone)-zone*a*a)*(1.+.047*wide)
    swing.setFromUnitVectors(x,dir)
    r.identity().slerp(swing,angle/Math.max(bend,1e-5))
    dir.copy(x).applyQuaternion(r)
    const roll=rad(curve(twist,t))
    orient(hand,1,roll)
    for(const {b,u,weight} of rails){
      orient(b,u,roll*weight)
      // Carry the observed wrist surface around a quadratic centreline.
      // At either end its tangent is the axis of the neighbouring bone.
      if(u>0)b.position.copy(x).multiplyScalar(-length*(1-u)**2)
        .addScaledVector(dir,length*u*u).applyQuaternion(base).add(center)
    }
    const press=pulse(12.14,14.64,16.68,17.97,t)
    for(const {bones:[a,b,c],angles:[seal,open,relax],lag,straight,thumb} of fingers){
      const drop=smooth(31.37+lag,36.85+lag,t)
      const spread=smooth(16.89+lag,19.39+lag,t)
      const pip=smooth(16.91+lag,19.45+lag,t)
      const tip=smooth(17.08+lag,19.58+lag,t)
      const pose=(i,u)=>rad(seal[i]+u*(open[i]-seal[i])+drop*(relax[i]-open[i]))
      const settle=rad((thumb?1.6:-3.2)*pulse(19.03,20.65,21.54,24.83,t-2.5*lag))
      const hold=straight?rad(9.3*press):0
      a.quaternion.setFromEuler(angles.set(pose(4,spread),pose(0,spread)-hold+settle,pose(3,spread),'XYZ'))
      b.quaternion.setFromEuler(angles.set(0,pose(1,pip),0))
      c.quaternion.setFromEuler(angles.set(0,pose(2,tip),0))
    }
    hand.parent.updateMatrixWorld(true)
  }
}
