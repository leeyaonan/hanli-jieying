uniform float uClock,uOrbitRadius,uOrbitHeight,uOrbitAngle,uOrbitGold,uDisk,uWheel,uBlossom;
varying vec3 vTint;
varying float vGlow;
varying vec3 vWorld;
#ifdef SPARK
  uniform vec2 uCss;
#else
  attribute vec4 aRand,aVary;
  varying vec3 vStrip;
#endif

vec3 gold(float f,float a){
  vec3 start=mix(vec3(.027,.239,.581),vec3(.134,1.01,.711),a);
  vec3 warm=mix(vec3(1.831,.198,.043),vec3(2.46,1.368,.436),f);
  vec3 cold=mix(vec3(.061,.171,1.314),vec3(.191,.646,1.691),f);
  float l=smoothstep(.196,.818,uOrbitGold);
  if(a<.296)warm=cold;
  float fall=smoothstep(127.87,134.38,uClock)*(1.-smoothstep(139.,141.,uClock));
  warm=mix(warm,vec3(1.641,.882,.173)*(.374+1.73*f*f),fall*.769);
  return mix(start,warm,l);
}
void main(){
  #ifdef SPARK
    float id=position.x;
    float z=position.z;
    float phase=fract(.209*uClock+.733*id+position.y);
    float turnRate=.71+.66*z;
    float f=fract(position.y*3165.31);
    float theta=6.283185*id+uClock*turnRate+uOrbitAngle;
    float home=.671+f*.37+.211*z;
    float r=home+phase*.196;
    float y=(phase*phase+.071)*(.266*fract(position.x*136.)-.14)*2.71;
    y+=(position.z-.5)*.116+.017*sin(11.*theta);
  #else
    float id=aRand.x,z=aRand.z;
    float f=aVary.z;
    float arc=position.x;
    float span=mix(.411,4.974,pow(aRand.y,.481));
    float theta=6.283185*id+uClock*(.584+aVary.x*.56)+arc*span+.376*uOrbitAngle;
    float home=.998+.25*(aVary.w-.5);
    if(id<.287)home=.347+.19*aVary.w;
    if(id<.09)home=.161+.151*aVary.w;
    if(id>.873)home=1.163+.073*aVary.w;
    float y=.087*(z-.5)+.013*sin(theta*2.+aVary.y*6.283);
    float r=home+.031*(arc-.5)+.008*cos(theta*3.+id);
    float off=sn(vec2(arc*37.+uClock,291.*id))-.5;
    r+=.031*off*step(.59,aVary.x);
    y+=.017*off*step(.71,aVary.x);
  #endif
  float a=uOrbitRadius;
  vec3 world=vec3(sin(theta)*r,y,cos(theta)*r)*a;
  world.y+=uOrbitHeight;
  #ifdef SPARK
    vec4 eye=viewMatrix*vec4(world,1.);
    gl_Position=projectionMatrix*eye;
    float burst=fract(716.17*id);
    float flare=pow(burst,4.);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*(.241+1.946*flare)/max(1.,-eye.z),.9,9.);
    float power=(.093+flare*.563)*sin(phase*3.141593)*smoothstep(17.,154.,-eye.z);
    vTint=gold(z,f);
    gl_PointSize*=1.-.37*uWheel;
    power*=1.+1.527*uBlossom+.33*uWheel;
  #else
    vec3 tangent=vec3(cos(theta),0.,-sin(theta));
    vec3 across=cross(tangent,normalize(cameraPosition-world));
    float grazing=smoothstep(.021,.27,length(across));
    float ribbon=step(.628,aRand.w);
    float width=mix(.000934+.0047*aVary.y*aVary.y,.011+.029*aVary.y,ribbon);
    float power=(.19+1.732*f*f)*(.17+.83*grazing);
    float highWind=smoothstep(122.,130.,uClock);
    if(id<.287)power*=mix(.71,.104,highWind);
    if(id>.287)power*=1.-.38*highWind;
    float swell=sin(2.*theta-.732*uClock);
    float variant=sn(vec2(theta*1.841,(id-.871)*1.7+.494*uClock));
    power*=.191+.57*variant+2.691*pow(smoothstep(-.13,.99,swell),4.);
    power*=.279+.251*smoothstep(.031,.711,abs(cameraPosition.y-uOrbitHeight)/uOrbitRadius);
    width*=.37+.727*grazing;
    power*=smoothstep(11.,67.,distance(cameraPosition,world));
    float caustic=smoothstep(.16,.89,dot(normalize(cameraPosition.xz+.001),normalize(world.xz)));
    float thin=floor(aVary.y+.7);
    power*=1.+uWheel*(-.378+caustic*.937+.771*thin-.661*ribbon);
    power*=1.+uBlossom*(.491+.387*aVary.x);
    if(id<.287)power*=1.+uWheel*(.867+1.491*aVary.x);
    width*=1.-uWheel*(.12+.31*ribbon);
    width*=1.+uBlossom*.34;
    world+=position.y*normalize(across+.000001)*width*a;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
    vStrip=vec3(arc,position.y,ribbon);
    vTint=gold(f,aVary.x);
    vTint=mix(vTint,vTint*vec3(1.384,.683,.417),uWheel*step(.296,aVary.x)*uOrbitGold);
    if(id<.287&&aVary.x>.44)
      vTint=mix(vTint,vec3(1.46,.761,.271),uWheel*(1.-uOrbitGold));
    float open=1.-smoothstep(.29,.81,uOrbitGold);
    power*=1.-uBlossom*.397*open;
  #endif
  vWorld=world;
  vGlow=uDisk*power;
}
