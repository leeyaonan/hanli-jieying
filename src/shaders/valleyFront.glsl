// A single travelling front in valley XZ. x = radius, y = shoulder width,
// z = envelope, w = crest height. Never evaluate it in camera or noise space.
uniform vec4 uValleyFront;
float frontRadius(vec2 direction){
  float large=dot(direction,vec2(7.1,4.3));
  float bend=dot(direction,vec2(-11.3,9.7));
  float r=uValleyFront.x;
  return r*(1.+.012*sin(large-.0016*r)+.006*cos(bend+.0028*r));
}
float frontDistance(vec2 xz){
  float radius=length(xz);
  return radius-frontRadius(xz/max(.1,radius));
}

// A crest displaces the bank outwards and up. The lee loses density for
// less than four shoulder widths. The tails reach zero before culling.
uniform float uWakeGain;
vec2 frontWake(vec3 world){
  float r=length(world.xz),w=uValleyFront.y,d=r-uValleyFront.x;
  float lift=uValleyFront.z*uWakeGain;
  if(lift<=0.||d>2.6*w||d< -4.8*w)return vec2(0.);
  float x=(r-frontRadius(world.xz/max(.1,r)))/w;
  float z=abs(world.y-uValleyFront.w);
  float bank=1.-smoothstep(.06,1.43,abs(x-.29));
  float hollow=smoothstep(-3.93,-1.41,x)*(1.-smoothstep(-1.26,-.19,x));
  return vec2(bank,hollow)*lift*(1.-smoothstep(159.,403.,z));
}

// x: wet glint on the lip. y: diffuse light from the trailing mist.
// Both use the same world-space radius, envelope and height limits.
uniform float uCliffGain;
vec2 frontReflections(vec3 world,bool rock){
  if(uValleyFront.z*uCliffGain<=0.)return vec2(0.);
  float h=abs(world.y-uValleyFront.w);
  if(world.y<=34.||h>=499.)return vec2(0.);
  float r=length(world.xz);
  float d=r-uValleyFront.x,w=uValleyFront.y,bend=.018*uValleyFront.x;
  const float reach=8.8;
  if(d>3.07*w+bend||d< -(rock?reach:3.07)*w-bend)return vec2(0.);
  float x=(r-frontRadius(world.xz/max(.1,r)))/w;
  float pulse=exp(-abs(x)*(x>0.?1.39:1.084))*(1.-smoothstep(1.17,3.07,abs(x)));
  float height=smoothstep(34.,197.,world.y)*(1.-smoothstep(173.,499.,h));
  if(!rock)return vec2(pulse*height*uValleyFront.z*uCliffGain,0.);
  float gain=height*uValleyFront.z*uCliffGain;
  float glint=1.-smoothstep(.05,.43,abs(x));
  float wet=pulse*(1.-.56*smoothstep(0.,.74,-x));
  float fill=(1.-pulse)*step(x,0.)*(1.-smoothstep(0.,reach,-x));
  return vec2(wet*(1.+.21*glint),fill)*gain;
}
float frontLight(vec3 world){
  return frontReflections(world,false).x;
}
