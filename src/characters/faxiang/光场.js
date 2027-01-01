// 每帧在包围网格上求连续的体光，再用原始射线和全尺寸深度合成。
// 只共享相邻射线的辐亮度，不沿时间累积。换机、拖动和暂停走同一路径。
const clear=new Float32Array(4)

// 借用两次深度抓取之间已有的绘制顺序。背光与涡场不依赖法相首面，
// 腰下雾和掠面气浪需要首面深度。每组完成后只切回主画面一次。
export function lightFields(T){
 const batches={Solid:new Set(),Lower:new Set()}
 function attach(mesh,fragmentShader,stride,withPath=false){
  const batch=withPath?batches.Lower:batches.Solid
  const draw=prepare(T,mesh,fragmentShader,stride,withPath,batch)
  batch.add(draw)
 }
 function draw(name,renderer,scene,camera){
  const main=renderer.getRenderTarget()
  const face=renderer.getActiveCubeFace(),level=renderer.getActiveMipmapLevel()
  try{
   for(const pass of batches[name])pass(renderer,scene,camera,main)
  }finally{
   if(renderer.getRenderTarget()!==main)renderer.setRenderTarget(main,face,level)
  }
 }
 return {attach,draw}
}

function prepare(T,mesh,fragmentShader,stride,withPath,batch){
 const mat=mesh.material
 const view=new T.Vector2(),step=new T.Vector2()
 const field=new T.ShaderMaterial({
  vertexShader:mat.vertexShader,fragmentShader,side:mat.side,
  uniforms:{...mat.uniforms,uStride:{value:step}},
  depthWrite:false,depthTest:false,blending:T.NoBlending,toneMapped:false
 })
 const light={value:null},path={value:null}
 mat.uniforms={...mat.uniforms,uRadiance:light,uView:{value:view},uOpticalPath:path}
 const targets=new Map()
 function draw(renderer,scene,camera,main){
  if(!mesh.visible||!mat.visible||!mesh.layers.test(camera.layers))return
  if(main)view.set(main.width,main.height)
  else renderer.getDrawingBufferSize(view)
  // 小窗口或宿主降低内部尺寸时，避免对雾纹再按固定倍数缩小。
  const ratio=typeof stride==='function'?stride(mat.uniforms):stride
  const spacing=Math.min(ratio,Math.max(1,view.y/300))
  const w=Math.ceil(view.x/spacing),h=Math.ceil(view.y/spacing)
  let target=targets.get(renderer)
  if(!target){
   target=new T.WebGLRenderTarget(w,h,{type:T.HalfFloatType,depthBuffer:false,count:withPath?2:1})
   if(withPath)target.textures[1].format=T.RedFormat
   targets.set(renderer,target)
  }
  target.setSize(w,h)
  step.set(view.x/w,view.y/h)
  light.value=target.texture
  if(withPath)path.value=target.textures[1]
  // onBeforeRender 在 Three 更新 modelViewMatrix 之前执行。沿用同一个包围网格，
  // 直接画当前层，不递归遍历场景，也不修改宿主的清屏色。
  mesh.modelViewMatrix.multiplyMatrices(camera.matrixWorldInverse,mesh.matrixWorld)
  renderer.setRenderTarget(target)
  const gl=renderer.getContext()
  renderer.state.buffers.color.setMask(true)
  gl.clearBufferfv(gl.COLOR,0,clear)
  if(withPath)gl.clearBufferfv(gl.COLOR,1,clear)
  renderer.renderBufferDirect(camera,scene,mesh.geometry,field,mesh,null)
 }
 mat.addEventListener('dispose',()=>{
  batch.delete(draw)
  field.dispose()
  for(const target of targets.values())target.dispose()
  targets.clear()
  light.value=path.value=null
 })
 return draw
}

// 积分层额外记下有效光程。插值光程和本像素相差超过 6 毫米（局部坐标）时，回到原射线重新积分。
export const opticalPath=`
#ifdef FX_INTEGRATE
 uniform vec2 uStride;
 layout(location=1) out float pathLength;
 ivec2 surfacePixel(){return ivec2(gl_FragCoord.xy*uStride);}
#else
 uniform highp sampler2D uRadiance,uOpticalPath;
 uniform vec2 uView;
 ivec2 surfacePixel(){return ivec2(gl_FragCoord.xy);}
 bool samePath(float span){
  return abs(texture(uOpticalPath,gl_FragCoord.xy/uView).r-span)<.006;
 }
#endif
`
