#include <common>
#include <skinning_pars_vertex>
attribute vec3 _weave, _form, _relief;
attribute vec4 _profile;
attribute vec4 _mouth, _facets, _carve;
varying vec4 vFacets,vCarve;
varying vec4 vProfile;
varying vec4 vMouth;
uniform float uBlink,uCry;
#ifdef HANLI_HEAD
uniform float uHeadIndex;
#endif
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
  #if defined(HANLI_HEAD) && defined(USE_SKINNING)
  if(_weave.x>.045 && _relief.y<.61){
    float deep=dot(position-vec3(.05,1.24,-.052),outward);
    float fall=smoothstep(-.38,.034,altitude)*smoothstep(.018,.107,deep)*smoothstep(.09,.52,_weave.x);
    if(fall>.0){
      float side=sign(position.x-.05);
      float h=altitude+.052;
      vec3 q=vec3(.05,1.24,-.052);
      q.x+=side*(.162+clamp((width-.22)*.42,-.016,.033));
      q+=up*(.18+h*.72)+outward*(-.068+.23*(deep-.161));
      vec4 tip=bindMatrixInverse*getBoneMatrix(uHeadIndex)*bindMatrix*vec4(q,1.);
      transformed=mix(transformed,tip.xyz,fall);
    }
  }
  // Loose5 and Loose6 begin in front of the ears, Loose0..4
  // emerge from the knot. Only the roots follow the new skull. Blend to
  // the original articulated simulation down the length of each lock.
  if(_relief.y>.78 && _weave.x>.62){
    float nearFace=step(68.5,skinIndex.x);
    float attach=smoothstep(mix(-.235,-.47,nearFace),.103,altitude);
    float deep=dot(position-vec3(.05,1.24,-.052),outward);
    float spread=deep+.309+altitude*.55;
    vec3 frontLock=vec3(sign(position.x-.05)*(.177+.53*(width-.205)),
        .182+.819*altitude,.062+.72*(.156-altitude)+.54*spread);
    vec3 ponytail=vec3(.775*(position.x-.05),.136+.817*altitude,
        -.161+.44*(altitude-.146)+.46*spread);
    vec3 offset=mix(ponytail,frontLock,nearFace);
    vec3 q=vec3(.05+offset.x,1.24,-.052)+up*offset.y+outward*offset.z;
    vec4 root=bindMatrixInverse*getBoneMatrix(uHeadIndex)*bindMatrix*vec4(q,1.);
    transformed=mix(transformed,root.xyz,attach);
  }
  #endif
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
