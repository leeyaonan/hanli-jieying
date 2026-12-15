import {Matrix4} from 'three'
import {V,pulse,clamp} from '../scene/math.js'

// Capture the original bound sole points once. This keeps both heels on the
// pinned patch when weight moves between the hips, even as the rug banks.
export function footPlant(woman){
  const feet=[]
  for(const mesh of woman.meshes){
    if(!mesh.skeleton)continue
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes
    for(const label of ['R','L']){
      const {bones,boneInverses}=mesh.skeleton
      const id=bones.findIndex(b=>b.name==='Boot'+label)
      if(id<0)continue
      const sole=[]
      for(let i=0;i<position.count;i++){
        if(position.getY(i)>.023||skinIndex.getX(i)!==id||skinWeight.getX(i)<.99)continue
        sole.push(V().fromBufferAttribute(position,i).applyMatrix4(boneInverses[id]))
      }
      if(!sole.length)continue
      const boot=bones[id]
      feet.push({boot,y:boot.position.y,sole,label})
    }
  }
  const fromWorld=new Matrix4(),local=new Matrix4(),point=V()
  return function plant(t,rug){
    const fixed=rug?pulse(3.98,4.32,118.85,119.19,t)*(1.-pulse(58.29,58.53,59.98,60.23,t)):0
    if(rug)rug.contact.strength.value=fixed*Number(feet.length===2)
    if(fixed){
      rug.gel.updateWorldMatrix(true,false)
      fromWorld.copy(rug.gel.matrixWorld).invert()
    }
    for(const {boot,y,sole,label} of feet){
      boot.position.y=y
      if(!fixed)continue
      boot.updateWorldMatrix(true,false)
      local.multiplyMatrices(fromWorld,boot.matrixWorld)
      let low=Infinity
      for(const v of sole)low=Math.min(low,point.copy(v).applyMatrix4(local).y)
      // The ankle cuff slides by a few mm inside the hem. Keep the camera,
      // skirt and torso independent of this last, short contact correction.
      const shade=rug.contact[label].value
      point.set(0,-.1,-.024).applyMatrix4(local)
      shade.set(point.x,point.z,0,0)
      point.set(0,-.1,.118).applyMatrix4(local)
      shade.z=point.x;shade.w=point.z
      local.multiplyMatrices(fromWorld,boot.parent.matrixWorld)
      boot.position.y+=fixed*clamp((-.0008-low)/Math.max(.74,local.elements[5]),-.021,.021)
    }
  }
}
