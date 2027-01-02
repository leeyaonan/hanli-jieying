import * as T from 'three'
import {U,V,rng,smooth} from '../scene/math.js'
import noise from '../shaders/noise.glsl?raw'
import {stripGeometry} from './streams.js'

function layer(parent,title,mesh,order){
  mesh.frustumCulled=false
  mesh.renderOrder=order
  mesh.name=title
  parent.add(mesh)
  return mesh
}
export function additive(uniforms,vs,fs,defines={}){
  return new T.ShaderMaterial({
    uniforms,defines,vertexShader:noise+vs,fragmentShader:noise+fs,
    depthWrite:false,transparent:true,blending:T.AdditiveBlending,
    forceSinglePass:true,side:T.DoubleSide,
  })
}
export function strips(parent,title,uniforms,vs,fs,count,slices,seed,order=61,defines={}){
  const g=stripGeometry(count,slices,seed)
  return layer(parent,title,new T.Mesh(g,additive(uniforms,vs,fs,defines)),order)
}
export function flecks(parent,title,uniforms,vs,fs,count,order=62,defines={}){
  const g=new T.BufferGeometry()
  const make=rng(71961+count)
  g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from({length:count*3},make),3))
  return layer(parent,title,new T.Points(g,additive(uniforms,vs,fs,defines)),order)
}

const softVert=`
uniform vec3 uAt;
uniform vec2 uSpan;
varying vec2 place;
varying float dist;
void main() {
  vec4 view=viewMatrix*vec4(uAt,1.);
  dist=-view.z;
  view.xy+=position.xy*uSpan;
  place=position.xy*2.;
  gl_Position=projectionMatrix*view;
}`
const softFrag=`
uniform vec3 uTint;
uniform float uPower,uCore;
varying vec2 place;
varying float dist;
void main(){
  float d=length(place);
  float m=sat(1.-d);
  float glow=m*m*exp(-2.73*d);
  glow+=.27*m*exp(-14.*d);
  glow+=uCore*exp(-d*d*451.);
  gl_FragColor=vec4(uTint,glow*uPower*smoothstep(.047,.137,dist));
}`
export function poolOfLight(parent,name,order=65,ascentPhase=null){
  const u={uAt:U(V()),uTint:U(new T.Color()),uSpan:U(new T.Vector2()),uPower:U(0),uCore:U(0)}
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),additive(u,softVert,softFrag))
  let peak=0
  if(ascentPhase){
    // Both valley glows cross the eye in S028. Use the current view after
    // the lens has settled. Restart from the authored power on each draw.
    const eye=V()
    mesh.onBeforeRender=(_renderer,_scene,camera)=>{
      const depth=-eye.copy(u.uAt.value).applyMatrix4(camera.matrixWorldInverse).z
      u.uPower.value=peak*(1-smooth(0,.095,ascentPhase.value)*(1-smooth(8,119,depth)))
    }
  }
  layer(parent,name,mesh,order)
  mesh.visible=false
  return function place(position,colour,energy,size,core=0,aspect=1) {
    mesh.visible=energy>.0001
    if(!mesh.visible)return
    u.uAt.value.copy(position)
    u.uTint.value.set(colour)
    u.uPower.value=peak=energy
    u.uCore.value=core
    u.uSpan.value.set(size*aspect,size)
  }
}
export function sheet(parent,title,u,vs,fs,nx=160,ny=80,order=62,defines={}){
  return layer(parent,title,new T.Mesh(new T.PlaneGeometry(1,1,nx,ny),additive(u,vs,fs,defines)),order)
}
// Provide one unchanged scalar object per editable curve. No need to
// recompile a material when the appearance or the duration changes.
export function lightsFor(common,keys) {
  const feed={},pairs=keys.split(/\s+/).map(id=>{
    const key='u'+id[0].toUpperCase()+id.slice(1)
    return [id,feed[key]=U(0)]
  })
  return [{...common,...feed},values=>{for(const [id,v] of pairs)v.value=values[id]}]
}
