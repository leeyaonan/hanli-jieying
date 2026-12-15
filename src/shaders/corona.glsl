varying vec2 xy;
uniform float uFxTime, uVis, uGold, uWaves;
uniform vec3 uRingRim,uRingSun,uRingHeart;
uniform float uRingWidth,uRingAura,uRingRays,uRingStrength,uRingHeat,uRingSpectrum;
uniform float uFacingDisc,uSpark;
float spike(vec2 direction,float scale,float time) {
  vec3 v=n3(direction*scale+time);
  return pow(v.x,5.)*v.y*(.35+.65*v.z);
}
void main(){
  float t=uFxTime;
  float r=max(.0005,length(xy));
  vec2 d=xy/r;
  float angle=atan(d.y,d.x);
  float twist=.042*t;
  mat2 spin=mat2(cos(twist),sin(twist),-sin(twist),cos(twist));
  vec2 a=spin*d;
  float coarse=sn(a*11.5+t*.23);
  float detail=sn(a*78.6-t*.5);
  float wet=sn(xy*9.+d*(1.05-t*.218));
  float arcNoise=f2(xy*10.5+d*(1.05-t*.19));
  float hot=uGold*uRingHeat;
  float bow=smoothstep(32.46,34.97,t)*(1.-smoothstep(35.09,36.89,t));
  float hang=smoothstep(34.27,36.68,t)*(1.-smoothstep(41.98,43.72,t));
  vec3 sunColor=uRingSun*vec3(1.24,1.11,.88);
  vec3 aqua=mix(uRingRim,vec3(.19,.41,.71),.36+.29*sin(angle*3.-t*.56));
  vec3 col=vec3(0.);
  if(uFacingDisc>1.5){
    float spread=r-1.497+.023*(coarse-.5)+.013*(detail-.5);
    float power=sd(spread,.053)*(.42+.54*coarse+.21*detail);
    col=spectral(.455+spread*2.52)*uRingSpectrum*power*(.28+1.28*hang)*hot*smoothstep(.34,1.,-d.y);
  }else if(uFacingDisc<.5){
    // Geometric main ring lies in the character's coronal plane. Its apparent
    // width therefore contracts at the side camera and reverses at the back.
    float wr=clamp(uRingWidth,.002,.21);
    float trough=f2(a*4.2+xy*2.13+vec2(t*.18,t*.047));
    float gaps=smoothstep(.342,.68,trough);
    float hazeEdge=sn(xy*37.8+vec2(t*.16,-t*.26));
    float broken=r-1.+.055*(coarse-.5)+.021*(detail-.5)+.15*(wet-.5)+.123*(arcNoise-.5)+.027*(hazeEdge-.5);
    float arc=sd(broken,wr*(.526+detail*.593));
    float film=sd(broken+.073,wr*4.1)*(.28+.85*arcNoise)*(.22+1.33*gaps);
    float fine=sn(vec2(angle*123.,r*36.-t*.89));
    float corona=sd(broken,wr*(1.8+wet*3.))*pow(arcNoise,2.3)*(.14+gaps*1.51);
    float edge=arc*(.17+1.57*fine)*(.17+coarse)*(.32+1.23*arcNoise);
    float lightning=sd(broken+.019*sn(xy*51.+t),.0056)*smoothstep(.37,.81,detail);
    float wash=f2(xy*4.31+spin*d*2.53+t*.206);
    float glass=(1.-smoothstep(.57,1.035,r))*(.093+.47*wash);
    vec3 rainbow=spectral(r*4.57-.18*coarse+.17)*uRingSpectrum;
    vec3 reflected=rainbow*film*(.095+.31*wash);
    float nebula=f2(xy*12.+a*4.71+vec2(.09*t,.43*t));
    float ember=pow(1.-smoothstep(.004,.089,abs(nebula-.532)),3.)*sd(broken,.088);
    vec3 shell=((edge*.76+lightning*1.88+ember*.71)*(.19+1.36*gaps)+.045*film+.92*corona)*aqua;
    col=(1.-.81*uGold)*(shell+reflected+glass*aqua)+uGold*rainbow*film*.23;
    col+=spectral(.09+r*4.15)*sd(broken-.085,.032)*uRingSpectrum*(.044+.389*coarse)*(.23+1.535*gaps);
    float blades=spike(a,65.,t*.26)+.68*spike(d,164.,.21*t+19.8);
    col+=uRingRim*blades*sd(broken,.025)*.19*(1.-uGold);
    col+=uRingRim*(.085+.18*wash)*sd(r-.67,.37)*(1.0-uGold);
    float smoke=pow(sat(1.-abs(wash-.475)*7.6),2.6);
    col+=uRingRim*smoke*sd(r-.91,.236)*.207;
  }else{
    float attenuation=exp(-max(0.,r-.27)*1.74);
    float gas=f2(xy*2.84+d*(1.66+r*.32)-t*.138);
    float shaft=sn(vec2(angle*38.42,18.1+t*.219));
    float warmth=smoothstep(.192,.81,gas);
    float thin=spike(d,79.,.11*t+6.37)+spike(a,29.,.14*t+1.)*.82;
    float longRay=pow(shaft,6.)*pow(sn(a*11.6-t*.24),1.8);
    float haze=pow(1.-smoothstep(.01,1.48,r),1.25);
    vec3 tint=mix(uRingHeart,sunColor,sat(hot*hang));
    vec3 core=tint*uRingAura*haze*(.32+1.31*gas);
    vec3 scat=tint*attenuation*uRingRays*(thin*.42+longRay*.94)*(.57+1.63*gas);
    col=core*mix(vec3(.86,.94,1.09),vec3(1.27,.95,.88),warmth)+scat*(.28+.42*coarse+.23*arcNoise);
    col+=uRingSpectrum*sd(r-.883,.231)*spectral(.138+r*.799)*gas*.346;
    // Gold rays and prismatic outer arc appear only during the downward glance.
    if(hot>.001){
      float rays=.79+.66*shaft+.87*thin+4.06*longRay;
      float radial=exp(-max(.0,r-.195)*1.81);
      col+=sunColor*hot*radial*rays*(.51+gas)*(.25+uRingRays)*(.82+.18*hang);
      col+=uRingRim*bow*radial*.54*(.86+gas+thin);
      col+=uRingSpectrum*.39*hot*sd(r-1.13,.071)*spectral(.52+r*2.9)*hang;
    }
    float sparks=0.;
    // Discrete bright filaments in the cross-seal shots.
    for(int i=0;i<3;i++){
      float sectors=61.+float(i)*24.;
      float slot=(angle+3.141593)*(.159154943*sectors)+float(i)*.227;
      float key=floor(slot)+float(i)*71.;
      float index=hash(key+8.14);
      float head=.44+fract(t*(.17+.114*hash(key+6.))+index)*1.51;
      float dist=abs(fract(slot)-(.17+.65*hash(key+1.7)))*r/sectors*6.283;
      float l=.071+.618*hash(key+3.);
      float speed=smoothstep(head-l,head,r)*(1.-smoothstep(head,head+.019,r));
      float line=1.-smoothstep(.0009,max(.00133,fwidth(r)*1.047),dist);
      float flash=smoothstep(.73,.92,hash(key+3.58));
      sparks+=line*speed*flash*3.31;
    }
    col+=mix(uRingRim,uRingSun,detail)*sparks*uSpark*uRingRays*4.57;
  }
  gl_FragColor=vec4(col*uVis*uRingStrength*mix(.721,1.08,sat(hot))*(1.-smoothstep(2.65,3.6,r))*(1.-sat(uWaves)*.49),1.);
}
