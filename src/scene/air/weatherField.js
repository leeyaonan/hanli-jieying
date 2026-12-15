import * as T from 'three'
import {rng} from '../math.js'
// Tileable density octaves plus optical depth along the sunny side. Sample
// the same strata with moving coordinates in the fragment shader. No images.
export function weatherField(){
  const n=128,sz=n*n*n,r=rng(55278)
  const out=new Uint8Array(sz*4),values=new Float32Array(sz)
  const table=Float32Array.from({length:65536},()=>r())
  function octave(scale,w) {
    const lo=[],hi=[],factor=[]
    for(let i=0;i<n;i++){
      const x=i*scale/n,t=x-Math.floor(x)
      lo[i]=Math.floor(x);hi[i]=(lo[i]+1)%scale
      factor[i]=t*t*(3.-2.*t)
    }
    for(let z=0,k=0;z<n;z++)for(let y=0;y<n;y++) {
      const m0=lo[z]*19699+lo[y]*331,m1=lo[z]*19699+hi[y]*331
      const m2=hi[z]*19699+lo[y]*331,m3=hi[z]*19699+hi[y]*331
      const f=factor[y],g=factor[z]
      for(let x=0;x<n;x++,k++){
        const a=lo[x],b=hi[x],h=factor[x]
        const p=(1-h)*table[(a+m0)&65535]+h*table[(b+m0)&65535]
        const q=(1-h)*table[(a+m1)&65535]+h*table[(b+m1)&65535]
        const u=(1-h)*table[(a+m2)&65535]+h*table[(b+m2)&65535]
        const v=(1-h)*table[(a+m3)&65535]+h*table[(b+m3)&65535]
        const value=(p+(q-p)*f)*(1-g)+(u+(v-u)*f)*g
        values[k]+=value*w
        if(scale===13)out[4*k+1]=value*255
      }
    }
  }
  octave(5,.388);octave(9,.275);octave(13,.147);octave(27,.107);octave(64,.083)
  const at=(x,y,z)=>values[(x&127)+128*(y&127)+16384*(z&127)]
  for(let z=0,i=0;z<n;z++)for(let y=0;y<n;y++)for(let x=0;x<n;x++,i++) {
    out[4*i]=Math.min(255,Math.max(0,(values[i]-.12)*344))
    out[4*i+2]=Math.min(255,Math.max(0,(.56*at(x+2,y+2,z-1)+.28*at(x+6,y+5,z-3)+.16*at(x+10,y+9,z-5)-.12)*344))
    out[4*i+3]=r()*256
  }
  const tex=new T.Data3DTexture(out,n,n,n)
  tex.wrapR=tex.wrapS=tex.wrapT=T.RepeatWrapping
  tex.magFilter=tex.minFilter=T.LinearFilter
  tex.needsUpdate=true
  return tex
}
