import {score} from '../timeline/score.js'

// Compile with the same HDR target, lights and shadows as the colour pass.
// The GL driver also defers work (texture upload, vertex arrays and depth
// materials) until a real draw. Touch each family once at a small viewport,
// under the load screen, without creating audio or saving rendered frames.
export async function prepare(world,progress){
  const {stage,frame}=world
  const {renderer,camera,scene,composer}=stage
  const viewport=renderer.getRenderTarget()
  const samples=[
    [2.21,5],[14.22,1],[15.12,1],[58.89,1],[77.16,1],[82.17,5],[95.09,1],
    [118.27,4],[139.01,1],[143.1,5],[157.38,5],[169.15,1],[183.72,1],
    [190.66,5],[197.32,5],[210.54,1],[212.63,1],[219,5],[230.3,1],[230.3,5],[239.56,1],
  ]
  const end=score.byKey.get('afterword').cueIn
  for(const offset of [1,4,7,10,13,16,20.3])samples.push([end+offset,1])
  stage.resize(256,144)
  try{
    world.sample(2,1)
    renderer.setRenderTarget(composer.readBuffer)
    await renderer.compileAsync(scene,camera)
    renderer.setRenderTarget(viewport)
    progress(.62)
    for(const [i,[time,mode]] of samples.entries()){
      frame(score.toPlayhead(time),mode)
      progress(.62+.36*(i+1)/samples.length)
      if(!(i%3))await new Promise(resolve=>setTimeout(resolve,0))
    }
    // Touch small shadow targets and distant actors before the first
    // automatic downscale, without presenting a frame to the visitor.
    stage.scale(.621)
    stage.resize(256,144)
    frame(143.1,5)
  }finally{
    renderer.setRenderTarget(viewport)
    camera.clearViewOffset()
    stage.scale(1)
  }
}
