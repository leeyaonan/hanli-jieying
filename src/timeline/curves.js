import {clamp,lerp} from '../scene/math.js'

// Slope-limited Hermite interpolation for irregular time spacing. No
// overshoot at a stop, no position jumps when seeking either way.
function slope(k,j,d) {
  const a=k[j-1],b=k[j],c=k[j+1]
  if(!a||!c)return 0
  const l=b[0]-a[0],r=c[0]-b[0]
  const x=(b[d]-a[d])/l,y=(c[d]-b[d])/r
  return x*y<=0?0:3*(l+r)/((l+2*r)/x+(2*l+r)/y)
}
export function curve(keys,t,d=1) {
  if(t<=keys[0][0])return keys[0][d]
  if(t>=keys.at(-1)[0])return keys.at(-1)[d]
  const i=keys.findLastIndex(a=>a[0]<=t),a=keys[i],b=keys[i+1]
  const h=b[0]-a[0],u=(t-a[0])/h
  const k0=slope(keys,i,d),k1=slope(keys,i+1,d)
  return lerp(a[d],b[d],u*u*(3-2*u))+h*u*(1.-u)*((1-u)*k0-u*k1)
}
export function sample3(dst,keys,t,start=1) {
  return dst.set(curve(keys,t,start),curve(keys,t,start+1),curve(keys,t,start+2))
}
export function linear(keys,t,index=1) {
  const i=clamp(keys.findLastIndex(a=>a[0]<=t),0,keys.length-2)
  const a=keys[i],b=keys[i+1]
  return lerp(a[index],b[index],clamp((t-a[0])/(b[0]-a[0]),0,1))
}
