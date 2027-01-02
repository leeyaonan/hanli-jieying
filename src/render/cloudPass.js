import * as T from 'three'
import {broadLight} from './ribbonPass.js'
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {U,smooth} from '../scene/math.js'
import {weatherField} from '../scene/air/weatherField.js'
import front from '../shaders/valleyFront.glsl?raw'
import integrate from '../shaders/billows.glsl?raw'
import noise from '../shaders/noise.glsl?raw'
import loft from '../shaders/loft.glsl?raw'
import release from '../shaders/releaseAir.glsl?raw'
import composite from '../shaders/seaMist.glsl?raw'
const screen='varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}'
class CloudPass extends Pass {
  constructor(stage){
    super()
    const {composer,s,camera}=stage
    this.broad=broadLight(stage)
    for(const target of [composer.renderTarget1,composer.renderTarget2]){
      target.depthTexture=new T.DepthTexture(target.width,target.height,T.UnsignedIntType)
    }
    this.camera=camera
    this.stage=stage
    this.emission=new T.Scene()
    this.emissionOn=false
    this.atlas=new T.WebGLRenderTarget(424,240,{type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false})
    this.air=this.atlas.clone()
    this.next=this.atlas.clone()
    this.lastFlow=null
    this.continuous=false
    this.u={...s,...this.broad.uniforms,uRadiance:U(this.air.texture),uOrigin:U(camera.position),uEyes:U(new T.Matrix3()),uScale:U(new T.Vector2()),uShift:U(new T.Vector2()),
      uCrestWind:U(0),uAfterLight:U(0),uNearFar:U(new T.Vector2()),uLensDistance:U(0),uBlur:U(0),uField:U(weatherField()),uBillows:U(this.atlas.texture),
      uCloudHistory:U(null),uCloudDelta:U(0),
      uPrevClip:U(new T.Matrix4()),uPrevEye:U(new T.Vector3()),uImage:U(null),uSolid:U(null)}
    const quad=fragmentShader=>new FullScreenQuad(new T.ShaderMaterial({
      vertexShader:screen,fragmentShader,uniforms:this.u,depthTest:false,depthWrite:false,
    }))
    this.march=quad(front+integrate)
    this.radiance=quad(noise+'\n'+release)
    this.combine=quad(noise+'\n'+loft+'\n'+composite)
    // Leave the real solid surface depth for the light crossing the mist.
    Object.assign(this.combine.material,{depthTest:true,depthWrite:true,depthFunc:T.AlwaysDepth})
  }
  setSize(w,h){
    // Limit the double downscale at intermediate settings. The final
    // fallback (.382 of output width) retains its original ray budget.
    const ratio=w/Math.max(1,this.stage.renderer.domElement.width)
    const floor=.293+[0,.050,.107][this.stage.quality]*smooth(.382,.621,ratio)
    const scale=Math.max(floor,.293+.209*this.u.uHigh.value)*Math.min(1.,1408./w)
    const air=Math.min(.5,(384+304*this.u.uHigh.value)/w)
    this.air.setSize(Math.max(2,Math.round(w*air)),Math.max(2,Math.round(h*air)))
    this.atlas.setSize(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)))
    this.next.setSize(this.atlas.width,this.atlas.height)
    this.lastFlow=null
  }
  focus(distance,blur,rise=0,after=0){
    this.u.uAfterLight.value=after
    this.u.uCrestWind.value=rise
    this.u.uLensDistance.value=distance
    this.u.uBlur.value=blur
    if(this.u.uJourney.value<=.002)this.lastFlow=null
    this.enabled=this.broad.sample()||this.emissionOn||after>.0001||this.u.uJourney.value>.002||blur>.00005||(rise>.011&&rise<1.698)
  }
  renderBank(r){
    const u=this.u,c=this.camera
    // Use current depth even when history agrees. A new occluder must win
    // immediately, including for the emission pass that shares uBillows.
    const flow=u.uFlowTime.value
    const dt=this.lastFlow===null?0:flow-this.lastFlow
    const reuse=this.continuous&&dt>0&&dt<.08&&
      c.position.distanceToSquared(u.uPrevEye.value)<32*32
    u.uCloudDelta.value=reuse?dt:0
    u.uCloudHistory.value=reuse?this.atlas.texture:null
    r.setRenderTarget(this.next)
    this.march.render(r)
    const swap=this.atlas
    this.atlas=this.next
    this.next=swap
    u.uBillows.value=this.atlas.texture
    u.uPrevClip.value.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse)
    u.uPrevEye.value.copy(c.position)
    this.lastFlow=flow
  }
  render(r,write,read){
    const u=this.u,c=this.camera
    u.uNearFar.value.set(c.near,c.far)
    u.uEyes.value.setFromMatrix4(c.matrixWorld)
    u.uScale.value.set(1/c.projectionMatrix.elements[0],1/c.projectionMatrix.elements[5])
    u.uShift.value.set(c.projectionMatrix.elements[8],c.projectionMatrix.elements[9])
    u.uImage.value=read.texture
    u.uSolid.value=read.depthTexture
    if(u.uLitBands.value)this.broad.render(r,read.depthTexture,c)
    if(u.uJourney.value>.002)this.renderBank(r)
    if(u.uAfterLight.value>.0001){
      r.setRenderTarget(this.air)
      this.radiance.render(r)
    }
    r.setRenderTarget(write)
    this.combine.render(r)
    if(this.emissionOn){
      const clear=r.autoClear
      r.autoClear=false
      r.render(this.emission,c)
      r.autoClear=clear
    }
  }
  dispose(){
    this.broad.dispose()
    this.radiance.material.dispose();this.air.dispose()
    this.next.dispose()
    this.march.material.dispose();this.combine.material.dispose()
    this.u.uField.value.dispose();this.atlas.dispose()
  }
}
export function cloudSea(stage){
  const pass=new CloudPass(stage)
  stage.composer.insertPass(pass,1)
  return pass
}
