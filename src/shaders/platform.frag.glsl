uniform float uClock,uPointGlow;
varying vec3 vP,vHue;
varying float vPower;
#ifdef MIST
varying vec2 vCloud;
#endif
void main(){
  #ifdef MIST
    float radius=dot(vCloud,vCloud);
    if(radius>=1.||vP.y<.007)discard;
    float t=uClock*.41;
    vec3 uv=vP*vec3(.73,1.241,.569)+vec3(-t*.12,t,-t*3.14);
    float n=noise3(uv);
    float g=noise3(uv*vec3(2.41,1.39,1.79)+n);
    float billow=smoothstep(.21,.79,.76*n+.33*g);
    float fade=(1.-radius)*(1.-radius)*smoothstep(.011,.42,vP.y);
    float a=(.159+1.19*billow)*fade;
    gl_FragColor=vec4(vHue*(.31+.33*g+.31*uPointGlow),min(.69,a*vPower));
  #elif defined(CINDER)
    float k=sd(vP.y,.376)*(1.-vP.y*vP.y)*sin(vP.x*3.14159);
    gl_FragColor=vec4(vHue,k*vPower);
  #else
    float k=1.-smoothstep(.02,.493,distance(gl_PointCoord,vec2(.5)));
    gl_FragColor=vec4(vHue,k*vPower);
  #endif
}
