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
  vec3 grain=n3(vec2(rise*2.11,61.*key+dx*9.83)+.53*flow);
  float thread=grain.r;
  float pulse=.194+1.96*pow(sat(.71*crest+.66*flow+.26*curl-.279),1.61);
  float alpha=vEnergy*pulse*(1.-smoothstep(.52,1.,abs(w)));
  float billow=.46*flow+.32*curl+.14*thread;
  // Fine strips borrow the second channel of the thread texture. Only
  // the wider vapour needs an extra scale of turbulence and tinted edges.
  if(haze<.5){
    float vein=sd(dx,.269)*(.116+.73*thread+.214*grain.g);
    vein+=sd(dx,.067)*(.416+.62*flow);
    float swath=smoothstep(.31,.63,billow+.08*grain.g);
    gl_FragColor=vec4(vColour,alpha*vein*(.547+.84*swath));
    return;
  }
  vec3 wisps=n3(vec2(rise*5.47,16.*dx+31.*key)+thread);
  float mist=wisps.r;
  billow+=.08*mist;
  float swath=smoothstep(.31,.63,billow);
  float fray=sd(billow-.53,.032)+.49*sd(mist-.62,.051);
  float plume=sd(dx,.389)*(.116+.73*thread+.214*mist);
  plume+=sd(dx,.067)*(.416+.62*flow)*.17;
  plume*=.47+.84*swath+.29*fray;
  plume+=sd(dx,.653)*(.11+.54*swath+.31*fray)*(.26+.74*mist);
  float line=sd(billow+.137*wisps.g-.645,.019)*smoothstep(.26,.82,wisps.b);
  plume+=line*sd(dx,.571)*1.37;
  float edge=smoothstep(.15,.79,.54*mist+.32*wisps.g+.28*flow);
  vec3 dye=mix(vColour,vec3(.516,1.21,1.03),.68*line);
  gl_FragColor=vec4(dye,alpha*plume*(.37+1.18*edge));
}
