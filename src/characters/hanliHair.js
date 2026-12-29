import * as T from 'three'
import {smooth,lerp,bell} from '../scene/math.js'

// Portrait coordinates are in the Head bind frame, with the chin near y=0.
// Keep the under-scalp inside the hair, including on the far side of the head.
const unit=665, cos=Math.sqrt(.75)
function crown(x,y,z){
  const rear=1-smooth(-110,125,z)
  const bun=1-smooth(-330,-210,z)
  const above=smooth(220-115*rear,450-35*rear,y)
  const height=y-above*(62+33*rear+17*bell(-183,106,z)-14*bell(132,61,z))-bun*(30-.12*(y-210))
  const back=z*(1-.405*(1-smooth(-50,96,z)))+11*above+bun*(.17*(y-220)+6)-6*bell(-292,43,z)
  const distance=Math.hypot((height-169)/74,(back+9-.19*(169-height))/49)
  const gap=1-smooth(.65,1.55,distance)
  const width=1-.063*smooth(134,275,y)-.23*bun-.337*gap
  return [x*width,height,back]
}

function bodyShape(source,index,bones){
  const {position:p,skinIndex:si,skinWeight:sw,_relief:rel}=source.attributes
  const pos=p.clone(),joints=si.clone(),weights=sw.clone()
  const locks=bones.map(b=>/^Loose([0-6])_/.exec(b.name)?.[1])
  if(new Set(locks.filter(Boolean)).size!==7)throw Error('法相的发束绑定与当前版本不符')
  const edited=new Uint8Array(p.count)
  for(let i=0;i<p.count;i++){
    const v=(p.getY(i)-1.24)*unit,w=(p.getZ(i)+.052)*unit
    const x=(p.getX(i)-.05)*unit,y=v*cos+w*.5,z=w*cos-v*.5
    if(y< -180||Math.abs(x)>280||z>265)continue
    let head=0
    for(let k=0;k<4;k++)if(si.getComponent(i,k)===index)head+=sw.getComponent(i,k)
    let q
    if(rel.getY(i)>.9 && z< -60){
      const lock=locks[si.getX(i)]
      if(lock===undefined)continue
      if(lock==='5'||lock==='6'){
        // The face-framing pair is rigged in the opposite direction.
        const u=smooth(-180,74,y)
        q=[x*(1-.12*u),y-53*u,z-112*u]
      }else{
        // Five rear ribbons follow the head at their roots and taper back
        // to the original animation along the length. Retain total weight.
        const root=smooth(-177,99,y)
        q=[x*(1-.06*root),y+110*root,z+root*(46+1.12*y)]
        const first=sw.getX(i),second=sw.getY(i),sum=first+second
        if(!sum)continue
        weights.setXYZW(i,first*(1-root)/sum,second*(1-root)/sum,root,0)
        joints.setXYZW(i,si.getX(i),si.getY(i),index,0)
      }
    }else if(head>.25 && (y>10||z< -110)){
      const amount=smooth(.25,.9,head)*lerp(smooth(10,92,y),smooth(-145,119,y),1-smooth(-180,-110,z))
      q=crown(x,y,z)
      // Recess the wedge between the swept locks and the ear.
      const temple=bell(187,76,y)*bell(72,64,z)*smooth(92,139,Math.abs(x))
      q[0]*=1-.27*temple
      q[2]-=13*temple
      // Tuck the fused original pin under the loop before fitting a narrower one.
      const pin=smooth(41,95,Math.abs(x))*(1-smooth(-337,-310,z))
      q[0]=lerp(q[0],x*.108,pin)
      q[1]=lerp(q[1],168+.27*(y-248),pin)
      q[2]=lerp(q[2],-165+.23*(z+354),pin)
      q=[lerp(x,q[0],amount),lerp(y,q[1],amount),lerp(z,q[2],amount)]
      const lock=smooth(.36,.86,source.attributes._weave.getX(i))*smooth(103,121,x)*smooth(16,58,y)*
        (1-smooth(132,213,y))*smooth(65,112,z)
      q[0]=lerp(q[0],x*.49,lock)
      q[2]=lerp(q[2],z*.46,lock)
      // Round off the two pointed ends of the high windward fringe.
      const curl=smooth(.02,.31,source.attributes._mouth.getW(i))*smooth(182,225,z)
      q[2]-=curl*(15+47*(1-smooth(189,286,y)))
      q[0]*=1-.135*curl
      const wisp=smooth(125,150,-x)*smooth(85,147,z)*(1-smooth(179,251,y))*smooth(10,136,y)
      q[2]-=18*wisp
      q[0]*=1-.043*wisp
    }
    if(!q||Math.hypot(q[0]-x,q[1]-y,q[2]-z)<.001)continue
    edited[i]=1
    pos.setXYZ(i,q[0]/unit+.05,(q[1]*cos-q[2]*.5)/unit+1.24,(q[2]*cos+q[1]*.5)/unit-.052)
  }
  const shape=new T.BufferGeometry()
  shape.setIndex(source.index)
  for(const [name,attr] of Object.entries(source.attributes))if(name!=='normal')shape.setAttribute(name,attr)
  shape.setAttribute('position',pos)
  shape.setAttribute('skinIndex',joints)
  shape.setAttribute('skinWeight',weights)
  shape.computeVertexNormals()
  const normal=shape.attributes.normal
  for(let i=0;i<p.count;i++)if(!edited[i])normal.copyAt(i,source.attributes.normal,i)
  return shape
}

function scalpShape(g){
  const scalp=new T.BufferGeometry()
  const p=g.attributes.position.clone()
  scalp.setIndex(g.index)
  for(const [name,attr] of Object.entries(g.attributes))scalp.setAttribute(name,attr)
  scalp.setAttribute('position',p)
  scalp.morphAttributes=g.morphAttributes
  scalp.morphTargetsRelative=g.morphTargetsRelative
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)*unit,z=p.getZ(i)*unit
    const mask=Math.max(smooth(281,342,y),(1-smooth(-96,25,z))*smooth(30,157,y))
    if(!mask)continue
    const x=p.getX(i)*unit
    const q=crown(x,y,z)
    p.setXYZ(i,lerp(x,q[0],mask)/unit,lerp(y,q[1],mask)/unit,lerp(z,q[2],mask)/unit)
  }
  return scalp
}

export function prepareHair(body,index,bones,skin,root){
  const old=skin.geometry,style=bodyShape(body,index,bones),scalp=scalpShape(old)
  const trim=ornament(skin.material)
  root.add(trim)
  return change=>{
    trim.visible=change
    skin.material.uniforms.uGroom.value=change?1:0
    skin.geometry=change?scalp:old
    return change?style:body
  }
}

// One indexed mesh for the pin, hair tie and exposed helix. It inherits
// the same dissolution, depth, silhouette and head transform as the face.
function ornament(material){
  const points=[],uv=[],indices=[]
  function grid(cols,rows,kind,fn){
    const base=points.length/3
    for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
      const u=i/cols,t=j/rows
      const [x,y,z]=fn(u*2*Math.PI,t)
      points.push(x/unit,y/unit,z/unit)
      uv.push(kind*2+u,1-t)
      if(i&&j){
        const k=base+j*(cols+1)+i
        if(j>1||kind!==0&&kind!==5)indices.push(k-cols-2,k-cols-1,k)
        if(j<rows||kind!==5)indices.push(k-cols-2,k,k-1)
      }
    }
  }
  for(const side of [-1,1]){
    grid(48,25,0,(a,t)=>{
      const h=t*Math.sin(a),d=t*Math.cos(a)
      const helix=9*bell(.819,.097,t)*(1+.23*h-.32*d)
      const bowl=-10*bell(.18,.42,t)+9*bell(-.21-.31*h,.15,d)*bell(.08,.54,h)
      const rim=6*bell(.46,.17,d)*bell(-.13,.26,h)+4*bell(.4,.22,h)*bell(.02,.45,d)
      const lobe=4*bell(-.66,.29,h)-10*(1-smooth(-1,-.28,h))
      const reach=131-29*t**8+helix+bowl+rim+lobe-9*d
      return [side*reach,168+52*h+1.4*d,15+30*d*(1+.19*h)-15*h+4*bell(-.64,.28,h)]
    })
  }
  grid(12,92,1,(a,t)=>{
    const x=190-386*t,r=2.83+1.1*smooth(0,.15,t)+1.5*smooth(.78,.91,t)+
      1.55*(bell(.922,.007,t)+bell(.96,.007,t)+bell(.988,.008,t))
    return [x,225+.056*x+r*Math.cos(a),-164-.168*x+r*Math.sin(a)]
  })
  // A shallow wrap lies across the hair instead of a free-standing ring.
  grid(32,12,2,(a,t)=>{
    const x=Math.cos(a),r=1-.16*Math.abs(2*t-1)**4
    return [57*r*x,244+21*Math.sin(a)*r-29*t,-152-36*t+19*Math.sin(a)*r]
  })
  grid(32,38,6,(a,t)=>{
    const theta=t*5.25-.25
    const r=17+3*Math.cos(theta)+1.25*Math.sin(a*6.0)
    return [(42-5*Math.cos(theta))*Math.cos(a),151+(59+r*Math.sin(a))*Math.cos(theta)+12*Math.cos(a)**2,
      -180-(44+r*Math.sin(a))*Math.sin(theta)+5*Math.cos(theta)]
  })
  // Tapered locks. The first three turn out from the part, the last one
  // tucks behind the helix. Width and thickness follow the 3D guide.
  function lock(side,path,normal,kind=3,phase=0,cols=12,steps=24){
    const curve=new T.CatmullRomCurve3(path.map(([x,y,z])=>new T.Vector3(x*side,y,z)))
    const size=new T.CatmullRomCurve3(path.map(([,,,w,r])=>new T.Vector3(w,r,0)))
    const n=new T.Vector3(normal[0]*side,normal[1],normal[2])
    const across=new T.Vector3(),outer=new T.Vector3()
    const frames=[]
    for(let j=0;j<=steps;j++){
      const t=j/steps,dir=curve.getTangent(t),p=curve.getPoint(t)
      across.crossVectors(dir,n).normalize()
      outer.crossVectors(across,dir)
      const {x:w,y:r}=size.getPoint(t)
      frames.push([p,across.clone().multiplyScalar(Math.max(.05,w)),outer.clone().multiplyScalar(Math.max(.05,r))])
    }
    grid(cols,steps,kind,(a,t)=>{
      const [p,b,d]=frames[Math.round(t*steps)]
      const theta=a+phase
      return p.clone().addScaledVector(b,Math.cos(theta)).addScaledVector(d,Math.sin(theta)).toArray()
    })
    // A handful of off-axis, tapered flyaways keep the outer contour soft.
    for(let j=0;j<(kind<6?8:0);j++){
      const a=2*Math.PI*(.004+.5*j/7)+.56*phase
      const drift=Math.sin(73*j+side+phase)
      grid(3,steps,5,(theta,t)=>{
        const [p,b,d]=frames[Math.round(t*steps)]
        const taper=Math.sin(Math.PI*t)**.68
        const h=1.31+.24*drift+.12*Math.sin(t*4.6+j)
        const q=p.clone().addScaledVector(b,h*Math.cos(a)).addScaledVector(d,1.39*Math.sin(a))
        q.x+=side*(4.2*drift*taper+2.3*Math.sin(j+3*t)*t*t)
        q.z+=drift*12*t*t
        q.y+=14*Math.sin(j*4.4)*t**3
        const r=(.52+.25*Math.sin(j+.35))*taper
        return [q.x+side*r*Math.sin(theta),q.y+r*.2*Math.cos(theta),q.z+r*Math.cos(theta)]
      })
    }
  }
  for(const s of [-1,1]){
    const offset=s>0?3:-2
    lock(s,[[14,295,180,3,2],[33,314,188,15,10],[71,304+offset,190,23,12],
      [97,276,180,21,13],[116,227,163,20,13],[121,171,142,15,9],
      [117,126,135,10,6],[108,55-offset,134,.12,.08]],[.59,0,1])
    lock(s,[[25,303,159,5,2],[71,323,164,15,8],[106,290,161,18,11],
      [130,237,139,15,8],[139,181,94,12,5],[141,146,83,7,4],[132,107+offset,78,.1,.1]],[.77,0,.66],3,.32)
    lock(s,[[89,296,110,5,2],[125,284,110,12,8],[145,236,86,14,8],
      [142,196,67,10,6],[135,156,51,7,4],[126,128,49,.08,.06]],[1,0,.27],3,1.48)
    // Combed back from the temple. The leading edge curves around
    // the ear before turning towards the animated lower ribbons.
    lock(s,[[104,252,-26,7,4],[135,214,-49,18,7],[146,165,-58,30,10],
      [153,111,-74,37,11],[162,65,-99,40,11],[164,29,-135,38,11],
      [163,0,-183,33,8],[157,-23,-234,24,6],[142,-44,-285,12,3],[117,-72,-350,.28,.2]],
      [1,0,.04],4,0,16,38)
    lock(s,[[94,265,-33,4,2],[132,218,-75,11,6],[144,166,-95,23,8],
      [145,114,-118,26,8],[139,76,-164,23,6],[119,40,-210,17,5],
      [98,10,-256,8,3],[72,-16,-288,.12,.04]],[1,0,.08],3,.8,12,32)
    lock(s,[[100,222,-18,5,2],[131,213,-30,9,6],[147,153,-39,10,4],
      [157,105,-55,15,5],[164,55,-71,17,5],[167,12,-96,16,5],
      [165,-17,-129,10,3],[147,-65,-198,.2,.1]],[1,0,.07],3,1.4,10,32)
    // Soft flyaways fall on the opposite side of the part.
    if(s<0)lock(s,[[51,296,173,3,2],[70,302,199,7,3],[87,278,214,9,4],
      [94,244,219,9,4],[96,197,213,7,3],[94,148,201,5,2],[82,98,184,.12,.1]],[.32,0,1],3,.6,8,20)
    lock(s,[[86,258,-1,4,3],[126,227,-17,12,4],[143,181,-29,16,5],
      [154,128,-37,15,5],[164,68,-46,12,4],[166,26,-61,8,3],
      [164,-22,-87,.12,.05]],[1,0,.02],6,.8)
    // Side-parted roots break up the bright edge over the forehead.
    lock(s,[[3*s,288,190,3,1],[11*s,302,200,8,4],[22+5*s,324,193,10,4],
      [46+8*s,329+offset,181,13,8],[73,323+offset,169,10,4],[93,289,150,.1,.1]],
      [.1,.55,1],6,.17,10,23)
    lock(s,[[10,302,176,5,2],[27,329,174,10,5],[72,324+offset,160,12,6],
      [112,296,150,12,6],[131,255,122,9,4],[134,224,97,1,.1]],[.58,.7,.69],6,.66)
    // The half knot rolls in on itself under the clasp.
    lock(s,[[28,227,-155,9,6],[45,203,-188,14,10],[51,175,-213,17,9],
      [50,141,-219,18,10],[43,110,-200,15,8],[40,118,-158,12,8],
      [52,202,-145,9,4],[28,218,-123,.1,.1]],[1,0,0],6,.36,10,36)
    // Long roots sweep back from the forehead and tuck below the clasp.
    lock(s,[[76,279,131,3,2],[116,272,116,5,4],[147,255,80,10,4],
      [151,246,14,10,5],[143,234,-40,11,6],[106,230,-101,8,5],
      [67,228,-141,9,6],[32,221,-141,1,1]],[1,.4,0],6,.45)
    lock(s,[[92,226,-34,4,3],[130,187,-41,11,5],[143,136,-34,13,6],
      [148,76,-18,15,6],[151,16,8,14,5],[153,-64,74,10,4],[151,-127,173,.1,.1]],[1,0,.06],6,.38)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex(indices)
  g.computeVertexNormals()
  const m=new T.ShaderMaterial({vertexShader:material.vertexShader,fragmentShader:material.fragmentShader,
    uniforms:{...material.uniforms,uPart:{value:9}},side:T.DoubleSide,transparent:true,depthWrite:true,forceSinglePass:true})
  const mesh=new T.Mesh(g,m)
  mesh.name='鬓边'
  mesh.frustumCulled=false
  mesh.renderOrder=41.32
  return mesh
}
