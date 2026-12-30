#if STYLE == 0 && !defined(MOTES)
uniform float uDiskCrown,uOrbitHeight;
#endif
uniform float uAscentPhase,uShaftGain,uBranchMix;
uniform float uSkyReach,uSkySpan,uBraid,uCrown,uGoldShaft,uSpire,uClock,uAscending,uKnot,uOutwash,uBlossom;
varying vec3 vHue;
varying float vFire;
#ifdef MOTES
uniform vec2 uCss;
#else
attribute vec4 aRand,aVary;
varying vec4 vStrip;
#endif
// Long branches are grouped by a shared path. Secondary threads have
// finer local curvature, but keep the direction where they fork.
vec3 limb(float t,vec4 r,vec4 b){
  float timer=uClock-84.;
  float arm=floor(31.*r.x);
  float seed=hash(arm+31.881),z=hash(arm+53.41),group=hash(arm+84.);
  float h=98.+(219.+456.*seed)*uCrown;
  float advance=.219*timer;
  float breath=.052*sin(1.734*t+.76*timer+arm*421.);
  float theta=arm*2.39996+.193*sin(5.*t+group*6.+advance)+.093*cos(7.*t+z*24.-advance)+breath;
  float fork=smoothstep(.12,.93,t);
  float rad=37.+(716.+611.*z)*pow(t,1.72)*uCrown*(1.-.204*uBlossom);
  float y=(h+t*(721.+371.*z)+98.*group*(t*t-t))*uSpire;
  // Main and subsidiary eddies against a common wind.
  vec2 path=vec2(arm*12.79+advance,t*4.11-advance*1.61);
  vec3 kink=n3(path)-.5;
  kink+=.503*(n3(path*2.33+.218*timer)-.5);
  float soft=smoothstep(.446,.461,b.w);
  kink+=mix(.246,.034,soft)*(n3(path*5.571-.239*timer)-.5);
  float variation=r.y*69.;
  vec2 curl=vec2(variation+.731*timer,t*5.94-.618*timer);
  vec3 fibre=(n3(curl).rgb-.5)+.47*(n3(curl*1.869+arm)-.5);
  fibre+=mix(.23,.031,soft)*(n3(curl*4.436).rgb-.5);
  vec2 along=vec2(sin(theta),cos(theta));
  vec2 side=vec2(along.y,-along.x);
  float sway=.28+.91*fork;
  float f=uCrown*fork;
  vec2 xz=along*rad+side*(r.z-.5)*(18.+338.*f);
  xz+=along*(r.w-.5)*(12.+281.*f);
  y+=158.*(b.x-.5)*fork;
  vec3 at=vec3(xz.x,y,xz.y);
  at+=(77.+228.*sway)*kink*(1.-.37*soft);
  at+=(28.+116.*f)*fibre*(1.-.521*soft);
  at.y+=84.*t*sin(timer*.382+arm*1.16);
  return at;
}
vec3 trunk(float t,vec4 r,vec4 b){
  float timer=uClock-81.;
  float y=144.+uSpire*(1058.+474.*r.w)*t;
  float a=6.28318*r.x+3.573*t+.137*timer+(r.z-.5)*3.71*t;
  float high=smoothstep(391.,1043.,y);
  float angle=a+sin(13.*t+57.*b.y-timer*1.19)*(.215+.633*high);
  vec3 wobble=n3(vec2(53.*r.z+timer*.327,6.*t-.955*timer))-.5;
  wobble+=.313*(n3(vec2(777.*r.z+timer*.331,24.*t-timer*1.876))-.5);
  float width=12.+46.*r.y+high*(24.+76.*r.z);
  vec2 xz=width*vec2(cos(angle),sin(angle))*(.79+.441*high);
  xz+=wobble.xy*(23.+89.*high);
  return vec3(xz.x,y+42.*wobble.z,xz.y);
}
#if STYLE == 3
// Seven loose bundles follow the climbing column. A shared, slower wake
// gives each bundle a direction while the individual strands break away.
vec3 streamer(float t,vec4 r){
  float group=floor(7.*r.x);
  float a=group*2.39996;
  float seed=hash(group+86.7);
  float timer=uClock-81.32;
  float span=1460.+(3330.+660.*seed)*uSkySpan;
  float y=286.+span*t;
  float wave=y*.0031-timer*1.816;
  float fork=smoothstep(560.,2408.,y);
  vec3 flow=n3(vec2(.592*wave,group*17.+timer*.176))-.5;
  vec3 curl=n3(vec2(.917*wave+flow.y,117.*r.y-.231*timer))-.5;
  float angle=a+.0035*y-.716*timer+.63*flow.x+.23*curl.x+.36*(r.z-.5);
  float spread=(.39+seed*.72+.37*r.z)*(38.+42.*fork+uCrown*fork*141.);
  vec2 p=vec2(cos(angle),sin(angle))*spread;
  p+=(flow.xy+.081*curl.xy)*spread*1.08+curl.xy*(19.+17.*r.y);
  return vec3(p.x,y+29.*curl.z,p.y);
}
#endif
vec3 whorl(float t,vec4 r,vec4 b){
  float a=.5236*(floor(12.*r.x)+.4*b.x)+1.753*log(t+.139)-1.03*(uClock-94.);
  float height=(uClock-95.)*171.+929.;
  float dist=72.+t*(551.+213.*b.x);
  vec3 flow=n3(vec2(r.x*29.74+.82*uClock,8.*t-.791*uClock))-.5;
  float y=height-104.+t*(109.+146.*b.y);
  vec3 q=vec3(sin(a)*dist,y+113.*sin(a+.56),cos(a)*dist);
  return q+157.*flow+29.*(n3(vec2(t*17.-.643*uClock,r.x*6.4))-.5);
}
vec3 locus(float t,vec4 r,vec4 b){
  #if STYLE == 1
    return trunk(t,r,b);
  #elif STYLE == 3
    return streamer(t,r);
  #elif STYLE == 2
    return whorl(t,r,b);
  #else
    return limb(t,r,b);
  #endif
}
vec3 colour(vec4 r,vec4 b){
  float f=r.y;
  #if STYLE == 1
    vec3 thread=mix(vec3(.027,.136,.826),vec3(.109,.954,1.63),f);
    if(f<.21)thread=vec3(1.05,.51,.521);
    if(f>.91)thread=vec3(.421,1.06,.564);
    return mix(thread,vec3(1.5,.61,.168),uGoldShaft*.63);
  #elif STYLE == 3
    vec3 cool=mix(vec3(.241,.67,1.911),vec3(.117,1.37,.923),smoothstep(.42,.94,f));
    if(f<.21)cool=vec3(1.657,.292,1.061);
    return mix(cool,mix(vec3(2.72,.64,.199),vec3(1.48,1.09,.614),f),.86*uGoldShaft);
  #elif STYLE == 2
    return mix(vec3(.183,.687,1.038),vec3(1.842,.619,.386),smoothstep(.36,.56,f));
  #else
    vec3 c=mix(vec3(.049,.496,1.351),vec3(.153,1.153,.838),r.w);
    if(f<.24)c=mix(vec3(.297,.092,1.13),vec3(1.51,.581,.285),b.y);
    else if(f>.596)c=mix(vec3(.042,.833,.443),vec3(.653,1.41,.358),b.y);
    return c;
  #endif
}
void main(){
  #ifdef MOTES
    float age=fract(position.y+uClock*(.074+.031*position.z));
    float t=age;
    float id=floor(position.x*257.)/257.;
    float v=position.z;
    vec4 r=vec4(id,hash(id*153.),hash(32.44+id),hash(101.17+id));
    vec4 b=vec4(hash(32.*id),hash(57.*id),hash(879.*id),v);
    vec3 q=locus(t,r,b);
    vec3 drift=vec3(v,fract(position.x*3193.),fract(position.z*1731.))-.5;
    q+=drift*(38.+63.*t);
    vec4 eye=viewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*eye;
    float g=fract(v*281.);
    float diameter=uCss.y*projectionMatrix[1][1]*(.483+g*g*2.43)/max(.39,-eye.z);
    gl_PointSize=clamp(diameter,1.,5.);
    float light=(.064+.39*g*g)*smoothstep(71.,441.,-eye.z);
    // A clamped point still covers a whole pixel on the smallest buffers.
    // Fade only the undersized grains, keeping nearby sparks at full power.
    float subpixel=1.-smoothstep(.39,1.,diameter);
    light*=1.-.654*subpixel*uAscentPhase*(1.-smoothstep(355.,718.,uCss.y));
  #else
    float t=position.x;
    vec4 r=aRand,b=aVary;
    vec3 q=locus(t,r,b);
    float wide=step(.453,b.w);
    // Bound the width by the local radius of curvature after projection.
    // A large, turning strip would otherwise fold over a neighbouring
    // triangle and double its additive colour with a hard internal edge.
    float span=mix(.013,.019,wide);
    vec3 back=locus(max(0.,t-span),r,b);
    vec3 ahead=locus(min(1.,t+span),r,b);
    vec3 chord=(ahead-back)*.5;
    vec3 tangent=normalize(chord+.0001);
    vec3 look=normalize(cameraPosition-q+.001);
    vec3 outwards=cross(tangent,look);
    float grazing=smoothstep(.17,.523,length(outwards));
    vec3 dir=normalize(outwards+.00001);
    float radius=mix(1.49+6.71*b.z*b.z,15.+104.*b.z*b.z,wide);
    radius*=.637+.633*sn(vec2(t*6.81-.671*uClock,131.*r.z+.118*uClock));
    float ds=length(cross(chord,look));
    float turnRate=abs(dot(ahead+back-2.*q,dir));
    float curvature=ds*ds/(.073+turnRate);
    float k=mix(1.12,1.51,wide);
    float lim=min(.32*distance(q,cameraPosition),1.32+curvature*k);
    float taper=lim*inversesqrt(lim*lim+radius*radius);
    radius*=taper*(.116+.884*grazing);
    #if STYLE == 1
      radius*=.677;
    #elif STYLE == 3
      radius*=mix(1.06,.63,wide);
    #endif
    float band=sin(t*7.46+.583*uClock+327.*b.y);
    vec3 side=normalize(cross(dir,tangent));
    dir=mix(dir,normalize(.71*dir+.716*side*band),wide*.53);
    gl_Position=projectionMatrix*viewMatrix*vec4(q+dir*position.y*radius,1.);
    float light=(.243+.992*r.w)*grazing*mix(1.353,.364,wide);
    light*=smoothstep(37.,221.,distance(q,cameraPosition))*(.283+.868*smoothstep(.08,.63,taper));
    vStrip=vec4(t,position.y,b.x,wide);
  #endif
  #if STYLE == 1
    float energy=uBraid*(.099+.389*t)*(1.-.27*uKnot);
    light*=(1.19-.557*t)*(1.+uOutwash*(.25+.62*r.x));
  #elif STYLE == 2
    light*=mix(.47,1.32,wide);
    float energy=uKnot*.345*smoothstep(.034,.43,t);
  #elif STYLE == 3
    float energy=uSkyReach*uAscending*(.337+.378*uCrown);
    light*=mix(1.47,1.07,wide)*smoothstep(369.,1180.,q.y);
  #else
    float nearTrunk=smoothstep(94.,553.,length(q.xz));
    float energy=uCrown*(.049+.918*nearTrunk)*(1.-.784*uKnot);
    light*=smoothstep(.153,.641,t)*.581+.431;
  #endif
  float edge=smoothstep(.003,.196,t)*(1.-smoothstep(.638,.983,t));
  vHue=colour(r,b)*vec3(.403,.821,.791);
  #if STYLE == 2
    vHue*=vec3(1.89,1.,1.21);
  #elif STYLE == 0
    float shadow=smoothstep(71.,796.,dot(q.xz,normalize(cameraPosition.xz+vec2(.01))));
    light*=.411+1.112*shadow;
    float sprig=.37+.63*smoothstep(.13,.67,hash(floor(31.*r.x)*5.32));
    light*=mix(1.,sprig*(.283+.813*smoothstep(.12,.61,shadow+.25*b.x)),uBlossom);
    vHue=mix(vHue,vHue*vec3(.851,1.3,.873),uBlossom);
  #endif
  #if STYLE == 1 || STYLE == 3
    float cool=uAscentPhase*uShaftGain;
    float high=smoothstep(772.,1720.,q.y)*uCrown;
    light*=1.-cool*(.205+.659*high);
    vHue*=mix(vec3(1.),vec3(.741,.961,1.29),cool);
  #endif
  #if STYLE == 0 && !defined(MOTES)
    // Clip dormant strips after projection so that active strip positions
    // keep the same evaluation path once the original crown returns.
    float offset=.52*aVary.y;
    float legacy=smoothstep(offset,offset+.48,1.-uBranchMix);
    gl_Position.z=mix(gl_Position.z,abs(gl_Position.w)+1.,step(legacy,0.));
    light*=legacy;
    // Preserve the blue-green background in a close pass over the
    // disk, but keep this underlayer faint beneath the larger forks.
    if(uDiskCrown>0.){
      float near=smoothstep(1.24,2.05,1000.*projectionMatrix[1][1]/max(1.,length(cameraPosition-q)));
      float high=smoothstep(-142.,184.,q.y-uOrbitHeight);
      float echo=mix(.144,.825,near)*(.25+.75*high)*(.52+.48*wide);
      light*=mix(1.,echo,uDiskCrown);
    }
  #endif
  vFire=light*energy*edge;
}
