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

// Only the travelling edge supplies this extra light. The existing broad
// bounce remains a low-frequency fill before and after the crossing.
uniform float uCliffGain;
float frontLight(vec3 world){
  if(uValleyFront.z*uCliffGain<=0.)return 0.;
  float h=abs(world.y-uValleyFront.w);
  if(world.y<=34.||h>=499.)return 0.;
  float r=length(world.xz);
  // Include the full range of bends before rejecting an unlit slope.
  if(abs(r-uValleyFront.x)>3.07*uValleyFront.y+.018*uValleyFront.x)return 0.;
  float x=(r-frontRadius(world.xz/max(.1,r)))/uValleyFront.y;
  // A sharp glint at x=0 with a short, softer falloff in the spray.
  // Measure both sides in shoulder widths, including on a seek.
  float pulse=exp(-abs(x)*(x>0.?1.39:1.084))*(1.-smoothstep(1.17,3.07,abs(x)));
  float height=smoothstep(34.,197.,world.y)*(1.-smoothstep(173.,499.,h));
  return pulse*height*uValleyFront.z*uCliffGain;
}
