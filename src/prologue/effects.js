import * as T from 'three'
import {v,clamp,lerp,ease,forward,right,PI} from './arena.js'
import {rng} from '../scene/math.js'

const up=v(0,1),gold=[3.21,1.46,.39],pearl=[2.95,2.75,2.32],sky=[.36,1.49,2.82]
// A bounded, shared stream of tapered triangles. No allocations of textures,
// shader programs, geometry or scene nodes when the player hits repeatedly.
function strokes(group){
  const g=new T.BufferGeometry()
  const capacity=2048
  const xyz=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
  const rgb=new T.BufferAttribute(new Float32Array(capacity*4),4).setUsage(T.DynamicDrawUsage)
  g.setAttribute('position',xyz);g.setAttribute('color',rgb)
  const mat=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:T.AdditiveBlending})
  const mesh=new T.Mesh(g,mat)
  mesh.name='掌风与扬尘'
  mesh.frustumCulled=false
  mesh.renderOrder=6
  group.add(mesh)
  let n=0
  function vert(p,col,w){
    if(n>=capacity)return
    xyz.setXYZ(n,p.x,p.y,p.z)
    rgb.setXYZW(n,col[0],col[1],col[2],Math.min(1,w))
    n++
  }
  function strip(a,b,c,d,col,w0,w1){
    vert(a,col,w0);vert(b,col,w0);vert(c,col,w1)
    vert(c,col,w1);vert(b,col,w0);vert(d,col,w1)
  }
  function ray(p,d,axis,length,width,col,w){
    const tail=p.clone().addScaledVector(d,length)
    const base=p.clone().addScaledVector(d,-length*.31)
    vert(base,col,w);vert(p.clone().addScaledVector(axis,-width),col,w)
    vert(tail,col,0)
    vert(base,col,w);vert(p.clone().addScaledVector(axis,width),col,w)
    vert(tail,col,0)
  }
  function finish(){
    mesh.visible=!!n
    g.setDrawRange(0,n)
    for(const a of [xyz,rgb]){
      a.clearUpdateRanges()
      a.addUpdateRange(0,n*a.itemSize)
      a.needsUpdate=true
    }
    n=0
  }
  return {ray,strip,finish}
}
function dotTexture(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const c=canvas.getContext('2d')
  const g=c.createRadialGradient(64,64,0,64,64,64)
  for(const [n,a] of [[0,1],[.1,.76],[.26,.324],[.5,.13],[1,0]])g.addColorStop(n,'rgba(255,255,255,'+a+')')
  c.fillStyle=g
  c.fillRect(0,0,128,128)
  return new T.CanvasTexture(canvas)
}

export function effects(root,game){
  const group=new T.Group(),field=strokes(group)
  root.add(group)
  const soft=dotTexture()
  const cloud=Array.from({length:28},(_,i)=>{
    const s=new T.Sprite(new T.SpriteMaterial({map:soft,depthWrite:false,
      blending:i<7?T.AdditiveBlending:T.NormalBlending}))
    s.visible=false
    s.renderOrder=5
    group.add(s)
    return s
  })
  let glow=0,dust=7
  const cues=[]
  function sprite(p,size,col,w,smoke=false){
    const i=smoke?dust++:glow++
    if(i>=cloud.length||(!smoke&&i>=7))return
    const o=cloud[i]
    o.visible=true
    o.position.copy(p)
    o.scale.set(size,smoke?size*.66:size,1)
    o.material.color.setRGB(...col)
    o.material.opacity=clamp(w)
  }
  function event(e){
    if(e.type!=='hit'&&e.type!=='ground')return
    const random=rng(game.hits*793+Math.round(game.elapsed*110))
    const motes=Array.from({length:20},()=>[random(),random(),random(),random()])
    cues.push({...e,t:game.elapsed,motes})
  }
  function sweep(t){
    const points=game.trail
    for(let i=1;i<points.length;i++){
      const a=points[i-1],b=points[i]
      const age=t-b.t
      const life=b.wind?.136:.086
      if(age<0||age>life||b.t-a.t>.06||a.wind!==b.wind||a.tip.distanceToSquared(b.tip)<.00003)continue
      const x=1-ease(0,life,t-a.t),y=1-ease(0,life,age)
      const tint=b.wind?sky:b.power>.43?gold:pearl
      const fade=.51+.49*b.power
      const edge=b.wind?.015:.013
      const tail=points.at(-1).t
      const start=fade*x*ease(0,edge,tail-a.t),end=fade*y*ease(0,edge,tail-b.t)
      const ribbon=(offset,width,col,alpha)=>{
        const at=(p,k)=>p.root.clone().lerp(p.tip,k)
        field.strip(at(a,offset),at(a,offset+width*x),at(b,offset),at(b,offset+width*y),col,start*alpha,end*alpha)
      }
      for(let j=0;j<6;j++)ribbon(.18+.137*j,.142,tint,(b.wind?.083:.043)*Math.sin((j+.5)*PI/6))
      ribbon(.25,.011,pearl,.18)
      ribbon(.948,.012,pearl,.37)
      ribbon(.989,.039,tint,.184)
      if(b.wind)ribbon(1.17,.009,sky,.38)
    }
  }
  function contact(e,t){
    const side=right(e.yaw),dir=forward(e.yaw)
    const p=e.at.clone().addScaledVector(dir,-.04).addScaledVector(side,.027)
    const w=e.power,k=1-ease(.016,.126+.024*w,t)
    if(k>0){
      // A short wedge at the point of contact. Leave the expression and
      // the fingers visible even with the camera a handspan away.
      sprite(p,.084+.071*w,pearl,.19*k)
      sprite(p,.264+.21*w,gold,.064*k)
      for(let i=0;i<8;i++){
        const [a,b,c]=e.motes[i],theta=lerp(-1.33,1.31,(i+.56*a)/7.6)
        const ray=side.clone().multiplyScalar(Math.cos(theta)).addScaledVector(up,Math.sin(theta))
        const perp=side.clone().multiplyScalar(-Math.sin(theta)).addScaledVector(up,Math.cos(theta))
        const at=p.clone().addScaledVector(ray,.052+.053*a+.134*(1-k))
        field.ray(at,ray,perp,(.028+.118*b)*(.76+w),.0013+.0026*c,i%3?pearl:gold,k*(.19+.32*b))
      }
    }
    // Small flecks move with the head, carrying the direction of the slap.
    const u=clamp(t/.326)
    for(let i=8;i<20;i++){
      const [a,b,c,d]=e.motes[i]
      const at=p.clone().addScaledVector(side,-u*(.15+.55*a)*(.73+.54*w))
        .addScaledVector(up,u*(c-.18)*.39-.25*u*u).addScaledVector(dir,-.08*b*u)
      const velocity=side.clone().multiplyScalar(-.75).addScaledVector(up,c-.18-1.4*u)
      field.ray(at,velocity,up,(.004+.026*d)*(1-u),.0013+.001*a,pearl,(1-u)*.52)
    }
  }
  function ground(e,t){
    const u=clamp(t/.688)
    for(const [a,b,c,d] of e.motes){
      const dir=forward(a*PI*2),out=(1-(1-u)**3)*(.19+.62*b)
      const at=e.at.clone().addScaledVector(dir,out)
      at.y+=.042+.135*c*u
      sprite(at,(.17+.64*c)*(.47+u),[.58,.47,.31],(1-u)**2*.41,true)
      if(u<.47){
        const chip=at.clone().addScaledVector(up,.17*d*Math.sin(PI*u/.47))
        field.ray(chip,dir,up,.037*b,.007*d,pearl,.38*(1-u/.47))
      }
    }
  }
  function update(t){
    glow=0;dust=7
    for(const s of cloud)s.visible=false
    sweep(t)
    for(let i=cues.length-1;i>=0;i--){
      const e=cues[i],age=t-e.t,hit=e.type==='hit'
      if(age>(hit?.326:.688)){cues.splice(i,1);continue}
      if(hit)contact(e,age)
      else ground(e,age)
    }
    field.finish()
  }
  function reset(){
    cues.length=0
    group.visible=true
    update(0)
  }
  return {group,reset,event,update}
}