uniform float uClock,uWind,uGold,uHiss,uHush,uDebris,uPointGlow;
uniform vec2 uCss;
uniform vec3 uHall,uFlashColor;
varying vec3 vP,vHue;
varying float vPower;
#ifdef CINDER
attribute vec4 aRand,aVary;
#endif
#ifdef MIST
attribute vec4 aVent;
varying vec2 vCloud;
#endif
void main(){
  float t=uClock-138.45;
  #ifdef MIST
    // Seeded billows advect toward the pool. Each remains grounded in
    // world space as the player looks down, walks through or scrubs.
    float q=fract(aVent.z+t*(.197+.224*aVent.w)+.164*uWind);
    float spin=aVent.w*41.4+q*.972;
    float high=step(.489,fract(417.316*aVent.x));
    float a=1.3+.613*uWind+2.21*aVent.y;
    float h=a*(.281+.412*aVent.z+.473*high);
    float x=(aVent.x-.5)*32.5+sin(spin)*2.1;
    float z=-3.7+q*(15.13+4.39*aVent.w);
    float y=.091+aVent.w*(.41+high*1.711)+q*q*.751;
    vec3 center=uHall+vec3(x,y,z);
    vec3 basis=vec3(position.x*a,position.y*h,0.)*mat3(viewMatrix);
    vec3 p=center+basis;
    vCloud=position.xy*2.;
    vP=p-uHall;
    vec3 light=mix(vec3(.074,.151,.144),uFlashColor,.19+.26*aVent.z);
    light=mix(light,vec3(.483,.279,.102),uGold);
    vHue=light;
    vPower=uHush*(.139+.361*aVent.y)*smoothstep(.016,.31,q)*(1.-smoothstep(.524,.995,q));
    vPower*=smoothstep(.32,2.816,distance(center,cameraPosition));
  #else
    #ifdef CINDER
      vec3 seed=aRand.xyz;
    #else
      vec3 seed=position;
    #endif
    float id=fract(seed.x*541.14);
    float f=fract(seed.z*1019.6);
    float a=fract(seed.y*491.1);
    float glow=pow(a,.481);
    #ifdef ASH
      float s=fract(seed.x+t*(.154+.271*f));
      vec3 p=uHall+vec3(231.*(seed.y-.5),132.*seed.z-18.-s*42.,s*191.-184.);
      vec3 col=mix(vec3(.24,.64,1.3),vec3(1.768,1.24,.716),f);
      float power=uDebris*(.117+.85*glow);
      float size=.031+.114*id*id;
    #elif defined(FLAKE)
      float s=fract(seed.x+t*(.356+.783*f));
      vec3 p=uHall+vec3(24.*(seed.y-.5),8.*seed.z+s*(id-1.)*4.,s*26.-12.);
      p.x+=s*2.*(f-.61);
      vec3 col=mix(vec3(.169,1.473,.671),vec3(1.1,1.176,1.37),a);
      col=mix(col,vec3(1.316,.936,.416),uGold);
      float power=(uHiss+.61*uHush)*(.34+glow);
      float size=.0018+.024*id*id;
    #else
      float s=fract(seed.x+t*(.983+.483*f));
      vec3 p=uHall+vec3(17.1*(seed.y-.5),12.39*seed.z-1.,24.*s-13.);
      p.x+=.617*(f-.5)*s;
      vec3 velocity=vec3(.171*(f-.5),-.143-.59*id,1.);
      vec3 side=normalize(cross(velocity,cameraPosition-p)+.00001);
      p+=velocity*(.098+.485*aVary.x)*(position.x-.5)+side*position.y*(.005+.033*id);
      vec3 col=mix(vec3(1.6,1.036,.097),vec3(.173,.864,1.36),a);
      float power=uDebris*(1.31+glow);
      float size=1.;
      vP=vec3(position.x,position.y,f);
    #endif
    vHue=col;
    vPower=power*smoothstep(.03,.291,s)*(1.-smoothstep(.694,1.,s));
  #endif
  vec4 eye=viewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*eye;
  #ifndef MIST
    vPower*=smoothstep(.318,1.638,-eye.z);
    #ifndef CINDER
      vP=vec3(seed.z,seed.y,a);
      gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*size/max(.1,-eye.z),1.,6.);
    #endif
  #else
    vPower*=smoothstep(.21,1.681,-eye.z);
  #endif
}
