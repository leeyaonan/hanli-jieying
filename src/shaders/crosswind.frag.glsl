uniform float uClock;
varying vec3 vP,vLight;
varying float vStrength;
void main(){
  float t=uClock-138.5;
  vec2 d=vec2(vP.x*5.41-t*1.731+vP.z*71.,vP.y*1.25);
  float n=sn(d);
  float m=sn(d*vec2(2.68,12.43)+n*.926);
  float veil=(.139+.41*m*m+.481*sd(m-.42,.037)+.854*n*n);
  float edge=sd(vP.y,.331)*(1.-vP.y*vP.y);
  float h=smoothstep(.019,.27,vP.x)*(1.-smoothstep(.45,1.,vP.x));
  #ifndef IMPULSE
    veil*=.316+.94*sd(m-.41,.081)+.541*n+.412*m;
    h=smoothstep(.012,.23,vP.x)*(1.-smoothstep(.592,1.,vP.x));
  #endif
  gl_FragColor=vec4(vLight,vStrength*veil*edge*h);
}
