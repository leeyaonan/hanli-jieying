uniform float uAscentPhase,uShaftGain;
uniform float uSkyReach,uOrbitHeight,uDisk,uOutwash;
uniform float uKnot,uClock,uSpire,uAscending,uCrown,uGoldShaft,uAxis;
varying vec3 vWhere;
varying vec2 vCoord;
varying float vFront;
void main() {
  float x=vCoord.x;
  float y=vWhere.y;
  float h=min(1.,vCoord.y);
  float t=uClock-81.32;
  // The front section passes over the disk plane. Blend around the seam
  // and allow for a camera that is exactly level with the disk.
  float closeSide=(y-uOrbitHeight)*clamp((cameraPosition.y-uOrbitHeight)*.033,-1.,1.);
  float front=smoothstep(.001,.118,uDisk)*smoothstep(-15.,11.,closeSide);
  #ifdef FOREGROUND
    float portion=front;
  #else
    float portion=1.-front;
  #endif
  if(portion<=.001)discard;
  float aloft=uSkyReach*smoothstep(522.,1640.,y);
  float fan=smoothstep(568.,1343.,y)*uCrown;
  float rise=(y-uAxis)*.0029-.56*t;
  vec2 q=vec2(x*3.,rise);
  vec2 hue=n3(q*vec2(2.33,1.3)+t*.281).rg-.5;
  float drift=sn(vec2(.0071*y-t*.694,t*.413))-.5;
  float storm=(.037+fan*.131)*(1.-.727*uGoldShaft)*(1.-.36*aloft);
  x+=(drift+.34*hue.y+.15*sin(29.*h-t*3.41))*storm;
  float width=.056+.02*hue.x+.011*h+.016*aloft+.038*fan-.015*uGoldShaft;
  width*=1.-.246*uGoldShaft*smoothstep(750.,1960.,y);
  float core=sd(x,width*.791);
  float base=exp(-pow(abs(x)/(.119+storm*.63),1.87));
  float air=sd(x,.351)*(1.-smoothstep(.43,1.,abs(x)));
  float n=f2(vec2(x*12.1+1.67*hue.x,rise*3.7));
  float thread=sn(vec2(x*53.+hue.x*1.391,.96*rise));
  float fine=sn(vec2(x*137.+9.*hue.y,rise*3.7));
  vec3 inner=mix(vec3(.133,.773,1.994),vec3(3.915,1.493,.611),uGoldShaft);
  vec3 col=mix(vec3(.067,.414,.891),vec3(.983,.467,.131),uGoldShaft)*(.392+thread*.78);
  col*=base*(.23+n*1.44);
  col+=inner*core*(.796+fine*.424+.593*n);
  col+=mix(vec3(.017,.128,.343),vec3(.273,.168,.174),uGoldShaft)*air*(.533+1.13*n);
  float high=1.-smoothstep(.613-.176*uCrown+.157*uKnot,.926+.061*(1.-uSpire),h);
  if(uSkyReach>.0001){
    // Retain the bright spine as the vapour opens into the upper crown.
    // All phases use world height, so highlights travel upwards on seek.
    float veil=smoothstep(820.,2390.,y);
    float top=1.-smoothstep(.694,.989,vFront);
    high=mix(high,top,uSkyReach);
    float fade=1.-.31*smoothstep(2620.,5610.,y);
    float phase=y*.0052-3.29*t;
    float current=sn(vec2(y*.0021-1.68*t,4.2+.23*t));
    float bend=.059*sin(.73*phase+.96*current)+.109*(current-.5);
    float wind=.027+.061*veil+.144*fan;
    float braid=sd(x-bend-wind,.018+.011*fan)+sd(x+.73*bend+wind,.023);
    vec3 rim=mix(vec3(.326,.206,.994),vec3(.187,.89,1.62),.5+.5*sin(phase*.416));
    rim=mix(rim,vec3(1.38,.79,.311),uGoldShaft);
    col+=aloft*rim*braid*(.256+.815*n+.49*fine);
    col+=uSkyReach*mix(vec3(.249,.52,.89),vec3(1.09,.637,.252),uGoldShaft)*core*(.81+.77*current);
    col+=aloft*mix(vec3(.065,.174,.512),vec3(.419,.191,.052),uGoldShaft)*air*(.22+1.07*n)*veil;
    float lift=1.-.247*uGoldShaft*veil;
    col*=mix(1.,lift*fade,uSkyReach);
  }
  float low=smoothstep(76.,max(271.,uAxis),y);
  float edge=smoothstep(.001,.291,uSpire);
  float pre=.597+(1.-smoothstep(.0,1.91,t))*.691;
  float strength=portion*low*high*uAscending*edge*pre;
  strength*=1.-.083*uKnot*smoothstep(713.,1128.,y);
  // When the S028 rising core is very close, the enclosing blue/green
  // plumes have appreciable width even while the central streak is narrow.
  float sprout=1.-smoothstep(.573,2.78,t);
  vec3 beforeEddy=col;
  float eddy=sprout+.39*uKnot;
  if(eddy>.01) {
    vec2 c=vec2(x*6.31+.28*sin(8.*rise),y*.0073-t*.975);
    c.y+=.43*sin(2.17*c.x+rise);
    vec2 twirl=n3(c+.613*t).rg-.5;
    vec2 roll=n3(c*3.467+3.46*twirl+.147*t).rg-.5;
    vec2 p=c+1.13*twirl+.584*roll+.24*(n3(9.93*c+twirl*3.71).rg-.5);
    float sun=f2(p*3.621);
    float sky=f2(p*7.1+.74*sun);
    float shards=sd(sky-.639,.046)+.36*sd(sun-.613,.042);
    float skirt=sd(abs(x)-.437,.241)*smoothstep(.071,.291,abs(x));
    float gleam=pow(sat(1.49*sun-.193),3.);
    vec3 green=mix(vec3(.002,.234,.261),vec3(.018,1.131,.591),sky*sky);
    col+=green*(gleam+.34*shards)*eddy*skirt*(.372+.491*sky)*smoothstep(.14,.58,sun);
    col+=vec3(.511,.071,.231)*shards*sd(x-.231,.022)*sprout;
  }
  if(uAscentPhase>0.){
    // Use height rather than the mesh UV, so pulses cross both pieces
    // of the disk at the same speed. The hotter vein stays inside a cool
    // translucent sheath. Let the high trunk dissipate into the forks.
    float phase=(y-uAxis)*.0112-5.61*t;
    float open=smoothstep(538.,1338.,y)*uCrown;
    float gate=.43+.57*smoothstep(.13,.82,n+.46*thread-.19);
    float tx=x+.023*sin(.68*phase+.72*drift)+.021*(hue.x+.71*hue.y);
    float pupil=sd(tx,.026+.009*n);
    float blue=sd(tx-.084*sin(phase*.41+.37*hue.x),.051);
    float turn=.164+.049*sin(.43*phase+1.23*hue.x)+.061*hue.y;
    float wall=sd(abs(tx)-turn,.061+.044*gate);
    float shell=sd(tx+turn,.014)+sd(tx-turn,.018);
    float pulse=smoothstep(.34,.91,.47+.37*sin(phase+.47*sin(.38*phase))+.36*(n-.5));
    float foam=.27+.81*pulse+.48*fine;
    vec3 cool=col*vec3(.21,.41,.58)*(.61+.51*n);
    cool+=vec3(.086,.411,1.926)*blue*(.51+.79*thread)*foam;
    cool+=vec3(.364,1.75,2.97)*pupil*(.34+1.26*pulse);
    vec3 glass=mix(vec3(.099,.081,1.013),vec3(.0,1.14,.681),.5+.47*sin(.32*phase+3.6*x));
    cool+=glass*(wall*.83+shell*.82)*foam*gate;
    cool+=vec3(.619,.116,.243)*sd(tx-.235*cos(.387*phase),.011)*gate;
    // The sprouting plume fills the view from below. Retain the existing
    // eddy around the rising filaments without washing out the bright core.
    float nearFlow=sprout*(2.-sprout)*(1.-smoothstep(205.,480.,length(cameraPosition.xz)));
    if(nearFlow>0.){
      vec3 turnLight=col-beforeEddy;
      float stream=x-.011*sin(phase*1.6+drift)-.027*(n-.5);
      float rose=sd(stream-.218-.014*sin(phase*.74+1.28),.008);
      float wisp=sd(stream+.147-.062*drift,.034+.016*thread);
      float limb=smoothstep(.145,.416,abs(x))*(1.-smoothstep(.53,.87,abs(x)));
      vec3 veil=cool*vec3(.235,.60,.96);
      veil+=vec3(.013,.57,1.17)*wisp*(.55+fine);
      veil+=vec3(.445,.038,.182)*rose*gate;
      veil+=turnLight*vec3(.47,1.76,1.16)*(.245+.43*n)*(.13+1.63*gate);
      veil+=vec3(.012,.864,.623)*limb*gate*.087*pulse;
      float haze=sd(abs(stream)-.41,.42)*(.14+.86*n);
      veil+=vec3(.001,.064,.098)*haze*(.51+gate);
      veil+=vec3(.008,.198,.566)*sd(stream+.21,.095)*(.19+foam)
           +vec3(.0,.417,.175)*sd(stream-.54+.14*hue.x,.095)*(.1+1.32*fine)*pulse;
      cool=mix(cool,veil,nearFlow);
    }
    cool*=1.-open*vec3(.856,.806,.74);
    col=mix(col,cool,uAscentPhase*uShaftGain*(1.-.73*uGoldShaft));
  }
  col*=1.-smoothstep(.731,.999,abs(x));
  col*=1.-uOutwash*.299;
  gl_FragColor=vec4(col,strength);
}
