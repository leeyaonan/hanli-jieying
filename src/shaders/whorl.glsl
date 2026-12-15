uniform float uHerald,uFaults;
uniform float uWidth,uShellCloud,uUnravel,uClock,uTurn,uElement,uHigh,uTails;
uniform vec3 uSource,uInk,uFire,uSpangle;
varying vec3 vLocal;
#ifdef RESOLVE
  uniform sampler2D uScatter;
  uniform vec2 uCss;
#endif

mat2 rotate(float a){
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
// Ray / sphere chord in coordinates of the moving eddy. The domain twists
// with cylindrical radius and then folds on three scales finer than the core.
void main(){
  vec3 c=(cameraPosition-uSource)/uWidth;
  if(gl_FrontFacing==(dot(c,c)<12.04))discard;
  vec3 dir=normalize(vLocal-c);
  vec3 closest=vLocal-dir*dot(vLocal,dir);
  float d=length(closest);
  if(d>3.46)discard;
  float chord=sqrt(max(.0,11.972-d*d));
  float nearHit=dot(closest-c,dir);
  float front=max(-nearHit,-chord);
  float interval=chord-front;
  if(interval<=.0)discard;
  float t=uClock-136.;
  float angle=uTurn*.193+.394*t+1.74*uElement;
  mat2 line=rotate(.783*uHerald);
  mat2 tilt=rotate(mix(-.36-.25*sin(.386*t+uElement*1.78),-.686,uHerald));
  mat2 around=rotate(angle);
  float closeup=1.-smoothstep(3.2,7.82,length(c));
  #ifdef RESOLVE
  gl_FragColor=texture2D(uScatter,gl_FragCoord.xy/uCss);
  #else
  float grain=hash2(floor(gl_FragCoord.xy));
  int visits=uHigh>.79?12:(uHigh>.291?8:6);
  float stepSize=interval/float(visits);
  float bias=.473+.054*grain;
  float jitter=smoothstep(.0,.176,-front)*.49;
  float cloud=0.,intensity=0.,rays=0.,tangle=0.;
  float limbs=0.,hotLace=0.;
  for(int i=0;i<12;i++){
    if(i>=visits)break;
    float f=(float(i)+bias)/float(visits);
    float z=2.*f-1.;
    float zip=mix(z,z*z*z,jitter);
    float jac=1.-jitter+3.*jitter*z*z;
    vec3 p=closest+dir*(front+(.5+.5*zip)*interval);
    p.xz=line*p.xz;
    p.yz=tilt*p.yz;
    p.xz=around*p.xz;
    p.y*=1.07+.514*uUnravel;
    float r=length(p);
    if(r>4.1)continue;
    float y=p.y;
    float a=length(p.xz);
    float flow=1.97*a+.341*y;
    float turnRate=2.74/(.95+a);
    vec3 q=p;
    q.xz=rotate(turnRate+flow+.34*sin(.63*t+2.*a))*q.xz;
    vec3 n=q*1.71+vec3(uElement*5.89,t*.331,0.);
    vec3 warp=vec3(noise3(n),noise3(n.zxy+27.),noise3(n.yzx+11.))-.5;
    vec3 v=n+.851*warp;
    float fold=noise3(v*1.73+vec3(0.,.217*t,0.));
    float h=noise3(v*4.37+2.36*fold+.457*warp);
    float grain2=ns(v*21.3+warp*3.)-.5;
    float height=.43*fold+.31*h+.186*warp.g+.081*grain2;
    float strand=sd(fold+.137*h-.61,.037)+.61*sd(h-.54,.031);
    float depth=r+.81*(.41-height)+.461*warp.b;
    float sharpness=smoothstep(.0,.836,uTails);
    depth*=1.+.64*sharpness;
    float core=1.-smoothstep(.661,1.467,depth);
    float spin=atan(p.x,p.z+.00001)+1.746*a+.173*y-.38*t;
    float pinch=2.31*warp.r+.712*fold;
    float arm=.5+.5*sin(4.*spin+pinch);
    float edge=pow(arm,4.);
    float filament=sd(.5+.47*sin(13.*spin+8.44*warp.r+fold*1.74)-.43,.079);
    tangle+=jac*(.64*edge+.223*filament)*(.37+.796*smoothstep(.11,.43,height))*(1.-smoothstep(.911,2.531,r))*smoothstep(.091,.69,r)*sd(y+.24*warp.z,.643);
    if(uHerald>.0&&r<3.31){
      float twist=spin+.346*warp.x+.136*fold;
      float claw=sd(sin(2.*twist)-.071,.292)+.261*sd(sin(6.*twist+.51*warp.y)+.04,.094);
      limbs+=jac*sd(y+.38*warp.y,.327)*claw*(.28+h*1.216)*(1.-smoothstep(1.142,3.29,r))*smoothstep(.086,.689,r);
      float crimp=.67*fold+.267*h+.124*warp.y+.026*grain2;
      float lace=sd(crimp-.612,.012)+.624*sd(crimp-.516,.007);
      float lip=sd(1.83*claw+.156*filament+.367*h-.64,.047);
      float temper=1.-smoothstep(.391,1.13+.13*warp.x,depth);
      hotLace+=jac*(temper*lace*lace*(.113+1.634*h)+lip*.327+1.07*max(claw-.571,.0)*lace)*sd(y,.671)*(1.-smoothstep(1.37,2.96,r));
    }
    float skirt=1.-smoothstep(.932,3.461,depth);
    float spiral=skirt*smoothstep(.231,.691,arm*.37+height*.82)*(1.-smoothstep(.143,.79,abs(y+.396*warp.z)));
    float gas=smoothstep(.14,.657,height);
    core*=.34+.643*arm;
    cloud+=(skirt*(.243*gas+.594*spiral)+.213*core)*jac;
    intensity+=(gas*gas*(core+.46*spiral)+.092*spiral)*jac;
    rays+=strand*strand*(.713*core+.281*spiral)*(.169+gas)*jac;
  }
  float alive=uShellCloud*stepSize*(1.-smoothstep(2.92,3.46,d));
  float wrapping=.46+.54*uUnravel;
  float late=smoothstep(138.23,139.07,uClock);
  float a=(1.-exp(-cloud*alive))*(.07+.481*late);
  vec3 outer=uInk;
  if(uElement>.72&&uElement<1.58)outer=mix(outer,vec3(.074,.016,.489),uUnravel);
  if(uElement>1.5&&uElement<2.5)outer=mix(outer,vec3(.089,.0003,.351),uUnravel);
  vec3 glow=outer*cloud*(.262+.456*wrapping)+uFire*intensity*(.766+.32*wrapping);
  glow+=uSpangle*(rays*.573+intensity*intensity*.07);
  float fade=smoothstep(.034,.714,interval);
  vec3 tint=pow(max(uFire/2.,vec3(.0)),vec3(.476));
  glow*=mix(vec3(1.),tint,.592);
  glow*=mix(.178,.396,late);
  vec3 charged=mix(uFire,uSpangle,.249);
  glow+=charged*tangle*(.377+.44*uUnravel-.276*uTails)*(.81+.47*intensity);
  if(uElement<.5)glow*=mix(vec3(.73,1.07,.76),vec3(.24,.659,.96),uHerald);
  if(uElement>1.5&&uElement<2.5)glow*=mix(vec3(1.4,.74,.83),vec3(.186,.069,4.2),uHerald);
  if(uElement>2.5)glow*=mix(vec3(.887,1.08,.977),vec3(.571,.463,1.09),uHerald);
  if(uElement>.5&&uElement<1.5)glow*=mix(vec3(.81,.83,1.18),vec3(.98,1.279,1.437),uHerald);
  gl_FragColor=vec4(glow*alive*(1.-.624*closeup),a)*fade;
  if(uElement<.5)gl_FragColor*=1.-.91*closeup*min(uFaults*2.327,1.);
  if(uElement>1.5&&uElement<2.5)gl_FragColor.rgb*=mix(vec3(.893,.51,.461),vec3(1.),uHerald);
  float change=smoothstep(.171,.78,uHerald);
  if(uElement>.5&&uElement<1.5)gl_FragColor.rgb*=1.+.441*change;
  if(uElement<.5)gl_FragColor.rgb*=vec3(1.,1.-.33*change,1.);
  vec3 coil=mix(uFire,uSpangle,.186);
  if(uElement<.5)coil=vec3(.036,.896,.636);
  if(uElement>1.5&&uElement<2.5)coil=vec3(.198,.003,.431);
  float strength=uElement>1.5&&uElement<2.5?.119:1.;
  gl_FragColor.rgb*=mix(vec3(1.),vec3(.692,.548,.842)*strength,uHerald);
  float compact=1.-smoothstep(.137,.846,d);
  vec3 detail=vec3(.02,.563,1.916)*(.079+.861*rays)+vec3(.031,.789,.921)*intensity*.314;
  float blue=1.-step(.19,abs(uElement-1.));
  gl_FragColor.rgb+=compact*detail*alive*uHerald*blue;
  gl_FragColor.rgb+=coil*limbs*alive*uHerald*(.283+.497*limbs*stepSize)*strength;
  gl_FragColor.rgb+=mix(coil,uSpangle,.057)*hotLace*alive*uHerald*(.976+hotLace*stepSize)*strength;
  gl_FragColor.a=min(.969,gl_FragColor.a+.469*uHerald*sat(cloud*alive));
  #endif
  #ifndef SCATTER
  // Resolve the dense, bright part of the coil on the near half of the
  // moving chord. Its twist travels with the gas, independent of the lens.
  float forming=smoothstep(148.413,151.18,uClock)*(1.-smoothstep(157.42,158.26,uClock));
  if(d<1.36&&(uHerald>.01||forming>.001)){
    #ifdef RESOLVE
    float strength=uElement>1.5&&uElement<2.5?.119:1.;
    float blue=1.-step(.19,abs(uElement-1.));
    vec3 coil=mix(uFire,uSpangle,.186);
    if(uElement<.5)coil=vec3(.036,.896,.636);
    if(uElement>1.5&&uElement<2.5)coil=vec3(.198,.003,.431);
    #endif
    vec3 edgeP=closest-dir*sqrt(max(0.,1.69-d*d))*.39;
    edgeP.xz=line*edgeP.xz;
    edgeP.yz=tilt*edgeP.yz;
    edgeP.xz=around*edgeP.xz;
    edgeP.xz=rotate(.412*t+1.389*length(edgeP.xz))*edgeP.xz;
    vec3 along=vec3(-.221*t,.514*t,.491*t);
    vec3 k=edgeP*vec3(4.189,3.16,4.189)+along;
    vec3 displace=vec3(f3(k),f3(k.yzx+14.),noise3(k.zxy+21.))-.5;
    vec3 rip=k*1.27+.941*displace+.631*along;
    float fold=f3(rip*1.23+displace*.86);
    float fine=f3(rip*3.91+1.861*fold+.309*along);
    float streak=f3(rip*7.11+1.317*fine-.161*along);
    float dark=sd(fold-.47+.12*(fine-.5),.132);
    float h=smoothstep(.276,.76,.39*fold+.424*fine+.21*streak);
    float arc=sd(fold+.238*fine+.08*streak-.637,.024)+.77*sd(fine+.136*streak-.626,.016);
    float pulse=sd(fine-.497+.207*fold,.042)*streak;
    float power=(.046+.581*h*h+1.946*arc*arc+.931*pulse)*(.11+.613*dark);
    float core=1.-smoothstep(.311,1.12,d+.367*displace.g);
    vec3 colour=mix(coil,vec3(.069,.992,1.57),blue);
    vec3 flare=mix(coil*1.261,vec3(.519,2.16,1.937),blue);
    vec3 lit=power*flare+h*colour*.124;
    gl_FragColor.rgb+=uHerald*uShellCloud*strength*core*lit*(.217+.703*blue);
    // Incandescent folds on the four cores remain legible while the
    // outer flow is stretched towards the shared centre.
    if(forming>.001){
      vec3 flame=mix(uFire,uSpangle,.386);
      if(uElement>.5&&uElement<1.5)flame=vec3(.093,.923,1.491);
      if(uElement>1.5&&uElement<2.5)flame=vec3(2.36,.572,.034);
      if(uElement>2.5)flame=vec3(1.98,.613,.083);
      float rim=sd(d-.537+.16*displace.x,.142);
      vec3 ink=flame*(.33+.63*h);
      vec3 rushing=ink*(.076+.794*h+1.536*arc+2.414*arc*arc)*(.237+.653*fine);
      vec3 seams=mix(flame,vec3(1.67,1.851,1.087),.431)*pow(sat(arc),3.);
      gl_FragColor.rgb+=forming*uShellCloud*(rushing*core*.376+seams*(core*.434+rim*.241));
    }
  }
  #endif
}
