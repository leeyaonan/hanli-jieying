import * as T from 'three'
import {actor,getMuV4,useJadeFlask} from './asset.js'
import {muMotion} from './mu-motion.js'
import {flask,loadContact} from './flask.js'
import {pourWine} from '../effects/wine.js'
import {footPlant} from './footing.js'
import {V,rad,pi} from '../scene/math.js'
import {curve} from '../timeline/curves.js'
import {edit} from '../timeline/score.js'

export async function createMu({s,scene}){
  const [{scene:root,animations},contact,prop]=await Promise.all([
    getMuV4(),loadContact(),useJadeFlask?actor('jade_flask'):null,
  ])
  const hero=new T.Group()
  hero.name='慕沛灵 v004';hero.add(root)
  const body={},meshes=[],excluded=[]
  root.traverse(o=>{
    if(o.isBone)body[o.name]=o
    if(!o.isSkinnedMesh)return
    o.frustumCulled=false
    o.castShadow=o.receiveShadow=true
    meshes.push(o)
    for(let node=o;node;node=node.parent){
      if(!node.userData.mplFirstPersonExclude)continue
      excluded.push(o)
      break
    }
  })
  // The camera can move through the face when the user switches views.
  // Keep the original hands and sleeves on this same skeleton in every shot.
  // Hiding the head mesh entirely would also cut its shadow off the rug.
  // Silence only its colour/depth pass. Keep the standard shadow material
  // and never edit the shared geometry, or a material used by the sleeves.
  const mask=new T.MeshBasicMaterial({colorWrite:false,depthWrite:false,depthFunc:T.NeverDepth})
  const originals=excluded.map(mesh=>mesh.material)
  const fabric={update(inside){
    for(let i=0;i<excluded.length;i++)excluded[i].material=inside?mask:originals[i]
  }}
  const right={wrist:body.Hand_R,joints:{Index3:body.Index3_R,Middle3:body.Middle3_R}}
  const left={wrist:body.Hand_L}
  const vessel=flask(body.Grip_R,s,contact,prop)
  // Grip_R includes the full local grip transform for the jade gourd.
  vessel.group.position.setScalar(0)
  vessel.group.quaternion.identity()
  const pose=muMotion(root,animations,body,meshes)
  // Bake each detached bead's launch point once in the rider's frame.
  // Its trajectory must survive direct seeks into the end of the pour.
  const drops=edit.arms.lastDrops.map((row,i)=>{
    pose({t:edit.arms.wine[3]+.006+i*.048})
    body.Grip_R.updateWorldMatrix(true,false)
    return {start:V(0,.0938,0).applyMatrix4(body.Grip_R.matrixWorld),duration:row[3]}
  })
  const wine=pourWine(scene,s,hero,vessel.group,body.Head,body.Lip,drops)
  const plant=footPlant(hero,meshes)
  const eye=V(),head=V()
  scene.add(hero)
  function update(p,{first=false,rug,speak=0}={}){
    const {t}=p
    const pivot=rad(curve(edit.posture.pivot,t))
    p.direction=p.heading+pivot
    hero.position.copy(p.p)
    hero.position.y+=p.yRise
    hero.rotation.set(0,p.heading+pi,-p.bank*.903,'YXZ')
    const lips=pose(p,speak)
    vessel.update(t)
    plant(p,rug,pivot)
    fabric.update(first)
    wine(t,lips)
    body.Eyes.getWorldPosition(eye)
    head.set(0,.1,.04).applyMatrix4(body.Head.matrixWorld)
    return eye
  }
  const woman={root,meshes,animations}
  return {hero,body,eye,head,right,left,woman,vessel,fabric,update}
}
