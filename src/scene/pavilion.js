import * as T from 'three'
import {V,C,tau,rng} from './math.js'
import noise from '../shaders/noise.glsl?raw'
// Tiled four-sided hip roofs, upswept corners, layered verandas. Baked to
// one vertex-colour draw for the distant pavilions, with real parallax.
export function pavilions(scene,s,towers,landmark) {
  const pos=[],colour=[]
  let origin,scale,cs,sn
  function vert(point,c) {
    const [x,y,z]=point
    pos.push(origin.x+scale*(x*cs-z*sn),origin.y+scale*y,origin.z+scale*(x*sn+z*cs))
    colour.push(c.r,c.g,c.b)
  }
  function quad(a,b,c,d,tint){
    const col=C(tint)
    vert(a,col);vert(b,col);vert(c,col);vert(a,col);vert(c,col);vert(d,col)
  }
  function pillar(x,z,w,y,h,c){
    const q=w*.5
    for(let i=0;i<4;i++){
      const v=i=>[x+q*(i===0||i===3?-1:1),y,z+q*(i<2?-1:1)]
      const a=v(i),b=v((i+1)%4)
      quad(b,a,[a[0],y+h,a[2]],[b[0],y+h,b[2]],c)
    }
    quad([x-q,y+h,z-q],[x-q,y+h,z+q],[x+q,y+h,z+q],[x+q,y+h,z-q],c)
  }
  function roof(height,breadth,cap){
    for(let side=0;side<4;side++) {
      const yaw=side*tau/4,co=Math.cos(yaw),si=Math.sin(yaw)
      function point(k,u,raise=0){
        const w=breadth*(1.-u*(cap?.976:.69))
        const x=(k*2.-1.)*w,z=-w
        const curl=Math.pow(Math.abs(k*2.-1.),3.7)
        const y=height+(cap?.76:.51)*breadth*(u*.43+.57*u*u)+.19*breadth*curl*(1-u)**3+raise
        return [x*co-z*si,y,z*co+x*si]
      }
      for(let i=0;i<10;i++) {
        const a=i/10,b=(i+1)/10
        quad(point(a,0,-.54),point(b,0,-.54),point(b,0,.1),point(a,0,.1),0x9b6a34)
        for(let j=0;j<5;j++){
          const x=j/5,y=(j+1)/5
          quad(point(a,x),point(a,y),point(b,y),point(b,x),i===0||i===9?0x43443a:0x293b3d)
        }
        if(i===0) {
          const c=point(0,0)
          pillar(c[0],c[2],.275,c[1]-.28,1.11,0xb19351)
        }
      }
    }
  }
  const r=rng(1139)
  towers.forEach((base,j)=>{
    origin=base;scale=[3.9,6.9,3.48,3.04][j%4]
    const a=r()*Math.PI;cs=Math.cos(a);sn=Math.sin(a)
    if(j===0&&landmark){landmark(scene,s,base);return}
    pillar(0,0,13,-6,6.69,0x826f57)
    const n=j%3===0?3:2
    for(let i=0;i<n;i++){
      const w=7.4-i*1.21,level=i*6.54
      pillar(0,0,w*1.68,level,.72,0x715338)
      pillar(0,0,w*.822,level+.62,5.31,0x442421)
      pillar(0,0,w*.85,level+2.02,1.94,0xaa7c4b)
      pillar(0,0,w*1.6,level+1.57,.22,0xa0572e)
      for(const sign of [-1,1]){
        for(let m=-2;m<=2;m++){
          const x=w*.72*sign,z=w*.36*m
          pillar(x,z,.37,level+.69,4.14,0x6c3520)
          if(Math.abs(m)!==2)pillar(z,x,.37,level+.69,4.14,0x622f19)
        }
      }
      roof(level+4.45,w*1.21,i===n-1)
      if(i===n-1)pillar(0,0,.44,level+4.9,w*.954+2.71,0xcfa05d)
    }
  })
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colour,3))
  geometry.computeVertexNormals()
  const p=new T.Mesh(geometry,new T.MeshStandardMaterial({vertexColors:true,roughness:.67,metalness:.12,side:T.DoubleSide}))
  p.name='峰头重檐'
  scene.add(p)
  return p
}
export function waterfalls(scene,s,anchors){
  const geo=new T.PlaneGeometry(1,1,3,28)
  const mat=new T.ShaderMaterial({
    uniforms:s,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,
    vertexShader:`
    varying vec2 vUv;
    void main(){
      vec3 v=position;
      v.z+=.22*sqrt(1.-uv.y);
      v.x*=.9+.37*(1.-uv.y);
      vUv=uv;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
    }`,
    fragmentShader:noise+`
    varying vec2 vUv;
    uniform float uClock,uWeather,uPointGlow;
    void main(){
      vec2 uv=vUv;
      float foam=sn(vec2(uv.x*7.4,uv.y*5.7+uClock*1.82));
      float streak=sn(vec2(uv.x*36.,uv.y*13.4+uClock*5.34));
      float width=1.-smoothstep(.05,.49,abs(uv.x-.5)+(foam-.5)*.21);
      float top=1.-smoothstep(.983,1.,uv.y);
      float glow=(.5+.43*foam+.37*streak)*(.82+.31*uv.y);
      vec3 cool=mix(vec3(.61,.804,.853),vec3(.042,.22,.257),uWeather)+vec3(.068,.51,.52)*uPointGlow;
      gl_FragColor=vec4(cool*glow,top*width*smoothstep(.0,.639,uv.y)*glow);
    }`
  })
  for(const [x,y,z,width,h,yaw] of anchors) {
    const falls=new T.Mesh(geo,mat)
    falls.position.set(x,y-h/2,z)
    falls.scale.set(width,h,h)
    falls.rotation.y=yaw
    falls.name='云瀑'
    falls.renderOrder=7
    scene.add(falls)
  }
}
