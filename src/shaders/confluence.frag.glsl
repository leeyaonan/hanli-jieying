uniform float uClock;
varying vec4 vState;
varying vec3 vHue;
varying float vFade;
void main(){
  if(vFade<=.00001){gl_FragColor=vec4(0.);return;}
  float t=vState.x,w=vState.y,tag=vState.z;
  float a=uClock*.613+t*3.291;
  vec2 p=vec2(a*2.97,tag*384.+w*1.61);
  float alpha;
  vec3 c=vHue;
  #ifdef SHEET
    vec2 turbulent=n3(p*.889).rg-.5;
    p+=turbulent*.54;
    float band=sn(p)*.578+sn(p*3.29)*.254+sn(p*vec2(6.71,13.2))*.168;
    float vein=sd(band-.456,.06)*.28+sd(band-.538,.066)*.327;
    float strokes=sn(p*vec2(1.8,28.)+turbulent*3.4);
    float lint=smoothstep(.36,.84,sn(vec2(67.*tag,10.*t+uClock*.629)));
    alpha=(.094+.311*vein+band*band*.54+.191*strokes*strokes)*ribbon(w,1.)*(.31+.61*lint);
    alpha*=.559;
    c*=.563+.42*smoothstep(.13,.68,band);
  #else
    float z=abs(w);
    float noise=sn(p*vec2(2.,.184));
    float hot=smoothstep(.281,.821,noise);
    float mask=mix(1.21,.232,vState.w);
    float edge=sd(w-.714*(noise-.5),mix(.35,.31,vState.w))*sat((1.-z)*3.);
    edge*=.406+1.27*smoothstep(.13,.81,hot);
    float thread=sn(vec2(a*7.,w*19.+tag*145.));
    float current=pow(sat(sn(p*vec2(.29,.11))+.318*hot),3.);
    c+=vec3(.19,.164,.153)*current;
    alpha=(.14+.51*current+.227*thread)*mask*edge;
  #endif
  gl_FragColor=vec4(c,alpha*vFade);
}
