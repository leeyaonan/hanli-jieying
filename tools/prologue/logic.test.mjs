import test,{beforeEach} from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,Quaternion,Scene,Vector2} from 'three'
import {actors} from './actors.mjs'
import {combat,maxRange} from '../../src/prologue/combat.js'
import {v,arena,inner,exit,exitRadius,stepIn,spawn,start,heading,distance} from '../../src/prologue/arena.js'
import {fullWind} from '../../src/prologue/poses.js'
import {reveal,walkIn,travel,callAt,entrance} from '../../src/prologue/approach.js'
import {applause} from '../../src/prologue/applause.js'

const {m,f,court,emit,events}=await actors()
const game=combat(m,f,court,emit)
const {advance:tick,press}=game
const approx=(a,b,tol=.00001)=>assert.ok(Math.abs(a-b)<=tol,a+' vs '+b)
const count=type=>events.filter(e=>e.type===type).length
const reset=()=>{game.reset();events.length=0}
const right=t=>{press('charge');tick(t);press('release')}
const originalWalls=court.walls.length
beforeEach(()=>{court.walls.length=originalWalls;reset()})

test('互动时只保留 48 人，跳过后恢复正片同一名起身弟子、投影和足底阴影',async t=>{
  // Resolve the game's GLSL and JSON imports without listening on any port.
  // Replace only the HTTP loader so Node reads the same two GLBs from disk.
  const {createServer}=await import('vite')
  const vite=await createServer({
    configFile:false,server:{middlewareMode:true,ws:false,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},
    plugins:[{name:'disciple-files',enforce:'pre',load(id){
      if(id.endsWith('/src/characters/asset.js'))return `
        import {readFile} from 'node:fs/promises'
        import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
        export async function actor(name){
          const b=await readFile('assets/models/'+name+'.glb')
          const {scene}=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
          return {meshes:scene.children}
        }`
    }}],
  })
  t.after(()=>vite.close())
  const {gathering}=await vite.ssrLoadModule('/src/characters/gathering.js')
  const stage={scene:new Scene(),camera:new PerspectiveCamera(),
    s:{uHigh:{value:1},uCss:{value:new Vector2(1280,720)}},
    sky:{sun:{shadow:{getFrustum:()=>({intersectsSphere:()=>true})}}}}
  const crowd=await gathering(stage,null,true),direct=await gathering(stage,null,false)
  function sample(c,t,visible){
    const {batches,shadows,people,origin}=c.byPlace.find(p=>p.start)
    stage.camera.position.copy(origin)
    c.update({t})
    c.cull({t},{intersectsSphere:()=>visible})
    let cast=0,lit=0
    for(const {batch} of batches){
      batch.onBeforeShadow()
      cast+=batch.count
      batch.onAfterShadow()
      lit+=batch.count
    }
    assert.equal(cast,people.length)
    assert.equal(lit,visible?people.length:0)
    assert.equal(shadows.count,people.length)
    return people.map((o,i)=>{
      assert.equal(i,o.uid)
      assert.deepEqual(shadows.instanceMatrix.array.slice(16*i,16*i+16),Float32Array.from(o.matrix.elements))
      return [o.role,o.variant,...o.matrix.elements,o.knees.getX(o.i)]
    })
  }
  assert.equal(crowd.plaza.length,48)
  assert.ok(!crowd.plaza.some(o=>o.role==='K'))
  sample(crowd,0,true)
  sample(crowd,1.5,false)
  crowd.restoreStandIn()
  crowd.restoreStandIn()
  assert.equal(crowd.plaza.length,49)
  assert.equal(crowd.plaza.filter(o=>o.role==='K').length,1)
  for(const time of [0,.8,1.5,3.2,0])for(const visible of [true,false]){
    assert.deepEqual(sample(crowd,time,visible),sample(direct,time,visible))
  }
})

test('起飞后重播和倒拖还原起身、让路、姿势与掌印，不再触发落地和脚步',()=>{
  for(const start of ['rise','aside']){
    reset()
    if(start==='rise'){
      f.hit(Math.PI,1,m.p,4)
      f.makeRoom()
    }else{
      f.p.copy(exit).add(v(-1,0,0))
      f.makeRoom()
    }
    tick(.84)
    assert.equal(f.kind,start)
    const seek=f.takeoff(exit),n=events.length
    const read=()=>[f.kind,f.t,f.frame,f.yaw,f.h,f.marks,...f.p.toArray(),
      ...f.r.point('Head').toArray(),...f.r.point('RightHand').toArray()]
    const initial=read(),expected=new Map()
    for(const t of [0,.081,.26,.91,1.13,3.72,11.99]){
      seek(t)
      expected.set(t,read())
    }
    assert.deepEqual(expected.get(0),initial)
    assert.equal(f.kind,'idle')
    for(const t of [0,1.13,.081,11.99,.91,3.72,.26,0]){
      seek(t)
      assert.deepEqual(read(),expected.get(t))
    }
    assert.equal(events.length,n)
  }
})

test('视角落稳才走近，五步后留出掌距，等待不会代打',()=>{
  game.greet()
  tick(reveal-.02)
  approx(distance(m.p,f.p),stepIn+travel)
  assert.ok(game.reveal<1&&game.arriving)
  tick(.02+callAt-reveal+.5*walkIn)
  approx(game.reveal,1)
  approx(distance(m.p,f.p),stepIn+travel/2,.003)
  tick(.5*walkIn+.1)
  approx(distance(m.p,f.p),stepIn)
  assert.equal(count('step'),5)
  assert.ok(!game.arriving)
  tick(2)
  assert.equal(game.hits,0)
})
test('转场中点左键、提前按放右键都等到人到身前，只执行一次',()=>{
  for(const input of ['light','charge']){
    reset();game.greet();tick(.15)
    if(input==='charge')right(.08)
    else press(input)
    tick(.46)
    assert.ok(game.reveal<.66&&game.arriving)
    tick(callAt+walkIn-game.elapsed-.02)
    assert.equal(game.hits,0)
    assert.equal(count('step'),5)
    tick(.74)
    assert.equal(game.hits,1)
    assert.equal(count('hit'),1)
    assert.equal(count('miss'),0)
    assert.equal(m.action,null)
    assert.equal(game.charge,0)
  }
  reset();game.greet();tick(.1);press('charge');tick(callAt+.48)
  assert.equal(game.hits,0)
  assert.equal(game.charge,0)
  assert.equal(game.speech.key,'call')
  tick(callAt+walkIn-game.elapsed+.53)
  assert.equal(game.speech.key,'greet')
  assert.equal(game.charge,1)
  press('release');tick(.23)
  assert.equal(game.hits,1)
})
test('右手实际掌面贴左颊，双脚贴地，停顿结束后头向画面左侧转',()=>{
  tick(.6);press('light')
  const {touch,stop}=m.action
  tick(touch-.003);assert.equal(game.hits,0)
  tick(.003)
  assert.equal(game.hits,1)
  const palm=m.r.meshes.findIndex(mesh=>mesh.name==='MPL_patch_128_Geo')
  const surface=m.r.vertex(1348,palm)
  const face=f.cheekHit()
  assert.ok(surface.distanceTo(face)<.012)
  assert.ok(m.r.point('Hand_R').distanceTo(m.r.point('Middle3_R'))>.136)
  const foot=f.r.point('LeftFoot')
  tick(stop-.001)
  approx(face.distanceTo(f.cheekHit()),0,.003)
  tick(.094)
  assert.ok(f.cheekHit().x<face.x-.14)
  assert.ok(foot.distanceTo(f.r.point('LeftFoot'))<.005)
  tick(.48)
  assert.ok(f.r.point('LeftHand').y>1.4)
  assert.ok(f.r.vertex(13739).y<1.25,'袖摆应垂下')
  tick(.77)
  assert.equal(f.kind,'idle')
  assert.equal(game.hits,1)
  assert.equal(count('ground'),0)
})
test('近距与半步范围 90 组偏角、左右键，全部命中且不会判第二次',()=>{
  for(const d of [.697,.715,.76,.88,.97,1.1,1.28,1.54,maxRange-.01]){
    for(const yaw of [-.77,-.49,0,.49,.77])for(const held of [0,.78]){
      reset()
      m.p.z=f.p.z+d
      game.aim+=yaw
      tick(.09)
      if(held)right(held)
      else press('light')
      tick(.33)
      assert.equal(game.hits,1,[d,yaw,held].join('/'))
      assert.ok(events.find(e=>e.type==='hit').gap<.029)
      tick(.57)
      assert.equal(game.hits,1)
      assert.equal(count('miss'),0)
    }
  }
})
test('按住左键只扇一次，连续点只重复同一个右掌，快速输入最多预存一下',()=>{
  press('light');tick(2.5)
  assert.equal(game.hits,1)
  for(let i=0;i<12;i++){press('light');tick(.335)}
  assert.equal(game.hits,13)
  assert.equal(count('ground'),0)
  assert.ok(events.filter(e=>e.type==='hit').every(e=>!e.right&&e.kind==='slap'&&e.gap<.025))
  reset();press('light');tick(.154)
  for(let i=0;i<30;i++)press('light')
  tick(2)
  assert.equal(game.hits,2)
})
test('按住一直抡臂，蓄满仍不出手，快速松开和两次松开都不会丢失或多扇',()=>{
  for(const held of [0,.041,.147,.412,fullWind,1.074,3.4]){
    reset();press('charge');tick(held)
    assert.equal(game.hits,0)
    if(held>=fullWind)approx(game.charge,1)
    assert.equal(count('full'),held>=fullWind?1:0)
    assert.equal(m.action.kind,'wind')
    press('release');press('release')
    assert.equal(m.action.kind,'slap')
    tick(.37)
    assert.equal(game.hits,1)
    assert.equal(game.charge,0)
    assert.ok(events.find(e=>e.type==='hit').right)
    assert.equal(f.kind,held>=fullWind*.47?'fly':'slapped')
    tick(.83)
    assert.equal(game.hits,1)
  }
})
test('上一巴掌停顿、收手时按下和松开右键，依次出手，失焦可取消',()=>{
  for(const at of [.021,.147,.172,.241,.33,.5]){
    reset()
    press('light');tick(at);press('charge');tick(.057);press('light');press('release')
    tick(1.14)
    assert.deepEqual(events.filter(e=>e.type==='hit').map(e=>e.right),[false,true])
  }
  for(const at of [0,.167,.49]){
    reset();if(at){press('light');tick(at)}
    press('charge');tick(.019);game.cancel();press('release');tick(1)
    assert.equal(game.hits,at?1:0)
    assert.equal(game.charge,0)
    assert.equal(m.action,null)
  }
})
test('抡臂前后、上下都经过，腕部和袖口无翻转，整圈不同角度可放手',()=>{
  const bones=['UpperArm_R','Forearm_R','Hand_R','Carpal_R','Bracer_R','Sleeve4_R']
  const orientations=()=>bones.map(key=>m.r.bones[key].getWorldQuaternion(new Quaternion()))
  const limits={ymin:2,ymax:0,zmin:1,zmax:-1}
  function sample(dt){
    const old=orientations()
    tick(dt)
    const now=orientations()
    for(let i=0;i<old.length;i++)assert.ok(old[i].angleTo(now[i])<.49,bones[i]+' discontinuity')
  }
  tick(.5);press('charge')
  for(let i=0;i<400;i++){
    sample(1/240)
    const p=m.r.point('Hand_R').sub(m.p)
    limits.ymin=Math.min(limits.ymin,p.y);limits.ymax=Math.max(limits.ymax,p.y)
    limits.zmin=Math.min(limits.zmin,p.z);limits.zmax=Math.max(limits.zmax,p.z)
  }
  assert.ok(limits.ymin<1.01&&limits.ymax>1.7&&limits.zmin<-.51&&limits.zmax>.376)
  for(let i=0;i<39;i++){
    reset();tick(.48);press('charge');tick(.77+.5*i/39)
    press('release')
    for(let j=0;j<55;j++)sample(1/240)
    assert.equal(game.hits,1)
  }
})
test('蓄满扇飞约两米，坐倒、撑起、站起后走回原位，不追着离开的玩家',()=>{
  right(.85);tick(.87)
  approx(distance(start,f.p),2,.003)
  assert.equal(f.kind,'rise')
  assert.equal(count('ground'),1)
  assert.ok(f.r.point('RightHand').y<.05)
  tick(.34)
  assert.ok(f.r.point('Head').y<.34)
  tick(1.9)
  assert.equal(f.kind,'return')
  tick(1.68)
  assert.equal(f.kind,'idle')
  approx(distance(start,f.p),0)
  press('light');tick(.26)
  assert.equal(game.hits,2)
  reset();right(.8);tick(1)
  game.setAxes(1,0);tick(.83);game.setAxes(0,0);tick(4)
  approx(distance(start,f.p),2)
  assert.equal(f.kind,'idle')
})
test('从开场按住 W 贴脸，松开前进后蓄力击飞仍能接下一掌',()=>{
  game.greet();game.setAxes(0,1);tick(callAt+walkIn+.55)
  assert.ok(distance(m.p,f.p)<stepIn-.04)
  game.setAxes(0,0)
  right(.92);tick(.795)
  assert.equal(f.kind,'rise')
  tick(4.56)
  assert.equal(f.kind,'idle')
  approx(distance(m.p,f.p),stepIn,.002)
  press('light');tick(.22)
  assert.equal(game.hits,2)
})
test('隔人、背对、距离太远均挥空，不能隔空打人或穿过障碍',()=>{
  for(const side of ['far','back','wall'])for(const held of [0,1]){
    reset();court.walls.length=originalWalls
    if(side==='far')m.p.z+=1.38
    if(side==='back')game.aim=0
    if(side==='wall')court.walls.push({x:f.p.x,z:f.p.z+.38,radius:.19})
    if(held)right(held)
    else press('light')
    tick(.94)
    assert.equal(count('swing'),1)
    assert.equal(count('miss'),1)
    assert.equal(game.hits,0)
    assert.equal(game.charge,0)
    assert.equal(f.kind,'idle')
  }
})
test('抡臂时可以走近，击飞退路为弟子、石柱和御毯处留出空间',()=>{
  m.p.z+=1.49
  game.setAxes(0,1);press('charge');tick(.85);game.setAxes(0,0);press('release');tick(.42)
  assert.equal(game.hits,1)
  reset()
  court.walls.push({x:start.x,z:start.z-2.7,radius:.28})
  right(.87);tick(.974)
  assert.ok(distance(start,f.p)<.96)
  assert.ok(court.legal(f.p,.4,true))
  reset()
  // Stand beside the flight path even if the encounter moves elsewhere.
  const bySilk=exit.clone().add(v(-2.5,0,-1))
  f.p.copy(bySilk)
  m.p.copy(bySilk).add(v(-stepIn))
  game.aim=heading(m.p,f.p)
  f.yaw=game.aim+Math.PI
  right(1);tick(1.11)
  assert.ok(distance(bySilk,f.p)<.5)
  assert.equal(game.hits,1)
})
test('固定帧率与抖动帧序列得到同一落点，掌声与落地各触发一次',()=>{
  const runs=[[1/120],[1/60],[1/30],[1/15],[.008,.067,.097,.01,.116]]
  const points=[]
  for(const steps of runs){
    reset()
    const advance=t=>{for(let i=0;t>1e-7;i++){const d=Math.min(t,steps[i%steps.length]);tick(d);t-=d}}
    press('charge');advance(.951);press('release');advance(1.314)
    assert.equal(count('hit'),1)
    assert.equal(count('ground'),1)
    points.push(f.p.clone())
    assert.ok(game.trail.length<=32)
  }
  for(const p of points)approx(distance(points[0],p),0)
})
test('初始位置和重来都留出步行空间，开场直行或斜行不会踩进御毯圈',()=>{
  for(const dir of [[0,1],[1,1]]){
    reset()
    approx(distance(m.p,spawn),0)
    assert.ok(distance(m.p,exit)-exitRadius>5)
    game.greet()
    game.setAxes(...dir)
    while(game.elapsed<callAt){
      tick(1/30)
      assert.ok(distance(m.p,exit)-exitRadius>2*.697)
    }
    game.setAxes(0,0)
    tick(walkIn+.2)
    press('light');tick(.35)
    assert.equal(game.hits,1)
  }
})
test('原地打一掌后要走过广场才能离开，边走边进圈即刻可以交互，走出即失效',()=>{
  game.greet();tick(13)
  press('light');tick(.35);tick(game.routeAt-game.elapsed+.05)
  assert.equal(game.hits,1)
  assert.ok(game.story.complete()&&!game.canLeave())
  game.setAxes(1,0)
  tick(1)
  assert.ok(!game.canLeave()&&distance(m.p,spawn)>2)
  for(let i=0;i<100&&!game.canLeave();i++)tick(1/60)
  assert.ok(game.canLeave()&&game.input.x===1)
  assert.ok(events.filter(e=>e.type==='step'&&!e.visitor).length>=8)
  tick(.8)
  assert.ok(!game.canLeave())
})
test('光圈内须先命中并听完最后的威胁，圈外或挥空不能离开',()=>{
  const a=arena(),p=v(18,0,0)
  a.slide(p,v(-10,0,1))
  assert.ok(p.length()>=inner+.28&&p.z>1)
  assert.equal(a.clear(v(-16,0,0),v(16,0,0)),false)
  m.p.copy(exit);tick(1)
  assert.equal(game.canLeave(),false)
  press('light');tick(8)
  assert.equal(count('miss'),1)
  assert.equal(game.hits,0)
  assert.equal(game.canLeave(),false)
  for(const type of ['light','full']){
    reset()
    if(type==='light')press('light')
    else right(1)
    tick(.28)
    assert.equal(game.hits,1)
    assert.equal(game.canLeave(),false)
    m.p.copy(exit)
    tick(game.routeAt-game.elapsed-.05)
    assert.equal(game.speech.key,'warning')
    assert.equal(game.canLeave(),false)
    tick(.06)
    assert.equal(game.canLeave(),true)
    game.setAxes(1,0);tick(.033)
    assert.equal(game.canLeave(),true)
    game.setAxes(0,0)
    assert.equal(game.canLeave(),true)
    m.p.copy(start);tick(.2)
    assert.equal(game.canLeave(),false)
  }
  reset();m.p.copy(exit);tick(2)
  assert.equal(game.canLeave(),false)
})
test('仅附近的弟子在原位鼓掌，挥空不鼓掌，连续命中不叠放喝彩',()=>{
  const people=[2,5.1,6,7.4,7.61,10,16].map((d,i)=>({
    x:f.p.x-d,z:f.p.z,q:.55,a:.7,b:.1,i,
    pose:{setXYZW(){}},knees:{setXYZW(i,x,y){people[i].weight=-y}},
  }))
  const positions=people.map(o=>[o.x,o.z]),cues=[]
  const crowd=applause(game,people,e=>cues.push(e))
  const sample=()=>{for(const o of people)crowd.spectator(o,0);crowd.update()}
  crowd.event({type:'miss'});tick(.6);sample()
  assert.equal(cues.length,0)
  crowd.event({type:'hit',at:f.cheekHit()});tick(.535);sample()
  assert.equal(people.filter(o=>o.weight>.7).length,4)
  assert.equal(people[5].weight,undefined)
  crowd.event({type:'hit',at:f.cheekHit()});tick(.68);sample()
  assert.equal(cues.length,1)
  assert.deepEqual(people.map(o=>[o.x,o.z]),positions)
})

test('第一人称下先有两句无声心念，留半秒空白才叫住人，开盒后才提示',()=>{
  game.greet()
  for(const [t,text] of [[1.23,null],[1.77,'全宗封山……莫非是哪位长老要结婴了？'],[5.32,'罢了，还是先回住处吧。'],[6.58,null]]){
    tick(t-game.elapsed)
    assert.equal(game.thought?.text??null,text)
    assert.equal(game.speech,null)
    assert.equal(m.mouth,0)
    assert.equal(f.mouth,0)
    assert.equal(game.story.needsHit(),false)
    assert.equal(game.exploring,t>reveal)
    assert.equal(game.lane,null)
  }
  tick(callAt+.04-game.elapsed)
  assert.equal(game.speech.key,'call')
  assert.equal(game.thought,null)
  const box=f.r.carrier.getObjectByName('三枚灵丹')
  tick(9.86-game.elapsed)
  assert.equal(game.speech.key,'greet')
  assert.equal(box.visible,false)
  assert.equal(game.story.needsHit(),false)
  tick(game.askAt-.38-game.elapsed)
  assert.ok(box.visible&&f.offering>=.66)
  assert.equal(game.speech.key,'gift')
  assert.equal(game.story.needsHit(),false)
  tick(.4)
  assert.equal(game.story.needsHit(),true)
  assert.equal(game.hits,0)
  tick(15.3-game.elapsed)
  assert.equal(game.speech,null)
  assert.equal(f.mouth,0)
  assert.ok(box.visible)
  press('light');tick(.225)
  assert.equal(game.hits,1)
  assert.equal(game.story.needsHit(),false)
  tick(.5)
  assert.equal(box.visible,false)
})
test('入场按住方向键会真的走动，叫声、转头和五步不跳过，按住前进仍然能打中',()=>{
  for(const [x,z] of [[0,1],[1,0],[-1,1],[0,-1]]){
    reset();game.greet()
    const start=m.p.clone()
    game.setAxes(x,z)
    tick(reveal-.025)
    approx(distance(start,m.p),0)
    tick(.65)
    approx(game.aim,game.outlook)
    assert.ok(distance(start,m.p)>.5)
    assert.equal(game.speech,null)
    tick(callAt+.03-game.elapsed)
    const where=m.p.clone()
    assert.ok(distance(start,m.p)>5)
    assert.equal(game.speech.key,'call')
    approx(game.aim,game.outlook)
    tick(.73)
    assert.ok(game.aim>game.outlook+.3&&game.aim<Math.PI-.2)
    tick(callAt+walkIn-game.elapsed-.02)
    approx(game.aim,Math.PI)
    approx(distance(where,m.p),0)
    assert.equal(events.filter(e=>e.type==='step'&&e.visitor).length,5)
    assert.ok(game.arriving)
    tick(.55)
    assert.equal(game.speech.key,'greet')
    assert.ok(!game.arriving&&distance(where,m.p)>.02)
    if(x===0&&z===1){
      tick(2.55)
      assert.equal(game.speech.key,'gift')
      press('light');tick(.25)
      assert.equal(game.hits,1)
    }
  }
})
test('转头、贴近弟子、柱子或圆台边界时，冯公子会从通路走近',()=>{
  const points=[v(14.55),v(35.01),v(33.18,0,2.01),exit,spawn]
  court.walls.push({x:spawn.x,z:spawn.z-.635,radius:.325,person:true})
  for(const p of points){
    for(const yaw of [0,1.495,-.66,-3.11]){
      assert.ok(court.legal(p,.285))
      const line=entrance(court,p,yaw,Math.PI-game.outlook)
      assert.ok(line&&line.length>1.5)
      approx(distance(line.stop,p),stepIn)
      reset();game.greet();tick(5)
      m.p.copy(p);game.aim=yaw
      tick(2.01)
      for(let i=0;i<38;i++){
        tick(.05)
        assert.ok(court.legal(f.p,.33))
      }
      assert.ok(game.facing().focus)
      approx(distance(m.p,p),0)
      press('light');tick(.22)
      assert.equal(game.hits,1)
    }
  }
})
test('冯公子按原片顺序说完，未命中时慕沛灵不插话、不放行，也不循环',()=>{
  game.greet()
  const sequence=[],peaks={}
  let key=''
  for(let i=0;i<840;i++){
    tick(1/30)
    const cue=game.speech
    assert.equal(m.mouth,0)
    if(!cue){key='';continue}
    if(key!==cue.key){
      key=cue.key
      sequence.push(key)
    }
    assert.equal(f.line,key)
    peaks[key]=Math.max(peaks[key]||0,f.mouth)
  }
  assert.deepEqual(sequence,['call','greet','gift','father','boast'])
  for(const key of sequence)assert.ok(peaks[key]>.48,key)
  assert.equal(game.speech,null)
  m.p.copy(exit);tick(4)
  assert.equal(game.hits,0)
  assert.equal(game.canLeave(),false)
  assert.equal(game.routeAt,0)
})
test('三枚灵丹随台词托出，掌心承托盒底，中掌后收回，重来不留道具',()=>{
  const tray=f.r.carrier.getObjectByName('三枚灵丹'),mesh=f.r.meshes[0]
  const joints=mesh.geometry.attributes.skinIndex,weights=mesh.geometry.attributes.skinWeight
  const fingers=[]
  for(let i=0;i<joints.count;i++){
    let slot=0
    for(let j=1;j<4;j++)if(weights.getComponent(i,j)>weights.getComponent(i,slot))slot=j
    if(mesh.skeleton.bones[joints.getComponent(i,slot)].name.includes('RightHand'))fingers.push(i)
  }
  assert.ok(fingers.length>100)
  game.greet();tick(11.41)
  assert.equal(tray.visible,false)
  for(const t of [11.84,12.01,12.26,12.99,13.81,14.11,14.7,15.23,15.56]){
    tick(t-game.elapsed)
    assert.equal(tray.visible,true)
    const local=tray.matrixWorld.clone().invert()
    let top=-Infinity
    for(const index of fingers){
      const p=f.r.vertex(index).applyMatrix4(local)
      if(Math.abs(p.x)<86.5&&Math.abs(p.z)<39.5)top=Math.max(top,p.y)
    }
    // The geometry of the tray is in mm. No floating or fingers through it.
    assert.ok(top>-3&&top<1,'hand to base at '+t+' s = '+top)
  }
  tick(.95)
  assert.equal(tray.visible,false)
  for(const hold of [0,.84]){
    reset();game.greet();tick(12.6-hold)
    if(hold)right(hold)
    else press('light')
    tick(.23)
    assert.equal(game.hits,1)
    assert.equal(tray.visible,true)
    tick(.45)
    assert.equal(tray.visible,false)
    assert.equal(game.hits,1)
  }
  reset();game.greet();tick(12.28);reset()
  assert.equal(tray.visible,false)
})
test('抡臂和挥空不会打断冯公子的话，也不触发慕沛灵的回应',()=>{
  game.greet();tick(9.53)
  press('charge');tick(2.71)
  assert.equal(game.speech.key,'gift')
  assert.equal(game.charge,1)
  game.aim=0
  press('release');tick(.96)
  assert.equal(count('miss'),1)
  assert.equal(game.speech.key,'gift')
  press('light');tick(.7)
  assert.equal(count('miss'),2)
  assert.equal(game.speech.key,'gift')
  tick(2.41)
  assert.equal(game.speech.key,'father')
  assert.equal(game.routeAt,0)
  tick(12)
  assert.equal(game.hits,0)
  assert.equal(game.story.complete(),false)
})
test('随时命中才切断当句，提前、听完或蓄满后出手都只播放一次完整回绝',()=>{
  for(const [at,line] of [[9.92,'greet'],[11.07,undefined],[12.31,'gift'],[15.12,undefined],[17.44,'father'],[22.53,'boast'],[25,undefined]]){
    for(const heavy of [false,true]){
      reset();game.greet()
      tick(at-(heavy?1:0))
      if(heavy)right(1)
      else press('light')
      tick(.1)
      assert.equal(game.speech?.key,line)
      assert.equal(game.hits,0)
      tick(.14)
      assert.equal(game.hits,1)
      assert.equal(game.speech,null)
      assert.equal(f.mouth,0)
      assert.equal(f.line,'')
      assert.equal(game.story.complete(),false)
      const first=game.hitAt
      approx(game.replyAt-first,heavy?1.8:1.5)
      tick(game.replyAt-.08-game.elapsed)
      assert.equal(game.speech,null)
      tick(.14)
      assert.equal(game.speech.key,'refuse')
      assert.equal(game.speech.text,'我一心修道，')
      assert.equal(game.speech.then,'无意攀附于你，')
      tick(2.84)
      assert.equal(game.speech,null)
      tick(.55)
      assert.equal(game.speech.key,'reply')
      assert.equal(game.speech.text,'师兄还是莫要纠缠了。')
      approx(game.speech.start-game.replyAt,2.58+.8)
      tick(2.35)
      assert.equal(game.speech,null)
      assert.equal(game.story.complete(),false)
      tick(.76)
      assert.equal(game.speech.key,'family')
      approx(game.speech.start-game.replyAt,2.58+.8+1.742+1.2)
      tick(3.9)
      assert.equal(game.speech.key,'warning')
      assert.equal(game.story.complete(),false)
      tick(4.13)
      assert.ok(game.story.complete())
      assert.equal(game.speech,null)
    }
  }
})
test('边扇边答，后续连击、移动和蓄力都不能吞字、延后或重播回绝和威胁',()=>{
  game.greet();tick(12.97)
  press('light');tick(.19)
  const finish=game.routeAt
  const face=m.r.meshes.find(o=>o.morphTargetDictionary?.PartLips!=null)
  const lips=()=>face.morphTargetInfluences[face.morphTargetDictionary.PartLips]
  const sequence=[]
  let key='',peak=0
  for(let i=1;i<=488;i++){
    if(i<100&&i%11===6)press('light')
    if(i===111){game.setAxes(1,0);press('charge')}
    if(i===122)game.setAxes(-1,0)
    if(i===133)game.setAxes(0,0)
    if(i===251)press('release')
    if(i===403||i===422)press('light')
    tick(1/30)
    peak=Math.max(peak,lips())
    const now=game.speech?.key
    if(now&&key!==now)sequence.push(now)
    key=now
    approx(game.routeAt,finish)
    if(now==='family'||now==='warning')assert.equal(m.mouth,0)
    else assert.equal(f.mouth,0)
  }
  assert.deepEqual(sequence,['refuse','reply','family','warning'])
  assert.ok(peak>.43)
  assert.equal(game.hits,13)
  assert.ok(game.story.complete())
  assert.equal(game.speech,null)
  game.cancel()
  m.p.copy(f.p).add(v(0,0,stepIn));game.aim=Math.PI
  press('light');tick(.24)
  assert.equal(game.hits,14)
  tick(4.8)
  assert.equal(game.speech,null)
  approx(game.routeAt,finish)
  reset()
  assert.equal(game.routeAt,0)
  assert.equal(game.speech,null)
  assert.equal(game.chain,0)
})
test('连击只算打中的巴掌，抡臂与落地不计，挥空断开，收手后另起',()=>{
  tick(.43)
  press('light');tick(.41)
  press('light');tick(.41)
  assert.equal(game.chain,2)
  right(.818)
  assert.equal(game.chain,2)
  tick(.38)
  assert.equal(game.chain,3)
  tick(.63)
  assert.equal(count('ground'),1)
  assert.equal(game.chain,3)
  tick(.95)
  assert.equal(game.chain,0)
  reset()
  press('light');tick(.56)
  game.aim=0
  press('light');tick(.46)
  assert.equal(game.hits,1)
  assert.equal(game.chain,0)
  game.aim=Math.PI
  press('light');tick(.62)
  assert.equal(game.chain,1)
  tick(1.59)
  press('light');tick(.35)
  assert.equal(game.hits,3)
  assert.equal(game.chain,1)
})
test('右臂每次越过肩顶都从后摆向前方',()=>{
  tick(.38);press('charge')
  let last=null,crests=0
  for(let i=0;i<560;i++){
    tick(1/240)
    const p=m.r.point('Hand_R').sub(m.r.point('UpperArm_R'))
    // Rest yaw is pi. Facing Feng therefore means negative world z.
    if(last&&p.y>.355&&last.y>.355){
      assert.ok(p.z<last.z)
      if(last.z>=0&&p.z<0)crests++
    }
    last=p
  }
  assert.ok(crests>=4)
})
test('开幕手腕自然低于腰带，帧间隔不会改变上半身朝向',()=>{
  game.cover=true
  let offset=null
  for(const t of [.014,.12,.584,.0031,1.124,2.41,4.97]){
    tick(t)
    if(offset!==null)approx(m.yaw,offset)
    offset=m.yaw
    for(const side of ['L','R']){
      const p=m.r.point('Hand_'+side).sub(m.p)
      assert.ok(p.y<.97)
      assert.ok(Math.hypot(p.x,p.z)>.167)
    }
  }
})

test('听人说话时双手垂在腰带以下，出手、追击、收势后放下',()=>{
  const relaxed=()=>{
    for(const side of ['R','L']){
      const wrist=m.r.point('Hand_'+side).sub(m.p)
      assert.ok(wrist.y<.97&&Math.hypot(wrist.x,wrist.z)>.18)
      assert.ok(m.r.point('Middle3_'+side).y<wrist.y-.07)
    }
  }
  game.greet()
  for(const at of [2,4,7.44,9.5,12.25,15.3,16.69,20.91]){
    tick(at-game.elapsed)
    relaxed()
  }
  for(let i=0;i<3;i++){
    press('light');tick(.164)
    assert.ok(m.r.point('Hand_R').y>1.495)
    tick(.198)
  }
  tick(1.19)
  relaxed()
  tick(7)
  assert.equal(game.speech.key,'family')
  relaxed()
  right(.8);tick(1.82)
  relaxed()
})
test('伤痕只按实际命中递增，断连、挥空、蓄力、倒地和等待都不抹掉，重来才复原',()=>{
  assert.equal(f.marks,0)
  for(let i=1;i<=13;i++){
    press('light');tick(.38)
    assert.equal(game.hits,i)
    assert.equal(f.marks,Math.min(12,i))
    if(i===3||i===8){
      tick(2)
      assert.equal(game.chain,0)
      assert.equal(f.marks,i)
      game.aim=0;press('light');tick(.68)
      assert.equal(f.marks,i)
      game.aim=Math.PI
    }
  }
  press('charge');tick(1.08)
  assert.equal(game.hits,13)
  press('release');tick(.9)
  assert.equal(game.hits,14)
  assert.equal(f.kind,'rise')
  assert.equal(f.marks,12)
  tick(20)
  assert.equal(f.kind,'idle')
  assert.equal(f.marks,12)
  assert.equal(game.chain,0)
  reset()
  assert.equal(f.marks,0)
  assert.equal(game.routeAt,0)
  assert.equal(game.speech,null)
})
