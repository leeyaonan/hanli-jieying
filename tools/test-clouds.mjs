// Match the wide flight view, including a sustained drop to 62.1% scale.
// Capture the actual canvas in the render tick, before browser resampling.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createServer} from 'vite'
import {check} from './prologue/browser.mjs'

// Measure the old interleaved-gradient pattern on nine translucent banks.
// Project onto its diagonal frequency at both atlas sizes. A Hann window
// excludes sharp features just outside each patch. WebGL reads bottom up.
function probeFlight(options){
  const shot=window.cloudShot(options)
  const {stage,volume}=window.__main
  const gl=stage.renderer.getContext(),w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
  const banks=[[1416,452],[1006,717],[718,535],[464,563],[924,594],[819,465],[760,630],[1196,523],[1090,680]]
  const n=96,weight=Array.from({length:n},(_,i)=>.5-.5*Math.cos(2*Math.PI*i/(n-1)))
  const norm=weight.reduce((a,b)=>a+b)**2
  const patches=banks.map(([x,y])=>{
    const pixels=new Uint8Array(n*n*4)
    gl.readPixels(x-n/2,h-y-n/2,n,n,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
    return pixels
  })
  const alias=f=>f-Math.round(f)
  function amplitude(width,height){
    const fx=alias(52.982*.06711056)*width/w,fy=alias(52.982*.00583715)*height/h
    let sum=0
    for(const pixels of patches){
      let re=0,im=0
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const green=pixels[4*(y*n+x)+1]*weight[x]*weight[y]
        const phase=2*Math.PI*(fx*x+fy*y)
        re+=green*Math.cos(phase)
        im+=green*Math.sin(phase)
      }
      sum+=Math.hypot(re,im)/norm
    }
    return sum/patches.length
  }
  const grid=[amplitude(392,187),amplitude(volume.atlas.width,volume.atlas.height)]
  return {...shot,grid,error:shot.error||gl.getError()}
}

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false}})
await server.listen()
const url='http://127.0.0.1:'+server.httpServer.address().port+'/?qa'
try{
  await check(async({page,dir})=>{
    await page.setViewport({width:1875,height:895,deviceScaleFactor:2})
    await page.evaluate(()=>{
      const {stage,volume,seek}=window.__main
      stage.resize()
      window.cloudShot=({time=5.469,continuous=false,quality,scale,view=1,yaw=0,pitch=0,save=false})=>{
        if(quality!==undefined)stage.setQuality(quality)
        if(scale!==undefined)stage.scale(scale)
        const {pos,rotation,fov}=seek(time,view,{first:{yaw,pitch},continuous})
        const gl=stage.renderer.getContext()
        return {pos,rotation,fov,scene:stage.dimensions(),clouds:[volume.atlas.width,volume.atlas.height],
          active:stage.s.uJourney.value>.002,dt:volume.u.uCloudDelta.value,aa:stage.smoothEdges.enabled,
          error:gl.getError(),image:save?stage.renderer.domElement.toDataURL():null}
      }
    })
    const rows=[]
    async function sample(options={},name){
      const capture={...options,save:!!name}
      const {image,...row}=name==='flight'
        ?await page.evaluate(probeFlight,capture)
        :await page.evaluate(q=>window.cloudShot(q),capture)
      assert.equal(row.error,0)
      rows.push({name,options,...row})
      if(name)await writeFile(join(dir,name+'.png'),Buffer.from(image.split(',')[1],'base64'))
      return {...row,image}
    }
    const first=await sample({scale:.621},'flight')
    assert.deepEqual(first.scene,[1192,570])
    assert.deepEqual(first.clouds,[477,228])
    // Original build measured 1.30 in 8-bit green levels, now about 0.11.
    assert.ok(Math.max(...first.grid)<.55,'Diagonal cloud pattern: '+first.grid)
    assert.equal(first.aa,true)
    assert.equal(first.dt,0)
    const next=await sample({time:5.486,continuous:true})
    assert.ok(Math.abs(next.dt-.017)<1e-6)
    // Pausing, backwards scrubs, long jumps, camera cuts and resizing
    // must not blend stale cloud data back into the current frame.
    for(const options of [
      {time:5.496},{time:5.475,continuous:true},{time:38.72,continuous:true},
      {time:38.74,view:4,continuous:true},{time:38.76,view:4,scale:.45,continuous:true},
    ])assert.equal((await sample(options)).dt,0,JSON.stringify(options))
    assert.equal((await sample({time:123.4})).active,false)
    assert.equal((await sample({time:5.452,continuous:true})).dt,0)
    assert.equal((await sample({quality:0,scale:1})).aa,false)
    assert.equal((await sample({quality:1,scale:.621})).aa,true)
    assert.deepEqual((await sample({quality:2,scale:.382})).clouds,[215,103])
    assert.deepEqual((await sample({scale:1},'full')).clouds,[707,337])
    await sample({scale:.621,pitch:21},'sky')
    await sample({yaw:26},'peaks')
    await sample({time:84.6},'wave')
    await sample({time:190.33},'return')
    const repeat=await sample({},'repeat')
    assert.ok(first.image===repeat.image,'Repeated seek must reproduce the same pixels')
    await writeFile(join(dir,'clouds.json'),JSON.stringify(rows,null,2))
    console.log('OK · '+rows.length+' samples, history rejection, fixed camera, repeatable pixels')
  },{url,width:1875,height:895})
}finally{await server.close()}
