import * as T from 'three'
import {rng,U} from '../scene/math.js'
import cloth from '../shaders/cloth.glsl?raw'
// The shader attaches flecks to a subsample of the *animated* vertex buffer.
// No CPU position updates, no point sprites cut from the film.
export function emitSurface(scene,mesh,uniforms){
  if(!mesh?.skeleton || !mesh.geometry.attributes.skinWeight)return {update(){}}
  const geo=mesh.geometry, n=Math.min(31500,geo.attributes.position.count)
  const dots=new T.BufferGeometry()
  const r=rng(937123)
  const sample=new Uint32Array(n)
  for(let i=0;i<n;i++)sample[i]=Math.floor((i+r())*geo.attributes.position.count/n)
  for(const [key,src] of Object.entries({position:'position',aNormal:'normal',aJoint:'skinIndex',aWeights:'skinWeight',aWeave:'_weave',aForm:'_form',aRelief:'_relief'})){
    const from=geo.attributes[src]
    const data=new Float32Array(n*from.itemSize)
    for(let i=0;i<n;i++){
      for(let j=0;j<from.itemSize;j++)data[i*from.itemSize+j]=from.getComponent(sample[i],j)
    }
    dots.setAttribute(key,new T.BufferAttribute(data,from.itemSize))
  }
  dots.setAttribute('aRand',new T.BufferAttribute(Float32Array.from({length:n*4},r),4))
  if(!mesh.skeleton.boneTexture)mesh.skeleton.computeBoneTexture()
  const mat=new T.ShaderMaterial({
    transparent:true,blending:T.AdditiveBlending,depthWrite:false,
    uniforms:{...uniforms,uJoints:U(mesh.skeleton.boneTexture),uBind:U(mesh.bindMatrix),uMeshWorld:U(new T.Matrix4())},
    vertexShader:cloth+`
      uniform sampler2D uJoints;
      uniform mat4 uBind, uMeshWorld;
      uniform float uFxTime,uVis,uGold,uBreak,uWaves,uSize;
      uniform float uFxSize,uFxAmount,uFxDrift,uFxEvaporation,uFxCluster;
      uniform vec2 uCss;
      uniform vec3 uHero,uFxSpark,uFxHighlight;
      attribute vec4 aRand, aJoint, aWeights;
      attribute vec3 aNormal, aWeave, aForm, aRelief;
      varying vec4 vEnergy;
      mat4 bone(float i) {
        int side=textureSize(uJoints,0).x;
        int off=int(i)*4;
        ivec2 p=ivec2(off%side,off/side);
        return mat4(texelFetch(uJoints,p,0),texelFetch(uJoints,p+ivec2(1,0),0),texelFetch(uJoints,p+ivec2(2,0),0),texelFetch(uJoints,p+ivec2(3,0),0));
      }
      void main(){
        mat4 skin=uMeshWorld*(bone(aJoint.x)*aWeights.x+bone(aJoint.y)*aWeights.y+bone(aJoint.z)*aWeights.z+bone(aJoint.w)*aWeights.w)*uBind;
        vec3 pt=(skin*vec4(position,1.)).xyz;
        vec3 N=normalize(mat3(skin)*aNormal);
        vec3 local=(pt-uHero)/uSize;
        float t=uFxTime;
        local=windOverCloth(local,position,aForm,aRelief,aWeave,t);
        pt=uHero+local*uSize;
        float duration=.48+.58*aRand.z;
        float travel=fract(t*(.13+.21*aRand.z)+aRand.x);
        float age=clamp(travel/duration,.0,1.);
        float shimmer=sin(3.14159265*age);
        float free=smoothstep(.32,.95,aRand.w)*age*age;
        float tail=clamp((uBreak-(.21*local.y+.249*aRand.y+.192))/.52,0.,1.);
        vec3 direction=normalize(local+vec3(.2*(aRand.x-.5),-.64,aRand.z-.5));
        vec3 drift=vec3(.58*sin(3.*aRand.y+13.*age+local.x),.78,.49*cos(6.7*aRand.z+10.*age));
        float haze=step(.768,aRand.y);
        float scatter=.005+uFxDrift*free*(1.63+uWaves);
        scatter+=haze*uFxDrift*(.071+.24*age);
        pt+=uSize*(scatter*(N+drift)+tail*tail*2.1*(direction+drift*.41));
        float facing=abs(dot(N,normalize(cameraPosition-pt)));
        float edge=1.-facing;
        float life=(.163+.84*edge)*shimmer*shimmer*(1.-aWeave.z*.886)*smoothstep(-.2,.42,local.y);
        float fade=uVis*uFxAmount*(life*(1.-tail)+sin(tail*3.14159));
        float boost=pow(fract(aRand.y*1.315),5.);
        vec3 color=mix(uFxSpark,uFxHighlight,clamp(aWeave.g+.24*aRand.z+.35*uGold,0.,1.));
        float glint=pow(.5+.5*sin(5.7*t+22.*local.x+8.*local.y+aRand.z*63.),6.);
        vEnergy=vec4(color*(.41+1.41*boost+glint*2.48),fade);
        vec4 eye=viewMatrix*vec4(pt,1.);
        gl_Position=projectionMatrix*eye;
        float scale=clamp(uSize*projectionMatrix[1][1]/max(24.,-eye.z),.31,1.59)*uCss.y/680.;
        float dotSize=(.91+boost*.89+glint*1.17)*uFxSize;
        float spread=9.1+uFxCluster*(9.5+16.48*aRand.z+4.28*glint);
        gl_PointSize=clamp(mix(dotSize,spread,haze)*scale,.65,53.);
        if(haze>.5){
          float tuft=.5+.5*cos(3.11*t+13.5*local.x+3.71*local.y+1.39*sin(.455*t+18.24*local.z));
          float side=smoothstep(.2,.94,edge);
          float mark=clamp(.24+.25*aRelief.y+.567*aForm.b+.42*aWeave.g+.21*aWeave.r,0.,1.);
          float fill=.26+1.41*tuft*tuft;
          float mist=shimmer*shimmer*(.049+.075*free)*(.26+.74*side)*mark*fill;
          mist*=smoothstep(-.23,.51,local.y)*uVis*(1.-aWeave.z*.986)*(1.-aForm.g*.963);
          mist*=1.+uBreak*1.19+uWaves*.31;
          vEnergy=vec4(mix(vec3(.014,.801,.657),color,.47+.32*aWeave.r),mist*uFxEvaporation);
        }
      }`,
    fragmentShader:`
      varying vec4 vEnergy;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float a=max(0.,1.-4.*dot(p,p));
        gl_FragColor=vec4(vEnergy.rgb,a*a*vEnergy.a);
      }`,
  })
  const obj=new T.Points(dots,mat)
  obj.frustumCulled=false
  obj.name='散入风中的晶尘'
  obj.renderOrder=47
  scene.add(obj)
  // A replacement can reuse the vertex buffer but hide some triangles.
  // Keep the original random sequence for every surviving point and
  // restore the full, non-indexed draw when the original mesh returns.
  let active=geo
  const masks=new WeakMap()
  function select(g){
    active=g
    if(g===geo||!g.index){dots.setIndex(null);return}
    if(!masks.has(g)){
      const used=new Uint8Array(geo.attributes.position.count)
      for(const vertex of g.index.array)used[vertex]=1
      const keep=[]
      for(let i=0;i<n;i++)if(used[sample[i]])keep.push(i)
      masks.set(g,new T.Uint16BufferAttribute(keep,1))
    }
    dots.setIndex(masks.get(g))
  }
  return {obj,update(a){
    if(mesh.geometry!==active)select(mesh.geometry)
    obj.visible=a.vis>.001
    if(obj.visible){
      mesh.skeleton.update()
      mat.uniforms.uMeshWorld.value.multiplyMatrices(mesh.matrixWorld,mesh.bindMatrixInverse)
      mat.uniforms.uJoints.value=mesh.skeleton.boneTexture
    }
  }}
}
