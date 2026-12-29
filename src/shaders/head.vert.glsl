varying vec3 vCornea;
varying float vSkyHeight;
#include <common>
#include <morphtarget_pars_vertex>
varying vec3 vN,vV,vP,vBind;
varying vec2 vST;
uniform float uPart;
void main(){
  vec3 objectNormal=normal;
  vec3 transformed=position;
  #include <morphnormal_vertex>
  #include <morphtarget_vertex>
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
