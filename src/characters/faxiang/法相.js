import {waterline} from './神采.js'
import * as T from 'three'
import {surfaceVertex,surfaceFrag,dissolve} from './灵体.js'
import {atmosphere} from './辉光.js'
export const duration=53.92
const U=value=>({value})
const v3=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
const sat=x=>Math.min(1,Math.max(0,x))
const rise=(a,b,t)=>{let x=sat((t-a)/(b-a));return x*x*(3-2*x)}
const pulse=(t,a,b,c,d)=>rise(a,b,t)*(1-rise(c,d,t))
const bell=(t,x,w)=>Math.exp(-(((t-x)/w)**2))
export function random(seed){return ()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
function noise(){
 const n=64,rand=random(57377),bytes=new Uint8Array(n**3*4)
 for(let c=0;c<4;c++){
  const r=8<<c,step=n/r,grid=Float32Array.from({length:r**3},()=>rand()*255)
  for(let k=0;k<n;k++)for(let j=0;j<n;j++)for(let i=0;i<n;i++){
   let x=i/step,y=j/step,z=k/step
   const a=x|0,b=y|0,d=z|0,lim=r-1
   x-=a;y-=b;z-=d;x=x*x*(3-2*x);y=y*y*(3-2*y);z=z*z*(3-2*z)
   let val=0
   for(let q=0;q<2;q++)for(let p=0;p<2;p++){
    const ix=(((d+q)&lim)*r+((b+p)&lim))*r
    val+=((1-x)*grid[ix+a]+x*grid[ix+((a+1)&lim)])*(p?y:1-y)*(q?z:1-z)
   }
   bytes[(i+n*(j+n*k))*4+c]=val
  }
 }
 const t=new T.Data3DTexture(bytes,n,n,n);t.wrapS=t.wrapT=t.wrapR=T.RepeatWrapping
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t
}
export function state(t,marks){
 const f=Math.min(1347,t*25),i=Math.floor(f),a=marks[i],b=marks[Math.min(1347,i+1)]
 const open=1-(a[0]+(f-i)*(b[0]-a[0]))
 // 侧转时让光中先出现少量暖色，临台才转为金光主导。
 const warm=pulse(t,31.94,35.28,42.21,44.95)+.066*pulse(t,26.42,29.05,30.96,32.76)
 const birth=-.87+2.45*rise(2.94,8.42,t)
 const breakup=dissolve.peak*rise(dissolve.start,dissolve.end,t)
 const after=pulse(t,42.1,46.93,49.36,53.92)
 const vis=pulse(t,3.15,7.88,47.442,48.91)
 const shock=.48*bell(t,17.956,.076)+.55*bell(t,18.479,.126)+.79*pulse(t,18.47,19.14,22.65,23.55)
 // 睁开时才有瞳心。第一击陡开，仰首余光减弱，收颏时先合睑再渐次聚神。
 const F=18487+t*25
 const eye=sat(.047+.894*pulse(F,18939.98,18941.72,18946,18964)+.72*pulse(F,18944,18981,19088,19111)
    +.94*pulse(F,19115,19137,19157,19188)+.562*pulse(F,19151,19189,19332,19381)+.72*pulse(F,19301,19342,19539,19654))
 const power=pulse(t,-.68,4.9,46.66,48.718)*(.73+.42*shock)+after*.48
 const lamp=rise(4.4,9.66,t)*(1-rise(44.1,46.63,t))*(.94+.19*bell(t,31.4,1.13)-.29*bell(t,18.19,.48)-.376*pulse(t,17.88,18.09,18.165,18.46)-.21*bell(t,23.41,.95)-.261*bell(t,9.69,2.11))
 const echo=.74*pulse(t,41.83,44.11,46.93,48.16)
 const well=1-rise(6.82,12.7,t)
 return {lamp,echo,well,open,warm,birth,breakup,after,vis,shock,eye,power,rise:-1.075*(1-rise(2.82,10.82,t))+.039*bell(t,5.11,1.37)-.016*bell(t,6.87,1.22)+.029*bell(t,8.01,.81)}
}
export function createHanLi({scene,gltf,config,trail,position=[0,0,0],scale=1}={}){
 if(config.release!=='v034'||gltf.animations.length!==2||gltf.parser.json.asset.extras.source!==config.source)throw Error('运行数据与母版不符')
 const root=new T.Group(),body=gltf.scene,meshes=[],maps=new Set()
 // 造型、流迹与两套表演保持 v034，单独标记实时面部着色版本。
 root.name='韩立法相 · v035';root.position.fromArray(position);root.scale.setScalar(scale);root.add(body)
 if(scene)scene.add(root)
 const mixer=new T.AnimationMixer(body),clip=gltf.animations.find(c=>c.name==='FX28')
 const terraceClip=gltf.animations.find(c=>c.name==='FX29')
 if(!clip||!terraceClip||!config.terrace)throw Error('缺少导演或观礼台表演')
 const actions=[clip,terraceClip].map(take=>{
  const a=mixer.clipAction(take).setLoop(T.LoopOnce,1).play()
  a.paused=true;a.clampWhenFinished=true
  return a
 })
 body.traverse(m=>{if(m.isSkinnedMesh)meshes.push(m)})
 if(meshes.length!==79)throw Error('法相分件不完整')
 const sk=meshes[0].skeleton
 const data=new Float32Array(sk.bones.length*8),bones=new T.DataTexture(data,2,sk.bones.length,T.RGBAFormat,T.FloatType)
 bones.needsUpdate=true
 const field=noise(),focus=v3(),source=v3(),viewer=v3(),cold=new T.Color(0x5ff5d9),warm=new T.Color(0xffbd5d)
 const common={uHeadLocal:U(new T.Matrix4()),uTerrace:U(0),uT:U(0),uOriginal:U(0),uDust:U(1),uField:U(1),uBloom:U(1),uNow:U(0),uGust:U(0),uLamp:U(1),uEcho:U(0),uWell:U(0),uFocus:U(v3()),uSpirit:U(1),uWind:U(1),uWarm:U(0),uAfter:U(0),uBreak:U(0),uBirth:U(0),uOpen:U(0),uPower:U(1),uShock:U(0),uEye:U(0),uNoise:U(field),uViewer:U(viewer),uSource:U(source),uBones:U(bones)}
 const shells=[],base=[]
 for(const mesh of meshes){
  const m=mesh.material,a=mesh.geometry.attributes,{sets,part}=mesh.userData
  if(!a._fx||!sets)throw Error('缺少光域 '+mesh.name)
  base.push(m);for(const k of ['map','normalMap','metalnessMap','roughnessMap'])if(m[k])maps.add(m[k])
  // Three 的通用加载器会将首四权单独归一。恢复其实际份额。
  if(sets>1){
    const w=a.skinWeight.array,g=a.weights_1.array,z=a.weights_2?.array
    for(let j=0;j<w.length;j+=4){
     const sum=Math.max(0,1-g[j]-g[j+1]-g[j+2]-g[j+3]-(z?.[j]||0))
     for(let i=0;i<4;i++)w[j+i]*=sum
    }
    a.skinWeight.needsUpdate=true
  }
  if(part===0)waterline(mesh.geometry)
  const uniforms={...common,uMap:U(m.map),uRelief:U(m.normalMap),uPart:U(part)}
  function material(depth){
   return new T.ShaderMaterial({name:'FX28 '+(depth?'首面':'灵体'),vertexShader:surfaceVertex,fragmentShader:surfaceFrag,uniforms,
    defines:{INFLUENCES:sets,...(depth?{FX_DEPTH:1}:{})},transparent:true,colorWrite:!depth,depthWrite:depth,
    depthFunc:depth?T.LessEqualDepth:T.EqualDepth,side:T.DoubleSide,forceSinglePass:true})
  }
  mesh.material=material(false);mesh.renderOrder=41;mesh.frustumCulled=false
  const z=mesh.clone(false);z.name='首面 '+part;z.skeleton=mesh.skeleton;z.material=material(true)
  z.morphTargetInfluences=mesh.morphTargetInfluences;z.renderOrder=40;mesh.parent.add(z);shells.push(z)
 }
 const inv=new T.Matrix4(),mx=new T.Matrix4(),q=new T.Quaternion(),tr=v3(),sz=v3()
 const byName=Object.fromEntries(sk.bones.map((b,i)=>[b.userData.bone,i]))
 const skull=new T.Matrix4(),chest=new T.Matrix4(),pelvis=new T.Matrix4()
 const fx=atmosphere({T,root,common,meshes,random,trail,config})
 const opts={original:false,dust:true,atmosphere:true,bloom:true,freeze:false,light:1,wind:1}
 let t=0,playing=false,frozenAt=0,disposed=false
 function update(t0){
  t=T.MathUtils.clamp(t0,0,duration)
  const optics=opts.freeze?frozenAt:t
  const at=common.uTerrace.value?1:0
  const track=at?config.terrace:config
  const a=state(t,track.marks)
  if(common.uTerrace.value){
   // 台前的发冠从谷底露出时，额发已凝实。保持衣袖、腕部动作与表演原时钟。
   a.birth=-.87+2.45*rise(2.39,7.86,t)
   // 逆光先于发簪穿过谷口。早期亮度只影响法相自己的轮、发与放射层。
   a.lamp+=.278*pulse(t,3.26,5.93,6.49,7.91)
  }
  const index=Math.min(t*25,1347),ind=index|0
  a.gust=track.wind[ind]+(index-ind)*(track.wind[Math.min(ind+1,1347)]-track.wind[ind])
  // 两条原生动作独立求值。换机和倒放均按绝对时间取样，不在两臂之间交叉混合。
  actions[1-at].setEffectiveWeight(0)
  actions[at].setEffectiveWeight(1)
  actions[at].time=Math.min(actions[at].getClip().duration,t)
  mixer.update(0)
  body.position.y=a.rise
  root.updateWorldMatrix(true,true)
  inv.copy(body.matrixWorld).invert()
  for(let j=0;j<sk.bones.length;j++){
   mx.multiplyMatrices(inv,sk.bones[j].matrixWorld).multiply(sk.boneInverses[j]);mx.decompose(tr,q,sz)
   if(j===byName.Head)skull.copy(mx)
   if(j===byName.Chest)chest.copy(mx)
   if(j===byName.Pelvis)pelvis.copy(mx)
   const k=j*8,{x,y,z,w}=q
   data[k]=x;data[k+1]=y;data[k+2]=z;data[k+3]=w
   data[k+4]=.5*(tr.x*w+tr.y*z-tr.z*y)
   data[k+5]=.5*(tr.y*w+tr.z*x-tr.x*z)
   data[k+6]=.5*(tr.z*w+tr.x*y-tr.y*x)
   data[k+7]=-.5*(tr.x*x+tr.y*y+tr.z*z)
  }
  bones.needsUpdate=true
  common.uHeadLocal.value.copy(skull).invert()
  focus.set(0,.92,.015).applyMatrix4(skull)
  common.uFocus.value.copy(focus)
  source.set(0,.915,-.078).applyMatrix4(chest)
  const cross=pulse(t,26.08,29.5,31.3,33.21)
  // 光心靠近簪根从背发穿出，临台时向上方升起。没有机位分支。
  const gather=pulse(t,30.7,33.62,34.51,36.24)
  source.lerp(focus.clone().add(v3(-.017*cross-.033*gather,.003+.047*a.warm+.011*cross+.012*gather,-.122+.074*a.warm+.047*cross+.068*gather)),.831)
  // 轮心随俯首降到簪后，抬颏时由颈后照亮侧发。背视时让轮心高过发髻。
  source.y+=.021+.037*pulse(t,6.9,9.6,12.,13.944)+.038*pulse(t,27.61,29.9,32.45,34.87)-.019*a.warm
  source.z+=.033*pulse(t,10.25,11.24,13.4,14.)+.038*pulse(t,27.3,29.32,32.66,34.98)
  // 仰望时，光轮从后枕随肩背上升，保留冠顶和内圈之间的空隙。
  if(common.uTerrace.value){
   source.y-=.035*pulse(t,12.25,14.67,31.,34.)+.013*pulse(t,33.3,35.51,42.15,44.5)
  }
  // 云中逆光在后脑上方透出，先随弯腰低下，俯首定住时缓慢升起。
  const arrival=pulse(t,5.38,8.69,11.42,13.92)
  const quiet=pulse(t,13.52,14.31,17.27,17.94)
  const bow=common.uTerrace.value
  source.y+=.002*arrival-.006*quiet+.013*arrival*bow-.028*pulse(t,23.54,24.43,26.62,27.42)
  source.y-=.007*pulse(t,7.3,9.47,10.23,11.7)
  source.z+=bow*.027*arrival
  if(bow)source.y+=.021*pulse(t,42.17,43.34,44.42,45.87)
  body.visible=a.birth>-.44&&a.breakup<1.37
  for(const [k,value] of Object.entries({T:optics,Now:t,Gust:a.gust,Lamp:a.lamp,Well:a.well,Echo:a.echo,Warm:a.warm,Birth:a.birth,Break:a.breakup,After:a.after,Open:a.open,Power:a.power,Shock:a.shock,Eye:a.eye,Original:+opts.original,Dust:+opts.dust,Field:+opts.atmosphere,Bloom:+opts.bloom,Spirit:opts.light,Wind:opts.wind}))common['u'+k].value=value
  // 交给山谷的化光时间沿用 v029。法相材质与粒子只在自身内部提前剥离。
  api.color.copy(cold).lerp(warm,a.warm);api.power=opts.original?0:a.power;api.visiblePower=a.vis;api.gold=a.warm;api.breakup=1.39*rise(45.82,48.83,t);api.wave=a.shock
  fx.update(a,opts,{skull,chest,pelvis,focus,source,clock:optics,t})
  focus.y+=a.rise
  return api
 }
 function before(camera){
  camera.updateWorldMatrix(true,false)
  viewer.setFromMatrixPosition(camera.matrixWorld);body.worldToLocal(viewer);fx.before?.(camera)
 }
 function dispose(){
  if(disposed)return
  disposed=true;playing=false
  root.removeFromParent();fx.dispose();mixer.stopAllAction();mixer.uncacheRoot(body)
  for(const m of meshes){m.geometry.dispose();m.skeleton.dispose()}
  for(const m of [...shells,...meshes])m.material.dispose()
  for(const m of [...base,...maps,field,bones])m.dispose()
 }
 const api={root,body,meshes,bones,byName,sk,options:opts,focus,color:cold.clone(),common,config,clip,terraceClip,update,seek:update,before,dispose,
  get take(){return common.uTerrace.value?'FX29':'FX28'},
  select(take){
   if(take!=='FX28'&&take!=='FX29')throw Error('请选择 FX28 或 FX29')
   common.uTerrace.value=+(take==='FX29')
   return update(t)
  },
  get time(){return t},get playing(){return playing},get disposed(){return disposed},
  pause(){playing=false;return api},play(){if(t>=duration)update(0);playing=true;return api},replay(){update(0);playing=true;return api},
  tick(delta){if(playing)update(t+delta);if(t>=duration)playing=false;return api},
  set(v){if(v.freeze&&!opts.freeze)frozenAt=t;Object.assign(opts,v);return update(t)},
  reset(){playing=false;Object.assign(opts,{original:false,bloom:true,atmosphere:true,dust:true,freeze:false,wind:1,light:1});return update(0)},
  place(p,s=1,rot){root.position.fromArray(p);root.scale.setScalar(s);if(rot)root.quaternion.copy(rot);return update(t)}
 }
 return update(0)
}
