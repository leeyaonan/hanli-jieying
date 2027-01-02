import {mist} from './灵体.js'
// 两端从外眦上缘生出，绕过眼窝向颞侧变细。随 Head 旋转，眼球和睑缘仍使用首面深度。
const vert=mist+`
attribute vec4 lane;
varying vec3 tone;
varying float flowEnergy;
void main(){
 float u=position.x,h=position.y,side=position.z;
 float id=lane.x,k=lane.y,rad=lane.z,salt=lane.w;
 float burn=sat(.78*uEye+.17+uOpen*.05);
 float keep=1.-uOpen;
 float edge=.47+.31*burn+.18*keep;
 float outer=smoothstep(18.054,18.147,uNow)*(1.-smoothstep(18.52,19.57,uNow));
 float gazeBeat=smoothstep(24.76,25.82,uNow)*(1.-smoothstep(26.6,27.263,uNow));
 float stretch=.52+.48*burn+.13*keep+.23*outer+.22*gazeBeat;
 float v=u*k*stretch;
 float t=uT*(1.45+salt*.51)+salt*9.4+.32*side;
 float wave=.59*sin(9.*u-.86*t+1.7*id)+.29*sin(15.*u+.69*t+salt);
 float axis=sat(id*.5);
 float x=.0219+v*.0233;
 float y=.92127+.00217*v+.00171*sin(4.7*v+.08);
 y+=.0017*(.3+.7*v)*wave+.0019*(id-1.26)*smoothstep(.0,.42,v);
 float z=.07588-.0091*v-.0061*v*v+.00128*wave+.00121*outer;
 float width=rad*(.37+.86*sin(u*3.14159))*(.59+.51*burn+.56*outer+.46*gazeBeat);
 vec3 p=vec3(x*side,y+h*width,z+h*width*.25);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 float fade=smoothstep(0.,.145,u)*(1.-smoothstep(.26,1.,u));
 float charge=pow(max(0.,.5+.5*cos(6.283*(2.7*u-uT*.97+salt))),3.);
 flowEnergy=smoothstep(.42,.83,uBirth)*(1.-smoothstep(.17,.54,uBreak))*fade*edge*sq(1.-abs(h))*(.74+.65*charge)*uSpirit*(.346+.44*keep+.591*uEye);
 tone=mix(vec3(.168,.965,.764),vec3(.25,.649,1.),sat(.76*axis+.35*uShock+.32*uWarm));
 tone=mix(tone,vec3(.71,1.,.92),charge*.44);
 float flash=smoothstep(18.087,18.18,uNow)*(1.-smoothstep(18.36,18.93,uNow));
 tone=mix(tone,vec3(.031,.613,1.731),flash*.86);
 float strand=.68+.32*sin(32.*u-.73*t+salt*12.7);
 flowEnergy*=(1.07+flash*.13+.391*uWarm+.38*gazeBeat)*(.39+.79*strand);
 flowEnergy*=(.66+.28*charge)*(.76+.22*outer+.16*gazeBeat);
 tone=mix(tone,vec3(.177,1.26,1.14),.66*gazeBeat);
}`
const frag=`
varying vec3 tone;
varying float flowEnergy;
void main(){
 gl_FragColor=vec4(tone*flowEnergy,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function afterglow({T,common,make}){
 const geo=new T.BufferGeometry(),pos=[],lane=[],ix=[]
 for(const side of [-1,1]){
  for(const [i,k,r,s] of [[0,1,.00089,.19],[1,.74,.00056,.33],[2,.83,.00049,.83],[1.38,.98,.00118,.67]]){
   const stride=5,n=34
   for(let j=0;j<=n;j++){
    for(let l=0;l<stride;l++){
     const base=pos.length/3
     pos.push(j/n,l*.5-1,side)
     lane.push(i,k,r,s)
     if(j<n&&l<4)ix.push(base,base+1,base+stride,base+1,base+stride+1,base+stride)
    }
   }
  }
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('lane',new T.Float32BufferAttribute(lane,4));geo.setIndex(ix)
 const stream=make(geo,vert,frag,45)
 stream.name='左右眦余光'
 stream.matrixAutoUpdate=false
 return function(a,skull){
  stream.visible=a.birth>.42&&a.breakup<.54
  stream.matrix.copy(skull);stream.matrixWorldNeedsUpdate=true
 }
}
