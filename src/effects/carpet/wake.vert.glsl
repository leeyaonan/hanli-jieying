uniform vec4 uAvoid;
float clearance(vec3 p){
  if (uAvoid.w<=0.)return 1.;
  vec3 d=(p-uAvoid.xyz)*uAvoid.w;
  d.y-=clamp(d.y,0.,1.74);
  return smoothstep(.39,.79,length(d));
}
uniform float uGlow,uTrailPower;
varying vec2 vUv;
varying vec3 vWakeDelta,vWakeEye;
varying vec4 vSwirl;
uniform vec3 uAfter;
float randomWave(float k){return fract(sin(k*15.37)*416.132);}
void main(){
  float id=float(gl_InstanceID)+1.;
  float seed=randomWave(id);
  float a=6.283185*seed;
  float hand=mod(id,2.)<.5?1.:-1.;
  float f=uv.x;
  float rear=step(16.5,id);
  float core=step(.56,randomWave(id+21.));
  float start=mix(.98-.39*seed,.115+.095*seed,rear);
  float follow=mix(.674,.164,rear);
  float v=start*(1.-min(f/follow,1.));
  float x=.5+hand*mix(.49,.083+.392*seed,rear);
  vec3 p=carpetAt(vec2(x,v));
  float loose=max(0.,(f-follow)/(1.-follow));
  float dist=loose*(1.9+uWake*(4.1+seed*7.2)+2.1*uGust);
  float lag=smoothstep(0.,4.7,dist);
  float ph=uClock*(2.18+.31*seed)-f*(7.8+3.17*seed)+a;
  float wave=sin(ph)+.37*cos(1.66*ph+id);
  float side=cos(ph*.77+id)+.35*sin(ph*1.71+a);
  p.z-=dist;
  p.xy+=uAfter.xy*dist*.026;
  p.x+=hand*(.203+.221*side)*smoothstep(.0,.25,f)*(1.-lag)*(1.-rear)
     +lag*(1.13*side+.24*sin(a*5.199));
  p.y+=(.151*wave-.073)*smoothstep(0.,.171,f)+lag*(wave*.62-f*.39);
  float h=mix(.437+.89*lag,.029+.084*lag,core);
  vec3 q=vec3(.85*sin(a),cos(a),.15)*(uv.y-.5)*h;
  p+=q;
  vec4 view=modelViewMatrix*vec4(p,1.);
  gl_Position=projectionMatrix*view;
  vUv=uv;
  // Carry the actual position across the strip, not a distance interpolated at its edges.
  vWakeDelta=(p-uAvoid.xyz)*uAvoid.w;
  vWakeEye=view.xyz;
  float drive=(.155+.306*uGlow+.36*uWake+.162*uGust)*(1.27-.27*rear);
  vSwirl=vec4(seed,core,drive*clearance(p)*uTrailPower*smoothstep(.58,2.62,length(view.xyz))*(1.-.33*uTrain),rear);
}
