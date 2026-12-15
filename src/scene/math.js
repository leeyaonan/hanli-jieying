import { Vector3, MathUtils, Color } from 'three'

export const {clamp,lerp,degToRad:rad,radToDeg:deg}=MathUtils
export const tau=Math.PI*2
export const saturate=x=>clamp(x,0,1)
export function smooth(a,b,x) {
  const z=saturate((x-a)/(b-a))
  return z*z*(3-2*z)
}
export const pulse=(a,b,c,d,x)=>smooth(a,b,x)*(1-smooth(c,d,x))
export const bell=(center,width,x)=>Math.exp(-(((x-center)/width)**2))
export function rng(seed) {
  let a=seed>>>0
  return ()=> {
    a=(a+0x6d2b79f5)|0
    let t=Math.imul(a^(a>>>15),1|a)
    t=t+Math.imul(t^(t>>>7),61|t)^t
    return ((t^(t>>>14))>>>0)/4294967296
  }
}
export const V=(x,y,z)=>new Vector3(x,y,z)
export const C=hex=>new Color(hex)
export const U=value=>({value})
export const pi=Math.PI
export function groupUniforms(obj,prefix='u') {
  const dest={}
  for (const [k,v] of Object.entries(obj)) {
    const key=prefix+k[0].toUpperCase()+k.slice(1)
    dest[key]=U(typeof v==='string' ? C(v) : v)
  }
  return dest
}
export function updateUniforms(obj, target, prefix='u') {
  for (const [k,v] of Object.entries(obj)) {
    const key=prefix+k[0].toUpperCase()+k.slice(1)
    if(typeof v==='string') target[key].value.set(v)
    else target[key].value=v
  }
}
export {Triangle} from 'three'
