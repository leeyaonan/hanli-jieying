varying vec2 vUv;
varying vec3 vWakeDelta,vWakeEye;
uniform vec4 uAvoid;
varying vec4 vSwirl;
uniform float uWeather,uClock;
void main(){
  vec2 uv=vUv;
  float phase=uv.x*7.-uClock*1.41;
  float coil=sn(vec2(phase,vSwirl.x*37.34+uv.y*1.67));
  float strip=pow(max(0.,1.-2.*abs(uv.y-.5)),2.15);
  // Extremely thin triangles can interpolate uv.x slightly above 1 at the tip.
  float opacity=strip*smoothstep(.0,.15,uv.x)*pow(max(0.,1.-uv.x),1.29);
  // A broad strip may have both edges outside the protected region while
  // crossing it in the middle. Suppress those fragments before additive blending.
  opacity*=smoothstep(.54,.86,length(vWakeEye));
  if(uAvoid.w>0.){
    vec3 d=vWakeDelta;
    d.y-=clamp(d.y,0.,1.74);
    opacity*=smoothstep(.62,.83,length(d));
  }
  vec3 hue=mix(vec3(1.83,.165,.306),vec3(.613,.227,1.136),smoothstep(.41,1.21,vSwirl.x+.34*uv.x+.42*vSwirl.w));
  hue=mix(hue,vec3(1.58,.663,.241),.84*step(.75,vSwirl.x)*(1.-vSwirl.w));
  hue+=vSwirl.y*vec3(.21,.16,.176);
  gl_FragColor=vec4(hue,opacity*(.153+.77*coil)*vSwirl.z*(1.-uWeather*.46)*(.57+.78*vSwirl.y));
}
