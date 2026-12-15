uniform float uClock;
varying vec3 vLocal,vLight;
varying float vWeight;
void main(){
  #ifdef STREAK
    float x=vLocal.y;
    float detail=sn(vLocal.xz*vec2(8.52,83.47)-uClock*.671);
    float wind=sd(x,.223)+.274*sd(x,.681);
    gl_FragColor=vec4(vLight,vWeight*wind*(.231+.86*detail)*(1.-x*x));
  #elif defined(CLOUD)
    float t=uClock-183.12;
    vec3 uv=vLocal;
    vec3 p=uv*vec3(3.97,3.37,3.97)+vec3(t*.22,-.751*t,0.);
    vec3 move=vec3(noise3(p),noise3(p*1.33+19.),noise3(p*.557-9.31))-.5;
    float h=f3(p+.714*move);
    float m=f3(p*2.79+h*.89+move*1.49-.36*t);
    float n=f3(p*7.7+vec3(.91*h,.71*m,1.64*h)+move*1.72);
    float fine=ns(p*35.81+n*4.11);
    float fold=.46*h+.34*m+.147*n+.061*fine;
    float mass=smoothstep(.163,.941,fold);
    float lace=sd(m-.57+.171*(n-.5),.012)+sd(h-.457+.23*(m-.5),.019);
    vec3 hue=mix(vec3(.011,.68,.557),vec3(.93,1.49,.401),smoothstep(.347,.915,n));
    float bright=smoothstep(.16,.84,vLight.x);
    vec3 base=mix(vec3(.008,.221,.089),vec3(.031,.241,.111),bright);
    base*=.238+1.74*mass;
    float threads=pow(sat((fold-.221)*2.131),2.)*lace;
    base+=hue*(.28*threads+.197*mass*mass);
    base+=hue*sd(fold-.542,.031)*m*mass*.186;
    gl_FragColor=vec4(base,vWeight*(.124+.51*mass));
  #else
    vec2 p=gl_PointCoord-.5;
    float a=sat(1.-4.*dot(p,p));
    gl_FragColor=vec4(vLight,(.483+.517*a)*a*vWeight);
  #endif
}
