import * as T from 'three'
import {C,V,tau} from '../math.js'
import noise from '../../shaders/noise.glsl?raw'

// Local-coordinate static batching. All profiles, posts, tiers, curved ridges
// and carved rails in one material share one indexed buffer and a shadow draw.
const primitives=new Map()
function saved(key,make) {
  if(!primitives.has(key))primitives.set(key,make())
  return primitives.get(key)
}
const yAxis=V(0,1,0)
const vertex=V(),norm=V(),scale=V(),quat=new T.Quaternion(),mat=new T.Matrix4()
const linear=new T.Matrix3()
export function craft(parent,title){
  const pos=[],normal=[],color=[],index=[]
  function project(g,tint,transform=mat){
    const n=pos.length/3, pts=g.attributes.position,nm=g.attributes.normal
    const c=typeof tint==='number'?C(tint):tint
    linear.getNormalMatrix(transform)
    for(let i=0;i<pts.count;i++){
      vertex.fromBufferAttribute(pts,i).applyMatrix4(transform)
      norm.fromBufferAttribute(nm,i).applyNormalMatrix(linear)
      pos.push(vertex.x,vertex.y,vertex.z);normal.push(norm.x,norm.y,norm.z)
      color.push(c.r,c.g,c.b)
    }
    if(g.index){
      for(let j=0;j<g.index.count;j++)index.push(n+g.index.getX(j))
    }else for(let j=0;j<pts.count;j++) index.push(n+j)
  }
  function place(g,c,point,stretch,rotation){
    mat.compose(point,rotation,stretch)
    project(g,c)
  }
  function cube(x,y,z,sx,sy,sz,c,yaw=0){
    place(saved('box',()=>new T.BoxGeometry()),c,V(x,y,z),scale.set(sx,sy,sz),quat.setFromAxisAngle(yAxis,yaw))
  }
  function column(x,y,z,r,h,c,sides=12){
    const g=saved('p'+sides,()=>new T.CylinderGeometry(1,1,1,sides))
    place(g,c,V(x,y+h*.5,z),scale.set(r,h,r),quat.identity())
  }
  function radial(x,y,z,profile,c,segments=48,start=0,len=tau) {
    const g=new T.LatheGeometry(profile.map(([r,h])=>new T.Vector2(r,h)),segments,start,len)
    project(g,c,mat.makeTranslation(x,y,z))
    g.dispose()
  }
  function link(a,b,r,c,sides=6,square=false) {
    const d=V().subVectors(b,a),len=d.length()
    const g=square?saved('box',()=>new T.BoxGeometry()):saved('o'+sides,()=>new T.CylinderGeometry(1,1,1,sides,1,true))
    place(g,c,V().lerpVectors(a,b,.5),scale.set(r,len,r),quat.setFromUnitVectors(yAxis,d.normalize()))
  }
  function arc(points,r,c,segments=18,sides=9) {
    const g=new T.TubeGeometry(new T.CatmullRomCurve3(points),segments,r,sides,false)
    project(g,c,mat.identity())
    g.dispose()
  }
  function sheet(cols,rows,map,tint,flip=false){
    const p=[],indices=[]
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      p.push(...map(i/cols,j/rows))
      if(!i||!j)continue
      const a=j*(cols+1)+i,b=a-1,c=a-1-cols,d=c-1
      if(flip)indices.push(d,b,a,d,a,c)
      else indices.push(d,c,a,d,a,b)
    }
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(indices)
    g.computeVertexNormals();project(g,tint,mat.identity());g.dispose()
  }
  function bake(material,shadow=true,receive=true){
    if(!pos.length)return
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
    g.setAttribute('normal',new T.Float32BufferAttribute(normal,3))
    g.setAttribute('color',new T.Float32BufferAttribute(color,3))
    g.setIndex(index)
    const mesh=new T.Mesh(g,material)
    mesh.castShadow=shadow;mesh.receiveShadow=receive
    mesh.name=title;parent.add(mesh)
    return mesh
  }
  return {project,cube,column,radial,arc,link,sheet,place,bake}
}

export function patina(s,metal=.035,rough=.75,settings={}){
  const mat=new T.MeshStandardMaterial({
    metalness:metal,roughness:rough,vertexColors:true,side:T.DoubleSide,...settings,
  })
  mat.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,s)
    shader.vertexShader='varying vec3 vLoc;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vLoc=position;')
    shader.fragmentShader=noise+'\nvarying vec3 vLoc;uniform float uWeather,uPointGlow;uniform vec3 uFlashColor;\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`#include <color_fragment>
        vec3 a=vLoc*vec3(1.97,.88,1.74);
        float glaze=f3(a);
        float crack=noise3(a*7.41+glaze*.54);
        float spot=noise3(a*24.11+.426*crack);
        float splash=ns(a*86.);
        float rain=smoothstep(.161,.644,glaze*.41+crack*.39+spot*.314);
        float variance=clamp(.34+.799*rain+.314*splash+.242*(glaze-.5),.32,1.27);
        diffuseColor.rgb*=variance*mix(vec3(1.),vec3(.56,.63,.66),uWeather);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.63,.88,.66),1.-rain);`)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(roughnessFactor-.254*(rain-.46)+.15*(spot-.32),.17,.98);`)
      .replace('#include <opaque_fragment>',`
        float factor=(1.-roughnessFactor)*metalnessFactor;
        vec3 eye=normalize(vViewPosition);
        float edge=pow(max(0.,1.-abs(dot(normal,eye))),3.);
        vec3 re=reflect(-eye,normal)*mat3(viewMatrix);
        vec3 env=mix(vec3(.071,.129,.096),vec3(.528,.691,.833),smoothstep(-.18,.59,re.y));
        outgoingLight+=diffuseColor.rgb*factor*env*(.47+1.13*edge)*(1.-.82*uWeather);
        outgoingLight+=uFlashColor*uPointGlow*edge*(.047+factor*.58);
        float haze=(1.-exp(-.00387*max(.0,length(vViewPosition)-22.)))*(1.-uWeather);
        outgoingLight=mix(outgoingLight,vec3(.219,.258,.309),haze*.591);
        #include <opaque_fragment>`)
  }
  mat.customProgramCacheKey=()=> 'court.patina'
  return mat
}
