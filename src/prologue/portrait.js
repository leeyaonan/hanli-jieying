import {v,lerp,ease,PI} from './arena.js'

// An offset, medium telephoto portrait opens on the right third. Follow
// the outside shoulder and align with the gaze before crossing the eye line.
export function portrait(camera,m,elapsed,t,seed,heading){
  const rotation=heading-PI
  const landscape=camera.aspect>1.1
  const soft=ease(0,.60,t),orbit=ease(.03,.66,t)
  const bend=ease(.54,.86,t),eyes=ease(.77,1,t)
  const tick=seed+elapsed*.36,wave=(1-soft)*Math.sin(tick)
  const angle=lerp(.527+.014*wave,2.72,orbit)
  // A longer lens frames the ridge between the banners. Release the
  // compression as she turns, keeping her face at the same screen height.
  const tele=1+.59*ease(1.08,1.31,camera.aspect)*(1-ease(.028,.55,t))
  const radius=lerp(1.373+.021*wave,.984,orbit)*tele
  const pos=camera.position.copy(m.p)
  pos.x+=lerp(lerp(-Math.sin(angle)*radius,-.455,bend),0,eyes)
  pos.z+=lerp(lerp(-Math.cos(angle)*radius,-.114,bend),-.112,eyes)
  pos.y=lerp(lerp(1.426+(.104+.008*wave)*tele,1.686,soft),1.596,eyes)
  // Orbit in her own frame so both the opening pose and the end of
  // the dolly share the same sightline across the terrace.
  pos.sub(m.p).applyAxisAngle(v(0,1),rotation).add(m.p)
  const center=v()
  const yaw=lerp(angle,PI,ease(.42,.787,t))+rotation
  center.set(Math.sin(yaw),0,Math.cos(yaw))
  const up=lerp(1.426,1.34,soft)
  center.y=lerp((up-pos.y)/radius,-Math.tan(.17),ease(.4,.94,t))
  const width=camera.aspect*1024,shift=(landscape?.214:.092)*(1-ease(.07,.65,t))
  camera.setViewOffset(width,1024,-width*shift,0,width,1024)
  const fov=lerp(landscape?31.8:44,53,soft)+24*ease(.43,1,t)
  camera.fov=360/PI*Math.atan(Math.tan(fov*PI/360)/tele)
  camera.userData.portrait={depth:radius-.043,aperture:.00255*(1-ease(.19,.7,t))}
  return pos.clone().add(center)
}

// A warm diffuse key, cool edge and low fill in view space. These uniforms
// affect Mu alone, fade with the camera move and never light the plaza.
export function portraitLighting(meshes){
  const strength={value:0}
  for(const mat of new Set(meshes.map(o=>o.material))){
    const original=mat.onBeforeCompile
    mat.onBeforeCompile=(shader,renderer)=>{
      original.call(mat,shader,renderer)
      shader.uniforms.pPortrait=strength
      shader.fragmentShader='uniform float pPortrait;\n'+shader.fragmentShader.replace(
        '#include <opaque_fragment>',`
        if(pPortrait>.001){
          float edge=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
          float key=max(0.,dot(normal,normalize(vec3(-.42,.47,.9))));
          float back=max(0.,dot(normal,normalize(vec3(.85,.27,-.08))));
          outgoingLight+=pPortrait*(diffuseColor.rgb*(vec3(.21,.265,.305)+key*vec3(.78,.68,.57)+back*.34)
                      +vec3(.61,.51,.34)*edge*back*.53);
        }
        #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=> 'mu-portrait-v2'
  }
  return strength
}
