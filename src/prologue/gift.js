import {BoxGeometry,Color,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,SphereGeometry,TorusGeometry} from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {ease,PI} from './arena.js'

// The case only appears in the offering gesture. Build the inlay once,
// in millimetres, and draw the tray, hinged lid and three pills in 3 calls.
export function pillCase(parent){
  const prop=new Group(),parts=[]
  const wood=0x173c41,gilt=0xcda05c,edge=0x866341
  function place(geom,x,y,z,color){
    const g=geom.translate(x,y,z)
    const n=g.attributes.position.count,c=new Color(color),data=new Float32Array(3*n)
    for(let i=0;i<n;i++)c.toArray(data,i*3)
    g.setAttribute('color',new Float32BufferAttribute(data,3))
    parts.push(g)
  }
  const box=(x,y,z,w,h,d,c)=>place(new BoxGeometry(w,h,d),x,y,z,c)
  const ring=(x,y,z,r,w,angle=0)=>place(new TorusGeometry(r,w,5,32).rotateX(angle),x,y,z,gilt)
  function assemble(params){
    const mesh=new Mesh(mergeGeometries(parts),new MeshStandardMaterial({vertexColors:true,...params}))
    parts.length=0
    prop.add(mesh)
    return mesh
  }
  prop.name='三枚灵丹'
  parent.add(prop)
  prop.visible=false
  const lacquer={roughness:.48,metalness:.17}
  box(0,10,0,173,20,78,wood)
  box(0,2.4,0,174,2.4,79,edge)
  box(0,19,0,174,2,79,gilt)
  box(0,20,0,168,1,73,wood)
  box(0,20.6,0,161,1,67,0x993546)
  for(const s of [-1,1]){
    box(80*s,10,39,5,19,2,edge)
    box(84*s,10,38,4,19,3,gilt)
  }
  box(0,14,40,16,9,2,gilt)
  box(0,13,41,8,10,2,edge)
  for(const x of [-53,0,53])ring(x,21.4,0,13,.86,PI/2)
  assemble(lacquer)
  box(0,39,-4,173,78,9,wood)
  box(0,39,1,168,74,1,gilt)
  box(0,39,2,165,71,1,0x112c33)
  box(0,39,2.6,155,61,1,edge)
  box(0,39,3.3,152,58,1,wood)
  for(const s of [-1,1]){
    box(49*s,39,4,42,.95,.9,edge)
    ring(22*s,39,4,3,.65)
  }
  ring(0,39,4,16,.78)
  for(let i=0;i<6;i++)ring(7*Math.sin(i*PI/3),39+7*Math.cos(i*PI/3),4,6,.54)
  // The lid is hollow. The inset motif clears the stones before it tilts.
  for(const s of [-1,1]){
    box(84*s,39,11,5,78,22,wood)
    box(0,39+37*s,11,166,4,22,wood)
    box(84*s,39,20,5.4,78,1.35,gilt)
    box(0,39+37*s,20,166,4.6,1.35,gilt)
  }
  const lid=assemble(lacquer)
  lid.geometry.translate(0,0,-22)
  lid.position.set(0,21.8,-39)
  for(const x of [-53,0,53])place(new SphereGeometry(10.1,20,14),x,25.6,0,0x86cce0)
  const pills=assemble({metalness:.12,roughness:.21,emissive:0x49abc8})
  function update(hand,k){
    prop.visible=k>.24
    if(!prop.visible)return
    prop.position.copy(hand)
    prop.rotation.set(.157+.065*k,.08,-.05*(1-k),'YXZ')
    prop.scale.setScalar(.001*ease(.24,.596,k))
    lid.rotation.x=1.57-1.89*ease(.61,.984,k)
    pills.material.emissiveIntensity=.6+.43*ease(.78,1,k)
    prop.updateMatrixWorld(true)
  }
  return update
}
