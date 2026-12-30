import {clamp} from './arena.js'
const keys={
  KeyE:'leave',
  KeyM:'mute',KeyQ:'quality',KeyH:'hide',KeyR:'restart',KeyF:'center',
  Digit1:'first',Digit2:'follow',Digit3:'orbit',Space:'pause',Tab:'map',Slash:'help',
}
const directions=['KeyW','KeyA','KeyS','KeyD']

export function plazaInput(canvas,game,camera,scope){
  const held=new Set()
  let pointer=null,locked=false,lockIntent=false,charging=null
  const live=()=>scope.playing()&&!scope.blocked()
  const has=key=>held.has(key)?1:0
  function axes(){game.setAxes(has('KeyD')-has('KeyA'),has('KeyW')-has('KeyS'))}
  function release(){
    lockIntent=false
    locked=false
    if(document.pointerLockElement===canvas)document.exitPointerLock()
    clear()
  }
  function clear(){
    held.clear()
    if(pointer?.id!=null&&canvas.hasPointerCapture(pointer.id))canvas.releasePointerCapture(pointer.id)
    pointer=null
    charging=null
    game.cancel()
  }
  function lock(){
    if(!canvas.requestPointerLock||!live())return
    lockIntent=true
    try{
      canvas.requestPointerLock()?.catch(()=>{lockIntent=false})
    }catch{lockIntent=false}
  }
  document.addEventListener('pointerlockchange',()=>{
    if(!scope.playing())return
    const was=locked
    locked=document.pointerLockElement===canvas
    if(locked&&!lockIntent)return release()
    if(was&&!locked)clear()
    canvas.parentElement.toggleAttribute('data-lock',locked)
  })
  function arm(source){
    if(charging!==null)return
    charging=source
    pointer=null
    game.press('charge')
  }
  function fire(source){
    if(charging!==source)return
    charging=null
    if(live())game.press('release')
  }
  function down(e,id=null){
    if(!live()||e.metaKey||e.button===1)return
    e.preventDefault()
    canvas.focus({preventScroll:true})
    if(e.button===2||e.button===0&&e.ctrlKey){
      arm(e.button)
    }else if(e.button===0&&charging===null){
      if(locked)game.press('light')
      else pointer={id,x:e.clientX,y:e.clientY,drag:false}
    }
    if(id!==null&&!locked)canvas.setPointerCapture(id)
  }
  function move(e,id=null){
    if(!live())return
    if(locked){camera.turn(e.movementX,e.movementY);return}
    if(!pointer||id!==pointer.id)return
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y
    if(!pointer.drag&&Math.hypot(dx,dy)<5)return
    pointer.drag=true
    camera.turn(dx,dy)
    pointer.x=e.clientX;pointer.y=e.clientY
  }
  function up(e,id=null){
    fire(e.button)
    if(!pointer||pointer.id!==id||e.button!==0)return
    if(live()&&!pointer.drag&&!locked&&e.target===canvas)game.press('light')
    pointer=null
  }
  // Mouse buttons can overlap. Pointer events only report the first down
  // and the last up, so use individual button events for a mouse. Listen
  // on window in capture phase so releasing over a HUD button still releases the hand.
  canvas.addEventListener('contextmenu',e=>{if(scope.playing())e.preventDefault()})
  canvas.addEventListener('mousedown',e=>down(e))
  addEventListener('mouseup',e=>up(e),true)
  addEventListener('mousemove',e=>move(e))
  for(const [type,fn] of [['pointerdown',down],['pointermove',move],['pointerup',up]]){
    canvas.addEventListener(type,e=>{if(e.pointerType!=='mouse')fn(e,e.pointerId)})
  }
  canvas.addEventListener('pointercancel',()=>{if(scope.playing())clear()})
  canvas.addEventListener('wheel',e=>{
    if(!live()||camera.mode===1)return
    e.preventDefault()
    camera.zoom=clamp(camera.zoom*Math.exp(.00108*e.deltaY),.59,1.83)
  },{passive:false})
  addEventListener('keydown',e=>{
    if(!scope.playing()||e.altKey||e.metaKey||e.ctrlKey||e.defaultPrevented)return
    const {code}=e
    if(scope.blocked()){
      // Keep the browser's normal Tab order inside a modal.
      if(!e.repeat&&(code==='Escape'||code==='Slash'||code==='Space'&&!e.target.closest?.('button'))){
        e.preventDefault()
        scope.command('close')
      }
      return
    }
    if(code==='Escape')return release()
    if(!directions.includes(code)&&!keys[code])return
    e.preventDefault()
    if(e.repeat||held.has(code))return
    held.add(code)
    if(directions.includes(code))axes()
    else scope.command(keys[code])
  })
  addEventListener('keyup',e=>{
    if(!held.delete(e.code))return
    if(live()&&directions.includes(e.code))axes()
  })
  function blur(){
    if(!scope.playing())return
    clear()
    if(!scope.blocked())scope.command('pause')
  }
  addEventListener('blur',blur)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)blur()})
  return {release,clear,lock,get locked(){return locked}}
}
