export function opening(world,container){
  const {stage}=world
  const {camera}=stage
  const title=container.querySelector('#title')
  const enter=container.querySelector('#enter')
  const skip=container.querySelector('#skip')
  if(new URLSearchParams(location.search).has('t')){
    skip.hidden=true
    enter.querySelector('span').textContent='进入正片'
    title.querySelector('.guide').textContent='鼠标环顾　　1–5 切换视角　　空格暂停　　Esc 释放鼠标'
    title.querySelector('.folio').lastChild.textContent='第一百五十六集'
  }
  const still=matchMedia('(prefers-reduced-motion: reduce)')
  let elapsed=0,painted=-10
  function cover(dt,dirty){
    if(!still.matches)elapsed+=dt
    if(!dirty&&elapsed-painted<1/24)return
    painted=elapsed
    // Hold the lighting cue while the carpet, its wake and the waterfalls
    // keep moving. Never play the flight route backwards to loop the title.
    const wide=camera.aspect>1
    const az=3.882
    const radius=(wide?4.85:5.78)+.126*Math.exp(-elapsed*.096)
    const x=wide?-.182:-.083,y=wide?-.018:-.035
    world.frame(53.81,2,{
      cover:elapsed,
      pose:[radius*Math.sin(az),2.015,radius*Math.cos(az),0,180,wide?41.9:58.4],
      relative:'actor',target:[0,1.17,0],anchor:[.5-x,.5-y],
    })
    title.hidden=false
  }
  function start(onEnter){
    function enterScene(event,film=false) {
      if(title.hidden)return
      title.hidden=true
      camera.clearViewOffset()
      onEnter(event?.pointerType!=='touch',film)
    }
    enter.addEventListener('click',enterScene)
    skip.addEventListener('click',event=>enterScene(event,true))
    addEventListener('keydown',e=>{
      if((e.code==='Enter'||e.code==='Space')&&!title.hidden&&!e.repeat) {
        e.preventDefault()
        enterScene(e,e.target===skip)
      }
    })
  }
  return {cover,start}
}
