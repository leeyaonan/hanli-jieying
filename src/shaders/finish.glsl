uniform sampler2D tDiffuse,tRays;
uniform float uAfterword,uLensGrain,uLensVignette,uLensShafts,uPressure,uSpeed,uClock,uGlint,uWhite,uAmount;
uniform vec2 uPixel,uSunAt,uFocusAt,uPanorama;
varying vec2 vUv;
float random2(vec2 p) {
  vec3 g=fract(p.xyx*vec3(.1031,.1179,.0973));g+=dot(g,g.yzx+33.33);return fract((g.x+g.y)*g.z);
}
void main() {
  vec2 uv=vUv,c=uv-.5;
  // Inverse Panini projection. The rays at either end of the horizontal
  // field stay fixed. Restore scale at the centre while keeping the wrists
  // inside the same frustum. This samples the live HDR scene and rays.
  float distanceToPlane=uPanorama.x;
  if(distanceToPlane>.0001) {
    float halfSpan=uPanorama.y;
    float scale=1.+distanceToPlane*sqrt(1.+halfSpan*halfSpan);
    float x=2.*c.x*halfSpan/scale;
    float d2=distanceToPlane*distanceToPlane;
    float k=(1.+distanceToPlane*sqrt(max(0.,1.+x*x*(1.-d2))))/
            (scale*(1.-x*x*d2));
    uv=.5+c*k;
    // On a tall screen keep the nearby parapet straight. Only ease the
    // vertical magnification outside the area occupied by the apparition.
    float portrait=1.-smoothstep(.545,.961,uPixel.y/uPixel.x);
    float squeeze=portrait*smoothstep(.17,.5,abs(c.y));
    uv.y=.5+c.y*mix(k,(1.+distanceToPlane)/scale,squeeze);
  }
  float r2=dot(c,c);
  float fade=smoothstep(.055,.54,r2);
  vec3 col=texture2D(tDiffuse,uv).rgb;
  if(uAfterword>0.){
    vec2 d=uPixel*(.98+.63*uAfterword);
    vec2 a=d*vec2(.914,.386),b=vec2(-a.y,a.x);
    vec3 air=texture2D(tDiffuse,uv+a).rgb+texture2D(tDiffuse,uv-a).rgb
            +texture2D(tDiffuse,uv+b).rgb+texture2D(tDiffuse,uv-b).rgb;
    col=mix(col,air*.25,uAfterword*.69);
  }
  float push=.5*uSpeed+uPressure;
  if(push>.015 && fade>.003){
    vec2 dist=c*push*fade;
    vec2 skew=dist*.012;
    vec3 accum=vec3(0.);
    for(int i=0;i<5;i++) {
      vec2 k=uv-dist*.015*float(i);
      accum+=vec3(texture2D(tDiffuse,k+skew).r,texture2D(tDiffuse,k).g,texture2D(tDiffuse,k-skew).b);
    }
    col=mix(col,accum*.2,min(.88,.38+push*.47));
  }
  if(uLensShafts>.0){
    vec2 sun=mix(uSunAt,uFocusAt,smoothstep(.0,.35,uGlint));
    float f=uLensShafts*(.68*uAmount+uGlint*.46);
    if(f>.002 && sun.x>-.29 && sun.x<1.29 && sun.y>-.27 && sun.y<1.36) {
      float jitter=.5+.21*random2(gl_FragCoord.xy);
      vec3 rays=vec3(0.);
      for(int i=0;i<9;i++){
        float a=(float(i)+jitter)*.086;
        vec3 t=texture2D(tRays,mix(uv,sun,a)).rgb;
        rays+=min(t,vec3(2.8))*smoothstep(.009,.204,max(t.g,t.r))*(1.-a*.6);
      }
      col+=rays*(f*.118);
    }
  }
  float vig=max(.12,1.-(uLensVignette+.64*uPressure)*smoothstep(.015,.48,r2));
  col*=vig;
  col=mix(col,vec3(15.,18.,20.),clamp(uWhite*uWhite,0.,1.));
  gl_FragColor=vec4(col,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
  if(uAfterword>0.){
    // Light shade through the centre of the valley, without cutting off
    // the reflected daylight or masking the clouds at the horizon.
    vec2 q=vUv-.5;
    q.x*=min(2.15,uPixel.y/uPixel.x);
    float middle=exp(-2.31*q.x*q.x-8.7*q.y*q.y);
    vec3 sky=gl_FragColor.rgb;
    float luminous=dot(sky,vec3(.23,.64,.13));
    float mist=smoothstep(.276,.872,luminous);
    vec3 base=sky*mix(vec3(.448,.836,.921),vec3(1.09,.977,.935),mist);
    vec3 shade=base*vec3(.976,.953,.967)+vec3(.009,.043,.056);
    shade*=1.-(.259+.446*luminous)*middle;
    vec2 at=uSunAt-.5;
    at.x*=min(2.15,uPixel.y/uPixel.x);
    vec2 ray=q-at;
    float shafts=(ray.x+.026*sin(uClock*.18))/max(.29,.91-ray.y);
    float bands=.47+.22*sin(24.*shafts+.57*cos(23.*shafts+uClock*.31))+.11*sin(78.*shafts)
                    +.056*sin(137.*shafts-.71*cos(91.*shafts+uClock*.24));
    float side=exp(-11.*pow(abs(shafts+.316),1.8)-4.*ray.y*ray.y);
    float wash=exp(-4.6*ray.x*ray.x-14.*ray.y*ray.y);
    shade+=uAmount*vec3(.218,.142,.054)*((.21+bands)*side*(.23+.89*sqrt(luminous))+.28*wash);
    gl_FragColor.rgb=mix(sky,shade,uAfterword);
  }
  float grain=random2(gl_FragCoord.xy+floor(uClock*24.)*vec2(9.61,5.39))-.5;
  // Retain a little dither in flat gradients, without a moving veil of
  // full-strength film grain on the sky and distant mist.
  float grainWeight=mix(.32,1.,smoothstep(.004,.055,fwidth(gl_FragColor.g)));
  gl_FragColor.rgb+=uLensGrain*grain*grainWeight*(.63+.37*gl_FragColor.g);
}
