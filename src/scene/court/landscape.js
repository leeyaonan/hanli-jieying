import * as T from 'three'
import {sprayFoam} from './spray.js'
import {plants} from './trees.js'
import {rng,V,tau,U} from '../math.js'
import noise from '../../shaders/noise.glsl?raw'

function pond(pool,s,entrance){
  const mat=pool.material
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,s,{uPool:U(entrance?1:0),uClock:entrance?s.uFlowTime:s.uClock})
    shader.vertexShader='varying vec2 vPool;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vPool=position.xz;')
    shader.fragmentShader=noise+'\nvarying vec2 vPool;uniform float uWeather,uClock,uPool,uPointGlow;uniform vec3 uFlashColor;\n'+shader.fragmentShader
      .replace('#include <normal_fragment_maps>',`
        float cf=length(vPool-vec2(.88,5.63));
        float surge=(1.-uPool)*exp(-cf*.52);
        vec2 flow=vPool+vec2(-.066,.037)*uClock;
        float roll=f2(flow*1.17)*.3+.53*sin(cf*21.-10.1*uClock)*surge;
        vec2 ripples=n3(flow*7.1+roll+vec2(0.,uClock*.74)).rg-.5;
        ripples+=n3(vPool*2.5+roll+vec2(uClock*.436,0.)).br-.5;
        ripples=vec2(ripples.x+roll,ripples.y+roll);
        vec3 wN=normalize(vec3(ripples.x*(.096+.273*surge),1.,ripples.y*(.082+.231*surge)));
        normal=mat3(viewMatrix)*wN;
        float n=f2(1.36*vPool+.123*ripples);
        diffuseColor.rgb=mix(vec3(.014,.057,.052),vec3(.054,.144,.162),n)*(1.-uWeather*.73);
        #include <normal_fragment_maps>`)
      .replace('#include <opaque_fragment>',`
        vec3 reflectDir=reflect(-normalize(vViewPosition),normal)*mat3(viewMatrix);
        float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float fern=smoothstep(.37,.68,f2(reflectDir.xz*4.4+vPool*.106));
        vec3 canopy=mix(vec3(.028,.079,.031),vec3(.444,.617,.764),fern);
        outgoingLight+=canopy*(.095+grazing*.74)*(1.-.851*uWeather);
        outgoingLight+=uFlashColor*uPointGlow*(.11+grazing)*fern;
        outgoingLight+=vec3(.29,.413,.429)*smoothstep(.118,.413,surge*(.5*n+ripples.x*.23+.41));
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'court.pool'
}

function waterfall(area,s) {
  // #16302, behind the back row. The source is tucked into the green wall.
  // The upper ledge is lower than the descending route.
  const geo=new T.PlaneGeometry(1,1,12,32)
  const mat=new T.ShaderMaterial({
    uniforms:s,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true,
    vertexShader:`
      varying vec2 vUv;
      varying float vScale;
      void main(){
        vec3 a=position;
        float t=1.-uv.y;
        a.z-=sqrt(t)*1.96;
        a.z+=3.98*exp(-31.*t);
        a.y+=(.017*sin(uv.x*7.84+modelMatrix[0].x)+.009*cos(uv.x*21.682))*exp(-7.5*t);
        a.x*=1.+t*.19;
        vScale=length(modelMatrix[0].xyz);
        vUv=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(a,1.);
      }`,
    fragmentShader:noise+`
      uniform float uClock,uWeather,uPointGlow;
      uniform vec3 uFlashColor;
      varying vec2 vUv;
      varying float vScale;
      void main(){
        float x=(vUv.x-.5)*vScale;
        float fall=sqrt(1.-vUv.y)*6.54-uClock*4.56;
        vec2 spray=vec2(4.2*x,fall);
        float ribs=sn(spray*vec2(2.31,1.14)+.36*sn(spray));
        float thread=sn(vec2(x*33.4,fall*1.661));
        float stream=sn(vec2(2.04*x,fall*.45))*.442+.24*sn(spray*.47)+ribs*.31+.136*thread;
        float strip=sn(vec2(x*11.7,fall*1.27));
        float dust=smoothstep(.62,.98,1.-vUv.y);
        float rim=1.-smoothstep(.33,.51,abs(vUv.x-.5)+.142*(ribs-.5));
        float m=smoothstep(.23,.74,stream);
        vec3 c=mix(vec3(.192,.341,.349),vec3(1.261,1.22,1.07),m*.718+.27*strip);
        c*=mix(vec3(.83,.91,1.),vec3(.194,.228,.226),uWeather);
        c+=uFlashColor*uPointGlow*(.061+.19*m);
        c*=(.58+.31*strip+.33*thread);
        float a=clamp(rim*(.121+.675*m+.43*dust)*smoothstep(.0,.126,vUv.y),0.,1.);
        a*=1.-smoothstep(.96,.999,vUv.y);
        a*=.62+.39*sn(vec2(x*3.47,uClock*.61));
        gl_FragColor=vec4(c,a);
      }`
  })
  for(const [x,z,w,h] of [[.5,7.77,3.39,8.17],[2.46,8.68,1.33,6.04],[-1.61,8.19,1.29,7.61]]){
    const obj=new T.Mesh(geo,mat)
    obj.position.set(x,h*.5-.62,z)
    obj.scale.set(w,h,1)
    obj.name='台后飞泉';obj.renderOrder=4
    area.add(obj)
  }
}

export function placeGarden(site,s,start){
  const {area,pool}=site
  const r=rng(start?5421:8943)
  const trees=plants(area,s,start?13545:23521)
  const {spray,finish}=trees
  const blocks=site.blocks=[]
  function barrier(x,z,radius) {
    if(!start&&Math.hypot(x,z)<=23+radius)blocks.push({x,z,radius})
  }
  function pine(x,y,z,h,...args) {
    if(y>-.8)barrier(x,z,.069*h)
    trees.pine(x,y,z,h,...args)
  }
  function rock(x,y,z,w,h,d,...args) {
    if(y+.9*h>.18)barrier(x,z,Math.max(w,d)*1.03)
    trees.rock(x,y,z,w,h,d,...args)
  }
  pond(pool,s,start)
  if(!start){
    waterfall(area,s)
    sprayFoam(area,s)
    rock(.47,-1.3,10.57,4.51,10.74,2.471,0x574734,2)
    rock(-1.,-2.25,9.,3.26,9.35,2.544,0x423e31,2)
    for(let j=0;j<28;j++){
      const x=(j+.34*r()-14)*1.57,z=10.68+Math.abs(x)*.13+1.33*r()
      const h=7.71+6.33*r()+Math.abs(x)*.34
      const notch=.91+.097*Math.sin(x*1.16+.38)+.079*Math.sin(x*.63)
      rock(x,-1.3,z+2.14,2.84,h*notch,3.61,0x544c3a,1)
      rock(x,-2.,z,2.34,h*.63,2.612,0x474132,1)
      if(Math.abs(x)>4.7)rock(x,-1.1,z-2.16,2.4,h*.579,3.53,0x444034,1)
      for(let k=0;k<11;k++){
        const y=(.236+r()*.73)*h-1.26
        const z0=z-2.92+(y/h)*3.34-(Math.abs(x)>4.7?1.65:.0)
        if(Math.abs(x)<2.7&&y<7.49)continue
        spray(x+1.43*(r()-.5),y,z0,.61+1.981*r(),6)
      }
    }
    for(let i=0;i<9;i++){
      const x=(i-4)*.965
      const side=Math.abs(x-.4)
      rock(x,7.32+.09*side,9.36-.26*side,.679+r()*.574,.36+r()*.63,1.76,0x75665b,1)
      if(side>1.46)spray(x,7.32+.19*side,8.21-.32*side,.63+r()*.87)
    }
    for(const sign of [-1,1]){
      for(let i=0;i<40;i++){
        const x=sign*(5.18+r()*13.),z=6.66+Math.abs(x)*.167
        rock(x,-.44,z,.65+2.*r(),.91+1.93*r(),.72+r(),0x645840)
        spray(x,.41+.93*r(),z-.54,.624+1.82*r(),8)
      }
      for(let i=0;i<15;i++){
        const x=sign*(2.86+r()*5.34),z=4.28+.65*r()+3.*r()
        rock(x,-.124,z,1.43*r(),.62+2.06*r(),.82+1.7*r(),0x635943,1)
        spray(x,.29+r()*.969,z-.67,.671+.85*r())
        if(i%3===0)spray(x*.85,.091,z-1.13,.64)
      }
      for(let i=0;i<6;i++){
        const x=sign*(8.1+2.76*i+.75*r()),z=8.+3.*r(),h=5.91+6.62*r()
        pine(x,.3,z,h,r()*tau,.317)
      }
      for(let i=0;i<3;i++){
        const x=sign*(17.3+i*1.87),z=-8.6+i*2.1
        pine(x,-.69,z,5.9+3.24*r(),-1.27*sign,.291)
        for(let k=0;k<11;k++){
          const tx=x+1.49*(r()-.5),tz=z+4*(r()-.5)
          rock(tx,-.161,tz,.543+r(),.65+r(),.616+r(),0x5e5646)
          spray(tx,.523,tz,.66+r()*1.37)
        }
      }
      for(let i=0;i<6;i++){
        const a=.247+i*.144+r()*.126
        const d=23.49+1.52*r()
        const x=sign*Math.sin(a)*d,z=-Math.cos(a)*d
        const y=-4.1-r()*.931
        rock(x,-5.87,z,2.471,3.739,2.68,0x443e2c,1)
        if(i%2===1)pine(x,y,z,4.98+r()*2.46,sign*-1.37,.421)
        spray(x,y+2.32,z,1.83+1.44*r())
      }
    }
    // Far ledges where the trunks continue down the cliff.
    for(const [x,y,z,h,a] of [[-7.83,-8.51,-38,10.23,-2.09],[11.4,-9.41,-34.86,12.01,1.71],[-13.42,-7.5,-32,9.31,.74]]){
      rock(x,-21.3,z,5.6,18.75,5.31,0x5d503e,1);pine(x,y,z,h,a,.34)
      for(let i=0;i<7;i++)spray(x+3.5*(r()-.5),y+2.*r(),z+r()*3.57,1.7+2.02*r())
    }
    // Behind the falls, slope down toward the flight corridor.
    // The foot of the outcrop interlocks with the large valley ridges.
    for(let i=0;i<37;i++){
      const x=1.37*(i-18)+r()*1.4
      const z=14.8+2.5*r()+Math.abs(x)*.13
      const h=6.5+3.19*r()+Math.abs(x)*.23+2.34*Math.sin(x*.61)
      const w=1.96+2.14*r()
      rock(x,-6.21,z,w,h+5.23,4.3+r()*1.81,0x635444,1)
      rock(x-.16,-7.11,z+3.59,w*1.21,h*.73+4.46,4.73,0x716450)
      for(let j=0;j<7;j++){
        const py=h*(.194+.594*r())-1.37
        const pz=z+5.91+1.81*r()-py*.364
        spray(x+1.43*(r()-.5),py,pz,.73+2.33*r(),6)
      }
      if(i%4===2&&Math.abs(x)>5.13)pine(x,h*.29,z+4.28,3.94+6.8*r(),r()*tau,.41)
    }
  }else{
    for(let i=0;i<104;i++){
      const a=tau*(i+r()*.47)/104
      const d=8.77+r()*3.52
      const x=d*Math.sin(a),z=d*Math.cos(a)
      if(Math.abs(z)<3.46&&x>0)continue
      rock(x,-.206,z,1.23,.32+1.36*r(),1.27,0x655a4a,1)
      spray(x,.433,z,.64+1.21*r(),6)
    }
    for(let i=0;i<15;i++){
      const a=tau*.25+(i-9)*.043
      const d=40.7+r()*2.
      const x=d*Math.sin(a),z=d*Math.cos(a)
      rock(x,-1.93,z,2.16,1.76+r()*.33,2.44,0x605642)
      spray(x,-.37,z,1.21+r()*.62)
      if(i%4===1)pine(x,-2.,z,1.94+r()*1.8,r()*tau,.25)
    }
    for(let i=0;i<36;i++){
      const a=tau*(i+r())/36,d=39.6+10.*r()
      const x=d*Math.sin(a),z=d*Math.cos(a)
      if(x>0&&Math.abs(z+4.2)<12.25)continue
      pine(x,-.73,z,4.4+r()*8.93,tau*r(),.32)
      for(let k=0;k<7;k++){
        const tx=x+4.86*(r()-.5),tz=z+3.74*(r()-.5)
        rock(tx,-.464,tz,1.4+r(),.82+1.33*r(),1.3+.85*r(),0x554e40)
        spray(tx,.26,tz,1.+r()*2.46)
      }
    }
  }
  finish()
}
