uniform float uClock,uDomeRise,uDomeLift,uDomeSpan,uGreenCore,uDome,uGreenScatter,uAfterLift;
uniform vec2 uCss;
varying vec3 vP,vHue;
varying float vPower;
#if !defined(JET) && !defined(SHARDS)
attribute vec4 aRand,aVary;
#endif
const float TAU=6.283185;
float t;
vec3 burst(float s,vec4 seed,vec4 g){
  float axial=TAU*seed.x;
  float flow=seed.w*93.+.17*t;
  float a=axial+.031*t;
  vec2 flicker=n3(vec2(17.*s-1.69*t+g.x,flow)).rg-.5;
  float k=sn(vec2(11.*s-t*1.789,g.z*191.+.361*t))-.5;
  float n=sn(vec2(3.61*s-.66*t+seed.z,seed.x*97.18))-.5;
  #ifdef PLUME
    float r=(16.+536.*g.y*g.y)*(1.384-.749*s);
    r*=1.+.611*smoothstep(4.71,5.14,t);
    float alpha=s*6.17+.827*t+seed.z;
    a+=alpha*.46+.741*n+.198*flicker.y;
    r*=1.+.114*flicker.x+.473*k+.291*n;
    float y=28.+3487.*s;
  #else
    // Consistent longitude from the foot of the shell to the lifted crest.
    float angle=1.557*sat((s-.46)/.54);
    float y=32.+uDomeRise*sin(angle)+uDomeLift*sat(s/.46);
    a+=.27*s+.071*n+.017*k;
    float r=uDomeSpan*cos(angle)*(.968+.072*g.y+.006*flicker.x+.026*n);
  #endif
  return vec3(sin(a)*r,y,cos(a)*r);
}
void main(){
  t=uClock-178.6;
  #ifdef JET
    vec3 side=normalize(vec3(cameraPosition.z,.0,-cameraPosition.x)+.001);
    float span=uv.x*2.-1.;
    // Keep the original near shell, then continue the inner jet to the
    // high cloud deck. All noise and flow phases still use metres.
    float h=uv.y+7.08*max(0.,uv.y-.5);
    float disperse=smoothstep(4.71,5.32,t);
    vec3 p=vec3(.0,3781.*h,0.)+side*span*(521.+164.*min(h,1.))*(1.+disperse*.816);
    vP=vec3(span,h,p.y);
    vPower=uGreenCore;
    vHue=vec3(.748,1.736,.821);
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  #elif defined(SHARDS)
    vec3 q=position;
    vec3 d=fract(q*vec3(134.31,741.37,1097.51));
    float u=fract(q.y+t*(.023+.047*d.z));

    float v=1.56*u;
    float a=q.x*TAU+t*(.047+.031*d.y)+.23*u;
    float r=cos(v)*uDomeSpan;
    r*=.986+.054*q.z+.046*(sn(vec2(5.74*a,u*17.))-.5);
    float h=32.+uDomeRise*sin(v);
    float plunge=smoothstep(4.847,5.92,t);
    float stream=1.-smoothstep(.546,1.,u);
    float loft=uDomeLift*(1.-stream*(.49+.416*d.y));
    float draw=smoothstep(4.617,4.844,t);
    h+=mix(loft,uAfterLift*sat(u*1.41),draw);
    h-=(.174+.141*n3(vec2(q.x*31.,t)).r)*loft*pow(stream,1.13);
    h=mix(h,178.+1693.*u*u,plunge);
    r=mix(r,(.071+1.126*q.z)*uDomeSpan,plunge);
    vec3 p=vec3(sin(a)*r,h,cos(a)*r);
    float deviation=.177+smoothstep(4.17,6.2,t);
    p+=(d-.5)*(.013+.27*deviation)*uDomeSpan;
    vec4 view=viewMatrix*vec4(p,1.);
    float lit=pow(fract(q.y*2027.63),3.);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*(.21+lit*.77)/max(1.,-view.z),1.,5.7);
    gl_Position=projectionMatrix*view;
    vPower=uGreenScatter*(.193+.81*lit)*smoothstep(21.,145.,-view.z)*(.64+.311*sin(a*2.+t*5.89+q.y));
    vP=d;
    vPower*=1.-.714*smoothstep(5.21,5.745,t);
    vHue=mix(vec3(.074,1.483,.691),vec3(1.766,1.564,.239),q.z);
  #else
    float s=position.x,w=position.y;
    vec3 p=burst(s,aRand,aVary);
    vec3 tangent=normalize(burst(s+.01,aRand,aVary)-p+.0001);
    vec3 eye=cameraPosition-p;
    vec3 side=cross(tangent,normalize(eye));
    float broad=step(.271,aRand.y);
    #ifdef PLUME
      float width=mix(1.37+5.*aVary.z,48.+179.*aVary.z,broad);
      vPower=uGreenCore*mix(.587,.164,broad)*(.871-.417*smoothstep(4.53,5.37,t))*(.513+.446*sin(aRand.y*61.+t*.36));
      vPower*=mix(.937,.526,smoothstep(4.64,5.34,t));
      vPower*=1.-smoothstep(.36*uDomeRise,.86*uDomeRise,p.y-uDomeLift);
      vHue=mix(vec3(.004,.822,.561),vec3(.93,1.117,.363),aRand.z);
    #else
      float width=mix(.631+1.16*aVary.z,7.41+19.*aVary.z,broad);
      vPower=uDome*mix(.546,.146,broad)*(.421+.394*sin(aRand.y*51.+t*1.82));
      vPower*=1.-smoothstep(182.985,183.253,uClock);
      vPower*=mix(.981,.513,smoothstep(179.,180.416,uClock));
      vHue=mix(vec3(.021,.811,.574),vec3(1.317,.941,.117),smoothstep(.38,.671,aRand.z));
    #endif
    float k=length(side);
    vPower*=smoothstep(29.,246.,length(eye))*smoothstep(.041,.427,k);
    vP=vec3(s,w,aRand.z);
    p+=side/max(.136,k)*width*w;
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  #endif
}
