// Compare the files a browser will actually fetch with the editable originals.
import assert from 'node:assert/strict'
import {readFileSync, readdirSync} from 'node:fs'
import {basename} from 'node:path'
import {MeshoptDecoder} from 'meshoptimizer'
import {readGlb} from './pack-model.mjs'

const root = new URL('../dist/', import.meta.url)
const files = readdirSync(new URL('assets/',root))
const assets = files.filter(f=>f.endsWith('.glb'))
const extension = 'EXT_meshopt_compression'
function hints(page) {
  const url = new URL(page,root)
  const html = readFileSync(url,'utf8')
  return [...html.matchAll(/<link [^>]*rel="preload"[^>]*>/g)]
    .map(([tag])=>new URL(tag.match(/href="([^"]+)"/)[1],url))
    .filter(link=>link.pathname.endsWith('.glb'))
    .map(link=>{
      assert.equal(new URL('./',link).href,new URL('assets/',root).href)
      return basename(link.pathname)
    })
}

function slice(bin, {byteOffset=0,byteLength}) {
  const view = bin.subarray(byteOffset,byteOffset+byteLength)
  assert.equal(view.length,byteLength)
  return view
}
function content({doc,bin}, i) {
  const view = doc.bufferViews[i]
  const ext = view.extensions?.[extension]
  if (!ext) {
    assert.equal(view.buffer,0)
    return slice(bin,view)
  }
  assert.equal(ext.buffer,0)
  assert.equal(view.buffer,1)
  assert((view.byteOffset ?? 0) + view.byteLength <= doc.buffers[1].byteLength)
  assert.equal(ext.count * ext.byteStride,view.byteLength)
  const bytes = Buffer.alloc(view.byteLength)
  MeshoptDecoder.decodeGltfBuffer(bytes,ext.count,ext.byteStride,slice(bin,ext),ext.mode,ext.filter)
  return bytes
}

await MeshoptDecoder.ready
assert.equal(assets.length,7)
const shared = assets.filter(f=>!/^(jade_flask|feng_v005|faxiang|faxiang_v034)-/.test(f))
assert.equal(shared.length,3)
assert.deepEqual(hints('index.html').sort(),shared.sort())
assert.deepEqual(hints('src/sandbox/faxiang.html'),assets.filter(f=>f.startsWith('faxiang-')))
// An audio-free build can still play synthesized music. Check the actual
// entry script so stale recordings left in the output cannot mask a problem.
const html = readFileSync(new URL('index.html',root),'utf8')
const entry = files.find(f=>f.startsWith('main-') && f.endsWith('.js') && html.includes('assets/'+f+'"'))
assert(entry,'Missing production entry script')
const main = readFileSync(new URL('assets/'+entry,root),'utf8')
for (const name of ['dialogue','music','ascent','afterword']) {
  const file = files.find(f=>f.startsWith(name+'-') && f.endsWith('.ogg') && main.includes(f))
  assert(file,'Missing or unreferenced audio: '+name)
  const original = readFileSync(new URL('../assets/audio/'+name+'.ogg',import.meta.url))
  assert.equal(original.toString('ascii',0,4),'OggS','Invalid Ogg header: '+name)
  assert(readFileSync(new URL('assets/'+file,root)).equals(original),'Changed audio: '+name)
  console.log(name.padEnd(16),file,original.length,'bytes')
}
// A missing plate silently switches the player to a local font. Check the
// glob keys and the referenced files, even when a stale PNG exists in dist.
const {pages} = JSON.parse(readFileSync(new URL('../src/data/afterword.json',import.meta.url),'utf8'))
for (const i of pages.keys()) {
  const name = String(i+1).padStart(2,'0')
  const path = 'assets/calligraphy/'+name+'.png'
  const file = files.find(f=>f.startsWith(name+'-') && f.endsWith('.png') && main.includes(f))
  assert(file && main.includes(path),'Missing or unreferenced calligraphy: '+path)
  const original = readFileSync(new URL('../'+path,import.meta.url))
  assert.equal(original.subarray(0,8).toString('hex'),'89504e470d0a1a0a','Invalid PNG: '+path)
  assert(readFileSync(new URL('assets/'+file,root)).equals(original),'Changed calligraphy: '+path)
}
console.log('OK ·',pages.length,'calligraphy images referenced and unchanged')
const scripts = files.filter(f=>f.endsWith('.js'))
  .map(f=>f===entry ? main : readFileSync(new URL('assets/'+f,root),'utf8'))
for (const name of ['jade-contact.png']) {
  const png = readFileSync(new URL('../assets/models/'+name,import.meta.url))
  assert(scripts.some(js=>js.includes('data:image/png;base64,'+png.toString('base64'))),
    'Missing or modified inline texture: '+name)
}
for (const [directory,names,extension] of [
  ['faxiang/v034',['state'],'json'],
  ['faxiang/v034',['trails'],'bin'],
  ['audio/prologue',['encounter','cheer','palm'],'mp3'],
  ['carpet/v001',['silk','zones','params','stitch','weave'],'png']
]) {
  for(const stem of names){
    const file=files.find(f=>f.startsWith(stem+'-')&&f.endsWith('.'+extension))
    assert(file&&scripts.some(js=>js.includes(file)), 'Missing runtime resource: '+stem)
    const raw=readFileSync(new URL('../assets/'+directory+'/'+stem+'.'+extension,import.meta.url))
    assert(readFileSync(new URL('assets/'+file,root)).equals(raw),'Changed resource: '+file)
  }
  console.log('OK ·',names.length,directory,'files referenced and unchanged')
}
let original = 0, delivered = 0, views = 0
for (const name of ['crowd_m','crowd_w','mu_v004','feng_v005','faxiang','faxiang_v034','jade_flask']) {
  const file = assets.find(f=>f.startsWith(name+'-'))
  assert(file,'Missing production GLB: '+name)
  const raw = readFileSync(new URL('../assets/models/'+name+'.glb',import.meta.url))
  const packed = readFileSync(new URL('assets/'+file,root))
  if(name==='mu_v004'||name==='faxiang_v034')assert(raw.equals(packed),'Unexpected change to prepacked '+name)
  const a = readGlb(raw), b = readGlb(packed)
  assert.equal(a.doc.bufferViews.length,b.doc.bufferViews.length)
  // Only container offsets and extension metadata are allowed to differ.
  for (const key of ['asset','accessors','meshes','nodes','skins','animations','images','textures','materials','scenes'])
    assert.deepEqual(b.doc[key],a.doc[key],name+' · '+key)
  for (const [i,view] of a.doc.bufferViews.entries()) {
    assert.equal(view.target,b.doc.bufferViews[i].target)
    assert.equal(view.byteStride,b.doc.bufferViews[i].byteStride)
    assert(content(a,i).equals(content(b,i)),name+' · changed binary data in view '+i)
    views++
  }
  console.log(name.padEnd(16),raw.length,'→',packed.length,'bytes')
  original += raw.length
  delivered += packed.length
}
assert(delivered < original,'Models did not shrink')
console.log('OK ·',views,'identical views ·',original,'→',delivered,'bytes ·',
  (100*(1-delivered/original)).toFixed(1)+'% smaller')
