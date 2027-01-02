import * as T from 'three'
import {exit,exitRadius,ease} from './arena.js'

// Original fine-line cloud seal, with the paving visible through it.
function pattern(){
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=768
  const ctx=canvas.getContext('2d')
  ctx.translate(384,384)
  ctx.strokeStyle='#fff5d6'
  ctx.lineCap='round'
  const circle=(radius,width,start=0,end=2*Math.PI)=>{
    ctx.lineWidth=width;ctx.beginPath();ctx.arc(0,0,radius,start,end);ctx.stroke()
  }
  circle(324,2.4);circle(313,5);circle(241,1.4)
  for(let i=0;i<8;i++){
    ctx.rotate(Math.PI/4)
    circle(254,3,.029,.752)
    circle(344,2,.084,.701)
    ctx.lineWidth=4
    ctx.stroke(new Path2D('M-60 -270 Q-12 -272 -2 -295 Q8 -275 53 -272 M-29 -278 Q0 -268 33 -278 M0 -311 L8 -321 L0 -333 L-8 -321Z'))
  }
  // Repeated ruyi hooks and wisps.
  for(let i=0;i<4;i++){
    ctx.rotate(Math.PI/2)
    ctx.lineWidth=6
    ctx.stroke(new Path2D('M-17 -46 C-141 -112 -86 -214 21 -199 C95 -189 125 -136 84 -104 C37 -67 10 -128 54 -136 C42 -124 63 -113 73 -127 C95 -160 9 -204 -27 -153 C-81 -78 120 -114 178 -38'))
    ctx.lineWidth=2
    ctx.stroke(new Path2D('M-62 -66 C-136 -163 -50 -217 14 -211 M-3 -74 Q78 -80 120 -47'))
  }
  circle(28,4);circle(18,2)
  const map=new T.CanvasTexture(canvas)
  map.anisotropy=4
  return map
}

export function waypoint(parent){
  const group=new T.Group()
  group.name='御毯处 · 云纹'
  group.position.copy(exit)
  parent.add(group)
  const size=exitRadius*2.44
  const plate=new T.Mesh(new T.PlaneGeometry(size,size).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({map:pattern(),color:new T.Color(0xffda86).multiplyScalar(3.37),transparent:true,depthWrite:false,
      polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2}))
  plate.name='御毯处 · 金色光圈'
  plate.position.y=.014
  group.add(plate)
  function update(t,leaving){
    group.visible=leaving<.76
    if(!group.visible)return
    // Hold the original close-range light level across the plaza.
    plate.material.opacity=.814*(1-ease(.13,.72,leaving))
    plate.rotation.y=.098*Math.sin(t*.73)
  }
  return {update,group}
}
