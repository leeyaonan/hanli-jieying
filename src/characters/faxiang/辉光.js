import {drifts} from './星流.js'
import {discharge} from './惊弦.js'
import {flung} from './破空.js'
import {streamers} from './流华.js'
import {cloudlight} from './霞光.js'
import {tide} from './掌风.js'
import {rollingCloud} from './冲面.js'
import {afterglow} from './眼尾.js'
import {depthPair} from './透层.js'
import {locks as brushed} from './长发.js'
import {roots} from './云根.js'
import {currents} from './近气.js'
import {crown} from './发际.js'
import {mist} from './灵体.js'
import {release} from './聚散.js'
import {backSilk} from './风裳.js'
import {luminousDust} from './星尘.js'
import {coronas} from './轮光.js'
const dustV=mist+`
attribute vec4 seed;
varying float flare;
varying vec3 tone;
uniform float uH;
void main(){
 vec3 p=position;float a=seed.x,t=fract(a+uT*(.067+.105*seed.w));
 float yaw=seed.y*6.28;
 float h=p.y;
 p.x+=.04*sin(yaw+uT*.9)-.16*t*t*uWind;
 p.y+=.22*(t-.42);
 p.z+=.039*cos(uT*.8+yaw);
 p+=uBreak*t*vec3(sin(yaw),.53+seed.y,cos(yaw));
 vec4 mv=modelViewMatrix*vec4(p,1.);
 float size=seed.z;
 float dist=-mv.z/length(modelMatrix[0].xyz);
 float diam=.000736*uH*projectionMatrix[1][1]/max(.018,dist)*(.54+size*size*2.3);
 gl_PointSize=clamp(diam,1.9,uH*.02);
 gl_Position=projectionMatrix*mv;
 float fade=smoothstep(.03,.165,dist);
 flare=fade*min(1.,diam*diam*.34)*uPower*uSpirit*sq(sin(3.14159*t))*(.039+1.21*pow(size,9.));
 tone=mix(vec3(.26,.94,.83),vec3(1.,.64,.18),smoothstep(.63,.91,seed.y+.24*uWarm));
 tone=mix(tone,vec3(1.,.166,.655),smoothstep(.78,.94,seed.y)*(1.-uWarm)*.92);
}`
const dustF=`
varying float flare;varying vec3 tone;
void main(){
 vec2 p=(gl_PointCoord-.5)*2.;float r=dot(p,p);
 gl_FragColor=vec4(tone*flare*(exp(-r*8.)+.13*exp(-r*3.)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function atmosphere({T,root,common,meshes,random,trail,config}){
 const group=new T.Group();root.add(group);group.name='近气 · 背光 · 离体'
 const make=(geo,v,f,order,pts=false)=>{
  const mat=new T.ShaderMaterial({uniforms:common,transparent:true,side:T.DoubleSide,forceSinglePass:true,depthTest:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader:v,fragmentShader:f})
  const m=pts?new T.Points(geo,mat):new T.Mesh(geo,mat);m.renderOrder=order;m.frustumCulled=false;group.add(m);return m
 }
 const lightField=depthPair({T,make,common})
 const rush=rollingCloud({T,lightField,common,make})
 const eyeFlow=afterglow({T,common,make})
 const burst=release({T,lightField,common,make,random})
 const robe=backSilk({T,common,make})
 const sunset=cloudlight({T,lightField,make})
 const light=coronas({T,lightField,random,common,make})
 const cast=flung({T,make,common,random})
 const geo=new T.BufferGeometry(),pos=[],seed=[],rnd=random(19148)
 for(let i=0;i<3032;i++){
  const ang=rnd()*Math.PI*2,y=rnd(),r=(.083+.24*rnd()**1.52)*(.7+.44*Math.sin(y*9.6))
  pos.push(Math.sin(ang)*r+.04,1.19*Math.pow(y,.7)-.075,Math.cos(ang)*r-.013)
  seed.push(rnd(),rnd(),rnd(),rnd())
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('seed',new T.Float32BufferAttribute(seed,4))
 common.uH={value:720}
 const motes=luminousDust({T,config,trail,make,common,random})
 const pathDust=drifts({T,config,trail,make,common,random})
 const bolts=discharge({T,make,common,config,trail,random})
 const flares=streamers({T,make,common,config,trail,random})
 const mist0=currents({T,common,make,random,trail,config})
 const palm=tide({T,make,common,trail,config,random})
 const locks=crown({T,common,make,random,meshes})
 const long=brushed({T,make,meshes,common,random})
 const lower=roots({T,lightField,make,common})
 const dust=make(geo,dustV,dustF,44,true)
 dust.onBeforeRender=(renderer)=>{common.uH.value=renderer.getRenderTarget()?.height||renderer.domElement.height}
 return {
  update(a,opts,{skull,chest,pelvis,focus,source,clock,t}){
   group.visible=!opts.original&&a.power>.00001
   group.position.y=a.rise
   eyeFlow(a,skull)
   palm(a,opts,t)
   rush(a,opts,{focus,skull},t)
   sunset(a,opts,{source},t)
   light(a,opts,{source,focus,skull,chest})
   robe(a,opts,{source,focus,skull,chest})
   burst(a,opts,{source,focus,skull,chest},t)
   lower(a,opts,pelvis);cast(a,opts,t);bolts(a,opts,t)
   dust.visible=opts.dust
   pathDust(a,opts,t)
   flares(a,opts);motes.update(a,opts);locks(a,opts);long(a);mist0(a,opts)
  },
  dispose(){
   motes.dispose()
   for(const o of group.children){o.geometry.dispose();o.material.dispose()}
   group.removeFromParent()
  }
 }
}
