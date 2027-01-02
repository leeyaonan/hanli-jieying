varying vec2 shimmer;
void main(){
  vec2 p=gl_PointCoord-.5;
  float k=smoothstep(.0,.42,.5-length(p));
  float l=pow(max(0.,1.-abs(p.x*p.y)*36.),3.);
  gl_FragColor=vec4(mix(vec3(1.49,.891,1.51),vec3(1.91,1.26,.78),shimmer.y),shimmer.x*k*(l+.31));
}
