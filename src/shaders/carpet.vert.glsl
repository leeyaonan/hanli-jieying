uniform float uClock,uTrain,uCloth,uWake,uGust,uLift;
uniform vec2 uExtent;
// Locally pinned in the middle. The pressure wave travels towards the tail.
vec3 carpetAt(vec2 uv){
  vec2 local=(uv-.5)*uExtent;
  float x=local.x,z=local.y-.32;
  // The long length of unrolled cloth in the sun (#10446–10474)
  // forms another two waves behind the pinned section under her feet.
  float train=uTrain*pow(max(0.,1.-uv.y*2.263),1.36);
  z-=5.41*train;
  x+=train*(1.03+.21*sin(1.791*uClock+.731*z));
  float point=smoothstep(.313,1.52,length(vec2(x,z)*vec2(.973,.63)));
  float p=(2.34*z+.143*sin(3.1*x+uClock*1.861)+3.831*uClock);
  float margin=smoothstep(.66,1.,abs(2.*uv.x-1.));
  float tip=pow(max(0.,(uv.y-.64)*2.778),1.74);
  float aft=pow(max(0.,(.43-uv.y)*2.34),1.54);
  float crossWind=.054*sin(3.92*x+.47*z+3.46*uClock);
  float high=.71*sin(p)+.17*sin(p*2.14+x*.371)+.266*cos(1.41*z+3.282*uClock+.19*x);
  float wind=.52+.41*uWake+.71*uGust;
  float fold=(.166+tip*.22+aft*.301)*high*wind;
  float curled=margin*(.053+crossWind+sin(.831*p+x)*.036)+(.194+.141*cos(p*.436))*tip+.197*aft;
  float wave=point*(fold+curled+crossWind*(.28+margin))+.0165*point*sin(6.824*x+1.26*z+.74*p);
  // The tail trails down in the rising, front-facing departure shot.
  wave=wave*uCloth-.77*train-(1.-uCloth)*aft*.63;
  return vec3(x+.022*high*sign(x)*margin,wave-.027*point,z);
}
