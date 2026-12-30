import {check} from './browser.mjs'
import assert from 'node:assert/strict'

// Follow the real opening with and without input. Sample the whole disc,
// including moving across its boundary before the player releases a key.
await check(async({page,shot})=>{
  await page.evaluate(async()=>{
    const {prelude:p,world}=window.__session,{game:g}=p
    const {exit,exitRadius,distance,heading,forward,v,angle}=await import('/src/prologue/arena.js')
    document.querySelector('#enter').click()
    p.paused=true
    p.sfx.enable(false)
    const marker=p.root.getObjectByName('御毯处 · 云纹')
    const ring=marker.getObjectByName('御毯处 · 金色光圈')
    if(!ring||marker.children.length!==1)throw Error('expected only the cloud seal')
    const compass=document.querySelector('.p-compass i')
    const readout=document.querySelector('.p-guide small')
    const draw=()=>{
      p.paint()
      const d=distance(g.m.p,exit)
      if(!marker.visible||ring.material.opacity!==.814)throw Error('dimmed at '+d)
      if(document.querySelector('.p-exit').hidden===g.canLeave())throw Error('prompt disagrees')
      return {d,lit:ring.material.color.toArray(),steps:p.events.filter(e=>e.type==='step'&&!e.visitor).length,
        near:g.canLeave(),hits:g.hits,focus:g.facing().focus,pos:g.m.p.toArray()}
    }
    window.checkBearing=(mode,i)=>{
      p.camera.choose(mode)
      g.aim=heading(g.m.p,exit)+(mode===3?0:i*Math.PI/4)
      if(mode===3)p.camera.orbit=i*Math.PI/4
      p.advance(.14)
      draw()
      const front=world.stage.camera.getWorldDirection(v())
      const expected=angle(Math.atan2(front.x,front.z)-heading(g.m.p,exit))
      const matrix=new DOMMatrix(getComputedStyle(compass).transform)
      const measured=Math.atan2(matrix.b,matrix.a)
      if(Math.abs(angle(measured-expected))>.002)throw Error('compass mismatch '+[mode,i,expected,measured])
      if(!readout.textContent.includes('6.8 米'))throw Error('wrong readout '+readout.textContent)
      return readout.textContent.split(' ')[0]
    }
    window.runRoute=(action,dt=0)=>{
      if(action==='reset'){p.reset();p.paused=true;p.sfx.enable(false)}
      if(action==='strike')g.press('light')
      if(action==='look')g.aim=heading(g.m.p,exit)
      if(action==='forward')g.setAxes(0,1)
      if(action==='stop')g.setAxes(0,0)
      if(action==='third')p.camera.choose(2)
      if(action==='first')p.camera.choose(1)
      if(action==='lookDown')p.camera.pitch=.81
      for(let t=dt;t>1e-7;t-=1/30)p.advance(Math.min(t,1/30))
      return draw()
    }
    window.discTest=()=>{
      g.setAxes(1,0)
      let samples=0
      for(let i=0;i<32;i++){
        const dir=forward(i*Math.PI/16)
        for(const offset of [.001,0,-.001,-.61,-exitRadius]){
          g.m.p.copy(exit).addScaledVector(dir,exitRadius+offset)
          if(g.canLeave()!==(offset<=0))throw Error('edge '+[i,offset])
          samples++
        }
      }
      return samples
    }
    window.earlyWalk=(x,z)=>{
      p.reset();p.paused=true;p.sfx.enable(false);g.greet()
      g.setAxes(x,z)
      let min=Infinity
      while(g.elapsed<7){
        p.advance(1/30)
        min=Math.min(min,distance(g.m.p,exit)-exitRadius)
      }
      g.setAxes(0,0)
      p.advance(2.3)
      const pose=draw()
      g.press('light')
      p.advance(.43)
      return {min,focus:pose.focus,hits:g.hits,d:pose.d}
    }
  })
  const run=async(action,dt=0)=>page.evaluate(pair=>window.runRoute(...pair),[action,dt])
  const start=await run('watch',2.48)
  assert.ok(start.d>6&&start.d<8&&!start.near)
  await shot('thought')
  assert.ok((await run('watch',10.88)).focus)
  const reply=await run('strike',17.15)
  assert.ok(reply.hits===1&&!reply.near)
  await shot('after')
  for(const mode of [1,2,3]){
    const labels=await page.evaluate(mode=>Array.from({length:8},(_,i)=>window.checkBearing(mode,i)),mode)
    if(mode!==2)assert.deepEqual(labels,['前方','右前方','右侧','右后方','后方','左后方','左侧','左前方'])
    console.log('Camera',mode,labels.join(' '))
  }
  await run('first')
  const far=await run('look',.65)
  await shot('far')
  const half=await run('forward',1.12)
  assert.ok(!half.near&&half.steps>=4)
  await shot('mid')
  // Asking too early recalls the route instead of showing a second toast.
  assert.ok(await page.$eval('.p-route',o=>o.hidden))
  await page.evaluate(()=>{
    const p=window.__session.prelude
    p.paused=false
    p.command('leave')
    p.paused=true
    p.paint()
  })
  assert.ok(!await page.$eval('.p-route',o=>o.hidden))
  // Pausing between scripted samples clears the movement axes.
  const rim=await run('forward',.74)
  assert.ok(rim.near&&rim.steps>=8)
  assert.ok(await page.$eval('.p-route',o=>o.hidden))
  assert.equal(await page.$eval('.p-guide small',o=>o.textContent),'已到达')
  await shot('inside')
  const past=await run('walk',.84)
  assert.ok(!past.near)
  for(const s of [far,half,rim,past])assert.deepEqual(s.lit,start.lit)
  assert.equal(await page.evaluate(()=>window.discTest()),160)
  console.log('Radius samples 160. Walk',JSON.stringify([far,half,rim,past]))
  const reset=await run('reset',.58)
  assert.deepEqual(reset.pos,start.pos)
  assert.equal(reset.hits,0)
  await run('look')
  await run('third',.6)
  await shot('third')
  await run('forward',1.61)
  await shot('beside')
  await run('first')
  await run('stop',.3)
  await run('lookDown')
  await shot('detail')
  for(const pair of [[0,1],[1,1],[1,0],[0,-1],[-1,0]]){
    const result=await page.evaluate(a=>window.earlyWalk(...a),pair)
    console.log(pair,result)
    assert.ok(result.min>=2*.697&&result.focus&&result.hits===1)
  }
},{width:1600,height:900})
