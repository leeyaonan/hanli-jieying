// Millimetres in the neutral v005 face, y=0 at 1.6 m. The field follows
// the skin through blinks, speech and falls. No screen decals or new maps.
export const marks=`
float patchAt(vec2 q, vec2 size, float core){
  q/=size;
  return 1.-smoothstep(core*core,1.,dot(q,q));
}
vec3 slapMarks(vec3 albedo, vec3 rest, float n){
  if(n<=0. || rest.z<19. || abs(rest.x)>76. || abs(rest.y)>67.)return albedo;
  vec2 p=rest.xy;
  float skin=smoothstep(19.,47.,rest.z);
  // Broken edges and four fading finger pads above the heel of the palm.
  vec2 q=p-vec2(39.,.5);
  q+=vec2(sin(.23*p.y+.38*p.x)+.64*sin(.74*p.y),sin(.31*p.x-.17*p.y));
  q.x-=.27*q.y;
  float slap=patchAt(q+vec2(0.,6.),vec2(27.,25.),.19);
  float pads=patchAt(q-vec2(-15.,10.),vec2(5.4,17.),.17)
            +patchAt(q-vec2(-5.,13.),vec2(5.6,19.),.17)
            +patchAt(q-vec2(5.,15.),vec2(5.3,19.),.17)
            +patchAt(q-vec2(14.,11.),vec2(4.8,16.),.12);
  float spread=smoothstep(1.,8.,n);
  float cheek=patchAt(q,vec2(31.+8.*spread,31.+9.*spread),.26);
  float heat=(.13+.48*smoothstep(0.,5.,n))*cheek+.29*slap+(.34-.19*spread)*pads;
  heat+=.41*smoothstep(4.,11.,n)*patchAt(p-vec2(-38.,5.),vec2(29.,26.),.15);
  heat+=.57*smoothstep(5.,11.,n)*patchAt(p-vec2(-3.,9.),vec2(19.,27.),.22);
  vec2 skinUV=q+.75*sin(q.yx*1.07);
  float speckle=sin(.51*skinUV.x+.19*skinUV.y)*sin(.74*skinUV.y-.12*skinUV.x);
  float mottled=.64*speckle+.36*sin(1.94*skinUV.x+1.32*skinUV.y);
  heat=min(.99,heat*(1.+.083*mottled))*min(n,1.);
  vec3 tint=albedo*mix(vec3(1.),vec3(1.15,.20,.21),heat);
  // Colour pools beneath his left eye first. Keep the bridge and the
  // other eye lighter, with some of the original skin detail showing.
  vec2 eye=p-vec2(30.,27.);
  eye.y-=.12*eye.x+.65*sin(.54*p.x)+.9*sin(.38*p.y);
  float orbit=patchAt(eye,vec2(30.,18.),.21);
  float rim=patchAt(eye+vec2(-1.,2.),vec2(24.,12.),.29);
  float temple=patchAt(q-vec2(10.,9.),vec2(17.,20.),.25);
  float tender=smoothstep(3.,7.,n);
  float purple=smoothstep(5.,12.,n);
  // A warm, uneven rim surrounds the darker bruise at high counts.
  float deep=smoothstep(4.,12.,n);
  float core=patchAt(q-vec2(2.,-1.),vec2(25.,26.),.18);
  tint*=mix(vec3(1.),vec3(.53,.68,.94),deep*core*(.89+.11*mottled));
  tint*=mix(vec3(1.),vec3(.52,.37,.49),orbit*tender);
  float bruise=purple*min(1.,.83*rim+.56*temple+.28*orbit);
  vec3 plum=vec3(.092,.034,.081)*(.38+dot(albedo,vec3(.43,.42,.15)));
  tint=mix(tint,plum,bruise*(.76+.095*mottled));
  // A narrow asymmetrical trace from one nostril. Stop at the upper lip.
  if(n>10. && abs(p.x-7.)<9. && p.y<0.){
    float lengthMM=17.*smoothstep(10.,12.,n);
    float t=-p.y-9.;
    float x=p.x-(6.5+.075*t+.56*sin(t*.43));
    float w=1.46+.77*exp(-.19*max(t,0.))+.19*sin(.68*t);
    float drop=patchAt(vec2(x,t-lengthMM),vec2(2.12,2.48),.46);
    float trace=(1.-smoothstep(w-.5,w+.48,abs(x)))*smoothstep(-1.7,.5,t)
      *(1.-smoothstep(lengthMM-1.5,lengthMM+.7,t));
    float blood=max(drop,trace)*smoothstep(10.,10.7,n);
    vec3 ruby=vec3(.225,.006,.005)+vec3(.11,.021,.015)*exp(-pow(abs(x+.72)*2.1,2.));
    tint=mix(tint,ruby,blood*.95);
  }
  return mix(albedo,tint,skin);
}
`
