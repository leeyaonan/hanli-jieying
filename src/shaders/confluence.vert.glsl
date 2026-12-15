attribute vec4 aRand,aVary;
uniform float uClock,uConfluence,uDraw,uAxis,uFunnel,uOutwash;
varying vec4 vState;
varying vec3 vHue;
varying float vFade;

// Each family arrives on a distinct bearing. Neighbours in a family
// share the large bend, then diverge at small scales near the eddies.
vec3 course(float t,vec4 family,float tag,float angle) {
  float clock=(uClock-72.);
  float wave=clock*.853+family.z*114.;
  float inter=clock*1.017+t*(16.+6.*family.z);
  float lip=smoothstep(0.,.117,t);
  float theta=angle-.66*uFunnel*exp(-t*5.)+.103*sin(t*5.7+wave*.43);
  vec2 tangent=vec2(cos(theta),sin(theta));
  vec2 normal=vec2(-tangent.y,tangent.x);
  float spread=18.+287.*t+49.*lip;
  float lift=sn(vec2(wave*.442+t*4.,57.*family.z))-.5;
  vec2 fb=(n3(vec2(t*4.89+.74*clock,45.*family.z)).rg-.5);
  fb+=.415*(n3(vec2(inter*.887,12.41*family.z+.21*wave)).rg-.5);
  fb+=.064*(n3(vec2(inter*5.13,23.51*tag)).rg-.5);
  float group=family.w*family.w;
  float upward=133.+452.*group+102.*family.z;
  float distance=t*(2638.+1567.*family.y-1311.*group);
  vec2 xz=tangent*(distance+56.*uFunnel);
  float height=(.166+group*1.61)*distance*.78+upward*t;
  #ifdef SHEET
    height=(.09+family.w*.22)*distance-163.*(1.-t)*t;
    float dither=.76*(sn(vec2(tag*141.,1.1))- .5);
    height+=137.*sin(t*6.+wave*.481)*lip;
    xz+=normal*spread*dither;
  #endif
  float travel=t*3.8+.066*clock;
  #ifndef SHEET
    float eddy=17.7*tag+clock*.39;
    fb+=.317*(n3(vec2(inter*.88+tag,eddy)).rg-.5);
    fb+=.157*(n3(vec2(inter*3.87,eddy*4.103)).rg-.5);
    xz+=tangent*(7.+30.*t)*sin(21.*t+eddy);
  #endif
  xz+=normal*spread*(fb.x*.69+.49*lift+.33*sin(14.*t+.475*wave));
  float sector=sn(vec2(57.*tag,17.))-.5;
  xz+=normal*spread*.45*sector;
  float y=uAxis+height+spread*(fb.y*.723+.48*sector+sin(8.*travel+wave*.47+tag)*.283);
  return vec3(xz.x,y,xz.y);
}
vec3 colour(float f){
  if(f<.186)return vec3(1.,.675,.138);
  if(f<.381)return vec3(.751,1.,.084);
  if(f<.622)return vec3(.054,.871,.363);
  if(f<.826)return vec3(.063,.711,1.);
  return vec3(.711,.31,.964);
}
void main(){
  float t=position.x;
  float id=aRand.x;
  float familyId=floor(id*37.);
  vec4 family=vec4(hash(familyId+77.2),hash(familyId+1.3),hash(familyId+5.74),hash(familyId+11.11));
  float tag=aRand.y;
  float angle=familyId*2.39996+.093*(aVary.z-.5);
  float jitter=aRand.z;
  vec3 at=course(t,family,tag,angle);
  #ifdef SHEET
  vec3 direction=normalize(course(min(1.,t+.079),family,tag,angle)-course(max(0.,t-.079),family,tag,angle));
  #else
  vec3 direction=normalize(course(t+.014,family,tag,angle)-at);
  #endif
  vec3 eye=cameraPosition-at;
  float d=length(eye);
  vec3 across=cross(direction,eye/d);
  float back=length(across);
  across/=max(.001,back);
  float width=mix(1.11+3.37*aRand.w,11.2+41.9*aRand.w,step(.542,jitter));
  width*=.647+.511*smoothstep(.01,.371,t);
  vec3 col=colour(fract(family.x+(.21*aVary.z-.093)));
  float energy=.82+.38*aRand.z;
  #ifdef SHEET
    col=mix(vec3(.045,.587,.393),vec3(.029,.815,.767),aVary.y);
    width=57.+216.*aRand.w;
    vec3 side=normalize(vec3(-sin(angle),.0,cos(angle)));
    float twist=t*4.31+tag*13.+sin(.527*uClock+10.*t+family.z*21.)*.456;
    across=vec3(0.,1.,0.)*cos(twist)+side*sin(twist)*.918;
    energy=uDraw*(.291+.445*aRand.z);
    energy*=smoothstep(.062,.496,abs(dot(normalize(eye),cross(across,direction))));
    width=min(width,d*.151);
  #else
    energy*=uConfluence*.727*(1.-.418*uOutwash);
    col=mix(col,vec3(.084,.862,.518),uOutwash*.301);
  #endif
  width*=.847+.297*sn(vec2(t*6.1+uClock*.41,tag*97.));
  at+=across*(position.y*width)*(.21+.79*smoothstep(.137,.47,back));
  float edge=(1.-smoothstep(.663,.998,t))*smoothstep(-.015,.048,t);
  float flicker=sn(vec2(25.7*family.z,t*7.+.943*uClock));
  float sink=smoothstep(51.,336.,d)*smoothstep(.146,.51,back);
  float sheath=step(.542,jitter);
  sink*=mix(1.,smoothstep(679.,1711.,length(cameraPosition-vec3(0.,uAxis,0.))),.958*uFunnel);
  vState=vec4(t,position.y,tag,sheath);
  vHue=col;
  sink*=1.-uOutwash*.762*(1.-smoothstep(91.,503.,length(at.xz)));
  vFade=energy*edge*sink*(.087+1.42*flicker*flicker);
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
}
