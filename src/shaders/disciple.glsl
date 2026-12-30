// Attributes exported by tools/prepare-disciples.mjs from six static designs.
// Same transform for the PBR surface and depth pass. No mesh changes on seek.
attribute vec3 _cast;
attribute vec3 _cloak;
attribute vec4 iChoice,iSpine,iArms,iKnees;
uniform float uClock,uWind;
uniform vec2 uFit; // hand span and height relative to each scan's base pose
varying vec3 vCloak,vBrocade;
varying float vWoman;
mat2 pivot2(float angle) {
  float c=cos(angle),s=sin(angle);
  return mat2(c,s,-s,c);
}
// Minimal rotation from a scanned arm segment to its posed direction.
vec3 aimSegment(vec3 value,vec3 from,vec3 to){
  vec3 a=normalize(from),b=normalize(to),k=cross(a,b);
  return value+cross(k,value)+cross(k,cross(k,value))/max(.001,1.+dot(a,b));
}
// Reach for the brow or bring the palms together from the scanned A-pose.
// Keep the elbows out, rotate hands about the wrists, let wide sleeves hang.
void gesture(inout vec3 p,inout vec3 n,float s,float woman,vec3 base,vec3 oldElbow){
  bool clap=iKnees.y<0.;
  vec3 oldHand=vec3(s*mix(.386,.34,woman)*uFit.x,mix(.931,.967,woman)*uFit.y,.007);
  float gap=clap?iKnees.z:0.;
  vec3 wrist=clap?
    vec3(s*(.05+gap*.135),mix(1.18,1.119,woman)+iChoice.x*.064,.307-.029*woman):
    vec3(s*(.084+.043*iArms.z),mix(1.552,1.49,woman)+iChoice.x*.077,.278+.088*iArms.z);
  wrist.y*=uFit.y;
  vec3 axis=normalize(wrist-base);
  vec3 hint=clap?vec3(s*.9,-1.47,.0):vec3(s*1.1,-.96,.1);
  vec3 tangent=normalize(hint-axis*dot(hint,axis));
  float upperLen=length(oldElbow-base),lowerLen=length(oldHand-oldElbow);
  float reach=clamp(length(wrist-base),abs(upperLen-lowerLen)+.001,upperLen+lowerLen-.001);
  wrist=base+axis*reach;
  float a=(reach*reach+upperLen*upperLen-lowerLen*lowerLen)/(2.*reach);
  vec3 elbow=base+axis*a+tangent*sqrt(max(.0,upperLen*upperLen-a*a));
  vec3 upper=aimSegment(p-base,oldElbow-base,elbow-base)+base;
  vec3 lower=aimSegment(p-oldElbow,oldHand-oldElbow,wrist-elbow)+elbow;
  float fore=1.-smoothstep(oldElbow.y-.053,oldElbow.y+.059,p.y);
  vec3 n1=aimSegment(n,oldElbow-base,elbow-base);
  vec3 n2=aimSegment(n,oldHand-oldElbow,wrist-elbow);
  vec3 outDir=clap?vec3(-s*(.34-.24*gap),.84,.52):vec3(-s*.91,.38,.031);
  vec3 inDir=vec3(s*mix(.21,.416,woman),-.93,.184);
  float fingers=(1.-smoothstep(oldHand.y-.017,oldHand.y+.031,p.y))*
     smoothstep(.8,.967,p.x/oldHand.x);
  lower=mix(lower,aimSegment(p-oldHand,inDir,outDir)+wrist,fingers);
  n2=mix(n2,aimSegment(n,inDir,outDir),fingers);
  lower=mix(lower,elbow+(p-oldElbow),_cloak.z);
  p=mix(upper,lower,fore);
  n=mix(n1,mix(n2,n,_cloak.z),fore);
}
void bendShoulder(inout vec3 p,inout vec3 n,float s,float influence,float amount,float woman) {
  if(influence<.001)return;
  float sex=woman;
  float seed=iChoice.x;
  vec3 shoulder=vec3(s*mix(.169,.137,sex)*uFit.x,mix(1.383,1.317,sex)*uFit.y,-.021);
  vec3 elbow=vec3(s*mix(.269,.219,sex)*uFit.x,mix(1.106,1.083,sex)*uFit.y,-.023);
  float curlMix=1.-smoothstep(elbow.y-.052,elbow.y+.087,p.y);
  float raise=amount;
  float shield=smoothstep(.28,.93,amount);
  bool rising=iChoice.w>.5;
  float flex=clamp((rising?.29:iArms.w)*(.41+raise*.775)+raise*.64,0.,1.261);
  if(s<0.&&sex>.5){
    raise*=.093;shield=0.;flex=0.;
  }
  float flutter=.014*sin(uClock*1.57+seed*29.+s);
  float side=s*((-.093+.042*iChoice.z)+flutter+.59*raise*((rising?.21:iArms.z)-.35));
  mat2 turn=pivot2(side);
  mat2 lift=pivot2(-min(1.077,raise)*(1.59+.661*shield-.123*sex)-flutter);
  mat2 crook=pivot2(-flex*(.886-.147*shield));
  mat2 crossArm=pivot2(s*(.434+shield*(1.22-.23*sex)));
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
  a.xz=crossArm*a.xz;b.xz=crossArm*b.xz;
  a.yz=crook*a.yz;b.yz=crook*b.yz;
  a=mix(p-elbow,a,curlMix)+elbow-shoulder;
  b=mix(n,b,curlMix);
  a.xy=turn*a.xy;b.xy=turn*b.xy;
  a.yz=lift*a.yz;b.yz=lift*b.yz;
  a+=shoulder;
  float weight=iKnees.y<0.?-iKnees.y:shield;
  if(!rising&&weight>.0001){
    vec3 target=p,targetNormal=n;
    gesture(target,targetNormal,s,woman,shoulder,elbow);
    a=mix(a,target,weight);
    b=mix(b,targetNormal,weight);
  }
  p=mix(p,a,influence);
  n=mix(n,b,influence);
}
void animateCast(out vec3 p,out vec3 n){
  p=position;n=normal;
  float woman=iChoice.y,seed=iChoice.x;
  float end=_cloak.y;
  float phase=uClock*(1.11+seed*.43)+seed*48.;
  float breeze=sin(phase)+.38*sin(phase*1.67+4.7*p.y);
  p.z-=end*(.008+.019*uWind*(1.1+.259*breeze));
  p.x+=.024*end*breeze*uWind;
  float arm=max(_cast.y,_cast.z);
  float hem=(1.-smoothstep(.15,.97,p.y))*smoothstep(.022,.29,p.y)*(1.-arm);
  p.x+=.026*breeze*uWind*hem;
  p.z-=.041*uWind*(1.+.251*breeze)*hem;
  // Follow the scanned pleats when the skirt is pushed to one side.
  float blade=sin(39.*p.x+7.*p.y+2.36*seed);
  p.z+=blade*.013*hem;
  n.x+=.20*cos(39.*p.x+7.*p.y+2.36*seed)*n.z*hem;
  float jet=smoothstep(1.76,3.78,uWind);
  p.x+=jet*hem*(seed-.5)*(.316+.178*breeze);
  p.y+=jet*hem*(.041+.053*seed);
  bendShoulder(p,n,-1.,_cast.y,iArms.y,woman);
  bendShoulder(p,n,1.,_cast.z,iArms.x,woman);
  float head=_cast.x*(1.-end*.81);
  vec3 neck=vec3(0.,mix(1.45,1.39,woman)*uFit.y,.013);
  mat2 pitch=pivot2(-iSpine.y*head);
  mat2 yaw=pivot2(iSpine.z*head*(1.-.83*end));
  p-=neck;
  p.yz=pitch*p.yz;n.yz=pitch*n.yz;
  p.xz=yaw*p.xz;n.xz=yaw*n.xz;
  p+=neck;
  float rising=iChoice.w;
  float shoulder=max(arm,smoothstep(.746,1.064-.121*rising,position.y));
  mat2 lean=pivot2(iSpine.x*shoulder);
  mat2 tilt=pivot2(iSpine.w*shoulder);
  p.y-=.888;
  p.yz=lean*p.yz;n.yz=lean*n.yz;
  p.xy=tilt*p.xy;n.xy=tilt*n.xy;
  p.y+=.888;

  // Bend the existing robe with shin, thigh and hip arcs. No instance
  // translation in height: keep the boot soles on the stone.
  float squat=min(mix(1.111,1.425,iChoice.w),iKnees.x);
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
    p.y-=end*(.052*squat+.071*max(.0,iSpine.x));
    p.z-=end*iSpine.x*.109;
  }
  n=normalize(n);
  vCloak=_cloak;
  vWoman=woman;
  vBrocade=position;
}
