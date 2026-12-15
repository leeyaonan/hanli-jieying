import * as T from 'three'
// A very soft occlusion footprint underneath the actual directional shadows.
// All instances share one draw. Visible only on plane level at the two sites.
export function contacts(parent,count){
  const shape=new T.PlaneGeometry(1.08,.893).rotateX(-Math.PI*.5)
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`
    varying vec2 vCorners;
    void main(){
      vCorners=uv-.5;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader:`
    varying vec2 vCorners;
    void main(){
      vec2 uv=vCorners;
      float d=dot(uv,uv);
      float a=exp(-d*15.)*.52+exp(-d*39.)*.31;
      gl_FragColor=vec4(.003,.004,.006,a*(1.-smoothstep(.09,.23,d)));
    }`,
    polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
  })
  const mesh=new T.InstancedMesh(shape,material,count)
  mesh.name='足底遮蔽';mesh.frustumCulled=false;mesh.renderOrder=1
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(mesh)
  return mesh
}
