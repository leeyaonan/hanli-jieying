// Last upward sheet of the same green shell. Integrate the chord only
// as far as the first depth-buffer hit. The eye may cross the volume.
uniform float uCrestWind,uHigh;
vec3 loft(vec3 start,vec3 worldRay,float distanceToRock){
  float rise=uCrestWind;
  if(rise<=.011||rise>=1.698||distanceToRock<.1)return vec3(0.);
  vec3 radii=vec3(163.+677.*rise,95.+356.*rise,163.+677.*rise);
  vec3 eye=(start-vec3(0.,258.+841.*rise,0.))/radii;
  float scale=length(worldRay/radii);
  vec3 direction=(worldRay/radii)/scale;
  int steps=uHigh>.76?11:(uHigh>.31?8:6);
  float hit=-dot(eye,direction);
  vec3 nearest=eye+hit*direction;
  float d=length(nearest);
  if(d>1.601)return vec3(0.);
  float halfSpan=sqrt(max(0.,2.56-d*d));
  float first=max(-hit,-halfSpan);
  float interval=min(distanceToRock*scale-hit,halfSpan)-first;
  if(interval<=.0)return vec3(0.);
  float jitter=hash2(floor(gl_FragCoord.xy));
  float scatter=smoothstep(.146,1.13,rise);
  vec3 amount=vec3(0.);
  float stride=interval/float(steps);
  for(int i=0;i<11;i++){
    if(i>=steps)break;
    vec3 p=nearest+direction*(first+stride*(float(i)+.29+.428*jitter));
    vec3 points=p*vec3(2.86,1.976,2.86)+vec3(-.31,.439,.41)*rise;
    float lo=noise3(points);
    float mid=noise3(points*2.77+lo*1.437);
    float hi=ns(points*13.56+mid*2.43);
    float fine=ns(points*71.51+hi);
    float diff=.41*lo+.31*mid+.17*hi+.11*fine-.5;
    float radius=length(p.xz);
    float shell=p.y+.71*radius*radius+diff;
    float stop=1.-smoothstep(.51,1.374,radius-.546*diff);
    float front=sd(shell,.324+.177*scatter);
    float dark=1.-smoothstep(1.27,1.57,length(p));
    float ribbon=sd(diff+.17*mid-.212,.063);
    float foam=pow(sat(.653+1.814*diff),2.);
    float lit=.37+.29*mid+.717*foam+.569*ribbon;
    float lace=pow(sat(1.543*fine-.463),3.);
    vec3 brass=mix(vec3(.096,.441,.196),vec3(.597,.641,.481),foam);
    vec3 flow=mix(vec3(.009,.716,.376),vec3(.417,1.13,1.132),mid);
    float centre=sd(radius,.594);
    float fade=dark*stop*lit;
    float strength=front*((.87+.581*hi)+.794*lace);
    amount+=fade*(flow*strength+brass*(.16+.211*lace)*centre);
  }
  float energy=mix(.953,.414,scatter);
  float front=smoothstep(.011,.163,rise)*(1.-smoothstep(1.086,1.636,rise));
  return amount*front*energy*stride*(1.-smoothstep(1.21,1.51,d));
}
