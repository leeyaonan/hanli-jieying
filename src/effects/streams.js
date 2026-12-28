import * as T from 'three'
import noise from '../shaders/noise.glsl?raw'
import {rng,U,V,smooth,pulse,clamp,groupUniforms,updateUniforms} from '../scene/math.js'
import {HIGH_WATER,HERO_UNIT} from '../scene/shared.js'
import {createSurge} from './surge.js'
import {emitSurface} from './glints.js'
import flowVert from '../shaders/stream.vert.glsl?raw'
import flowFrag from '../shaders/stream.frag.glsl?raw'

// A strip retains depth throughout its length. Nearby folds pass in front of
// the shoulders. Distant folds are hidden by the figure, hills or pavilions.
export function stripGeometry(n,segments,seed) {
  const g=new T.InstancedBufferGeometry(),r=rng(seed)
  const p=[],ix=[]
  for(let i=0;i<=segments;i++){
    const u=i/segments
    p.push(u,-1,0,u,1,0)
    if(i!==0)ix.push(i*2-2,i*2-1,i*2,i*2-1,i*2+1,i*2)
  }
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setIndex(ix)
  const seeds=Float32Array.from({length:n*4},r)
  const salt=Float32Array.from({length:n*4},r)
  for(let j=0;j<n;j++)seeds[4*j]=(j+r())/n
  g.setAttribute('aRand',new T.InstancedBufferAttribute(seeds,4))
  g.setAttribute('aVary',new T.InstancedBufferAttribute(salt,4))
  g.instanceCount=n
  return g
}
export function spiritStreams(stage,params,model) {
  const {s,scene}=stage
  const un={...s,...groupUniforms(params.emanation,'uFx'),uCenter:U(V(0,HIGH_WATER,0)),
    uInward:U(0),uOutward:U(0),uTide:U(0),uRetract:U(0),uAfter:U(0)}
  // Use the bridge between the two lids as a moving reference. Thin
  // foreground filaments fade on their way across the face, even in orbit.
  const face=model.meshes.find(m=>m.geometry.hasAttribute('_profile'))
  let bridge=0,best=Infinity
  if(face){
    const a=face.geometry.attributes,p=V()
    for(let i=0;i<a.position.count;i++){
      if(a._profile.getX(i)<.75)continue
      p.fromBufferAttribute(a.position,i)
      const h=(p.y-1.24)*.8660254+.5*(p.z+.052)
      const d=(p.x-.05)**2+(h-.228)**2
      if(d<best){best=d;bridge=i}
    }
  }
  un.uBrow=U(V())
  function readBrow(point){
    if(face&&isFinite(best))face.localToWorld(face.getVertexPosition(bridge,point))
    else point.copy(s.uFocus.value)
  }
  // Before the figure rises, the original streams retain the last visible
  // brow. A backwards seek must not retain the optional portrait's tilt.
  let baseBrow
  function rememberBrow(){readBrow(baseBrow??=V())}
  const surge=createSurge(stage,un)
  const glints=emitSurface(scene,model.meshes.find(m=>m.isSkinnedMesh),un)
  function layer(mode,n,order,wide=false) {
    const mat=new T.ShaderMaterial({
      uniforms:un,defines:{KIND:mode,WIDE:wide?1:0},depthWrite:false,transparent:true,
      blending:T.AdditiveBlending,forceSinglePass:true,side:T.DoubleSide,
      vertexShader:noise+flowVert,fragmentShader:noise+flowFrag,
    })
    const strip=new T.Mesh(stripGeometry(n,wide?68:84,50017+mode*103+(wide?1:0)),mat)
    strip.renderOrder=order
    strip.frustumCulled=false
    strip.name=['入谷','开眼','泄光','周身灵丝'][mode]
    scene.add(strip)
    return strip
  }
  const layers=[[layer(0,118,50),layer(0,36,50,true)],[layer(1,216,51),layer(1,114,50,true)],
    [layer(2,256,51),layer(2,116,50,true)],[layer(3,96,48),layer(3,44,48,true)]]
  return {rememberBrow,sync(){updateUniforms(params.emanation,un,'uFx')},
    update(a){
      const t=a.t
      if(a.vis>.001)readBrow(un.uBrow.value)
      else if(baseBrow)un.uBrow.value.copy(baseBrow)
      un.uInward.value=t<0?0:(1.-smooth(4.65,10.35,t))
      un.uOutward.value=pulse(17.89,19.42,20.96,25.2,t)
      un.uTide.value=pulse(42.03,45.8,48.93,53.04,t)
      un.uRetract.value=smooth(48.77,53.17,t)
      un.uAfter.value=pulse(4.93,9.46,39.2,46.39,t)*(.86+.39*smooth(16,21,t))+.17*a.release
      const visibility=[un.uInward,un.uOutward,un.uTide,un.uAfter]
      layers.forEach((pair,i)=>{for(const strip of pair)strip.visible=visibility[i].value>.0001})
      glints.update(a);surge(a)
    }}
}
