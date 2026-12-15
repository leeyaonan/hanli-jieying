#include <common>
#include <skinning_pars_vertex>
attribute vec3 _weave, _form, _relief;
attribute vec4 _profile;
attribute vec4 _mouth, _facets, _carve;
varying vec4 vFacets,vCarve;
varying vec4 vProfile;
varying vec4 vMouth;
uniform float uBlink,uCry;
uniform vec3 uHero;
uniform float uSize,uFxTime,uBreak;
varying vec3 vN,vP,vBase,vWeave,vForm,vRelief;
void main(){
  #include <skinbase_vertex>
  vec3 transformed=position;
  vec3 objectNormal=normal;
  // Facial motion in the captured head's own frame before skeleton posing.
  vec3 up=vec3(0.,.8660254,.5),outward=vec3(0.,-.5,.8660254);
  // Gather the brow just before the eyes open. The much smaller resting
  // contraction keeps the outer lid clear during the long downward gaze.
  float width=abs(position.x-.05);
  float altitude=dot(position-vec3(.05,1.24,-.052),up);
  float inner=1.-smoothstep(.04,.133,width);
  float bone=smoothstep(.261,.324,altitude)*(1.-smoothstep(.318,.411,altitude));
  bone*=_profile.x*(1.-smoothstep(.127,.188,width));
  float tension=smoothstep(15.2,17.96,uFxTime)*(1.-smoothstep(18.32,21.38,uFxTime));
  float steady=smoothstep(21.4,26.46,uFxTime)*(1.-smoothstep(41.,44.26,uFxTime));
  float contract=.558*tension+.273*uCry+.241*steady;
  float incline=(.0082-.021*inner)*contract*bone;
  float lift=_profile.y*uBlink*.0094+incline-.002*_profile.z*inner*uBlink;
  float drop=_profile.w*uCry;
  transformed+=up*(lift-.048*drop)-outward*(.014*drop+uCry*.019*_mouth.x);
  objectNormal=normalize(normal+.11*drop*up-3.4*lift*outward);
  vFacets=_facets;
  vCarve=_carve;
  vProfile=_profile;
  vMouth=_mouth;
  #include <skinnormal_vertex>
  #include <skinning_vertex>
  vec3 world=(modelMatrix*vec4(transformed,1.)).xyz;
  world=uHero+windOverCloth((world-uHero)/uSize,position,_form,_relief,_weave,uFxTime)*uSize;
  vN=normalize(mat3(modelMatrix)*objectNormal);
  vP=(world-uHero)/uSize;
  vBase=position;
  vWeave=_weave;
  vForm=_form;
  vRelief=_relief;
  gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
}
