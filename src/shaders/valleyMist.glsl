uniform float uGoldenValley,uClock;
varying vec3 vWorld;
void main(){
  vec3 p=vWorld;
  float t=uClock-187.;
  float r=length(p.xz)/1661.;
  float fade=uGoldenValley*(1.-smoothstep(.571,.998,r))*smoothstep(76.,614.,distance(cameraPosition,p));
  fade*=1.-smoothstep(188.67,189.62,uClock);
  if(fade<.001)discard;
  vec3 ray=normalize(p-cameraPosition);
  float sweep=abs(dot(ray,normalize(cross(dFdx(p),dFdy(p)))));
  fade*=smoothstep(.021,.47,sweep)*(.094+.906*smoothstep(.032,.286,abs(ray.y)));
  vec2 q=p.xz*.00373;
  vec2 n=n3(q-.181*t).xy-.5;
  float low=f2(q+.536*n-.214*t);
  float high=f2(q*4.1+.7*n+1.83*low-.274*t);
  float mist=low*.793+high*.51;
  float heart=sd(r,.411);
  float thick=smoothstep(.21,.92,mist);
  float window=smoothstep(.571,.834,mist+.141*heart);
  vec3 shadow=vec3(.047,.043,.036);
  vec3 colour=vec3(.714,.431,.133)*(.186+.69*window);
  colour+=vec3(1.36,.891,.239)*heart*(.368+.861*window);
  colour=mix(shadow,colour,.411+.381*thick);
  gl_FragColor=vec4(colour,(.313+.578*thick)*fade);
}
