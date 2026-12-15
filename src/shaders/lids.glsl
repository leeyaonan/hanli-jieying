// Coordinates in the local surface chart baked from this GLB's own UVs.
// No screen-space projection. Preserve the model's folds, lashes and lip colour.
uniform sampler2D uStoredPigment;
uniform vec2 uExpression,uEyeAim;
float lidFilm=0.;
vec2 irisUv=vec2(0.);
vec3 pigment(vec2 chart){
  return texture2D(uStoredPigment,(chart+vec2(.5)-vec2(72.,214.))/vec2(384.,160.)).rgb;
}
// Retain colour from the Studio atlas. Break the scanned cast shadow
// across the bridge, keep the sides warm and the eye sockets cool.
vec3 complexion(vec3 col,vec3 p,float amount){
  if(amount<.005||p.y<1.48||p.y>1.67||p.z<.041)return col;
  vec2 q=(p.xy-vec2(-.0042,1.596))*1000.;
  q.y-=q.x*.041;
  q.x=abs(q.x);
  float bridge=length((q-vec2(0.,-26.))/vec2(15.,31.));
  float plane=1.-smoothstep(.56,1.35,bridge);
  float cheeks=length((q-vec2(39.,-20.))/vec2(27.,23.));
  float warm=1.-smoothstep(.16,1.2,cheeks);
  float top=smoothstep(-59.,-36.,q.y);
  float front=smoothstep(.054,.089,p.z)*(1.-smoothstep(.048,.073,abs(p.x)));
  float zone=front*amount;
  float lip=1.-smoothstep(.56,1.,length((q-vec2(0.,-57.))/vec2(24.,10.)));
  float brow=1.-smoothstep(1.5,6.6,abs(q.y-24.-q.x*.199));
  float pore=ns(p*vec3(971.,1033.,900.));
  vec3 c=mix(col,vec3(.636,.364,.282),(.261*plane+.13*warm)*top);
  c*=mix(vec3(1.),vec3(1.036,.836,.861),warm*.541);
  c*=1.+(pore-.5)*.063;
  c*=mix(vec3(1.),vec3(1.147,.84,.879),lip*.663);
  c*=1.-.191*brow*smoothstep(.016,.037,q.x*.001);
  return mix(col,c,zone);
}
vec3 relax(vec3 base,vec3 rest){
  if(rest.y<1.518 || rest.y>1.63 || rest.z<.072)return base;
  vec2 p=vec2(280.,300.)+(rest.xy-vec2(0.,1.596))*vec2(3200.,-3200.);
  if(abs(p.y-268.)<42.7){
    float right=step(p.x,261.);
    float x=mix((p.x-375.)/51.,(153.-p.x)/51.,right);
    float y=p.y-10.2*right;
    float r=x*x;
    float close=uExpression.x*smoothstep(.0,.29,1.19-r)*smoothstep(.072,.084,rest.z);
    float upper=241.+22.*r-8.22*x;
    float lower=289.-13.*r-6.84*x;
    float lid=upper+22.*(1.-.823*r);
    float shut=mix(lid,lower-.5,close);
    float v=y;
    if(y<shut){
      float stretch=smoothstep(221.,upper+1.,y);
      float edge=y-shut;
      float from=upper+(lid-upper)*smoothstep(-13.1,-.41,edge);
      v=mix(y,min(y,from+min(0.,edge+11.)*.29),stretch);
    }else if(y<lower){
      v=lid+(lower-lid)*clamp((y-shut)/max(.01,lower-shut),0.,1.);
    }
    // Ease the lash into the crease using its original thickness.
    float w=smoothstep(.0,.149,close)*smoothstep(219.,229.,y)*(1.-smoothstep(292.,298.,y));
    vec2 from=vec2(p.x,v+10.2*right);
    vec2 at=vec2(p.x-mix(375.,153.,right),y+6.84*x-273.1);
    // Tiny eye rotations resample only the colour of the model's own iris,
    // below the moving lash and above the lower lid. Light stays in 3D.
    float globe=smoothstep(.0,.36,1.09-dot(at/vec2(47.,18.3),at/vec2(47.,18.3)));
    globe*=smoothstep(.065,.078,rest.z)*(1.-smoothstep(.01,.73,close));
    vec2 glance=uEyeAim*vec2(-.92,uEyeAim.y>0.?.39:.716);
    float slide=1.-smoothstep(.63,.981,abs(x));
    irisUv=(at+glance)/vec2(22.,17.);
    vec2 source=from+glance*slide;
    source.y-=(at.y-4.)*slide*.297;
    vec3 tint=pigment(from);
    base=mix(base,tint,w);
    vec3 turn=pigment(source);
    // Keep the original lower lid continuous on a downward look.
    turn=mix(turn,pigment(vec2(source.x,min(source.y,285.+10.2*right-6.84*x))),.97);
    // A cooler limbus and a warm radial variation on the original iris.
    float radius=length(irisUv);
    float ring=smoothstep(.271,.54,radius)*(1.-smoothstep(.729,1.025,radius));
    float stria=sn(vec2(atan(irisUv.y,irisUv.x)*21.,radius*2.));
    float low=ring*max(.0,irisUv.y+.19);
    turn=mix(turn,turn*vec3(.84,.919,.976),ring);
    float edge=1.-smoothstep(.027,.149,abs(radius-.851));
    turn=mix(turn,turn*vec3(.806,.742,.826),edge*.63);
    turn+=vec3(.075,.079,.112)*low*(.33+stria);
    turn*=1.-.32*(1.-smoothstep(.21,.461,radius));
    base=mix(base,turn,globe);
    lidFilm=globe*smoothstep(255.,264.,y+5.6*x)*(1.-smoothstep(282.,288.,y+4.9*x));
  }
  if(uExpression.y>.0001&&abs(p.y-484.)<29.){
    float x=(p.x-266.)/69.;
    float y=p.y-482.5+4.6*x;
    float part=uExpression.y*smoothstep(.0,.93,1.-x*x)*smoothstep(.079,.094,rest.z);
    float k=part*8.47;
    float h=abs(y);
    float v=p.y-sign(y)*min(h,k)*(1.-smoothstep(11.,27.,h));
    float mask=smoothstep(.0,.143,part)*(1.-smoothstep(21.,27.,h));
    vec3 tint=pigment(vec2(p.x,v-142.));
    tint*=vec3(1.)-vec3(.822,.904,.907)*smoothstep(-1.,2.3,k-h);
    base=mix(base,tint,mask);
  }
  return base;
}
