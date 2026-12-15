uniform float uClock,uAxis,uOutwash;
attribute vec4 aRand,aVary;
varying vec4 vBand;
varying vec3 vHue;

// Flows branching over the lip of the central ridge (S032–034).
// Moving wrinkles ride a more slowly shifting family of curved paths.
vec3 route(float t,vec4 r,vec4 b){
  float seed=floor(18.*r.x);
  float timer=uClock-83.;
  float w=hash(seed*61.74+.434);
  float sway=timer*.612+t*8.+34.*w;
  float angle=seed*.349066+.327*sin(5.1*t+sway*.27)+.146*(r.z-.5);
  vec2 base=vec2(sin(angle),cos(angle));
  vec2 normal=vec2(-base.y,base.x);
  float size=308.+476.*hash(seed*3.+1.);
  float outward=1.-exp(-9.564*t);
  float span=t*size;
  float ch=timer*.784+.58*w;
  vec2 v=vec2(7.73*seed+t*3.98-ch,.543*timer+r.w*.158);
  vec3 knot=n3(v)-.5;
  knot+=.428*(n3(v*2.693+ch)-.5)+.183*(n3(v*5.72-.456*ch)-.5);
  float drop=step(.592,w);
  float lane=mix(.134+1.013*w,-.543-.774*(w-.517),drop);
  float margin=smoothstep(-.04,.73,t);
  vec2 xz=base*(span+11.+(33.+71.*margin)*knot.x);
  xz+=normal*((18.+119.*margin)*(knot.y+.394*(r.y-.5))+.16*(r.z-.5)*span);
  float up=outward*(35.+32.*r.z-96.*t+23.*sin(sway));
  float y=mix(247.,uAxis,.37)+up+lane*span*pow(t,.463);
  y+=(52.+97.*margin)*knot.z+(r.y-.5)*(21.+86.*t);
  return vec3(xz.x,y,xz.y);
}
void main(){
  vec4 r=aRand,b=aVary;
  float t=position.x;
  vec3 p=route(t,r,b);
  float w=position.y;
  vec3 view=cameraPosition-p;
  float d=length(view);
  float wide=step(.324,b.w);
  float gap=mix(.017,.063,wide);
  vec3 a=route(max(0.,t-gap),r,b);
  vec3 l=route(min(1.,t+gap),r,b);
  vec3 direction=normalize(l-a);
  vec3 axis=cross(normalize(view),direction);
  float side=length(axis);
  axis/=max(.001,side);
  float breadth=mix(3.+7.7*r.w,65.+161.*b.z,wide);
  breadth*=.19+1.127*pow(t,.735);
  float wing=sin(7.*t+b.y*41.+.79*uClock);
  vec3 section=normalize(axis+.618*wing*cross(direction,axis));
  float grazing=smoothstep(.074,.443,side);
  p+=section*(w*grazing*min(.21*d,breadth));
  float light=uOutwash*mix(.487,.079,wide)*grazing*mix(.54,1.113,r.z);
  light*=smoothstep(34.,190.,d)*smoothstep(.019,.276,t)*(1.-smoothstep(.46,.973,t));
  vBand=vec4(t,w,r.y,light);
  vHue=mix(vec3(.008,.76,.214),vec3(.016,.629,.821),b.y);
  vHue=mix(vHue,vec3(.187,.893,.474),.341*step(.862,r.w));
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
