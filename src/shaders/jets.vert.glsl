uniform float uClock,uIncandescence,uSolar,uPlumeScale,uNucleus,uOrbitHeight,uFlareRadius,uErupt,uBurstHue;
#ifdef SPRAY
  uniform vec2 uCss;
#else
  attribute vec4 aRand,aVary;
#endif
varying vec3 vUV,vLight;
varying float vLit;

const float TAU=6.283185;
float t;
vec3 spray(float u,vec4 seed,vec4 detail) {
  float a=seed.x*TAU;
  float z=seed.z*2.-1.;
  z*=.663+.337*detail.w;
  #ifdef CORONA
    // Chords linger on the surface before curling back to their own axis.
    float ang=a+(.14+detail.x*.359)*t+u*(.286+1.472*seed.w);
    vec2 torque=n3(vec2(3.4*u-t*.761,seed.y*56.+.414*t)).rg-.5;
    vec2 ripple=n3(vec2(u*16.67+t*.867,detail.z*317.)+torque).rg-.5;
    float rise=torque.x*.146+.073*ripple.y;
    z+=.11*sin(ang*2.+t)*sin(3.14159*u);
    float size=max(4.,uNucleus)*(1.011+rise+detail.x*detail.x*.306);
    vec3 q=vec3(cos(ang),sin(ang),.12*ripple.x);
    vec3 p=normalize(q*sqrt(max(.063,1.-z*z))+vec3(0.,0.,z))*size;
  #else
    float stretch=.659+.591*detail.y;
    float span=uFlareRadius*stretch;
    float radius=1.013*uNucleus+u*span;
    float near=sin(u*3.14159);
    float v=t*(.414+.316*seed.w);
    float angle=a+.083*sin(t*.71+seed.y*51.)+.136*sin(3.*a-u*5.+v);
    float bend=sn(vec2(3.1*a+v*.34,4.13*u-v))-.5;
    angle+=.157*bend;
    z+=.137*cos(2.143*a+1.76*u+v);
    vec3 d=vec3(cos(angle),sin(angle),z);
    #ifdef RAY
      d.z*=1.16;
      vec3 p=normalize(d)*(uNucleus*.61+u*span);
    #else
      vec2 wav=n3(vec2(a*3.33+.76*v,7.836*u-v*.741+seed.w*1.61)).rg-.5;
      vec2 fil=n3(vec2(seed.y*106.+v*.57,13.1*u-v*1.62)+.67*wav).rg-.5;
      vec2 k=n3(vec2(seed.w*941.+v,46.3*u-v*2.23)+fil).rg-.5;
      vec3 b=vec3(wav.y,fil.x,wav.x);
      vec3 f=vec3(fil.y,wav.x,fil.x);
      vec3 r=vec3(k.x,k.y,fil.y);
      vec3 p=normalize(d)*radius;
      p.x*=1.+.467*smoothstep(.0,.381,u);
      // Broad flames follow the long wave. Keep the sharper, small
      // scale turbulence on the narrow filaments and drifting sparks.
      #ifdef SPRAY
        float soft=0.;
      #else
        float soft=step(.316,seed.w);
      #endif
      float spread=(.21+.753*smoothstep(.0,.43,u))*(1.-.391*soft);
      p+=span*(.173*b+(.077-.036*soft)*f+(.032-.027*soft)*r)*spread;
      // Carry energy laterally across both ridges. Keep the throat on
      // the surface of the pearl and leave the depth range unchanged.
      float bloom=uPlumeScale*smoothstep(.0,.37,u);
      float fork=.71+.45*seed.w+.32*detail.y;
      p.xy*=1.+vec2(.46,.296)*bloom*fork;
      p.y+=bloom*span*(.105*wav.x+.089*fil.y+.039*sin(11.*u+v))*near;
    #endif
  #endif
  return p;
}

vec3 hue(vec3 r,vec4 seed,vec4 style){
  float x=r.x;
  vec3 amber=vec3(2.431,1.091,.057);
  vec3 aqua=vec3(.073,1.629,.96);
  vec3 blue=vec3(.034,.171,2.561);
  vec3 red=vec3(2.61,.037,.012);
  vec3 fluoro=vec3(.973,.043,1.416);
  float h=style.z;
  vec3 left=mix(amber,red,smoothstep(.217,.594,h));
  vec3 right=mix(blue,fluoro,smoothstep(.231,.86,h));
  vec3 c=mix(left,right,smoothstep(-.47,.211,x+.316*(seed.z-.5)));
  if(h>.823)c=mix(c,aqua,.941);
  if(h<.118)c=vec3(.818,1.034,1.493);
  float temperature=clamp(uIncandescence*(.271+.814*style.x)*(1.-uBurstHue),0.,1.);
  #ifdef CORONA
    temperature=.27+temperature*.667;
  #endif
  vec3 seam=mix(vec3(3.19,.814,.023),vec3(.026,.067,2.061),smoothstep(-.31,.413,x));
  vec3 fire=mix(c,seam,.171);
  if(r.y>.4)fire=mix(fire,vec3(2.21,.631,.097),.32*(1.-uBurstHue));
  if(style.w<.119)fire=vec3(.069,.71,.334);
  vec3 col=mix(fire,amber,temperature)+.113*uErupt;
  float band=sin(7.6*r.y+3.7*r.x+1.431*r.z+.61*seed.y-.071*uClock);
  vec3 washed=mix(vec3(1.461,.266,.113),vec3(.046,.477,.829),smoothstep(-.91,.879,band));
  if(seed.y>.821)washed=vec3(.053,.914,.277);
  col=mix(col,washed,.518*uBurstHue);
  float azure=step(.0,x)*smoothstep(.091,.79,x);
  col*=mix(vec3(.831,.731,.583),vec3(.614,.761,1.089),azure);
  if(r.y<-.46&&style.x>.67)col=mix(col,vec3(.312,.878,.273),.591*uBurstHue);
  #ifdef RAY
    col=mix(col,vec3(1.934,1.138,.199),.37*uBurstHue);
  #endif
  return col;
}

void main(){
  t=uClock-157.56;
  vec3 origin=vec3(.0,uOrbitHeight,.0);
  #ifdef SPRAY
    float s=fract(position.x+t*(.126+.127*position.z));
    vec4 seed=vec4(position.y,position.x,position.z,fract(1835.*position.z));
    vec4 shape=vec4(fract(position*vec3(231.41,617.64,222.9)),fract(position.y*43.3));
    vec3 d=spray(s,seed,shape);
    vec3 drift=fract(441.7*position)-.5;
    d+=drift*uFlareRadius*(.044+.133*s);
    vec4 eye=viewMatrix*vec4(d+origin,1.);
    gl_Position=projectionMatrix*eye;
    float size=pow(shape.x,3.);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*uFlareRadius*(.00016+.00101*size)/max(1.,-eye.z),.94,5.1);
    float strength=(.079+.54*size)*smoothstep(.0,.11,s)*(1.-smoothstep(.23,1.,s));
    strength*=1.+uPlumeScale*smoothstep(.11,.52,s)*.53;
    float dist=-eye.z;
    vUV=vec3(s,seed.x,seed.w);
  #else
    vec4 seed=aRand,shape=aVary;
    float s=position.x,f=position.y;
    vec3 d=spray(s,seed,shape);
    float wide=step(.316,seed.w);
    #ifdef RAY
      float span=.0625;
    #else
      float span=.0121;
    #endif
    vec3 before=spray(s-span,seed,shape);
    vec3 after=spray(s+span,seed,shape);
    vec3 chord=(after-before)*.5;
    vec3 eye=cameraPosition-origin-d;
    vec3 look=normalize(eye+.00001);
    vec3 across=cross(chord,look);
    float lengthAcross=length(across);
    float graze=lengthAcross/max(.0001,length(chord));
    vec3 normal=normalize(across+.00001);
    float radius=(lengthAcross*lengthAcross)/(.002+abs(dot(before+after-2.*d,normal)));
    vec3 crossway=normal;
    #if !defined(CORONA) && !defined(RAY)
      vec3 tangent=normalize(cross(d,look)+.00001);
      float forward=dot(normal,tangent);
      crossway=normalize(mix(normal,tangent,.573+.314*wide)+.00001);
      graze*=smoothstep(-.161,.537,forward);
    #endif
    #ifdef CORONA
      float width=(.25+uNucleus)*mix(.016,.129,wide)*(.617+.917*shape.y);
      float strength=mix(.221,.061,wide)*smoothstep(.04,47.,uNucleus)*(.93+.221*uIncandescence);
    #elif defined(RAY)
      float width=uFlareRadius*mix(.0039,.102,wide)*(s+.11);
      float strength=mix(.81,.257,wide)*(uErupt+.117*uBurstHue);
    #else
      float width=uFlareRadius*mix(.0064,.042,wide)*(.429+shape.x)*(.443+1.214*s);
      float strength=mix(.327,.081,wide)*(1.064+.217*shape.y);
      float pulse=smoothstep(.017,.671,uIncandescence)*(1.-uBurstHue);
      float veil=uPlumeScale*smoothstep(.056,.44,s);
      width*=(1.+.216*wide+.264*pulse)*(1.+veil*(.143+.16*wide));
      // A few of the finer outer fibres catch the light, with scattered
      // sparks between. Fall back to the original response before whiteout.
      strength*=1.+(.083+.419*(1.-wide)+.156*seed.x)*veil*(1.-.72*uIncandescence);
      strength*=.893+.323*pulse+.293*seed.z;
      strength*=.19+1.06*smoothstep(.21,.913,abs(normalize(d).x)+shape.x*.316);
      strength*=.61+.946*smoothstep(.28,.91,shape.x);
    #endif
    float dist=length(eye);
    float limit=min(.277*dist,.078+1.47*radius);
    float factor=limit*inversesqrt(max(.0001,limit*limit+width*width));
    float fading=smoothstep(.141,.597,graze);
    vec3 p=origin+d+crossway*f*width*factor*(.041+.959*fading);
    strength*=fading*(.211+.982*smoothstep(.134,.689,factor));
    #if !defined(CORONA) && !defined(RAY)
      strength*=1.17+.577*wide;
      float reach=length(d)/max(1.,uFlareRadius);
      float side=smoothstep(.096,.476,reach);
      strength*=1.-.42*side*uBurstHue;
    #endif
    vUV=vec3(s,f,seed.z+shape.w);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  #endif
  vLight=hue(normalize(d+.001),seed,shape);
  vLit=uSolar*strength*smoothstep(11.,94.,dist);
}
