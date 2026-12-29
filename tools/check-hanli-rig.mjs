// Run with Node >= 22.15: node tools/check-hanli-rig.mjs
// Reads two local GLBs. Tests CPU poses and pass bindings, not pixels.
// Nothing is built, downloaded or written. Vite's module transforms are
// emulated in memory; the actual rig, mixer and expression controls run.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {registerHooks} from 'node:module'
import * as T from 'three'

const project = new URL('../', import.meta.url)
const src = new URL('src/', project).href
const modelURL = new URL('assets/models/faxiang.glb', project).href
const headURL = new URL('assets/guides/hanli-head.glb', project).href
const moduleText = source => ({format:'module', shortCircuit:true, source})
const readText = url => readFileSync(new URL(url), 'utf8')
registerHooks({
  load(url, context, next) {
    if (url === headURL+'?url') return moduleText('export default '+JSON.stringify(headURL))
    if (!url.startsWith(src)) return next(url, context)
    if (url.endsWith('?raw')) return moduleText('export default '+JSON.stringify(readText(url)))
    if (url.endsWith('.json')) return moduleText('export default '+readText(url))
    if (!url.endsWith('.js')) return next(url, context)
    let code = readText(url).replaceAll('import.meta.env.DEV', 'false')
    if (url.endsWith('/characters/asset.js')) {
      const actor = {'../../assets/models/faxiang.glb':modelURL}
      code = code.replace(/^const sources=import\.meta\.glob.*$/m, 'const sources='+JSON.stringify(actor))
      assert(!code.includes('import.meta.glob'), 'Update the Vite source-map adapter')
    }
    return moduleText(code)
  }
})

// GLTFLoader requires browser image APIs even when only CPU data is used.
// Do not let this harness fetch anything except the embedded image blob.
globalThis.self = globalThis
globalThis.location = {search:''}
globalThis.createImageBitmap = async () => ({width:1,height:1,close(){}})
const fetchBlob = globalThis.fetch
globalThis.fetch = (request, ...args) => {
  const url = request?.url ?? String(request)
  assert(url.startsWith('blob:'), 'Network request blocked: '+url)
  return fetchBlob(request, ...args)
}
const requested = []
let corrupt = false
T.FileLoader.prototype.loadAsync = async function(url) {
  assert(url === modelURL || url === headURL, 'Unexpected asset '+url)
  requested.push(url)
  if (corrupt && url === headURL) return new ArrayBuffer(40)
  const bytes = readFileSync(new URL(url))
  return bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset+bytes.byteLength)
}

const {manifestation,manifestationState} = await import('../src/characters/manifestation.js')
const {shared} = await import('../src/scene/shared.js')
const {END} = await import('../src/scene/lenses.js')
const params = JSON.parse(readText(new URL('src/data/faxiang_params.json',project)))
const {fps} = JSON.parse(readText(new URL('src/data/timeline.json',project)))
const frames = Math.round(END*fps)+1
assert.equal(frames,1349)
function stage() {
  return {scene:new T.Scene(),camera:new T.PerspectiveCamera(),s:shared(params),render(){}}
}
const a = stage(), b = stage()
const stock = await manifestation(a,params)
assert(!stock.head)
assert.deepEqual(requested,[modelURL])
location.search = '?hanli=1'
const fx = await manifestation(b,params)
assert(fx.head?.enabled)
assert.deepEqual(requested,[modelURL,headURL])

const mesh = fx.model.meshes[0], original = stock.model.meshes[0]
const depth = mesh.parent.children.find(obj=>obj !== mesh && obj.renderOrder===40)
const portrait = b.scene.getObjectByName('韩立 · 脸模')
assert.equal(b.scene.getObjectByName('交腕垂袖'),undefined)
const bones = mesh.skeleton.bones
assert.equal(bones.length,138)
assert.deepEqual(bones.map(b=>b.name),original.skeleton.bones.map(b=>b.name))
assert.notEqual(mesh.skeleton, original.skeleton)
assert.equal(portrait.parent,bones.find(b=>b.name==='Head'))
assert.equal(original.geometry.index.count,99920*3)
assert.equal(depth.material.colorWrite,false)
assert.equal(depth.material.depthWrite,true)
assert.equal(mesh.material.depthFunc,T.EqualDepth)
assert.equal(mesh.material.depthWrite,false)
assert.equal(mesh.renderOrder,41)
const body = mesh.geometry
const full = original.geometry
assert.notEqual(body,full)
assert.equal(body.index,full.index)
assert.equal(body.index.count,99920*3)
for(const [name,attr] of Object.entries(full.attributes)){
  if(name==='position')assert.notEqual(body.attributes.position,attr)
  else assert.equal(body.attributes[name],attr,name)
}
const {position:srcPos,skinIndex,skinWeight,_weave,_profile}=full.attributes
const dst=body.attributes.position
const headIndex=bones.findIndex(b=>b.name==='Head')
let inset=0,faceMeshes=0,faceTriangles=0
assert.equal(srcPos.count,dst.count)
for(let i=0;i<srcPos.count;i++){
  const point=[dst.getX(i),dst.getY(i),dst.getZ(i)]
  assert(point.every(Number.isFinite))
  if(point.every((x,j)=>x===srcPos.getComponent(i,j)))continue
  let weight=0
  for(let j=0;j<4;j++)if(skinIndex.getComponent(i,j)===headIndex)weight+=skinWeight.getComponent(i,j)
  assert(weight>.25 && _weave.getZ(i)>_weave.getX(i) && _weave.getX(i)<.7 && _profile.getX(i)>0)
  inset++
}
assert(inset>0 && inset<srcPos.count)
portrait.traverse(o=>{
  if(!o.isMesh)return
  assert.match(o.name,/^(Portrait_Skin|Brow_Fibres|(Eye|Iris|Lash|Waterline)_[LR]|Oral_(Mouth|Lining|Upper|Lower|Tongue))$/)
  faceMeshes++
  faceTriangles+=o.geometry.index.count/3
})
assert.equal(faceMeshes,15)
assert.equal(faceTriangles,66268)
// The second option can be switched on after the face-only version loaded.
// It must not mutate the base GLB, the front of the face or the skeleton.
const skin=portrait.getObjectByName('Portrait_Skin'),baseSkin=skin.geometry
const originalWeights=skinWeight.array.slice(),originalPositions=dst.array.slice()
assert.equal(fx.head.groomed,false)
fx.head.setHair(true)
assert.equal(fx.head.groomed,true)
const styled=mesh.geometry,trim=portrait.getObjectByName('鬓边'),scalp=skin.geometry
assert.equal(styled.index,body.index)
assert.equal(styled,depth.geometry)
assert.notEqual(styled,body)
assert.equal(scalp.index,baseSkin.index)
assert.equal(scalp.morphAttributes,baseSkin.morphAttributes)
assert.equal(trim.material.uniforms.uBlack,fx.head.ink)
assert.equal(trim.material.uniforms.uVis,skin.material.uniforms.uVis)
assert.equal(trim.material.uniforms.uBreak,skin.material.uniforms.uBreak)
assert.equal(trim.material.uniforms.uPart.value,9)
for(const [name,attr] of Object.entries(body.attributes)){
  const edited=['position','normal','skinIndex','skinWeight'].includes(name)
  assert.equal(styled.attributes[name]===attr,!edited,name)
}
for(const geometry of [styled,trim.geometry,scalp]){
  for(const a of Object.values(geometry.attributes))assert(a.array.every(Number.isFinite))
  assert(geometry.index.array.every(i=>i<geometry.attributes.position.count))
}
let roots=0,unchangedFace=0
const remapped=new Set()
const {skinIndex:joints,skinWeight:weights}=styled.attributes
for(let i=0;i<dst.count;i++){
  let changed=false,sum=0
  for(let k=0;k<4;k++){
    const w=weights.getComponent(i,k),bone=joints.getComponent(i,k)
    assert(w>=0&&w<=1&&bone<bones.length)
    if(w!==skinWeight.getComponent(i,k)||bone!==skinIndex.getComponent(i,k))changed=true
    sum+=w
  }
  if(!changed)continue
  assert(Math.abs(sum-1)<.0001)
  assert(body.attributes._relief.getY(i)>.9)
  assert.equal(joints.getZ(i),headIndex)
  const joint=bones[skinIndex.getX(i)].name
  assert.match(joint,/^Loose[0-4]_/)
  remapped.add(joint.split('_')[0])
  roots++
}
assert.equal(remapped.size,5)
const basePoints=baseSkin.attributes.position
for(let i=0;i<basePoints.count;i++){
  if(basePoints.getY(i)*665>281||basePoints.getZ(i)*665<25)continue
  for(let j=0;j<3;j++)assert.equal(scalp.attributes.position.getComponent(i,j),basePoints.getComponent(i,j))
  unchangedFace++
}
assert(unchangedFace>0)
fx.head.setHair(false)
assert.equal(skin.geometry,baseSkin)
assert.equal(mesh.geometry,body)
assert.deepEqual(dst.array,originalPositions)
assert.deepEqual(skinWeight.array,originalWeights)

const before = new Float64Array(bones.length*10)
const after = before.slice(), reference = before.slice()
function sample(actor, t, saved) {
  actor.update(manifestationState(t))
  actor.el.updateMatrixWorld(true)
  const list = actor.model.meshes[0].skeleton.bones
  for (let i=0;i<list.length;i++) {
    const joint = list[i]
    joint.position.toArray(saved,i*10)
    joint.quaternion.toArray(saved,i*10+3)
    joint.scale.toArray(saved,i*10+7)
  }
}
let maxError = 0
function compare(expected,actual,frame,label) {
  for(let i=0;i<expected.length;i++){
    const err=Math.abs(expected[i]-actual[i])
    if (!(err<=1e-10)) {
      const bone = bones[Math.floor(i/10)].name
      throw Error(label+' frame '+frame+' '+bone+' component '+(i%10)+' delta '+err)
    }
    maxError=Math.max(maxError,err)
  }
}
function passes(enabled,t) {
  assert.equal(fx.head.enabled,enabled)
  const hair=enabled&&fx.head.groomed
  assert.equal(mesh.geometry,enabled?(hair?styled:body):full)
  assert.equal(skin.geometry,hair?scalp:baseSkin)
  assert.equal(trim.visible,hair)
  assert.equal(skin.material.uniforms.uGroom.value,hair?1:0)
  assert.equal(depth.geometry,mesh.geometry)
  assert.equal(depth.skeleton,mesh.skeleton)
  assert.equal(original.geometry,full)
  assert.equal(original.geometry.index.count,99920*3)
  const state=manifestationState(t)
  assert.equal(portrait.visible,enabled && state.vis>.001 && state.breakup<.998)
  if(portrait.visible){
    const skin=portrait.getObjectByName('Portrait_Skin')
    const weight=key=>skin.morphTargetInfluences[skin.morphTargetDictionary[key]]
    assert.equal(weight('Blink_L'),1-state.blink)
    assert.equal(weight('Blink_R'),1-state.blink)
    assert.equal(weight('Jaw_Open'),state.cry)
  }
}

for(let frame=0;frame<frames;frame++){
  const t=frame/fps
  sample(stock,t,reference)
  sample(fx,t,before)
  passes(true,t)
  compare(reference,before,frame,'Original motion with portrait enabled')
  fx.head.setHair(true)
  sample(fx,t,after)
  passes(true,t)
  compare(reference,after,frame,'Original motion with new hair')
  fx.head.enable(false)
  sample(fx,t,after)
  passes(false,t)
  compare(reference,after,frame,'Original after switch')
  fx.head.enable(true)
  sample(fx,t,after)
  passes(true,t)
  compare(before,after,frame,'Edited after switch')
  fx.head.setHair(false)
  passes(true,t)
}

// Throw during the silhouette pass to check its finally block.
for(const enabled of [true,false,true]){
  fx.head.setHair(true)
  fx.head.enable(enabled)
  sample(fx,15.53,before)
  const background=b.scene.background, material=mesh.material
  const visible=b.scene.children.map(item=>item.visible)
  const fault=Error('Test silhouette failure')
  b.render=()=>{
    assert.equal(fx.head.ink.value,1)
    assert.equal(depth.visible,false)
    assert.notEqual(mesh.material,material)
    throw fault
  }
  assert.throws(()=>fx.render('ink',{}),error=>error===fault)
  assert.equal(fx.head.ink.value,0)
  assert.equal(b.scene.background,background)
  assert.equal(mesh.material,material)
  assert.equal(depth.visible,true)
  assert.deepEqual(b.scene.children.map(item=>item.visible),visible)
}

// Start two fresh actors for the fallback test. The original intentionally
// skips seek while invisible and retains the last visible joint transforms.
location.search=''
const fresh=await manifestation(stage(),params)
location.search='?hanli=1&hair=1'
corrupt=true
const warn=console.warn
let failed,reason
try{
  console.warn=(msg,error)=>{reason=error?.code}
  failed=await manifestation(stage(),params)
}finally{console.warn=warn}
assert.equal(reason,'MODEL_DATA')
assert(!failed.head)
const seeks=frames+1
for(let i=0;i<seeks;i++){
  const frame=(i*43)%frames
  sample(fresh,frame/fps,reference)
  sample(failed,frame/fps,after)
  compare(reference,after,frame,'Corrupt head fallback')
}
assert.equal(maxError,0)
console.log(JSON.stringify({
  result:'pass',scope:'local CPU rig and pass state, no WebGL or image decoding',
  defaultModelRequests:1,extraOptInRequests:1,frames,fps,bones:bones.length,
  maxBoneError:maxError,faceMeshes,faceTriangles,inset,vertices:srcPos.count,
  originalTriangles:full.index.count/3,bodyTriangles:body.index.count/3,
  ornamentTriangles:trim.geometry.index.count/3,roots,unchangedFace,
  silhouetteRestoreTests:3,invalidAssetFallbackSeeks:seeks
},null,2))
