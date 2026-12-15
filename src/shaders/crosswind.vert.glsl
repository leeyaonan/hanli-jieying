uniform float uClock,uAirWave,uWaveFront,uFlareGreen;
uniform vec3 uPoint;
attribute vec4 aRand,aVary;
varying vec3 vP,vLight;
varying float vStrength;
const float turnFull=6.283185;

vec3 at(float s) {
  float t=uClock-138.49;
  float a=aRand.x*turnFull;
  vec3 q;
  float f=aVary.z;
  #ifdef IMPULSE
    float depth=.16+.739*(f-.5);
    float adj=sqrt(max(.0,1.-depth*depth));
    vec3 toward=normalize(vec3(0.,-1.,.416));
    vec3 across=vec3(0.,toward.z,-toward.y);
    vec3 d=adj*(sin(a)*across+vec3(cos(a),0.,0.))+toward*depth;
    float radius=clamp(t*4.62+.62,.171,1.27)*(.4+.846*aRand.z)*(.041+s);
    float ripple=sn(vec2(21.*f+.594*t,s*7.93-t*4.1))-.5;
    q=uPoint+943.*d*radius+(21.+27.*s)*ripple*vec3(0.,sin(a),cos(a));
  #else
    // The front flares into a fan in the last hundred metres of the gorge.
    float a2=a+.22+(.083+1.131*f)*s;
    vec2 delta=n3(vec2(17.*aRand.w+t*.761,s*4.74-t*1.46)).xy-.5;
    float bend=sn(vec2(t+a*37.7,8.74*s-2.19*t))-.5;
    float flow=uWaveFront;
    float reach=(.052+(.718+.654*aVary.x)*s);
    vec3 v=vec3(cos(a2)*86.,46.*sin(a2)-8.,104.+21.*(f-.6))*reach;
    v*=vec3(.546+.899*flow,.623+.449*flow,.62+.36*flow);
    v+=vec3(26.*delta.x,32.*delta.y,8.*bend)*(.111+1.24*s);
    float low=step(.637,aVary.w);
    v.y-=low*(3.+23.*aVary.x)*s;
    q=vec3(-5.+4.*sin(t*2.83),220.+18.*(1.-flow),1036.+65.*flow)+v;
    q.y+=5.*f+5.*sin(4.*a+1.32*t);
  #endif
  return q;
}
void main(){
  float s=position.x;
  float sharp=step(.87,aVary.x);
  float w=position.y;
  vec3 q=at(s),t=at(s+.013)-q;
  vec3 side=cross(normalize(t+.00001),normalize(cameraPosition-q));
  float f=length(side);
  float d=distance(cameraPosition,q);
  #ifdef IMPULSE
    float width=(73.+134.*aVary.w)*mix(1.,.029,sharp)*(.36+s);
    float glow=uFlareGreen*mix(.49,2.08,sharp);
    vec3 tint=mix(vec3(.137,.439,1.76),vec3(.796,1.036,.771),aRand.y);
    if(aRand.y<.167)tint=vec3(.197,1.12,.313);
    if(aRand.y>.856)tint=vec3(1.74,.771,.163);
    float gain=smoothstep(18.,261.,d);
  #else
    float width=(4.86+14.*aRand.w)*(.163+s)*mix(1.,.114,sharp);
    float glow=uAirWave*mix(.17,.47,sharp);
    vec3 tint=mix(vec3(.009,.078,.531),vec3(.022,.619,1.833),aVary.z);
    if(aRand.z>.64)tint=vec3(.383,.179,.971);
    if(aRand.z>.772)tint=vec3(.017,.779,.41);
    if(aRand.z>.881)tint=vec3(1.45,.76,.196);
    float gain=smoothstep(3.4,66.,d)*(1.-smoothstep(139.,173.6,q.z-1088.));
  #endif
  side*=width*w/max(.341,f);
  gl_Position=projectionMatrix*viewMatrix*vec4(q+side,1.);
  vP=vec3(s,w,aVary.y);
  vStrength=glow*gain*smoothstep(.027,.47,f);
  vLight=tint;
}
