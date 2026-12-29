import {curve} from '../timeline/curves.js'
import {rad,clamp} from '../scene/math.js'

// Inspection views in the head frame. Left / right refer to the direction
// the nose points on screen. All views work with the original head hidden.
export const views=[
  ['front','正面',0,0],['l30','左 30°',30,0],['l45','左 45°',45,0],
  ['l60','左 60°',60,0],['l75','左 75°',75,0],['left','左侧',90,0],
  ['l135','左后',135,0],['back','背面',180,0],['r135','右后',-135,0],
  ['right','右侧',-90,0],['r75','右 75°',-75,0],['r60','右 60°',-60,0],
  ['r45','右 45°',-45,0],['r30','右 30°',-30,0],
  ['high','俯视',15,30],['low','仰视',15,-25],['top','发髻',130,37]
]

// Estimate of the side shot. An unconstrained four-point fit at 94° hid
// the eye behind the brow and put the shoulder directly under the chin.
// Keep the near eye visible and track the jaw, ear and shoulder through the nod.
// Frame, yaw, elevation, roll, scale in 720×405, horizontal & vertical centre.
const profileKeys=[
  [19310,81.5,-9,-7.4,.445,456.8,118.0],
  [19321,82,-9,-7.85,.4593,457,119.6],
  [19334,82.5,-9,-8.15,.466,457.3,123.1],
  [19340,82.5,-9,-9,.471,458,125.3],
  [19345,81.7,-8.5,-12.4,.474,451.4,127.3],
  [19350,80,-8,-18.3,.481,439.2,130.4],
  [19356,78,-7,-25.5,.491,425,135],
  [19367,79,-7,-30.3,.506,410,142.3]
]
export function sideView(frame){
  if(frame<19310||frame>=19368)return
  return [1,2,3,4,5,6].map(i=>curve(profileKeys,frame,i))
}
// Single-frame studies only. Never interpolate across an edit, and never
// flash these still cameras during playback. The rear views are approximate.
const portraits={
  18855:[1.8,2.8,1.25,0.415,368,116],
  18941:[1.2,5.5,-0.3,0.784,368,148],
  19074:[0,-33,-0.5,0.363,351,138],
  19175:[34,-18,-17,0.183,357.5,103],
  19203:[41,-18,-21,0.188,375.5,96.6],
  19253:[138,-19,-16,0.17,401,106],
  19287:[171,-10,-1,0.134,364,119],
  19412:[-3,4.5,-7,0.204,372,70]
}
export function matchedView(frame,paused){
  return sideView(frame)||(paused?portraits[Math.floor(frame+.0001)]:undefined)
}
export function orbitView(yaw,pitch){
  return [yaw,pitch,0,.628,360,198]
}
export function placePortrait(camera,anchor,[yaw,pitch,roll,scale,x,y],offsets){
  const az=rad(yaw+offsets.yaw),el=rad(clamp(pitch+offsets.pitch,-82,82))
  const eye=camera.position,distance=1450
  anchor.updateWorldMatrix(true,false)
  const center=anchor.localToWorld(eye.clone().set(0,198/665,0))
  eye.set(distance*Math.sin(az)*Math.cos(el),198+distance*Math.sin(el),distance*Math.cos(az)*Math.cos(el))
  anchor.localToWorld(eye.multiplyScalar(1/665))
  camera.up.set(0,1,0).transformDirection(anchor.matrixWorld)
  camera.lookAt(center)
  camera.rotateZ(rad(roll))
  camera.up.set(0,1,0)
  camera.fov=2*Math.atan2(405*offsets.zoom,2*distance*scale)*180/Math.PI
  camera.updateProjectionMatrix()
  // Only this render uses the shifted optical centre. The project's useLens
  // rebuilds the projection on every draw, including seeks past the cut.
  camera.projectionMatrix.elements[8]=1-x/360
  camera.projectionMatrix.elements[9]=y/202.5-1
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
}
