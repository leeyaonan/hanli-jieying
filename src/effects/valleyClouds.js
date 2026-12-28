import {InstancedBufferGeometry,InstancedBufferAttribute,PlaneGeometry,Mesh,ShaderMaterial} from 'three'
import {U,rng} from '../scene/math.js'
import {sampleRelief} from './valleyRelief.js'
import front from '../shaders/valleyFront.glsl?raw'
import vertex from '../shaders/sweptCloud.vert.glsl?raw'
import fragment from '../shaders/sweptCloud.frag.glsl?raw'

// At grazing angles some of the small rolls fit between two volume
// samples. Give those rolls independent positions and the same optical
// depth atlas as the valley. No history or time integration on the CPU.
export function valleyClouds(scene,uniforms,atlas){
  const quad=new PlaneGeometry(1,1)
  const geo=new InstancedBufferGeometry()
  geo.index=quad.index
  geo.setAttribute('position',quad.attributes.position)
  geo.setAttribute('uv',quad.attributes.uv)
  const random=rng(73451),seeds=[]
  const count=1096
  for(let i=0;i<count;i++){
    const angle=2.39996323*i+.037*(random()-.5)
    const d=2690*Math.sqrt(1-(i+.5)/count)
    seeds.push(d*Math.cos(angle),d*Math.sin(angle),random(),random())
  }
  geo.instanceCount=count
  geo.setAttribute('aParcel',new InstancedBufferAttribute(new Float32Array(seeds),4))
  const material=new ShaderMaterial({
    uniforms:{...uniforms,uBankAtlas:U(atlas.texture)},
    vertexShader:front+sampleRelief+vertex,fragmentShader:fragment,
    transparent:true,depthWrite:false
  })
  const clouds=new Mesh(geo,material)
  clouds.name='青环 · 涌云'
  clouds.frustumCulled=false
  clouds.renderOrder=46
  scene.add(clouds)
  return clouds
}
