import {clamp,rad,smooth} from '../scene/math.js'

// PointerLock if granted. Dragging the same canvas remains available on
// touch, during a released lock, or in an embedded browser without it.
export function inputs(canvas,publish=()=>{}){
  let enabled=false,lockIntent=false,drag=null,moved=false
  let pending=false,wantLock=false
  const first={yaw:0,pitch:0,zoom:1},orbit={yaw:0,pitch:0,zoom:1}
  const held=new Set(),walkKeys=['KeyW','KeyA','KeyS','KeyD']
  let mode=1
  const locked=()=>document.pointerLockElement===canvas
  function announce(){publish({mode,locked:locked(),drag:!!drag,enabled})}
  function release(remember=false){
    wantLock=false
    lockIntent=remember&&locked()
    if(locked())document.exitPointerLock()
    held.clear()
    drag=null
  }
  function lock(){
    if(!enabled||locked()||mode!==1||pending||!canvas.requestPointerLock)return
    pending=true
    wantLock=true
    try {
      const permission=canvas.requestPointerLock()
      permission?.catch(()=>{pending=false;announce()})
    } catch {pending=false;announce()}
  }
  function onLock(){
    if(!enabled)return
    pending=false
    if(locked()&&(mode!==1||!wantLock))release()
    drag=null;announce()
  }
  document.addEventListener('pointerlockchange',onLock)
  document.addEventListener('pointerlockerror',onLock)
  function turn(dx,dy){
    if(!enabled||mode>2)return
    const a=mode===1?first:orbit
    const sign=mode===1?-1:1
    a.yaw+=clamp(dx,-363,363)*.124*sign
    a.pitch=clamp(a.pitch-clamp(dy,-267,267)*.109*sign*-1,mode===1?-142:-55,mode===1?142:60)
    announce()
  }
  document.addEventListener('mousemove',e=>{
    if(locked()&&mode===1)turn(e.movementX,e.movementY)
  })
  canvas.addEventListener('pointerdown',e=>{
    if(!enabled||locked()||mode>2||e.button!==0)return
    canvas.setPointerCapture(e.pointerId)
    drag={id:e.pointerId,x:e.clientX,y:e.clientY}
    moved=false
    announce()
  })
  canvas.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId||locked())return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!moved&&Math.hypot(dx,dy)<2.4)return
    moved=true
    drag.x=e.clientX;drag.y=e.clientY
    turn(dx,dy)
  })
  function endDrag(e){
    if(!drag||drag.id!==e.pointerId)return
    drag=null
    if(e.type==='pointerup'&&mode===1&&!moved&&e.pointerType==='mouse')lock()
    announce()
  }
  canvas.addEventListener('pointerup',endDrag)
  canvas.addEventListener('pointercancel',endDrag)
  canvas.addEventListener('wheel',e=>{
    if(!enabled||mode!==2)return
    orbit.zoom=clamp(orbit.zoom*Math.exp(.00123*e.deltaY),.54,1.47)
    e.preventDefault();announce()
  },{passive:false})
  addEventListener('keydown',e=>{
    if(!enabled||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey)return
    if(mode===1&&walkKeys.includes(e.code)&&!e.target.closest?.('dialog')){
      if(!e.repeat)held.add(e.code)
      e.preventDefault()
    }
    if(e.code==='Escape')release()
  })
  addEventListener('keyup',e=>held.delete(e.code))
  addEventListener('blur',()=>{held.clear();drag=null;announce()})
  function select(n){
    if(n!==1&&mode===1)release(true)
    mode=n
    if(n===1&&lockIntent){lockIntent=false;lock()}
    announce()
  }
  function center(){
    Object.assign(first,{yaw:0,pitch:0,zoom:1});Object.assign(orbit,first)
    held.clear();announce()
  }
  function read(dt){
    const key=k=>held.has(k)?1:0
    const walk={dt,x:key('KeyD')-key('KeyA'),z:key('KeyS')-key('KeyW'),yaw:rad(first.yaw)}
    return {walk,first,orbit}
  }
  return {enable(capture=true){enabled=true;if(capture)lock();announce()},lock,release,select,center,read,
    get mode(){return mode},get enabled(){return enabled},locked}
}
