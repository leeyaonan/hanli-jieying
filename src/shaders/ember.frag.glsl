uniform float uClock,uDustShift;
varying vec3 vDust,vGlow;
varying float vIntensity;
mat2 roll(float a){
  float c=cos(a),s=sin(a);return mat2(c,s,-s,c);
}
void main(){
  float t=uClock-170.;
  #ifdef DUST_CLOUD
    vec2 q=vDust.xy;
    #ifdef SIDE
      q*=vec2(1.083,1.207);
      t+=41.;
    #endif
    float radial=length(q*vec2(1.,.86));
    float edge=1.-smoothstep(.36,.977,radial);
    if(edge<.002)discard;
    float z=.131*sin(q.x*11.+t*.33);
    vec2 p=vec2(q.x*4.3,q.y*3.81+z);
    p*=1.87-.81*uDustShift;
    p=roll(.563*exp(-1.116*radial)+.163*t)*p;
    vec2 u=p-vec2(.11*t,0.);
    vec2 w=n3(u+vec2(t*.191,.07)).xy-.5;
    vec2 v=n3(u*2.148-w+.097*t).xy-.5;
    vec2 h=n3(u*4.37+.894*w+v+.13*t).xy-.5;
    vec2 curl=u+.737*w+.24*v+.151*h;
    float low=f2(curl+1.701*w);
    float mid=f2(curl*3.79+low*2.141+.81*v);
    float high=f2(curl*13.471+.791*low+mid*1.6);
    float fine=sn(138.*curl+9.*h);
    float field=.367*low+.436*mid+.211*high+.093*fine;
    float hot=pow(sat((field-.296)*1.629),3.);
    float ribbonG=sd(low+.114*mid-.667,.049)+.563*sd(mid+.121*high-.619,.044);
    float green=smoothstep(.274,.916,v.y+.436*field);
    float mass=smoothstep(.281,.742,field);
    vec3 tone=mix(vec3(.876,.44,.124),vec3(.18,.617,.046),green);
    tone=mix(tone,vec3(.323,.12,.419),smoothstep(.294,.646,h.y*.49+w.x*.76));
    float base=.086+.191*mass+.411*hot;
    float bright=hot*(.527+2.3*ribbonG)*(.361+.676*fine);
    float core=sd(q.y+z*.52,.167)*sd(q.x,.517);
    vec3 col=tone*(.48*base+.583*bright+.317*core*(.296+mid+ribbonG));
    col+=vec3(.984,.647,.312)*pow(sat(ribbonG*hot*2.174),2.);
    float spark=smoothstep(169.67,171.57,uClock)*(1.-smoothstep(173.6,174.62,uClock));
    vec2 flow=vec2(q.x*2.71,q.y*6.1+.24*sin(2.37*q.x+.1*t));
    float vorticity=f2(flow*2.3+.591*w+.271*v-.19*t);
    float stroke=f2(flow*4.3+.817*v+.13*h+3.16*vorticity+.641*mid);
    float strands=sd(stroke-.573,.017)+.473*sd(vorticity-.48,.031);
    float strip=pow(sat(.9*high+.357*fine+.857*stroke-.431),3.);
    float throat=sd(q.x-.067-.27*q.y,.516)*sd(q.y+.039-.117*sin(q.x*3.3),.157);
    float reed=smoothstep(.13,.68,abs(q.y-.271*q.x))+.136;
    vec3 jade=mix(vec3(.027,.591,.161),vec3(1.28,1.391,.036),smoothstep(.346,.891,low));
    vec3 yellow=mix(vec3(1.641,.891,.127),vec3(.731,.343,.046),vorticity);
    vec3 flare=(jade*reed*.37+yellow*throat)*(.097+1.71*strip)*strands;
    col=col*(1.-spark*(.317+.227*mid))+.826*flare*spark;
    float opacity=clamp(.226+.531*mass,.0,.91);
    gl_FragColor=vec4(col,opacity)*edge*vIntensity*smoothstep(.07,.18,vGlow.x);
  #elif defined(RISER)
    float s=vDust.x,w=vDust.y;
    vec2 u=vec2(7.3*s-.45*t,vDust.z*183.+w*1.073);
    float n=sn(u)+.21*sn(u*vec2(2.76,11.73)+t);
    float a=sd(w+.47*(n-.57),.243)*(.003+1.93*n*n)*(1.-w*w);
    gl_FragColor=vec4(vGlow,vIntensity*a*sin(3.14159*s));
  #else
    vec2 q=gl_PointCoord*2.-1.;
    float d=dot(q,q);
    float a=sat(1.-d);
    gl_FragColor=vec4(vGlow,vIntensity*(a*.23+a*a*.77));
  #endif
}
