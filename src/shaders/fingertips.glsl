// Local coordinates carried by the actual finger pads. All five nails
// keep their curvature under the 15 independent phalanx rotations.
varying vec4 vDigit;
varying vec3 vGourd;
varying vec2 vShelter;
uniform float uHeld,uGripsVial;
float nail=0.,cuticle=0.,foldTint=0.,contactShade=0.;
vec3 handPigment(vec3 albedo,vec3 p){
  vec3 d=vDigit.xyz;
  float arch=d.x*d.x;
  float root=abs((d.y-.544+.048*arch)*2.23);
  float box=pow(pow(abs(d.x),3.3)+pow(root,3.3),.30303);
  float aa=clamp(fwidth(box)*.67,.043,.24);
  float plate=smoothstep(.22,.67,d.z);
  nail=plate*(1.-smoothstep(.96-aa,.96+aa,box));
  cuticle=plate*(1.-smoothstep(.02,.151+aa,abs(box-1.013)))*smoothstep(.18,.38,d.y);
  float tip=1.-smoothstep(.165,.29,d.y+.036*arch);
  float moon=smoothstep(.831,.979,d.y+.083*arch);
  float nailRim=.56*moon+.94*tip;
  float grain=ns(p*vec3(1300.,1660.,1590.));
  float warmth=smoothstep(.282,.411,p.x);
  foldTint=clamp(vDigit.w,-.42,.68);
  vec3 tint=vec3(.685,.402,.316);
  vec3 skin=tint+clamp(albedo-tint,vec3(-.121),vec3(.16))*.341;
  skin*=1.+.064*(grain-.5);
  float crease=max(0.,foldTint)*(.83+.18*sin(p.x*3470.+p.y*137.+grain));
  skin*=1.-crease*vec3(.099,.161,.169);
  skin*=vec3(1.015,.982,.964)-vec3(.013,.125,.088)*(warmth*.54+foldTint);
  float vein=ns(p*vec3(36.,362.,165.));
  skin=mix(skin,skin*vec3(.939,1.028,1.071),.55*vein*smoothstep(.012,.019,p.z));
  skin*=1.-cuticle*.21;
  vec3 enamel=mix(vec3(.787,.319,.281),vec3(.916,.683,.57),nailRim);
  // Local occlusion in the narrow gap between the thumb and the vessel.
  float y=vGourd.y;
  vec3 bulb=vGourd-vec3(0.,.046,0.);
  vec3 foot=vGourd+vec3(0.,.088,0.);
  float gap=min(length(bulb)-.042,length(foot)-.068);
  gap=min(gap,max(length(vGourd.xz)-.0345,abs(y)-.023));
  contactShade=(1.-smoothstep(.0,.022,gap))*uHeld;
  return mix(skin,enamel,nail);
}
vec3 fingerLight(vec3 light,vec3 n,vec3 eye,vec3 worldN){
  // A broad sky reflection on the phalanges, a tighter one on the nails.
  vec3 sky=normalize(vec3(-.37,.744,.59));
  float spec=clamp(dot(n,normalize(eye+sky)),0.,1.);
  vec3 sheen=vec3(.99,.922,.869)*(.068*pow(spec,14.)+nail*.371*pow(spec,61.));
  float wrap=smoothstep(-.761,.827,worldN.y);
  float thin=pow(1.-clamp(dot(eye,n),0.,1.),2.3);
  light+=sheen+vec3(.097,.067,.046)*wrap+vec3(.186,.054,.026)*thin;
  // Cosine-weighted visibility from the welded, relaxed and clasped
  // meshes. The supporting hand only touches the bottom of the jade.
  float occlusion=mix(vShelter.x,vShelter.y,uGripsVial*uHeld);
  light*=1.-vec3(.78,1.02,.95)*occlusion;
  return light*(1.-vec3(.421,.283,.332)*contactShade);
}
