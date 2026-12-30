import * as T from 'three'
import noise from '../shaders/noise.glsl?raw'
import front from '../shaders/valleyFront.glsl?raw'
import plume from '../shaders/plume.glsl?raw'
import {pavilions,waterfalls} from './pavilion.js'
import { forest } from './pines.js'
import {C,V,lerp,smooth,saturate,rng,tau} from './math.js'
const stoneShade=`
uniform float uClock,uWeather,uAirAerial,uPointGlow,uVis,uRift,uGorge,uSummitLight;
uniform vec3 uValleyFire,uAirHaze,uFlashColor;
uniform vec4 uCometLight;
varying vec3 vCliff;
varying float vSun;
`
export function granite(s) {
  const mat=new T.MeshStandardMaterial({color:0xffffff,roughness:.95,metalness:.013,vertexColors:true})
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,s)
    shader.vertexShader='varying vec3 vCliff;varying float vSun;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vCliff=position; vSun=smoothstep(-.1,.82,normal.y);`)
    shader.fragmentShader=stoneShade+front+plume+noise+'\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 rock=vCliff*vec3(.034,.014,.034);
        float boulder=f3(rock);
        float flake=f3(rock*3.7+vec3(.8,boulder*.55,boulder*.97));
        float grout=smoothstep(.04,.192,abs(boulder-.437));
        float notch=sn(vec2(rock.x+rock.z,rock.y)*vec2(16.,5.)+boulder*3.);
        float moss=smoothstep(.28,.79,vSun*.65+.63*boulder+.23*flake-.29);
        vec3 base=diffuseColor.rgb;
        vec3 slope=mix(vec3(.15,.118,.083),vec3(.57,.42,.256),boulder);
        vec3 pine=mix(vec3(.018,.046,.027),vec3(.119,.176,.045),smoothstep(.14,.75,flake));
        vec3 tex=mix(slope,pine,moss);
        diffuseColor.rgb=base*tex*(.235+.871*grout)*(.11+1.*flake+.57*notch);
        diffuseColor.rgb*=mix(vec3(1.),vec3(.322,.396,.421),uWeather);`)
      .replace('#include <opaque_fragment>',`
        float dst=length(vCliff-cameraPosition);
        float mist=1.-exp(-.000217*max(0.,dst-395.)*uAirAerial);
        float pit=1.-smoothstep(-325.,335.,vCliff.y);
        vec3 nightSky=uAirHaze*mix(.34,.7,pit);
        float distanceFog=clamp(mist*mist*1.22+pit*.27,0.,1.);
        float gapLight=smoothstep(.31,.66,sn(.00135*vCliff.xz+vec2(vCliff.y*.0013,uClock*.011)));
        float sideLight=smoothstep(-.36,.56,dot(normal,mat3(viewMatrix)*normalize(vec3(.83,.41,.52))));
        float sunlit=sideLight*gapLight*smoothstep(-120.,280.,vCliff.y);
        outgoingLight=outgoingLight*(.58+.48*gapLight)+diffuseColor.rgb*sunlit*vec3(1.68,1.28,.78)*(1.-.89*uWeather);
        vec2 valleyUV=vCliff.xz*.00076;
        float path=abs(.1+valleyUV.x*.52+f2(valleyUV)-.5);
        vec3 baseWater=mix(vec3(.014,.048,.058),vec3(.036,.147,.195),smoothstep(.23,.93,boulder));
        vec3 baseRock=mix(vec3(.013,.026,.023),vec3(.095,.119,.052),boulder*flake);
        vec3 river=mix(baseWater,baseRock,smoothstep(.075,.11,path))*(1.-.81*uWeather);
        outgoingLight=mix(river,outgoingLight,smoothstep(-364.,-170.,vCliff.y));
        outgoingLight=mix(outgoingLight,mix(vec3(.083,.17,.202),nightSky,uWeather),distanceFog);
        vec3 toward=normalize(vCliff-cameraPosition);
        float horizon=1.-smoothstep(-.085,.116,toward.y);
        float remoteness=smoothstep(1820.,7320.,dst);
        float cloudShadow=.37+.82*sn(vCliff.xz*.0023+uClock*.002);
        outgoingLight*=mix(1.,.37+.71*cloudShadow,remoteness*(1.-uWeather));
        float crags=.42+.81*flake+.27*grout;
        outgoingLight*=mix(1.,.56*crags+.095*cloudShadow,remoteness*uWeather);
        outgoingLight+=vec3(.12,.124,.083)*uWeather*remoteness*cloudShadow*horizon*pow(max(0.,dot(toward,normalize(vec3(-.37,.15,-.82)))),7.)*uRift;
        outgoingLight+=uFlashColor*uPointGlow*exp(-.0017*length(vCliff.xz))*(.009+.062*moss+.099*sideLight*uVis)*(.63+.47*flake)*(.42+.64*grout);
        if(uSummitLight>.001){
          float proximity=length((vCliff-vec3(326.,319.,709.))*vec3(1.,.42,1.));
          float local=(1.-smoothstep(119.,379.,proximity))*uSummitLight;
          vec3 facing=normal*mat3(viewMatrix);
          float green=max(0.,dot(facing,normalize(vec3(.413,.383,-.873))));
          float gold=max(0.,dot(facing,normalize(vec3(-.781,.317,.46))));
          vec3 side=vec3(.044,.496,.261)*green*green+vec3(.286,.171,.082)*gold*gold;
          side+=vec3(.017,.021,.027);
          float weight=smoothstep(142.,377.,vCliff.y)*(.091+.669*grout)*(.2+.91*moss+.246*notch+.312*flake);
          if(local>.0001){
            // Broken slanted slabs under the pavilion. Keep enough short
            // wavelength detail in deep shade to read the rock surface.
            vec3 slate=vCliff*vec3(.169,.071,.182);
            slate.x+=slate.y*.162;
            float grain=f3(slate+boulder);
            float shell=f3(slate.zxy*2.703+vec3(.0,.74*grain,.61*flake));
            float coarse=ns(slate.yxz*17.416+shell*.4);
            float fine=ns(slate*34.1+.681*grain);
            float plate=smoothstep(.029,.089,abs(shell-.52+.21*(grain-.514)));
            float occlude=.169+.96*plate;
            float shine=.061+1.339*shell*shell+coarse*.316+.426*fine;
            float ripple=smoothstep(.031,.21,abs(grain-.426+(coarse-.5)*.127));
            float breakage=occlude*shine*(.13+.97*ripple)*(.53+.37*notch+.512*coarse);
            vec3 reflected=vec3(.017,.021,.029)*(.38+.83*vSun+.37*facing.x);
            vec3 cool=vec3(.136,.502,.408)*green*green;
            vec3 warm=vec3(.286,.174,.089)*gold*gold;
            vec3 edge=smoothstep(.064,.84,grain)*warm+cool*(.546+.57*flake);
            float reflectance=.22+.39*grout+.234*shell+.394*flake;
            vec3 lit=(reflected+edge*reflectance)*(.194+.769*breakage);
            outgoingLight*=mix(1.,.191+.653*breakage,min(1.,local));
            outgoingLight+=local*(lit+side*weight*.233)*smoothstep(91.,366.,vCliff.y);
          }
        }
        if(uCometLight.w>.001){
          vec3 toEmber=uCometLight.xyz-vCliff;
          float hot=smoothstep(-.079,.874,dot(normal,mat3(viewMatrix)*normalize(toEmber)));
          float falloff=1.-smoothstep(31.,274.,length(toEmber));
          float ember=uCometLight.w*falloff*falloff;
          if(ember>.001){
            vec3 rockUV=vCliff*vec3(.186,.051,.193);
            rockUV.x+=.041*vCliff.y;
            float patches=f3(rockUV+.916*flake);
            float grain=noise3(rockUV*3.261+patches);
            float shelf=smoothstep(.012,.074,abs(patches-.49+.061*grain));
            float salt=smoothstep(.0,.08,abs(grain-.487));
            float textureLight=(.259+.741*shelf)*(.43+.538*salt)*(.32+patches+.127*notch+.461*grain);
            vec3 tinge=mix(vec3(.713,.37,.113),vec3(.216,.318,.039),moss*.981);
            outgoingLight+=ember*textureLight*tinge*(.091+.598*hot*hot)*(.174+.78*grout)*(.321+flake);
          }
        }
        if(uGorge>.001){
          vec3 runoff=vec3(-427.,471.,548.)-vCliff;
          float light=max(.0,dot(normal,mat3(viewMatrix)*normalize(runoff)));
          float bounce=uGorge*exp(-.00477*length(runoff))*(.017+.389*light+.194*vSun);
          outgoingLight+=bounce*vec3(.013,.132,.113)*(.16+.52*grout)*(.21+.716*flake+.87*moss);
        }
        if(uPlume.x>.001){
          vec3 d=normalize(vec3(-vCliff.x*.48,uPlume.y-vCliff.y,-vCliff.z));
          float rim=max(.0,dot(normal,mat3(viewMatrix)*d));
          vec3 ledge=flameBounce(vCliff)*(.057+.69*rim*rim);
          outgoingLight+=ledge*(.26+.58*flake)*(.21+.67*grout);
        }
        if(uValleyFire.y+uValleyFire.z>.001){
          vec3 fromAxis=vec3(-vCliff.x,665.-vCliff.y,-vCliff.z);
          float axial=length(fromAxis.xz);
          float slopeToLight=dot(normal,mat3(viewMatrix)*normalize(fromAxis));
          float incidence=max(.0,slopeToLight);
          float wave=uValleyFire.y*exp(-.0036*abs(axial-uValleyFire.x));
          float glow=uValleyFire.z*exp(-axial*.00136);
          float ledges=(.117+incidence*.843)*(.233+grout*1.02)*(.536*moss+.211+flake*.863);
          outgoingLight+=ledges*(glow*.361+wave*.192)*mix(vec3(.043,1.,.547),uFlashColor,.483);
          // The lip catches wet facets and the upper edges of ledges.
          // Keep the same seams as the underlying rock even in the glare.
          vec2 reflection=frontReflections(vCliff,true);
          if(reflection.x+reflection.y>0.){
            float shoulder=smoothstep(.0,.54,incidence)*(.35+.65*vSun);
            float facing=1.-abs(dot(normal,normalize(vViewPosition)));
            float contour=smoothstep(-.36,.11,slopeToLight)*facing*facing*(.46+.54*vSun);
            float grain=(.136+.864*grout)*(.16+.87*flake+.51*notch);
            float glint=smoothstep(.26,.84,.58*flake+.42*notch)*grout;
            vec3 tint=mix(vec3(.041,.79,1.03),vec3(.213,1.16,.371),moss);
            vec3 catchLight=tint*grain*(.013+1.87*incidence*incidence+.46*shoulder+1.17*contour);
            catchLight+=vec3(.54,.94,.72)*glint*(shoulder*(.29+.76*facing*facing)+.47*contour);
            // A small amount of diffuse light scatters from the cloud
            // at the foot of a crag, lower and greener than the wet glint.
            float altitude=vCliff.y-uValleyFront.w;
            float flecks=73.*(flake-.5)+29.*(notch-.5)+109.*(boulder-.5);
            float skirt=1.-smoothstep(13.,181.,abs(altitude+flecks-29.));
            float scatter=(.021+.213*skirt*(.38+.62*grain));
            scatter*=.22+.78*smoothstep(-.63,.12,slopeToLight);
            catchLight+=vec3(.044,.95,.37)*scatter*(.13+.57*grout+.28*notch)*(.52+.48*facing);
            outgoingLight+=reflection.x*catchLight;
            // Only the exposed, inward-facing ledges catch the softer
            // return. Tint their own rock and moss without filling cracks.
            float rise=.16+.84*smoothstep(8.,153.,altitude+.34*flecks);
            float spread=smoothstep(-.20,.44,slopeToLight)*(.61+.39*notch);
            outgoingLight+=reflection.y*rise*spread*catchLight*vec3(.18,.34,.14);
          }
        }
        #include <opaque_fragment>`)
  }
  return mat
}
// Shared dense, indexed ranges. The field is evaluated once when building a valley.
export function ridgeBuilder(){
  const p=[],c=[],ix=[],trees=[]
  const R=rng(11744)
  const rtable=Float32Array.from({length:65536},()=>R())
  function n(x,y){
    const i=Math.floor(x),j=Math.floor(y)
    let u=x-i,v=y-j
    u=u*u*(3-2*u);v=v*v*(3-2*v)
    const k=i+j*293
    return lerp(lerp(rtable[k&65535],rtable[(k+1)&65535],u),lerp(rtable[(k+293)&65535],rtable[(k+294)&65535],u),v)
  }
  function plant(x,y,z,h,r,bushy=false) {
    trees.push({x,y,z,h,variant:bushy?3:Math.floor(r()*3),tint:.61+r()*.94,stretch:bushy?1.6+r():.91+r()*.48,sign:r()-.5})
  }
  function hill(x,z,yTop,w,seed,lod=1,pad=false,shrub=1,base=-446,gravelScale=1){
    const r=rng(seed), ax=seed%1357,az=r()*40
    const aspect=.61+r()*.66
    const amp=.65+r()*.7
    const lean=.24*(r()-.53)
    const count=[19,23,34,52][lod],level=[11,14,21,28][lod]
    const start=p.length/3
    const h=yTop-base
    const slope=2.9+r()*2.9
    const flatness=pad?.21:.035+.315*n(ax*.09,az*4.15)
    const profile=1.24+.89*n(ax*.17,az*.61)
    const shelf=.12+.35*n(ax,az)
    const cutoff=.13+r()*.08
    for(let j=0;j<=level;j++) {
      const t=j/level
      const fall=Math.pow(t,profile)
      const span=w*(.012+flatness*smooth(0,.19,t)+(.446-flatness*.86)*Math.pow(t,.38)+.51*t+(.9+.9*shelf)*Math.pow(t,3.4))
      for(let i=0;i<count;i++){
        const th=i*tau/count,cs=Math.cos(th),sn=Math.sin(th)
        const a=n(ax+cs*2.2+.67*t,az+sn*2.2-.99*t)
        const b=n(ax+cs*4.9-t*.57+2,az+sn*4.9+.62*t+9)
        const f=n(ax+cs*11.6+t*1.72,az+sn*11.6+2*t)
        const k=n(ax+cs*7.1+3.7*t,az+sn*6.3-.99*t)
        const ribs=.61+.68*a+.34*(b-.46)+.24*(f-.5)+.11*(r()-.5)
        const out=1.-.11*Math.sin(slope*fall+.35*b)+.109*Math.sin(21*t+2.5*a)+.073*Math.sign(Math.cos(16*t+k*1.7))*b
        const u=span*ribs*out
        const px=x+cs*u+w*(lean*t+.109*Math.sin(t*3.7))*amp
        const pz=z+sn*u*aspect+w*(.059*Math.sin(4.1*t)+lean*t)
        let y=yTop-fall*h+w*(.31*(k-.5)+.15*(r()-.5))*Math.min(1.,t*4.4)
        if(lod<=1&&yTop>150) {
          const gravel=(n(px*.037,pz*.037)-.5)*17+(n(px*.011,pz*.011)-.52)*39
          y+=gravel*gravelScale*smooth(0,.17,t)
        }
        if(pad&&t<cutoff)y=lerp(yTop,y,smooth(.1,cutoff,t))
        p.push(px,y,pz)
        const lum=(.58+.77*a+.74*(f-.41))*(1.07-.44*t)
        c.push(lum*(.69+b*.43),lum,lum*(.89+f*.18))
        const idx=start+j*count+i
        const next=start+j*count+(i+1)%count
        if(j>0)ix.push(idx-count,next-count,idx,idx,next-count,next)
        if(j===0 && i>0 && i<count-1)ix.push(start,start+i+1,start+i)
        if(lod===0 && y>147 && t<.49 && x*x+z*z<26900000 && n(px*.07,pz*.07)>.735) {
          const plantR=rng(seed*97+i*149+level*23+j*3)
          plant(px,y-5,pz,18+32*plantR(),plantR,true)
        }
        if(y>18&&lod>=1&&t<.8 && !(pad&&t<cutoff+.03)){
          const favor=saturate((a*.5+f*.53+k*.35-.32)*1.7)
          const chance=(.19+.53*(1.-t)+.23*(t<.2))*favor*shrub
          if(r()<chance){
            let size=w*(.042+.095*r())*(lod===1?1.37:1)
            size=Math.min(size,62)
            const bush=r()<.68
            plant(px,y-size*.16,pz,size*(bush?.58:1.),r,bush)
            if(!bush&&r()>.43)plant(px+size*.195,y-size*.13,pz-size*.099,size*.41,r,true)
          }
        }
      }
    }
  }
  function finish(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3))
    g.setAttribute('color',new T.Float32BufferAttribute(c,3))
    g.setIndex(ix);g.computeVertexNormals()
    return {g,trees}
  }
  return {hill,plant,finish}
}
export function buildValley(scene,s,falls=waterfalls,landmark) {
  const {hill,plant,finish}=ridgeBuilder()
  const r=rng(63623)
  // x, z, summit, breadth, detail, pavilion
  const focus=[
    [-670,277,522,313,3,0],[-624,504,382,218,3,0],[-289,632,304,177,3,0],
    [677,93,434,325,3,0],[581,521,314,263,3,0],[322,701,362,216,3,1],
    [-876,715,511,386,2,0],[1046,423,491,216,3,1],
    [-407,-490,426,346,2,0],[683,-563,374,312,2,0],
    [1117,-301,403,296,3,1],[-1334,-870,574,443,2,0],
    [1230,126,447,264,2,0],[905,1115,276,266,3,0],
    [-706,1093,396,306,2,1],[-517,1303,309,185,2,0],
    [517,1493,464,304,2,0],[232,1881,456,251,2,0],
    [-417,2176,324,310,2,0],[-1280,1596,619,294,2,0],
  ]
  const towers=[]
  focus.forEach(([x,z,h,w,d,pad],i)=>{
    const seed=5901+i*173
    hill(x,z,h,w,seed,d,!!pad)
    if(pad)towers.push(V(x,h-6,z))
    for(let j=0;j<(d===3?4:2);j++){
      const a=tau*r(),b=w*(.29+.29*r())
      hill(x+b*Math.cos(a),z+b*Math.sin(a),h-w*(.08+.24*r()),w*(.37+.33*r()),seed+17+j,d-1,false,.86)
    }
    if(!pad&&d===3){
      for(let j=0;j<6;j++)plant(x+(r()-.5)*35,h-17,z+(r()-.5)*39,25+52*r(),r)
    }
  })
  // The camera ahead of the terrace sees the giant over several staggered ridges.
  hill(-80,2488,546,49,7992,3,false,.74)
  hill(-113,2518,524,56,7792,2)
  hill(98,2495,526,53,4193,3,false,.78)
  hill(-1085,1628,748,326,5423,3)
  hill(1222,1483,509,285,8513,3)
  hill(-741,1421,517,318,3415,2)
  hill(-832,-801,671,562,9172,2)
  hill(-423,-1214,308,374,9434,2)
  hill(528,-1422,301,363,9357,2)
  for(let ring=0;ring<4;ring++) {
    for(let j=0;j<24+ring*6;j++){
      const a=(j+r())*tau/(24+ring*6),dist=[2090,3410,5420,8070][ring]*(.85+.41*r())
      const x=Math.sin(a)*dist,z=Math.cos(a)*dist
      if(z>550&&Math.abs(x)<723&&ring===0)continue
      const height=(205+r()*r()*558+ring*92)*(ring===0 && x>0?.51:1.)
      const width=(210+451*r())*(1+.41*ring)
      hill(x,z,height,width,8001+ring*190+j,ring===0?2:ring===1?1:0,false,.77)
      if(ring>=1){
        const steps=ring===1?3:2
        for(let m=1;m<=steps;m++){
          const step=m/(steps+1)
          hill(x+Math.cos(a)*step*width*1.73,z-Math.sin(a)*step*width*1.17,height*(.7+.58*r())-83,width*(.53+.37*r()),16901+ring*121+j*4+m,0)
        }
      }
      if(ring<2)hill(x+width*.48,z+width*.3,height*(.64+.27*r()),width*.62,15501+ring*73+j,1,false,.6)
    }
  }
  for(const [x,y,z,h] of [[-88,541,2496,68],[-69,532,2501,53],[91,522,2513,55],[108,514,2509,53],[-257,288,653,85],[-276,295,652,87],[-303,288,658,72],[-686,512,288,86],[343,335,638,71],[349,297,703,78]]) {
    plant(x,y,z,h,r)
    for(let j=0;j<6;j++)plant(x+(r()-.5)*42,y-22,z+(r()-.5)*55,46+26*r(),r,true)
  }
  const {g,trees}=finish()
  for(const a of trees){
    if(a.z>2440 && a.z<2540 && Math.abs(a.x)<165 && a.h>51){a.stretch=.997;a.variant=0; a.tint=.52}
  }
  const rock=new T.Mesh(g,granite(s))
  rock.name='叠嶂'
  scene.add(rock)
  const bottom=new T.PlaneGeometry(28600,28600,48,48).rotateX(-Math.PI/2)
  const tint=new Float32Array(bottom.attributes.position.count*3).fill(1)
  bottom.setAttribute('color',new T.BufferAttribute(tint,3))
  bottom.translate(0,-368,0)
  const river=new T.Mesh(bottom,rock.material)
  river.name='谷底溪流'
  scene.add(river)
  pavilions(scene,s,towers,landmark)
  falls(scene,s,[[1085,401,-241,32,329,.74],[553,360,-384,28,339,1.38],[-441,429,440,26,374,.18],[332,311,754,21,314,-.54]])
  const canopy=forest(scene,s,trees)
  return {towers,rock,canopy,stats:{trees:trees.length,triangles:g.index.count/3}}
}
