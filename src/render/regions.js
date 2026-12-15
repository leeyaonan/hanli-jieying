import {Box3,BufferGeometry,InstancedBufferGeometry,InstancedBufferAttribute,Group,Mesh,Sphere,Vector3} from 'three'

// Static mountains and groves are created once. Leave the original geometry
// intact for ray tests. Each vertex or instance keeps the same world-space
// attributes, and only the index lists or instance ranges are partitioned.
import {stoneDetail} from './detail.js'
const valley=[[-3800,-1500,-506,338,1570,3800],[-3600,-1550,-370,525,1346,2460,3918]]
const route=[[-2371,-1570,-736,-58,669],[2311,3170,3846,4404]]
const spurs=[[-550,-360,-105,-32,32,115,481],[204,538,956,1165,1212,1243,1280]]
const tier=(breaks,n)=>breaks.findLastIndex(x=>n>=x)+1
const v=new Vector3()
function blockTable([columns,rows]){
  const list=[]
  const find=(x,z)=>{
    const key=tier(columns,x)+tier(rows,z)*(columns.length+1)
    return list[key]??={ids:[],box:new Box3()}
  }
  return {list,find}
}
function splitStone(source,grid){
  const {list,find}=blockTable(grid)
  const {attributes,index}=source
  const positions=attributes.position
  for(let i=0;i<index.count;i+=3){
    const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
    v.fromBufferAttribute(positions,a)
    const {ids,box}=find(v.x,v.z)
    ids.push(a,b,c)
    box.expandByPoint(v)
    box.expandByPoint(v.fromBufferAttribute(positions,b))
    box.expandByPoint(v.fromBufferAttribute(positions,c))
  }
  return list.filter(Boolean).map(({ids,box})=>{
    const g=new BufferGeometry()
    for(const [name,attr] of Object.entries(attributes))g.setAttribute(name,attr)
    g.setIndex(ids)
    return {g,box:box.expandByScalar(1),levels:stoneDetail(g)}
  })
}
function splitLeaves(source,grid){
  const {list,find}=blockTable(grid)
  const {attributes}=source
  const roots=attributes.iAnchor||attributes.iRoot
  for(let i=0;i<roots.count;i++){
    const x=roots.getX(i),y=roots.getY(i),z=roots.getZ(i)
    const reach=roots.getW(i)*(attributes.iAnchor?1.16:1.98)
    const {ids,box}=find(x,z)
    box.expandByPoint(v.set(x-reach,y-reach,z-reach))
    box.expandByPoint(v.set(x+reach,y+reach,z+reach))
    ids.push(i)
  }
  return list.filter(Boolean).map(({ids,box})=>{
    const g=new InstancedBufferGeometry()
    g.setIndex(source.index)
    for(const [name,attr] of Object.entries(attributes)){
      if(!attr.isInstancedBufferAttribute){g.setAttribute(name,attr);continue}
      const copy=new InstancedBufferAttribute(new Float32Array(ids.length*attr.itemSize),attr.itemSize)
      for(let i=0;i<ids.length;i++)copy.copyAt(i,attr,ids[i])
      g.setAttribute(name,copy)
    }
    g.instanceCount=ids.length
    return {g,box}
  })
}
export function regions(stage,ranges){
  const visible=[]
  function partition(mesh,grid,wood=false){
    const group=new Group()
    group.name=mesh.name
    mesh.parent.add(group)
    mesh.visible=false
    const geometry=mesh.geometry
    const divide=geometry.isInstancedBufferGeometry?splitLeaves:splitStone
    for(const {g,box,levels} of divide(geometry,grid)){
      const part=new Mesh(g,mesh.material)
      part.name=mesh.name
      // Test the conservative box below instead of Three's sphere, as
      // the geometry shares all positions or has displaced instanced roots.
      part.frustumCulled=false
      part.boundingSphere=box.getBoundingSphere(new Sphere())
      group.add(part)
      visible.push({part,box,wood,levels})
    }
  }
  partition(stage.valley.rock,valley)
  partition(stage.valley.canopy,valley)
  partition(ranges.rocks,route)
  partition(ranges.canopy,route)
  partition(ranges.wood,route,true)
  partition(ranges.spurs,spurs)
  return (eye,frustum)=>{
    const end=1856+673*stage.s.uHigh.value
    const focal=stage.s.uCss.value.y*stage.camera.projectionMatrix.elements[5]*.5
    const tolerance=stage.s.uHigh.value<.21?1.57:stage.s.uHigh.value<.66?.77:0
    for(const {part,box,wood,levels} of visible){
      part.visible=frustum.intersectsBox(box)&&(!wood||box.distanceToPoint(eye)<=end)
      if(part.visible&&levels){
        const distant=tolerance>0&&levels.error*focal<=tolerance*box.distanceToPoint(eye)
        part.geometry.index=distant?levels.other:levels.original
      }
    }
  }
}
