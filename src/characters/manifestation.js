import * as T from 'three'
import {gestureTime,descentClip} from './recovery.js'
import {actor} from './asset.js'
import {elbowSwing} from './pose.js'
import {ascend} from './ascend.js'
import {articulate} from './palm.js'
import {separateHands} from './seal.js'
import timeline from '../data/timeline.json'
import voice from '../data/voice.json'
import {curve} from '../timeline/curves.js'
import {spiritStreams} from '../effects/streams.js'
import {createCorona} from '../effects/corona.js'
import {U,V,smooth,pulse,bell,groupUniforms,updateUniforms,clamp} from '../scene/math.js'
import {HERO_UNIT,HIGH_WATER} from '../scene/shared.js'
import cloth from '../shaders/cloth.glsl?raw'
import surface from '../shaders/spirit.vert.glsl?raw'
import spirit from '../shaders/spirit.frag.glsl?raw'
import noise from '../shaders/noise.glsl?raw'

// S125 starts at t=0. The object remains behind the ridge until its crown rises.
export function manifestationState(t){
  // The two pages share the exact gesture phase. S128 releases the
  // fingers before the flash. Light, cloth wind and eyes retain time t.
  const motion=t+curve(timeline.manifest.gestureOffset,t)
  const rise=smooth(3.63,10.73,t)
  const elevation=curve(timeline.manifest.elevation,t)
  const base=HIGH_WATER+elevation+HERO_UNIT*(-2.30*(1-rise)+.019*Math.sin(t*1.22)*rise)
  const vis=pulse(3.13,7.82,46.97,48.36,t)
  const gold=pulse(32.25,35.49,42.47,44.15,t)
  const burst=bell(18.01,.24,t)+bell(20.05,1.33,t)*.61
  const breakup=smooth(43.40,48.32,t)
  // The roar begins over the sleeve. The face holds its breath until the eyes ignite.
  const cry=curve(voice.jaw,t)*(.091+.909*smooth(18.07,18.81,t))
  const release=pulse(42.31,46.63,49.87,53.21,t)
  const entry=pulse(0,3.24,7.94,11.88,t)
  const storm=1-smooth(49.635,53.12,t)
  const rift=pulse(10.36,12.13,13.56,14.72,t)*.816+pulse(16.39,17.41,17.81,18.28,t)*.63
      +pulse(26.84,28.24,29.97,33.68,t)*.795+pulse(40.55,43.43,44.79,48.19,t)*.324
  const power=(.52*vis+.32*entry+.55*burst+release*.51)*(1.-gold*.15)
  return {t,motion,rise,base,elevation,vis,gold,burst,breakup,release,entry,storm,power,rift,cry,blink:smooth(18.02,18.31,t),
    white:.14*bell(17.993,.049,t)+.043*bell(20.11,.51,t)+.067*bell(47.49,.45,t)}
}
export {gestureTime}
export async function manifestation(stage,params){
  const {scene,s}=stage
  const corona=createCorona(stage,params)
  const {settle}=timeline.manifest
  const model=await actor('faxiang',clip=>descentClip(clip,settle))
  const seal=separateHands(model,elbowSwing(model),timeline.manifest.seal)
  const seek=articulate(model,ascend(model,seal,timeline.manifest.breath,settle,timeline.manifest.releaseCant),settle)
  const el=new T.Group()
  el.name='山后真形'
  scene.add(el)
  el.add(model.root)
  el.scale.setScalar(HERO_UNIT)
  const un={...s,...groupUniforms(params.body),uCry:U(0),uBlink:U(0),uPatterns:U(1)}
  const bindings=[]
  const vertexShader=cloth+surface
  const front=new T.ShaderMaterial({
    uniforms:un,vertexShader,fragmentShader:noise+spirit,
    transparent:true,depthWrite:false,depthFunc:T.EqualDepth,
  })
  const depth=new T.ShaderMaterial({
    uniforms:un,vertexShader,fragmentShader:noise+spirit,defines:{COVERAGE_ONLY:1},
    transparent:true,colorWrite:false,depthWrite:true,
  })
  const ink=new T.ShaderMaterial({vertexShader,uniforms:un,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,1.);}',toneMapped:false})
  const white=new T.Color(0xffffff)
  for(const mesh of model.meshes) {
    const g=mesh.geometry
    for(const [name,size] of Object.entries({_weave:3,_form:3,_relief:3,_profile:4,_mouth:4,_facets:4,_carve:4}))
      if(!g.hasAttribute(name))g.setAttribute(name,new T.BufferAttribute(new Float32Array(g.attributes.position.count*size),size))
    mesh.renderOrder=41
    mesh.material=front
    const z=mesh.clone(false)
    z.renderOrder=40
    z.material=depth
    if(mesh.isSkinnedMesh)z.skeleton=mesh.skeleton
    z.frustumCulled=false
    mesh.parent.add(z)
    bindings.push([mesh,z])
  }
  const streams=spiritStreams(stage,params,model)
  let head
  // The normal player and lab keep their original requests and shaders.
  // Only an explicit opt-in requests the separate portrait asset.
  if(new URLSearchParams(location.search).get('hanli')==='1'){
    let timeout
    try{
      const request=import('./hanli.js').then(({prepareHead})=>prepareHead(model,un))
      const limit=new Promise((_,reject)=>{
        timeout=setTimeout(()=>reject(Error('韩立头模载入超时')),12000)
      })
      const prepared=await Promise.race([request,limit])
      head=prepared.attach(bindings[0][1],[front,depth,ink])
    }catch(error){
      console.warn('韩立头模未载入，保留原版法相',error)
    }finally{clearTimeout(timeout)}
  }
  function sync(){updateUniforms(params.body,un);corona.sync();streams.sync()}
  function update(a,{weather=true}={}){
    const {motion}=a
    el.visible=a.vis>.001
    s.uFxTime.value=a.t
    s.uVis.value=a.vis
    s.uRift.value=a.rift
    s.uGold.value=a.gold
    s.uBreak.value=a.breakup
    s.uWaves.value=a.burst
    if(weather) {
      s.uWeather.value=a.storm
      s.uPointGlow.value=a.power
      s.uWind.value=1.+a.entry+2.2*a.burst+a.gold+.7*a.release
      s.uFlashColor.value.set(0x70ffe8)
    }
    un.uBlink.value=a.blink
    un.uCry.value=a.cry
    s.uHero.value.set(0,a.base,0)
    s.uFocus.value.set(0,a.base+HERO_UNIT*1.506,0)
    el.position.copy(s.uHero.value)
    corona.update(a)
    el.updateMatrixWorld(true)
    head?.reset()
    if(el.visible)seek(clamp(gestureTime(motion),0,53.92),motion,a.t)
    if(head&&el.visible)streams.rememberBrow()
    head?.update(a)
    streams.update(a)
  }
  function render(mode,state){
    un.uPatterns.value=mode==='plain'?0:1
    if(mode!=='ink')return stage.render(state)
    const prevBg=scene.background, hidden=[]
    scene.children.forEach(item=>{
      if(item.visible && item!==el && item!==stage.camera){hidden.push(item);item.visible=false}
    })
    scene.background=white
    for(const [m,z] of bindings){m.material=ink;z.visible=false}
    if(head)head.ink.value=1
    try{
      stage.render({...state,silhouette:true})
    }finally{
      if(head)head.ink.value=0
      for(const [m,z] of bindings){m.material=front;z.visible=true}
      for(const item of hidden)item.visible=true
      scene.background=prevBg
    }
  }
  return {el,model,update,sync,render,uniforms:un,head}
}
