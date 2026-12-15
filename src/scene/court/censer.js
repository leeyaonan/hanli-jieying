import * as T from 'three'
import {V,U,tau} from '../math.js'
import {canopy,eaves} from './roof.js'
import noise from '../../shaders/noise.glsl?raw'
import {craft,patina} from './build.js'

export function censer(area,s,stone,roof,trim,maps) {
  const bronze=craft(area,'庭中铜炉')
  const umber=0x69503a,worn=0x78644e,edge=0x9b8151
  stone.radial(0,0,0,[[7.1,-.46],[7.1,.46],[7.24,.55],[7.24,.72],[7.131,.749],[7.131,.89],[7.31,.896],[7.31,1.11],[7.02,1.17],[6.97,1.28],[6.37,1.28],[6.31,1.36],[0,1.36]],0xb6ac99,120)
  for(let i=0;i<12;i++){
    const a=i*tau/12
    stone.cube(7.224*Math.sin(a),.65,7.224*Math.cos(a),.27,1.31,.46,0x928775,a)
  }
  // Belly, two rims, window sill and shoulder.
  bronze.radial(0,0,0,[[0,3.11],[1.61,3.09],[2.56,3.23],[3.087,3.48],[3.523,4.11],[3.66,4.84],[3.552,5.51],[3.18,6.1],[3.28,6.36],[3.517,6.57],[3.28,6.74],[0,6.79]],worn,88)
  for(const [y,r] of [[3.18,2.49],[3.52,3.11],[4.18,3.611],[6.19,3.36],[6.541,3.57],[8.36,3.57],[8.69,3.618],[9.24,3.34]]){
    bronze.radial(0,y,0,[[r-.13,-.095],[r,-.081],[r+.067,0],[r,.089],[r-.191,.115]],edge,88)
  }
  bronze.column(0,8.349,0,3.58,.408,umber,80)
  bronze.column(0,9.184,0,3.37,.27,umber,80)
  for(let i=0;i<10;i++){
    const a=i*tau/10
    const at=(d,y,da=0)=>V(d*Math.sin(a+da),y,d*Math.cos(a+da))
    // The curled feet and two handles share the old casting.
    if(i%2===0){
      bronze.arc([at(4.53,1.87),at(4.63,2.17),at(4.88,2.03),at(4.91,1.69),at(4.51,1.58),at(4.096,1.82),at(4.05,2.68),at(4.02,3.49),at(3.871,4.51),at(3.75,5.48),at(3.831,6.86),at(4.04,7.16)],.292,umber,34,10)
      bronze.arc([at(3.11,3.58),at(3.94,3.48),at(4.972,4.31),at(5.11,5.41),at(4.64,6.23),at(3.81,6.44),at(3.36,6.37)],.241,worn,28,9)
      bronze.arc([at(5.034,5.7),at(5.39,6.1),at(5.34,6.54),at(5.024,6.71),at(4.875,6.41),at(5.067,6.34)],.14,edge,17,9)
      for(const y of [3.03,3.594,5.94]){
        const v=at(y>4?3.837:4.02,y)
        bronze.radial(v.x,v.y,v.z,[[.17,-.37],[.356,-.12],[.401,0],[.366,.129],[.18,.23]],edge,12)
      }
    }
    bronze.arc([at(3.114,6.57),at(2.914,7.328),at(3.019,8.013),at(3.41,8.421)],.214,worn,9,9)
    for(const sign of [-1,1]){
      bronze.arc([at(2.974,7.773),at(3.139,8.169,.118*sign),at(3.274,8.38,.304*sign)],.12,edge,9,6)
    }
    bronze.link(at(3.18,8.541),at(3.18,9.38),.237,worn,8)
  }
  const mat=patina(s,.683,.512),base=mat.onBeforeCompile
  mat.onBeforeCompile=sh=>{
    base(sh)
    Object.assign(sh.uniforms,maps)
    sh.fragmentShader='uniform sampler2D uCarve;\n'+sh.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        float u=atan(vLoc.x,vLoc.z)*.15915494;
        float v=(vLoc.y-4.25)*.58;
        float carve=texture2D(uCarve,vec2(u*5.,v)).r;
        carve*=step(.0,v)*step(v,1.)*step(length(vLoc.xz),3.74);
        diffuseColor.rgb*=.822+.736*carve;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.043,.086,.076),.313*smoothstep(.47,.693,glaze*.61+spot*.51));
        #include <roughnessmap_fragment>`)
      .replace('#include <opaque_fragment>',`
        float arc=exp(-abs(vLoc.y-7.44)*1.97);
        outgoingLight+=arc*vec3(.419,.099,.023)*clamp(3.982-length(vLoc.xz),0.,1.);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'casting'
  bronze.bake(mat)
  for(const [y,w,h] of [[9.44,3.812,2.67],[11.61,2.801,2.11],[13.47,1.823,1.821]]){
    if(w<2)eaves(roof,trim,0,y,0,w,w,h,.71,13,.782,true)
    else eaves(roof,trim,0,y,0,w,w,h,.996,Math.floor(w*5.11),.782,true)
    trim.column(0,y-.314,0,w*.901,.814,umber,20)
    trim.column(0,y+.41,0,w*.496,h*.773,worn,12)
  }
  trim.radial(0,15.2,0,[[.21,0],[.361,.366],[.23,.654],[.266,.87],[.131,1.07],[0,1.461]],edge,13)
  const fire=new T.Mesh(new T.CylinderGeometry(2.1,2.83,1.76,38),
    new T.ShaderMaterial({
      uniforms:s,vertexShader:`varying vec3 vF;void main(){vF=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader:noise+`
        varying vec3 vF;uniform float uClock;
        void main(){
          float blaze=f3(vF*1.47+vec3(.4,-3.871,.0)*uClock);
          float coal=smoothstep(.14,.79,blaze-.289*vF.y);
          gl_FragColor=vec4(vec3(.818,.048,.006)*coal+vec3(3.237,.591,.036)*pow(coal,2.43),1.);
        }`
    }))
  fire.name='火窗';fire.position.y=7.523;area.add(fire)
}
