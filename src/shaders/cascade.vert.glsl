uniform float uClock,uFleeting,uOrbitHeight,uOrbitRadius;
varying vec3 vP;
varying float vZ,vHue;
#ifdef GRIT
uniform vec2 uCss;
#elif !defined(CURTAIN)
attribute vec4 aRand,aVary;
vec3 veil(float h,float a,float r){
  float time=(uClock-125.)*.316;
  float drift=sn(vec2(a*12.487+time*.33,.168*time+2.91*h));
  float d=sn(vec2(31.1*a-time*.241,8.3*h+time*.618));
  float move=.017*sin(a*9.+time*1.91+h*3.6);
  a+=.081*(drift-.5)+move+.047*(d-.5)+.053*h;
  r+=(drift-.5)*143.+34.*d;
  float y=mix(84.,uOrbitHeight+97.,h);
  return vec3(sin(a)*r,y,cos(a)*r);
}
#endif
void main(){
  float t=uClock-120.;
  #ifdef CURTAIN
    float h=uv.y;
    float a=uv.x*6.283185;
    vec2 radial=vec2(sin(a),cos(a));
    float r=mix(1031.,781.,h)+54.*sin(a*6.+3.2*h+.174*t);
    vec3 q=vec3(r*radial.x,h*1139.+13.,r*radial.y);
    vP=q*.0038;
    vHue=h;
  #elif defined(GRIT)
    float a=position.x*6.283185;
    float r=102.+1059.*sqrt(position.y);
    float h=fract(position.z+(.018+.084*fract(position.y*341.))*t);
    a+=.061*sin(8.*h+position.y*93.+t*.42)+t*.008;
    vec3 q=vec3(sin(a)*r,84.+h*(uOrbitHeight+111.),cos(a)*r);
    vP=vec3(h,position.y,fract(position.x*327.11));
    vHue=.5+.5*sin(t*5.+position.y*331.197);
  #else
    float h=mix(.018+aVary.x*.333,.772+.243*aRand.y,position.x);
    float phase=6.283185*aRand.x;
    float rad=mix(29.,uOrbitRadius*1.24,pow(aRand.z,1.68));
    vec3 q=veil(h,phase,rad);
    vec3 dir=normalize(veil(h+.015,phase,rad)-q);
    vec3 side=cross(dir,normalize(cameraPosition-q));
    float w=mix(2.4,82.,aVary.y*aVary.y);
    q+=position.y*w*normalize(side+.0001)*smoothstep(.01,.389,length(side));
    vP=vec3(position.x,position.y,aRand.y+3.*aRand.w);
    vHue=aVary.y;
  #endif
  vec4 eye=viewMatrix*vec4(q,1.);
  vZ=-eye.z;
  gl_Position=projectionMatrix*eye;
  #ifdef GRIT
    gl_PointSize=clamp(1.04+uCss.y*projectionMatrix[1][1]*(.007+.68*pow(vP.z,6.))/max(17.,vZ),1.,5.9);
  #endif
}
