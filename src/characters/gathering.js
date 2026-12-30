import * as T from 'three'
import {actor} from './asset.js'
import {HALL} from '../scene/shared.js'
import {PLAZA} from '../scene/air/ranges.js'
import {V,rng,lerp,smooth,pulse,rad,clamp} from '../scene/math.js'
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
varying vec4 vRegion,vDyestuff,vChoice;
varying vec3 vBrocade;
uniform float uWeather,uPointGlow,uGold,uClock;
uniform vec3 uFlashColor;
float threadLine(float x,float thickness){
  float grad=clamp(fwidth(x),.006,.52);
  float hit=abs(fract(x+.5)-.5);
  return (1.-smoothstep(max(.0,thickness-.5*grad),thickness+.5*grad,hit))*
      (1.-smoothstep(.24,.51,grad));
}
`
function outfit(mat,s){
  const m=mat.clone()
  m.roughness=.88
  m.metalness=.022
  m.normalScale?.set(.67,.67)
  const z=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
  for(const out of [m,z]){
    out.onBeforeCompile=sh=>{
      Object.assign(sh.uniforms,s)
      sh.vertexShader=movement+'\n'+sh.vertexShader.replace('#include <begin_vertex>',out===m?
        'vec3 transformed=castPosition;':'vec3 transformed,castNormal;animateCast(transformed,castNormal);')
      if(out===z)return
      sh.vertexShader=sh.vertexShader.replace('#include <beginnormal_vertex>',`
        #include <beginnormal_vertex>
        vec3 castPosition;animateCast(castPosition,objectNormal);`)
      sh.fragmentShader=before+sh.fragmentShader
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec3 cloth=diffuseColor.rgb;
          float paper=dot(cloth,vec3(.299,.587,.114));
          float flesh=vRegion.x;
          float ink=smoothstep(.014,.104,paper);
          vec3 dye=cloth*vDyestuff.rgb;
          float sash=clamp(vRegion.y*2.,0.,1.);
          float silk=smoothstep(.46,.57,vBrocade.y);
          float vio=step(1.23,vDyestuff.a);
          float woman=vRegion.w;
          vec3 bluish=mix(vec3(.749,.981,1.116),vec3(.593,.664,.888),vRegion.w);
          vec3 trim=mix(bluish,vec3(1.02,.92,1.04),vio);
          trim=mix(trim,vec3(.592,.129,.078),vio*(1.-smoothstep(.033,.089,abs(vBrocade.y-.981))));
          vec3 c=mix(dye,cloth*trim,sash*(.38+.44*ink)*silk);
          float h=vBrocade.y,w=abs(vBrocade.x);
          float dyeMask=smoothstep(.024,.154,paper);
          float yoke=smoothstep(.98,1.127,h)*(1.-smoothstep(1.378,1.442,h));
          float neck=smoothstep(.047,.116,vBrocade.z)*(1.-smoothstep(.053,.12,w));
          float top=smoothstep(.067,.202,w)*yoke;
          float pale=smoothstep(.173,.368,paper);
          vec3 cream=cloth*vec3(1.12,1.038,.917);
          c=mix(c,cream,pale*(1.-woman)*(.87+.13*neck));
          c=mix(c,cream,neck*woman*yoke*step(cloth.b,cloth.r));
          float belt=1.-smoothstep(.049,.065,abs(h-1.013));
          belt*=1.-smoothstep(.157,.212,w);
          c=mix(c,cloth*vec3(.783,.039,.024),belt*vio);
          float blue=step(2.4,vDyestuff.a);
          float knot=(1.-smoothstep(.051,.066,abs(h-1.031)))*(1.-smoothstep(.143,.19,w));
          c=mix(c,vec3(.159,.021,.013)*(.523+2.35*paper)*(1.+.087*sin(h*214.+5.*w)),blue*knot);
          // S090: cream collars, light thread on indigo, and the
          // parallel gold borders and lattice on the purple sleeves.
          float line=8.6*(h-.193*w)+.447*sin(w*32.+h*17.9)+.359*sin(35.*h);
          float curl=threadLine(line+.151*sin(line*3.1+w*19.),.024);
          float trimAt=w-.149*(h-1.034);
          float strip=1.-smoothstep(.009,.022,abs(trimAt-.079));
          float piping=threadLine(trimAt*113.,.163)*strip*smoothstep(.062,.117,vBrocade.z);
          float diamond=threadLine(13.8*(h+w+vBrocade.z*.847),.022)+threadLine(13.8*(h-w-vBrocade.z*.847),.022);
          diamond*=smoothstep(.163,.207,w)*(1.-smoothstep(1.188,1.264,h));
          float jewel=mix(.452*curl,1.12*piping+.79*diamond,vio);
          float edge=smoothstep(.78,1.07,h)*(1.-smoothstep(1.374,1.45,h));
          float zone=max(edge, .671*(1.-smoothstep(.842,1.02,h)));
          zone*=smoothstep(.087,.159,h)*(1.-woman)*(1.-pale)*(1.-belt);
          zone*=1.-vio*(1.-smoothstep(.932,1.06,h));
          vec3 woven=mix(vec3(.241,.252,.171),vec3(.467,.261,.085),vio);
          c+=zone*max(jewel,.0)*woven*(.62+.38*dyeMask);
          vec3 ribbon=mix(vec3(.733,.847,.917),vec3(.433,.707,.596),smoothstep(.364,.868,vDyestuff.a));
          float jacket=max(top,smoothstep(.169,.225,w)*smoothstep(.811,1.02,h));
          c=mix(c,c*ribbon,jacket*woman*.762);
          float spotted=.598+.4*vChoice.z;
          vec3 tan=mix(vec3(.796,.649,.592),vec3(1.197,.991,.857),spotted);
          float collar=step(cloth.b+.014,cloth.r)*smoothstep(1.144,1.317,h)*(1.-smoothstep(.096,.133,w));
          c=mix(c,cloth*tan,max(collar,flesh));
          c=mix(c,vec3(.014,.011,.012)*(.634+vDyestuff.r*.524),step(.04,vRegion.z));
          c*=mix(vec3(.94,.96,1.),vec3(.726,.89,1.),uWeather);
          c*=.68+.32*smoothstep(.009,.43,vBrocade.y);
          diffuseColor.rgb=c;`)
        .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.093+flesh*.031,.387,.97);`)
        .replace('#include <normal_fragment_maps>',`
          #include <normal_fragment_maps>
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
          outgoingLight+=step(2.4,vDyestuff.a)*c*vec3(.257,.309,.429);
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
export async function gathering(stage,sites,interactive=false){
  const {s,scene,camera}=stage
  const [men,women]=await Promise.all([actor('crowd_m'),actor('crowd_w')])
  const r=rng(630274),disciplines=[],plaza=[]
  const instance=new T.Object3D()
  const byPlace=[]
  const test=new T.Sphere(undefined,1.57)
  for(const start of [false,true]) {
    // Preserve the departure cast exactly, including the seeded variations.
    // Only K is replaced by the independently rigged actor in the prologue.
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
      const base=(sex?women:men).meshes[0]
      const g=base.geometry.clone(),{m,z}=outfit(base.material,s)
      const rows=list.filter(a=>Number(a[2]==='W')===sex)
      const count=rows.length
      const add=(name,dynamic=true)=>{
        const attr=new T.InstancedBufferAttribute(new Float32Array(count*4),4)
        if(dynamic)attr.setUsage(T.DynamicDrawUsage)
        g.setAttribute(name,attr)
        return attr
      }
      const pose=add('iSpine'),arms=add('iArms'),knees=add('iKnees')
      const style=add('iChoice',false),dye=add('iFibre',false)
      const batch=new T.InstancedMesh(g,m,count)
      batch.name=sex?'白衣女弟子':'青衫与紫袍弟子'
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage)
      batch.receiveShadow=batch.castShadow=true
      batch.customDepthMaterial=z
      batch.frustumCulled=false
      group.add(batch)
      const sources=[pose,arms,knees,style,dye]
      // The CPU keeps each actor's permanent row. Pack visible actors at the
      // front of the five GPU attributes and matrices in the same order.
      const packed=sources.map(attr=>attr.clone().setUsage(T.DynamicDrawUsage))
      for(const [j,name] of ['iSpine','iArms','iKnees','iChoice','iFibre'].entries())
        g.setAttribute(name,packed[j])
      const members=[]
      let lit=0
      // At some points along the flight both the distant terrace and
      // the traveller are visible, but only the traveller is inside the
      // sun's small orthographic shadow volume. Keep off-camera casters
      // wherever the volume can still reach them.
      const reach=new T.Sphere(origin.clone(),0)
      batch.onBeforeShadow=()=>{
        batch.count=stage.sky.sun.shadow.getFrustum().intersectsSphere(reach)?members.length:0
      }
      batch.onAfterShadow=()=>{batch.count=lit}
      const upload=frustum=>{
        let front=0,back=members.length,nearest=Infinity
        reach.radius=0
        for(const person of members){
          test.center.copy(person.position)
          test.center.y+=.976
          reach.radius=Math.max(reach.radius,test.center.distanceTo(origin)+test.radius)
          const inSight=frustum.intersectsSphere(test)
          const slot=inSight?front++:--back
          if(inSight)nearest=Math.min(nearest,camera.position.distanceTo(test.center)-test.radius)
          for(let j=0;j<packed.length;j++)packed[j].copyAt(slot,sources[j],person.i)
          batch.setMatrixAt(slot,person.matrix)
        }
        batch.userData.nearest=nearest
        lit=batch.count=front
        batch.instanceMatrix.needsUpdate=true
        for(const attr of packed)attr.needsUpdate=true
      }
      batches.push({batch,pose,arms,knees,upload})
      rows.forEach(([x,z,role],i)=>{
        const kind=r(),length=r(),a=r(),b=r(),c=r(),q=r()
        const uid=people.length
        const height=(!start&&uid===62)?.982:(!start&&uid===63)?.998:.954+.095*b
        const waist=(.875+r()*.189)*(.97+.066*b)
        const t=.3+.7*r(),sat=.81+r()*.373
        if(role==='W'){
          const green=start?a:uid===62?.983:uid===63?.079:a
          const value=.741+.319*t
          dye.setXYZW(i,value*(1.104-.396*green),value*(1.016+.142*green),value*(.911+.131*q),.068+green)
        }
        else if(role==='K')dye.setXYZW(i,.552,.813,1.273,2.71)
        else if(role==='P')dye.setXYZW(i,1.117+.32*t,.862+.031*sat,1.291+.091*t,1.54)
        else dye.setXYZW(i,.49+.49*t,.507+.522*sat,.654+.742*t,q)
        style.setXYZW(i,q,sex,kind,sex?length*.183:length>.439?.23*r():.484+r()*.163)
        if(start&&interactive&&role==='K')return
        const yaw=role==='K'?1.312:start?Math.atan2(29-x,-4.1-z)+(q-.5)*.64:Math.PI+Math.atan2(x,25.-z*.2)*.58+(q-.5)*.448
        people.push({x,z,role,sex,kind,height,waist,yaw,a,b,c,q,i,pose,arms,knees,batch,uid:people.length,matrix:new T.Matrix4(),
          position:origin.clone().add(V(x,0,z)),radius:sex?.253:.282})
        members.push(people.at(-1))
      })
    }
    shadows.count=people.length
    byPlace.push({start,group,shadows,batches,people,origin})
  }
  function update(p,reaction,plaza) {
    for(const location of byPlace){
      const {start,shadows,people,origin}=location
      if((start&&p.t>33)||(!start&&p.t<93))continue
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
    for(const {group,start,origin,batches,shadows} of byPlace){
      const d=camera.position.distanceToSquared(origin)
      group.visible=start?p.t<33&&d<483**2:p.t>93&&d<1965**2
      if(group.visible){
        for(const b of batches)b.upload(frustum)
        shadows.visible=batches.some(b=>b.batch.count>0)
      }
    }
  }
  return {people:disciplines,plaza,update,cull,byPlace}
}
