import {V,tau,C,rng} from '../math.js'

// A hipped roof, sampled in strips. The ridge can be lengthened into
// two gables. Tile caps and the separate cornice follow the same surface.
export function eaves(out,trim,x,y,z,halfW,halfD,rise,overhang,caps=12,rotation=0,bronze=false) {
  const cs=Math.cos(rotation),sn=Math.sin(rotation)
  const ridgeW=Math.max(0.,halfW-halfD)
  const ridgeD=Math.max(0.,halfD-halfW)
  const edges=[[1,1],[-1,1],[-1,-1],[1,-1]]
  const scale=Math.min(halfW,halfD)
  const border=scale*.035
  const dark=bronze?0x3c4140:0x242d35,light=bronze?0x71674f:0x49535a
  const rim=bronze?0x836b4b:0x83533c
  for(let side=0;side<4;side++){
    const a=edges[side],b=edges[(side+1)%4]
    const rib=side%2===0?halfW:halfD
    function dot(u,v,dy=0){
      const w=halfW*(1.-v)+ridgeW*v,d=halfD*(1.-v)+ridgeD*v
      const px=w*(a[0]+(b[0]-a[0])*u),pz=d*(a[1]+(b[1]-a[1])*u)
      const bias=Math.pow(Math.abs(2*u-1),Math.max(2.1,4.1*rib/scale))
      const height=(.22*v+.78*v*v)*rise+overhang*bias*(1-v)**3
      return V(x+cs*px+sn*pz,y+height+dy,z+cs*pz-sn*px)
    }
    const lines=Math.ceil(caps*rib/scale)
    out.sheet(Math.max(12,lines),6,(a,b)=>dot(a,b).toArray(),dark,true)
    out.sheet(Math.max(12,lines),1,(a,b)=>dot(a,0,-border*b*2.11).toArray(),rim)
    out.sheet(Math.max(12,lines),2,(a,b)=>dot(a,b*.33,-border*2.11).toArray(),bronze?0x453627:0x4c2a1f)
    for(let j=0;j<lines;j++){
      const u=j/lines
      const width=border*(j===0?1.89:.71)
      const col=j===0?rim:light
      for(let k=0;k<4;k++) {
        const a=dot(u,k/4,0),b=dot(u,(k+1)/4,0)
        if(a.distanceTo(b)>.002)trim.link(a,b,width,col,5)
      }
      if(!j) {
        const top=dot(0,0)
        trim.arc([dot(0,.38,border),dot(0,.16,border),top,
          V(x+(top.x-x)*1.045,top.y+overhang*.43,z+(top.z-z)*1.045)],width,rim,6,6)
      }
    }
  }
  if(ridgeW+ridgeD>0){
    const a=V(x-ridgeW*cs-ridgeD*sn,y+rise,z+ridgeW*sn-ridgeD*cs)
    const b=V(2*x-a.x,y+rise,2*z-a.z)
    trim.link(a,b,border*1.67,light,7)
    for(const p of [a,b])trim.radial(p.x,p.y,p.z,[[.21*scale,-.044*scale],[.04*scale,.06*scale],[.021*scale,.128*scale],[0,.163*scale]],rim,7)
  }
}

export function canopy(out,trim,x,y,z,w,h,bronze=false){
  eaves(out,trim,x,y,z,w,w,h,w*.236,Math.max(6,Math.floor(w*5.26)),Math.PI/4,bronze)
  const unit=w*.134
  for(const [dy,sz] of [[0,1.16],[1.34,.93],[2.42,.58]]){
    trim.radial(x,y+h+unit*dy,z,[[unit*.54*sz,0],[unit*sz,.47*unit*sz],[unit*.944*sz,unit*.876*sz],[0,unit*1.711*sz]],0x97754c,9)
  }
}

export function gallery(rock,timber,tile,verge,x,z,w,d,angle,levels,gate=false){
  const sn=Math.sin(angle),cs=Math.cos(angle)
  const hx=(x0,z0)=>x+cs*x0+sn*z0
  const hz=(x0,z0)=>z+cs*z0-sn*x0
  function box(b,u,y,v,X,Y,Z,c){b.cube(hx(u,v),y,hz(u,v),X,Y,Z,c,angle)}
  const n=Math.max(3,Math.round(w/5.76))
  const random=rng(Math.floor(x*123+32652))
  box(rock,0,.189,0,w+1.91,.679,d+1.58,0x948875)
  for(let i=0;i<4;i++)box(rock,0,.065*i,d*.5+2.26-i*.43,w*.759,.127*(i+1),.46,0xb4aa9a)
  let floor=.53
  for(let j=0;j<levels;j++){
    const dx=w-3.6*j,dz=d-1.57*j
    const h=(gate?8.23:5.46)*(j>0?.807:1)
    const span=dx/n
    const height=floor+h
    if(!gate||j>0){
      box(timber,0,floor+h*.48,-dz*.244,dx*.94,h*.96,dz*.48,0x3c2724)
    }
    for(const sign of [-1,1]){
      const v=sign*dz*.411
      box(timber,0,height-.54,v,dx+1.171,.463,.33,0x6f3825)
      box(verge,0,height-.21,v,dx+1.27,.176,.365,0xb57732)
      box(timber,0,height-.883,v,dx+.46,.186,.32,0x783c24)
      for(let k=0;k<=n;k++){
        const u=-dx*.5+k*span
        const X=hx(u,v),Z=hz(u,v)
        const radius=gate?.337:.267
        rock.column(X,floor,Z,radius*1.33,.42,0xa59a86,9)
        timber.column(X,floor+.412,Z,radius,h-.412,0x653625,11)
        for(const y of [height-1.06,height-.853,floor+.487])
          verge.column(X,y,Z,radius*1.15,.109,0xb99751,10)
        box(timber,u,height-.96,v,1.564,.295,.739,0x4b291b)
        box(timber,u,height-.622,v,2.14,.326,1.46,0x572b21)
        if(k===n||sign<0)continue
        if(!gate||j>0){
          const xMid=u+span*.5
          box(timber,xMid,floor+h*.45,.071,span*.89,h*.637,.139,0x211b1b)
          box(timber,xMid,floor+h*.56,.176,span*.813,h*.39,.081,random()>.54?0x5e4938:0x372d28)
          for(let k=0;k<=7;k++)
            box(timber,xMid+span*(k/7-.5)*.841,floor+h*.49,.241,.091,h*.59,.114,0x674328)
          for(const f of [.237,.35,.408,.641,.706,.784])
            box(timber,xMid,floor+h*f,.235,span*.904,.076,.161,0x55301f)
        }
        if(j>0||k===0||k===n-1){
          for(const y0 of [.19,.65,.91])
            box(timber,u+span*.5,floor+y0,v+.109,span,.11,.114,0x813b20)
          for(let a=0;a<4;a++)box(timber,u+a*.25*span,floor+.43,v+.109,.114,1.22,.119,0x793827)
        }
      }
    }
    box(timber,0,height-.1,0,dx+.41,.51,dz+.436,0x3d2416)
    const top=j===levels-1
    const rise=top?Math.min(5.82,.39*dz):1.97
    eaves(tile,verge,x,height,z,dx*.5+2.28,dz*.5+1.88,rise,1.377,14,angle)
    floor=height+rise*.71
    if(!top)box(timber,0,floor+.215,0,dx-.71,.485,dz-.86,0x5d3324)
  }
}
