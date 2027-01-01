import {lightFields} from './光场.js'
// 两次抓取只在提供单采样深度纹理的宿主启用。前者含真实地貌，后者含灵体首面。
// 首面只参与一次着色。云雾积分与宿主稍后的大气通道共用下摆的光学厚度。
export function depthPair({T,make,common}){
 const fields=lightFields(T)
 const v='void main(){gl_Position=vec4(2.,2.,2.,1.);}',f='void main(){discard;}'
 for(const [name,order] of [['Solid',26],['Lower',42.5]]){
  const probe=make(new T.PlaneGeometry(.01,.01),v,f,order)
  probe.name='本帧深度 · '+name
  probe.material.colorWrite=false
  const flag=common['uHas'+name]={value:0},slot=common['u'+name]={value:null}
  const temps=new Map()
  function capture(r){
   const into=r.getRenderTarget()
   flag.value=0;slot.value=null
   if(!into?.depthTexture||into.samples>0)return
   const {width:w,height:h}=into
   let t=temps.get(r)
   if(!t){
    const z=into.depthTexture
    t=new T.WebGLRenderTarget(w,h,{format:T.RedFormat,depthTexture:new T.DepthTexture(w,h,z.type)})
    temps.set(r,t)
   }
   t.setSize(w,h);r.initRenderTarget(t)
   r.copyTextureToTexture(into.depthTexture,t.depthTexture)
   r.setRenderTarget(into)
   flag.value=1;slot.value=t.depthTexture
  }
  probe.onBeforeRender=(renderer,scene,camera)=>{
   capture(renderer)
   fields.draw(name,renderer,scene,camera)
  }
  probe.material.addEventListener('dispose',()=>{for(const t of temps.values())t.dispose();temps.clear()})
 }
 return fields.attach
}
export const softDepth=`
uniform float uHasSolid,uHasLower;
uniform highp sampler2D uSolid,uLower;
float readVeil(vec3 D,float z,bool writing,ivec2 pixel){
 float current=texelFetch(uLower,pixel,0).r;
 float solid=texelFetch(uSolid,pixel,0).r;
 if(current>=solid){
  if(writing)discard;
  return current;
 }
 float d=project.y/min(-1.e-9,2.*current-1.-project.x)/z;
 vec3 p=uViewer+D*d;
 if(p.y>.65){
  if(writing)discard;
  return current;
 }
 vec4 n=textureLod(uNoise,p*vec3(1.4,.92,1.5)+vec3(.039,-.075,.028)*uT,0.);
 float h=p.y+.173*(dot(n,vec4(.5,.3,.14,.06))-.5);
 float amount=smoothstep(.173,.514-.047*uWarm,h);
 // 深度缓冲为倒深度。脚下恢复原景，云线随雾的形状渐入。
 if(writing&&amount>=1.)discard;
 return mix(solid,current,amount);
}
`
