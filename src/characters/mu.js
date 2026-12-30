import * as T from 'three'
import {actor,useJadeFlask} from './asset.js'
import {makeSleeve} from './sleeves.js'
import {tailor} from './fabric.js'
import {flask,loadContact} from './flask.js'
import {pourWine} from '../effects/wine.js'
import {footPlant} from './footing.js'
import {V,rad,smooth,pulse,clamp,bell,pi} from '../scene/math.js'
import {curve} from '../timeline/curves.js'
import {edit} from '../timeline/score.js'
const {posture}=edit

export async function createMu(stage){
  const {s,scene}=stage
  // The two masks can load in parallel with the rig, before we attach the flask.
  const [woman,armR,armL,fabric,contact,prop]=await Promise.all([
    actor('mupeiling'),actor('mupeiling_arms'),actor('mupeiling_arms'),tailor(s),loadContact(),
    useJadeFlask?actor('jade_flask'):null,
  ])
  const {root,meshes}=woman
  const hero=new T.Group()
  hero.name='慕沛灵';hero.add(root)
  scene.add(hero)
  const body={}
  root.traverse(o=>{if(o.isBone)body[o.name]=o})
  for(const m of meshes)fabric.apply(m)
  const right=makeSleeve(armR,-1,body,fabric.apply)
  const left=makeSleeve(armL,1,body,fabric.apply)
  const vessel=flask(right.wrist,s,contact,prop)
  const wine=pourWine(scene,s,hero,vessel.group,body.Head,body.Jaw)
  const plant=footPlant(woman)
  const eye=V(),head=V()
  function update(p,options={}){
    const {t,wind,foot,stride,flow=t}=p
    const {first=false,awareness=0}=options
    const onCover=p.cover!==undefined
    const breathe=p.senses&&!onCover?p.senses.breath*(1.+1.141*p.senses.pressure):Math.sin(1.75*flow+.11*Math.sin(flow*1.38))
    const sway=wind*(.027*Math.sin(1.46*flow)+.016*Math.sin(2.76*flow))
    // Bring one foot forward into the wind. Balance at the hips first,
    // then the shoulders; keep the head steady enough to see the horizon.
    const glide=wind*(pulse(4.2,7.3,10.98,12.3,t)+pulse(26.9,30.2,35.5,37.92,t)+
      pulse(44.83,48.12,56.77,58.6,t)+pulse(82.12,86.7,111.4,117.1,t))
    const weight=glide*(.53+.36*Math.sin(.874*flow)+.11*Math.cos(flow*1.643))
    const turnHead=onCover?.084*Math.sin(flow*.77)+.058*Math.cos(flow*1.146)-.123:0
    const jump=pulse(58.3,58.89,59.4,59.94,t)
    const bank=p.bank*.903
    hero.position.copy(p.p)
    hero.position.y+=p.yRise+.003+Math.abs(Math.sin(stride))*.022*foot
    p.direction=p.heading+rad(curve(posture.pivot,t))
    hero.rotation.set(0,p.direction+pi,-bank,'YXZ')
    const bend=rad(curve(posture.bend,t))+.039*glide+.029*weight
    const torso=rad(curve(posture.turn,t))-.142*glide+.057*weight
    const up=rad(curve(posture.look,t,1))+breathe*.003+(onCover?.037*Math.sin(flow*1.12)-.018:0)
    const look=rad(curve(posture.look,t,2))+turnHead
    const tilt=rad(curve(posture.look,t,3))
    const lift=.004*breathe
    body.Root.position.set(.028*Math.cos(stride)*foot-.016*weight,.91+lift*.47-.009*glide,.014*weight)
    body.Root.rotation.set(.022*wind,torso*.26+.074*foot*Math.cos(stride)+.138*glide,sway*.41+.027*weight)
    body.Chest.position.y=.10+lift
    body.Chest.rotation.set(bend-.016*wind,torso*.74-.159*foot*Math.cos(stride)-.138*glide,.083*bank+.55*sway-.045*weight-.016*Math.cos(stride+.3)*foot,'YXZ')
    body.Head.rotation.set(clamp(-up-bend*.8,-.52,.43),look,tilt-sway*.69,'YXZ')
    const voice=options.speak??0
    const blink=onCover?pulse(3.21,3.301,3.337,3.46,(flow+.21*breathe)%4.69):curve(posture.eyelids,t)
    const jaw=clamp(curve(posture.lips,t)+voice*.108,0,1.068)
    fabric.expression.set(blink,jaw)
    fabric.intent.value=curve(posture.concern,t)
    fabric.eyeAim.set(curve(posture.glance,t,1),curve(posture.glance,t,2))
    body.Jaw.rotation.x=rad(jaw*6.96)
    // Track world pitch through the abrupt loss of balance. Follow the
    // head at the knot, allowing a progressively longer response below it.
    const draft=wind*(.213+.042*Math.cos(flow*1.93)+.021*Math.sin(flow*2.416)+glide*(.107+.058*Math.sin(flow*1.37)))
    const gust=curve(posture.gust,t)
    const passing=pulse(146.3,148.29,149.46,152.2,t)
    const liftBack=pulse(58.78,59.763,60.41,62.91,t)
    body.HairRoot.rotation.x=-(body.Head.rotation.x+bend)*.87+draft+.831*liftBack+.13*jump-.06*passing
    body.HairRoot.rotation.y=-look*.83-torso*.39
    body.HairRoot.rotation.z=-tilt*.71+.051*wind*Math.sin(flow*1.25)-.221*passing-gust*(.58+.064*Math.sin(t*3.5))
    body.HairTail.rotation.set(wind*(.04+.051*Math.sin(flow*2.81))+.124*glide,.073*wind*Math.sin(flow*2.691),.087*wind*Math.sin(flow*2.351))
    for(let k=0;k<14;k++){
      const lock=body['Lock'+k]
      if(!lock)continue
      const v=flow*(2.35+k*.044)+k*1.373
      const sway=(wind+gust*1.186)*(k<4?.054:.099)
      lock.rotation.set(body.HairTail.rotation.x+sway*(.521*Math.sin(v)+.551*(k%3-1)),
        .034*Math.cos(v),body.HairTail.rotation.z+sway*Math.cos(v*.74)-gust*(k<4?.213:.319+.061*(k%4))-passing*(k<7?.13:.29))
    }
    body.Mantle.rotation.set(wind*(.296+.041*Math.sin(2.36*flow))-bend*.872+.031+.087*glide, .084*Math.cos(1.74*flow),.801*sway)
    body.MantleEnd.rotation.set(wind*(.351+.162*Math.sin(flow*2.851))+.047, .091*Math.cos(flow*3.161),wind*.173*Math.cos(2.29*flow))
    for(const sign of [-1,1]){
      const label=sign<0?'R':'L'
      const step=Math.sin(stride)*foot*sign
      body['Hip'+label].rotation.set(.373*step+jump*(sign>0?-.29:.171)+.046*wind+glide*(.127*sign-.044),
        -.069*sign,.036*sign+.041*sway-.024*weight)
      const fold=Math.max(0.,-sign*Math.cos(stride))*.38*foot
      body['Shin'+label].rotation.x=.29*jump+fold-.071*step+.093*glide
      body['Boot'+label].rotation.x=-.19*step-fold*.38-glide*(.127*sign+.049)
    }
    plant(t,options.rug)
    right.update(p,awareness);left.update(p,awareness)
    vessel.update(t)
    hero.updateMatrixWorld(true)
    fabric.update(first,wind)
    fabric.grasp(vessel.group)
    wine(t)
    eye.set(0,.142,.094).applyMatrix4(body.Head.matrixWorld)
    head.set(0,.147,.048).applyMatrix4(body.Head.matrixWorld)
    return eye
  }
  return {hero,body,eye,head,right,left,woman,vessel,fabric,update}
}
