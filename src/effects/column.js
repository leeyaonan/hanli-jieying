import {NormalBlending} from 'three'
import {U,V,smooth,pulse} from '../scene/math.js'
import {lightsFor,sheet,strips,flecks,poolOfLight} from './light.js'
import shaft from '../shaders/column.vert.glsl?raw'
import beam from '../shaders/column.frag.glsl?raw'
import fork from '../shaders/bough.vert.glsl?raw'
import liquid from '../shaders/bough.frag.glsl?raw'
import crown from '../shaders/crown.vert.glsl?raw'
import corona from '../shaders/crown.frag.glsl?raw'
export function pillar({scene,s}){
  const [u,set]=lightsFor(s,'axis ascending spire braid goldShaft crown knot orbitHeight disk outwash blossom')
  u.uSkySpan=U(0)
  u.uBranchMix=U(0)
  u.uDiskCrown=U(0)
  u.uDiskLift=U(0)
  const body=sheet(scene,'蓝白气柱',u,shaft,beam,2,20,39)
  const near=sheet(scene,'盘前的柱芯',u,shaft,beam,2,20,45,{FOREGROUND:1})
  const base=strips(scene,'柱芯的升流',u,crown,corona,86,113,29843,40,{STYLE:1})
  const streamers=strips(scene,'穿过云层的青蓝光流',u,crown,corona,49,152,92471,40,{STYLE:3})
  const mist={...u,uBranchMix:U(0)}
  const branches=strips(scene,'散开的青冠',mist,crown,corona,276,111,88501,40,{STYLE:0})
  // Six fixed paths. Each has 18 primary, 12 secondary and 10 fine strands.
  const boughs=strips(scene,'柱冠分流',u,fork,liquid,6*40,104,47306,40)
  // Filaments emit additively. Only the folded upper vapour absorbs light.
  boughs.material.blending=NormalBlending
  boughs.material.premultipliedAlpha=true
  const whorl=strips(scene,'蓝焰上的粉金旋结',u,crown,corona,143,143,74951,41,{STYLE:2})
  const motes=flecks(scene,'青冠散尘',u,crown,corona,54326,42,{STYLE:0,MOTES:1})
  const glow=poolOfLight(scene,'升流周围的辉光',41,s.uAscentPhase)
  const halo=poolOfLight(scene,'青冠辉光',42)
  const at=V()
  return p=>{
    const {energy:e}=p
    set(e)
    // Shared by the rising current and its contact with the high cloud.
    const phase=pulse(81.22,81.84,100.96,104.32,p.t)
    s.uAscentPhase.value=phase
    s.uCrownShade.value=.84*phase*smooth(.13,.94,e.crown)*(1.-.34*e.knot)
    // After ignition the shaft dims in place. Its height is independent
    // of the later colour changes and the drain below the moving disk.
    u.uSkySpan.value=smooth(.35,.907,e.spire)
    s.uValleyFire.value.set(e.expansion,e.aureole,e.braid+.166*e.ascending)
    body.visible=e.ascending>.0001
    near.visible=body.visible&&e.disk>.001
    base.visible=e.braid>.0001
    streamers.visible=e.skyReach>.0001
    whorl.visible=e.knot>.0001
    // Carry the same six paths through the change of shaft colour.
    // Only the crown inherits this tail. Leave the shared phase alone.
    const mix=u.uBranchMix.value=phase*s.uForkGain.value
    const jade=u.uDiskCrown.value=pulse(100.96,104.32,121.48,127.24,p.t)*s.uForkGain.value
    // Replace the fading blossom lift with the moving rim's height.
    // The lowest root (462) begins just inside the rim, then clears it.
    const rise=e.orbitHeight-478+116*smooth(104.72,115.68,p.t)
    u.uDiskLift.value=jade>0?rise*(1-e.blossom)*smooth(100.96,101.8,p.t):0
    // Leave the old wisps behind the disk during the close pass.
    const backing=mist.uBranchMix.value=mix+jade*(.18+.82*smooth(104.72,108.2,p.t))
    motes.visible=e.crown>.0001
    branches.visible=motes.visible&&backing<1
    boughs.visible=e.crown>.033&&mix+jade>0
    glow(at.set(0,e.axis,0),0x86ffff,e.ascending*.331*(1.-.657*e.outwash),811,.431,1.18)
    halo(at.set(0,1096,0),0x5effc7,e.crown*(.128-.079*e.blossom)*(1.-.63*phase),1874,.02)
  }
}
