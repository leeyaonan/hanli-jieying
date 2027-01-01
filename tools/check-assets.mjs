// Check the project's Three.js contract, not just whether a GLB opens in a viewer.
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'

const read = file => readFileSync(new URL('../assets/models/' + file, import.meta.url))
const specs = {
  faxiang_v034: ['TEXCOORD_0 _FX','Pelvis Spine Chest Head Jaw'],
  faxiang: ['_WEAVE _FORM _RELIEF _PROFILE _MOUTH _CARVE _FACETS', 'Spine Head PalmL PalmR CarpalR IndexL3 IndexR3'],
  mupeiling: ['TEXCOORD_0 _PALETTE _DRAPE', 'Root Chest Head Jaw HairRoot HairTail CuffR BootL'],
  mupeiling_arms: ['TEXCOORD_0 _TONES _DIGIT _SHELTER', 'Bracer Wrist Index1 Little3 Thumb3'],
  mu_v004: ['', 'Root Pelvis Chest Head Hand_R Hand_L UpperArm_R Forearm_R Middle1_R'],
  feng_v005: ['TEXCOORD_0','mixamorig:Hips mixamorig:Head mixamorig:RightHand FG_Ribbon_1_1'],
  crowd_m: ['TEXCOORD_0 COLOR_0 _CAST _CLOAK'],
  crowd_w: ['TEXCOORD_0 COLOR_0 _CAST _CLOAK'],
  jade_flask: ['TEXCOORD_0'],
}
for (const [name,[attributes,joints]] of Object.entries(specs)) {
  const bytes = read(name + '.glb')
  const check = (value,reason) => assert.ok(value,name + ' · ' + reason)
  const u32 = i => bytes.readUInt32LE(i)
  check(u32(0)===0x46546c67 && u32(4)===2 && u32(8)===bytes.length,'GLB 2.0 header')
  const end = 20 + u32(12)
  check(u32(16)===0x4e4f534a && u32(end+4)===0x004e4942 && end+8+u32(end)===bytes.length,'JSON + BIN chunks')
  const doc = JSON.parse(bytes.subarray(20,end))
  const prepacked=name==='mu_v004'||name==='faxiang_v034'
  check(doc.buffers.length===(prepacked?2:1) && doc.buffers[0].byteLength<=u32(end),'binary data')
  for (const ref of [...doc.buffers,...doc.images??[]]) check(!ref.uri || ref.uri.startsWith('data:'),'external dependency')
  for (const v of doc.bufferViews) check((v.byteOffset??0)+v.byteLength<=doc.buffers[v.buffer].byteLength,'bufferView range')
  if(name.startsWith('crowd_')){
    const variants=name==='crowd_m'?['M01','M02','M03','M04']:['W01','W07']
    const pairs=variants.flatMap(id=>['near','far'].map(level=>id+'_'+level))
    const nodes=doc.nodes.filter(n=>n.mesh!=null)
    assert.deepEqual(nodes.map(n=>n.extras.variant+'_'+n.extras.level).sort(),pairs.sort(),name+' · near/far variants')
    check(new Set(nodes.map(n=>n.mesh)).size===pairs.length,'distinct detail levels')
    check(doc.images.length===3&&doc.images.every(i=>i.bufferView!=null),'embedded textures')
  }
  if(name==='faxiang_v034'){
    const readFX=file=>readFileSync(new URL('../assets/faxiang/v034/'+file,import.meta.url))
    const sha=data=>createHash('sha256').update(data).digest('hex')
    const state=readFX('state.json'),trails=readFX('trails.bin')
    const config=JSON.parse(state),meta=doc.asset.extras
    assert.equal(sha(state),'fe098a81539fa0e700f0c3dc3226def2485f7f0ed620f1efc7f9b23735890416')
    assert.equal(sha(trails),'19c529aa98c2cf41e35f0abe11b94193dc59a58d4d046ae1508342311f2fb712')
    assert.equal(sha(bytes),config.glb)
    check(config.release==='v034'&&meta.source===config.source,'source version')
    check(meta.frames===1348&&meta.frames===config.frames&&meta.fps===25&&meta.duration===53.92,'timing')
    check(doc.images.length===48&&doc.skins[0].joints.length===188&&doc.meshes.length===79,'rig')
    assert.deepEqual(doc.animations.map(a=>a.name).sort(),['FX28','FX29'])
    for(const take of [config,config.terrace]){
      check(take.marks.length===meta.frames&&take.wind.length===meta.frames,'performance data')
    }
    for(const clip of doc.animations){
      check(clip.channels.length===261&&clip.samplers.every(s=>doc.accessors[s.input].count===meta.frames),clip.name)
    }
    const {n,row,terrace}=config.trail
    assert.equal(config.trail.id,sha(trails))
    assert.equal(terrace.layout,'lookup31')
    const {width,height,lookupRows,tracks}=terrace
    assert.equal(trails.length,8*(n*(2+row.length)+width*height))
    assert.equal(tracks.length,36)
    for(const {first,last,code,offset,count} of tracks){
      check(code>=0&&code<lookupRows&&first>=0&&first<=last&&last<meta.frames&&count>0,'terrace lookup')
      check(offset>=width*lookupRows&&offset+count*(last-first+1)<=width*height,'terrace trail range')
    }
  }
  if(name==='feng_v005')check(doc.animations.length===6&&doc.images.every(i=>i.bufferView!=null),'Feng rig and textures')
  if(prepacked){
    const ext='EXT_meshopt_compression'
    check(doc.extensionsRequired.includes(ext),'runtime export')
    check(doc.buffers[1].extensions[ext].fallback,'logical buffer')
    for(const view of doc.bufferViews){
      if(view.buffer===0)continue
      const e=view.extensions[ext]
      check(e.buffer===0&&e.byteOffset+e.byteLength<=doc.buffers[0].byteLength,'meshopt range')
    }
  }
  if(name==='mu_v004'){
    check(doc.asset.extras.version==='v004','Mu version')
    check(doc.images.length===22&&doc.images.every(i=>i.bufferView!=null),'embedded textures')
    check(doc.animations.length===23&&doc.animations.every((a,i)=>
      a.name.startsWith('MPL_'+String(i+1).padStart(2,'0')+'_')&&a.channels.length),'action sequence')
    check(doc.skins[0].joints.length===164,'joints')
  }
  let triangles = 0
  const primitives = doc.meshes.flatMap(mesh=>mesh.primitives)
  check(primitives.length,'no geometry')
  const required = ['POSITION','NORMAL',...attributes.split(' ').filter(Boolean)]
  if (joints) required.push('JOINTS_0','WEIGHTS_0')
  for (const [id,p] of primitives.entries()) {
    check((p.mode??4)===4 && doc.accessors[p.indices]?.count%3===0,'indexed triangles')
    triangles += doc.accessors[p.indices].count/3
    const count = doc.accessors[p.attributes.POSITION]?.count
    check(count>0,'no vertices')
    const keys = name==='mupeiling' && id===0 ? [...required,'_REGISTER'] : required
    for (const key of keys) check(doc.accessors[p.attributes[key]]?.count===count,'primitive '+id+' · '+key)
  }
  if (name==='jade_flask') {
    // Hand, contact mask and liquid all use the same wrist-space frame.
    check(doc.nodes.every(n=>!n.matrix && !n.translation && !n.rotation && !n.scale),'baked part transforms')
    const positions=primitives.map(p=>doc.accessors[p.attributes.POSITION])
    check(Math.abs(Math.max(...positions.map(a=>a.max[1]))-.0958)<1e-5,'spout height')
    check(Math.abs(Math.min(...positions.map(a=>a.min[1]))+.144)<1e-5,'base height')
    check(doc.images?.length===3 && doc.images.every(i=>i.bufferView!=null),'embedded textures')
  }
  const bones = new Map(doc.skins?.[0]?.joints.map(i=>[doc.nodes[i].name,doc.nodes[i]]))
  if (joints) for (const bone of joints.split(' ')) check(bones.has(bone),bone)
  if (name==='faxiang') {
    check(doc.animations?.[0]?.channels.length,'missing animation')
    const wrist = bones.get('CarpalR').extras
    check(wrist?.guide?.length===4 && wrist.length>0,'CarpalR.extras')
    for (let i=1;i<=11;i++) check(Number.isFinite(bones.get('BendR'+i)?.extras?.axial),'BendR'+i+'.extras.axial')
  }
  console.log(name.padEnd(16),triangles,'triangles ·',bones.size,'joints')
}
for (const file of ['jade-contact.png','mu-expression.png']) {
  const data = read(file)
  assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a',file)
  console.log(file,data.readUInt32BE(16)+' × '+data.readUInt32BE(20))
}
