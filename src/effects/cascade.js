import * as T from 'three'
import {lightsFor,sheet,flecks,strips} from './light.js'
import filament from '../shaders/cascade.vert.glsl?raw'
import fall from '../shaders/cascade.frag.glsl?raw'

// Suspended veils between the far side of the stone platform and the disk.
// The lower, smoky edge cuts across the trees before the column clears.
export function cascade({scene,s}){
  const [u,set]=lightsFor(s,'fleeting orbitHeight orbitRadius')
  const wall=sheet(scene,'环下青烟',u,filament,fall,164,31,33,{CURTAIN:1})
  wall.material.blending=T.NormalBlending
  wall.material.premultipliedAlpha=true
  const ribbons=strips(scene,'下垂青帘',u,filament,fall,197,87,72019,37)
  const mist=flecks(scene,'青帘间的悬尘',u,filament,fall,58481,48,{GRIT:1})
  return p=>{
    const e=p.energy
    set(e)
    wall.visible=ribbons.visible=mist.visible=e.fleeting>.0001
  }
}
