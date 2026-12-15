import * as T from 'three'
import {U} from '../scene/math.js'
import {stripGeometry} from '../effects/streams.js'
import {additive} from '../effects/light.js'

// Broad streamers cross the entire lens, sometimes several dozen times.
// Shade just those diffuse wisps at lower resolution. Narrow filaments and
// sparks still use the main depth buffer and its original pixel density.
export function broadLight(stage){
  const scene=new T.Scene()
  const target=new T.WebGLRenderTarget(320,180,{type:T.HalfFloatType})
  const uSolid=U(null),active=U(0)
  const fill=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{uSolid},
    vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D uSolid;varying vec2 vUv;
      void main(){gl_FragColor=vec4(0.);gl_FragDepth=texture2D(uSolid,vUv).x;}`,
    depthWrite:true,depthTest:true,depthFunc:T.AlwaysDepth,
  }))
  fill.frustumCulled=false
  fill.name='光带处的山、树与衣袖深度'
  scene.add(fill)
  // In the full scene the moving wisps at order 64 darken the light
  // behind them. Reuse their exact transforms and optical depth here,
  // but attenuate only. Their own colour is already in the full-size pass.
  const foreground=stage.clouds.foreground
  const veil=foreground.clone()
  const fog=foreground.material
  veil.name='宽带上的前云遮挡'
  veil.material=new T.ShaderMaterial({
    uniforms:fog.uniforms,vertexShader:fog.vertexShader,fragmentShader:fog.fragmentShader,
    side:fog.side,depthWrite:false,transparent:true,forceSinglePass:true,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,
  })
  scene.add(veil)
  const draws=[]
  function ribbons(name,u,vs,fs,n,steps,seed,order,selection){
    const original=stripGeometry(n,steps,seed)
    const {aRand,aVary}=original.attributes
    function subset(wide,parent){
      const ids=[]
      for(let i=0;i<n;i++)if(selection(aRand,aVary,i)===wide)ids.push(i)
      const g=new T.InstancedBufferGeometry()
      g.setAttribute('position',original.attributes.position)
      g.setIndex(original.index)
      for(const attribute of ['aRand','aVary']){
        const values=new T.InstancedBufferAttribute(new Float32Array(4*ids.length),4)
        ids.forEach((idx,i)=>values.copyAt(i,original.attributes[attribute],idx))
        g.setAttribute(attribute,values)
      }
      g.instanceCount=ids.length
      const strip=new T.Mesh(g,additive(u,vs,fs))
      strip.name=wide?name+' · 宽':name
      strip.frustumCulled=false
      strip.renderOrder=order
      parent.add(strip)
      return strip
    }
    const thin=subset(false,stage.scene),wide=subset(true,scene)
    draws.push(wide)
    return {set visible(on){thin.visible=wide.visible=on}}
  }
  function sample(){
    veil.visible=foreground.visible
    active.value=draws.some(draw=>draw.visible)?1:0
    return active.value>0
  }
  function render(r,depth,camera){
    const {x:w,y:h}=stage.s.uCss.value
    const ratio=Math.min(.47,(380+398*stage.s.uHigh.value)/Math.max(w,h))
    target.setSize(Math.max(2,Math.round(w*ratio)),Math.max(2,Math.round(h*ratio)))
    uSolid.value=depth
    r.setRenderTarget(target)
    r.render(scene,camera)
  }
  function dispose(){
    veil.material.dispose()
    fill.material.dispose()
    fill.geometry.dispose()
    target.dispose()
  }
  return {ribbons,render,sample,dispose,uniforms:{uBroad:U(target.texture),uLitBands:active}}
}
