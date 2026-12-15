import * as T from 'three'
import {regions} from '../../render/regions.js'
import {flightStone,scatterWoods} from './woods.js'
import {ridgeBuilder,granite} from '../terrain.js'
import {rng,smooth,V,C,tau} from '../math.js'
import {runningWater,onShore} from './falls.js'
import {cloudLayer} from '../clouds.js'
import {forest} from '../pines.js'
import {TERRACE,TERRACE_Z,NEAR_PEAK} from '../shared.js'
import {shoulder as summitShoulder} from './summit.js'
import {TAKEOFF} from '../../player/travel.js'
import attendance from '../../data/attendance.json'
export const BASIN=V(attendance.circle[0],TERRACE,TERRACE_Z+attendance.circle[1])
export const PLAZA=TAKEOFF.clone().add(V(-28,0,4.2))

// The two masonry platforms stand on connected ledges. Vary cross sections
// below the rim without allowing rock to protrude through paving stones.
function foundation(room,mat,r,center,size,bed,extent=54) {
  const p=[],c=[],ix=[]
  const levels=19
  for(let j=0;j<=levels;j++)for(let i=0;i<extent;i++){
    const t=j/levels,k=i*tau/extent
    const ridge=.57*Math.cos(7*k)+.24*Math.sin(21*k+.07*t)+.36*Math.sin(k*12.17+1.36*t)
    let w=size*(1-.065*t+.79*t*t+.31*t*t*t+.13*ridge+.198*r()*t)
    if(center===BASIN){
      // Seat the paving in a shelf that breaks into three spurs below
      // the pines, the plunge pool and the upstream rock wall.
      const toe=smooth(.015,.209,t)
      const rear=smooth(-.12,.75,Math.cos(k))
      const cliff=.46*Math.sin(3*k+.77*t)+.61*Math.sin(k*5.-1.68*t)+.32*Math.cos(11.*k+2.11*t)
      const layers=.077*Math.sin(31*t+1.2*cliff)+.046*Math.cos(68*t-2.71*ridge)
      const ledge=.115+.186*rear+.168*cliff+.163*ridge+.859*layers
      w=22.06+.36*ridge+toe*(size*(ledge+1.29*t*t+.73*t*t*t)+.161*(w-size))
    }
    if(center===PLAZA)w-=(1-smooth(.09,.61,t))*smooth(.72,.96,Math.sin(k))*size*(.252+.087*ridge)
    const x=center.x+w*Math.sin(k)+size*t*.16
    const z=center.z+w*Math.cos(k)-size*t*.09
    let y=center.y-.42+(bed-center.y)*Math.pow(t,2.83)-size*.061*r()*t
    if(center===BASIN){
      const step=smooth(.05,.22,t)
      const flake=Math.cos(5*k+.3)+.33*Math.sin(25*k+.04*t)
      y-=step*(3.93+1.78*flake+1.27*ridge)
    }
    p.push(x,y,z)
    const light=(.62+r()*.53)*(.8+.25*ridge+.07*Math.cos(73*t))
    c.push(light,light*.847,light*.68)
    const a=i+j*extent,b=(i+1)%extent+j*extent
    if(j>0)ix.push(a-extent,a,b-extent,b-extent,a,b)
    else if(i>0&&i<extent-1)ix.push(0,i,i+1)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3))
  g.setAttribute('color',new T.Float32BufferAttribute(c,3))
  g.setIndex(ix)
  g.computeVertexNormals()
  const mesh=new T.Mesh(g,mat);mesh.name='石台下的山根';room.add(mesh)
}
const staysOnBank=p=>onShore(p.x,p.y,p.z,p.h)
export function addRanges(stage) {
  const {scene,s}=stage
  // The standalone's distant LOD1 strip would intersect the path. Lower
  // only that remote strip and its anchors in the full scene.
  for(const attr of [stage.valley.rock.geometry.attributes.position,stage.valley.canopy.geometry.attributes.iRoot]){
    for(let i=0;i<attr.count;i++){
      const x=attr.getX(i),y=attr.getY(i),z=attr.getZ(i)
      const east=smooth(-4730,-2854,x)*(1.-smooth(2046,3382,x))
      const route=smooth(2597,3390,z)*(1.-smooth(4940,6250,z))
      const under=east*route*smooth(-396,239,y)
      if(under>0)attr.setY(i,y-under*502)
      // The broad distant proxy otherwise projects in front of the real
      // ledges by up to 70 metres. Fold it and its existing roots inwards.
      if(z>327&&z<1083&&x> -31&&x<677&&y> -33){
        const d=Math.hypot(x-322,z-701)
        const q=smooth(-31,221,y)*(1.-smooth(168.,336.,d))
        const k=1.-q*.526
        attr.setX(i,322+(x-322)*k)
        attr.setZ(i,701+(z-701)*k)
        if(attr.itemSize===4)attr.setW(i,attr.getW(i)*k)
      }
      // The saddle east of the shrine falls away below its stone steps.
      // This lower gap reveals the foot of the light from the S034 arc.
      if(x>374&&x<995&&z>214&&z<942&&y> -174){
        const dip=smooth(374,495,x)*(1-smooth(717,995,x))
          *smooth(214,413,z)*(1-smooth(758,942,z))*smooth(-174,201,y)
        attr.setY(i,attr.getY(i)-dip*154)
        if(attr.itemSize===4)attr.setW(i,attr.getW(i)*(1-dip*.368))
      }
      if(attr.itemSize===4&&!onShore(x,y,z,attr.getW(i)))attr.setW(i,0)
    }
    attr.needsUpdate=true
  }
  stage.valley.rock.geometry.computeVertexNormals()
  const r=rng(79411),mountain=flightStone(granite(s))
  const courtRock=new T.Group(),pillars=new T.Group()
  const {hill,finish,plant}=ridgeBuilder()
  courtRock.name='药园崖'
  pillars.name='落云诸峰'
  scene.add(courtRock,pillars)
  foundation(courtRock,mountain,r,BASIN,22.12,-390,91)
  foundation(pillars,mountain,r,PLAZA,55.3,-140,121)
  // The wing tips and the crests alternate. Approaching along +X, a narrow
  // two-ribbon cascade appears by the starboard side of the flight path.
  const flanks=[
    [-2662,4250,710,180],[-2770,3738,786,148],[-2955,3386,645,208],
    [-2299,3652,399,112],[-2208,4036,497,89],[-2085,3507,690,125],
    [-1841,4239,634,127],[-1730,3517,613,143],[-1510,3989,543,113],
    [-1410,3394,644,129],[-1182,3530,491,69],[-960,3995,619,136],
    [-830,3421,702,187],[-586,4032,538,93],[-480,3504,753,158],
    [-270,3616,483,65],[-188,4015,530,178],[16,3440,606,125],
    [191,3864,580,79],[166,3441,554,104],[430,4042,538,112],
    [972,3973,617,122],[1284,3165,537,142],[1182,3104,512,184],
    [926,2741,644,161],[336,2875,589,147],NEAR_PEAK,
    [-306,1910,371,104],[277,1598,405,129],
  ]
  for(let j=0;j<flanks.length;j++){
    const [x,z,h,w]=flanks[j]
    hill(x,z,h,w,53811+j*13,j%3===1?3:2,false,1.1,-199)
    for(let k=0;k<3;k++){
      const a=tau*r(),f=(.32+.35*r())*w
      hill(x+f*Math.sin(a),z+f*Math.cos(a),h-w*(.17+.96*r()),w*(.23+.45*r()),5978+j*5+k,1,false,1.,-141)
    }
    for(let k=0;k<7;k++)plant(x+(r()-.5)*w*.26,h-11-r()*12,z+(r()-.5)*w*.3,22+26*r(),r,k%3===1)
  }
  // Vary the height and spacing of isolated crests over the cloud shelf.
  // Keep these secondary ridges separately seeded from the close landmarks.
  const spires=[
    [-3047,3871,742,194],[-2685,3550,461,147],[-2831,3825,681,166],
    [-2249,4542,669,172],[-2167,4730,502,121],[-2376,4894,753,174],
    [-1970,4648,576,96],[-2026,4939,716,168],[-1614,4601,675,168],
    [-1513,4535,526,91],[-1413,4932,598,114],[-1692,5118,811,183],
    [-1611,3170,659,167],[-1210,3076,679,151],[-1113,3220,558,94],
    [-872,2923,595,137],[-546,3183,617,117],[-507,2891,841,169],
    [-918,4371,526,102],[-771,4603,750,144],[-356,4357,673,115],
    [174,4372,516,96],[683,4126,549,112],[1171,4106,639,184],
    [759,3886,484,111],[844,3708,485,66],[422,3794,404,95],
    [247,3267,492,92],[487,3445,558,113],[1087,3206,498,122],
  ]
  const peaks=rng(23596)
  for(let j=0;j<spires.length;j++){
    const [x,z,h,w]=spires[j]
    hill(x,z,h,w,8217+j*13,1,false,.61,-133)
    for(let k=0;k<2;k++){
      const a=tau*peaks(),f=(.39+.48*peaks())*w
      hill(x+f*Math.sin(a),z+f*Math.cos(a),h-w*(.34+.93*peaks()),w*(.33+.37*peaks()),7981+j*5+k,0,false,.37,-115)
    }
    for(let k=0;k<7;k++)plant(x+(peaks()-.5)*w*.33,h-23*peaks(),z+(peaks()-.5)*w*.29,13+21*peaks(),peaks,k%3===2)
  }
  // Low ledges seen through the mist. Their separate canopies give a
  // foreground reference for the initial burst and the turn into the gorge.
  const skims=[
    [-2274,3772,328,44],[-2317,3915,368,46],[-2168,3793,321,57],
    [-1958,3929,402,56],[-1694,3714,435,53],[-1453,3796,395,68],
    [-1351,3648,415,53],[-1006,3669,423,76],[-738,3826,404,59],
    [-578,3726,437,51],[-317,3942,419,92],[-131,3766,336,62],
    [13,3801,359,51],[258,3679,379,33],[433,3612,421,55],
    [590,3401,453,67],[772,3204,461,65],[624,3011,435,81],
    [744,2931,468,83],[535,2673,373,51],[534,2500,447,42],
    [228,2262,355,48],[111,2066,365,57],[-201,1711,324,57],
  ]
  const shrubs=rng(18036)
  for(let j=0;j<skims.length;j++){
    const [x,z,h,w]=skims[j]
    hill(x,z,h,w,199411+3*j,2,false,.54,-132)
    for(let k=0;k<8;k++)plant(x+(shrubs()-.5)*w*.34,h-shrubs()*14,z+(shrubs()-.5)*w*.43,10+13*shrubs(),shrubs,k%4===1)
  }
  // Two dark shoulders in front of the morning sky. The farther one
  // carries the small side stream to the right of the sunlit gap.
  for(const [x,z,y,w] of [
    [913,3507,538,124],[807,3517,483,88],[917,3608,579,79],[856,3596,451,93],
    [398,3533,476,43],[372,3522,433,51],[438,3549,425,34],
    [501,3174,537,68],[526,3204,498,57],[475,3242,466,51]
  ])hill(x,z,y,w,74621+x,2,false,1.16,-185)
  // The camera leaves this darker cleft on the east side of the falls.
  for(const [x,z,y,w] of [
    [-623,539,527,124],[-554,493,477,61],[-521,519,411,39],
    [-572,552,456,64],[-679,617,471,87],[-483,550,374,37],
    [-362,396,505,51],[-317,328,591,81],[-391,448,448,33],
    [-322,409,498,57],[-269,301,581,84],[-396,341,477,40]
  ])hill(x,z,y,w,41322+x,2,false,1.19,-75)
  const {g,trees}=finish()
  // Low spurs and clipped pine crowns in the trough under the open lip.
  // Summit height stays beneath the terrace and the S133 sight line.
  {
    const base=ridgeBuilder()
    const under=[
      [-71,1199,178,27],[53,1161,113,29],[-11,1114,87,30],
      [-162,1033,213,69],[117,988,192,79],[-29,883,67,108],
      [-104,929,129,53],[59,1050,64,63],[-218,868,177,101],
      [303,940,147,85],[-84,1097,60,70],[19,1178,26,52]
    ]
    const seed=rng(12403)
    for(const [x,z,y,w] of under) {
      base.hill(x,z,y,w,6359+Math.floor(seed()*5000),2,false,.96,-226)
      for(let j=0;j<3;j++) {
        const a=tau*seed()
        base.hill(x+Math.cos(a)*w*.48,z+Math.sin(a)*w*.48,y-w*(.11+.62*seed()),w*.57,22314+Math.floor(seed()*7813),1,false,1.21,-191)
      }
      for(let k=0;k<8;k++)base.plant(x+w*(seed()-.5)*.45,y-5-seed()*10,z+w*(seed()-.5)*.53,11+seed()*11,seed,k>1)
    }
    // The outer ends of the garden wall and each of the three pines
    // below its open side are rooted in sloping, overlapping stone.
    const shoulder=rng(19574)
    const beds=[
      [-21,16,4.1,11],[-11,18,5.7,12],[1.4,17,2.6,15],[12.6,18,5.91,13],[21,17,5.86,12.1],
      [-7.83,-38,-12.6,15],[11.4,-34.86,-12,13.7],[-13.42,-32,-10.7,16.3],
      [-24.7,4.4,-2.94,13],[-26,-6.21,-3.8,18],[24.2,6.47,-2.13,17.34],[23.4,-9.57,-7.74,17],
      [2.3,24.1,1.07,12.3],[21.8,24.3,.6,15.6],[-18,29.4,-2.18,13.8],[-13,-22,-5.8,8],
      [-34,16.4,-16.5,11.1],[17.6,-26.8,-9.9,8.79],[34.4,9,-17.8,14.6],[-1.59,35,-16.1,23]
    ]
    // The distant valley ranges and flight canopy must not change seed.
    for(let i=0;i<beds.length;i++){
      const [x,z,h,w]=beds[i]
      const bx=BASIN.x+x,bz=BASIN.z+z,by=TERRACE+h
      base.hill(bx,bz,by,w,64492+37*i,2,false,.89,by-61-shoulder()*73)
      for(let j=0;j<2;j++){
        const a=shoulder()*tau,d=(.34+.46*shoulder())*w
        const qx=bx+Math.cos(a)*d,qz=bz+Math.sin(a)*d
        base.hill(qx,qz,by-5.1-13.2*shoulder(),w*(.317+.37*shoulder()),8174+21*i+j,1,false,1.32,by-171.,.247)
      }
    }
    for(let i=0;i<35;i++){
      const a=(i+shoulder()*.69)*tau/35
      const d=24.3+6.73*shoulder()
      const h=3.9+7.33*shoulder()+5.35*Math.pow(Math.cos(a*2.7),2)
      const w=5.31+6.42*shoulder()
      const x=BASIN.x+d*Math.sin(a)
      const z=BASIN.z+d*Math.cos(a)
      base.hill(x,z,TERRACE-h,w,93183+i*17,1,false,1.38,TERRACE-71-h,.138)
      if(i%3!==0)base.hill(x+Math.sin(a)*3,z+Math.cos(a)*3,TERRACE-h-2.-6*shoulder(),
        w*.618,19467+i*17,1,false,1.31,TERRACE-h-151,.169)
    }
    // S027: rock at the origin of the falls and the ledge that takes
    // their impact. Join both shelves to the existing western ridge.
    for(const [x,z,h,w] of [
      [-442,399,424,99],[-457,421,423,53],[-419,398,421,73],
      [-454,489,291,101],[-504,512,333,67],[-386,433,319,56],
      [-548,422,466,77],[-587,399,508,102],[-379,391,476,49],
      [-472,392,433,48],[-448,367,445,49],[-413,372,452,39]
    ]){
      base.hill(x,z,h,w,21338+Math.floor(z*h),2,true,1.16,h-326)
    }
    // The low S128 lens looks back across the opposite side of the falls.
    // Break up the distant ridge's large upper triangles with crags, loose
    // outcrops and pine roots. Keep their bases inside the existing rock.
    for(const [x,z,h,w] of [
      [-410,304,507,39],[-455,313,496,58],[-409,342,497,38],
      [-480,365,491,56],[-460,352,488,35],[-531,402,498,48],
      [-506,314,507,61],[-526,363,513,57],[-558,377,491,44],
      [-390,306,486,44],[-402,351,493,48],[-498,394,477,42],
      [986,393,440,44],[1014,387,447,52],[1004,416,432,41]
    ]){
      const seed=25113+Math.floor(z*h)
      const crest=rng(seed)
      base.hill(x,z,h,w,seed,2,false,1.72,h-192.)
      for(let i=0;i<4;i++){
        const a=(i+crest())*tau*.25,d=(.29+.33*crest())*w
        base.hill(x+d*Math.cos(a),z+d*Math.sin(a),h-5-crest()*24,
          (.31+.23*crest())*w,seed+19*i+382,1,false,1.44,h-108.,.41)
      }
    }
    // A low pinnacle at the foot of the rising column (S032, S033).
    // Leave the deep notch towards +Z open for the camera at S028.
    const summit=rng(71941)
    for(const [x,z,y,w] of [
      [0,0,249,107],[-11,23,244,71],[39,17,226,67],[-53,2,231,56],
      [-45,-81,258,47],[68,-74,192,89],[-39,78,176,51],[22,89,155,51],
      [-223,167,326,76],[-191,184,307,57],[-237,211,283,64],
      [217,67,287,78],[273,144,273,47],[305,225,262,71],
      [388,-372,361,84],[-146,-518,411,118],[-316,-166,387,79]
    ]){
      base.hill(x,z,y,w,17387+Math.floor(z*y),2,false,.828,-367.)
      for(let i=0;i<3;i++){
        const a=summit()*tau,dx=x+w*.437*Math.cos(a),dz=z+w*.42*Math.sin(a)
        base.hill(dx,dz,y-w*(.39+summit()*.61),w*(.49+.17*summit()),69184+Math.floor(1731*summit()),1,false,.67,-330.)
      }
      const side=Math.abs(x)>153
      if(side)for(let j=0;j<9;j++)
        base.plant(x+(summit()-.5)*w*.54,y-7.-summit()*12.,z+(summit()-.5)*w*.49,16.+summit()*29.,summit,j%3===0)
    }
    summitShoulder(base)
    const {g:bank,trees:bushes}=base.finish()
    // Keep the outer lichen and gravel under the paved lip; the
    // watercourse and larger garden rocks already continue above it.
    const point=bank.attributes.position
    const settle=(x,y,z)=>{
      const dist=Math.hypot(x-BASIN.x,z-BASIN.z)
      if(dist>81)return y
      const rear=smooth(8.,15.,z-BASIN.z)
      const lim=TERRACE-1.72+rear*6.05-2.33*smooth(27.,39.,dist)
      return y<lim-2?y:lim-2.*Math.exp((lim-y-2.)*.5)
    }
    for(let j=0;j<point.count;j++)point.setY(j,settle(point.getX(j),point.getY(j),point.getZ(j)))
    for(const p of bushes)p.y=settle(p.x,p.y,p.z)
    bank.computeVertexNormals()
    const spurs=new T.Mesh(bank,mountain)
    spurs.name='谷口支脉'
    courtRock.add(spurs)
    const forestNear=forest(courtRock,s,bushes.filter(staysOnBank))
    forestNear.material.fragmentShader=forestNear.material.fragmentShader.replace(
      'gl_FragColor=vec4(col,1.)', 'gl_FragColor=vec4(col+mix(vec3(.031,.046,.059),vec3(.016,.027,.029),uWeather),1.)')
    const banks=[]
    for(let j=0;j<52;j++){
      const d=101+291*seed()
      banks.push([(seed()-.5)*d*1.74,46+52*seed(),TERRACE_Z-d,106+d*.74,47+d*.126,
        Math.floor(16*seed()),.34+seed()*.516,seed()*294.-147.])
    }
    cloudLayer(courtRock,s,stage.clouds.atlas,banks,0).name='崖前雾带'
  }
  const rocks=new T.Mesh(g,mountain)
  rocks.name='航路近峰';pillars.add(rocks)
  for(const tree of trees){
    const shrub=tree.variant===3
    tree.h*=shrub?.723:.812
    tree.stretch*=shrub?.564:.797
    tree.tint*=.841
    if(shrub){
      tree.h=Math.min(tree.h,16.31)
      tree.stretch*=.893
      tree.tint*=.658
    }else if(tree.h>29)tree.h=29+.18*(tree.h-29)
  }
  const canopy=forest(pillars,s,trees.filter(staysOnBank))
  const wood=scatterWoods(pillars,s,g,courtRock.getObjectByName('谷口支脉').geometry)
  const source=new T.Raycaster()
  function outlet([x,y,z,width,h,yaw]){
    const tangent=V(Math.sin(yaw),0,Math.cos(yaw))
    source.set(V(x,y,z).addScaledVector(tangent,90),tangent.clone().negate())
    source.far=210
    for(let dy=0;dy<160;dy+=5){
      source.ray.origin.y=y-dy
      const contact=source.intersectObject(rocks,false)[0]
      if(!contact)continue
      const p=contact.point.addScaledVector(tangent,4.8)
      return [p.x,p.y,p.z,width,h,yaw]
    }
    return null
  }
  runningWater(pillars,s,[
    [144,546,3837,10,260,-2.17],[137,534,3847,7,219,-2.29],
    [-516,702,3594,18,284,-.28],[-2027,655,3580,17,304,.98],
    [394,548,2795,19,242,1.73],[402,539,2801,10,210,1.81],
    [601,601,2111,14,371,-.42],[884,648,3880,16,314,-1.6],
    [815,467,3558,21,83,-1.34],[945,553,3624,12,47,-1.71],
  ].map(outlet).filter(Boolean),true)
  const spurs=courtRock.getObjectByName('谷口支脉')
  const view=regions(stage,{rocks,canopy,wood,spurs})
  return {courtRock,pillars,rocks,canopy,wood,update(camera,frustum) {
    view(camera.position,frustum)
    courtRock.visible=camera.position.distanceToSquared(BASIN)<5400**2
  }}
}
