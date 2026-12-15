attribute vec4 aRand, aVary;
uniform vec3 uCenter,uHero,uBrow;
uniform float uSize,uFxTime,uInward,uOutward,uTide,uRetract,uAfter,uWaves;
varying vec2 vUv;
varying vec4 vThread;
varying float vRate, vPlasma;
const float TAU=6.28318530718;
vec3 at(float u) {
  float t=uFxTime;
  float theta=aRand.x*TAU;
  vec3 pos;
  float phase=4.*u-aVary.y*5.-t*.55;
  float power=1.;
  #if KIND == 0
    float distance=pow(u,1.24);
    float r=(.14+distance*(2.7+3.95*aVary.x))*(.85+.45*aRand.y);
    float ang=theta+.54*distance+.18*sin(phase+aVary.x*6.);
    pos=vec3(sin(ang)*r,.04+distance*(.4+4.81*aRand.z)+.36*u*sin(phase*1.6),cos(ang)*r);
    power=.086+.21*u;
  #elif KIND == 1
    float rise=clamp((t-17.85)*.51,.0,1.6);
    float r=(.309+u*(2.91+3.76*aRand.z))*(rise+.31);
    float ang=theta+.147*sin(phase+4.*aRand.z)+.098*(aVary.w-.5);
    pos=vec3(sin(ang)*r,1.019+cos(ang)*r,(aVary.x-.5)*r*1.38);
    power=.246+.98*u;
  #elif KIND == 2
    float progress=smoothstep(42.26,46.87,t);
    float k=mix(1.,.08,uRetract*uRetract);
    float r=(.289+u*(2.56+2.69*aVary.x))*(.51+.72*progress)*k;
    float ang=theta+.446*sin(phase*.72+aRand.w*7.)-.49*u+.77*uRetract;
    float y=pow(u,.76)*(-.5+5.82*aRand.z*aRand.z)+.42*sin(3.14*u);
    y*=mix(1.,.169,uRetract)*(.63+progress*.544);
    float rise=smoothstep(.73,.99,aRand.z);
    r*=1.-.812*rise;
    y+=1.03*u*rise*(1.-uRetract);
    pos=vec3(cos(ang)*r,mix(.24,-.108,progress)+y,sin(ang)*r);
    if(aVary.z>.789)pos.y+=.35*(1.-uRetract)*sin(2.7*u+aRand.y*3.);
    power=(.223+.91*u)*(.49+.61*k);
  #else
    float ang=theta+.56*u+.19*sin(phase*.8+aRand.y*4.)+.09*t;
    float r=.21+aVary.x*.611+.54*u+.082*sin(phase*1.19);
    pos=vec3(cos(ang)*r,-.38+u*(1.24+1.617*aRand.z),sin(ang)*r);
    if(aRand.y>.51) {
      // Low arcs cross the bright gap underneath the giant and turn into
      // the cloud sea. The S131 projection sees the long trailing strands.
      float leg=.39+3.46*u*u;
      float a=theta+.174*sin(phase+theta*6.)+.36*u;
      pos=vec3(cos(a)*leg,.28+.062*leg*leg+.25*sin(phase+aRand.z*9.),sin(a)*leg);
      pos.y+=u*(aVary.z-.5)*.93;
      pos.y-=.66*u*smoothstep(2.,3.4,leg);
    }
    power=.132+.17*aVary.z;
  #endif
  vec3 perturb=vec3(phase*.65,aRand.w*38.,theta*4.);
  vec3 wiggle=vec3(f3(perturb),f3(perturb+14.11),f3(perturb+31.17))-.5;
  wiggle+=.28*(vec3(ns(perturb*7.),ns(perturb*7.+6.1),ns(perturb*7.+29.6))-.5);
  pos+=power*wiggle*(1.-.68*float(WIDE));
  vec3 origin=uCenter;
  #if KIND == 3
    origin=uHero;
  #endif
  return origin+uSize*pos;
}
void main() {
  float u=position.x;
  float t=uFxTime;
  vec3 w=at(u);
  #if WIDE == 1
    vec3 tangent=normalize(at(min(1.,u+.105))-at(max(0.,u-.105))+.00001);
  #else
    vec3 tangent=normalize(at(u+.009)-w+.00001);
  #endif
  vec3 vector=cross(tangent,normalize(cameraPosition-w));
  float grazing=smoothstep(.11,.65,length(vector));
  vec3 side=normalize(vector+vec3(.00001));
  float breadth;
  #if WIDE == 1
    breadth=.068+.186*aVary.w;
  #else
    breadth=.0035+.031*aVary.w*aVary.w;
  #endif
  float v=smoothstep(.0,.079,u)*(1.-smoothstep(.58,1.,u));
  float strength=1.;
  float timeShift=t*.33;
  #if KIND == 0
    if(aRand.z<.21)breadth*=.252;
    strength=uInward;
    timeShift*=-1.;
  #elif KIND == 1
    strength=uOutward;
    breadth*=1.53+float(WIDE)*.94;
    v*=smoothstep(.0,.19,u)*(.78+.64*u);
    timeShift=t*.69;
  #elif KIND == 2
    strength=uTide;
    breadth*=(1.97+.591*float(WIDE))*(1.-.64*uRetract*uRetract)*(.87+.76*smoothstep(.72,1.,aRand.z));
    v*=smoothstep(.0,.114,u)*(.58+1.29*u)*(.62+uRetract*.45+.59*aVary.w);
    timeShift=t*.57-max(0.,t-48.)*1.5;
  #else
    breadth*=.58+float(WIDE)*.37;
    strength=uAfter*(.471+.29*float(WIDE))*(.45+.55*smoothstep(.28,1.16,length((w-uHero).xz)/uSize));
    timeShift=t*.17;
  #endif
  #if WIDE == 0 && KIND != 2
    vec3 eyeRay=normalize(w-cameraPosition);
    vec3 toHead=uBrow-cameraPosition;
    float atHead=dot(toHead,eyeRay);
    float nearHead=length(toHead-atHead*eyeRay)/uSize;
    strength*=.028+.972*smoothstep(.157,.34,nearHead);
  #endif
  float radius=breadth*(.19+v)*(.71+.41*sin(aRand.w*51.+u*5.-t))*(.11+.89*grazing);
  gl_Position=projectionMatrix*viewMatrix*vec4(w+side*position.y*radius*uSize,1.);
  vUv=vec2(u,position.y);
  vRate=timeShift;
  vPlasma=aRand.z;
  vThread=vec4(aVary.y,aVary.z,strength*v*grazing,aRand.w);
}
