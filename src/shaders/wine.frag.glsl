uniform sampler2D uBehind;
uniform vec2 uPx;
uniform vec3 uSunVec;
varying vec3 vNormal,vSight,vTangent;
varying vec2 vFlow;
varying float vSize;
float lobe(float d,float power){return pow(clamp(d,0.,1.),power);}
void main(){
  if(vSize<.00013)discard;
  vec3 n=normalize(vNormal),eye=normalize(vSight),axis=normalize(vTangent);
  vec3 sun=mat3(viewMatrix)*uSunVec;
  // Account for the eye looking down the jet. A grazing reflection should
  // not paint the full width pure sky. Keep broken strips of amber and silver.
  vec3 side=normalize(cross(eye,axis)+vec3(.00001));
  float u=dot(side,n),s=vFlow.x;
  float facing=sqrt(max(0.,1.-u*u));
  float wave=sin(vFlow.y*6.41+3.*u+1.92*cos(12.8*s+2.*u));
  float twirl=dot(axis,n);
  float band=sin(8.14*u+1.17*wave+6.89*twirl);
  float edge=smoothstep(.78,.994,abs(u));
  vec3 refl=reflect(-eye,n);
  vec3 ray=refract(-eye,n,1./1.348);
  vec2 uv=gl_FragCoord.xy*uPx;
  vec2 shift=(ray+eye).xy*(.123+.039*wave)+side.xy*(.073*u+.027*band);
  vec2 m=1.5*uPx;
  vec3 background=texture2D(uBehind,clamp(uv+shift,m,1.-m)).rgb;
  vec3 colour=background/(1.+.975*background);
  float dark=smoothstep(-.47,.74,band);
  vec3 gold=vec3(1.,.752,.382);
  vec3 blue=vec3(.442,.69,.894);
  float line=exp(-pow(abs(u-.37+.117*wave+twirl)*22.,2.));
  float streak=lobe(dot(refl,sun),57.)*1.58;
  float bend=lobe(dot(-ray,sun),26.);
  vec3 tint=mix(vec3(.256,.145,.073),vec3(1.,.827,.521),.14+.86*dark);
  float shine=mix(.013,.392,edge);
  vec3 body=colour*tint+.046*gold+blue*(shine+.122*facing);
  body+=vec3(1.28,1.19,1.1)*line*(.69+.44*wave);
  body+=gold*(.46*streak+.495*bend*dark+.37*lobe(band,9.));
  body+=vec3(1.19,1.33,1.67)*(lobe(abs(u),8.)*.58+.45*lobe(-band,29.)*edge);
  gl_FragColor=vec4(body,smoothstep(.00012,.00064,vSize)*(.901+.089*edge));
}
