import {DataTexture,LinearFilter,RGBAFormat} from 'three'
import {saturate} from '../scene/math.js'

const n=256,spacing=22,ceiling=768
export const sampleRelief=`
uniform sampler2D uRelief;
vec3 valleySlope(vec2 xz){
  vec3 t=textureLod(uRelief,.5+xz/${n*spacing}.,0.).rgb;
  return vec3(t.r*${ceiling}.,(t.gb*255.-128.)/127.);
}
`

// A coarse, fixed map of the actual summits. Read the unpartitioned positions
// once, before culling/LOD. This field bends the flow, never the mountain.
export function valleyRelief(rocks){
  const height=new Float32Array(n*n),bank=new Float32Array(n*n)
  for(const mesh of rocks){
    const p=mesh?.geometry?.attributes.position
    if(!p)continue
    for(let i=0;i<p.count;i++){
      const y=p.getY(i)
      if(y<65)continue
      const x=Math.floor(p.getX(i)/spacing+n/2),z=Math.floor(p.getZ(i)/spacing+n/2)
      if(x<0||x>=n||z<0||z>=n)continue
      const k=z*n+x
      height[k]=Math.max(height[k],y)
    }
  }
  // Fill gaps between sparse samples, then smooth across a few cells so
  // adjacent parcels see the same slope even on a craggy silhouette.
  const inside=(margin,visit)=>{
    for(let z=margin;z<n-margin;z++)
      for(let x=margin;x<n-margin;x++)visit(z*n+x)
  }
  inside(1,k=>{
    let h=height[k]
    for(let j=-n;j<=n;j+=n)h=Math.max(h,height[k+j-1],height[k+j],height[k+j+1])
    bank[k]=h
  })
  const blur=(a,k,d)=>(6*a[k]+4*(a[k-d]+a[k+d])+a[k-2*d]+a[k+2*d])/16
  for(let i=0;i<2;i++){
    inside(2,k=>{height[k]=blur(bank,k,1)})
    inside(2,k=>{bank[k]=blur(height,k,n)})
  }
  const pixels=new Uint8Array(n*n*4)
  inside(2,k=>{
    const slope=d=>Math.round(127*Math.max(-1,Math.min(1,(bank[k+d]-bank[k-d])/185)))+128
    pixels[4*k]=255*saturate(bank[k]/ceiling)
    pixels[4*k+1]=slope(1)
    pixels[4*k+2]=slope(n)
    pixels[4*k+3]=255
  })
  const map=new DataTexture(pixels,n,n,RGBAFormat)
  map.name='青环 · 峰高与坡向'
  map.minFilter=map.magFilter=LinearFilter
  map.needsUpdate=true
  return map
}
