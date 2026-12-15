uniform float uClock;
uniform float uElement;
varying vec3 vP,vN,vEye;
void main() {
  vec3 v=position;
  float t=uClock*.601+uElement*73.;
  float n=noise3(v*6.+vec3(t,-.213*t,.341*t))-.5;
  float f=noise3(v*18.+vec3(-.18*t,1.22*t,.0))-.5;
  float jitter=uElement> .5 && uElement<1.5 ? .053 : .017;
  vec3 world=(modelMatrix*vec4(v*(1.+jitter*(n+.513*f)),1.)).xyz;
  vP=v;
  vN=normalize(mat3(modelMatrix)*normal);
  vEye=cameraPosition-world;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
