varying vec2 vUv;
// Sixteen analytical billows. Integrate the density and direct-light optical
// thickness through each shape once when constructing the procedural texture.
float density(vec3 p,vec3 off) {
  float edge=dot(p,p*vec3(.94,1.07,1.));
  float field=f3(p*2.43+off);
  field+=.29*(f3(p*6.92+off+7.2)-.5);
  float falloff=.522-edge+1.62*(field-.5);
  return smoothstep(-.14,.29,falloff)*(.34+.98*field);
}
void main() {
  vec2 xy=vUv*4.;
  float id=dot(floor(xy),vec2(1.,4.));
  vec3 off=vec3(32.25*id+43.6,id*12.7+29.5,id*52.65);
  vec2 q=(fract(xy)-.5)*2.54;
  vec4 col=vec4(0.);
  vec3 sun=normalize(vec3(.55,.78,-.35));
  for(int i=0;i<20;i++) {
    vec3 p=vec3(q,1.12-.112*float(i));
    float d=density(p,off);
    if(d<.001) continue;
    float direct=exp(-2.1*density(p+sun*.20,off)-1.52*density(p+sun*.42,off));
    float height=clamp(p.y*.59+.43,0.,1.);
    float a=1.-exp(-d*.39);
    col.rgb+=vec3(.6*direct+.4*height,direct,height)*a*(1.-col.a);
    col.a+=a*(1.-col.a);
    if(col.a>.992)break;
  }
  col.rgb/=max(.001,col.a);
  col.a*=1.-smoothstep(.91,1.22,length(q));
  gl_FragColor=col;
}
