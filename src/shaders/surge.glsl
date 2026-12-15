varying vec3 vRay;
uniform vec3 uPlumeAt,uFxSpark,uFxHighlight,uFxStreak;
uniform float uSize,uFxTime,uPlumeStrength,uPlumeRadius,uPlumeReturn,uFxCloudLight;
uniform float uHigh;
// Integrate a luminous shell along the eye ray. Noise is sampled in a
// stretched radial basis so rays overturn into billows without a screen wipe.
void main(){
  vec3 ray=normalize(vRay);
  vec3 start=(cameraPosition-uPlumeAt)/uSize;
  float closest=-dot(start,ray);
  vec3 loc=start+max(0.,closest)*ray;
  float radius=uPlumeRadius, r=length(loc)/radius;
  if(r>2.74||closest<.0)discard;
  vec3 illum=vec3(0.);
  float density=0.;
  float time=uFxTime,reverse=uPlumeReturn;
  float spin=mix(time,-time,reverse);
  float seed=hash2(gl_FragCoord.xy);
  float oblique=1.-smoothstep(.32,1.72,r);
  float stepSize=radius*(.16+.19*oblique);
  vec3 cold=mix(vec3(.005,.137,.79),uFxStreak*.83,reverse);
  vec3 warm=mix(vec3(.92,.933,.451),uFxHighlight,reverse);
  for(int j=0;j<5;j++){
    float q=float(j)-1.42+.17*seed;
    vec3 p=loc-ray*q*stepSize;
    vec3 dir=normalize(p+vec3(.0001));
    float u=length(p)/radius;
    vec3 axis=dir*(3.47+u*.43)+p*.28+vec3(.26,-.37,.2)*spin;
    float head=f3(axis);
    float mixin=ns(dir*16.+p*.81+head*1.83-spin*.16);
    float tear=f3(axis*2.21-.716*head+dir*3.14);
    float ridge=abs(u-.794+.612*(head-.5)+.27*(tear-.5));
    float front=exp(-ridge*2.87);
    float mass=smoothstep(.121,.875,head*.59+.67*tear+.38*mixin-.205);
    float streak=smoothstep(.2,.817,mixin*.79+.48*head);
    float depth=front*(.21+1.35*mass*mass)*(.25+1.14*streak);
    float pulse=smoothstep(.062,.608,r);
    float alpha=depth*(.026+.974*pulse)*(.85+.21*seed);
    float hueScale=smoothstep(.31,.68,noise3(dir*2.65+6.42));
    vec3 hue=mix(cold,uFxSpark*vec3(.088,.99,.564),hueScale);
    hue=mix(hue,warm,smoothstep(.59,.85,tear+.17*dir.y)*.9);
    hue=mix(hue,vec3(.458,.761,.867),front*front*.42);
    hue*=mix(vec3(1.),vec3(.61,.94,.87),reverse);
    density+=alpha;
    illum+=hue*alpha;
  }
  float center=sd(r,.67)*(.16+.36*reverse)*smoothstep(.034,.49,r);
  illum+=uFxSpark*(.049*density+center);
  illum*=uFxCloudLight*uPlumeStrength*(1.-smoothstep(1.83,2.73,r));
  gl_FragColor=vec4(illum,1.);
}
