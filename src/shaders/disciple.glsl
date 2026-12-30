// Attributes written by tools/blender/crowd.py on the two repaired scans.
// Same transform for the PBR surface and depth pass. No mesh changes on seek.
attribute vec3 _cast;
attribute vec3 _cloak;
attribute vec4 iChoice,iFibre,iSpine,iArms,iKnees;
uniform float uClock,uWind;
varying vec4 vRegion,vDyestuff,vChoice;
varying vec3 vBrocade;
mat2 pivot2(float angle) {
  float c=cos(angle),s=sin(angle);
  return mat2(c,s,-s,c);
}
// Minimal rotation from a scanned arm segment to its posed direction.
vec3 aimSegment(vec3 value,vec3 from,vec3 to){
  vec3 a=normalize(from),b=normalize(to),k=cross(a,b);
  return value+cross(k,value)+cross(k,cross(k,value))/max(.001,1.+dot(a,b));
}
void applaud(inout vec3 p,inout vec3 n,float s,float mask,float woman){
  float weight=-iKnees.y;
  float gap=iKnees.z;
  vec3 base=vec3(s*.185,mix(1.343,1.298,woman),-.019);
  vec3 oldElbow=mix(vec3(s*.227,1.056,-.029),s>0.?vec3(.175,1.049,.042):vec3(-.19,1.051,-.024),woman);
  vec3 oldHand=mix(vec3(s*.248,.811,-.006),s>0.?vec3(.175,.867,.109):vec3(-.22,.856,.036),woman);
  vec3 elbow=base+normalize(vec3(s*.023,-.194,.178))*length(oldElbow-base);
  vec3 palm=vec3(s*(.022+gap*.159),mix(1.237,1.183,woman)+iChoice.x*.077,.347-.045*woman);
  vec3 upper=aimSegment(p-base,oldElbow-base,elbow-base)+base;
  vec3 lower=aimSegment(p-oldElbow,oldHand-oldElbow,palm-elbow);
  float fore=1.-smoothstep(oldElbow.y-.061,oldElbow.y+.068,p.y);
  float wrist=1.-smoothstep(oldHand.y,oldElbow.y,p.y);
  lower+=(palm-elbow-aimSegment(oldHand-oldElbow,oldHand-oldElbow,palm-elbow))*wrist;
  vec3 n1=aimSegment(n,oldElbow-base,elbow-base);
  vec3 n2=aimSegment(n,oldHand-oldElbow,palm-elbow);
  p=mix(p,mix(upper,lower+elbow,fore),mask*weight);
  n=mix(n,mix(n1,n2,fore),mask*weight);
}
void bendShoulder(inout vec3 p,inout vec3 n,float s,float influence,float amount,float woman) {
  if(influence<.001)return;
  if(iKnees.y<-.0001){applaud(p,n,s,influence,woman);return;}
  float sex=woman;
  float seed=iChoice.x;
  vec3 shoulder=vec3(s*.185,mix(1.343,1.298,sex),.0);
  vec3 elbow=vec3(s*.234,mix(1.053,1.061,sex),mix(.0,.035,sex));
  float curlMix=1.-smoothstep(elbow.y-.052,elbow.y+.087,p.y);
  float raise=amount;
  float shield=smoothstep(.28,.93,amount);
  bool rising=iFibre.a>2.4;
  float flex=clamp((rising?.29:iArms.w)*(.41+raise*.775)+raise*.64,0.,1.261);
  if(s<0.&&sex>.5){
    raise*=.093;shield=0.;flex=0.;
  }
  float flutter=.014*sin(uClock*1.57+seed*29.+s);
  float side=s*((.005+.061*iChoice.z)+flutter+.941*raise*((rising?.368:iArms.z)-.197));
  mat2 turn=pivot2(side);
  mat2 lift=pivot2(-min(1.077,raise)*(1.59+.661*shield-.123*sex)-flutter);
  mat2 crook=pivot2(-flex*(.886-.147*shield));
  mat2 crossArm=pivot2(s*shield*(1.391-.23*sex));
  if(rising){
    // The supporting arms belong to the original instance. Solve the
    // two-link reach from the moving shoulders to the stone after the
    // knee and torso rotations, then blend out while he stands up.
    float weight=s<0.?iArms.z:iArms.w;
    float k=iKnees.x,spine=iSpine.x;
    float hips=.061+(pivot2(1.11*k)*vec2(.426,.029)).x+(pivot2(-.977*k)*vec2(.401,-.032)).x;
    float delta=hips+.455*cos(spine)*cos(iSpine.w)+shoulder.x*sin(iSpine.w)-.017+.006*step(s,0.);
    float forward=clamp(.477-.592*delta,.065,.331);
    float span=clamp(length(vec2(delta,forward)),.13,.602);
    float dir=atan(-forward,max(.01,delta));
    float angle=dir+acos(clamp((span*span+.29*.29-.319*.319)/(.58*span),-1.,1.));
    float bend=acos(clamp((span*span-.29*.29-.319*.319)/(.58*.319),-1.,1.));
    turn=pivot2(mix(side,.115*s,weight));
    lift=pivot2(mix(-min(1.077,raise)*1.59-flutter,angle-spine,weight));
    crook=pivot2(mix(-flex*.886,-bend,weight));
    crossArm=pivot2(0.);
  }
  vec3 a=p-elbow,b=n;
  a.yz=crook*a.yz;b.yz=crook*b.yz;
  a.xz=crossArm*a.xz;b.xz=crossArm*b.xz;
  a=mix(p-elbow,a,curlMix)+elbow-shoulder;
  b=mix(n,b,curlMix);
  a.xy=turn*a.xy;b.xy=turn*b.xy;
  a.yz=lift*a.yz;b.yz=lift*b.yz;
  p=mix(p,a+shoulder,influence);
  n=mix(n,b,influence);
}
void animateCast(out vec3 p,out vec3 n){
  p=position;n=normal;
  float woman=iChoice.y,seed=iChoice.x;
  float pony=step(.04,_cloak.z)*(1.-step(.95,_cloak.z));
  float bun=step(.97,_cloak.z);
  float end=smoothstep(.12,.862,_cloak.z)*pony;
  float phase=uClock*(1.11+seed*.43)+seed*48.;
  float breeze=sin(phase)+.38*sin(phase*1.67+4.7*p.y);
  // Different lengths of the same extracted hair section, tied behind the skull.
  float shortTie=step(1.23,iFibre.a);
  // S090's purple robe has a short folded tie at the nape. Settle
  // the existing tail against the neck instead of leaving it out.
  float lengthMask=mix(iChoice.w,.927,shortTie);
  float normalizedTail=clamp((_cloak.z-.12)/.732,0.,1.)*pony;
  p.y+=normalizedTail*lengthMask*.437;
  p.x*=1.-shortTie*pony*.357;
  p.z+=normalizedTail*shortTie*.124+.041*pony*shortTie;
  p.x*=1.+.126*end*(seed-.49);
  p.z-=end*(.024+.026*uWind*(1.1+.259*breeze))*(1.-lengthMask*.94);
  p.x+=.046*end*breeze*uWind*(1.-.97*shortTie);
  float liftKnot=smoothstep(1.731,1.784,p.y);
  p.y+=bun*liftKnot*(.039*(iChoice.z-.53)-.061*shortTie+.036*step(2.4,iFibre.a));
  p.z+=bun*.014*(iChoice.w-.318);
  p.x*=1.+bun*.28*(iChoice.w-.42);
  p.xz*=1.+bun*vec2(.591,.125)*step(2.4,iFibre.a);
  float hem=(1.-smoothstep(.15,.97,p.y))*smoothstep(.022,.29,p.y);
  p.x+=(.026*breeze*uWind-.039*woman)*hem;
  p.z-=(.041*uWind*(1.+.251*breeze)+.029*woman)*hem;
  // Follow the scanned pleats when the skirt is pushed to one side.
  float blade=sin(39.*p.x+7.*p.y+2.36*seed);
  p.z+=blade*.013*hem;
  n.x+=.20*cos(39.*p.x+7.*p.y+2.36*seed)*n.z*hem;
  float jet=smoothstep(1.76,3.78,uWind);
  p.x+=jet*hem*(seed-.5)*(.316+.178*breeze);
  p.y+=jet*hem*(.041+.053*seed);
  bendShoulder(p,n,-1.,_cast.y,iArms.y,woman);
  bendShoulder(p,n,1.,_cast.z,iArms.x,woman);
  float head=_cast.x*(1.-end*.925);
  vec3 neck=vec3(0.,mix(1.45,1.39,woman),.013);
  mat2 pitch=pivot2(-iSpine.y*head);
  mat2 yaw=pivot2(iSpine.z*head*(1.-.83*pony*end));
  p-=neck;
  p.yz=pitch*p.yz;n.yz=pitch*n.yz;
  p.xz=yaw*p.xz;n.xz=yaw*n.xz;
  p+=neck;
  float arm=max(_cast.y,_cast.z);
  float rising=step(2.4,iFibre.a);
  float shoulder=max(arm,smoothstep(.746,1.064-.121*rising,position.y));
  mat2 lean=pivot2(iSpine.x*shoulder);
  mat2 tilt=pivot2(iSpine.w*shoulder);
  p.y-=.888;
  p.yz=lean*p.yz;n.yz=lean*n.yz;
  p.xy=tilt*p.xy;n.xy=tilt*n.xy;
  p.y+=.888;

  // Bend the existing robe with shin, thigh and hip arcs. No instance
  // translation in height: keep the boot soles on the stone.
  float squat=min(mix(1.111,1.425,step(2.4,iFibre.a)),iKnees.x);
  float stepWidth=max(0.,iKnees.y);
  if(squat+stepWidth>.0001){
    float calf=1.11*squat;
    float thigh=-.977*squat;
    float leg=1.-arm;
    float carry=max(arm,smoothstep(.691,1.003-.134*rising,position.y));
    float knee=max(arm,smoothstep(.33,.619,position.y));
    vec2 ankle=vec2(.061,-.036);
    vec2 shin=vec2(.426,.029),femur=vec2(.401,-.032);
    vec2 k0=ankle+shin,h0=k0+femur;
    mat2 down=pivot2(calf),up=pivot2(thigh);
    vec2 kn=ankle+down*shin;
    vec2 hip=kn+up*femur;
    vec2 low=ankle+down*(p.yz-ankle);
    vec2 middle=kn+up*(p.yz-k0);
    vec2 high=p.yz+hip-h0;
    vec2 moved=mix(mix(low,middle,knee),high,carry);
    float seat=max(arm,smoothstep(.01,.36,position.y));
    p.yz=mix(p.yz,moved,seat);
    n.yz=pivot2(mix(calf,thigh,knee)*seat*(1.-carry))*n.yz;
    float foot=stepWidth*(1.-carry)*leg;
    float stride=iKnees.z*(smoothstep(-.076,.076,p.x)*2.-1.);
    float trail=1.-smoothstep(.034,.746,position.y);
    float strideMix=mix(.583,1.,1.-smoothstep(.122,.379,position.y));
    p.z+=stride*foot*trail*strideMix;
    p.y+=max(.0,-stride)*foot*.316*(1.-smoothstep(.064,.54,position.y));
    p.y=max(.001,p.y);
    // The tied hair follows the back but still hangs under its own weight.
    p.y-=end*(.085*squat+.116*max(.0,iSpine.x))*(1.-.84*lengthMask);
    p.z-=end*iSpine.x*.19*(1.-.88*lengthMask);
  }
  n=normalize(n);
  vRegion=vec4(_cloak,woman);
  vDyestuff=iFibre;
  vChoice=iChoice;
  vBrocade=position;
}
