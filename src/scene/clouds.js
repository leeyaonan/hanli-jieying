import * as T from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'
import {U,V,rng,tau} from './math.js'
import front from '../shaders/valleyFront.glsl?raw'
import noise from '../shaders/noise.glsl?raw'
import field from '../shaders/cloudField.glsl?raw'
import { HIGH_WATER } from './shared.js'
function makeField(renderer,s) {
  const tile=new T.WebGLRenderTarget(1024,1024,{depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipMapLinearFilter})
  tile.texture.name='Procedural cloud optical depths'
  const gen=new T.ShaderMaterial({
    uniforms:{uVolume:s.uVolume,uSalt:s.uSalt},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:noise+field,
    depthWrite:false,depthTest:false,
  })
  const quad=new FullScreenQuad(gen)
  const old=renderer.getRenderTarget()
  renderer.setRenderTarget(tile)
  quad.render(renderer)
  renderer.setRenderTarget(old)
  gen.dispose();quad.dispose()
  return tile
}
export function cloudLayer(scene,s,atlas,points,layer){
  const geo=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(1,1)
  geo.index=quad.index
  geo.setAttribute('position',quad.attributes.position)
  geo.setAttribute('uv',quad.attributes.uv)
  const a=[],b=[]
  for(const p of points) {
    a.push(...p.slice(0,4))
    b.push(p[4],p[5],p[6],p[7])
  }
  geo.setAttribute('source',new T.InstancedBufferAttribute(new Float32Array(a),4))
  geo.setAttribute('varyingSize',new T.InstancedBufferAttribute(new Float32Array(b),4))
  geo.instanceCount=points.length
  const material=new T.ShaderMaterial({
    uniforms:{...s,atlas:U(atlas.texture),layer:U(layer)},
    depthWrite:false,transparent:true,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:front+`
      attribute vec4 source, varyingSize;
      uniform float uClock, uWind, uWeather, layer, uAirForeground,uAirSea;
      uniform vec3 uHero;
      varying vec2 vUv,vTile;
      varying vec4 vAir;
      varying float vFade;
      varying vec4 vBank;
      void main(){
        float seed=abs(varyingSize.w);
        vec3 anchor=source.xyz;
        float wind=uClock*(.036+fract(seed*4.3)*.022);
        anchor.x+=source.w*(.085+.13*layer)*sin(wind+seed);
        anchor.y+=source.w*.017*cos(wind*1.31+seed);
        anchor.z+=source.w*.037*cos(1.18*wind+seed);
        vec3 diff=cameraPosition-anchor;
        float dst=length(diff);
        vec3 dir=diff/max(dst,.1);
        vec3 tangent=normalize(vec3(dir.z,.00001,-dir.x));
        vec3 bitangent=normalize(cross(dir,tangent));
        vec3 right=mix(tangent,vec3(viewMatrix[0].x,viewMatrix[1].x,viewMatrix[2].x),smoothstep(.58,.98,abs(dir.y)));
        vec3 up=mix(bitangent,vec3(viewMatrix[0].y,viewMatrix[1].y,viewMatrix[2].y),smoothstep(.58,.98,abs(dir.y)));
        float vertically=mix(varyingSize.x,source.w*.804,abs(dir.y)*abs(dir.y));
        float cosR=cos(.113*sin(seed)),sinR=sin(.113*sin(seed));
        vec2 q=position.xy*vec2(source.w,vertically);
        q=mat2(cosR,sinR,-sinR,cosR)*q;
        vec3 world=anchor+right*q.x+up*q.y;
        // Every corner of the rotated quad lies within this half-diagonal.
        float center=length(anchor.xz);
        float margin=abs(center-uValleyFront.x)-.5*length(vec2(source.w,vertically));
        bool swept=uValleyFront.z*uWakeGain>0.&&margin<=4.8*uValleyFront.y;
        vBank=vec4(world,swept?1./max(97.,vertically):0.);
        vUv=vec2(mix(uv.x,1.-uv.x,step(0.,varyingSize.w)),uv.y);
        vTile=vec2(mod(varyingSize.y,4.),floor(varyingSize.y/4.));
        vAir=vec4(varyingSize.z,exp(-.00174*center),smoothstep(400.,6500.,dst),seed);
        float soft=smoothstep(.149,.46,dst/source.w);
        float entry=1.-smoothstep(7000.,11500.,dst);
        vFade=entry*soft*mix(uAirSea,uAirForeground,layer);
        if(layer>.5) vFade*=smoothstep(30.,425.,dot(anchor-uHero,normalize(cameraPosition-uHero)));
        // vFade and density are constant for a whole quad. If even an
        // opaque atlas texel on the crest fails the alpha test, skip it.
        float ceiling=vFade*vAir.x*(1.+.56*max(0.,uWakeGain*uValleyFront.z));
        gl_Position=ceiling<.00349?vec4(0.,0.,2.,1.):projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:front+`
      varying vec4 vBank;
      varying vec2 vUv,vTile;
      varying vec4 vAir;
      varying float vFade;
      uniform sampler2D atlas,uSalt;
      uniform vec3 uAirHaze,uAirFire,uFlashColor;
      uniform float uWeather,uPointGlow,uClock,uVis,layer,uAirSun,uDay;
      void main(){
        vec2 p=vUv;
        vec2 flow=texture2D(uSalt,(vUv*6.14+vec2(.17,.067)*uClock+vAir.ww)/256.).rg-.5;
        p+=flow*.013;
        vec2 wake=vec2(0.);
        if(vBank.w>0.){
          wake=frontWake(vBank.xyz);
          float reach=smoothstep(.0,.18,min(p.y,1.-p.y));
          float dy=(wake.x*(54.+flow.y*26.)-32.*wake.y)*vBank.w;
          p.y-=reach*clamp(dy,-.142,.148);
          p.x+=wake.x*flow.x*.047;
        }
        vec4 map=texture2D(atlas,(vTile+clamp(p,.006,.994))*.25);
        float opacity=map.a*vAir.x*vFade;
        opacity*=1.+.56*wake.x-.744*wake.y;
        if(opacity<.0035)discard;
        float light=pow(map.r,1.61);
        vec3 pale=mix(vec3( .028,.081,.126),vec3(.637,.521,.299),min(1.,light*1.1+.089*map.b));
        vec3 night=mix(vec3(.005,.014,.024),uAirHaze*.52,light);
        night+=uAirFire*.146*map.g*map.g*map.b*uAirSun;
        vec3 cloud=mix(pale,night,uWeather);
        cloud=mix(cloud,mix(vec3(.19,.287,.326),uAirHaze*.54,uWeather),vAir.z*.6);
        cloud+=uFlashColor*vAir.y*( .21+light)*(.335*uVis+.338*uPointGlow);
        gl_FragColor=vec4(cloud,opacity);
      }`,
  })
  const mesh=new T.Mesh(geo,material)
  mesh.frustumCulled=false
  mesh.renderOrder=layer?64:9
  mesh.name=layer?'过山薄云':'谷中云海'
  scene.add(mesh)
  return mesh
}
export function buildClouds(scene,renderer,s){
  const atlas=makeField(renderer,s)
  const rnd=rng(504)
  const base=[], wisps=[]
  const add=(list,x,y,z,width,height,alpha)=>list.push([x,y,z,width,height,Math.floor(rnd()*16),alpha,rnd()*200.-100.])
  for(let i=0;i<282;i++){
    const a=tau*rnd(),r=454+Math.pow(rnd(),.73)*6960
    const x=r*Math.cos(a),z=r*Math.sin(a)
    const w=580+rnd()*988+r*.142
    const height=w*(.28+rnd()*.313)
    add(base,x,-143+142*rnd()+r*.015,z,w,height,.55+.41*rnd())
  }
  for(let i=0;i<53;i++){
    const d=530+rnd()*3041, a=3.3*i
    add(base,d*Math.cos(a),96+rnd()*265,d*Math.sin(a),875+575*rnd(),171+160*rnd(),.138+.198*rnd())
  }
  for(let i=0;i<21;i++){
    const d=528+231*rnd(),ang=tau*i/21
    add(wisps,d*Math.cos(ang),HIGH_WATER-122+rnd()*197,d*Math.sin(ang),590+rnd()*592,167+rnd()*325,.35+rnd()*.48)
  }
  add(wisps,-175,338,525,1240,237,.61)
  add(wisps,307,439,390,861,171,.41)
  add(wisps,-547,512,411,742,196,.36)
  for(let j=0;j<39;j++){
    const d=550+rnd()*1850,a=tau*j/39
    add(base,Math.cos(a)*d,16+rnd()*166,Math.sin(a)*d,720+rnd()*783,383+rnd()*260,.592+.292*rnd())
  }
  for(let j=0;j<98;j++){
    const d=1820+rnd()*5204,a=tau*j/98
    const w=1630+rnd()*1002
    add(base,Math.cos(a)*d,219+rnd()*330,Math.sin(a)*d,w,312+rnd()*452,.321+.281*rnd())
  }
  base.sort((a,b)=>Math.hypot(b[0],b[2])-Math.hypot(a[0],a[2]))
  add(wisps,18,391,543,723,334,.58)
  add(wisps,221,497,391,555,288,.51)
  add(wisps,-401,532,432,670,332,.45)
  return {sea:cloudLayer(scene,s,atlas,base,0),foreground:cloudLayer(scene,s,atlas,wisps,1),atlas}
}
