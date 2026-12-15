import * as T from 'three'
import {rng} from '../math.js'
export function sprayFoam(area,s){
  const data=[],r=rng(19893)
  for(let i=0;i<850;i++){
    data.push(r(),r(),r(),r())
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(3*data.length/4),3))
  g.setAttribute('seeds',new T.Float32BufferAttribute(data,4))
  const m=new T.ShaderMaterial({
    uniforms:s,transparent:true,depthWrite:false,
    vertexShader:`
      uniform float uClock,uWeather;
      attribute vec4 seeds;
      uniform vec2 uCss;
      varying vec2 vData;
      void main(){
        float h=seeds.w;
        float t=fract(seeds.x+uClock*(.69+1.12*h));
        float az=seeds.y*6.283;
        float power=.196+.974*seeds.z;
        vec3 spatial=vec3(.488+cos(az)*(1.55+power*t*1.38),
          -.37+4.*t*(1.-t)*power*(.12+.79*h),5.87+sin(az)*(.26+1.12*t));
        vec4 eye=modelViewMatrix*vec4(spatial,1.);
        gl_Position=projectionMatrix*eye;
        float fog=step(.743,h);
        gl_PointSize=clamp((.022+fog*.587)*uCss.y/-eye.z,1.,45.);
        vData=vec2((1.-.81*uWeather)*(1.-t)*(1.-.71*fog),fog);
      }`,
    fragmentShader:`
      varying vec2 vData;
      void main(){
        float d=length(gl_PointCoord-.5);
        gl_FragColor=vec4(vec3(.429,.601,.629),vData.x*(1.-smoothstep(.0,.48,d)));
      }`
  })
  const spray=new T.Points(g,m)
  spray.name='飞泉水沫';spray.renderOrder=5;spray.frustumCulled=false
  area.add(spray)
}
