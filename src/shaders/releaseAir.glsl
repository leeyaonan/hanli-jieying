// Light scattered in the same valley air that the flight passes through.
// Use the release centre and contraction of the moving, world-space streams.
// Stop at opaque mountains, the figure, and the terrace, including on seek.
uniform float uHigh,uFxTime,uAfterLight,uSize;
// S128's flash reaches the nearby air before the wide wave of S129.
// Evaluate this short, irregular volume only while that cue is active.
vec4 openSeal(vec3 eye,vec3 ray,float hit){
  float t=smoothstep(17.701,18.244,uFxTime);
  float scale=(118.+243.*t)*uSize/420.;
  vec3 source=vec3(0.,264.+1.59*uSize,93.-23.*t);
  vec3 start=(eye-source)/scale;
  float shift=dot(start,ray);
  vec3 mid=start-ray*shift;
  float radius=length(mid);
  if(radius>2.21)return vec4(0.,0.,0.,1.);
  float halfSpan=sqrt(max(.0,2.21*2.21-radius*radius));
  float from=max(shift,-halfSpan);
  float span=min(shift+hit/scale,halfSpan)-from;
  if(span<.001)return vec4(0.,0.,0.,1.);
  int count=uHigh>.62?12:7;
  float dt=span/float(count);
  vec3 signal=vec3(0.);
  float path=0.;
  for(int i=0;i<12;i++){
    if(i>=count)break;
    vec3 p=mid+ray*(from+dt*(float(i)+.48));
    float r=max(.007,length(p));
    vec3 dir=p/r;
    vec3 wind=dir*(3.66+.067*r)+p*.371-vec3(.16,.429,.29)*t;
    float coarse=noise3(wind);
    float edge=ns(wind.zxy*2.71+coarse*.771);
    float fine=ns(wind*7.3+1.28*edge);
    float roll=noise3(p*3.62+vec3(.439*t,1.74*coarse,edge));
    float density=.374*coarse+.368*roll+.184*edge+.074*fine;
    float cloud=smoothstep(.296,.762,density);
    float shaft=smoothstep(.533,.79,coarse*.551+edge*.282+fine*.167);
    float core=exp(-1.974*r);
    float cover=(1.-smoothstep(.58,2.17,r))*smoothstep(-1.89,-.24,p.y);
    vec3 pale=mix(vec3(.016,.586,.644),vec3(.277,.973,.817),roll);
    vec3 warm=mix(vec3(.534,.711,.872),vec3(1.224,1.048,.717),smoothstep(.348,.718,coarse));
    vec3 light=mix(pale,warm,clamp(.58*shaft+.62*core+.39*roll,0.,1.));
    signal+=light*(.151+1.79*core+(.91*cloud+1.54*shaft)*(.466+roll))*
                  (.29+1.45*cloud)*cover;
    path+=cover*cloud;
  }
  float visible=smoothstep(1.56,3.447,length(start));
  float luminosity=uAfterLight*visible*(1.-.235*smoothstep(18.024,18.124,uFxTime));
  return vec4(.534*luminosity*signal*dt,exp(-.53*dt*luminosity*path));
}
vec4 releaseAir(vec3 eye,vec3 ray,float hit){
  if(uAfterLight<=.0001||hit<2.)return vec4(0.,0.,0.,1.);
  if(uFxTime<30.)return openSeal(eye,ray,hit);
  float t=uFxTime;
  float reverse=smoothstep(48.13,53.06,t);
  float thaw=smoothstep(43.2,48.57,t);
  float unit=uSize*(.848+thaw*.488)*(1.-.755*reverse);
  vec3 source=vec3(0.,264.+uSize*(.314-.187*reverse),0.);
  vec3 start=(eye-source)/unit;
  float shift=dot(start,ray);
  vec3 mid=start-ray*shift;
  float d=length(mid);
  if(d>3.97)return vec4(0.,0.,0.,1.);
  float span=sqrt(max(.0,16.-d*d));
  float first=max(shift,-span);
  float interval=min(shift+hit/unit,span)-first;
  if(interval<=.0)return vec4(0.,0.,0.,1.);
  int count=uHigh>.76?13:(uHigh>.31?9:6);
  float stepSize=interval/float(count);
  vec3 scatter=vec3(0.);
  float thickness=0.;
  float jitter=.483+.034*hash2(gl_FragCoord.xy);
  float loosen=smoothstep(44.71,46.95,t)*(1.-smoothstep(47.57,48.88,t));
  float flow=(t-43.)*.56-1.51*max(.0,t-48.);
  for(int i=0;i<13;i++){
    if(i>=count)break;
    vec3 p=mid+ray*(first+stepSize*(float(i)+jitter));
    float r=length(p);
    vec3 dir=p/max(.017,r);
    // The bright direction changes more slowly than the folds in the mist.
    vec3 sight=dir*3.92+p*.124+vec3(.241,-.177,.083)*flow;
    float lump=noise3(sight);
    float fold=noise3(sight.yzx*2.28+p*.18+1.718*lump);
    float edge=ns(sight.zxy*6.73+vec3(2.71*fold,.31*flow,1.36*lump));
    float wisp=ns(sight*18.17+1.29*fold+.45*edge);
    float cloud=ns(2.8*p+vec3(0.,-.46*flow,.027));
    float energy=.462*lump+.287*fold+.128*edge+.068*wisp+.055*cloud;
    float beam=smoothstep(.519,.832,energy+.075*(wisp-.5));
    float axis=smoothstep(.596,.91,dir.y+.43*(lump-.5));
    float ochre=smoothstep(.646,.86,fold*.49+.51*lump+.03*thaw);
    float gold=max(axis*(1.-.52*reverse),ochre*.58);
    float blue=smoothstep(.194,.692,dir.x*.776+.38*(fold-.5)+.207);
    vec3 aqua=mix(vec3(.013,.894,.568),vec3(.021,.351,1.211),blue);
    vec3 colour=mix(aqua,vec3(1.269,.735,.272),gold);
    colour+=vec3(.163,.236,.269)*smoothstep(.51,.991,edge+.136*fold);
    float reach=exp(-r*(.543-.136*beam))*(1.-smoothstep(2.21,4.,r));
    float core=smoothstep(.031,.65,r);
    float filament=sd(edge-.546,.059)*(.31+.983*wisp);
    float caustic=(.008+1.13*beam+1.08*filament*beam)*(.24+1.06*cloud);
    float wall=smoothstep(-.52,.36,dir.y+.14*fold);
    float fog=(.64+cloud*.61+.379*fold)*(1.-smoothstep(2.51,4.,r));
    float column=sd(length(p.xz),.58);
    float luminous=1.-smoothstep(1.72,3.37,r);
    float brightFog=sd(r-.421,.376)*(.312+cloud)*(.237+edge)*(.043+2.08*wisp*wisp);
    float plume=column*(.132+2.391*beam)*luminous*max(.0,dir.y);
    // Scattering around rising fragments, tapering as the particles
    // separate and the upper fan of gold gives way to cooler air.
    float centre=length(p.xz+vec2(.099,-.07)*(lump-.5));
    float mist=sd(centre,.398)*sd(p.y-.618,.53);
    float streak=sd(.15+edge-.69,.13)+1.45*beam+.31*fold;
    scatter+=vec3(.133,1.221,1.035)*mist*streak*loosen*(.477+cloud);
    scatter+=colour*reach*caustic*core*(.29+.69*wall);
    scatter+=vec3(.885,.464,.146)*plume*(1.083+.943*thaw);
    scatter+=vec3(.079,.882,.673)*brightFog*(.42+.546*thaw);
    thickness+=fog;
  }
  float retreat=smoothstep(47.7,49.14,t);
  float cloudPath=thickness*stepSize;
  float lifted=smoothstep(44.23,46.983,t);
  float optical=cloudPath*uAfterLight*(.34-.172*retreat);
  float rim=smoothstep(.1,1.9,d);
  float transmission=exp(-optical*(.391+.883*rim));
  float emission=mix(1.456-.692*lifted,.531,retreat);
  // The lower slopes cut the valley off from direct sunlight. Thin
  // tendrils rise above the shadow, especially in the vertical plume.
  float shadow=smoothstep(-2.72,.97,shift+hit/unit);
  float sunlit=mix(.49,1.,shadow);
  float upper=pow(sat((mid.y+.34)*.81),1.2);
  float spread=mix(.15+.85*upper,.836,retreat);
  float outside=mix(1.121,spread,smoothstep(.25,1.267,d));
  emission*=sunlit*outside;
  float airMass=(1.-smoothstep(2.18,3.92,d));
  float luminous=emission*stepSize*uAfterLight*airMass;
  return vec4(scatter*luminous,transmission);
}
uniform vec3 uOrigin;
uniform mat3 uEyes;
uniform sampler2D uSolid;
uniform vec2 uShift,uScale,uNearFar;
varying vec2 vUv;
void main(){
  vec3 view=vec3((vUv*2.-1.+uShift)*uScale,-1.);
  vec3 ray=normalize(uEyes*view);
  float z=texture2D(uSolid,vUv).r;
  float hit=length(view)*uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,z);
  gl_FragColor=releaseAir(uOrigin,ray,hit);
}
