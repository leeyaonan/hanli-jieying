// Bind by authored take ID. The shared GLB also contains all film takes.
const plazaIds=['01','04','05','07','11','12','15']
export function plazaTakes(animations){
  return plazaIds.map(id=>{
    const clip=animations.find(a=>a.name.startsWith('MPL_'+id+'_'))
    if(!clip)throw Error('序章缺少动作 MPL_'+id)
    return clip
  })
}
