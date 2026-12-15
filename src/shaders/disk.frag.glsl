varying vec3 vTint;
varying float vGlow;
#ifndef SPARK
  varying vec3 vStrip;
#endif
void main(){
  #ifdef SPARK
    vec2 p=gl_PointCoord-.5;
    float a=sat(1.-1.83*length(p));
  #else
    float s=vStrip.x,w=vStrip.y;
    float end=smoothstep(0.,.169,s)*(1.-smoothstep(.603,1.,s));
    float a=mix(1.131,.269,vStrip.z)*end*sd(w,.427)*(1.-w*w);
    a*=.266+1.049*sn(vec2(12.391*vTint.r+s*9.,3.176*vTint.g+w*.211));
  #endif
  gl_FragColor=vec4(vTint,vGlow*a*globeFade());
}
