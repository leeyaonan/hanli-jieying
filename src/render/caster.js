import {actorDetail} from './detail.js'

export function casterIndex(stage,mu,crowd){
  const cache=new Map()
  const status={compact:null,counts:[]}
  function add(mesh){
    const g=mesh.geometry
    if(!g.index||g.groups.length||!mesh.castShadow)return
    let entries=cache.get(g.attributes.position)
    if(!entries){
      entries=actorDetail(g,mesh.isInstancedMesh,!!g.attributes._tones)
      cache.set(g.attributes.position,entries)
    }
    const [reduced,distant]=entries
    const original=g.index
    const prepare=mesh.onBeforeShadow,restore=mesh.onAfterShadow
    status.counts.push([mesh.name,original.count/3,reduced.count/3,distant.count/3])
    // A visible person subtending e.g. 24 pixels need not submit the same
    // number of triangles as a close-up. Use the nearest member in a
    // batch, conservatively allowing for reach and foreshortening. Keep
    // the complete geometry for every close shot, including first person.
    function height(eye){
      const distance=mesh.isInstancedMesh?mesh.userData.nearest:
          eye.position.distanceTo(mu.hero.position)-2.06
      return stage.s.uCss.value.y*eye.projectionMatrix.elements[5]/Math.max(.001,distance)
    }
    const before=mesh.onBeforeRender,after=mesh.onAfterRender
    mesh.onBeforeRender=function(renderer,scene,eye,geometry,material,group){
      before.call(this,renderer,scene,eye,geometry,material,group)
      if(eye!==stage.camera)return
      const pixels=height(eye)
      const budget=stage.s.uHigh.value<.83?1:.42
      geometry.index=pixels<=80*budget?distant:pixels<=173*budget?reduced:original
    }
    mesh.onAfterRender=function(renderer,scene,eye,geometry,material,group){
      geometry.index=original
      after.call(this,renderer,scene,eye,geometry,material,group)
    }
    mesh.onBeforeShadow=function(renderer,object,eye,light,geometry,material,group){
      prepare.call(this,renderer,object,eye,light,geometry,material,group)
      // While she flies alone the sunlight follows a much smaller square.
      const texel=2/light.projectionMatrix.elements[0]/stage.sky.sun.shadow.mapSize.width
      if(!(status.compact??(stage.s.uHigh.value<.83)))return
      const pixels=height(eye)
      if(pixels<=80&&(!mesh.isInstancedMesh||mesh.userData.nearest<Infinity))geometry.index=distant
      else if(texel>.009||pixels<=173)geometry.index=reduced
    }
    mesh.onAfterShadow=function(renderer,object,eye,light,geometry,material,group){
      geometry.index=original
      restore.call(this,renderer,object,eye,light,geometry,material,group)
    }
  }
  mu.hero.traverse(m=>{if(m.isSkinnedMesh)add(m)})
  for(const place of crowd.byPlace)for(const {batch} of place.batches)add(batch)
  return status
}
