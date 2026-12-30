import * as T from 'three'
import {actor} from './asset.js'
import {HALL} from '../scene/shared.js'
import {PLAZA} from '../scene/air/ranges.js'
import {V,rng,smooth} from '../scene/math.js'
import {contacts} from './contacts.js'
import {edit} from '../timeline/score.js'
import {curve} from '../timeline/curves.js'
import attendance from '../data/attendance.json'
import movement from '../shaders/disciple.glsl?raw'

// Pairs and small knots visible in the departure wide. Their orbits stop
// at the courtyard. They never take part in the later reactions at the ledge.
const leave=edit.reactions.departure
const departure=[
  [36.64,1.23,'B'],[36.31,2.16,'W'],[37.41,-10.51,'W'],[36.04,-9.17,'B'],[35.61,-8.23,'B'],
  [32,5,'B'],[32.9,5.77,'W'],[34,8.89,'B'],[32.97,10.32,'B'],[33,12.43,'W'],[35.7,13.71,'B'],
  [29,-10.77,'B'],[31,-12.3,'W'],[33,-15.88,'B'],[32.2,-17.23,'B'],[31,-17.64,'W'],[30,-22,'B'],
  [18.4,3.48,'B'],[19.1,2.42,'B'],[20.3,1.79,'B'],[16.86,10.19,'P'],[19.23,-3.61,'W'],
  [18,-9.84,'B'],[19.2,-10.62,'P'],[14,-15.91,'B'],[17,-20.41,'B'],[18.35,-21.67,'B'],
  [6.8,19.7,'W'],[6.15,21.,'B'],[-2.61,20.17,'B'],[-3.65,22.89,'B'],[-6.1,24.,'W'],[-9.89,22.61,'W'],
  [-17.31,21.42,'B'],[-18.09,20.47,'B'],[-21.1,18.91,'W'],[-21.61,5.19,'B'],[-19.84,.82,'B'],[-19.5,-.82,'B'],
  [-18.3,-7.4,'B'],[-22.61,-11.42,'B'],[-24.12,-10.45,'W'],[...leave.place,'K'],[-16.84,-17.19,'B'],
  [-10.2,-21.17,'W'],[-8.53,-19.78,'B'],[-1.15,-21.18,'B'],[.127,-21.5,'B'],[4.91,-23.61,'B'],
]
const before=`
varying vec3 vCloak,vBrocade;
varying float vWoman;
uniform float uWeather,uPointGlow,uGold,uClock;
uniform vec3 uFlashColor;
`
function outfit(mat,s,fit){
  const m=mat.clone()
  m.roughness=.88
  m.metalness=.022
  m.normalScale?.set(.48,.48)
  const z=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  for(const out of [m,z]){
    out.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,s)
      sh.uniforms.uFit={value:new T.Vector2(...fit)}
      sh.vertexShader=movement+'\n'+sh.vertexShader.replace('#include <begin_vertex>',out===m?
        'vec3 transformed=castPosition;':'vec3 transformed,castNormal;animateCast(transformed,castNormal);')
      if(out===z)return
      sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        vec3 castPosition;animateCast(castPosition,objectNormal);`)
      // The original brocade and dye are already part of the six designs.
      // Solid coloured trim has vertex colour, but no UV on the source.
      sh.fragmentShader=before+sh.fragmentShader
        .replace('#include <map_fragment>',`
          #include <map_fragment>
          diffuseColor.rgb=mix(diffuse,diffuseColor.rgb,vCloak.x);`)
        .replace('#include <color_fragment>',`#include <color_fragment>
          float h=vBrocade.y,woman=vWoman;
          vec3 c=diffuseColor.rgb;
          float ink=smoothstep(.014,.104,dot(c,vec3(.299,.587,.114)));
          float flesh=smoothstep(1.355,1.49,h);
          c*=mix(vec3(.97,.98,1.),vec3(.77,.9,1.),uWeather);
          c*=.72+.28*smoothstep(.009,.43,h);
          diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=mix(.71,clamp(roughnessFactor+.093+flesh*.031,.387,.97),vCloak.x);`)
        .replace('#include <normal_fragment_maps>',`
          vec3 scanNormal=normal;
          #include <normal_fragment_maps>
          if(vCloak.x<.5)normal=scanNormal;
          // Use the turning surface of the hem. The scan's rest normals
          // alone no longer follow the cloth when knees bend or step.
          vec3 deformed=cross(dFdx(vViewPosition),dFdy(vViewPosition));
          deformed*=inversesqrt(max(dot(deformed,deformed),1.e-18));
          float loosen=(1.-smoothstep(.707,.974,h));
          float angle=clamp(dot(normal,deformed),0.,1.);
          normal=normalize(mix(normal,deformed,loosen*(.78-.53*angle)));
        `)
        .replace('#include <opaque_fragment>',`
          float rim=pow(1.-clamp(dot(normal,normalize(vViewPosition)),.0,1.),3.);
          rim*=.34+.66*smoothstep(.66,1.164,h);
          float d=length(vViewPosition);
          vec3 shine=mix(vec3(.127,.169,.193),uFlashColor*.413,uPointGlow);
          outgoingLight+=rim*shine*(.117+.29*ink);
          outgoingLight+=c*(.271*uPointGlow+.123*uWeather);
          float gust=smoothstep(138.89,139.7,uClock)*(1.-smoothstep(148.5,152.,uClock));
          outgoingLight+=gust*(c*vec3(.184,.173,.105)+rim*vec3(.164,.276,.131));
          float landing=smoothstep(119.,121.,uClock)*(1.-smoothstep(126.6,128.3,uClock));
          vec3 n=normal*mat3(viewMatrix);
          float side=smoothstep(-.57,.67,-n.x+.53*n.y);
          vec3 light=mix(vec3(.478,.556,.582),vec3(1.02,1.091,.912),side);
          outgoingLight*=mix(vec3(1.),light,landing*.868);
          outgoingLight+=landing*side*c*vec3(.115,.051,.013);
          outgoingLight*=1.-.379*landing*woman*(1.-smoothstep(.978,1.69,d));
          float backlit=smoothstep(127.2,128.3,uClock)*(1.-smoothstep(139.35,140.41,uClock));
          outgoingLight+=backlit*(c*vec3(.127,.321,.427)+rim*vec3(.011,.047,.052));
          float watch=smoothstep(174.66,175.41,uClock)*(1.-smoothstep(179.06,180.44,uClock));
          vec3 cool=vec3(.116,.228,.391)+vec3(.071,.104,.101)*woman;
          float sheen=pow(max(0.,1.-abs(n.z)),1.4);
          outgoingLight+=watch*((.314+.619*side+.569*sheen)*cool*c
             +(.511+.461*woman)*rim*vec3(.007,.041,.096)+vec3(.001,.002,.004)*sheen);
          float bend=smoothstep(227.48,229.07,uClock)*(1.-smoothstep(234.26,236.,uClock));
          outgoingLight+=uGold*(c*vec3(.161,.079,.006)+vec3(.134,.083,.034)*rim);
          outgoingLight+=bend*(1.-flesh)*(vec3(.009,.017,.026)+.138*vec3(.3,.739,.991)*c);
          outgoingLight+=bend*.033*rim*vec3(.41,.913,.964);
          outgoingLight=mix(outgoingLight,mix(vec3(.247,.31,.367),vec3(.074,.129,.117),uWeather),
             min(.8,smoothstep(28.,904.,d)*.634));
          #include <opaque_fragment>`)
    }
  }
  return {m,z}
}
// Keep the original identities, seat order and random stream. Reactions and
// camera offsets refer to these slots, including the two women in S090.
function costume(role,i,start,uid){
  if(role==='W'){
    if(!start&&uid===62)return 'W07'
    if(!start&&uid===63)return 'W01'
    return i%2===1?'W07':'W01'
  }
  if(role==='P')return 'M04'
  if(role==='K')return 'M02'
  return ['M01','M02','M03'][i%3]
}

function batchFor(stage,group,origin,base,members,sources,near){
  // Share immutable vertex data between the departure and terrace.
  const g=new T.BufferGeometry()
  for(const [name,a] of Object.entries(base.geometry.attributes))g.setAttribute(name,a)
  g.setIndex(base.geometry.index)
  const {m,z}=outfit(base.material,stage.s,base.userData.fit)
  const count=members.length
  const packed=Object.entries(sources).map(([name,a])=>{
    const attr=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
    attr.setUsage(T.DynamicDrawUsage)
    g.setAttribute(name,attr)
    return {attr,source:a}
  })
  const batch=new T.InstancedMesh(g,m,count)
  batch.name=base.name
  batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batch.receiveShadow=batch.castShadow=true
  batch.customDepthMaterial=z
  batch.frustumCulled=false
  group.add(batch)

  // Only draw this tier's assigned people. Visible rows go first so that
  // colour and shadow passes can share a single upload.
  const reach=new T.Sphere(origin.clone(),0)
  let lit=0,casters=0
  batch.onBeforeShadow=()=>{
    batch.count=stage.sky.sun.shadow.getFrustum().intersectsSphere(reach)?casters:0
  }
  batch.onAfterShadow=()=>{batch.count=lit}
  function upload(){
    lit=casters=0
    reach.radius=0
    let closest=Infinity
    for(const o of members){
      if(o.near!==near)continue
      o.batch=batch
      if(o.inSight){
        lit++
        closest=Math.min(closest,o.range)
      }
      casters++
    }
    batch.visible=casters>0
    batch.count=lit
    batch.userData.nearest=closest
    if(!casters)return
    let front=0,back=casters
    for(const o of members){
      if(o.near!==near)continue
      reach.radius=Math.max(reach.radius,origin.distanceTo(o.position)+2.25)
      const slot=o.inSight?front++:--back
      for(const {attr,source} of packed)attr.copyAt(slot,source,o.i)
      batch.setMatrixAt(slot,o.matrix)
    }
    batch.instanceMatrix.needsUpdate=true
    for(const {attr} of packed)attr.needsUpdate=true
  }
  return {batch,upload}
}

export async function gathering(stage,sites,interactive=false){
  const {s,scene,camera}=stage
  const models=await Promise.all([actor('crowd_m'),actor('crowd_w')])
  const r=rng(630274),disciplines=[],plaza=[]
  let standIn
  const instance=new T.Object3D()
  const byPlace=[]
  const test=new T.Sphere(undefined,1.57)
  for(const start of [false,true]) {
    const list=start?departure:attendance.people
    const origin=start?PLAZA:HALL
    const group=new T.Group()
    group.position.copy(origin)
    group.name=start?'殿前弟子':'观礼众人'
    scene.add(group)
    const shadows=contacts(group,list.length)
    const batches=[]
    const people=start?plaza:disciplines
    for(const sex of [0,1]){
      const rows=list.filter(a=>Number(a[2]==='W')===sex)
      const attr=()=>new T.BufferAttribute(new Float32Array(rows.length*4),4)
      const pose=attr(),arms=attr(),knees=attr(),style=attr()
      const sources={iSpine:pose,iArms:arms,iKnees:knees,iChoice:style}
      const variants=new Map()
      rows.forEach(([x,z,role],i)=>{
        const kind=r()
        r() // former hair length
        const a=r(),b=r(),c=r(),q=r()
        const uid=people.length
        const height=(!start&&uid===62)?.982:(!start&&uid===63)?.998:.954+.095*b
        const waist=(.875+r()*.189)*(.97+.066*b)
        // Preserve random samples formerly used for dye.
        r();r()
        if(!sex)r()
        const variant=costume(role,i,start,uid)
        style.setXYZW(i,q,sex,kind,role==='K'?1:0)
        const yaw=role==='K'?1.312:start?Math.atan2(29-x,-4.1-z)+(q-.5)*.64:Math.PI+Math.atan2(x,25.-z*.2)*.58+(q-.5)*.448
        const person={x,z,role,variant,sex,kind,height,waist,yaw,a,b,c,q,i,pose,arms,knees,uid,matrix:new T.Matrix4(),
          position:origin.clone().add(V(x,0,z)),radius:sex?.253:.282}
        // Reserve batch capacity for the S003 stand-in, but keep him out
        // of collision, applause, contact shadows and both drawing tiers
        // while the interactive Feng is present.
        if(start&&interactive&&role==='K'){
          standIn=person
          person.near=null
        }else people.push(person)
        if(!variants.has(variant))variants.set(variant,[])
        variants.get(variant).push(person)
      })
      for(const [variant,members] of variants)for(const level of ['near','far']){
        const base=models[sex].meshes.find(m=>m.userData.variant===variant&&m.userData.level===level)
        if(!base)throw Error('Missing crowd mesh '+variant+' '+level)
        batches.push(batchFor(stage,group,origin,base,members,sources,level==='near'))
      }
    }
    shadows.count=people.length
    byPlace.push({start,group,shadows,batches,people,origin})
  }
  function restoreStandIn(){
    if(!standIn)return
    plaza.splice(standIn.uid,0,standIn)
    for(let i=standIn.uid;i<plaza.length;i++)plaza[i].uid=i
    standIn=null
  }
  function update(p,reaction,plaza) {
    for(const location of byPlace){
      const {start,shadows,people,origin}=location
      if((start&&p.t>33)||(!start&&p.t<93))continue
      shadows.count=people.length
      for(const o of people){
        const {i,x,z,a,b,c,q,sex,height,waist}=o
        const t=p.t
        const phase=(start&&plaza?plaza.time:t)*(1.361+q*.282)+a*19.533
        const blink=Math.sin(phase*.431)
        const move=.027*Math.sin(phase)
        const yaw=o.yaw+.046*blink
        const startLook=smooth(2.4,8.1,t)*.317
        const pose=start?null:reaction?.(o,t)
        const above=start?startLook:(pose?.elevation??.386)
        const shield=pose?.brace??0
        const aside=pose?.lean??0
        const turn=pose?.yaw??0
        const up=above*(.680+.427*b)+move-.119*shield+.126*(q-.5)-.048*(1.-shield)*a
        const lean=pose?.bend??0
        const sideways=pose?.list??0
        const step=pose?.step??0
        o.knees.setXYZW(i,lean,Math.min(.171,step),Math.sin(phase*5.3),phase)
        const tilt=sideways+move*.532+.106*(a-.5)+aside*.183*(a-.5)
        o.pose.setXYZW(i,aside+.026*(blink+c-1.13)-above*.187,up,turn+.396*(a-.5)+.08*blink+.081*Math.cos(phase),tilt)
        const rest=sex?.028+a*.161:.017+a*.123+.168*smooth(.74,.997,b)
        const l=sex||c>.39
        const lArm=l?shield:shield*(.146+.477*c)
        const rArm=l?shield*(.13+.47*q):shield
        o.arms.setXYZW(i,rest+lArm*(.946+.212*a),rest*.719+rArm*(.971+.164*b),q, c*.391+shield*.591)
        let dx=pose?.dx??0,dz=pose?.dz??0
        let heading=yaw+(pose?.turn??0)
        if(start&&plaza)heading=plaza.spectator(o,heading)
        if(o.role==='K'){
          // S003. One man in the departure group, on the ground, then
          // steadying himself on one hand while the carpet rises.
          const at=col=>curve(leave.motion,t,col)
          o.knees.setXYZW(i,at(1),0,0,phase)
          o.pose.setXYZW(i,at(2)+.01*blink,at(3)+move*.23,at(4),at(5))
          o.arms.setXYZW(i,at(6),at(7),curve(leave.support,t,1),curve(leave.support,t,2))
          dx=at(8);dz=at(9);heading=o.yaw+at(10)
        }
        o.position.set(origin.x+x+dx,origin.y,origin.z+z+dz)
        instance.position.set(x+dx,.004,z+dz)
        instance.rotation.set(0,heading,0)
        instance.scale.set(waist,height,waist)
        instance.updateMatrix()
        o.matrix.copy(instance.matrix)
        shadows.setMatrixAt(o.uid,instance.matrix)
      }
      shadows.instanceMatrix.needsUpdate=true
    }
  }
  function cull(p,frustum){
    const focal=s.uCss.value.y*camera.projectionMatrix.elements[5]
    for(const {group,start,origin,batches,shadows,people} of byPlace){
      const d=camera.position.distanceToSquared(origin)
      group.visible=start?p.t<33&&d<483**2:p.t>93&&d<1965**2
      if(group.visible){
        for(const o of people){
          test.center.copy(o.position)
          test.center.y+=.976
          o.inSight=frustum.intersectsSphere(test)
          o.range=camera.position.distanceTo(test.center)-test.radius
          // The same member always gets the same tier on a seek.
          o.near=o.inSight&&focal>Math.max(.01,o.range)*(s.uHigh.value<.83?418:276)
        }
        for(const b of batches)b.upload()
        shadows.visible=batches.some(b=>b.batch.count>0)
      }
    }
  }
  return {people:disciplines,plaza,update,cull,byPlace,restoreStandIn}
}
