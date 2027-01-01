import * as T from 'three'
import {MeshoptDecoder} from 'meshoptimizer/meshopt_decoder.module.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js'
import {LoadError} from '../scene/loading.js'
import stateURL from '../../assets/faxiang/v034/state.json?url'
import trailsURL from '../../assets/faxiang/v034/trails.bin?url'
import jadeURL from '../../assets/models/jade_flask.glb?url'

// The asset directory is the only source of run-time character geometry.
// The loader caches source files. Instances have independent skeletons and clocks.
const sources=import.meta.glob('../../assets/models/{crowd_m,crowd_w,faxiang,faxiang_v034,mu_v004}.glb',{eager:true,query:'?url',import:'default'})
// Only the explicit comparison view reconstructs the original flask in JS.
const options=new URLSearchParams(location.search)
export const useJadeFlask=options.get('flask')!=='original'
export const originalFaxiang=options.get('faxiang')==='original'
const legacyKey='../../assets/models/faxiang.glb'
const remakeKey='../../assets/models/faxiang_v034.glb'
if(useJadeFlask)sources['../../assets/models/jade_flask.glb']=jadeURL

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
  const fallback=await import('meshoptimizer/meshopt_decoder_reference.js')
  return loader.setMeshoptDecoder(fallback.MeshoptDecoder)
}
const ready=modelLoader()

const pending=new Map()
const labels={jade_flask:'青玉酒葫芦',mu_v004:'慕沛灵',faxiang:'初版法相',faxiang_v034:'韩立法相',crowd_m:'男弟子',crowd_w:'女弟子'}
const glbMagic=0x46546c67
async function readBytes(url,name,progress,expected){
  // Reuse the preload response. Retry interrupted transfers, not parsing,
  // permanent HTTP errors or a decoder that cannot start on this device.
  const file=new T.FileLoader().setResponseType('arraybuffer')
  for(let attempt=0;;attempt++){
    try{
      const bytes=await file.loadAsync(url,progress)
      // A proxy can finish a short response without a network exception.
      const header=new DataView(bytes)
      if(expected&&bytes.byteLength!==expected)throw Error('Invalid resource length')
      if(!expected&&bytes.byteLength>=12&&header.getUint32(0,true)===glbMagic&&header.getUint32(8,true)>bytes.byteLength){
        throw Error('Incomplete GLB transfer')
      }
      return bytes
    }catch(cause){
      const status=cause.response?.status
      const transient=!status||status===408||status===429||status>=500
      if(!transient||attempt>=2||cause.name==='AbortError'){
        const info=status?' · HTTP '+status:''
        throw new LoadError('MODEL_DOWNLOAD',name+'下载失败'+info,cause)
      }
      await new Promise(resolve=>setTimeout(resolve,attempt===0?500:1500))
    }
  }
}
export async function loadModel(url,name,progress){
  const loader=await ready.catch(cause=>{
    throw new LoadError('DECODER','模型解码器加载失败',cause)
  })
  const bytes=await readBytes(url,name+'模型',progress)
  try{
    const header=new DataView(bytes)
    if(header.getUint32(0,true)!==glbMagic||header.getUint32(8,true)!==bytes.byteLength){
      throw Error('Invalid GLB header or length')
    }
    return await loader.parseAsync(bytes,T.LoaderUtils.extractUrlBase(url))
  }catch(cause){
    throw new LoadError('MODEL_DATA',name+'模型解析失败',cause)
  }
}
// Start the two sidecars alongside the rig, sharing the same retry and
// loading progress path. The v034 trails include a separate terrace lookup texture.
const sidecars=new Map([
  [stateURL,['法相状态',112932]],
  [trailsURL,['法相流迹',78277216]],
])
function load(key,progress){
  if(sidecars.has(key)){
    const [label,size]=sidecars.get(key)
    if(!pending.has(key))pending.set(key,readBytes(key,label,progress,size))
    return pending.get(key)
  }
  const url=sources[key]
  if(!pending.has(url)){
    const id=key.split('/').pop().slice(0,-4)
    pending.set(url,loadModel(url,labels[id]||id,progress))
  }
  return pending.get(url)
}

export async function loadFaxiang(){
  const [gltf,state,trail]=await Promise.all([load(remakeKey),load(stateURL),load(trailsURL)])
  try{
    const config=JSON.parse(new TextDecoder().decode(state))
    return {gltf,config,trail}
  }catch(cause){
    throw new LoadError('MODEL_DATA','法相状态解析失败',cause)
  }
}

// One parse and shared geometry/textures. Each performance owns its
// skeleton, shape weights and material hooks (e.g. the plaza portrait).
export async function getMuV4(){
  const data=await load('../../assets/models/mu_v004.glb')
  const scene=cloneRig(data.scene)
  const materials=new Map()
  function copy(mat){
    if(!materials.has(mat))materials.set(mat,mat.clone())
    return materials.get(mat)
  }
  scene.traverse(o=>{
    if(o.isMesh)o.material=Array.isArray(o.material)?o.material.map(copy):copy(o.material)
  })
  return {scene,animations:data.animations}
}

// Start all requests before terrain generation. A preload hint, two performances
// and many disciples still share a single fetch and parse per file.
export function preloadModels(progress){
  const keys=Object.keys(sources).filter(key=>key!==(originalFaxiang?remakeKey:legacyKey))
  if(!originalFaxiang)keys.push(...sidecars.keys())
  const fractions=new Float32Array(keys.length)
  function report(i,value){
    fractions[i]=Math.max(fractions[i],value)
    progress(fractions.reduce((a,b)=>a+b,0)/keys.length)
  }
  return Promise.all(keys.map((key,i)=>load(key,event=>{
    // Content-Length may be missing or refer to the HTTP-compressed size.
    // Reserve the final step for the completed glTF parse.
    if(event.total)report(i,.9*Math.min(1,event.loaded/event.total))
  }).then(()=>report(i,1))))
}
export async function actor(name,adaptClip) {
  const key='../../assets/models/'+name+'.glb'
  if(!sources[key])throw new Error('缺少人物文件 '+name+'.glb')
  const data=await load(key)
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
