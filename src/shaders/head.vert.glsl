varying vec3 vCornea;
varying float vSkyHeight;
uniform mat4 uCollar;
#include <common>
#include <morphtarget_pars_vertex>
varying vec3 vN,vV,vP,vBind;
varying vec2 vST;
uniform float uPart,uFxTime;
void main(){
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <morphnormal_vertex>
  #include <morphtarget_vertex>
  if(uPart>8.5 && uPart<10.5){
    float tip=1.-smoothstep(.008,.33,position.y);
    transformed.x+=(.006*sin(2.04*uFxTime+position.y*7.6)-.004)*tip*tip;
    transformed.z+=.012*cos(1.32*uFxTime+position.x*8.)*tip*tip;
  }
  if(uPart>.5 && uPart<1.5){
    // Bind the lower rings to the torso. At the jaw they follow the skull.
    // The original collar is skinned mostly to the root, not the head.
    float blend=1.-smoothstep(-.075,.086,position.y);
    vec3 lower=position;
    lower.x*=1.10;
    lower.z+=.017*smoothstep(-.042,.074,lower.z);
    vec3 base=(uCollar*vec4(lower,1.)).xyz;
    transformed=mix(transformed,base,blend);
    objectNormal=normalize(mix(objectNormal,mat3(uCollar)*objectNormal,blend));
  }
  vP=transformed*665.;
  vBind=position*665.;
  vec4 view=modelViewMatrix*vec4(transformed,1.);
  vV=-view.xyz;
  vN=normalize(normalMatrix*objectNormal);
  vCornea=vec3(0.,0.,1.);
  vSkyHeight=0.;
  if(uPart>2.5&&uPart<3.5){
    vec2 surface=(vBind.xy-vec2(55.65*sign(vBind.x),188.68))/vec2(11.22,10.91)*.423;
    vCornea=normalMatrix*vec3(surface,sqrt(max(.01,1.-dot(surface,surface))));
    vec3 eye=vec3(55.65*sign(vBind.x),188.68,178.766)/665.;
    vec3 center=normalize((modelViewMatrix*vec4(eye,1.)).xyz);
    vSkyHeight=reflect(center,normalize(normalMatrix*vec3(0.,0.,1.))).y;
  }
  vST=vec2(uv.x,1.-uv.y);
  gl_Position=projectionMatrix*view;
}
