import * as T from 'three'
import {U,V,rad,smooth,lerp,bell,pi,pulse} from '../scene/math.js'
import {curve,sample3} from '../timeline/curves.js'
import noise from '../shaders/noise.glsl?raw'
import drape from '../shaders/carpet.vert.glsl?raw'
import silk from '../shaders/silk.glsl?raw'
import {brocade} from './carpet/brocade.js'
import {edit} from '../timeline/score.js'
const {escape}=edit.flight
const orbit=edit.flight.carpet
function textile(parent,u){
  const g=new T.PlaneGeometry(1,1,60,95)
  g.boundingSphere=new T.Sphere(V(),9.47)
  const m=new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.572,metalness:.182})
  const shadow=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide})
  for(const mat of [m,shadow]){
    mat.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,u)
      const depth=mat!==m
      sh.vertexShader=drape+'\nvarying vec2 vSilk;\n'+sh.vertexShader
        .replace('#include <begin_vertex>',`vSilk=vec2(uv.x,1.-uv.y);
          vec3 transformed=carpetAt(vSilk);`)
      if(depth)return
      sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',`#include <beginnormal_vertex>
        vec2 st=vec2(uv.x,1.-uv.y);
        vec3 ax=carpetAt(st+vec2(.004,0.))-carpetAt(st-vec2(.004,0.));
        vec3 ay=carpetAt(st+vec2(0.,.004))-carpetAt(st-vec2(0.,.004));
        objectNormal=normalize(cross(ay,ax));`)
      sh.fragmentShader=noise+silk+`
        uniform float uFooting;
        uniform vec4 uRightSole,uLeftSole;
        float shadeAtBoot(vec2 p,vec4 sole) {
          vec2 axis=sole.zw-sole.xy;
          vec2 d=p-sole.xy;
          float k=clamp(dot(d,axis)/max(.0001,dot(axis,axis)),0.,1.);
          vec2 v=d-k*axis;
          return exp(-dot(v,v)*368.);
        }
      `+sh.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          float fiber,leaf,gloss;
          vec3 fabric=brocade(fiber,leaf,gloss);
          diffuseColor.rgb=fabric*mix(vec3(.703,.534,.496),vec3(.512,.384,.277),uWeather);`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=.698-leaf*.192+.063*fiber;`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=.087+leaf*.514;`)
        .replace('#include <opaque_fragment>',`
          float shine=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),2.77);
          vec3 inc=mix(vec3(1.081,.071,.159),vec3(2.04,.659,.271),leaf);
          float pulse=.41+.147*uWake+.16*uGust+.126*sin(2.23*uClock+vSilk.y*8.41);
          outgoingLight+=inc*(pulse*.512+.162*shine)*gloss*(1.-uWeather*.456);
          outgoingLight+=vec3(1.31,.56,.499)*(shine*.282*(.231+leaf)+.181*leaf*leaf*gloss)*(1.-uWeather*.71);
          outgoingLight+=vec3(.857,.091,.213)*uGlow*gloss;
          outgoingLight+=vec3(.591,.147,.162)*uTrain*(.49+.39*leaf+.697*gloss);
          float nearEye=1.-smoothstep(2.82,7.71,length(vViewPosition));
          outgoingLight*=mix(vec3(1.),vec3(.732,.625,.599),nearEye*(1.-uGlow*.63));
          vec2 patchPos=(vSilk-.5)*vec2(3.15,5.25)-vec2(0.,.32);
          float contact=max(shadeAtBoot(patchPos,uRightSole),shadeAtBoot(patchPos,uLeftSole));
          float soft=1.-smoothstep(.0,.128,length(vSilk-vec2(.5,.547)));
          outgoingLight*=1.-uFooting*(.37*soft+.45*contact);
          #include <opaque_fragment>`)
    }
  }
  const rug=new T.Mesh(g,m)
  rug.name='红绫飞毯';rug.castShadow=true;rug.receiveShadow=true;rug.customDepthMaterial=shadow
  parent.add(rug)
  return rug
}
function tails(parent,u) {
  const mesh=new T.PlaneGeometry(1,1,84,1)
  const g=new T.InstancedBufferGeometry()
  g.index=mesh.index
  g.setAttribute('uv',mesh.attributes.uv)
  g.setAttribute('position',mesh.attributes.position)
  g.instanceCount=26
  const wind=new T.Mesh(g,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:drape+`
      uniform float uGlow;
      varying vec2 vUv;
      varying vec3 vSwirl;
      uniform vec3 uAfter;
      float randomWave(float seed){return fract(sin(seed*15.37)*416.132);}
      void main(){
        float id=float(gl_InstanceID)+1.;
        float seed=randomWave(id);
        float a=6.283185*seed;
        float signX=mod(id,2.)<.5?1.:-1.;
        float f=uv.x;
        float along=1.-smoothstep(.4,.97,id/26.);
        float drop=smoothstep(.1,.84,id/26.);
        float lengthZ=3.18+drop*(6.96+uWake*12.4);
        float x=.501+signX*mix(.47,.14,seed*drop);
        vec2 at=vec2(x,max(0.,.96-f*lengthZ/uExtent.y));
        vec3 p=carpetAt(at);
        float free=max(0.,f*lengthZ-.96*uExtent.y);
        float lag=smoothstep(0.,5.,free);
        float u=uClock*(2.71+.23*seed)-f*lengthZ*(.47+seed*.27);
        float wave=sin(u+a)+.38*cos(1.81*u+id);
        float side=cos(u*.8+id)+.29*sin(u*1.57+a);
        p.z-=free;
        p.xy+=uAfter.xy*free*.026;
        p.x+=signX*(.038+.094*side)*(1.-lag)+lag*(1.583*side+.531*sin(a*5.199));
        p.y+=.051*wave-.136+lag*(wave*.693-f*.391);
        float core=step(.69,randomWave(id+21.));
        float h=mix(.535+1.09*lag,.041+.067*lag,core);
        vec3 q=vec3(sin(a),cos(a),.096)*(uv.y-.5)*h;
        p+=q;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        vUv=uv;
        vSwirl=vec3(seed,core,(.113+.261*uGlow+.029*wave+.612*uWake)
          *(1.-.64*uTrain)*smoothstep(.43,2.9,length((modelViewMatrix*vec4(p,1.)).xyz)));
      }`,
    fragmentShader:noise+`
      varying vec2 vUv;
      varying vec3 vSwirl;
      uniform float uWeather,uClock;
      void main(){
        vec2 uv=vUv;
        float coil=sn(vec2(uv.x*6.-uClock*1.46,vSwirl.x*37.34+uv.y*1.67));
        float strip=pow(max(0.,1.-2.*abs(uv.y-.5)),1.87);
        float opacity=strip*smoothstep(.0,.216,uv.x)*pow(max(0.,1.-uv.x),1.32);
        vec3 hue=mix(vec3(1.321,.098,.231),vec3(.801,.142,1.58),smoothstep(.16,.82,vSwirl.x+.53*uv.x-.24));
        hue+=vSwirl.y*vec3(.127,.147,.19);
        gl_FragColor=vec4(hue,opacity*(.144+.731*coil)*vSwirl.z*(1.-uWeather*.48)*(.74+.413*vSwirl.y));
      }`
  }))
  wind.name='粉紫曳芒';wind.renderOrder=32;wind.frustumCulled=false
  const count=824,pollen=new T.BufferGeometry()
  pollen.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
  const motes=new T.Points(pollen,new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:noise+drape+`
      uniform vec2 uCss;
      varying float vOpacity;
      void main(){
        float id=float(gl_VertexID);
        float a=hash(id*2.24+51.),b=hash(id*3.71+41.),c=hash(id*.331+8.);
        float t=fract(uClock*(.399+.55*b)+c);
        vec3 p=carpetAt(vec2(a,.96));
        p.z-=t*(6.1+uWake*(4.82+6.4*a));
        p.x+=(.594+1.294*t)*cos(b*13.+t*2.);
        p.y+=(b-.409)*(1.69+1.18*t)+.14*cos(7.23*t+a);
        vec4 eye=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*eye;
        gl_PointSize=clamp(.014*uCss.y/max(.3,-eye.z),1.,4.2);
        vOpacity=(.34+.59*cos(5.*uClock+40.13*b))*(1.-t)*smoothstep(.01,.1,t)*(.49+uWake);
      }`,
    fragmentShader:`
      varying float vOpacity;
      void main(){
        vec2 uv=gl_PointCoord-.5;
        gl_FragColor=vec4(1.76,.946,1.751,max(.0,vOpacity)*smoothstep(.0,.38,.5-length(uv)));
      }`
  }))
  motes.name='飞毯晶尘';motes.frustumCulled=false;motes.renderOrder=33
  parent.add(motes,wind)
}

// Both versions use the same platform, rail and contact frame. Selecting
// the procedural carpet skips all five embroidery requests.
export async function flyingSilk(stage){
  const {s,scene}=stage
  const contact={strength:U(0),R:U(new T.Vector4()),L:U(new T.Vector4())}
  const u={...s,uFooting:contact.strength,uRightSole:contact.R,uLeftSole:contact.L,uClock:s.uFlowTime,uCloth:U(1),uLift:U(0),uWake:U(.56),uGust:U(0),uGlow:U(0),
    uTrain:U(0),uExtent:U(new T.Vector2(3.15,5.25)),uAfter:U(V())}
  const platform=new T.Group(),gel=new T.Group()
  platform.name='御毯轨道'
  platform.add(gel);scene.add(platform)
  const original=new URLSearchParams(location.search).get('carpet')==='original'
  const fabric=original?null:await brocade(stage,gel,u)
  const solid=fabric?.solid??textile(gel,u)
  if(original)tails(gel,u)
  function update(p){
    const {t}=p
    platform.visible=t>.63&&t<120.199
    if(!platform.visible)return
    platform.position.copy(p.p)
    platform.rotation.set(0,p.heading+pi,-p.bank*.903,'YXZ')
    const lost=bell(59.226,.323,t)
    sample3(gel.position,orbit,t)
    const scale=curve(orbit,t,4)
    gel.scale.setScalar(scale)
    gel.position.x+=curve(escape,t)
    gel.position.y+=curve(escape,t,2)
    gel.position.z+=curve(escape,t,3)
    gel.rotation.set(curve(escape,t,4)-.044*pulse(3.712,4.28,8.77,11.,t),rad(curve(orbit,t,5))+curve(escape,t,5),curve(orbit,t,6)+curve(escape,t,6),'YXZ')
    u.uCloth.value=1.-.843*pulse(3.57,4.11,8.47,10.96,t)
    gel.rotation.y+=rad(curve(edit.flight.train,t,2))
    u.uTrain.value=curve(edit.flight.train,t)
    u.uWake.value=.245+.846*p.speed+.613*pulse(58.41,59.03,59.79,60.63,t)
    u.uGust.value=lost+bell(58.54,.27,t)*1.3
    u.uGlow.value=bell(2.94,1.52,t)+bell(119.879,.276,t)
    u.uAfter.value.set(12*p.bank,.682*p.speed,0)
    if(fabric){
      fabric.spine.recalc(p,u)
      // Mu updates this after posing. Default to the support patch in
      // the legacy character rig, including deep links and reverse seeks.
      u.uAvoid.value.set(0,0,0,scale)
    }
  }
  return {platform,gel,solid,update,contact,u:fabric?u:undefined,spine:fabric?.spine}
}
