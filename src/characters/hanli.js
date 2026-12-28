import * as T from 'three'
import {gatheredCuffs} from './hanliCuffs.js'
import {bindHands} from './hanliSeal.js'
import {loadModel} from './asset.js'
import {U,clamp,smooth,pulse,rad} from '../scene/math.js'
import source from '../../assets/guides/hanli-head.glb?url'
import vert from '../shaders/head.vert.glsl?raw'
import frag from '../shaders/head.frag.glsl?raw'

// Preserve the author's complete geometry and skeleton. The colour and
// coverage passes must always use the same triangle selection.
function bodyOnly(mesh,index){
  const g=mesh.geometry, all=g.index
  const {position:p,skinIndex:si,skinWeight:sw,_weave:h}=g.attributes
  const skip=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++){
    let head=0
    for(let k=0;k<4;k++)if(si.getComponent(i,k)===index)head+=sw.getComponent(i,k)
    const x=Math.abs(p.getX(i)-.05),y=p.getY(i)-1.24,z=p.getZ(i)+.052
    const height=y*.8660254+z*.5,depth=-y*.5+z*.8660254
    if(head>=.336 || (x<.195&&height>.014&&depth>-.12&&depth<.215) ||
       (x<.238&&height>-.054&&depth>.048&&h.getX(i)>.26))skip[i]=1
  }
  const out=[]
  for(let i=0;i<all.count;i+=3){
    const a=all.getX(i),b=all.getX(i+1),c=all.getX(i+2)
    if(skip[a]+skip[b]+skip[c]<2)out.push(a,b,c)
  }
  if(!out.length||out.length===all.count)throw Error('法相头部索引不匹配')
  const body=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(g.attributes))body.setAttribute(name,attribute)
  body.setIndex(new T.BufferAttribute(new all.array.constructor(out),1))
  return body
}

const parts=[/^Portrait_Skin$/, /^Portrait_Neck$/, /^Eye_/, /^Iris_/, /^Lash_/,
  /^Waterline_/, /^Oral_(Mouth|Lining)/, /^Oral_(Upper|Lower)/, /^Hair_Crown$/,
  /^Hair_Locks$/, /^Hair_Filaments$/, /^Portrait_Ears$/, /^Pin_Gold$/, /^Pin_Jade$/,
  /^Pin_Ruby$/, /^Oral_Tongue$/]
const expressions=['Blink_L','Blink_R','Jaw_Open','Brow_Focus']

// Prepare everything off-scene. Invalid or interrupted additions leave the
// original mesh, depth pass, bones and animation mixer untouched.
export async function prepareHead(model,un){
  const mesh=model.meshes[0]
  const sk=mesh.skeleton
  const index=sk.bones.findIndex(b=>b.name==='Head')
  if(index<0)throw Error('法相缺少头骨')
  const {scene:root}=await loadModel(source,'韩立头部')
  const skin=root.getObjectByName('Portrait_Skin')
  if(!skin?.material?.map || !expressions.every(k=>k in skin.morphTargetDictionary))
    throw Error('缺少面部贴图或形态键')
  const sheet=skin.material.map
  sheet.anisotropy=4
  sheet.colorSpace=T.SRGBColorSpace
  sheet.needsUpdate=true
  const body=bodyOnly(mesh,index)
  root.name='韩立 · 头部'
  root.matrixAutoUpdate=false
  const bind=mesh.bindMatrix.clone()
    .multiply(new T.Matrix4().makeTranslation(.05,1.24,-.052))
    .multiply(new T.Matrix4().makeRotationX(Math.PI/6))
  root.matrix.copy(sk.boneInverses[index]).multiply(bind)
  const torsoBind=sk.boneInverses[0].clone().multiply(bind)
  const collar=U(new T.Matrix4())
  const groups=[],oldMaterials=new Set()
  const ink=U(0),open=U(0),jaw=U(0)
  const shared={...un,uCollar:collar,uBlack:ink,uSheet:U(sheet),uBlink:open,uJaw:jaw}
  root.traverse(m=>{
    if(!m.isMesh)return
    const k=m.name==='Brow_Fibres'?20:parts.findIndex(re=>re.test(m.name))
    if(k<0)throw Error('未定义的头部网格 '+m.name)
    oldMaterials.add(m.material)
    m.frustumCulled=false
    m.material=new T.ShaderMaterial({uniforms:{...shared,uPart:U(k)},
      side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
      vertexShader:vert,fragmentShader:frag})
    m.renderOrder=41.15+(k===3?.12:k===4||k===5||k===20?.25:k===9?.36:k===10?.44:0)
    if(m.morphTargetDictionary)groups.push(m)
  })
  for(const material of oldMaterials)material.dispose()
  const hands=bindHands(model)
  let cuffs
  const bone=sk.bones[index],prev=new T.Quaternion(),rot=new T.Euler(0,0,0,'YXZ')
  let posed=false
  function reset(){
    hands.reset()
    if(!posed)return
    bone.quaternion.copy(prev)
    posed=false
    model.root.updateMatrixWorld(true)
  }
  function pose(t){
    const hold=pulse(9,13.25,17.24,17.99,t)
    const eyes=pulse(17.81,18.25,18.98,21.79,t)
    const settle=pulse(22.97,25.57,27.13,30.04,t)
    const mouth=pulse(23.45,25.42,26.97,27.89,t)
    const side=pulse(30.2,32.79,35.27,37.57,t)
    const tilt=pulse(22.54,23.24,24.81,26.22,t)
    const nod=smooth(33.34,35.36,t)
    const angle=6.1*hold+9.2*eyes+16*settle+16.3*tilt+(37-28*nod)*side
    if(!angle)return
    prev.copy(bone.quaternion)
    posed=true
    rot.set(rad(-angle),rad(-4.4*hold-1.3*mouth-7.6*tilt-(14+6*nod)*side),rad(1.55*hold-.63*mouth))
    bone.quaternion.multiply(delta.setFromEuler(rot))
    model.root.updateMatrixWorld(true)
  }
  const delta=new T.Quaternion()
  const full=mesh.geometry
  const values={}
  let enabled=false
  function attach(depth,materials){
    cuffs=gatheredCuffs(model,model.root.parent,shared)
    un.uHeadIndex=U(index)
    sk.bones[index].add(root)
    root.visible=false
    function enable(value){
      reset()
      enabled=Boolean(value)
      // In the original mode select the exact original shader variant.
      for(const material of materials){
        if(enabled)material.defines.HANLI_HEAD=1
        else delete material.defines.HANLI_HEAD
        material.needsUpdate=true
      }
      mesh.geometry=depth.geometry=enabled?body:full
      if(!enabled){root.visible=false;cuffs(0,false)}
    }
    enable(true)
    return {get enabled(){return enabled},enable,reset,update,ink}
  }
  function update(a){
    root.visible=enabled&&a.vis>.001&&a.breakup<.998
    if(!root.visible){cuffs(a.t,false);return}
    pose(a.t)
    hands(a.t)
    cuffs(a.t,true)
    root.updateWorldMatrix(true,false)
    collar.value.copy(root.matrixWorld).invert().multiply(sk.bones[0].matrixWorld).multiply(torsoBind)
    open.value=smooth(18.096,18.188,a.t)
    values.Blink_L=values.Blink_R=1-open.value
    jaw.value=values.Jaw_Open=smooth(.128,.945,a.cry)
    values.Brow_Focus=clamp(.21+.57*pulse(15.9,17.94,19.03,21.86,a.t)+.39*values.Jaw_Open,.04,1)
    for(const obj of groups)for(const key of expressions){
      const i=obj.morphTargetDictionary[key]
      if(i!==undefined)obj.morphTargetInfluences[i]=values[key]
    }
  }
  return {attach}
}
