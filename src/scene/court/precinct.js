import * as T from 'three'
import {U,C,V,tau,smooth} from '../math.js'
import {PLAZA,BASIN} from '../air/ranges.js'
import {HALL} from '../shared.js'
import {TAKEOFF} from '../../player/travel.js'
import {carveMap} from './seals.js'
import {buildPalace,gardenFlags} from './palace.js'
import {placeGarden} from './landscape.js'
import {craft,patina} from './build.js'
import noise from '../../shaders/noise.glsl?raw'
import pav from '../../shaders/pavement.glsl?raw'

function deck(s,group,entrance,maps){
  const w=entrance?39.78:22.635,h=entrance?13.93:8.684
  const topo=new T.RingGeometry(h,w,256,3).rotateX(-Math.PI*.5)
  const mat=new T.MeshStandardMaterial({roughness:.68,metalness:.07})
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,s,maps,{uCourt:U(Number(entrance))})
    shader.vertexShader='varying vec3 vDeck;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vDeck=position;')
    shader.fragmentShader='uniform float uGold; uniform vec3 uStone;\n'+noise+pav+shader.fragmentShader
      .replace('#include <color_fragment>',`
        float height,metal,polish;
        diffuseColor.rgb=slab(vDeck.xz,height,metal,polish);
        #include <color_fragment>`)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=polish;')
      .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nmetalnessFactor=metal;')
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nnormal=byHeight(-vViewPosition,normal,height);')
      .replace('#include <opaque_fragment>',`
        vec3 cam=normalize(vViewPosition);
        vec3 skyDir=reflect(-cam,normal)*mat3(viewMatrix);
        float rim=pow(1.-max(0.,dot(cam,normal)),4.);
        float towards=pow(max(0.,-skyDir.z),3.);
        float sunlit=smoothstep(.39,.67,sn(vDeck.xz*.184+uClock*.021));
        vec3 gleam=mix(vec3(.56,.699,.952),vec3(.045,.063,.091),uWeather);
        gleam+=uFlashColor*pow(max(0.,uPointGlow),1.2)*(.161+1.49*towards)*(.53+.47*sunlit);
        outgoingLight+=gleam*(.075+.38*rim+.134*metal)*max(.0,1.02-polish);
        float concourse=exp(-.0029*dot(vDeck.xz-vec2(2.,-13.),vDeck.xz-vec2(2.,-13.)));
        vec3 reflected=mix(vec3(.588,.533,.427),uFlashColor,.47+.19*uPointGlow);
        outgoingLight+=reflected*diffuseColor.rgb*(.49+.78*uPointGlow)*concourse*uWeather;
        vec3 rich=outgoingLight;
        outgoingLight=mix(rich,rich*vec3(1.32,1.,.41)+diffuseColor.rgb*vec3(.27,.146,.046),uGold*.89);
        float pulseLit=smoothstep(138.3,139.6,uClock)*(1.-smoothstep(148.,152.,uClock));
        float goldBounce=smoothstep(138.6,139.58,uClock)*(1.-smoothstep(140.72,142.2,uClock));
        float gust=sn(vDeck.xz*vec2(.572,.173)+vec2(.128,-.93)*uClock);
        float fleck=sn(vDeck.xz*vec2(.257,.156)+vec2(.111,-.43)*uClock+gust*.3);
        float shimmer=smoothstep(.35,.75,.692*fleck+.46*gust);
        outgoingLight*=mix(vec3(1.),vec3(.387+.517*shimmer,.239+.381*shimmer,.134+.267*shimmer),pulseLit);
        outgoingLight+=goldBounce*(.104+.489*shimmer)*vec3(.41,.259,.067);
        float opening=smoothstep(192.11,192.72,uClock)*(1.-smoothstep(199.3,201.47,uClock));
        vec3 sunlitStone=vec3(.96,.69,.49)*outgoingLight;
        sunlitStone+=vec3(.131,.104,.037)*towards*(.04+smoothstep(.18,.71,shimmer))*(.17+rim);
        outgoingLight=mix(outgoingLight,sunlitStone,opening);
        if(uCourt<.5){
          // A strip of moving skylight crosses the damp engraved slabs.
          // Both it and the patches in the shadows stay in court space.
          float sweep=smoothstep(138.11,139.43,uClock)*(1.-smoothstep(146.1,148.31,uClock));
          float late=smoothstep(227.4,229.4,uClock)*(1.-smoothstep(235.95,238.13,uClock));
          float dry=smoothstep(119.,121.,uClock)*(1.-smoothstep(126.43,128.1,uClock));
          float jade=smoothstep(143.6,146.6,uClock)*(1.-smoothstep(148.74,150.61,uClock));
          float streak=smoothstep(.183,.82,shimmer);
          float halfLight=smoothstep(-21.,-12.,vDeck.z);
          float glimmer=pow(max(0.,shimmer),2.71)*(.371+.619*towards+.28*halfLight);
          vec3 liquid=mix(vec3(.73,.638,.263),vec3(.23,.863,.648),jade);
          outgoingLight*=uStone*mix(1.,.492+.576*streak, .73*dry+.649*sweep+.537*late);
          outgoingLight*=mix(vec3(1.),vec3(.714,1.152,.926),.944*sweep);
          outgoingLight+=glimmer*liquid*(sweep*.131+jade*.198)*(.46+metal+shimmer);
          outgoingLight+=glimmer*.07*vec3(.294,.61,.504)*late;
          float quiet=smoothstep(174.69,175.56,uClock)*(1.-smoothstep(180.32,181.76,uClock));
          float newWave=smoothstep(178.41,178.95,uClock);
          vec3 lightArc=vec3(.19,.771,.648)*newWave;
          outgoingLight*=mix(1.,.383+.68*streak,quiet);
          outgoingLight+=quiet*(.084+.183*metal)*glimmer*(vec3(.093,.128,.169)+lightArc);
        }
        #include <opaque_fragment>`)
  }
  const walk=new T.Mesh(topo,mat)
  walk.receiveShadow=true
  walk.name=entrance?'殿前广场铺地':'观礼台铺地'
  group.add(walk)
  const stone=craft(group,'环阶、台基和栏杆')
  const tint=entrance?0xb8ab94:0x82786a
  stone.radial(0,0,0,[[w-.01,-2.36],[w+.035,-1.13],[w+.295,-.826],[w+.295,-.718],[w+.107,-.606],[w+.107,-.21],[w+.18,-.15],[w+.18,.084],[w+.135,.125],[w-.245,.125],[w-.28,.103],[w-.28,.042],[w-.314,.018],[w-.314,-.04]],tint,196)
  stone.radial(0,0,0,[[w+.107,-.49],[w+.13,-.46],[w+.13,-.29],[w+.107,-.28]],0x554c42,196)
  // The front sector remains clear, while the flanks have a waist-low parapet.
  if(!entrance){
    for(let i=-9;i<=9;i++){
      const q=i*.224
      const x=(w-.089)*Math.sin(q),z=(w-.089)*Math.cos(q)
      stone.cube(x,.482,z,.297,.802,.298,tint,q)
      stone.cube(x,.943,z,.374,.121,.376,tint,q)
      stone.cube(x,1.05,z,.284,.102,.282,tint,q)
      if(i===9)break
      const a=q+.112
      for(const y of [.24,.734])
        stone.cube((w-.24)*Math.sin(a),y,(w-.24)*Math.cos(a),5.127,y>.5?.137:.224,.154,tint,a)
    }
    stone.radial(0,0,0,[[h+.098,0],[h-.16,0],[h-.23,-.037],[h-.23,-.168],[h-.733,-.168],[h-.746,-.197],[h-.746,-.307],[h-1.21,-.307],[h-1.24,-.401]],0x8f8775,164)
  }else{
    stone.radial(0,0,0,[[h-.14,-.48],[h+.035,-.04],[h+.041,.164],[h+.158,.202],[h+.158,.306],[h+.094,.343],[h-.358,.343],[h-.386,.26],[h-.386,-.4]],tint,180)
  }
  const base=stone.bake(patina(s))
  const pool=new T.Mesh(new T.CircleGeometry(entrance?h-.3:h-1.18,128).rotateX(-Math.PI/2),
    new T.MeshStandardMaterial({color:entrance?0x288892:0x355a45,roughness:.236,metalness:.236}))
  pool.position.y=entrance?.037:-.372
  pool.receiveShadow=true
  pool.name='池面'
  group.add(pool)
  return {walk,pool,base}
}
function court(scene,s,center,start,maps){
  const area=new T.Group()
  area.position.copy(center)
  area.name=start?'御毯起处':'药园外观礼台'
  scene.add(area)
  const pavement=deck(s,area,start,maps)
  const site={area,...pavement}
  placeGarden(site,s,start)
  if(start)buildPalace(site,s,maps)
  else gardenFlags(site,s,maps)
  return site
}
export function makeSites({scene,s,renderer,sky,camera}){
  s.uStone=U(V(1,1,1))
  const maps={uCarve:U(carveMap())}
  const garden=court(scene,s,BASIN,false,maps)
  const plaza=court(scene,s,PLAZA,true,maps)
  renderer.shadowMap.enabled=true
  const {sun}=sky
  sun.castShadow=true
  const sm=sun.shadow,sc=sm.camera
  sm.mapSize.set(2048,2048)
  sc.near=1010;sc.far=1390
  sm.normalBias=.016;sm.bias=-.000029
  // Include flags and trees displaced by wind, the carpet and its rider.
  // No atmospheric shader outside these three bounds reads the depth map.
  const ledge=new T.Box3().setFromObject(garden.area).expandByScalar(18)
  const hall=new T.Box3().setFromObject(plaza.area).expandByScalar(18)
  const body=new T.Sphere()
  sm.autoUpdate=false
  // The two smaller shadow targets follow the working resolution and
  // stay allocated. Switching back never has to allocate a 2048² map
  // mid-flight. Always render the selected target before sampling it.
  const mapsBySize=new Map()
  function shadowSize(){
    const n=s.uHigh.value>.65?2048:s.uHigh.value>.22?1280:896
    if(sm.mapSize.x===n)return false
    if(sm.map)mapsBySize.set(sm.mapSize.x,sm.map)
    sm.map=mapsBySize.get(n)??null
    sm.mapSize.set(n,n)
    return true
  }
  let span=-1
  function update(p,frustum){
    const close=camera.position.distanceToSquared(BASIN)
    garden.area.visible=close<2450**2
    plaza.area.visible=camera.position.distanceToSquared(PLAZA)<1530**2
    body.center.copy(p.p)
    body.radius=p.landed?5:19
    sm.needsUpdate=shadowSize()||!sm.map||frustum.intersectsSphere(body)
      ||(garden.area.visible&&frustum.intersectsBox(ledge))
      ||(plaza.area.visible&&frustum.intersectsBox(hall))
    const seated=p.t>109
    const size=p.closeCourt?10.5:seated?18.41:p.t<11?39.8:3.1
    sun.target.position.copy(seated?HALL:p.t<11?TAKEOFF:p.p)
    if(p.closeCourt)sun.target.position.copy(p.closeCourt)
    else if(seated)sun.target.position.z+=7.58
    else if(p.t<11)sun.target.position.x-=11.5
    if(span!==size){
      sc.left=sc.bottom=-size
      sc.top=sc.right=size
      sc.updateProjectionMatrix()
      span=size
    }
  }
  return {garden,plaza,update}
}
