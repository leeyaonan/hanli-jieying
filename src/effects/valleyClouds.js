import {BufferGeometry,BufferAttribute,Mesh,ShaderMaterial} from 'three'
import {U,rng} from '../scene/math.js'
import {sampleRelief} from './valleyRelief.js'
import front from '../shaders/valleyFront.glsl?raw'
import vertex from '../shaders/sweptCloud.vert.glsl?raw'
import fragment from '../shaders/sweptCloud.frag.glsl?raw'

// At grazing angles some of the small rolls fit between two volume
// samples. Give those rolls independent positions and the same optical
// depth atlas as the valley. No history or time integration on the CPU.
export function valleyClouds(scene,uniforms,atlas){
  // Radius decreases monotonically with index. A static indexed strip
  // of quads lets each frame submit only the annulus, with no VBO uploads.
  const random=rng(73451),count=1096,radius=2690
  const geo=new BufferGeometry()
  const position=new Float32Array(count*12),parcel=new Float32Array(count*16)
  const index=new Uint16Array(count*6)
  for(let i=0;i<count;i++){
    const angle=2.39996323*i+.037*(random()-.5)
    const d=radius*Math.sqrt(1-(i+.5)/count)
    const data=[d*Math.cos(angle),d*Math.sin(angle),random(),random()]
    const k=i*4
    for(let j=k;j<k+4;j++){
      position[j*3]=(j&1)-.5
      position[j*3+1]=.5-((j>>1)&1)
      parcel.set(data,j*4)
    }
    index.set([k,k+2,k+1,k+2,k+3,k+1],6*i)
  }
  geo.setIndex(new BufferAttribute(index,1))
  geo.setAttribute('position',new BufferAttribute(position,3))
  geo.setAttribute('aParcel',new BufferAttribute(parcel,4))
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
  const at=d=>count*(1-(d/radius)**2)
  return visible=>{
    clouds.visible=visible
    if(!visible)return
    // Invert the seed distribution. Include the full ±1.8% bend and
    // round outward past the shader fade on both edges of the wake.
    const {x:r,y:w}=uniforms.uValleyFront.value
    const first=Math.max(0,Math.floor(at(1.018*r+5.46*w)))
    const end=Math.ceil(at(Math.max(0,.982*r-4.5*w)))
    geo.setDrawRange(6*first,6*(end-first))
  }
}
