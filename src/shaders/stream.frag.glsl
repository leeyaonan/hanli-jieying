uniform float uFxRibbons,uFxSurge,uFxRelease,uFxMist;
uniform vec3 uFxStreak,uFxHighlight,uFxSpark;
varying vec2 vUv;
varying vec4 vThread;
varying float vRate, vPlasma;
void main(){
  float u=vUv.x, y=vUv.y;
  vec2 p=vec2(vThread.x*44.+u*5.-vRate*1.32,y*.91+vThread.w*66.);
  float billow=sn(p);
  float strand=sn(vec2(u*27.-vRate*2.,y*4.7)+vThread.x*33.);
  float crest=pow(.5+.5*sin(7.*u+vThread.y*19.-vRate*4.),2.);
  float energy;
  #if WIDE == 1
    float detail=f2(p*1.77+billow*1.49);
    energy=smoothstep(.24,.818,detail)*(1.-smoothstep(.0,1.,abs(y)))*uFxMist*(.3+1.54*crest);
  #else
    float middle=abs(y+.53*(billow-.5));
    energy=(.28*sd(middle,.31)+.97*sd(middle,.056))*strand*(.45+1.28*crest);
  #endif
  float seed=vThread.y;
  vec3 tint=mix(uFxStreak,uFxSpark,smoothstep(.24,.92,seed));
  if(seed>.886) tint=mix(uFxHighlight,vec3(.981,.565,.127),vThread.x);
  if(seed<.238) tint=mix(vec3(.218,.251,1.),vec3(.027,.735,.953),vThread.w);
  #if KIND == 0
    energy*=uFxRibbons*1.3;
  #elif KIND == 1
    energy*=uFxSurge*(.36+1.37*float(WIDE));
    tint=mix(tint,vec3(.041,.55,1.),.37);
    tint*=mix(vec3(.68,.971,1.),vec3(.147,.48,1.),smoothstep(.35,.94,u));
  #elif KIND == 2
    energy*=uFxRelease*(1.17-.79*float(WIDE));
    if(seed>.26 && seed<.82)tint=mix(tint,vec3(.012,.84,.63),.75);
    if(seed<.245)tint=mix(tint,vec3(.05,.19,.81),.49);
    tint*=vec3(.36,1.,.809);
    tint=mix(tint,mix(vec3(.911,.517,.147),vec3(.99,.837,.467),vThread.w),smoothstep(.822,.969,vPlasma));
    energy*=.912;
  #else
    energy*=uFxRibbons*1.042;
    tint=mix(tint,vec3(.012,.81,.619),.43);
  #endif
  gl_FragColor=vec4(tint,clamp(energy*vThread.z,0.,1.));
}
