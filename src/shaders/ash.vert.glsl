uniform vec2 uWindow,uAnchor;
uniform float uTime,uScale,uAir,uUnfold;
varying vec3 vCol;
varying float vLight,vCore;
#ifndef AMBIENT
attribute vec4 aSeed;
#endif
void main(){
  float size;
  vec2 clip;
  #ifdef AMBIENT
    float z=position.z;
    float s=uTime*(.43+.62*position.x)+position.y*73.1;
    float phase=fract(position.y+.021*uTime+.083*sin(position.x*7.+uTime*.077));
    clip=vec2(fract(position.x+.0087*uTime+.006*cos(s*.7)),phase)*2.-1.;
    clip+=vec2(.021*sin(s*.41),.017*cos(s*.74));
    float sparkle=pow(.5+.5*cos(s*1.847),4.);
    vLight=uAir*sin(phase*3.14159)*(.079+.381*sparkle)*(.43+.63*z);
    size=(3.8+6.2*z+13.*pow(z,7.))*(.94+.4*sparkle)*max(.43,uWindow.y/1080.);
    vCol=mix(vec3(.227,.534,.478),vec3(1.,.727,.291),position.x);
    vCore=1.-smoothstep(.67,1.,z);
  #else
    vec4 r=aSeed;
    vec2 p=position.xy;
    float t=uUnfold-unwrite(p);
    float life=.87+1.16*r.y+.266*r.x;
    if(t<-.036||t>=life){
      gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;
      vCol=vec3(0.);vLight=vCore=0.;return;
    }
    float dt=max(0.,t),f=dt/life;
    // A shared crosswind catches the edges of the strokes. Nearby sparks
    // drift past each other in depth as eddies unravel over the ravine.
    float k=.013*p.x+.023*p.y+1.3*r.z;
    float turn=dt*(3.36+.73*r.x)+k;
    float swift=smoothstep(.145,.33,r.x);
    vec2 flow=vec2(82.+swift*(95.+172.*r.z)+32.*sin(k),
                   -135.+59.*swift-83.*r.w-.305*(p.y-uAnchor.y));
    vec2 offset=vec2(sin(turn)-sin(k),cos(turn)-cos(k));
    float curl=sin(p.x*.013+.83*dt)*cos(dt*2.7+1.49);
    vec2 eddy=offset*(12.+19.*r.x)+vec2(15.,68.)*curl*smoothstep(.0,.78,dt);
    vec2 scatter=(r.zw-.5)*vec2(96.,72.)*sqrt(dt);
    float depth=1.+dt*(r.x-.45)*.293;
    vec2 at=(p-uAnchor+dt*flow*(.58+.38*dt)+eddy+scatter)/depth;
    clip=at*uScale*vec2(2.,-2.)/uWindow;
    float shimmer=pow(.5+.5*sin(19.*dt+91.*r.y),5.);
    vCore=.77+.23*r.z;
    size=(2.58+3.19*r.x*r.x+7.82*pow(r.y,27.))*uScale*(1.-.42*f)*(1.+.35*shimmer)/depth;
    vLight=position.z*smoothstep(-.036,.107,t)*(1.-smoothstep(.27,1.,f));
    vLight*=(.42+.79*shimmer+.18*r.z)*(.194+.806*smoothstep(.0,.31,dt));
    vCol=mix(vec3(.249,.789,.683),vec3(1.,.603,.171),smoothstep(.048,.264,r.x));
    vCol+=vec3(.133,.229,.29)*shimmer;
  #endif
  gl_Position=vec4(clip,0.,1.);
  gl_PointSize=max(1.24,size);
  vLight*=min(1.,size*size*.65);
}
