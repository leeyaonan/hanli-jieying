uniform vec4 uAvoid;
float clearance(vec3 p){
  if (uAvoid.w<=0.)return 1.;
  vec3 d=(p-uAvoid.xyz)*uAvoid.w;
  d.y-=clamp(d.y,0.,1.74);
  return smoothstep(.39,.79,length(d));
}
uniform vec2 uCss;
uniform float uGlow;
varying vec2 shimmer;
void main(){
  float id=float(gl_VertexID);
  float a=hash(id*2.24+51.),b=hash(id*3.71+41.),c=hash(id*.331+8.);
  float t=fract(uClock*(.426+.45*b)+c);
  float rear=step(.58,a);
  float hand=sign(b-.5);
  vec3 p=carpetAt(vec2(mix(.5+hand*.487,c,rear),mix(.88-.72*c,.035,rear)));
  p.z-=t*(2.7+uWake*(2.41+6.1*a)+1.45*uGust);
  p.x+=hand*(.097+.67*t)*(.85+cos(b*31.+t*3.2))*(1.-.71*rear);
  p.y+=t*(a-.45)*(2.43+1.5*uGust)+.147*cos(7.23*t+a*12.);
  vec4 eye=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  gl_PointSize=clamp((.007+.016*c)*uCss.y/max(.36,-eye.z),1.,5.);
  float k=pow(.5+.5*sin(4.73*uClock+41.2*b),3.)*(1.-t)*smoothstep(.0,.11,t)*(.31+uWake+.54*uGlow);
  shimmer=vec2(k*clearance(p)*smoothstep(.54,2.36,length(eye.xyz)),b);
}
