uniform float uClock,uFleeting;
varying vec3 vP;
varying float vZ,vHue;
void main(){
  float fade=uFleeting*smoothstep(58.,291.,vZ);
  float t=uClock-120.;
  #ifdef CURTAIN
    vec3 p=vP;
    vec3 air=vec3(.174*t,p.y+.341*t,2.57);
    float g=f3(p*vec3(1.,1.8,1.)+air*.42);
    float h=f3(p*vec3(6.3,1.883,5.341)+g*2.4+air);
    float fine=ns(p*vec3(133.7,8.1,120.)+g*4.5+air+h*7.8);
    float fleck=sd(h-.55,.021)*(.332+fine*.738);
    float high=1.-smoothstep(.41,.97,vHue);
    float vapour=1.-smoothstep(.179,.351,vHue-.12*(g-.5));
    float wisp=smoothstep(.203,.746,.31*g+.669*h+.041*fine);
    vec3 tint=vec3(.007,.089,.16)*(.031+wisp);
    tint+=vec3(.029,.286,.508)*fleck*wisp;
    tint=mix(tint,vec3(.097,.144,.137)*(.36+.94*g),vapour*.76);
    float a=clamp(fade*high*(.69+wisp*.273+.53*vapour),0.,.91);
    gl_FragColor=vec4(a*tint,a);
  #elif defined(GRIT)
    float d=distance(gl_PointCoord,vec2(.5));
    float shape=1.-smoothstep(.006,.5,d);
    float a=(.116+.743*vHue*vHue)*(.286+.977*vP.z*vP.z);
    a*=smoothstep(.0,.123,vP.x)*smoothstep(.0,.13,1.-vP.x);
    vec3 hue=mix(vec3(.018,.7,1.634),vec3(1.51,1.11,.607),vP.z*vP.z*vP.z);
    gl_FragColor=vec4(hue,fade*2.21*a*shape);
  #else
    float v=vP.x,w=vP.y;
    vec2 uv=vec2(vP.z*13.+w*.514,v*10.93-t*1.14);
    float g=sn(uv);
    float thread=f2(uv*vec2(5.2,.89)+.77*g+.149*t);
    float a=(.096+1.067*pow(g,3.)+.681*sd(thread-.537,.024))*sd(w,.372);
    a*=smoothstep(.01,.261,v)*(1.-smoothstep(.782,1.,v));
    vec3 col=mix(vec3(.087,.873,1.68),vec3(.022,.22,.6),vHue);
    gl_FragColor=vec4(col,a*fade*.351*(1.-w*w));
  #endif
}
