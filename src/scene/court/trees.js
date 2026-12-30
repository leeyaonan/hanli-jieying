import * as T from 'three'
import {V,C,rng,tau} from '../math.js'
import {craft,patina} from './build.js'

// Needle fans are drawn in ramifying sprays. Each horizontal bough carries
// several differently oriented sprays. There is no view-facing tree at eye level.
let needles
function needleMaps() {
  if(needles)return needles
  const cv=document.createElement('canvas')
  cv.width=512;cv.height=256
  const c=cv.getContext('2d'),r=rng(43382)
  function streak(x,y,X,Y,w,shade){
    c.strokeStyle='rgb('+shade+','+shade+','+Math.floor(shade*.93)+')'
    c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.stroke()
  }
  const twig=(x,y,len,a,depth)=>{
    const X=x+Math.cos(a)*len,Y=y+Math.sin(a)*len
    const tint=94+Math.floor(r()*123)
    streak(x,y,X,Y,1.1+depth*1.25,77)
    const n=depth?4:16
    for(let k=0;k<n;k++){
      const u=.176+r()*.851,p=x+u*(X-x),q=y+u*(Y-y)
      if(depth){
        twig(p,q,len*(.32+r()*.38),a*.68-.43+(k%2?.8:-.8)*(.47+r()*.91),depth-1)
      }else{
        const l=7+r()*14
        const b=a*.41-.78+(r()-.5)*3.1
        streak(p,q,p+l*Math.cos(b),q+l*Math.sin(b),.67+r()*1.54,Math.floor(tint*(.65+r()*.54)))
      }
    }
  }
  for(let i=0;i<11;i++){
    const u=i/10
    twig(256+(u-.5)*55,234-r()*71,104+62*r(),-.282-u*2.53,2)
  }
  for(let k=0;k<4;k++){
    const side=k%2?1:-1
    for(let i=0;i<5;i++)
      twig(257+side*(98+44*r()),184+r()*24,54+55*r(),-1.4+1.02*side+(r()-.5)*.7,1)
  }
  // Drop alpha near the edge so lateral branches do not acquire a rectangle.
  c.globalCompositeOperation='destination-in'
  for(const [x,y] of [[512,0],[0,256]]){
    const g=c.createLinearGradient(0,0,x,y)
    g.addColorStop(0,'transparent');g.addColorStop(.157,'white')
    g.addColorStop(.837,'white');g.addColorStop(1,'transparent')
    c.fillStyle=g;c.fillRect(0,0,512,256)
  }
  needles=new T.CanvasTexture(cv)
  needles.anisotropy=2
  return needles
}
export function plants(parent,s,seed){
  const r=rng(seed)
  const frames=craft(parent,'松干与虬枝'),outcrop=craft(parent,'山石和青苔')
  const uvs=[],pos=[],colors=[],normals=[],indices=[]
  function tuft(x,y,z,size,h,tint,a,lean){
    const u=V(Math.cos(a),0,Math.sin(a)),v=V(-Math.sin(a)*lean,1,Math.cos(a)*lean).normalize()
    const nx=V().crossVectors(u,v).normalize()
    const base=pos.length/3
    const coeff=1.16+r()*.32
    for(let i=0;i<4;i++){
      const dx=(i&1)-.5,dy=(i>>1)-.15
      const point=V(x,y,z).addScaledVector(u,dx*size).addScaledVector(v,dy*h)
      pos.push(point.x,point.y,point.z)
      uvs.push(i&1,i>>1)
      const n=nx.clone().multiplyScalar(.53).addScaledVector(u,dx*.6)
      n.y+=nx.y<0?-.65:.65
      n.normalize()
      normals.push(n.x,n.y,n.z)
      const scale=coeff*(dy+.57)
      colors.push(tint.r*scale,tint.g*scale,tint.b*scale)
    }
    indices.push(base,base+1,base+2,base+2,base+1,base+3)
  }
  function spray(x,y,z,radius,n=7,pine=false){
    const tint=pine?C(0x507044).lerp(C(0x7b8544),r()*.42):C(0x4f7f3f).lerp(C(0x807d23),r())
    tint.multiplyScalar(.63+.61*r())
    for(let i=0;i<n;i++){
      const a=(i+r()*.48)*tau/n,len=(.14+r()*.4)*radius*(pine?.49:1)
      const tx=x+len*Math.cos(a),tz=z+len*Math.sin(a),ty=y+radius*(.16-.27*r())*(pine?.64:1)
      if(pine)frames.link(V(x,y,z),V(tx,ty+radius*.07,tz),.012*radius,0x4b3a2c,4)
      tuft(tx,ty,tz,
        radius*(1.27+.68*r()),radius*(pine?.46+.387*r():.71+.43*r()),tint,a+tau*.25,(.11+r()*1.305)*(pine?1.1:1))
    }
  }
  function pine(x,y,z,h,direction=0,lean=.24){
    const colour=C(0x473729).lerp(C(0x726355),r()*.74)
    const levels=h<4?6:9
    const head=V(x,y,z),trunk=[head.clone()]
    const a0=tau*r()
    const scale=h*(.016+r()*.013)
    for(let i=1;i<=levels;i++){
      const u=i/levels
      const d=lean*h*(.56*u+.44*u*u)
      const foot=head.clone()
      head.set(x+d*Math.sin(direction)+h*.037*Math.sin(u*10.4+a0),y+u*h,z+d*Math.cos(direction)+h*.034*Math.sin(u*9.2-a0))
      const radius=scale*(1.19-.93*u)
      frames.link(foot,head,radius*1.12,colour,7)
      trunk.push(head.clone())
      if(i<2||i===2&&r()>.48)continue
      for(let k=0;k<2;k++){
        const a=a0+i*2.27+k*2.97+.25*r()
        const l=h*(.183+.225*r())*(1.22-.793*u)
        const side=V(Math.sin(a),0,Math.cos(a))
        const elbow=head.clone().addScaledVector(side,l*.61)
        elbow.y+=l*(.43*r()-.25)
        const five=head.clone().addScaledVector(side,l*.946)
        five.y+=l*(.16+.29*r())
        frames.link(head,elbow,radius*.53,colour,6)
        frames.link(elbow,five,radius*.346,colour,6)
        for(let j=0;j<3;j++){
          const flip=j%2?1:-1
          const top=elbow.clone().lerp(five,j*.35+.29)
          top.x+=Math.cos(a)*flip*l*.23
          top.z-=Math.sin(a)*flip*l*.21
          top.y+=l*(.03+r()*.21)
          frames.link(elbow,top,radius*.187,colour,4)
          spray(top.x,top.y,top.z,h*(.077+r()*.094)*(1.13-.37*u),4,true)
        }
      }
    }
    frames.arc(trunk,scale*.34,colour,levels*2,7)
    spray(head.x,head.y,head.z,h*.168,11,true)
  }
  function rock(x,y,z,w,h,d,shade=0x6d6554,density=0){
    const geom=new T.DodecahedronGeometry(1,density+(h>2.4?1:0))
    const a=geom.attributes.position
    for(let i=0;i<a.count;i++){
      const u=a.getX(i),v=a.getY(i),m=a.getZ(i)
      const length=1+.176*Math.sin(u*3.71+v*2.11+m*4.63+z)+.088*Math.cos(u*9.1-m*8.53+v*7.35)
      a.setXYZ(i,u*length+.147*v,Math.min(v*length,.84+.07*u),m*length)
    }
    geom.computeVertexNormals()
    // Mix a rounded volume normal with the fractured face normals. Keep the
    // strong discontinuities at flake tips without faceting the entire cliff.
    const norm=geom.attributes.normal
    const normal=V(),radial=V()
    for(let i=0;i<a.count;i++){
      radial.fromBufferAttribute(a,i).normalize()
      normal.fromBufferAttribute(norm,i).lerp(radial,.716).normalize()
      norm.setXYZ(i,normal.x,normal.y,normal.z)
    }
    outcrop.place(geom,C(shade).multiplyScalar(.731+.55*r()),V(x,y,z),V(w,h,d),new T.Quaternion().setFromEuler(new T.Euler(.23*r(),.54*(r()-.5),.28*(r()-.5))))
    geom.dispose()
  }
  function finish(){
    frames.bake(patina(s,0,.912))
    const face=patina(s,.021,.91)
    const baseShader=face.onBeforeCompile
    face.onBeforeCompile=sh=>{
      baseShader(sh)
      sh.fragmentShader=sh.fragmentShader.replace('#include <roughnessmap_fragment>',`
        float bed=f3(vLoc*vec3(1.26,.52,1.38)+glaze*.561);
        float fold=f3(vLoc*vec3(3.61,1.81,3.98)+bed*.92);
        float groove=smoothstep(.013,.109,abs(fold-.456+crack*.14));
        float lichens=smoothstep(.4,.611,.32*glaze+.24*crack+.347*bed+.246*fold+.103*spot-.1);
        float mottled=.24+.764*spot+.86*splash;
        vec3 basalt=diffuseColor.rgb*(.272+1.259*bed)*(.367+.866*groove)*mottled;
        vec3 green=mix(vec3(.014,.049,.019),vec3(.147,.204,.061),spot*.69+.24*crack);
        diffuseColor.rgb=mix(basalt,green*mottled*(.28+.67*groove)*(.9-.51*uWeather),lichens);
        #include <roughnessmap_fragment>`).replace('#include <opaque_fragment>',`
        float softSky=smoothstep(19.,79.,length(vViewPosition))*uWeather;
        vec3 slant=normal*mat3(viewMatrix);
        vec3 hazeLight=vec3(.007,.013,.016)+vec3(.053,.066,.058)*diffuseColor.rgb;
        outgoingLight+=softSky*hazeLight*(.31+.44*bed+.33*spot+.19*slant.y);
        #include <opaque_fragment>`)
    }
    face.customProgramCacheKey=()=> 'court.moss'
    outcrop.bake(face)
    const g=new T.BufferGeometry()
    for(const [n,attr,size] of [['position',pos,3],['normal',normals,3],['uv',uvs,2],['color',colors,3]])
      g.setAttribute(n,new T.Float32BufferAttribute(attr,size))
    g.setIndex(indices)
    const setup={side:T.DoubleSide,map:needleMaps(),alphaTest:.207}
    const mat=new T.MeshStandardMaterial({...setup,roughness:.87,vertexColors:true})
    const depth=new T.MeshDepthMaterial({...setup,depthPacking:T.RGBADepthPacking})
    for(const m of [mat,depth]){
      m.onBeforeCompile=shader=>{
        Object.assign(shader.uniforms,s,{uClock:s.uFlowTime})
        shader.vertexShader='uniform float uClock,uWind;\n'+shader.vertexShader
          .replace('#include <begin_vertex>',`#include <begin_vertex>
            float wind=sin(1.71*uClock+position.x*.64+position.z*.51)+.46*sin(uClock*2.62+position.y*1.7);
            transformed.x+=uv.y*uWind*wind*.0231;`)
        if(m===mat)shader.fragmentShader='uniform float uWeather,uPointGlow;uniform vec3 uFlashColor;\n'+shader.fragmentShader
          .replace('#include <map_fragment>',`#include <map_fragment>
            diffuseColor.rgb*=mix(vec3(1.16,1.19,.96),vec3(.49,.54,.492),uWeather);`)
          .replace('#include <opaque_fragment>',`outgoingLight+=diffuseColor.rgb*(.083+.076*normal.y+uPointGlow*.36*uFlashColor);\n#include <opaque_fragment>`)
      }
    }
    const leaves=new T.Mesh(g,mat)
    leaves.name='迎风松针'
    leaves.castShadow=true;leaves.receiveShadow=true
    leaves.customDepthMaterial=depth
    parent.add(leaves)
  }
  return {rock,spray,pine,finish}
}
