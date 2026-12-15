uniform float uClock,uHusk,uCrestWind;
uniform vec2 uCss;
varying vec3 vLocal,vLight;
varying float vWeight;
#ifdef STREAK
attribute vec4 aRand,aVary;
vec3 trail(float u,float t){
  float angle=6.283185*aRand.x;
  float sway=sn(vec2(u*2.38-t*.61,57.19*aRand.x))-.5;
  float wobble=sn(vec2(u*6.17-t*.84,226.351*aRand.y))-.5;
  float phase=angle+sway*.81+.177*u-.241*t+.317*wobble;
  float r=(39.+141.*aRand.z)*(1.-u*.94)+u*u*(317.+577.*aVary.z);
  r+=43.*wobble+56.*sway;
  float altitude=(1747.+616.*aVary.y)*u;
  return vec3(sin(phase)*r,209.+altitude,cos(phase)*r);
}
#endif
const float TAU=6.283185;
void main(){
  float t=uClock-183.11;
  float rise=uCrestWind;
  float push=smoothstep(.09,.38,t);
  float disperse=smoothstep(.46,1.317,t);
  float width=236.+137.*push+231.*disperse;
  #ifdef STREAK
    float u=position.x,offset=position.y;
    vec3 p=trail(u,t);
    vec3 before=trail(u-.012,t),after=trail(u+.012,t);
    vec3 eye=normalize(cameraPosition-p);
    vec3 axis=normalize(after-before);
    vec3 side=cross(eye,axis);
    float radius=(21.71+44.*aRand.z*aRand.z)*(.81+.414*u);
    p+=side*radius*offset;
    float pulse=smoothstep(.541,.98,t)*(1.-smoothstep(1.18,1.431,t));
    float thin=smoothstep(.233,.927,rise)*(1.-smoothstep(1.784,2.811,rise));
    float life=pulse+thin;
    vLocal=vec3(u,offset,aRand.z);
    vLight=mix(vec3(.007,.876,.539),vec3(1.35,1.04,.29),step(.827,aRand.y));
    vWeight=length(side)*life*uHusk;
    float glimmer=mix(.124,.771,smoothstep(.587,.984,aVary.x));
    vWeight*=glimmer*(.307*pulse+.863*thin)*smoothstep(.023,.183,u)*(1.-smoothstep(.71,1.,u));
    vWeight*=1.-smoothstep(.176+.781*rise,.56+rise,u)*thin;
  #elif defined(CLOUD)
    // Fragments left in the column fold away into the surrounding air.
    float a=uv.x*TAU;
    float h=uv.y;
    vec2 radial=vec2(cos(a),sin(a));
    float warp=sn(radial*4.74+vec2(h*3.97-.72*t,t*.28))-.5;
    float r=width*(1.13+.214*sin(h*4.83-t*.71)+.57*warp);
    r*=1.+.467*disperse;
    r+=.091*width*sin(5.*a-.214*t+h*3.34);
    float climb=2179.-713.*smoothstep(.94,1.33,t);
    float y=84.+h*climb+147.*warp;
    vec3 p=vec3(radial.x*r,y,radial.y*r);
    vLocal=vec3(radial.x,h*1.347,radial.y);
    vLight=vec3(h,warp,1.);
    float edge=abs(dot(normalize(cameraPosition-p).xz,radial));
    float billow=sn(radial*2.3+h*3.1-t*.4);
    float distanceFromEdge=smoothstep(.16,.747,edge);
    vWeight=uHusk*smoothstep(0.,.217,h)*(1.-smoothstep(.516,.935,h));
    vWeight*=(.016+.871*distanceFromEdge)*(.18+billow*.88)*(1.-.863*smoothstep(.17,1.19,rise));
  #else
    // Fine ash from a single rush. Follow one of the coiling paths
    // in world space, then disperse as the wave travels above the hills.
    vec3 id=position;
    float strand=floor(id.x*457.);
    vec3 seed=fract(vec3(47.154,78.261,16.762)*strand);
    float q=id.y;
    float u=fract(q+t*(.121+.194*seed.z));
    float strandA=TAU*seed.x+.38*t+u*2.27;
    float n=sn(vec2(5.11*u-.63*t,99.*seed.x+t*.13))-.5;
    float pattern=sn(vec2(13.*u-t,42.789*seed.y))-.5;
    float az=strandA+1.326*n+.314*pattern;
    float l=sin(q*21.46+seed.x*51.+t*.367);
    float ring=.137+.773*seed.y+.127*l+.101*pattern-.213*u;
    float r=width*ring*(1.-.587*smoothstep(.0,.684,rise));
    float height=mix(1667.,861.,disperse)*(1.-.416*smoothstep(.071,.674,rise));
    float flow=sin(6.43*u+18.3*seed.z+t);
    vec3 p=vec3(sin(az)*r,139.+height*u+99.*n+38.*flow,cos(az)*r);
    vec3 soot=fract(id*vec3(7381.68,328.15,1371.61));
    p+=(soot-.5)*(1.+48.*id.z*id.z+71.*pow(id.z,6.));
    float lift=smoothstep(.012,.691,rise)*step(.584,id.z);
    float bend=rise*(.41+.687*seed.y);
    vec3 lifted=vec3(width*ring*(.093+1.043*bend)*sin(az),244.+(293.+1157.*bend)*q,
       width*ring*(.096+1.124*bend)*cos(az));
    p=mix(p,lifted+(soot-.5)*rise*134.,lift);
    float lit=fract(id.x*2319.);
    float halo=.324+.84*lit*lit+.56*max(0.,flow);
    vLocal=seed;
    vLight=mix(vec3(.133,1.341,.821),vec3(1.92,1.637,.321),smoothstep(.24,.84,seed.z));
    vWeight=uHusk*halo*mix(1.,.346,id.z)*(.857+.68*lift)*(1.-.54*smoothstep(.12,.98,rise)*(1.-lift))*smoothstep(.01,.21,u)*(1.-smoothstep(.61,1.,u));
  #endif
  vec4 view=viewMatrix*vec4(p,1.);
  #if !defined(CLOUD) && !defined(STREAK)
    float size=(.47+1.091*lit*lit)*(.917+lift*.38);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*size/max(1.,-view.z),1.,7.6);
  #endif
  vWeight*=smoothstep(9.,267.,-view.z);
  gl_Position=projectionMatrix*view;
}
