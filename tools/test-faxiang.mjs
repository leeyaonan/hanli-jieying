// Exercise real, reversible scene samples through the development-only QA API.
import assert from 'node:assert/strict'
import {writeFile} from 'node:fs/promises'
import {join} from 'node:path'
import {createServer} from 'vite'
import {check} from './prologue/browser.mjs'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false}})
await server.listen()
const url='http://127.0.0.1:'+server.httpServer.address().port+'/?qa'
try{
  await check(async({page,shot,dir})=>{
    const report=await page.evaluate(async()=>{
      const {score}=await import('/src/timeline/score.js')
      const {shotAt}=await import('/src/characters/faxiang/机位.js')
      const start=score.byKey.get('S125').cueIn
      const {fx,stage,seek}=window.__main
      const {actor}=fx
      const times={}
      for(let step=0;step<1348;step++){
        const frame=18487+step,local=step/25
        const time=score.toPlayhead(start+local),track=score.at(time)
        if(track.original!==frame||track.shot.key!=='S'+shotAt(local)||Math.abs(track.cue-start-local)>1e-7){
          throw Error('Mismatched cue at '+frame)
        }
        times[frame]=time
      }
      const bloom=()=>[stage.bloom.strength,stage.bloom.radius,stage.bloom.threshold]
      window.sampleFX=(frame,view)=>{
        const time=times[frame]??(frame<18487?score.byKey.get('S125').start-.001:score.byKey.get('afterword').start)
        const {pos,fov,rotation,calls,triangles}=seek(time,view)
        const active=fx.active
        const {uHasSolid,uHasLower}=actor.common
        if(![...pos,...rotation.slice(0,3),fov,...actor.bones.image.data].every(Number.isFinite)){
          throw Error('Non-finite transform at '+frame)
        }
        return {frame,view,time,active,bloom:bloom(),fxaa:stage.smoothEdges.enabled,visible:stage.s.uVis.value,
          pos,rotation,fov,calls,triangles,depth:[uHasSolid.value,uHasLower.value],
          take:active?actor.take:null,t:active?actor.time:null,origin:actor.root.position.toArray(),scale:actor.root.scale.x,
          error:stage.renderer.getContext().getError()}
      }
      return {release:actor.config.release,bloom:bloom(),meshes:actor.meshes.length,bones:actor.sk.bones.length,frames:Object.keys(times).length}
    })
    assert.equal(report.release,'v034')
    assert.equal(report.frames,1348)
    assert.equal(report.meshes,79)
    assert.equal(report.bones,188)
    console.log('OK · 1,348 original frames, 12 shots, 79 meshes, 188 bones')
    const rows=[]
    const poses=new Map()
    const sample=async(frame,view,save=true)=>{
      const row=await page.evaluate((f,v)=>window.sampleFX(f,v),frame,view)
      const active=frame>=18487&&frame<=19834
      assert.equal(row.active,active)
      assert.equal(row.fxaa,active)
      assert.equal(row.error,0)
      assert.deepEqual(row.bloom,active?[.33,.51,.72]:report.bloom)
      if(active){
        const terrace=view===1||view===4
        assert.equal(row.take,terrace?'FX29':'FX28')
        assert.ok(Math.abs(row.t-(frame-18487)/25)<1e-7)
        assert.ok(Math.abs(row.scale-(terrace?2250:1037.76))<1e-6)
        if(frame===18772)assert.deepEqual(row.depth,[1,1])
      }else assert.equal(row.visible,0)
      if(frame===18772&&(view===1||view===5)){
        const pose=await page.evaluate(()=>Array.from(window.__main.fx.actor.bones.image.data))
        if(poses.has(view))assert.deepEqual(pose,poses.get(view),'Restore the full skinning pose on seek')
        else poses.set(view,pose)
      }
      rows.push(row)
      if(save)await shot('F'+frame+'-'+view)
      return row
    }
    await sample(18486,1,false)
    await sample(18487,5,false)
    // The near camera used to follow the bowed head into a peak at 03:21.
    const rise=await sample(18641,3)
    assert.ok(rise.pos[2]>1200,'Stay on the outer rail before the head clears the mountain')
    await sample(18704,3)
    for(const frame of [18718,18772,18877,18925,18955,19148,19175,19344,19399,19545,19639,19745]){
      for(const view of [1,5])await sample(frame,view)
    }
    for(const view of [2,3,4])await sample(18772,view)
    for(const view of [2,3,4])await sample(19399,view)
    assert.ok(poses.get(1).some((v,i)=>Math.abs(v-poses.get(5)[i])>.001),'Two distinct performances')
    await sample(19834,5,false)
    await sample(19835,5,false)
    for(const view of [1,5]){
      const previous=rows.find(r=>r.frame===18772&&r.view===view)
      const next=await sample(18772,view,false)
      assert.deepEqual(next,previous,'Restoring the same cut after a seek')
    }
    await sample(18486,1,false)
    await writeFile(join(dir,'frames.json'),JSON.stringify({...report,rows},null,2))
    console.log('OK · '+rows.length+' samples, 5 cameras, both depth layers, end and reverse seek')
  },{url,width:1280,height:720})
}finally{await server.close()}
