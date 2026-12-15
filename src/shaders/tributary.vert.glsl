uniform float uClock,uRecall,uComet,uDarts;
uniform vec3 uTrack[14];
attribute vec4 aRand,aVary;
varying vec3 vP,vTint;
varying float vEnergy,vDistance;
const float TAU=6.283185;
float t;
vec3 family(float x){
  if(x<.139)return vec3(.063,.326,1.196);
  if(x<.296)return vec3(.263,1.161,.014);
  if(x<.468)return vec3(1.497,.281,.02);
  if(x<.537)return vec3(.511,.423,1.246);
  return vec3(1.86,1.067,.08);
}
vec3 track(float s){
  vec4 r=aRand,f=aVary;
  #ifdef ONE
    float stepAt=min(12.997,s*13.);
    int j=int(floor(stepAt));
    vec3 p=mix(uTrack[j],uTrack[j+1],fract(stepAt));
    float angle=r.x*TAU+.413*t+6.84*s;
    float n=sn(vec2(t*1.69+7.83*s,r.z*16.91))-.5;
    float radius=smoothstep(.0,.174,s)*(.61+2.74*r.y+6.25*s*r.z);
    p.yz+=vec2(sin(angle+.461*n),cos(angle+.461*n))*radius;
    p.y+=s*(8.61*n+5.16*sin(s*11.691+4.16*t+r.z));
    return p;
  #elif defined(DART)
    float a=r.x*TAU;
    vec2 d=vec2(sin(a),cos(a));
    float life=fract(r.z-(.226+.091*r.y)*t);
    float rad=(.047+life*1.036+.069*f.x*s)*1463.;
    // The smaller embers in S124 follow the orange one past the
    // last spur. Their tiny individual tails retain the same drift.
    if(r.x<.316){
      float z=124.+493.*f.z;
      float x=-531.+life*1683.+(64.+177.*f.x)*s;
      float y=214.+249.*f.y+.046*x+3.51*sin(3.73*r.z+t*1.87);
      return vec3(x,y,z+.062*x);
    }
    float drift=.11*sin(4.81*a+life*3.14159);
    float h=277.+244.*r.y+(.029+.048*f.y)*rad+18.*cos(t*1.18+f.x*34.);
    return vec3(d.x*rad,h,d.y*rad)+vec3(d.y,0.,-d.x)*(drift*rad);
  #else
    float group=floor(r.x*21.);
    float seed=hash(group*134.57);
    float angle=group*TAU/21.+.367*seed;
    float thread=fract(r.x*21.)-.5;
    float a=angle-.317*s+.07*t+.044*thread;
    vec2 axis=vec2(sin(a),cos(a));
    float drift=seed*21.-1.602*t;
    float h0=.231+.388*hash(7.31+group);
    vec2 roll=n3(vec2(s*7.96+t*.613,seed*71.49)).xy-.5;
    vec2 wobble=n3(vec2(s*16.11+t*.974,r.y*66.)).xy-.5;
    float swirl=sin(13.41*s+drift)*sin(4.714*s+seed*.714);
    float radius=16.+s*(671.+793.*seed);
    float excursion=sin(s*3.14159+.01);
    float turn=excursion*(84.*swirl+137.*roll.x+42.*thread+16.*wobble.x);
    float e=sin(thread*6.28+t*1.74+16.*s);
    float y=349.+s*(73.+391.*h0)+51.*cos(s*8.347+drift)*excursion;
    y+=47.*roll.y+16.*wobble.y+e*(11.+31.*r.z)*excursion;
    y+=74.*sin(18.*s+seed*6.17)*roll.x*excursion;
    return vec3(axis.x*radius+axis.y*turn,y,axis.y*radius-axis.x*turn);
  #endif
}
void main(){
  t=uClock-186.;
  float s=position.x,w=position.y;
  vec3 p=track(s);
  vec3 axis=normalize(track(s+.008)-p+.0001);
  vec3 eye=cameraPosition-p;
  vec3 side=cross(axis,normalize(eye));
  float h=length(side);
  #ifdef ONE
    float light=step(.211,aRand.w);
    float width=mix(.671+1.39*aRand.z,3.11+7.611*aRand.y,light);
    float head=sqrt(smoothstep(.0,.087,s));
    width*=mix(.927,.736,s)*head;
    width+=.857*head*(1.-smoothstep(.053,.191,s));
    vTint=mix(vec3(2.311,.309,.002),vec3(1.892,.636,.006),aVary.x);
    vTint+=vec3(.811,.471,.017)*(1.-smoothstep(.03,.23,s));
    vEnergy=uComet*mix(.481,.194,light);
  #elif defined(DART)
    float life=fract(aRand.z-(.226+.091*aRand.y)*t);
    float width=(2.14+4.38*aRand.w)*sqrt(smoothstep(.0,.047,s));
    vTint=family(aVary.x);
    vEnergy=3.36*uDarts*smoothstep(.0,.13,life)*(1.-smoothstep(.67,.992,life));
    if(aRand.x<.316){
      vEnergy*=smoothstep(189.35,190.07,uClock);
      width*=.531+.473*smoothstep(190.41,191.31,uClock);
    }
  #else
    float broad=step(.17,aRand.y);
    float width=mix(1.371+4.79*aRand.z,13.+32.*aRand.w,broad);
    width*=.276+1.34*sin(s*3.14159);
    float group=floor(aRand.x*21.);
    vTint=family(hash(group*13.53+1.7));
    if(group==0.||group==4.||group==2.)vTint=vec3(.411,1.267,.027);
    if(group==1.||group==20.)vTint=vec3(1.76,.48,.066);
    vTint=mix(vTint,vec3(1.771,1.441,.591),.476*exp(-s*13.));
    vEnergy=uRecall*mix(1.637,.179,broad)*(.461+.621*aVary.z)*smoothstep(.01,.156,s);
  #endif
  float dist=length(eye);
  vDistance=dist*.001;
  #ifdef DART
    width=min(.037*dist/projectionMatrix[1][1],width);
    vEnergy*=smoothstep(65.,205.,dist);
  #endif
  p+=width*side/max(.371,h)*w;
  vEnergy*=smoothstep(.07,.474,h)*smoothstep(2.,126.,dist);
  vP=vec3(s,w,aRand.z);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
