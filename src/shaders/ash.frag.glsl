varying vec3 vCol;
varying float vLight,vCore;
void main(){
  vec2 point=2.*gl_PointCoord-1.;
  float r=dot(point,point);
  float fall=max(0.,1.-r);
  float haze=.22*fall*fall;
  float pin=exp(-12.*r)*vCore;
  gl_FragColor=vec4(vCol,vLight*(pin+haze));
}
