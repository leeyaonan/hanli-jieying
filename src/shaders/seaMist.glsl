uniform sampler2D uImage,uSolid,uBillows,uRadiance,uBroad;
uniform float uLitBands;
uniform float uFxTime,uAfterLight;
uniform vec3 uOrigin,uSunVec,uFlashColor;
uniform vec2 uShift,uScale,uNearFar;
uniform mat3 uEyes;
uniform float uClock,uWeather,uJourney,uPointGlow;
varying vec2 vUv;
uniform float uBlur,uLensDistance;
uniform vec2 uCss;
float cameraDepth(float z) {return uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,z);}
vec3 defocus(vec3 sharp,float depth) {
  // Restrict the aperture to its own depth layer on either side of the
  // eyes, including her nearer hand when lowering it after the gust.
  float d=uLensDistance;
  float ahead=(1.-smoothstep(d*.769,d*.953,depth))*smoothstep(146.07,147.79,uClock)*(1.-smoothstep(149.21,150.17,uClock));
  float aisle=smoothstep(121.1,121.48,uClock)*(1.-smoothstep(123.8,125.2,uClock));
  ahead+=.415*aisle*(1.-smoothstep(d*.536,d*.857,depth));
  float c=uBlur*(smoothstep(d*1.141,d*2.791,depth)+1.73*ahead);
  if(c<.0001)return sharp;
  vec2 spread=vec2(uCss.y/uCss.x,1.)*c;
  float bias=d*1.31;
  float total=.48;
  vec3 light=sharp*total;
  vec2 unit=vec2(1.,0.);
  const mat2 spin=mat2(-.73736888,.67549029,-.67549029,-.73736888);
  for(int i=0;i<18;i++){
    float s=(float(i)+.53)/18.;
    unit=spin*unit;
    vec2 uv=vUv+unit*spread*sqrt(s);
    float k=cameraDepth(texture2D(uSolid,uv).r);
    float mask=(ahead>0.?1.-smoothstep(d*.844,d,k):smoothstep(d*1.08,bias,k))*(.97-.581*s);
    light+=texture2D(uImage,uv).rgb*mask;
    total+=mask;
  }
  return light/total;
}
// The march stores the distance (km) used to terminate each ray in A.
// Bilinear interpolation is safe on continuous surfaces. At a silhouette,
// weight the four neighbouring rays by agreement with the full-res depth.
vec4 cloudAlongRay(float d){
  float z=min(4.55,d);
  vec4 fog=texture2D(uBillows,vUv);
  float tol=.023+z*.095;
  if(abs(fog.a-z)<tol*.26)return fog;
  ivec2 limit=textureSize(uBillows,0)-ivec2(1);
  vec2 center=vUv*vec2(limit+1)-.5;
  ivec2 lo=ivec2(floor(center));
  vec2 f=fract(center);
  vec4 total=vec4(0.);
  float w=0.;
  for(int j=0;j<4;j++){
    ivec2 off=ivec2(j%2,j/2);
    vec4 p=texelFetch(uBillows,clamp(lo+off,ivec2(0),limit),0);
    vec2 weight=mix(1.-f,f,vec2(off));
    float dz=(p.a-z)/tol;
    float k=(.003+weight.x*weight.y)/(1.+dz*dz*dz*dz);
    total+=p*k;w+=k;
  }
  return total/max(1.e-13,w);
}
// The late valley glow is volumetric, but its foreground occluders
// (roof, trees, hands) are often smaller than one integration pixel.
// Recover the depth actually used by each sample and prefer the ones
// on this side of the edge. Never project distant emission onto a hand.
vec4 lastLight(float depth){
  vec4 emptyRay=vec4(0.,0.,0.,1.);
  if(uAfterLight<=.0001||depth<2.)return emptyRay;
  ivec2 size=textureSize(uRadiance,0);
  vec2 center=vUv*vec2(size)-.5;
  vec2 f=fract(center);
  vec4 total=vec4(0.);
  float sum=0.;
  float distanceScale=1./(18.+.047*depth);
  for(int i=0;i<4;++i){
    ivec2 o=ivec2(i%2,i/2);
    ivec2 pixel=clamp(ivec2(floor(center))+o,ivec2(0),size-1);
    vec2 uv=(vec2(pixel)+.5)/vec2(size);
    float z=cameraDepth(texture2D(uSolid,uv).r);
    vec4 light=texelFetch(uRadiance,pixel,0);
    vec2 blend=mix(1.-f,f,vec2(o));
    float diff=(depth-z)*distanceScale;
    float w=(.001+blend.x*blend.y)/(1.+diff*diff*diff*diff);
    float mask=smoothstep(.14,.82,depth/max(1.,z));
    total+=mix(emptyRay,light,mask)*w;
    sum+=w;
  }
  return total/max(1.e-20,sum);
}
vec3 bandLight(float depth){
  // Downsampled silhouette pixels can straddle a narrow branch or ridge.
  // Prefer the samples that terminate on the same surface.
  ivec2 size=textureSize(uBroad,0);
  vec2 p=vUv*vec2(size)-.5,f=fract(p);
  vec3 colour=vec3(0.);
  float w=0.;
  for(int i=0;i<4;i++){
    ivec2 off=ivec2(i%2,i/2);
    ivec2 xy=clamp(ivec2(floor(p))+off,ivec2(0),size-1);
    vec2 blend=mix(1.-f,f,vec2(off));
    float z=cameraDepth(texture2D(uSolid,(vec2(xy)+.5)/vec2(size)).r);
    float dz=(z-depth)/(7.+.12*depth);
    float k=(.0003+blend.x*blend.y)/(1.+dz*dz);
    colour+=k*texelFetch(uBroad,xy,0).rgb;
    w+=k;
  }
  return colour/max(.00043,w);
}
void main(){
  vec3 col=texture2D(uImage,vUv).rgb;
  vec3 projRay=vec3((vUv*2.-1.+uShift)*uScale,-1.);
  float rawZ=texture2D(uSolid,vUv).x;
  gl_FragDepth=rawZ;
  // Camera-space depth -> distance along this pixel's full world ray in km.
  float d=.001*length(projRay)*uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,rawZ);
  if(uBlur>.00005)col=defocus(col,cameraDepth(rawZ));
  vec3 ray=normalize(uEyes*projRay);
  if(uLitBands>.5&&d>.014)col+=bandLight(cameraDepth(rawZ));
  col+=loft(uOrigin,ray,1000.*d);
  vec4 air=lastLight(cameraDepth(rawZ));
  col=col*air.a+air.rgb;
  if(d<=.009||uJourney<=.002){gl_FragColor=vec4(col,1.);return;}
  float c=clamp(dot(ray,uSunVec),0.,1.);
  float amber=pow(c,7.);
  float silver=pow(c,1.9);
  vec4 tex=cloudAlongRay(d);
  float invA=1./max(tex.g,.001);
  float light=tex.r*invA, mu=tex.b*invA;
  float occlude=smoothstep(.021,.116,d);
  // At a subpixel fence or trunk all four probes can lie behind it.
  float mismatch=smoothstep(.032+d*.143,.083+d*.32,tex.a-d);
  occlude*=mix(1.,smoothstep(.38,1.1,d/max(.001,mu)),mismatch);
  float through=exp(-d*(1.06-.75*uWeather));
  vec3 tint=mix(vec3(.213,.343,.549),vec3(.56,.491,.393),amber);
  vec3 night=mix(vec3(.037,.066,.077),vec3(.37,.248,.119),amber*.5);
  vec3 haze=mix(tint,night,uWeather);
  float horizon=(1.-smoothstep(.015,.562,ray.y));
  float f=(.176+.271*horizon)*(1.-through)*smoothstep(.073,.271,d);
  f*=1.-smoothstep(3.746,16.11,d);
  vec3 base=mix(col,haze,uJourney*f);
  float low=smoothstep(.011,.13,-ray.y);
  float shelf=clamp((uOrigin.y-361.)*.0015,0.,.25);
  float valley=smoothstep(.116,.29+1.21*shelf,d*max(.11,-ray.y));
  float lightHaze=valley*(.066+.328*low)*smoothstep(.093,.62,d);
  // Empty rays still receive aerial perspective. Only sunset and dawn
  // can add light to the background independently of cloud opacity.
  if(tex.g==0.&&uClock<190.74&&uFxTime<=49.6){
    gl_FragColor=vec4(mix(base,haze,lightHaze*uJourney),1.);
    return;
  }
  vec3 cloud=mix(vec3(.108,.154,.221),vec3(1.19,1.12,1.06),max(0.,light*light*.864));
  cloud+=vec3(1.,.78,.6)*(.45*amber+.14*silver)*light*light;
  cloud=mix(cloud,mix(vec3(.012,.021,.031),vec3(.19,.178,.165),light*light),uWeather);
  cloud+=uFlashColor*uPointGlow*.15*light;
  cloud=mix(cloud,haze,.51*smoothstep(.52,4.5,mu));
  base=mix(base,mix(haze,cloud,smoothstep(.012,.317,tex.g)),lightHaze*uJourney);
  float sparkle=pow(c,50.)*(.219+.351*pow(c,619.));
  cloud+=vec3(1.,.751,.458)*sparkle*(1.-uWeather)*smoothstep(32.,54.,uClock);
  // The valley catches the last amber strands, briefly changing
  // the sunlight at the cloud tops before their colour drains away.
  float returning=smoothstep(185.74,187.19,uClock)*(1.-smoothstep(188.71,189.46,uClock));
  float blue=smoothstep(189.04,189.67,uClock)*(1.-smoothstep(191.09,192.21,uClock));
  float altitude=smoothstep(.06,.286,mu);
  cloud+=returning*(vec3(.11,.051,.004)+vec3(.386,.241,.073)*light*light+vec3(.034,.04,.003)*altitude);
  cloud+=blue*vec3(.106,.172,.231)*(.536+.69*light);
  float sunset=smoothstep(190.74,191.61,uClock)*(1.-smoothstep(192.13,192.52,uClock));
  vec3 glint=mix(vec3(.047,.116,.213),vec3(.603,.369,.126),smoothstep(.37,.917,light));
  cloud+=sunset*(.351+.772*light)*glint;
  float broad=1.-smoothstep(.035,.164,mu);
  base+=glint*sunset*(.048+.153*low)*valley*(1.-broad);
  // The returning sun reaches the upper edges first. Below the ledges
  // and along the axis where the last streaks withdraw, the haze is cool.
  float dawn=smoothstep(49.6,51.38,uFxTime);
  if(dawn>.001){
    vec3 w=uOrigin+ray*mu*1000.;
    float height=length(w.xz);
    float opening=1.-smoothstep(211.,691.,height);
    float relief=smoothstep(-.24,.79,-ray.y);
    float value=.166+.834*smoothstep(.164,.917,light);
    vec3 shade=vec3(.028,.073,.099);
    vec3 crest=vec3(.691,.593,.411)*(.52+.48*light);
    vec3 late=mix(shade,crest,value*value*(1.-.916*opening));
    float cut=smoothstep(.412,.833,light);
    vec3 cliff=col*(.767+.249*cut);
    base=mix(base,mix(col,cliff,relief),dawn);
    cloud=mix(cloud,late*(.53+.975*cut),dawn);
    base=mix(base,shade,opening*dawn*relief*.307);
  }
  float alpha=min(.996,tex.g)*uJourney*occlude;
  gl_FragColor=vec4(mix(base,cloud,alpha),1.);
}
