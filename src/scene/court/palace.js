import * as T from 'three'
import {craft,patina} from './build.js'
import {V,tau} from '../math.js'
import {censer} from './censer.js'
import {gallery,canopy} from './roof.js'
import {standards} from './standards.js'

function marble(out,x,z,height){
  // Stone column and two helical leaf mouldings from #9158.
  out.radial(x,0,z,[[.61,.008],[.61,.294],[.473,.401],[.48,.522],[.427,.68],[.38,.697],[.348,height-.857],[.394,height-.826],[.424,height-.58],[.481,height-.54],[.51,height-.4],[.457,height-.262]],0xc8b99d,22)
  for(let i=0;i<2;i++){
    const samples=[]
    for(let n=0;n<49;n++){
      const a=tau*(i*.5+n/8)
      samples.push(V(x+.359*Math.cos(a),.74+n*(height-1.58)/48,z+.359*Math.sin(a)))
    }
    out.arc(samples,i===0?.052:.029,0xab9a79,108,6)
  }
  out.cube(x,height-.29,z,1.06,.239,1.06,0xbfad96)
  out.cube(x,height-.124,z,1.273,.177,1.273,0xe3d2b9)
}
export function buildPalace(site,s,maps){
  const area=site.area
  const stone=craft(area,'石座与云柱'),posts=craft(area,'长廊与门楣')
  const roof=craft(area,'重檐'),trim=craft(area,'瓦脊与檐帽')
  const altar=new T.Group()
  altar.scale.setScalar(.804)
  area.add(altar)
  const steps=craft(altar,'炉下三阶'),cap=craft(altar,'熏炉檐'),brass=craft(altar,'熏炉脊')
  censer(altar,s,steps,cap,brass,maps)
  steps.bake(patina(s,.043,.7))
  cap.bake(patina(s,.191,.56))
  brass.bake(patina(s,.326,.478))
  const gates=[
    [-38,-23,19.6,12.1,1.571,3,false],
    [-38,-6.66,11.8,7.43,1.571,1,true],
    [-38,8.2,14.16,8.4,1.571,2,false],
    [-37,22,12.81,7.4,1.571,1,true],
    [-19.7,34.2,28.1,4.71,2.61,1,false],
    [4.21,36.123,21.41,4.98,3.22,1,false],
    [25.3,29.91,15.63,10.1,-2.31,2,true],
    [-11.22,-37.64,29.1,5.,.22,1,false],
    [15.244,-38.71,23.11,8.51,-.284,2,false],
    [32.36,-25.712,16.83,8.117,-.931,1,false]
  ]
  for(const g of gates)gallery(stone,posts,roof,trim,...g)
  const flags=[]
  for(let i=0;i<10;i++){
    if(i===0||i===9)continue
    const a=i*tau/10+.21
    marble(stone,32.91*Math.cos(a),32.91*Math.sin(a),4.47)
  }
  marble(stone,34.13,2.01,4.66)
  marble(stone,37.69,-16.36,4.31)
  for(const [x,z,h,angle] of [[48.3,-20.4,7.65,-1.3],[46.86,1.923,7.64,-1.4],[36,6.96,10.52,-.71],[22,23.31,14.91,-.95],[16,-26.8,12.42,.67],[-19,30.61,12.681,1.23]]){
    canopy(roof,trim,x,h,z,.981,.87,true)
    trim.column(x,h-.35,z,.22,.79,0x4b3e2d,10)
    const v=V(Math.cos(angle),0,-Math.sin(angle))
    const p=V(x,h-.29,z)
    trim.link(p.clone().addScaledVector(v,-.88),p.clone().addScaledVector(v,.88),.061,0x957e4b)
    flags.push([x,h-.29,z,angle,1.41,4.18,1])
  }
  for(const [x,y,z,rot] of [[-33.48,7.581,-11.2,1.571],[-33.48,7.581,-2.,1.571],[-33.55,7.34,16.39,1.571],[-33.55,7.34,26.68,1.571],[-23.72,4.62,28.4,2.83],[2.16,4.24,33.21,3.2],[1.79,4.598,-33.66,.33]]){
    flags.push([x,y,z,rot,1.62,3.91,.146])
  }
  standards(area,s,flags,maps)
  posts.bake(patina(s,.044,.811))
  roof.bake(patina(s,.191,.56))
  trim.bake(patina(s,.326,.478))
  stone.bake(patina(s,.043,.7))
}
export function gardenFlags(site,s,maps){
  const area=site.area
  const poles=craft(area,'台侧幡杆')
  const spots=[]
  for(const sign of [-1,1]){
    const x=sign*16.63,z=-13.88
    site.blocks.push({x,z,radius:.137})
    poles.column(x,.125,z,.081,7.62,0x483025)
    poles.radial(x,7.44,z,[[.16,0],[.128,.42],[0,.71]],0x997151,8)
    poles.link(V(x+.32*sign,7.35,z),V(x-sign*1.88,7.35,z),.05,0x917043)
    spots.push([x-sign*.91,7.29,z,0,1.324,3.34,.28])
  }
  poles.bake(patina(s,.146,.724))
  standards(area,s,spots,maps)
}
