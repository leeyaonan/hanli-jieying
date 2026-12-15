import * as T from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'

// The asset directory is the only source of run-time character geometry.
// The loader caches source files. Instances have independent skeletons and clocks.
const sources=import.meta.glob('../../assets/models/{crowd_m,crowd_w,faxiang,mupeiling,mupeiling_arms}.glb',{eager:true,query:'?url',import:'default'})
// Decode EXT_meshopt_compression locally. Some hosts expose WebAssembly
// but block its compilation, so check initialization as well as support.
async function modelLoader(){
  const loader=new GLTFLoader()
  if(MeshoptDecoder.supported){
    try {
      await MeshoptDecoder.ready
      return loader.setMeshoptDecoder(MeshoptDecoder)
    } catch { /* use the JS decoder below */ }
  }
  if(import.meta.env.DEV)return loader // dev serves the original GLBs
  const fallback=await import('meshoptimizer/meshopt_decoder_reference.js')
  return loader.setMeshoptDecoder(fallback.MeshoptDecoder)
}
const ready=modelLoader()

const pending=new Map()
function load(url,progress){
  if(!pending.has(url))pending.set(url,ready.then(loader=>loader.loadAsync(url,progress)))
  return pending.get(url)
}

// Start all requests before terrain generation. A preload hint, two arms
// and many disciples still share a single fetch and parse per file.
export function preloadModels(progress){
  const urls=Object.values(sources)
  const fractions=new Float32Array(urls.length)
  function report(i,value){
    fractions[i]=value
    progress(fractions.reduce((a,b)=>a+b,0)/urls.length)
  }
  return Promise.all(urls.map((url,i)=>load(url,event=>{
    // Content-Length may be missing or refer to the HTTP-compressed size.
    // Reserve the final step for the completed glTF parse.
    if(event.total)report(i,.9*Math.min(1,event.loaded/event.total))
  }).then(()=>report(i,1))))
}
export async function actor(name,adaptClip) {
  const url=sources['../../assets/models/'+name+'.glb']
  if(!url)throw new Error('缺少人物文件 '+name+'.glb')
  const data=await load(url)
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
