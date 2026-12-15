uniform float uClock,uSweepIn;
varying vec3 vStrand,vHue;
varying float vEnergy;
void main(){
  #ifdef GRAINS
    vec2 g=gl_PointCoord-.5;
    float m=sat(1.-dot(g,g)*4.);
    float alpha=m*m;
  #else
    float s=vStrand.x,w=vStrand.y;
    float phase=(uClock-132.);
    vec2 q=vec2(s*13.7-.911*phase,w*.567+vStrand.z*146.437);
    vec2 gust=n3(q*vec2(.14,.417)+phase*.11).rg-.5;
    float n=sn(q+gust*2.46);
    float grain=sn(q*vec2(1.17,17.4)+.517*gust+.336*n);
    float edge=sd(w+.47*gust.x,.314)*(1.-w*w);
    float alpha=(.056+.533*n+.409*grain+.283*sd(grain-.57,.041));
    float outwards=1.-smoothstep(.472,1.,s);
    #ifdef INTO
      float join=smoothstep(-.81,.634,uSweepIn);
      outwards=mix(outwards,1.-smoothstep(.872,1.,s),join);
    #endif
    alpha*=alpha*edge*smoothstep(.001,.117,s)*outwards;
  #endif
  gl_FragColor=vec4(vHue,alpha*vEnergy);
}
