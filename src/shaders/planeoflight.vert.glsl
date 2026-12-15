uniform float uClock,uOrbitHeight,uOrbitRadius,uUnravel,uSweepIn,uNucleus;
varying vec3 vField;
varying float vFog;
void main(){
  float scale=max(uOrbitRadius,414.);
  vec2 p=position.xy*6.;
  float t=uClock-139.;
  float h=sin(1.34*t+3.6*p.x)*sin(1.871*p.y-.71*t);
  float cloud=sn(p*2.671+.147*t)-.5;
  float v=.13*h+.31*cloud;
  vec3 point=vec3(p.x,v*(.347+.583*uUnravel),p.y);
  point.y*=1.-.89*smoothstep(-.741,.54,uSweepIn);
  point.y-=.41*smoothstep(1.08,2.67,length(p))*uUnravel;
  float depth=(9.+.91*uNucleus)*smoothstep(.0,.421,uSweepIn);
  vec3 world=vec3(.0,uOrbitHeight-depth,.0)+point*scale;
  vField=point;
  vFog=smoothstep(49.,204.,distance(world,cameraPosition));
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
