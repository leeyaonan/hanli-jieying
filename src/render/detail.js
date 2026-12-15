import {MeshoptSimplifier as simplify} from 'meshoptimizer/meshopt_simplifier.module.js'
import {BufferAttribute} from 'three'

// The wasm implementation ships in the local module. Without WebAssembly
// the renderer can still use the complete original indices everywhere.
let supported=!!simplify.supported
// A host can block compilation even when the WebAssembly API is present.
export const readyForDetail=supported?simplify.ready.catch(()=>{supported=false}):Promise.resolve()
function attribute(source,data){
  const A=source.array.constructor
  return new BufferAttribute(data instanceof A?data:new A(data),1)
}
export function actorDetail(g,crowd,arm){
  const {position,normal,uv}=g.attributes
  const original=g.index
  if(!supported||!uv||!normal||position.isInterleavedBufferAttribute||
    !(position.array instanceof Float32Array)||original.count<4500)return [original,original]
  // Collapses follow actual edges and respect UV seams. Retained vertices
  // reference the original normals, UVs, joint weights and all masks.
  const attributes=new Float32Array(position.count*5)
  for(let i=0,j=0;i<position.count;i++){
    attributes[j++]=normal.getX(i);attributes[j++]=normal.getY(i);attributes[j++]=normal.getZ(i)
    attributes[j++]=uv.getX(i);attributes[j++]=uv.getY(i)
  }
  const weights=[.008,.008,.008,.043,.043]
  const indices=new Uint32Array(original.array)
  function limit(ratio,error) {
    const target=Math.floor(original.count/3*ratio)*3
    const [list]=simplify.simplifyWithAttributes(indices,position.array,3,attributes,5,weights,null,
      target,error,['ErrorAbsolute'])
    return attribute(original,list)
  }
  if(crowd)return [limit(.326,.0065),limit(.158,.018)]
  if(arm)return [limit(.093,.0017),limit(.042,.004)]
  return [limit(.146,.003),limit(.067,.009)]
}
// Adjacent chunks may be drawn at different resolutions. Lock every edge
// vertex on their borders so a lower tier never opens up the cliff.
export function stoneDetail(g){
  const original=g.index
  const options={original,other:original,error:Infinity}
  if(!supported||original.count<3200)return options
  const target=Math.floor(original.count*.31/3)*3
  const [list,error]=simplify.simplify(new Uint32Array(original.array),
    g.attributes.position.array,3,target,7,['LockBorder','Sparse','ErrorAbsolute'])
  if(list.length<original.count*.89){
    options.other=attribute(original,list)
    options.error=error
  }
  return options
}
