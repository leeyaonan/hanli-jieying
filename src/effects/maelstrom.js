import * as T from 'three'
import {U,V} from '../scene/math.js'
import {edit} from '../timeline/score.js'
import {lightsFor,flecks,strips,sheet,additive} from './light.js'
import plasma from '../shaders/whorl.glsl?raw'
import stream from '../shaders/current.vert.glsl?raw'
import flame from '../shaders/current.frag.glsl?raw'

import plane from '../shaders/planeoflight.vert.glsl?raw'
import filigree from '../shaders/planeoflight.frag.glsl?raw'
const shell=`
varying vec3 vLocal;
void main(){
  vLocal=position*3.47;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`

// Centres in this field come from the same orbit as the four solid cores.
// Collapse the core first. Its axes and spin continue through the vapour.
export function maelstrom({scene,s,camera,renderer}){
  const fields=[]
  const g=new T.SphereGeometry(1,54,38)
  const [u,set]=lightsFor(s,'shellCloud unravel tails orbitHeight orbitRadius orbitAngle skySea herald firstGlint goldLoop faults sweepIn nucleus')
  const smoke=sheet(scene,'四气之间的涡云',u,plane,filigree,128,109,38)
  smoke.material.blending=T.NormalBlending
  smoke.material.premultipliedAlpha=true
  const four=edit.elements.map((el,i)=>{
    const m={...u,uSource:U(V()),uWidth:U(1),uTurn:U(0),uElement:U(i),
      uInk:U(V(...el.ink)),uFire:U(V(...el.fire)),uSpangle:U(V(...el.fleck))}
    // Keep separate angular fields. A single flattened image of all four
    // would lose the depth order as the observer flies between the lobes.
    const image=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false})
    const mist=additive(m,shell,plasma,{SCATTER:1})
    mist.blending=T.NoBlending
    const field=new T.Scene(),haze=new T.Mesh(g,mist)
    field.add(haze)
    const mat=additive({...m,uScatter:U(image.texture)},shell,plasma,{RESOLVE:1})
    mat.blending=T.NormalBlending;mat.premultipliedAlpha=true
    const kernel=new T.Mesh(g,mat)
    kernel.renderOrder=51
    kernel.name=el.name+'色涡核'
    scene.add(kernel)
    fields.push({field,image,haze,kernel})
    const wind=strips(scene,el.name+'色旋气',m,stream,flame,149,101,3311+i*73,52)
    const tail=strips(scene,el.name+'色回流',m,stream,flame,118,103,6048+i*71,53,{INTO:1})
    const dust=flecks(scene,el.name+'色沙流',m,stream,flame,21871+i*29,54,{GRAINS:1})

    return p=>{
      const e=p.energy
      const {where,phase}=p.orbs[i]
      const width=e.orbSize*e.eddyScale
      kernel.visible=wind.visible=dust.visible=e.shellCloud>.001&&width>1
      tail.visible=kernel.visible&&e.tails>.001
      if(!kernel.visible)return
      kernel.position.copy(where)
      kernel.scale.setScalar(width*3.47)
      m.uSource.value.copy(where)
      m.uWidth.value=width
      m.uTurn.value=phase
    }
  })
  function sample(p){
    set(p.energy)
    smoke.visible=p.energy.skySea>.0001
    for(const draw of four)draw(p)
  }
  const colour=new T.Color()
  function scatter(){
    if(!fields[0].kernel.visible)return
    const {x:w,y:h}=s.uCss.value
    const cap=[486,768,1024][Math.round(s.uHigh.value*2)]
    const scale=Math.min(1,cap/Math.max(w,h))
    const width=Math.max(1,Math.round(w*scale)),height=Math.max(1,Math.round(h*scale))
    const target=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
    renderer.getClearColor(colour)
    renderer.setClearColor(0,0)
    for(const {field,image,haze,kernel} of fields){
      haze.position.copy(kernel.position)
      haze.scale.copy(kernel.scale)
      image.setSize(width,height)
      renderer.setRenderTarget(image)
      renderer.render(field,camera)
    }
    renderer.setRenderTarget(target)
    renderer.setClearColor(colour,alpha)
  }
  return {sample,scatter}
}
