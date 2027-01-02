import {Matrix4,Quaternion} from 'three'
import {V,pulse,clamp,smooth} from '../scene/math.js'

// The v004 shoes are skinned to both Foot and Toe. Measure the actual
// soles in carpet space, including shape keys, instead of rotating ankles.
function sampleShoes(meshes){
  const shoes={L:[],R:[]}
  for(const mesh of meshes){
    const {position,skinIndex,skinWeight}=mesh.geometry.attributes
    const {bones}=mesh.skeleton
    for(let i=0;i<position.count;i++){
      if(position.getY(i)>.008)continue
      let l=0,r=0
      for(let j=0;j<4;j++){
        const bone=bones[skinIndex.getComponent(i,j)].name
        if(bone==='Foot_L'||bone==='Toe_L')l+=skinWeight.getComponent(i,j)
        if(bone==='Foot_R'||bone==='Toe_R')r+=skinWeight.getComponent(i,j)
      }
      if(Math.max(l,r)<.7)continue
      shoes[l>r?'L':'R'].push({mesh,i,z:position.getZ(i)})
    }
  }
  for(const points of Object.values(shoes)){
    const z=points.map(p=>p.z)
    const split=Math.min(...z)*.55+Math.max(...z)*.45
    for(const p of points)p.toe=p.z>=split
  }
  return shoes
}

export function footPlant(hero,meshes){
  const shoes=sampleShoes(meshes)
  const local=new Matrix4(),rotation=new Quaternion(),up=V(0,1,0)
  const point=V(),heel=V(),toe=V()
  function measure(points,shadow){
    let low=Infinity,nHeel=0,nToe=0
    heel.setScalar(0);toe.setScalar(0)
    for(const p of points){
      p.mesh.getVertexPosition(p.i,point).applyMatrix4(p.mesh.matrixWorld).applyMatrix4(local)
      if(p.toe){toe.add(point);nToe++}
      else {heel.add(point);nHeel++}
      low=Math.min(low,point.y)
    }
    shadow?.set(heel.x/nHeel,heel.z/nHeel,toe.x/nToe,toe.z/nToe)
    return low
  }
  return function plant(p,rug,pivot){
    const {t}=p
    const flying=rug?.platform.visible&&rug.gel.scale.x>0
    const fixed=flying?pulse(3.98,4.32,118.85,119.19,t)*(1-pulse(58.29,58.53,59.98,60.23,t)):0
    if(rug)rug.contact.strength.value=fixed
    const avoid=rug?.u?.uAvoid?.value
    if(flying){
      const {gel}=rug
      gel.updateWorldMatrix(true,false)
      local.copy(gel.matrixWorld).invert()
      // Uncouple from the rug for the jump, the shock and the dismount.
      // The rider may still turn on the carpet while it rolls and pitches.
      const dock=t<5?smooth(3.76,4.016,t):t<118?1-pulse(58.826,58.92,59.88,59.984,t):fixed
      if(dock){
        point.setFromMatrixPosition(gel.matrixWorld)
        point.y+=p.yRise
        hero.position.lerp(point,dock)
        hero.quaternion.slerp(gel.getWorldQuaternion(rotation),dock)
      }
    }
    hero.rotateY(pivot)
    hero.updateMatrixWorld(true)
    if(fixed||p.landed){
      if(p.landed)local.copy(hero.matrixWorld).invert()
      const l=measure(shoes.L,fixed?rug.contact.L.value:null)
      const r=measure(shoes.R,fixed?rug.contact.R.value:null)
      const low=Math.min(l,r)
      if(low<.002){
        const offset=-clamp(low,-.025,.025)*(p.landed?1:fixed)
        hero.position.addScaledVector(point.copy(up).applyQuaternion(hero.quaternion),offset)
        hero.updateMatrixWorld(true)
      }
    }
    if(!avoid)return
    if(!flying){avoid.setScalar(0);return}
    point.copy(hero.position).applyMatrix4(local)
    avoid.set(point.x,point.y,point.z,rug.gel.scale.x)
  }
}
