import {check} from './browser.mjs'
import assert from 'node:assert/strict'

await check(async({page,shot})=>{
  const result=await page.evaluate(async()=>{
    const {score}=await import('/src/timeline/score.js')
    const {carpetPath}=await import('/src/prologue/arena.js')
    const {world:w,prelude:p}=window.__session
    document.querySelector('#enter').click()
    p.paused=true
    p.root.visible=false
    const origin=p.root.position,silk=w.rug.gel
    const point=origin.clone()
    const people=w.crowd.plaza.map(({x,z,radius,height})=>({x,z,radius,height,gap:999,at:0}))
    let max=-100,count=0,uncovered=0
    const slices={}
    for(let n=38;n<=300;n++){
      const t=n/60
      w.sample(score.toPlayhead(t),2)
      silk.updateWorldMatrix(true,true)
      if(!w.rug.platform.visible)continue
      for(let i=0;i<=24;i++)for(let j=0;j<=40;j++){
        // Take a conservative vertical band around the animated fabric,
        // allowing the waving corners to cross the head/shoulder plane.
        point.set(3.15*(i/24-.5),0,5.25*(j/40-.5)-.32).applyMatrix4(silk.matrixWorld).sub(origin)
        if(point.y>2.36||point.y<-.86)continue
        count++
        for(const o of people){
          const gap=Math.hypot(point.x-o.x,point.z-o.z)-o.radius
          if(gap<o.gap){o.gap=gap;o.at=t}
        }
        let best=99
        for(const c of carpetPath)best=Math.min(best,Math.hypot(c.x-point.x,c.z-point.z)-c.radius)
        max=Math.max(max,best)
        if(best>.27){
          uncovered++
          const key=Math.round(point.x*2)*.5
          slices[key]??=[100,-100]
          slices[key]=[Math.min(slices[key][0],point.z),Math.max(slices[key][1],point.z)]
        }
      }
    }
    return {count,uncovered,worst:+max.toFixed(3),slices:Object.fromEntries(Object.entries(slices)
      .map(([k,p])=>[k,p.map(a=>+a.toFixed(2))])),nearest:people.sort((a,b)=>a.gap-b.gap).slice(0,5)
      .map(o=>[o.x,o.z,+o.gap.toFixed(2),+o.at.toFixed(3)])}
  })
  console.log(JSON.stringify(result))
  for(const n of [1.95,2.51,3.08,3.53,4.32]){
    await page.evaluate(async n=>{
      const {score}=await import('/src/timeline/score.js')
      window.__session.world.frame(score.toPlayhead(n),2)
    },n)
    await shot('rug'+n)
  }
  assert.ok(result.count>50000)
  assert.equal(result.uncovered,0)
  assert.ok(result.nearest[0][2]>.21)
})
