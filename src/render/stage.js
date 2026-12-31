import * as T from 'three'
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js'
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js'
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js'
import {FXAAShader} from 'three/addons/shaders/FXAAShader.js'
import {ShaderPass} from 'three/addons/postprocessing/ShaderPass.js'
import {C,V,U,clamp,groupUniforms,updateUniforms} from '../scene/math.js'
import {shared,syncShared} from '../scene/shared.js'
import {addSky} from '../scene/sky.js'
import {buildValley} from '../scene/terrain.js'
import {buildClouds} from '../scene/clouds.js'
import {LoadError} from '../scene/loading.js'
import finish from '../shaders/finish.glsl?raw'
export function createStage(canvas,params,{falls,landmark}={}) {
  let renderer
  try{
    renderer=new T.WebGLRenderer({canvas,powerPreference:'high-performance',antialias:false,stencil:false,alpha:false})
  }catch(cause){
    if(!cause.message?.startsWith('Error creating WebGL context'))throw cause
    throw new LoadError('WEBGL2','无法启动 WebGL 2',cause)
  }
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.autoClear=true
  renderer.info.autoReset=false
  renderer.shadowMap.type=T.PCFSoftShadowMap
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(54,16/9,.09,22000)
  scene.add(camera)
  const s=shared(params)
  const sky=addSky(scene,s)
  const valley=buildValley(scene,s,falls,landmark)
  const clouds=buildClouds(scene,renderer,s)
  const composer=new EffectComposer(renderer)
  const renderPass=new RenderPass(scene,camera)
  const bloom=new UnrealBloomPass(new T.Vector2(640,360))
  // Keep highlights in linear HDR through bloom. Only the last pass maps to sRGB.
  const lens=new ShaderPass({
    uniforms:{tDiffuse:U(null),uAfterword:U(0),uClock:U(0),uPressure:U(0),uWhite:U(0),uSpeed:U(0),uGlint:U(0),
      uSunAt:U(new T.Vector2()),uAmount:U(0),uFocusAt:U(new T.Vector2()),uPixel:U(new T.Vector2()),
      uPanorama:U(new T.Vector2()),
      ...groupUniforms(params.lens,'uLens')},
    vertexShader:'varying vec2 vUv; void main(){ vUv=uv;gl_Position=vec4(position.xy,0.,1.); }',
    fragmentShader:finish,
  })
  // The prologue and the apparition both smooth HDR edges before the
  // final lens pass. Keep a single pass and a shared resolution uniform.
  const smoothEdges=new ShaderPass(FXAAShader)
  smoothEdges.uniforms.resolution=lens.uniforms.uPixel
  smoothEdges.enabled=false
  composer.addPass(renderPass);composer.addPass(bloom);composer.addPass(smoothEdges);composer.addPass(lens)
  const u=lens.uniforms
  u.tRays=U(bloom.renderTargetsHorizontal[0].texture)
  let maxWidth=1832,pixelRatio=1.25,width=16,height=9,quality=2
  let softScale=1
  function resize(w=canvas.clientWidth,h=canvas.clientHeight) {
    const aspect=Math.max(1,w)/Math.max(1,h)
    camera.aspect=aspect;camera.updateProjectionMatrix()
    const full=Math.min(devicePixelRatio,pixelRatio,maxWidth/Math.max(w,h))
    const longest=Math.max(w,h)*full
    // A smaller screen should not drop through the same number of
    // resolution steps as a full-width display. Reduce sample density first.
    const floor=Math.min(704,longest*.72)
    const ratio=full*Math.max(softScale,floor/Math.max(1,longest))
    s.uHigh.value=Math.min(quality*.5,clamp((softScale-.55)*2.41,0,1))
    width=Math.max(2,Math.round(w*ratio*.5)*2)
    height=Math.max(2,Math.round(h*ratio*.5)*2)
    // Reallocating a live WebGL drawing buffer can block on previously
    // queued frames. Keep it at this quality's output size. Only the
    // working targets (including depth and weather) follow the load.
    const outputW=Math.max(2,Math.round(w*full*.5)*2)
    const outputH=Math.max(2,Math.round(h*full*.5)*2)
    if(canvas.width!==outputW||canvas.height!==outputH)renderer.setSize(outputW,outputH,false)
    composer.setSize(width,height)
    const bloomScale=Math.min([.38,.56,.78][quality],.38+.4*s.uHigh.value)
    bloom.setSize(Math.floor(width*bloomScale),Math.floor(height*bloomScale))
    s.uCss.value.set(width,height)
    u.uPixel.value.set(1/width,1/height)
  }
  function setQuality(n){
    n=Number.isInteger(n)?clamp(n,0,2):2
    quality=n
    maxWidth=[1024,1440,1920][n]
    pixelRatio=[.83,1,1.5][n]
    resize()
  }
  function sync(){
    syncShared(s,params)
    const p=params.lens
    bloom.strength=p.bloom;bloom.radius=p.spread;bloom.threshold=p.threshold
    renderer.toneMappingExposure=p.exposure
    updateUniforms(p,u,'uLens')
  }
  const at=V(),sun=V(),dir=V()
  function render(state={}){
    renderer.info.reset()
    state.before?.()
    sky.update()
    camera.updateMatrixWorld()
    camera.getWorldDirection(dir)
    const span=camera.aspect*Math.tan(camera.fov*Math.PI/360)
    u.uPanorama.value.set(camera.userData.panorama||0,span)
    u.uClock.value=s.uClock.value
    u.uSpeed.value=state.speed||0
    u.uPressure.value=state.pressure||0
    u.uWhite.value=state.white||0
    at.copy(s.uFocus.value).sub(camera.position)
    u.uGlint.value=Math.max(0,dir.dot(at.normalize()))*s.uPointGlow.value
    at.copy(s.uFocus.value).project(camera)
    u.uFocusAt.value.set(at.x,at.y).multiplyScalar(.5).addScalar(.5)
    sun.copy(camera.position).addScaledVector(s.uSunVec.value,6500).project(camera)
    u.uSunAt.value.set(sun.x,sun.y).multiplyScalar(.5).addScalar(.5)
    u.uAmount.value=Math.max(0,dir.dot(s.uSunVec.value))**3
    if(state.silhouette)renderer.render(scene,camera)
    else composer.render(0)
  }
  sync();resize()
  return {get quality(){return quality},renderer,scene,camera,s,sky,valley,clouds,composer,bloom,lens,smoothEdges,render,resize,sync,setQuality,
    dimensions:()=>[width,height],scale(v){softScale=clamp(v,.382,1);resize()}}
}
