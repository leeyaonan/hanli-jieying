uniform float uClock,uDomeRise,uDomeLift,uDomeSpan,uAfterLift;
varying vec3 vWorld,vNormalWorld,vFlow;
varying vec2 vVault;
const float PI=3.14159265;
void main(){
  float t=uClock-178.51;
  float a=uv.x*(2.*PI);
  float h=uv.y;
  vec2 d=vec2(sin(a),cos(a));
  float wave=sn(d*7.11+.619*t)-.5;
  float fold=sin(5.*a+.491*t);
  #ifdef SHEAR
    float tall=uAfterLift;
    float height=345.;
    float radius=811.;
  #else
    float tall=uDomeLift;
    float height=uDomeRise;
    float radius=uDomeSpan;
  #endif
  float ride=sat(h/.519);
  float cap=sat((h-.519)/.481);
  float latitude=cap*.5*PI;
  float c=cos(latitude);
  float k=smoothstep(14.,1117.,tall);
  float y=tall*ride+height*sin(latitude);
  // A flattened crown peels off and leaves nearly vertical curtains below.
  float r=radius*c*(1.-.093*k*ride+.034*k*wave+.016*k*fold);
  vec2 axis=d*r;
  y+=k*c*(31.*wave+28.*fold);
  vec3 p=vec3(axis.x,32.+y,axis.y);
  vWorld=p;
  vNormalWorld=vec3(d.x*c,sin(latitude)*radius/max(1.,height),d.y*c);
  vFlow=vec3(d.x*c,sin(latitude)-(1.-ride)*k,d.y*c);
  vVault=vec2(h,k);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}
