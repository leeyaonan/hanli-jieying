uniform float uClock,uBurstHue;
varying vec3 vUV,vLight;
varying float vLit;
void main(){
  #ifdef SPRAY
    vec2 q=gl_PointCoord-.5;
    float alpha=sat(1.-4.*dot(q,q));
    alpha*=alpha;
  #else
    float u=vUV.x,w=vUV.y;
    float t=(uClock-157.56);
    float taper=smoothstep(.0,.134,u)*(1.-smoothstep(.431,.984,u));
    #ifdef RAY
      float alpha=sd(w,.423)*taper*(1.-w*w);
    #else
      vec2 p=vec2(7.24*u-.591*t,vUV.z*536.+.851*w);
      vec2 r=n3(p*vec2(.89,1.23)-t*.25).xy-.5;
      float a=sn(p+1.33*r);
      float b=sn(p*vec2(2.73,6.41)+r*2.116+.61*a);
      float c=sn(p*vec2(8.31,21.71)+b+.316*r);
      float edge=sd(.64*a+.27*b+.14*c-.537,.031);
      float hot=.173*a+.524*a*a+.754*b*b+.183*c+.919*edge;
      float ash=sn(p*vec2(33.2,61.21)+r*9.+c*3.71);
      float veil=sn(p*vec2(.317,1.784)+.31*a+.931*r);
      float grit=mix(.24+ash*ash*2.39,1.,uBurstHue);
      float alpha=hot*hot*sd(w+.67*r.x,.371)*(1.-w*w)*taper;
      alpha*=grit*(.514+.974*veil);
    #endif
  #endif
  gl_FragColor=vec4(vLight,alpha*vLit);
}
