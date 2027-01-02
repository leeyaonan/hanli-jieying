import * as T from 'three'
import {U,V,clamp} from '../scene/math.js'
import {edit} from '../timeline/score.js'
import vertexShader from '../shaders/wine.vert.glsl?raw'
import fragmentShader from '../shaders/wine.frag.glsl?raw'

// One indexed surface for the jet and the beads that pinch off at its ends.
// x is phase around the stream, y is time of flight. The last four bands
// travel independently. No accumulation, also when stepping backwards.
function stream(){
  const verts=[],index=[]
  function band(sides,rows,id){
    const first=verts.length/3
    for(let i=0;i<=rows;i++)for(let j=0;j<sides;j++){
      verts.push(j/sides,i/rows,id)
      if(i===rows)continue
      const a=first+i*sides+j,b=first+i*sides+(j+1)%sides
      index.push(a,b,a+sides,b,b+sides,a+sides)
    }
  }
  band(28,119,0)
  for(let i=1;i<=4;i++)band(16,12,i)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(verts,3))
  g.setIndex(index)
  return g
}
export function pourWine(scene,s,hero,neck,head,lipAnchor,drops){
  const [start,rise,fade,end]=edit.arms.wine
  const mouth=V(),axis=V(),lip=V()
  const rotation=new T.Quaternion()
  const beads=drops.map(()=>new T.Vector4())
  const u={uBead:U(beads),uSunVec:s.uSunVec,uAge:U(0),uPour:U(new T.Vector4(start,rise,fade,end)),
    uAim:U(mouth),uAxis:U(axis),uFlight:U(0),uBehind:U(null),uPx:U(new T.Vector2())}
  const mat=new T.ShaderMaterial({vertexShader,fragmentShader,uniforms:u,
    transparent:true,depthWrite:false})
  const mesh=new T.Mesh(stream(),mat)
  mesh.name='玉壶酒线'
  mesh.frustumCulled=false
  mesh.renderOrder=84
  scene.add(mesh)
  // Only sample the live HDR colour, before bloom, over the short pour.
  // The copy includes mountains, the rim and moving clouds, in every camera.
  mesh.onBeforeRender=renderer=>{
    const target=renderer.getRenderTarget()
    if(!target)return
    const {width:w,height:h}=target
    const map=u.uBehind.value
    if(!map||map.image.width!==w||map.image.height!==h){
      map?.dispose()
      const next=new T.FramebufferTexture(w,h)
      next.type=target.texture.type
      next.magFilter=next.minFilter=T.LinearFilter
      u.uBehind.value=next
      u.uPx.value.set(1/w,1/h)
    }
    renderer.copyFramebufferToTexture(u.uBehind.value)
  }
  return (t,partLips)=>{
    mesh.visible=t>=start-.008&&t<end+.284&&neck.visible
    if(!mesh.visible)return
    u.uAge.value=t
    // Distances in metres. The stream starts inside the metal bevel.
    // Shift the wetted contact towards the lower part of the 16 mm bore.
    mesh.position.set(0,.0938,0).applyMatrix4(neck.matrixWorld)
    axis.set(0,1,0).transformDirection(neck.matrixWorld)
    lip.set(0,-1,0).addScaledVector(axis,axis.y).normalize()
    mesh.position.addScaledVector(lip,.00172)
    // Lip is the v004 anchor. The lower lip shifts a few millimetres as
    // PartLips opens, measured in the rotated head frame.
    lip.set(0,(-.53-3.07*partLips)*.001,-.00143).applyQuaternion(head.getWorldQuaternion(rotation))
    lipAnchor.getWorldPosition(mouth).add(lip).sub(mesh.position)
    // Launch samples are in the rider's frame. The last drops have
    // left the metal rim and must not swing sideways with the wrist.
    for(let i=0;i<beads.length;i++){
      const {start,duration}=drops[i]
      lip.copy(start).applyMatrix4(hero.matrixWorld).sub(mesh.position)
      beads[i].set(lip.x,lip.y,lip.z,duration)
    }
    // Choose launch speed from the nozzle inclination and spout-to-lip
    // chord. Limit the flight time when the bottle is being turned back.
    const h=Math.hypot(mouth.x,mouth.z)
    const fall=-mouth.y+h*axis.y/Math.max(.24,Math.hypot(axis.x,axis.z))
    u.uFlight.value=Math.sqrt(2*clamp(fall,.037,.104)/9.81)
  }
}
