import wakeVert from './wake.vert.glsl?raw'
import wakeFrag from './wake.frag.glsl?raw'
import dustVert from './dust.vert.glsl?raw'
import dustFrag from './dust.frag.glsl?raw'
import * as T from 'three'
import {makeSpine} from './spine.js'
import {U,V} from '../../scene/math.js'
import {loadTexture} from '../../scene/loading.js'
import noise from '../../shaders/noise.glsl?raw'
import drape from './drape.glsl?raw'
import silk from './silk.glsl?raw'
import light from './light.glsl?raw'

import silkURL from '../../../assets/carpet/v001/silk.png?url'
import zonesURL from '../../../assets/carpet/v001/zones.png?url'
import stitchURL from '../../../assets/carpet/v001/stitch.png?url'
import paramsURL from '../../../assets/carpet/v001/params.png?url'
import weaveURL from '../../../assets/carpet/v001/weave.png?url'

function textile(parent,u){
  const g=new T.PlaneGeometry(1,1,96,256)
  g.boundingSphere=new T.Sphere(V(0,0,-2.35),10.9)
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.59,metalness:.04})
  const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for (const mat of [m,shadow]) {
    mat.customProgramCacheKey=()=>mat===m?'ling:surface:01':'ling:depth:01'
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,u)
      const depth=mat!==m
      sh.vertexShader=drape+'\nvarying float vMetres; varying vec2 vSilk; varying vec3 vAcross,vPatch;\n'+sh.vertexShader
        .replace('#include <begin_vertex>',`vSilk=vec2(uv.x,1.-uv.y);
          vec3 transformed=carpetAt(vSilk); vPatch=transformed;vMetres=clothLength(vSilk.y);`)
      if(depth)return
      sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec2 sUV=vec2(uv.x,1.-uv.y);
        vec3 ax=carpetAt(sUV+vec2(.001,0.))-carpetAt(sUV-vec2(.001,0.));
        vec3 ay=carpetAt(sUV+vec2(0.,.001))-carpetAt(sUV-vec2(0.,.001));
        objectNormal=normalize(cross(ay,ax));vAcross=normalize(mat3(modelViewMatrix)*ax);`)
      sh.fragmentShader=noise+silk+sh.fragmentShader
        .replace('#include <shadowmap_pars_fragment>','#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
        .replace('#include <color_fragment>',`#include <color_fragment>
          Warp cloth=readSilk();
          diffuseColor.rgb=cloth.base;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(cloth.control.r+.13*(1.-cloth.fine)+.038*cloth.grain,.32,.86);`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=.02+.9*cloth.control.g;`)
        .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
          vec3 X=normalize(vAcross-normal*dot(normal,vAcross));
          vec3 B=normalize(cross(normal,X))*faceDirection;
          normal=normalize(X*cloth.relief.x+B*cloth.relief.y+normal*cloth.relief.z);`)
        .replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
    }
  }
  const rug=new T.Mesh(g,m)
  rug.name='红绫飞毯 · 双面织绣';rug.castShadow=true;rug.receiveShadow=true;rug.customDepthMaterial=shadow
  parent.add(rug)
  return rug
}
function tails(parent,u) {
  const mesh=new T.PlaneGeometry(1,1,156,1)
  const g=new T.InstancedBufferGeometry()
  g.index=mesh.index
  g.setAttribute('uv',mesh.attributes.uv)
  g.setAttribute('position',mesh.attributes.position)
  g.instanceCount=26
  const wind=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:drape+wakeVert,
    fragmentShader:noise+wakeFrag
  }))
  wind.name='粉紫曳芒';wind.renderOrder=32;wind.frustumCulled=false
  const count=824,pollen=new T.BufferGeometry()
  pollen.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
  const motes=new T.Points(pollen,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:noise+drape+dustVert,
    fragmentShader:dustFrag
  }))
  motes.name='飞毯晶尘';motes.frustumCulled=false;motes.renderOrder=33
  parent.add(motes,wind)
}

// v001 maps run from leading edge to tail. Only the dye is sRGB.
// Silk detail is specified in metres, independent of how far the train extends.
export async function brocade({renderer},gel,u){
  const maps=await Promise.all([
    loadTexture(silkURL,'红绫绸色'),loadTexture(zonesURL,'红绫分区'),
    loadTexture(stitchURL,'红绫绣线法线'),loadTexture(paramsURL,'红绫参数'),
    loadTexture(weaveURL,'红绫经纬'),
  ])
  const [base,detail,thread,params,weave]=maps
  const filter=Math.min(8,renderer.capabilities.getMaxAnisotropy())
  for(const map of maps){
    map.flipY=false
    map.anisotropy=filter
  }
  base.colorSpace=T.SRGBColorSpace
  weave.wrapS=weave.wrapT=T.RepeatWrapping
  const spine=makeSpine()
  // uGold belongs to the carpet material here. Do not overwrite the
  // scene's shared manifestation uniform.
  Object.assign(u,{
    uBase:U(base),uDetail:U(detail),uThread:U(thread),uParams:U(params),uLoom:U(weave),
    uAvoid:U(new T.Vector4()),uTrailPower:U(.88),uSpine:U(spine.map),
    uWave:U(1),uWindScale:U(1),uEarly:U(0),uSilk:U(1),uGold:U(.89),
    uLight:U(1),uEmit:U(1),uReflect:U(1),
  })
  const solid=textile(gel,u)
  tails(gel,u)
  return {solid,spine}
}
