import {
  AdditiveBlending,BufferAttribute,BufferGeometry,CanvasTexture,Mesh,OrthographicCamera,
  PlaneGeometry,Points,Scene,ShaderMaterial,Vector2,
} from 'three'
import {loadTexture} from '../scene/loading.js'
import {U,pulse,rng,smooth} from '../scene/math.js'
import {score} from '../timeline/score.js'
import layout from '../data/afterword.json'
import front from '../shaders/leaf.vert.glsl?raw'
import leaf from '../shaders/leaf.frag.glsl?raw'
import release from '../shaders/unwrite.glsl?raw'
import drift from '../shaders/ash.vert.glsl?raw'
import light from '../shaders/ash.frag.glsl?raw'

const sources=import.meta.glob('../../assets/calligraphy/*.png',{query:'?url',import:'default',eager:true})
const {pages,dissolve}=layout
export const coda=score.byKey.get('afterword')
const last=pages.length-1

// The supplied plates have opaque backgrounds and uneven margins. Keep
// the original coverage of every stroke, and centre the ink, not its file.
async function loadInk(){
  return Promise.all(pages.map(async (page,index)=>{
    const file='../../assets/calligraphy/'+String(index+1).padStart(2,'0')+'.png'
    const texture=sources[file]?await loadTexture(sources[file],'片尾第'+(index+1)+'幅'):typeset(page)
    texture.flipY=false
    return texture
  }))
}
// Missing plates use the same ink shader and the same particle sampler.
// Fit the lines inside the authored region so the last stroke stays in view.
function typeset({lines,bounds:[x0,y0,x1,y1]}){
  const sheet=document.createElement('canvas')
  sheet.width=x0+x1
  sheet.height=y0+y1
  const pen=sheet.getContext('2d')
  pen.fillStyle='#000'
  pen.fillRect(0,0,sheet.width,sheet.height)
  pen.fillStyle='#fff'
  pen.textAlign='center'
  pen.textBaseline='middle'
  const lineHeight=(y1-y0)/lines.length
  lines.forEach((line,i)=>{
    const size=Math.min(i===0?76:62,lineHeight*.81)
    const family='"STKaiti","KaiTi","Kaiti SC","Noto Serif CJK SC","Songti SC",serif'
    pen.font='600 '+size+'px '+family
    const fit=Math.min(1,(x1-x0)/Math.max(1,pen.measureText(line).width))
    pen.font='600 '+(size*fit)+'px '+family
    pen.fillText(line,sheet.width*.5,y0+(i+.5)*lineHeight,x1-x0)
  })
  return new CanvasTexture(sheet)
}
function scatter(image){
  const {width,height}=image
  const paper=document.createElement('canvas')
  paper.width=width;paper.height=height
  const ctx=paper.getContext('2d')
  ctx.drawImage(image,0,0)
  const {data}=ctx.getImageData(0,0,width,height)
  const xyz=[],seeds=[],rand=rng(15707)
  for(let y=0;y<height;y++){
    for(let x=0;x<width;x++){
      const i=(y*width+x)*4
      const coverage=data[i+1]*data[i+3]/65025
      if(coverage<.075)continue
      xyz.push(x+.5,y+.5,coverage)
      seeds.push(rand(),rand(),rand(),rand())
    }
  }
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(xyz),3))
  geometry.setAttribute('aSeed',new BufferAttribute(new Float32Array(seeds),4))
  return geometry
}
function air(){
  const random=rng(813579)
  const values=Float32Array.from({length:108*3},random)
  const geometry=new BufferGeometry()
  geometry.setAttribute('position',new BufferAttribute(values,3))
  return geometry
}

// The final pass runs at the output resolution, even when the cloud
// buffers are reduced. No extra framebuffer or second WebGL context.
export async function afterword(stage){
  const inks=await loadInk()
  const {renderer,lens}=stage
  const scene=new Scene(),cam=new OrthographicCamera(-1,1,1,-1,0,1)
  const u={uInk:U(null),uPage:U(new Vector2()),uAnchor:U(new Vector2()),
    uWindow:U(new Vector2()),uScale:U(1),uAlpha:U(0),uExit:U(0),
    uAge:U(0),uTime:U(0),uUnfold:U(0),uFinal:U(0),uAir:U(0)}
  function add(mesh){
    mesh.frustumCulled=false
    mesh.renderOrder=scene.children.length
    scene.add(mesh)
    return mesh
  }
  const shared={uniforms:u,transparent:true,toneMapped:false,depthWrite:false,depthTest:false}
  function dust(geometry,defines){
    return add(new Points(geometry,new ShaderMaterial({...shared,defines,
      vertexShader:release+drift,fragmentShader:light,blending:AdditiveBlending})))
  }
  const pollen=dust(air(),{AMBIENT:1})
  const sheet=add(new Mesh(new PlaneGeometry(1,1),new ShaderMaterial({...shared,
    vertexShader:front,fragmentShader:release+leaf})))
  const motes=dust(scatter(inks[last].image),{})
  function update(p){
    const t=p.track.cue-coda.cueIn
    p.afterword=t
    const veil=pulse(-.85,.72,dissolve+1.36,dissolve+3.74,t)
    lens.uniforms.uAfterword.value=veil
    u.uAir.value=pulse(-.38,1.86,dissolve+1.39,dissolve+4.28,t)
    pollen.visible=u.uAir.value>0
    sheet.visible=motes.visible=false
    if(!pollen.visible&&t<0)return
    const w=renderer.domElement.width,h=renderer.domElement.height
    u.uWindow.value.set(w,h)
    u.uTime.value=t
    if(t<0||t>dissolve+3.68)return
    const i=pages.findLastIndex(k=>k.at<=t)
    const entry=pages[i],texture=inks[i],age=t-entry.at
    const [x0,y0,x1,y1]=entry.bounds
    const scale=Math.min(h*.000978,w*.845/Math.max(610,x1-x0))
    u.uAge.value=age
    u.uScale.value=scale
    u.uInk.value=texture
    u.uPage.value.set(texture.image.width,texture.image.height)
    u.uAnchor.value.set((x0+x1)*.5,(y0+y1)*.5)
    u.uAlpha.value=smooth(0,i===0?.71:.54,age)
    u.uExit.value=i===last?0:smooth(.48,0,pages[i+1].at-t)
    u.uUnfold.value=t-dissolve
    u.uFinal.value=i===last?1:0
    sheet.visible=t<dissolve+1.86
    motes.visible=i===last&&t>=dissolve-.22
    if(sheet.visible)p.epigraph=entry.lines
  }
  function paint(){
    if(!sheet.visible&&!motes.visible&&!pollen.visible)return
    const clear=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(scene,cam)}finally{renderer.autoClear=clear}
  }
  return {update,paint}
}
