// Offline only: node tools/prepare-disciples.mjs <directory containing 男弟子 and 女弟子>
// The game ships both results. No source scans or network access are needed to run it.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFile, writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {MeshoptSimplifier as simplify} from 'meshoptimizer'
import {readGlb} from './pack-model.mjs'

const input=process.argv[2]
assert(input,'Provide the model directory as the first argument')
await simplify.ready
const men='男弟子/04_建模版本/v003_观礼台适配/02_单人GLB/'
const women='女弟子/04_建模版本/'
// Relative hand spans of the four body shapes, from the scanned fingertips.
const spans={M01:1.018,M02:.915,M03:.956,M04:.915,W01:1,W07:1}
const sources={
  M01:[men+'M01_方颌.glb',1.018,'b5438ed0a593c2da181a1b00dac0e9a93659ee411111129aeb0faee839e1e026'],
  M02:[men+'M02_清瘦.glb',1.046,'c18b1a7e8bd8ecc8decb8c37c5e69af12663247bda883a1acf1a9ac778506962'],
  M03:[men+'M03_圆颊.glb',.972,'b73fc15d6ce220bd39af795c666ffb8866316b1f732252441b2748854a19695d'],
  M04:[men+'M04_高颧.glb',1.007,'4baea2c5b455b95bc9516c64f9a0d78559e5a1e33356a0966c388eeab2bc1ead'],
  W01:[women+'v001_全身重制/女弟子_v001.glb',1,'79f06366cc983d896ab078ba919244b6b533ce53d3bc78fb34e41b677f12d915'],
  W07:[women+'v007_青衣配色/女弟子_v007.glb',1,'9c4cb1120f326cbf45eb29c8a9dca51063c67c6267bb9bf71710af0b51b4f784']
}
function smooth(a,b,x){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)))
  return t*t*(3-2*t)
}

// Below the armpit, sleeve and skirt can be closer than 2 mm. Split by
// connected surface instead of radius. Weld only exact UV duplicates for
// the traversal, and leave all the original seam vertices intact.
function sleeves(pos,idx,height){
  const roots=new Int32Array(pos.length/3).fill(-1),weld=new Map()
  for(let i=0;i<roots.length;i++){
    if(pos[i*3+1]>.689*height)continue
    const key=pos.subarray(i*3,i*3+3).join(',')
    if(!weld.has(key))weld.set(key,i)
    roots[i]=weld.get(key)
  }
  function root(i){
    while(roots[i]!==i){
      roots[i]=roots[roots[i]]
      i=roots[i]
    }
    return i
  }
  for(let i=0;i<idx.length;i+=3){
    const a=idx[i],b=idx[i+1],c=idx[i+2]
    if(roots[a]<0||roots[b]<0||roots[c]<0)continue
    roots[root(b)]=root(a)
    roots[root(c)]=root(a)
  }
  const outer=new Float32Array(roots.length)
  for(let i=0;i<roots.length;i++)if(roots[i]>=0){
    const n=root(i)
    outer[n]=Math.max(outer[n],Math.abs(pos[i*3]))
  }
  return i=>roots[i]>=0&&outer[root(i)]>.177
}

function partData({doc,bin},id,part){
  const [,height]=sources[id],woman=id.startsWith('W')
  const read=i=>{
    const a=doc.accessors[i],v=doc.bufferViews[a.bufferView]
    const Type=({5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array})[a.componentType]
    assert(Type&&!v.byteStride&&!a.byteOffset)
    return new Type(bin.buffer,bin.byteOffset+(v.byteOffset||0),v.byteLength/Type.BYTES_PER_ELEMENT)
  }
  const {POSITION,NORMAL,COLOR_0,TEXCOORD_0}=part.attributes
  const pos=read(POSITION),normal=read(NORMAL),idx=read(part.indices)
  const uv=TEXCOORD_0==null?null:read(TEXCOORD_0)
  const colors=COLOR_0==null?null:read(COLOR_0)
  const divisor=colors instanceof Uint16Array?65535:255
  const count=pos.length/3
  const weight=new Float32Array(3*count)
  const cloth=new Float32Array(3*count)
  const attrs=new Float32Array(count*8)
  const color=new Uint8Array(count*4)
  const arm=sleeves(pos,idx,height)
  const fixedHair=(id==='M02'||id==='M03')&&part.material>=2
  const border=id==='M04'&&(part.material===8||part.material===10)
  for(let i=0;i<count;i++){
    const k=i*3,x=Math.abs(pos[k]),y=pos[k+1]/height,z=pos[k+2]
    const shoulder=smooth(woman?.055:.068,woman?.091:.113,x)*(1-smooth(.731,.822,y))
    const side=border?1:shoulder*smooth(.662,.687,y)+(arm(i)?1:0)*(1-smooth(.662,.687,y))
    weight[k]=fixedHair?1:smooth(.806,.864,y)
    weight[k+1]=pos[k]<0?side:0
    weight[k+2]=pos[k]>0?side:0
    // _CLOAK.x serves as the material selector for solid-colour accessories.
    // _CLOAK.y is a continuous hair wind weight, .z a loose cuff weight.
    const loose=fixedHair||((woman||id==='M01')&&z<-.048&&x<.056)
    cloth[k]=uv?1:0
    cloth[k+1]=loose?smooth(.902,.66,y)*smooth(.588,.639,y):0
    cloth[k+2]=side*smooth(.2,.159,x/spans[id])*smooth(.572,.432,y)
    for(let c=0;c<3;c++){
      color[4*i+c]=colors?Math.round(255*colors[4*i+c]/divisor):255
      attrs[8*i+c]=normal[k+c]
      // The two women's designs differ only in tint. Preserve the exact
      // same silhouette across both simplifications.
      attrs[8*i+5+c]=woman?1:color[4*i+c]/255
    }
    color[4*i+3]=255
    if(uv){
      attrs[8*i+3]=uv[2*i]
      attrs[8*i+4]=uv[2*i+1]
    }
  }
  return {pos,idx,normal,color,uv,cloth,weight,attrs,accessory:part.material>=2}
}

function geometry(parts,woman,near){
  const indices=[],position=[],normal=[],color=[],uv=[],cast=[],cloak=[]
  for(const p of parts){
    const ratio=p.accessory?(near?.069:.014):(near?.157:.028)
    const [idx]=simplify.simplifyWithAttributes(p.idx,p.pos,3,p.attrs,8,
      [.004,.004,.004,.019,.019,.002,.002,.002],null,
      3*Math.round(p.idx.length/3*ratio),.019,['Prune'])
    const offsets=new Map()
    for(const i of idx){
      if(!offsets.has(i)){
        offsets.set(i,position.length/3)
        const at=i*3,scale=woman?1.735:1.765
        for(let j=0;j<3;j++){
          position.push(p.pos[at+j]*scale)
          normal.push(p.normal[at+j])
          cast.push(p.weight[at+j])
          cloak.push(p.cloth[at+j])
        }
        color.push(...p.color.subarray(i*4,i*4+4))
        uv.push(p.uv?.[2*i]??0,p.uv?.[2*i+1]??0)
      }
      indices.push(offsets.get(i))
    }
  }
  assert(position.length/3<65536)
  return {indices:new Uint16Array(indices),attrs:{
    POSITION:new Float32Array(position),NORMAL:new Float32Array(normal),COLOR_0:new Uint8Array(color),
    TEXCOORD_0:new Float32Array(uv),_CAST:new Float32Array(cast),_CLOAK:new Float32Array(cloak)
  }}
}

const pad=n=>(4-n%4)%4
async function build(dest,ids){
  const doc={asset:{version:'2.0',generator:'prepare-disciples.mjs'},
    scene:0,scenes:[{nodes:[]}],nodes:[],meshes:[],accessors:[],bufferViews:[]}
  const buffers=[]
  let offset=0
  function view(a,target){
    const bytes=Buffer.from(a.buffer,a.byteOffset,a.byteLength)
    const index=doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target})-1
    buffers.push(bytes,Buffer.alloc(pad(bytes.length)))
    offset+=bytes.length+pad(bytes.length)
    return index
  }
  // Share matching accessors, including all but the vertex colours between
  // W01 and W07. This also avoids uploading duplicate geometry to WebGL.
  const accessors=new Map()
  function buffer(a,key){
    const fingerprint=key+createHash('sha256').update(a).digest('hex')
    if(accessors.has(fingerprint))return accessors.get(fingerprint)
    const components=key==='index'?1:key==='TEXCOORD_0'?2:key==='COLOR_0'?4:3
    const entry={bufferView:view(a,key==='index'?34963:34962),
      count:a.length/components,type:components===1?'SCALAR':'VEC'+components,
      componentType:a instanceof Uint8Array?5121:a instanceof Uint16Array?5123:5126}
    if(key==='COLOR_0')entry.normalized=true
    if(key==='POSITION'){
      entry.min=[Infinity,Infinity,Infinity]
      entry.max=entry.min.map(x=>-x)
      for(let j=0;j<a.length;j++){
        const k=j%3
        entry.min[k]=Math.min(entry.min[k],a[j])
        entry.max[k]=Math.max(entry.max[k],a[j])
      }
    }
    assert(a.every(Number.isFinite))
    const index=doc.accessors.push(entry)-1
    accessors.set(fingerprint,index)
    return index
  }
  const pictures=[]
  for(const id of ids){
    const [path,height,hash]=sources[id]
    const bytes=await readFile(join(input,path))
    assert.equal(createHash('sha256').update(bytes).digest('hex'),hash,path)
    const model=readGlb(bytes)
    const {doc:source,bin}=model
    // Each family shares the same three embedded maps across all variants.
    if(!doc.materials){
      doc.materials=[{...source.materials[0],name:dest}]
      doc.textures=source.textures
      doc.samplers=source.samplers
      doc.images=[]
    }
    for(const [j,image] of source.images.entries()){
      const v=source.bufferViews[image.bufferView]
      const data=bin.subarray(v.byteOffset,v.byteOffset+v.byteLength)
      if(!pictures[j]){
        pictures.push(data)
        doc.images.push({...image,bufferView:view(data)})
      }else assert(data.equals(pictures[j]))
    }
    const primitives=source.meshes.flatMap(m=>m.primitives)
    const parts=primitives.map(p=>partData(model,id,p))
    for(const level of ['near','far']){
      const {indices,attrs}=geometry(parts,id[0]==='W',level==='near')
      const name=id+'_'+level
      const attributes=Object.fromEntries(Object.entries(attrs).map(([k,a])=>[k,buffer(a,k)]))
      doc.scenes[0].nodes.push(doc.nodes.length)
      doc.nodes.push({mesh:doc.meshes.length,name,extras:{variant:id,level,fit:[spans[id],height],sourceSHA256:hash}})
      doc.meshes.push({name,primitives:[{attributes,indices:buffer(indices,'index'),material:0}]})
      console.log(name,indices.length/3,'triangles',attrs.POSITION.length/3,'vertices')
    }
  }
  doc.buffers=[{byteLength:offset}]
  const json=Buffer.from(JSON.stringify(doc))
  const len=json.length+pad(json.length),header=Buffer.alloc(28+len,32)
  header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(header.length+offset,8)
  header.writeUInt32LE(len,12);header.write('JSON',16);json.copy(header,20)
  header.writeUInt32LE(offset,20+len);header.write('BIN\0',24+len)
  await writeFile(new URL('../assets/models/'+dest+'.glb',import.meta.url),Buffer.concat([header,...buffers]))
}
await build('crowd_m',['M01','M02','M03','M04'])
await build('crowd_w',['W01','W07'])
