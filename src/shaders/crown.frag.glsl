uniform float uClock;
varying vec3 vHue;
varying float vFire;
#ifndef MOTES
varying vec4 vStrip;
#endif
void main(){
  #ifdef MOTES
    vec2 q=gl_PointCoord*2.-1.;
    float a=sat(1.-dot(q,q));
  #else
    float t=vStrip.x, y=vStrip.y;
    float wide=vStrip.w;
    vec2 p=vec2(t*5.39-.713*uClock,37.*vStrip.z);
    float surge=sn(p*.74+.66*vStrip.z);
    float flutter=sn(p*2.131+vec2(.691*uClock,.161*y));
    float current=pow(sat(surge*1.15+flutter*.45-.23),1.821);
    float axis=.35*(flutter-.5)+.31*(surge-.5);
    float w=abs(y+axis);
    vec2 q=p+vec2(.0,y*1.81);
    float filament=sn(q*vec2(2.71,6.)+flutter);
    float wake=sn(q*vec2(6.65,11.62)+.691*flutter);
    float a=sd(w,mix(.317,.39,wide))*(.253+.764*filament+.167*wake);
    a+=mix(.746,.095,wide)*sd(w,.077)*(.211+.699*surge);
    a*=sat(2.761-2.761*abs(y))*(.123+1.82*current);
  #endif
  gl_FragColor=vec4(vHue,a*vFire);
}
