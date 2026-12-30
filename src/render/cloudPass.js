import * as T from 'three'
import {broadLight} from './ribbonPass.js'
import {Pass,FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {U} from '../scene/math.js'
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
    this.emission=new T.Scene()
    this.emissionOn=false
    this.atlas=new T.WebGLRenderTarget(424,240,{type:T.HalfFloatType,depthBuffer:false,stencilBuffer:false})
    this.air=this.atlas.clone()
    this.u={...s,...this.broad.uniforms,uRadiance:U(this.air.texture),uOrigin:U(camera.position),uEyes:U(new T.Matrix3()),uScale:U(new T.Vector2()),uShift:U(new T.Vector2()),
      uCrestWind:U(0),uAfterLight:U(0),uNearFar:U(new T.Vector2()),uLensDistance:U(0),uBlur:U(0),uField:U(weatherField()),uBillows:U(this.atlas.texture),
      uImage:U(null),uSolid:U(null)}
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
    const scale=(.293+.209*this.u.uHigh.value)*Math.min(1.,1408./w)
    const air=Math.min(.5,(384+304*this.u.uHigh.value)/w)
    this.air.setSize(Math.max(2,Math.round(w*air)),Math.max(2,Math.round(h*air)))
    this.atlas.setSize(Math.max(2,Math.round(w*scale)),Math.max(2,Math.round(h*scale)))
  }
  focus(distance,blur,rise=0,after=0){
    this.u.uAfterLight.value=after
    this.u.uCrestWind.value=rise
    this.u.uLensDistance.value=distance
    this.u.uBlur.value=blur
    this.enabled=this.broad.sample()||this.emissionOn||after>.0001||this.u.uJourney.value>.002||blur>.00005||(rise>.011&&rise<1.698)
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
    if(u.uJourney.value>.002){
      r.setRenderTarget(this.atlas)
      this.march.render(r)
    }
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
    this.march.material.dispose();this.combine.material.dispose()
    this.u.uField.value.dispose();this.atlas.dispose()
  }
}
export function cloudSea(stage){
  const pass=new CloudPass(stage)
  stage.composer.insertPass(pass,1)
  return pass
}
