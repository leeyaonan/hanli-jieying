import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'

// The asset directory is the only source of run-time character geometry.
// The loader caches source files. Instances have independent skeletons and clocks.
const sources=import.meta.glob('../../assets/models/*.glb',{eager:true,query:'?url',import:'default'})
const gltf=new GLTFLoader()
const pending=new Map()
export async function actor(name,adaptClip) {
  const url=sources['../../assets/models/'+name+'.glb']
  if(!url)throw new Error('缺少人物文件 '+name+'.glb')
  if(!pending.has(url)) pending.set(url,gltf.loadAsync(url))
  const data=await pending.get(url)
  const animations=adaptClip?data.animations.map(adaptClip):data.animations
  const root=cloneRig(data.scene),meshes=[]
  root.traverse(o=>{
    if(!o.isMesh)return
    meshes.push(o)
    if(o.isSkinnedMesh)o.frustumCulled=false
  })
  const mixer=new T.AnimationMixer(root)
  let action
  function play(index=0) {
    if(!animations[index])return
    action?.stop()
    action=mixer.clipAction(animations[index])
    action.setLoop(T.LoopOnce,1)
    action.clampWhenFinished=true
    action.play()
  }
  play()
  function seek(t) {
    if(!action)return
    action.paused=false
    action.enabled=true
    action.time=T.MathUtils.clamp(t,0,action.getClip().duration-1e-6)
    mixer.update(0)
    root.updateMatrixWorld(true)
  }
  return {root,meshes,mixer,play,seek,animations}
}
