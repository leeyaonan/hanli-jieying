import {U,V,smooth} from '../scene/math.js'
import {strips} from './light.js'

const motion=`
attribute vec4 aRand,aVary;
uniform vec3 uWhere,uAxis,uNormal,uAbove;
uniform float uWeather,uDistance,uSpeed,uClock;
uniform vec2 uCss;
varying vec3 vUV;
void main(){
  float z=position.x,w=position.y;
  float side=aRand.x*6.283185+.047*sin(uClock*1.664+142.1*aRand.y);
  float radius=1.03+aRand.y*aRand.y*7.08;
  float depth=(fract(aRand.z-uDistance/43.)-.493)*43.;
  float lengthwise=.314+uSpeed*(1.07+3.46*aRand.w);
  float advance=depth+z*lengthwise;
  vec3 radial=uNormal*cos(side)+uAbove*sin(side);
  vec3 point=uWhere+uAxis*advance+radius*radial;
  float d=distance(cameraPosition,point);
  vec3 trail=normalize(cross(uAxis,cameraPosition-point)+.0000001);
  float width=(.000714+.00239*aVary.x*aVary.x)*d;
  point+=trail*(w*width);
  vec4 eye=viewMatrix*vec4(point,1.);
  gl_Position=projectionMatrix*eye;
  float away=1.-smoothstep(8.,20.,abs(depth));
  float soft=smoothstep(.49,1.141,-eye.z);
  float margin=smoothstep(.35,.938,length(gl_Position.xy/max(.1,-eye.z)));
  float glint=.47+1.87*aVary.z;
  vUV=vec3(z,w,uSpeed*soft*margin*away*glint);
}`
const trace=`
uniform float uWeather;
varying vec3 vUV;
void main(){
  float y=smoothstep(.0,.43,vUV.x)*(1.-smoothstep(.44,1.,vUV.x));
  vec3 colour=mix(vec3(.33,.421,.561),vec3(.086,.448,.466),uWeather);
  gl_FragColor=vec4(colour,y*ribbon(vUV.y,1.)*vUV.z*(.748-.373*uWeather));
}`
export function windLines({scene,s}){
  const u={...s,uSpeed:U(0),uDistance:U(0),uWhere:U(V()),uAxis:U(V()),uNormal:U(V()),uAbove:U(V())}
  const cloud=strips(scene,'迎面风痕',u,motion,trace,531,4,1937,52)
  const vertical=V(0,1,0)
  return (p,visible)=>{
    const speed=smooth(.12,.974,p.speed)
    cloud.visible=visible&&speed>.001
    if(!cloud.visible)return
    u.uSpeed.value=speed
    u.uDistance.value=p.distance
    u.uWhere.value.copy(p.p)
    u.uWhere.value.y+=1.45+p.yRise
    const axis=u.uAxis.value.copy(p.rate).normalize()
    u.uNormal.value.crossVectors(axis,vertical).normalize()
    u.uAbove.value.crossVectors(u.uNormal.value,axis).normalize()
  }
}
