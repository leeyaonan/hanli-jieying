import {readFile} from 'node:fs/promises'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {Vector3} from 'three'
import {createMuRig} from '../../src/prologue/mu.js'
import {createFeng} from '../../src/prologue/feng.js'
import {arena} from '../../src/prologue/arena.js'

// Browser tests verify textures. Node only samples skinning and motion.
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
import {MeshoptDecoder} from 'meshoptimizer'
import {plazaTakes} from '../../src/prologue/takes.js'
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
async function read(name){
  const raw=await readFile('assets/models/'+name+'.glb')
  const {scene:root,animations}=await loader.parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')
  const meshes=[]
  root.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o)})
  return {root,animations:name==='mu_v004'?plazaTakes(animations):animations,meshes}
}
export async function actors(people=[],onEvent=null){
  const [mu,fg]=await Promise.all([read('mu_v004'),read('feng_v005')])
  const origin=new Vector3(),court=arena(people),events=[]
  const emit=e=>onEvent?onEvent(e):events.push(e)
  const m=createMuRig(mu,origin),f=createFeng(fg,origin,court,emit)
  return {m,f,court,emit,events}
}
