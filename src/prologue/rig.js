import {Group,Quaternion,Vector3} from 'three'

// Clips have different source rates. Read their actual time tracks, including
// glTF sparse shape keys, so an interrupted take never resets a limb to bind.
const q=new Quaternion(),v=new Vector3()
export function rig({root,meshes,animations},origin){
  const carrier=new Group(),bones={},nodes=new Map()
  carrier.add(root)
  root.traverse(o=>{
    nodes.set(o.name,o)
    if(o.isBone)bones[o.name.replace(/^mixamorig/,'')]=o
  })
  for(const m of meshes){
    m.frustumCulled=false
    m.receiveShadow=true
    m.castShadow=true
  }
  const clips=animations.map(c=>{
    const channels=c.tracks.map(track=>{
      const [id,key]=track.name.split('.'),node=nodes.get(id)
      if(!node)throw Error('找不到骨骼 '+id)
      return {node,key,read:track.createInterpolant(),name:node.name.replace(/^mixamorig/,'')}
    })
    return {name:c.name,duration:c.duration,channels}
  })
  const joints=Object.values(bones)
  function sample(index,t,weight=1,mask=null){
    const clip=clips[index]
    for(const ch of clip.channels){
      const w=mask?mask(ch)*weight:weight
      if(!w)continue
      const data=ch.read.evaluate(t),dst=ch.node[ch.key]
      if(ch.key==='morphTargetInfluences'){
        for(let i=0;i<data.length;i++)dst[i]+=(data[i]-dst[i])*w
      }else if(w===1)dst.fromArray(data)
      else if(ch.key==='quaternion')dst.slerp(q.fromArray(data),w)
      else dst.lerp(v.fromArray(data),w)
    }
  }
  function remember(){
    return joints.map(b=>({p:b.position.clone(),q:b.quaternion.clone(),s:b.scale.clone()}))
  }
  function blend(pose,weight=1){
    if(weight<=0)return
    for(let i=0;i<joints.length;i++){
      const {p,q,s}=pose[i],b=joints[i]
      b.position.lerp(p,weight)
      b.quaternion.slerp(q,weight)
      b.scale.lerp(s,weight)
    }
  }
  function vertex(index,mesh=0){
    const m=meshes[mesh]
    return m.getVertexPosition(index,new Vector3()).applyMatrix4(m.matrixWorld).sub(origin)
  }
  function point(name){
    return new Vector3().setFromMatrixPosition(bones[name].matrixWorld).sub(origin)
  }
  function apply(p,yaw,h=0){
    carrier.position.copy(p)
    carrier.rotation.y=yaw
    carrier.position.y+=h
    carrier.updateMatrixWorld(true)
  }
  return {carrier,root,meshes,bones,clips,sample,remember,blend,apply,vertex,point}
}
