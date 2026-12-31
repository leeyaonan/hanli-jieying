// 耳后 06 是早期保留的水平封口，表面最高点为 896 mm。
// 两侧短束由髻根向下，绕过耳廓，再接前束。根随 Head，尾端服从 06 的真实分权。
// 控制点在静置三维局部空间，毫米。其间的细发不改变颊、耳或下颏几何。
const guides=[
 [39,.51,.83,[[38,937,2],[43,923,-2],[45,912,0],[47,898,5],[49,889,15],[50,880,22],[49,862,26],[51,843,22]]],
 [28,.33,.75,[[36,926,5],[39,913,8],[42,902,13],[44,896,17],[44,888,23],[45,878,27],[47,868,30],[48,854,31]]],
 [21,.55,.67,[[41,944,-7],[46,923,-9],[48,909,-4],[50,895,-2],[52,883,3],[53,872,11],[54,863,24],[51,854,32]]],
 [26,.49,.63,[[39,951,45],[46,940,39],[45,928,34],[44,917,32],[43,902,29],[43,890,26],[44,883,20]]],
 [16,.28,.43,[[40,943,43],[46,936,38],[48,923,33],[46,913,29],[43,908,27],[42,899,26]]]
]
export function ears({T,data,idx,meshes,random}){
 const rnd=random(251890),a=meshes.find(o=>o.userData.part===6).geometry.attributes
 const head=meshes.find(o=>o.userData.part===75).geometry.attributes.skinIndex.getX(0)
 const points=[]
 for(let i=0;i<a.position.count;i++){
  const p=new T.Vector3().fromBufferAttribute(a.position,i)
  if(p.y<.839||Math.abs(p.x)<.035)continue
  points.push([i,p])
 }
 let count=0
 for(const side of [-1,1])for(const [n,light,breadth,row] of guides){
  const curve=new T.CatmullRomCurve3(row.map(([x,y,z])=>new T.Vector3(x*side,y,z).multiplyScalar(.001)))
  const samples=[]
  for(let j=0;j<=24;j++){
   const p=curve.getPoint(j/24)
   let dist=.00042,nearest=null
   for(const [i,v] of points){
    const d=v.distanceToSquared(p)
    if(d<dist){dist=d;nearest=i}
   }
   samples.push([p,nearest])
  }
  for(let i=0;i<n;i++){
   const seed=rnd(),curl=rnd()*6.283,glint=.36*rnd()+light*(.22+.86*rnd())
   const offset=(i+.7*rnd())/n-.5
   const rad=(.00019+.00071*rnd()**2)*breadth
   const paths=samples.map(([p])=>p.clone())
   for(let j=0;j<=24;j++){
    const p=paths[j],t=j/24,h=Math.sin(Math.PI*t)
    p.x+=side*(.00068*Math.cos(8.1*t+curl)+.0046*(seed-.43))*h
    p.y+=.006*offset+.00072*Math.sin(9.1*t+curl)
    p.z+=.0098*offset+.0013*h*Math.sin(10.1*t+curl)
   }
   const base=data.position.length/3
   for(let j=0;j<=24;j++){
    const p=paths[j],k=samples[j][1]
    const h=paths[Math.min(24,j+1)].clone().sub(paths[Math.max(j-1,0)]).normalize()
    for(const sign of [-1,1]){
     data.position.push(p.x,p.y,p.z);data.fibre.push(h.x,h.y,h.z)
     data.grain.push(seed,glint,breadth);data.twist.push(j/24,sign,rad,-.000433)
     if(p.y>.896||k===null){data.joints.push(head,0,0,0);data.weights.push(1,0,0,0)}
     else for(let l=0;l<4;l++){
      data.joints.push(a.skinIndex.getComponent(k,l));data.weights.push(a.skinWeight.getComponent(k,l))
     }
    }
    if(j>0){const v=base+2*j;idx.push(v-2,v-1,v,v,v-1,v+1)}
   }
   count++
  }
 }
 return count
}
