uniform float uOrbitAngle,uOrbitRadius,uOrbitHeight,uNecklace,uClock,uElement,uSizeOrb,uTurn,uRoll,uNearOrb,uFaults,uOrbWake;
uniform vec3 uPosition,uHot;
varying vec3 vTint;
varying float vGlow;
varying vec3 vDelta;
#ifdef DUST
uniform vec2 uCss;
#else
attribute vec4 aRand,aVary;
varying vec3 vStrip;
#endif
vec3 through(float t,vec4 seed,vec3 style){
  float w=seed.x*6.283185;
  float time=uClock-105.;
  float life=sin(t*3.14159);
  // Streamers feed each rolling globe as well as following it.
  float lead=step(.627,seed.y)*step(.5,uElement);
  float a=uTurn+(1.-2.*lead)*(t-.063)*(.479+style.x*.857);
  vec3 base=vec3(sin(a),0.,cos(a))*uOrbitRadius+vec3(0.,uOrbitHeight,0.);
  float angle=w+t*3.7-time*1.17;
  vec2 curl=(n3(vec2(.814*time-5.731*t,seed.y*71.)).rg-.5)*.433;
  float twist=sin(w*4.+7.*t+2.743*time)*.083;
  vec2 crossSection=vec2(sin(angle),cos(angle))*(.837+seed.w*.58+twist);
  crossSection+=curl*life;
  float band=step(.5,uElement)*sat(uOrbWake);
  crossSection=mix(crossSection,vec2(crossSection.x,cos(w)*1.213+.11*curl.y*life+.07*sin(3.*t+w+time)),band*.831);
  vec3 radial=vec3(sin(a),0.,cos(a));
  vec3 around=(radial*crossSection.x+vec3(0.,crossSection.y,0.));
  vec3 fall=uPosition-vec3(sin(uTurn)*uOrbitRadius,uOrbitHeight,cos(uTurn)*uOrbitRadius);
  return base+fall*(1.-smoothstep(.01,.727,t))+uSizeOrb*(around*(.537+.539*t+.061*seed.y));
}
vec2 fissureBand(float a,float variation,float depth,float path){
  float low=step(.488,path);
  float angle=a-uTurn;
  float skew=cos(angle-1.123);
  float width=.021*sin(4.*angle+.63*uClock)+.061*(depth-.5);
  float r=mix(1.79+.447*variation,1.247+.41*variation,low);
  float h=mix(.164+.057*skew,-.137-.315*skew,low);
  return vec2(r+.056*sin(2.*angle-.451*uClock),h+width);
}
#ifdef BELT
vec3 belt(float t,float age,float ring,float small,float jets){
  float time=uClock-105.;
  float id=aRand.x;
  float spin=(id*6.283185+time*(.46+.529*aVary.y))+(t-.5)*(1.16+3.5*aRand.w);
  float jitter=sn(vec2(id*153.+.49*time,6.41*t))-.5;
  float distanceOrb=1.31+.693*aRand.z+jitter*(.21+.369*age);
  distanceOrb+=age*(t-.45)*.594;
  float y=.451*(aVary.z-.53)+.26*sin(spin+.31*uClock)+.11*jitter;
  float s0=id*6.283185+time*(.817+.106*aVary.y)+(t-.5)*(2.1+3.99*aRand.w);
  // Interpolate in angle and radius; a straight line between opposite
  // points would pull a thread right through the rotating kernel.
  float theta=mix(spin,s0+uTurn,ring);
  float z=sin(3.*s0-.571*time+2.1*id);
  float level=(aVary.z-.49)*(.417+small*.773)+.044*z+.031*jitter;
  level+=small*.093*sin(2.*s0+time);
  float r=mix(distanceOrb,1.174+.813*aRand.z+.046*jitter,ring);
  float height=mix(y,level,ring);
  height+=age*(.221*sin(2.*spin+id*7.)+.46*jitter);
  if(uElement<.5){
    // As the green sphere breaks up the upper circle straightens and a
    // lower, tilted circle curls steeply towards the ground.
    vec2 path=fissureBand(theta,aRand.z,aVary.z,aVary.w);
    r=mix(r,path.x,jets);
    height=mix(height,path.y+.029*jitter,jets);
  }
  return uPosition+uSizeOrb*vec3(sin(theta)*r,height,cos(theta)*r);
}
#endif
void main(){
  float jets=smoothstep(.014,.325,uFaults)*(1.-step(.5,uElement));
  #ifdef DUST
    float t=fract(position.x+uClock*(.34+.211*position.y));
    vec4 seed=vec4(position,fract(37.*position.x));
    vec3 style=vec3(.27*position.z,position.x,position.y);
    vec3 p=through(t,seed,style);
    float rnd=fract(position.y*3442.);
    p+=uSizeOrb*(vec3(rnd,fract(291.*position.x),fract(783.*position.z))-.5)*(.193+1.73*t);
    float band=step(.243,position.z);
    float swarm=sat(uOrbWake)*band;
    float drift=smoothstep(122.55,125.63,uClock);
    float spray=jets*step(.251,position.z);
    if(spray>.001){
      float a=position.x*6.283185+uTurn+(uClock-133.)*(.73+.173*position.y);
      vec2 path=fissureBand(a,position.y,rnd,position.z);
      float height=path.y+.087*(fract(87.*position.z)-.5);
      p=uPosition+uSizeOrb*vec3(sin(a)*path.x,height,cos(a)*path.x);
    }else if(swarm>.001){
      float phi=position.x*6.283185+uTurn+.761*uClock;
      float r=1.26+.673*position.y+.041*sin(5.*phi+1.11*uClock);
      float he=step(.603,position.z)*.259-.116+.037*sin(phi*4.+.93*uClock);
      he+=(fract(381.*position.z)-.5)*(.18+.431*rnd*rnd);
      vec3 q=vec3(r*sin(phi),he,r*cos(phi));
      p=uPosition+uSizeOrb*q;
    }
    vDelta=(p-uPosition)/max(.03,uSizeOrb);
    vec4 eye=viewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*eye;
    float light=fract(position.z*153.);
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*uSizeOrb*(.0013+.0087*light*light)/max(.07,-eye.z),1.,7.71);
    float magnitude=(.219+.971*light)*smoothstep(.013,.082,t)*(1.-smoothstep(.119,.989,t));
    vTint=mix(uHot,vec3(1.41,1.05,.483),rnd);
    if(spray>.001){
      gl_PointSize=clamp(gl_PointSize*.39,.73,3.21);
      magnitude=jets*mix(.129,.963,light)*(.61+.46*sin(uClock*2.18+321.*position.z));
      vTint=mix(vec3(1.71,.597,.061),vec3(2.29,1.734,.373),rnd);
    }else if(swarm>.001){
      gl_PointSize=clamp(gl_PointSize*.471,.86,2.73);
      magnitude*=swarm*1.06;
      vTint=mix(vec3(.411,1.13,1.63),vec3(1.97,1.21,.283),step(.54,position.z));
    }else if(band>.5)magnitude*=drift*(1.-smoothstep(.002,.016,uFaults)*(1.-step(.5,uElement)));
    if(uElement<.5&&spray<.001){
      vTint=mix(vTint,vec3(1.071,2.8,.462),uFaults*.6);
      gl_PointSize*=1.+uFaults;
      magnitude*=1.+1.85*uFaults;
    }
  #else
    float t=position.x;
    float time=uClock-105.;
    float id=aRand.x;
    float broad=step(.47,aRand.y);
    float w=position.y;
    #ifdef BELT
      float age=smoothstep(121.,130.,uClock);
      float ring=1.-age;
      float small=step(.5,uElement);
      vec3 q=belt(t,age,ring,small,jets);
      vec3 before=belt(t-.0141,age,ring,small,jets);
      vec3 after=belt(t+.0141,age,ring,small,jets);
      float magnitude=.337*smoothstep(0.,.16,t)*(1.-smoothstep(.43,1.,t));
      vTint=mix(vec3(.243,.578,1.241),vec3(1.703,1.131,.463),smoothstep(.24,.43,aVary.w));
    #else
      vec3 q=through(t,aRand,aVary.xyz);
      vec3 before=through(t-.0147,aRand,aVary.xyz);
      vec3 after=through(t+.0147,aRand,aVary.xyz);
      float magnitude=.322*smoothstep(.0,.136,t)*(1.-smoothstep(.266,.993,t));
      vTint=mix(uHot,vec3(1.43,.877,.343),.284+.573*aVary.y);
    #endif
    if(uElement<.5){
      magnitude*=1.-.179*uFaults;
      vTint=mix(vTint,vec3(1.91,1.26,.342),.57*uFaults);
    }
    #ifdef BELT
      if(uElement>.5)magnitude*=max(age,sat(uOrbWake));
      float streak=step(.262,aVary.w);
      vec3 ice=mix(vec3(.153,.446,1.5),vec3(.351,1.122,1.92),aVary.x);
      vec3 heat=mix(vec3(2.723,.951,.139),vec3(2.379,1.967,.912),aVary.y);
      vTint=mix(vTint,mix(ice,heat,streak),ring);
      float gain=mix(2.921,.736,broad)*(1.-.46*small);
      magnitude*=mix(1.,gain*(.426+1.21*pow(aVary.x,2.)),ring);
      float dash=smoothstep(.43,.926,sin(8.*t+117.*id-time*3.19));
      magnitude*=1.+ring*small*(1.-broad)*(-.147+dash*3.37);
      if(uElement<.5)magnitude*=1.-.831*(1.-sat(uOrbWake))*ring;
    #else
      float trail=sat(uOrbWake)*step(.5,uElement);
      float lobe=step(.627,aRand.y);
      float sweep=sin(time*(3.37+1.37*aVary.x)-t*14.296+aVary.z*91.);
      float pulse=pow(sat(.471+.531*sweep),4.);
      float gain=mix(1.27,1.731,lobe)*mix(.791,1.39,broad);
      magnitude*=mix(1.,mix(1.971,.516,broad)*(.576+.77*aVary.x),sat(uOrbWake));
      magnitude*=mix(1.,gain*(.781+2.816*pulse),trail);
      vTint=mix(vTint,vec3(2.439,1.531,.431),sat(uOrbWake)*(.263+.577*aVary.z));
      vec3 bright=mix(vec3(.481,.373,2.11),vec3(2.13,1.36,.274),smoothstep(.181,.327,id));
      vTint=mix(vTint,bright,.871*trail);
    #endif
    vec3 chord=.5*(after-before);
    vec3 crossView=cross(chord,normalize(cameraPosition-q+.00001));
    float grazing=smoothstep(.164,.431,length(crossView)/max(.0001,length(chord)));
    vec3 across=normalize(crossView+.00001);
    float width=mix(.008+.021*aVary.y,.126+.31*aRand.z,broad)*uSizeOrb;
    #ifdef BELT
      width*=1.-ring*(.43-.107*broad+.091*small);
      width*=1.-jets*(.17+.26*broad);
    #endif
    float curvature=dot(crossView,crossView)/(.00008*uSizeOrb+abs(dot(after+before-2.*q,across)));
    float lim=min(.312*distance(cameraPosition,q),.002*uSizeOrb+1.036*curvature);
    float taper=lim*inversesqrt(max(.000001,lim*lim+width*width));
    q+=across*(.083+.917*grazing)*w*width*taper;
    magnitude*=smoothstep(.012,.392,taper);
    magnitude*=grazing*mix(.816,.316,broad);
    float gathering=smoothstep(123.,130.,uClock);
    #ifdef BELT
      magnitude*=1.+gathering*(1.-uFaults*.807);
      vec3 rel=(q-uPosition)/max(.02,uSizeOrb);
      float side=dot(normalize(rel.xz+.00001),normalize(cameraPosition.xz-uPosition.xz+.00001));
      float back=1.-smoothstep(-.186,.39,side);
      float nearer=smoothstep(.34,1.21,abs(cameraPosition.y-uPosition.y)/max(.02,uSizeOrb));
      float outside=1.-step(.488,aVary.w);
      float nearPower=mix(.211+.597*back,.004+.41*back,outside);
      float wave=sin(dot(rel.xz,vec2(3.81,1.57))+time*2.);
      float distant=(.262+.393*wave*wave+.107*wave);
      float goldLine=mix(3.57,1.27,broad)*(.43+.79*aVary.x);
      magnitude*=mix(1.,goldLine*mix(nearPower,distant,nearer),jets);
      vTint=mix(vTint,vec3(2.371,1.367,.228),jets*.811);
    #else
      magnitude*=1.-.57*gathering;
    #endif
    vDelta=(q-uPosition)/max(.03,uSizeOrb);
    vStrip=vec3(t,w,aRand.z);
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
  #endif
  vGlow=magnitude*uNecklace*smoothstep(.06,7.5,uSizeOrb);
}
