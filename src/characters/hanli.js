import * as T from 'three'
import {prepareHair} from './hanliHair.js'
import {loadModel} from './asset.js'
import {U,clamp,pulse,smooth} from '../scene/math.js'
import source from '../../assets/guides/hanli-head.glb?url'
import vert from '../shaders/head.vert.glsl?raw'
import frag from '../shaders/head.frag.glsl?raw'

// Keep the upstream hair, pins, clothing, skeleton and every triangle.
// The old skin becomes a continuous lining behind the new portrait.
// Switching off swaps back the untouched author geometry.
function insetFace(mesh,index){
  const g=mesh.geometry
  const {position:p,skinIndex:si,skinWeight:sw,_weave:weave,_profile:profile}=g.attributes
  const inner=p.clone()
  let changed=0
  for(let i=0;i<p.count;i++){
    let head=0
    for(let k=0;k<4;k++)if(si.getComponent(i,k)===index)head+=sw.getComponent(i,k)
    const skin=weave.getZ(i),hair=weave.getX(i)
    if(head<=.25||skin<=hair||hair>=.7||profile.getX(i)<=0)continue
    const x=p.getX(i)-.05,y=p.getY(i)-1.24,z=p.getZ(i)+.052
    const h=y*.8660254+z*.5,d=-y*.5+z*.8660254
    const mask=smooth(.25,.84,head)*smooth(0,.44,skin-hair)*(1-smooth(.36,.70,hair))*
      smooth(.058,.16,d)*(1-smooth(.38,.475,h))*(1-smooth(.145,.207,Math.abs(x)))
    if(!mask)continue
    const up=.056*(1-smooth(.02,.129,h))*mask
    const back=.086*mask
    changed++
    inner.setXYZ(i,p.getX(i)-x*.218*mask,p.getY(i)+.8660254*up+.5*back,p.getZ(i)+.5*up-.8660254*back)
  }
  if(!changed)throw Error('法相缺少可匹配的面部区域')
  const body=new T.BufferGeometry()
  for(const [name,attribute] of Object.entries(g.attributes))body.setAttribute(name,attribute)
  body.setAttribute('position',inner)
  body.setIndex(g.index)
  return body
}

const parts=[/^Portrait_Skin$/, /^Brow_Fibres$/, /^Eye_[LR]$/, /^Iris_[LR]$/, /^Lash_[LR]$/,
  /^Waterline_[LR]$/, /^Oral_(Mouth|Lining)$/, /^Oral_(Upper|Lower)$/, /^Oral_Tongue$/]
const expressions=['Blink_L','Blink_R','Jaw_Open','Brow_Focus']

// Prepare everything off-scene. Invalid or interrupted additions leave the
// original mesh, depth pass, bones and animation mixer untouched.
export async function prepareHead(model,un){
  const mesh=model.meshes[0]
  const sk=mesh.skeleton
  const index=sk.bones.findIndex(b=>b.name==='Head')
  if(index<0)throw Error('法相缺少头骨')
  const {scene:root}=await loadModel(source,'韩立脸模')
  const skin=root.getObjectByName('Portrait_Skin')
  if(!skin?.material?.map || !expressions.every(k=>k in skin.morphTargetDictionary))
    throw Error('缺少面部贴图或形态键')
  const sheet=skin.material.map
  sheet.anisotropy=4
  sheet.colorSpace=T.SRGBColorSpace
  sheet.needsUpdate=true
  const body=insetFace(mesh,index)
  root.name='韩立 · 脸模'
  root.matrixAutoUpdate=false
  const bind=mesh.bindMatrix.clone()
    .multiply(new T.Matrix4().makeTranslation(.05,1.24,-.052))
    .multiply(new T.Matrix4().makeRotationX(Math.PI/6))
  root.matrix.copy(sk.boneInverses[index]).multiply(bind)
  const groups=[],oldMaterials=new Set()
  const ink=U(0)
  const shared={...un,uBlack:ink,uSheet:U(sheet),uGroom:U(0)}
  root.traverse(m=>{
    if(!m.isMesh)return
    const k=parts.findIndex(re=>re.test(m.name))
    if(k<0)throw Error('未定义的面部网格 '+m.name)
    oldMaterials.add(m.material)
    m.frustumCulled=false
    m.material=new T.ShaderMaterial({uniforms:{...shared,uPart:U(k)},
      side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true,
      vertexShader:vert,fragmentShader:frag})
    m.renderOrder=41.15+(k===3?.12:k===4||k===5||k===1?.25:0)
    if(m.morphTargetDictionary)groups.push(m)
  })
  for(const material of oldMaterials)material.dispose()
  const full=mesh.geometry
  // The previous face-only version remains available without building the extra mesh.
  let style,groomed=false
  function selectHair(value){
    if(value&&!style){
      try{
        style=prepareHair(body,index,sk.bones,skin,root)
      }catch(error){
        console.warn('发型未载入，保留原发型',error)
        return
      }
    }
    groomed=Boolean(value)
  }
  selectHair(new URLSearchParams(location.search).get('hair')==='1')
  const values={}
  let enabled=false
  function attach(depth){
    sk.bones[index].add(root)
    root.visible=false
    function enable(value){
      enabled=Boolean(value)
      const portrait=style?style(enabled&&groomed):body
      mesh.geometry=depth.geometry=enabled?portrait:full
      if(!enabled)root.visible=false
    }
    enable(true)
    function setHair(value){
      selectHair(value)
      enable(enabled)
    }
    return {get enabled(){return enabled},get groomed(){return groomed},setHair,enable,update,ink}
  }
  function update(a){
    root.visible=enabled&&a.vis>.001&&a.breakup<.998
    if(!root.visible)return
    values.Blink_L=values.Blink_R=1-a.blink
    values.Jaw_Open=a.cry
    // Keep the brow contraction in step with the original spirit vertex shader.
    values.Brow_Focus=clamp(.558*pulse(15.2,17.96,18.32,21.38,a.t)+.273*a.cry+
      .241*pulse(21.4,26.46,41,44.26,a.t),0,1)
    for(const obj of groups)for(const key of expressions){
      const i=obj.morphTargetDictionary[key]
      if(i!==undefined)obj.morphTargetInfluences[i]=values[key]
    }
  }
  return {attach}
}
