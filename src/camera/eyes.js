import * as T from 'three'
import {V,rad,clamp,pi,smooth,lerp,pulse,bell} from '../scene/math.js'
import {HALL,HIGH_WATER,RAIL_SCALE,NEAR_PEAK} from '../scene/shared.js'
import {edit} from '../timeline/score.js'
import {curve} from '../timeline/curves.js'
import {direct} from './director.js'
import attendance from '../data/attendance.json'

const yAxis=V(0,1,0)
const offset=V(),look=V(),place=V(),throat=V()
const gimbal={yaw:0,pitch:0,zoom:1}
const ra=new T.Euler(0,0,0,'YXZ'),rb=ra.clone()
const circle=2*pi
function unwrap(theta,ref=0){
  return theta-circle*Math.round((theta-ref)/circle)
}
// Hold onto the same pan direction across 180°. Picking a fresh shortest
// quaternion arc each frame can reverse the move during a live orbit.
const lerpView=(a,b,t,crane=0,transition=null,angular=t,expected=0)=>{
  ra.setFromQuaternion(a.quaternion,'YXZ')
  rb.setFromQuaternion(b.quaternion,'YXZ')
  const delta=unwrap(rb.y-ra.y,transition?.delta??expected)
  if(transition)transition.delta=delta
  a.position.lerp(b.position,t)
  a.position.y+=crane*(t*(1.-t)*4)
  a.rotation.set(lerp(ra.x,rb.x,angular),ra.y+delta*angular,
    ra.z+unwrap(rb.z-ra.z)*angular,'YXZ')
  const s=a.userData.shift??[.5,.5],r=b.userData.shift??[.5,.5]
  if(a.userData.shift||b.userData.shift)a.userData.shift=[lerp(s[0],r[0],t),lerp(s[1],r[1],t)]
  a.fov=lerp(a.fov,b.fov,t)
  a.userData.panorama=lerp(a.userData.panorama||0,b.userData.panorama||0,t)
  a.userData.spread=lerp(a.userData.spread||0,b.userData.spread||0,t)
  a.near=lerp(a.near,b.near,t)
}
const orbit=(where,a,elev,r)=>where.set(Math.sin(a)*Math.cos(elev)*r,Math.sin(elev)*r,Math.cos(a)*Math.cos(elev)*r)
const path=V(),normal=V(),delta=V()
// Bend the chord on the side from which it approaches. A tangent plane
// has a finite slope even on a grazing hit. Keep that side for the whole
// crossing so the camera never hops through the centre of a moving orb.
function bypass(pos,o,id,blend){
  const radius=o.scale
  if(radius<1.)return
  const r=1.082*radius+1.2
  delta.subVectors(pos,o.where)
  const d=delta.length()
  if(d>r*1.84)return
  const sides=blend.detours??=([])
  if(!sides[id]){
    normal.copy(delta).addScaledVector(path,-delta.dot(path))
    if(normal.length()<.08*r){
      normal.crossVectors(path,yAxis)
      if(normal.length()<.001)normal.set(1,0,0)
    }
    sides[id]=normal.clone().normalize()
  }
  const side=sides[id]
  const h=delta.dot(side)
  const gap=(r-(d*d-h*h)*.5/r)-h
  if(gap>0)pos.addScaledVector(side,gap*(1.-smooth(r*1.11,r*1.84,d)))
}
function throughEyes(camera,mu,p,a) {
  const {t}=p
  const yaw=p.heading+rad(a.yaw)
  const pitch=clamp(p.pitch+rad(a.pitch),-1.477,1.481)
  const lowered=smooth(.43,1.407,-pitch)
  const side=smooth(.67,1.73,Math.abs(Math.atan2(Math.sin(yaw-p.heading),Math.cos(yaw-p.heading))))
  const lean=Math.max(lowered,side)
  mu.body.Head.getWorldPosition(throat)
  const front=.198+.023*side
  throat.add(offset.set(-front*Math.sin(yaw),.132-.059*lowered,-front*Math.cos(yaw)))
  camera.position.copy(mu.eye).lerp(throat,lean)
  const step=p.foot*Math.sin(p.stride)
  const airflow=p.speed*(.0047*Math.sin(4.12*t)+.0023*Math.cos(t*7.762))
  const sense=p.senses
  const force=sense?.pressure??0,thud=(sense?.beat??0)*force
  const breathe=sense?.breath??Math.sin(t*1.71)
  const roll=(sense?.shake??0)*(.714*Math.sin(8.14*t)+.286*Math.cos(13.117*t))
  const tremble=(sense?.shake??0)*(.767*Math.sin(9.71*t)+.233*Math.cos(17.21*t))
  camera.position.y+=(.004+.006*force)*breathe+airflow+.009*tremble+.00176*thud
  camera.position.addScaledVector(offset.set(Math.cos(yaw),0,-Math.sin(yaw)),.012*step)
  camera.rotation.set(pitch+.0046*step+.0015*Math.sin(1.47*t)+.0093*tremble+.0021*thud,
    yaw+.0021*step+.0061*roll,p.bank+.0042*step+.0074*roll,'YXZ')
  // The eye stays at the terrace. Open the field again as the gaze
  // leaves the apparition, so looking around still gives full peripheral vision.
  const central=1.-smooth(8,43,Math.hypot(a.pitch,a.yaw-Math.round(a.yaw/360)*360))
  camera.near=.053
  camera.fov=lerp(61,curve(edit.view.first,t),central)+p.speed*3.61
  // Let the gaze follow the last flecks above the ridge. A manual look
  // fades out the small optical push without recentering the viewer.
  if(p.afterword>0){
    const rest=smooth(0.,21.,p.afterword),lift=smooth(16.,23.8,p.afterword)
    camera.fov-=central*3.32*rest
    camera.rotation.x+=central*rad(1.46*rest+1.78*lift)
  }
  const field=edit.view.panorama
  if(t>=field[0][0]&&t<=field.at(-1)[0]){
    // As the wrists pass the waist, follow a few degrees down without
    // moving the eye. Ease out again as the gold light draws attention up.
    const fall=edit.view.settlingGaze
    if(fall&&t>fall[0][0]&&t<fall.at(-1)[0]){
      camera.rotation.x+=central*rad(curve(fall,t,1))
      camera.fov+=central*curve(fall,t,2)
    }
    camera.rotation.y+=central*rad(curve(field,t,2))
    camera.userData.panorama=central*curve(field,t,1)
    camera.userData.spread=central*curve(field,t,3)
  }
}
function clearPlaza(pos,plaza,p){
  if(p.t>6.21||pos.y>plaza[0].position.y+2.83)return
  // Keep free orbit above the courtyard cast when dragged in close.
  // A smooth rise before the head or sleeve remains continuous on reversal.
  let floor=pos.y
  for(const o of plaza){
    const reach=o.role==='K'?.884:.651
    const d=Math.hypot(pos.x-o.position.x,pos.z-o.position.z)
    if(d>reach+1.676)continue
    const top=o.position.y+1.82*o.height+.632
    const above=lerp(o.position.y+.473,top,1.-smooth(reach-.17,reach+1.676,d))
    floor=Math.max(floor,above)
  }
  pos.y=floor
}
function orbitFlight(camera,p,mu,a,plaza){
  const {t}=p
  const yaw=p.heading+t*.168+rad(4.6+a.yaw)
  const pitch=rad(15.6+6.93*Math.sin(.264*t)+a.pitch)
  const arrival=smooth(116.27,118.68,t)
  const dist=(5.94+1.47*p.speed)*a.zoom*(1.-.23*arrival)
  const focus=look.copy(mu.hero.position)
  focus.y+=1.026
  camera.position.copy(focus).add(orbit(offset,yaw,clamp(pitch,-.41,1.24),dist))
  camera.position.y=Math.max(camera.position.y,p.p.y+.518+arrival*5.76)
  clearPlaza(camera.position,plaza,p)
  camera.lookAt(focus);camera.fov=42.11
  camera.near=.102
}
function actorSide(camera,p,mu){
  const {t}=p
  const az=p.heading+pi-1.134+.194*Math.sin(t*.284)
  const drink=pulse(12.669,13.397,14.92,15.736,t)
  const study=pulse(60.51,61.92,68.32,70.44,t)
  const focus=look.copy(mu.hero.position)
  focus.y+=1.286+.187*drink-.157*bell(60.55,1.29,t)
  focus.addScaledVector(offset.set(-Math.sin(p.heading),0,-Math.cos(p.heading)),.096+.154*study+.064*drink)
  const elevation=rad(3.21+Math.sin(t*.319)*4.4-13.3*drink+12.*study)
  camera.position.copy(focus).add(orbit(offset,az,elevation,2.07+.21*p.speed))
  camera.lookAt(focus);camera.fov=32.61+6.7*drink
  camera.near=.108
}
function chase(camera,p,mu){
  const {t}=p
  const r=smooth(1.,9.1,t)
  const distance=14.67+18.1*r+3.3*Math.sin(.321*t)
  const heading=p.heading+.61*Math.sin(t*.117-1.13)+.116
  const elevation=rad(21.3+.6*r+9.38*Math.cos(t*.215)+10.67*smooth(106.,117.,t))
  const focus=look.copy(p.p)
  focus.y+=1.+p.yRise*.81
  camera.position.copy(focus).add(orbit(offset,heading,elevation,distance))
  camera.lookAt(focus);camera.near=.291;camera.fov=43.-4.04*r
}
function orbitSummit(camera,p,focus,a){
  const t=p.t
  const theta=rad(3.31*(t-122.)+a.yaw)
  const angle=rad(clamp(6.41+12.3*Math.cos(t*.114)+a.pitch,-11,61.7))
  const apparition=pulse(194.,200.21,238.6,241.,t)
  const desired=(1142.+91.*Math.sin(t*.177))*a.zoom*lerp(1,RAIL_SCALE,apparition)
  // Once a shoulder or one of the four hot surfaces would fill the
  // lens, continue zooming optically, without going through it.
  let guard=lerp(605.,958.*RAIL_SCALE,apparition)
  for(const o of p.orbs)if(o.scale>.01){
    const reach=o.where.distanceTo(focus)+o.scale+37.
    guard=Math.max(guard,lerp(605.,reach,smooth(0.,34.,o.scale)))
  }
  const distance=Math.max(guard,desired)
  camera.position.copy(focus).add(orbit(offset,theta,angle,distance))
  const side=smooth(.023,.208,1.-Math.cos(theta))
  // At maximum radius the enlarged orbit reaches a wooded spur.
  // Ease over the canopy at low elevation without narrowing the zoom.
  const [x,z,h,width]=NEAR_PEAK
  const gap=Math.hypot(camera.position.x-x,camera.position.z-z)
  const ridge=lerp(h+68,589,smooth(width*.83,width*3.47,gap))
  camera.position.y=Math.max(camera.position.y,589.+side*307.,ridge)
  camera.lookAt(focus)
  camera.near=1.24
  camera.fov=2*Math.atan(Math.tan(rad(53.7)*.5)*desired/distance)*180/pi
}
function closeSummit(camera,p,focus){
  // Track the rising hands from outside the reach of both sleeves.
  const keys=edit.view.close,t=p.t
  const k=lerp(1,RAIL_SCALE,pulse(196.38,202.98,238.62,244.13,t))
  const a=rad(curve(keys,t,1)),d=curve(keys,t,2)*k
  const y0=HIGH_WATER+p.fx.elevation
  camera.position.set(Math.sin(a)*d,y0+(curve(keys,t,3)-HIGH_WATER)*k,Math.cos(a)*d)
  look.set(0,y0+(curve(keys,t,4)-HIGH_WATER)*k,curve(keys,t,5)*k)
  camera.fov=curve(keys,t,6)
  if(p.fx.close){
    const {weight,pose,target}=p.fx.close
    camera.position.lerp(offset.fromArray(pose),weight)
    look.lerp(offset.fromArray(target),weight)
    camera.fov=lerp(camera.fov,pose[5],weight)
  }
  camera.lookAt(look)
  camera.near=1.17
}
function distantSite(camera,p){
  const t=p.t
  const yaw=rad(3.31*Math.sin(t*.106))
  camera.position.copy(HALL)
  camera.position.x+=-1.78+2.74*Math.sin(.139*t)
  camera.position.y+=5.471+1.14*Math.cos(.116*t)
  camera.position.z+=21.32+.38*Math.sin(t*.24)
  // Ground scale stays in the lower quarter of the frame.
  camera.rotation.set(rad(12.56+1.31*Math.sin(t*.291)+3.56*pulse(197.,203.,237.,241.,t)),yaw*.27,0,'YXZ')
  camera.fov=67.2;camera.near=.14
}
function marked(camera,p,mu,args){
  const [x,y,z,pitch,yaw,fov]=args.pose==='ground'?attendance.camera:args.pose
  if(args.relative==='orb'){
    const o=p.orbs[args.index??0]
    const k=Math.max(.1,o.scale)
    camera.position.copy(o.where).add(offset.set(x,y,z).applyAxisAngle(yAxis,o.phase).multiplyScalar(k))
    camera.lookAt(o.where);camera.rotateZ(rad(args.roll??0))
    camera.fov=fov
  }else if(args.relative==='actor'){
    const a=p.heading+pi
    camera.position.copy(mu.hero.position).add(offset.set(x,y,z).applyAxisAngle(yAxis,a))
    camera.lookAt(look.set(...args.target).applyAxisAngle(yAxis,a).add(mu.hero.position))
    camera.fov=fov
  }else{
    const origin=args.relative==='avatar'?p.p:args.relative==='world'?place.set(0,0,0):HALL
    camera.position.copy(origin).add(offset.set(x,y,z))
    camera.rotation.set(rad(pitch),rad(fov===undefined?0:yaw),0,'YXZ')
    camera.fov=fov===undefined?yaw:fov
    if(args.target)camera.lookAt(look.set(...args.target).add(origin))
    if(args.roll)camera.rotateZ(rad(args.roll))
  }
  if(args.near)camera.near=args.near
}
function state() {
  return new T.PerspectiveCamera(53,16/9,.11,22000)
}
export function cameras(stage,mu,plaza){
  const {camera}=stage
  const previous=state(),other=state()
  function choose(c,view,p,args){
    const a=args.orbit||gimbal,f=args.first||gimbal
    const t=p.t
    c.userData.shift=null
    c.userData.panorama=0
    c.userData.spread=0
    c.near=.087
    if(view===1)throughEyes(c,mu,p,f)
    else if(view===5)direct(c,p,mu,args.blend?.plan)
    else {
      const u=view===4?smooth(115.1,120.17,t):smooth(118.84,124.52,t)
      const at=view===4?distantSite:view===3?closeSummit:orbitSummit
      const from=view===4?chase:view===3?actorSide:orbitFlight
      if(u===1)at(c,p,p.summit,a)
      else {
        from(c,p,mu,a,plaza)
        if(u>0){
          at(other,p,p.summit,a)
          if(view===4)lerpView(c,other,u,4.91)
          else {
            // Pan from her to the summit before pulling far away. Crossing
            // the previous look target would flip a lookAt camera vertically.
            const angular=smooth(118.84,122.27,t)
            const travel=smooth(119.68,124.52,t)
            // A reverse orbit may cross the entire valley here. Clear the
            // trees first and, on longer chords, cross above the four orbs.
            let lift=43.
            if(view===2){
              const chord=c.position.distanceTo(other.position)
              lift+=154.*smooth(316,873,chord)+462.*smooth(902,1278,chord)
            }
            lerpView(c,other,travel,lift,null,angular,view===3?-2.17:-1.49)
          }
        }
      }
      if(view===4){
        // The camera descends less quickly than the carpet passing the
        // waterfall. Follow her in the lower third before looking up.
        const lead=edit.view.arrival
        c.rotateX(-rad(curve(lead,t,1)))
        c.fov+=curve(lead,t,2)
      }
    }
  }
  function aim(view,p,args={}){
    if(!args.first)args.first={yaw:args.pose?0:(args.yaw||0),pitch:args.pose?0:(args.pitch||0),zoom:1}
    const {blend}=args
    choose(camera,view,p,args)
    if(blend&&blend.amount<1&&!args.pose){
      if(blend.source){
        const {source}=blend
        previous.position.copy(source.where)
        if(source.avatar)previous.position.add(p.p)
        previous.quaternion.copy(source.rotation)
        previous.fov=source.fov;previous.near=source.near
        previous.userData.shift=source.shift
        previous.userData.panorama=source.panorama||0
        previous.userData.spread=source.spread||0
      } else choose(previous,blend.from,p,args)
      const u=smooth(0,1,blend.amount)
      const distance=previous.position.distanceTo(camera.position)
      const height=distance>189?Math.min(642.,distance*.269):Math.min(6.25,distance*.34)
      if(distance>1)path.subVectors(camera.position,previous.position).normalize()
      lerpView(camera,previous,1.-u,height,blend)
      if(u>0&&distance>1){
        path.y+=height*4.*(1.-2.*u)/distance
        path.normalize()
        for(let j=0;j<p.orbs.length;j++)bypass(camera.position,p.orbs[j],j,blend)
        bypass(camera.position,p.nucleus,4,blend)
      }
    }
    if(args.pose)marked(camera,p,mu,args)
    if(view!==1||args.pose){
      camera.rotation.y+=rad(args.yaw||0);camera.rotation.x+=rad(args.pitch||0)
    }
    // On narrower screens frame the gesture to its horizontal field.
    // Legacy close shots and free look retain the regular vertical field.
    const aspect=camera.aspect,data=camera.userData
    if(args.pose){data.panorama=0;data.spread=0}
    data.rawFov=camera.fov
    data.rawPanorama=data.panorama
    const raw=camera.fov*(args.zoom||1)
    const normal=!args.pose&&aspect<1.46?Math.min(91,raw*(1.+.451*smooth(1.46,.5,aspect))):raw
    camera.fov=normal
    if(data.spread>0){
      const wide=Math.tan(rad(raw)*.5)
      // The joined sleeves need less width than the two open palms.
      const width=lerp(1.11,16/9,smooth(209.76,210.32,p.t))
      const vertical=2*Math.atan(wide*width/Math.max(.417,aspect))*180/pi
      camera.fov=lerp(normal,Math.min(149,Math.max(normal,vertical)),data.spread)
      // On ultra-wide displays the head must keep the same amount of sky.
      // Hold the central field when the horizontal span grows beyond 16:9.
      if(aspect>16/9){
        const d=data.panorama
        const k=(1+d)/(1+d*Math.hypot(1,wide*16/9))
        data.panorama=(1-k)/Math.max(.00001,k*Math.hypot(1,wide*aspect)-1)
      }
    }
    const anchor=args.anchor||camera.userData.shift
    if(anchor){
      const [x,y]=anchor,w=camera.aspect*1024
      camera.setViewOffset(w,1024,(.5-x)*w,(.5-y)*1024,w,1024)
    }else if(camera.view?.enabled)camera.clearViewOffset()
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    const d=camera.position.distanceTo(mu.head)
    mu.fabric.update(d<.375||view===1&&!args.pose&&!blend,p.wind)
  }
  return {aim}
}
