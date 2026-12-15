uniform float uClock,uDustShift,uGoldenDust,uSmokeGold,uAshSize,uFallout,uAurora;
uniform vec3 uHall;
uniform vec2 uCss;
varying vec3 vDust,vGlow;
varying float vIntensity;
#ifdef RISER
attribute vec4 aRand,aVary;
#endif
const float TAU=6.283185;
vec3 palette(float c){
  vec3 base=mix(vec3(.93,.31,.053),vec3(1.76,1.339,.549),c);
  if(c<.136)base=vec3(.093,1.193,.574);
  if(c<.07)base=vec3(.069,.667,1.278);
  if(c>.921)base=vec3(.928,.693,1.394);
  return base;
}
float t;
#ifdef RISER
vec3 flow(float s){
  float az=TAU*aRand.x-.107*t+.237*s;
  float start=.481+.743*aRand.y;
  float swirl=sn(vec2(5.4*s+.231*t,113.*aRand.z))-.5;
  float ring=268.+uAshSize*start*(1.-.211*s);
  float offset=az+(s-.5)*(.196+.721*aVary.x);
  float f=az*3.37+t*.284+21.*aRand.z;
  float high=sin(f)*.107+.413*(aRand.w-.5);
  float y=high-.316*s*s+.38*sin(3.*offset+.213*t);
  float bend=sn(vec2(.251*f+.516*t,s*2.78-.211*t))-.5;
  float h=.123*bend+.034*swirl;
  float waver=sn(vec2(87.*aVary.y,15.7*s+t*.762))-.5;
  float r=ring+uAshSize*h;
  vec3 p=vec3(r*sin(offset),718.+(y+h+.087*waver)*uAshSize,r*cos(offset));
  p.y+=42.*sin(t*.37+offset*2.);
  return p;
}
#endif
void main(){
  t=uClock-169.78;
  #ifdef DUST_CLOUD
    vec2 p=position.xy*2.;
    #ifdef SIDE
      vec3 world=vec3(-112.-451.*uDustShift+2743.*p.x,778.+1562.*p.y,-487.+513.*p.x);
      float weight=.831;
      float rift=smoothstep(175.,181.,uClock)*(1.-smoothstep(184.133,186.17,uClock));
      world=mix(world,vec3(418.+1674.*p.x,1711.+1912.*p.y,-597.+2067.*p.x),rift);
    #else
      vec3 world=vec3(1658.*p.x-114.*uDustShift,804.+779.*p.y,98.+68.*p.x);
      float weight=1.;
    #endif
    float wave=sn(7.*p+vec2(-.131,.037)*t)-.5;
    world.z+=wave*137.+127.*sin(4.571*p.y+p.x*6.74+t*.146);
    world.y+=wave*71.;
    vDust=vec3(p,wave);
    vGlow=vec3(max(.0,1.-abs(p.y)),0.,0.);
    vIntensity=weight*uSmokeGold;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  #elif defined(RISER)
    float s=position.x;
    vec3 p=flow(s),b=flow(s+.015);
    vec3 eye=cameraPosition-p;
    vec3 side=cross(normalize(b-p+.00001),normalize(eye));
    float length2=length(side);
    float broad=step(.36,aRand.z);
    float width=mix(.91+3.51*aVary.z,9.41+36.1*aVary.z*aVary.z,broad);
    width*=1.+3.84*smoothstep(176.,180.,uClock)*(1.-smoothstep(183.,186.,uClock));
    vec3 hue=mix(vec3(.049,.743,.311),vec3(1.071,1.474,.034),aRand.y);
    hue=mix(hue,vec3(1.21,.663,.09),step(.744,aVary.z));
    float pulse=.55+.43*sin(aRand.y*31.+t*1.631);
    vGlow=hue;
    vIntensity=uAurora*pulse*mix(.917,.34,broad)*smoothstep(3.,213.,length(eye))*smoothstep(.021,.491,length2);
    vDust=vec3(s,position.y,aVary.y);
    p+=side/max(.31,length2)*position.y*width;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  #else
    vec3 seed=position;
    float a=TAU*seed.x;
    float id=fract(seed.x*733.);
    float f=fract(seed.z*231.16);
    float lit=fract(seed.x*2152.);
    float hue=fract(seed.y*15.397);
    #ifdef HIGH
      float elevation=1.96*seed.y-.98;
      float r=pow(seed.z,.611)*(.726+.571*f);
      float horizontal=sqrt(max(.0,1.-elevation*elevation));
      float d=a+uDustShift*.879+.11*sin(5.*a+t*.376);
      vec3 q=vec3(sin(d)*horizontal,elevation*.86,cos(d)*horizontal);
      float h=1.61*sin(d*3.+seed.z)-.83*cos(4.*elevation+d);
      float w=sin(17.*seed.z-1.317*t+a*4.);
      q.y+=.053*h+.054*w-.117*sin(9.*elevation+seed.z+t*.186);
      vec3 p=vec3(0.,836.-uDustShift*81.,0.)+q*r*uAshSize;
      float flare=pow(lit,7.);
      float size=uAshSize*(.00069+.00254*flare+.00066*f*f);
      float alpha=uGoldenDust*(.247+1.514*lit*lit)*(.26+.52*f+.29*sin(1.76*t+a+w));
      // Gaps left by the impulse. Warm and cool clusters advect
      // separately between the sheets of ash.
      float dustCloud=sn(vec2(3.137*d+uDustShift,seed.y*6.831+w*.264));
      float spark=step(.981,lit);
      float gap=smoothstep(.071,.57,r);
      alpha*=(mix(.276,1.321,dustCloud)+spark*.416)*(.331+.818*gap);
      vGlow=mix(palette(hue),palette(clamp(hue*.34+.417*dustCloud,.0,1.)),.33);
      if(dustCloud<.38)vGlow=mix(vGlow,vec3(.049,.34,.676),.397);
    #else
      float v=fract(seed.y+t*(.071+.067*f));
      float r=6.+145.*seed.z*seed.z;
      vec3 p=uHall+vec3(r*cos(a),r*(1.72-2.1*v)+3.,r*sin(a)-.33*r);
      p.xz+=vec2(sin(t*.381+a*4.),sin(t*.616+v*1.42))*r*.14;
      float size=r*(.000347+.00247*pow(lit,8.));
      float alpha=uFallout*(.229+1.6*lit*lit)*(.467+.401*sin(t*2.81+.71*seed.z+a*3.));
      alpha*=smoothstep(.03,.113,v)*(1.-smoothstep(.824,1.,v));
      vGlow=mix(palette(hue),vec3(.34,1.083,1.891),smoothstep(.371,.877,id));
    #endif
    vec4 eye=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    vIntensity=alpha*smoothstep(.21,4.,-eye.z);
    vDust=vec3(id,f,hue);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*size/max(.043,-eye.z),1.,6.4);
  #endif
}
