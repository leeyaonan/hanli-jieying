// All wrist targets are in Mu's local space. +Z points forward, -X to
// her right. The same open palm makes contact on both releases.
import {Matrix4,Quaternion} from 'three'
import {v,clamp,lerp,ease,PI} from './arena.js'

export function basis(axis,palm){
  const y=axis.clone().normalize(),z=palm.clone().cross(y).normalize(),x=y.clone().cross(z)
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x,y,z))
}
function hand(x,y,z,dx,dy,dz,nx,ny,nz,grip=0,pole=0){
  return {p:v(x,y,z),q:basis(v(dx,dy,dz),v(nx,ny,nz)),grip,pole}
}
function frame(yaw,lean,shift,step,R,L,roll=0){
  return {yaw,lean,shift,step,R,L,roll}
}
function blendHand(a,b,k){
  return {p:a.p.clone().lerp(b.p,k),q:a.q.clone().slerp(b.q,k),grip:lerp(a.grip,b.grip,k),pole:lerp(a.pole,b.pole,k)}
}
export function mix(a,b,k){
  if(k<=0)return a
  if(k>=1)return b
  return frame(lerp(a.yaw,b.yaw,k),lerp(a.lean,b.lean,k),lerp(a.shift,b.shift,k),
    lerp(a.step,b.step,k),blendHand(a.R,b.R,k),blendHand(a.L,b.L,k),lerp(a.roll,b.roll,k))
}
export const idle=frame(-.069,.004,0,.06,
  hand(-.232,.914,.075,.11,-1,.21,1,.05,-.22,.16,.08),
  hand(.229,.932,.134,-.22,-.94,.31,-1,.09,-.3,.21,.09),.012)
export const ready=frame(-.18,.034,.006,.32,
  hand(-.212,1.215,.363,.19,.55,.88,.91,-.3,-.27,.12,.14),
  hand(.216,1.192,.402,-.28,.47,.91,-.93,-.32,-.36,.19,.19),.019)
const counter=hand(.144,1.239,.292,-.84,.63,.21,-.27,-.14,-1,.08,.24)
const brace=hand(.173,1.089,.201,-.4,-.11,.83,-.68,-.44,-.1,.19,.29)
const raised=frame(-.342,.057,-.016,.344,
  hand(-.422,1.464,.279,-.19,.84,.8,1,.15,.22,0,.93),counter,.071)
const cocked=frame(-.612,.088,-.029,.577,
  hand(-.526,1.497,.113,-.37,.88,.67,.88,.05,.6,0,1),counter,.082)
const drive=frame(.073,.189,.032,.49,
  hand(-.381,1.485,.479,-.32,1,.417,.72,-.136,.77,0,.99),counter,.005)
const contact=frame(.663,.291,.096,.52,
  hand(-.069,1.538,.675,.03,1,.235,.69,-.212,.76,0,.93),brace,-.093)
const follow=frame(.825,.252,.059,.516,
  hand(.302,1.444,.475,.54,.69,.53,.89,-.45,-.35,0,.83),brace,-.168)
const finish=frame(.966,.193,.056,.63,
  hand(.355,1.364,.392,.83,-.25,.71,.51,-.43,-.74,0,.6),brace,-.211)
const flick=frame(.566,.114,.017,.431,
  hand(.202,1.284,.381,.89,-.46,.34,.16,-.5,-.94,.07,.27),brace,-.104)
const lower=frame(-.014,.045,.008,.323,
  hand(-.127,1.121,.377,.11,-.35,1,.84,-.29,-.41,.16,.16),ready.L,.019)

export const fullWind=.74
// Number of revolutions. Accelerate smoothly from 1.25 to 2.05 turns/s.
// The audio and air trace use this same phase, even after a long hold.
export function turns(t){
  const x=clamp(t/fullWind)
  return 1.25*t+.8*(fullWind*.5*x*x+Math.max(t-fullWind,0))
}
function wind(a){
  const t=a.t
  // Spend more of each revolution in view, then accelerate past the back.
  // From the low hand, sweep behind the shoulder, over the top, then
  // forward and down. Right at the crest the palm moves toward Feng.
  const beat=-2*PI*turns(t)-1.94
  const theta=beat-.568*Math.sin(beat)
  const s=Math.sin(theta),c=Math.cos(theta),front=Math.max(0,c)
  // The shoulder rolls forward with the arm. Keep the backswing outboard
  // of her hair. Fingers trail the arm by a fraction of a turn.
  const r=hand(-.365+.133*front-.091*s,1.406+.426*s,.095+.421*c+.069*front,
    -.235,s+.215*c,c-.215*s,1,.06,.07,0,.81)
  const pose=frame(-.284+.418*c,.072+.117*c,.013+.029*c,.535,
    r,hand(.234,1.271-.054*s,.379-.066*c,-.62,.46,.59,-.74,-.1,-.63,.07,.29),.12*s+.016)
  const weight=ease(0,.136,t)
  const key=mix(a.from||ready,pose,weight)
  return {...key,R:{...key.R,wind:{s,c,weight}}}
}

// A click and a release share the fast outside-in cut across the cheek.
// On release, go via the outside of the shoulder from any winding angle.
export function stance(a,guard=1){
  if(!a)return idle
  if(a.kind==='wind')return wind(a)
  const k=a.power||0,pre=a.touch-.069
  const held=mix(raised,cocked,k)
  if(a.releasePose&&a.t<pre)return held
  const slap={...contact,R:{...contact.R,p:contact.R.p.clone()}}
  if(a.fit)slap.R.p.add(a.fit)
  const through=mix(follow,finish,k)
  const keys=[[0,a.from||ready],[pre,held],[a.touch-.036,drive],[a.touch,slap],
    [a.touch+.082+.015*k,through],[a.touch+.16+.047*k,flick],[a.end-.084,lower],[a.end,mix(idle,ready,guard)]]
  for(let i=1;i<keys.length;i++){
    const [t0,from]=keys[i-1],[t1,to]=keys[i]
    if(a.t>t1)continue
    const u=clamp((a.t-t0)/(t1-t0))
    const t=i===2?u**1.61:i===3?u**1.22:i===4?1-(1-u)**2.21:u*u*(3-2*u)
    return mix(from,to,t)
  }
  return keys.at(-1)[1]
}
