import * as T from 'three'
import {rng,tau,V,smooth} from '../math.js'
import {onShore} from './falls.js'
import front from '../../shaders/valleyFront.glsl?raw'
import cliff from '../../shaders/precipice.glsl?raw'

// One material implementation for all the flight path crags. The original
// valley remains available to the standalone lab without its flight-specific detail.
export function flightStone(mat) {
  const customize=mat.onBeforeCompile
  mat.onBeforeCompile=shader=>{
    customize(shader)
    shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',
      cliff+'\n#include <roughnessmap_fragment>')
      .replace('(.58+.48*gapLight)','(.44+.34*gapLight)')
      .replace('vec3(1.68,1.28,.78)','vec3(1.14,.943,.74)')
      .replace('float pit=1.-smoothstep(-325.,335.,vCliff.y);','float pit=1.-smoothstep(-115.,435.,vCliff.y);')
  }
  mat.customProgramCacheKey=()=> 'peaks.foliage.2'
  return mat
}
function makeLeavedCrown(){
  const canvas=document.createElement('canvas')
  const d=288
  canvas.width=2*d;canvas.height=2*d
  const c=canvas.getContext('2d')
  const random=rng(294447)
  const colours=Array.from({length:128},(_,i)=>'rgb('+[i*2,i*2,i*2].map(v=>Math.round(v)).join(',')+')')
  for(let q=0;q<4;q++){
    c.save();c.translate((q%2)*d,Math.floor(q*.5)*d)
    c.beginPath();c.rect(2,2,d-4,d-4);c.clip()
    const groups=[]
    for(let k=0;k<26;k++){
      const radius=100*Math.sqrt(random()),a=tau*random()
      const x=144+Math.sin(a)*radius
      const y=138+Math.cos(a)*radius*(q===0?.87:q===1?.67:1.04)
      const span=21+random()*39-radius*.098
      groups.push([x,y,span])
    }
    groups.sort((a,b)=>b[1]-a[1])
    for(const [x,y,size] of groups) {
      const f=.28+random()*.69
      for(let j=0;j<213;j++){
        const a=tau*random(),len=Math.sqrt(random())
        const u=x+Math.sin(a)*len*size,v=y+Math.cos(a)*len*size*.91
        const l=(.49+.51*random())*(j<95?.41:.97)*(1.-.53*(v-y)/size)*f
        const col=Math.min(127,Math.floor(18+l*94))
        c.fillStyle=colours[col]
        c.beginPath()
        const radius=(j<55?11:5)*(.19+.94*random())*(1.-len*.38)
        c.ellipse(u,v,radius*1.27,radius*.97,a,0,tau)
        c.fill()
      }
      for(let k=0;k<497;k++){
        const a=tau*random(),b=Math.sqrt(random())*size
        const v=Math.sin(a)*b
        const intensity=f*(.51+random()*.53)*(.85-v/size*.53)
        c.fillStyle=colours[Math.min(127,Math.floor(26+intensity*104))]
        c.fillRect(x+Math.cos(a)*b,y+v,1.53+random()*1.5,1.65+random()*1.04)
      }
    }
    c.restore()
  }
  const out=new T.CanvasTexture(canvas)
  out.anisotropy=2
  return out
}
export function scatterWoods(container,s,g,extra){
  const r=rng(4914)
  const anchors=[],params=[]
  const a=V(),b=V(),c=V(),normal=V(),delta=V(),alt=V()
  function add(x,y,z,radius,tint,slant) {
    const crown=Math.floor(r()*4),t=r()
    if(!onShore(x,y,z,radius))return
    anchors.push(x,y,z,radius)
    params.push(crown,tint,t,slant)
  }
  for(const source of [g,extra]){
    const indices=source.index.array,p=source.attributes.position
    for(let i=0;i<indices.length;i+=3){
      const j=indices[i]
      a.fromBufferAttribute(p,j)
      if(a.y<128.)continue
      if(source===extra&&(a.z>913.||a.x*a.x+a.z*a.z>1280000.))continue
      b.fromBufferAttribute(p,indices[i+1])
      c.fromBufferAttribute(p,indices[i+2])
      delta.subVectors(b,a);alt.subVectors(c,a)
      normal.crossVectors(delta,alt)
      const area=normal.length()*.5
      if(area<.19)continue
      normal.normalize()
      const slope=normal.y
      const belt=smooth(117,397,a.y)
      const grove=.5+.26*Math.sin(.049*a.x-.061*a.z+a.y*.07)+.24*Math.cos(.029*a.z+a.x*.036-a.y*.024)
      const chance=smooth(-.74,.96,slope+grove*.96-.36)*(.39+.61*belt)
      const sites=Math.min(5,Math.floor(r()+area*(.0031+.011*chance)))
      if(chance<r()*.91)continue
      for(let k=0;k<sites;k++){
        const u=Math.sqrt(r()),v=r()
        const x=a.x+delta.x*u*(1.-v)+alt.x*u*v
        const y=a.y+delta.y*u*(1.-v)+alt.y*u*v
        const z=a.z+delta.z*u*(1.-v)+alt.z*u*v
        const shoulder=smooth(381,454,x)*(1.-smooth(948,1041,x))*smooth(3273,3419,z)*(1.-smooth(3633,3722,z))
        const notch=smooth(253,371,z)*(1.-smooth(660,818,z))*smooth(-784,-675,x)*(1.-smooth(-286,-177,x))
        const weight=source===extra?.43+.383*smooth(119.,263.,Math.hypot(x-322,z-701)):1.
        const radius=(5.73+r()*16.46)*(.61+.52*chance)*(1.-.379*shoulder-.416*notch)*weight
        const tint=.37+.58*grove+.24*r()+.22*slope
        add(x+radius*.114*normal.x,y+radius*.103,z+radius*.114*normal.z,radius,tint,.5+normal.x*.24+normal.z*.3)
      }
    }
  }
  const geo=new T.InstancedBufferGeometry(),q=new T.PlaneGeometry(1,1)
  geo.index=q.index
  geo.setAttribute('position',q.attributes.position);geo.setAttribute('uv',q.attributes.uv)
  geo.setAttribute('iAnchor',new T.InstancedBufferAttribute(new Float32Array(anchors),4))
  geo.setAttribute('iType',new T.InstancedBufferAttribute(new Float32Array(params),4))
  geo.instanceCount=anchors.length/4
  const mat=new T.ShaderMaterial({
    uniforms:{...s,uTufts:{value:makeLeavedCrown()}},side:T.DoubleSide,
    vertexShader:front+`
      uniform float uClock,uWind,uHigh;
      uniform vec3 uSunVec;
      attribute vec4 iAnchor,iType;
      varying vec2 vUv;
      varying vec4 vData;
      varying float vOverfall,vSill,vCatch;
      void main(){
        vec3 p=iAnchor.xyz;
        vec2 right=vec2(viewMatrix[0].x,viewMatrix[2].x);
        float facing=dot(right,-p.xz)/max(1.,length(p.xz));
        vCatch=frontLight(p)*(.11+.89*uv.y)*(.86+.97*position.x*facing);
        vSill=(1.-smoothstep(38.,229.,distance(p,vec3(348.,358.,678.))))*
           smoothstep(177.,367.,p.y)*(.16+.847*smoothstep(283.,383.,p.x-1.2*(p.z-706.)));
        vOverfall=exp(-.00477*distance(vec3(-427.,471.,548.),p));
        vec2 corner=vec2(mod(iType.x,2.),floor(iType.x*.5));
        vUv=(corner+uv*.994+.003)*.5;
        float size=iAnchor.w;
        float d=distance(iAnchor.xyz,cameraPosition);
        size*=1.-smoothstep(1260.+uHigh*367.,1856.+673.*uHigh,d);
        size*=smoothstep(21.,72.,d);
        float dx=position.x+sin(uClock*1.47+p.z)*.011*uv.y*uWind;
        vec4 v=viewMatrix*vec4(p,1.);
        v.xy+=size*vec2(dx*(1.+.49*iType.z),position.y*.98+.14*uv.y);
        vData=vec4(iType.y*(.41+iType.w*.67),d,iType.z,uv.y);
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader:`
      uniform sampler2D uTufts;
      uniform float uWeather,uGorge,uSummitLight;
      varying vec2 vUv;
      varying vec4 vData;
      varying float vOverfall,vSill,vCatch;
      void main(){
        vec4 leaf=texture2D(uTufts,vUv);
        if(leaf.a<.39)discard;
        float gleam=leaf.r*leaf.r;
        vec3 base=mix(vec3(.029,.077,.026),vec3(.141,.169,.058),vData.z);
        vec3 colour=base*(.136+gleam*1.76)*(.34+vData.w)*vData.x+vec3(.002,.006,.004);
        colour=mix(colour,vec3(.093,.151,.194),.61*smoothstep(430.,3572.,vData.y));
        // The valley wall seen from the terrace sits in reflected sky
        // light even at storm peak. Let its tufts share the same air.
        vec3 shadow=mix(vec3(.008,.013,.014),vec3(.027,.042,.047),
          smoothstep(75.,1380.,vData.y));
        float lit=clamp(.373+.714*gleam+.31*vData.w+.09*vData.x,.12,1.3);
        vec3 storm=colour*.266+shadow*lit;
        vec3 tip=mix(vec3(.041,.68,.356),vec3(.28,1.26,.42),leaf.r);
        storm+=tip*vCatch*(.034+1.91*gleam)*vData.x;
        storm+=uSummitLight*vSill*vec3(.026,.253,.073)*(.079+gleam*2.13)*vData.x*(.11+1.07*vData.w);
        storm+=uGorge*vOverfall*vec3(.007,.133,.087)*(.087+gleam*1.931)*vData.x*(.11+.89*vData.w);
        gl_FragColor=vec4(mix(colour,storm,uWeather),1.);
      }`
  })
  const mesh=new T.Mesh(geo,mat)
  mesh.frustumCulled=false;mesh.name='层林'
  container.add(mesh)
  return mesh
}
