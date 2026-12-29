uniform float uClock,uDiskCrown;
varying vec4 vStream;
varying vec3 vColour;
varying float vEnergy,vHalfWidth,vRim,vCrest;
const float fanStart=.54;
void main(){
  float t=vStream.x,w=vStream.y/vHalfWidth,key=vStream.z,haze=vStream.w;
  float rise=t*6.31-(uClock-84.)*1.28;
  vec2 p=vec2(rise,key*51.);
  float crest=t<fanStart?sn(p):vCrest;
  float flow=sn(vec2(rise*1.78,key*91.+w*1.3)+.53*crest);
  float curl=sn(p*vec2(3.61,.43)+vec2(flow*.834,3.4*w+crest));
  float dx=w+.209*(crest-.5)+(.21+.43*haze)*(flow-.5)+.193*(curl-.5);
  vec3 grain=n3(vec2(rise*2.11,61.*key+dx*9.83)+.53*flow);
  float thread=grain.r;
  float pulse=.194+1.96*pow(sat(.71*crest+.66*flow+.26*curl-.279),1.61);
  float feather=.52-.31*haze*smoothstep(fanStart,.83,t);
  float alpha=vEnergy*pulse*(1.-smoothstep(feather,vRim,abs(w)));
  float billow=.46*flow+.32*curl+.14*thread;
  // Fine strips borrow the second channel of the thread texture. Only
  // the wider vapour needs an extra scale of turbulence and tinted edges.
  if(haze<.5){
    float vein=sd(dx,.269)*(.116+.73*thread+.214*grain.g);
    vein+=sd(dx,.067)*(.416+.62*flow);
    float swath=smoothstep(.31,.63,billow+.08*grain.g);
    gl_FragColor=vec4(vColour*(alpha*vein*(.547+.84*swath)),0.);
    return;
  }
  vec3 wisps=n3(vec2(rise*5.47,16.*dx+31.*key)+thread);
  float mist=wisps.r;
  billow+=.08*mist;
  float swath=smoothstep(.31,.63,billow);
  float fray=sd(billow-.53,.032)+.49*sd(mist-.62,.051);
  float plume=sd(dx,.404)*(.092+.68*thread+.249*mist);
  plume+=sd(dx,.067)*(.416+.62*flow)*.17;
  plume*=.47+.84*swath+.29*fray;
  plume+=sd(dx,.653)*(.11+.54*swath+.31*fray)*(.26+.74*mist);
  float line=sd(billow+.14*wisps.g-.624,.021)*smoothstep(.16,.78,wisps.b);
  // Let the gaps in the vapour reveal the filaments beneath it.
  float vapor=smoothstep(.20,.81,.41*flow+.34*mist+.36*grain.b);
  plume*=.144+1.218*vapor*vapor;
  plume+=sd(dx,.38)*line*(.19+.19*curl);
  plume+=line*sd(dx,.571)*1.37;
  float edge=smoothstep(.15,.79,.54*mist+.32*wisps.g+.28*flow);
  vec3 dye=mix(vColour,vec3(.516,1.21,1.03),.68*line);
  dye*=mix(vec3(.62,1.04,1.24),vec3(1.24,1.04,.643),curl);
  // In the unfolded portion a gauzy, cooler layer lets the bright ribs
  // read against both gold clouds and empty sky. Keep the gaps clear.
  float sheet=smoothstep(fanStart,.89,t);
  // Reuse the green and blue noise channels for broken edges and dust.
  float ripple=smoothstep(.32,.74,.42*grain.g+.37*wisps.g+.32*grain.b);
  float body=sd(dx,.58)*(.25+.75*swath)*(.27+.73*ripple);
  float light=plume*(.37+1.18*edge);
  float fleck=smoothstep(.77,.98,grain.g)*smoothstep(.49,.97,wisps.b);
  float dust=sheet*fleck*swath*smoothstep(.13,.59,abs(dx));
  float density=alpha*sheet*(1.94*body+.71*light);
  dye=mix(dye,vec3(.012,.96,.49),.29*sheet*(1.-line));
  light+=sheet*(light*(ripple-.62)*.73+.64*body);
  vec3 glow=dye*light+dust*vec3(1.2,1.9,1.49);
  if(uDiskCrown>0.){
    // Absorb just enough of the gold behind each fold to separate
    // near and far layers. The fine strands above stay additive.
    float depth=uDiskCrown*smoothstep(.18,.65,t);
    float fold=smoothstep(.33,.77,.49*wisps.g+.25*grain.b+.26*curl);
    float veil=sd(dx,.67)*(.32+.68*swath);
    density+=depth*(2.94*body+1.52*veil)*alpha;
    float grit=n3(vec2(rise*19.+flow,83.*dx+32.*key)+wisps.gb).g;
    float lace=smoothstep(.2,.79,.57*grit+.64*fold);
    glow+=depth*veil*(.08+1.82*fold)*lace*vec3(.02,1.14,.54);
    glow+=depth*fleck*ripple*sat(grit-.48)*vec3(.63,1.26,.87);
    glow*=mix(vec3(1.),vec3(.63,1.01,.72)+vec3(.19,.05,.42)*grain.b,depth);
    glow*=1.+depth*(grit-.5)*1.11;
  }
  gl_FragColor=vec4(glow*alpha,1.-exp(-density));
}
