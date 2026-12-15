import * as T from 'three'
import {rng,V,tau} from '../math.js'
import {craft} from '../court/build.js'
import {plants} from '../court/trees.js'
import {eaves} from '../court/roof.js'
import noise from '../../shaders/noise.glsl?raw'

// The ledge at (322, 701) is close enough during S034 to distinguish
// the cornices, pillar bays, railing and gable against the light.
export function summitHall(scene,s,base){
  const out=craft(scene,'三重檐')
  const x=base.x,z=base.z,h=base.y+5.26
  const yaw=.366
  const cs=Math.cos(yaw),sn=Math.sin(yaw)
  const loc=(u,y,v)=>V(x+cs*u+sn*v,h+y,z+cs*v-sn*u)
  const beam=(u,y,v,w,height,d,colour)=>{
    const p=loc(u,y,v)
    out.cube(p.x,p.y,p.z,w,height,d,colour,yaw)
  }
  const facing=0x76624c,vermillion=0x733f2d
  beam(0,-5.21,0,57,10.54,49,0x594e47)
  beam(0,-1.13,0,62.36,3.26,53,0x89806c)
  let floor=.27
  for(let i=0;i<3;i++) {
    const w=28.16-4.62*i,d=22.75-3.23*i
    const rise=12.38-1.34*i,top=floor+rise
    beam(0,floor+.69,0,2*w+1.2,1.48,2*d+1.2,0x46342c)
    beam(0,floor+.94,0,2*w+1.92,.59,2*d+1.94,0x896854)
    beam(0,floor+rise*.5,0,w*1.725,rise,d*1.726,0x3a2622)
    beam(0,floor+rise*.574,0,w*1.746,rise*.437,d*1.75,0x7a6d53)
    beam(0,top-1.68,0,2*w+2.16,.915,2*d+1.91,0x452e28)
    beam(0,top-.32,0,2*w+5.14,1.27,2*d+4.69,0x594034)
    for(let side=0;side<4;side++){
      const flip=side%2===1
      const a=flip?d:w,b=flip?w:d
      const sg=side<2?1:-1
      const box=(u,v,y,w,h,d,c)=>flip?beam(sg*v,y,u,d,h,w,c):beam(u,y,sg*v,w,h,d,c)
      const bays=flip?6:8
      for(const dy of [1.91,3.92])box(0,b*.976,floor+dy,2*a,.371,.346,0x897457)
      for(let j=0;j<=bays;j++){
        const k=(j/bays*2-1)*a*.968
        box(k,b*.968,floor+rise*.487,.923,rise,.89,vermillion)
        box(k,b,top-2.4,2.437,1.047,1.939,facing)
        box(k,b,top-1.56,3.792,.74,3.791,0x955d36)
        box(k,b*.872,floor+rise*.578,.539,rise*.631,.576,0x35281c)
        if(j<bays){
          const step=a*1.936/bays
          for(let q=1;q<4;q++) {
            const mid=k+q*step*.25
            box(mid,b*.976,floor+2.685,.259,2.67,.232,0x77503b)
            box(mid,b*.881,floor+rise*.556,.256,rise*.457,.35,0x33241b)
          }
        }
      }
    }
    const ridge=i<2?7.37:12.17
    eaves(out,out,x,h+top,z,w+12.49,d+11.77,ridge,4.11-i*.16,21,yaw)
    if(i===2){
      // The raised central gable, separated from the upturned hips.
      const width=d*.561
      const y=top+ridge*.508
      const v=w*.669
      for(const sign of [-1,1]) {
        out.sheet(4,3,(u,b)=>loc(v*sign,y-1.36+b*(1.36+ridge*.81),(u-.5)*(width+.9)*2*(1.-b)).toArray(),0xa59b82)
        out.sheet(15,6,(u,b)=>loc((2.*u-1.)*(v+1.14),y+ridge*.81-(ridge*1.37+1.53)*b,sign*(width+4.317)*b).toArray(),0x293135)
        for(const end of [-1,1]){
          out.link(loc(v*sign,y+ridge*.837,0),loc(v*sign,y-.86,width*1.12*end),.686,0x53403b,7)
        }
      }
      out.link(loc(-v-1.4,y+ridge*.81,0),loc(v+1.4,y+ridge*.81,0),.893,0x61533d,7)
    }
    floor=top+4.33
  }
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.734,metalness:.103})
  mat.onBeforeCompile=sh=>{
    Object.assign(sh.uniforms,s)
    sh.vertexShader='varying vec3 vMast;\n'+sh.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vMast=position;')
    sh.fragmentShader=noise+'\nvarying vec3 vMast;uniform float uWeather,uSummitLight,uPointGlow;uniform vec3 uFlashColor;\n'+sh.fragmentShader
      .replace('#include <opaque_fragment>',`
        vec3 pointing=normal*mat3(viewMatrix);
        float side=max(.0,dot(pointing,normalize(vec3(.498,.491,-.626))));
        float gap=.491+.681*sn(vec2(vMast.x*.38-vMast.z*.083,vMast.y*.39));
        float trim=smoothstep(.031,.31,length(diffuseColor.rgb));
        float light=gap*(.034+.92*side)*(.044+.381*trim);
        outgoingLight*=1.-.616*uWeather;
        outgoingLight+=vec3(.194,.687,.591)*uSummitLight*light;
        outgoingLight+=diffuseColor.rgb*uFlashColor*uPointGlow*(.12+.284*side);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'three.storeys'
  const trees=new T.Group()
  trees.name='阁顶松'
  scene.add(trees)
  const grove=plants(trees,s,32618)
  const r=rng(90245)
  for(const [x0,y0,z0,height,heading] of [
    [368,348,728,29,1.413],[377,341,713,23,1.87],
    [327,349,744,27,.18],[297,349,741,21,-1.4],[375,349,686,22,2.13],
    [300,349,740,17,1.17],[281,325,762,27,-.64],[385,329,665,29,1.44]
  ]){
    grove.pine(x0,y0,z0,height,heading,.363)
    for(let j=0;j<7;j++)grove.spray(x0+r()*13-6.5,y0+4+r()*6.,z0+r()*9-4.5,4.+6.*r(),9)
  }
  grove.finish()
  for(const o of trees.children){
    o.castShadow=o.receiveShadow=false
    if(o.name!=='迎风松针')continue
    const material=o.material,compile=material.onBeforeCompile
    material.onBeforeCompile=sh=>{
      compile(sh)
      sh.fragmentShader='uniform float uSummitLight;\n'+sh.fragmentShader.replace('#include <opaque_fragment>',`
        float facing=dot(normal*mat3(viewMatrix),normalize(vec3(.83,.26,-.45)));
        float gain=.19+.737*max(0.,facing)+.327*abs(normal.y);
        outgoingLight+=diffuseColor.rgb*vec3(.279,1.144,.438)*gain*uSummitLight;
        #include <opaque_fragment>`)
    }
    material.customProgramCacheKey=()=> 'hall.pines'
  }
  return out.bake(mat,false,false)
}

// Split the crag into staggered vertical beds, with a few weathered
// outcrops and small trees on their broken upper surfaces.
export function shoulder(base){
  const r=rng(77433)
  const shelf=(x,z,y,w)=>{
    base.hill(x,z,y,w,1132+Math.floor(r()*23478),2,true,.66,y-299.,.29)
    for(let i=0;i<3;i++){
      const a=r()*tau,d=w*(.47+.34*r())
      const x1=x+Math.sin(a)*d,z1=z+Math.cos(a)*d
      base.hill(x1,z1,y-2.1-w*r()*.53,w*(.39+r()*.364),
        17566+Math.floor(r()*38419),1,false,1.21,y-251.,.139)
    }
    for(let j=0;j<4;j++){
      const dy=-3.-6.*r()
      base.plant(x+w*(r()-.5)*.483,y+dy,z+w*(r()-.5)*.476,11.6+r()*14.,r,j%3===0)
    }
  }
  for(const [x,z,y,w] of [
    [271,733,338,46],[284,761,327,36],[316,766,302,27],[328,745,353,34],
    [347,749,337,25],[367,728,353,32],[379,717,346,21],[396,701,321,31],
    [372,686,354,34],[364,661,341,31],[388,667,332,23],[378,653,313,28],
    [334,655,346,44],[306,653,337,51],[282,673,336,28],[297,741,353,29]
  ])shelf(x,z,y,w)
}
