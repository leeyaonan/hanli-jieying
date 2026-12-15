uniform float uClock,uOrbWake,uElement,uFaults;
varying vec3 vTint;
varying float vGlow;
varying vec3 vDelta;
#ifndef DUST
varying vec3 vStrip;
#endif
void main(){
  #ifdef DUST
    vec2 p=gl_PointCoord*2.-1.;
    float a=sat(1.-dot(p,p));
  #else
    vec2 p=vec2(vStrip.x*6.617-uClock*.864,89.*vStrip.z+vStrip.y*.643);
    float n=sn(p)+.381*sn(p*vec2(2.71,13.47))+.162*sn(p*vec2(10.371,51.1));
    float a=ribbon(vStrip.y,1.)*n*n;
    #ifdef BELT
      float grit=sn(p*vec2(79.47,115.21)+5.41*vec2(vStrip.y,n));
      a*=1.+uOrbWake*(.91*grit*grit-.391);
      float glints=smoothstep(.16,.491,uFaults)*(1.-step(.5,uElement));
      a*=1.+glints*(2.91*grit*grit-.617);
    #endif
  #endif
  gl_FragColor=vec4(vTint,a*vGlow*smoothstep(1.012,1.41,length(vDelta)));
}
