import * as T from 'three'
import {V,U} from '../scene/math.js'
import {edit} from '../timeline/score.js'
import {sample3} from '../timeline/curves.js'
import {lightsFor,poolOfLight,strips,sheet} from './light.js'
import vertex from '../shaders/tributary.vert.glsl?raw'
import amber from '../shaders/tributary.frag.glsl?raw'
import shroud from '../shaders/underSky.vert.glsl?raw'
import shaft from '../shaders/underSky.frag.glsl?raw'
import vale from '../shaders/valleyMist.glsl?raw'

const floor=`
varying vec3 vWorld;
uniform float uClock;
void main(){
  vec2 xz=position.xy*3521.;
  float t=uClock*.219;
  float base=sn(xz*.00291+t);
  float fine=sn(xz*.00683-.612*t);
  float y=114.+174.*base+61.*fine;
  vWorld=vec3(xz.x,y,xz.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(vWorld,1.);
}`

export function returning({scene,s},volume){
  const light=volume.emission
  const center=V(0,349,0)
  const [u,set]=lightsFor(s,'goldenValley comet recall darts cloudBraid approachFlash')
  const path=edit.flight.comet
  const chain=Array.from({length:14},()=>V())
  u.uTrack=U(chain)
  u.uBillows=volume.u.uBillows
  const mist=sheet(scene,'回流的金色云海',u,floor,vale,161,131,37)
  mist.material.blending=T.NormalBlending
  const braid=sheet(scene,'金光下的回流',u,shroud,shaft,128,48,49)
  const veins=strips(light,'回流的焰脉',u,vertex,amber,231,118,9362,53)
  const shafts=strips(light,'云上的彗影',u,vertex,amber,91,31,317,54,{DART:1})
  const tail=strips(light,'橙色长尾',u,vertex,amber,32,94,6153,55,{ONE:1})
  const glint=poolOfLight(light,'橙光前缘',56)
  const thin=poolOfLight(light,'彗影炫光',57)
  const glow=poolOfLight(light,'曳光归处',52)
  const summit=V(58,937,-165)
  const opening=V(5,345,41)
  const breakLight=poolOfLight(scene,'积云背后的金辉',38)
  const fallLight=poolOfLight(scene,'云隙内的青光',50)
  const sky=poolOfLight(scene,'天光入谷',40)
  return p=>{
    const e=p.energy
    set(e)
    mist.visible=e.goldenValley>.001&&p.t<189.62
    braid.visible=e.approachFlash>.001
    veins.visible=e.recall>.001
    tail.visible=e.comet>.001
    shafts.visible=e.darts>.001
    volume.emissionOn=veins.visible||tail.visible||shafts.visible
    // A fast pull-back may still follow the path after the tip fades.
    // Do not depend on which frame the user visited before a seek.
    p.comet=sample3(chain[0],path,p.t)
    s.uCometLight.value.set(p.comet.x,p.comet.y,p.comet.z,e.comet)
    if(tail.visible)for(let i=1;i<chain.length;i++)
      sample3(chain[i],path,p.t-i*.046)
    glint(p.comet,0xffb51b,1.641*e.comet,31.37,.133,1.093)
    thin(p.comet,0xffdc5f,.184*e.comet,62.,.19,1.66)
    breakLight(summit,0xffce75,.716*e.approachFlash,2192,0,1.261)
    fallLight(opening,0x42ffd9,.418*e.approachFlash,2027,0,1.471)
    glow(center,0xffc72d,.231*e.recall,1334,.064,1.091)
    sky(center,0xffb23c,0.134*e.goldenValley,3481,.061,1.491)
  }
}
