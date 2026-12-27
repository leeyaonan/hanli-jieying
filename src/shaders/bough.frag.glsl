uniform float uClock;
varying vec4 vStream;
varying vec3 vColour;
varying float vEnergy;
void main(){
  float t=vStream.x,w=vStream.y,key=vStream.z,haze=vStream.w;
  float rise=t*6.31-(uClock-84.)*1.28;
  vec2 p=vec2(rise,key*51.);
  float crest=sn(p);
  float flow=sn(vec2(rise*1.78,key*91.+w*1.3)+.53*crest);
  float curl=sn(p*vec2(3.61,.43)+vec2(flow*.834,3.4*w+crest));
  float dx=w+.209*(crest-.5)+(.21+.43*haze)*(flow-.5)+.193*(curl-.5);
  float thread=sn(vec2(rise*2.11,61.*key+dx*9.83)+.53*flow);
  float mist=sn(vec2(rise*4.32,16.*dx+31.*key)+thread);
  float pulse=.194+1.96*pow(sat(.71*crest+.66*flow+.26*curl-.279),1.61);
  float vein=sd(dx,.269+.12*haze)*(.116+.73*thread+.214*mist);
  vein+=sd(dx,.067)*(.416+.62*flow)*(1.-.83*haze);
  float billow=.46*flow+.32*curl+.14*thread+.08*mist;
  float swath=smoothstep(.31,.63,billow);
  float fray=sd(billow-.53,.032)+.49*sd(mist-.62,.051);
  vein*=.47+.84*swath+.29*fray;
  vein+=haze*sd(dx,.653)*(.11+.54*swath+.31*fray)*(.26+.74*mist);
  float alpha=vEnergy*vein*pulse*(1.-smoothstep(.52,1.,abs(w)));
  gl_FragColor=vec4(vColour,alpha);
}
