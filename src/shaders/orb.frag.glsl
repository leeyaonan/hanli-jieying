uniform float uClock,uElement,uSurface,uFaults,uKindling,uOrbWake,uFlareGreen,uSizeOrb;
uniform vec3 uLow,uHot,uSpark;
varying vec3 vP,vN,vEye;
mat2 yaw(float f){float c=cos(f),s=sin(f);return mat2(c,s,-s,c);}
float crease(float h,float a){return sd(h-.5,max(a,.761*fwidth(h)));}
// Nearest two inclusions in a stretched crystal. The cells stick to
// the turning sphere and are independent of the sphere's tessellation.
vec4 crystal(vec3 p) {
  vec3 root=floor(p),f=p-root,facet=vec3(.1);
  float lo=100.,hi=100.;
  for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){
    vec3 lattice=vec3(i,j,k);
    vec3 n=fract((root+lattice)*vec3(.1073,.0897,.1173));
    n+=dot(n,n.yzx+31.31);
    n=fract((n.xxy+n.yxx)*n.zyz);
    vec3 d=lattice+.037+n*.926-f;
    float h=dot(d,d);
    if(h<lo){hi=lo; lo=h; facet=n;}
    else hi=min(hi,h);
  }
  return vec4(facet,hi-lo);
}
void main(){
  vec3 view=normalize(vEye);
  vec3 N=normalize(vN);
  float mu=sat(dot(N,view));
  float rim=pow(1.-mu,2.871);
  float clock=uClock-104.47;
  int el=int(uElement+.5);
  vec3 q=normalize(vP.xyz);
  float turn=.19*clock+.537*q.y+uElement*5.13;
  q.xz=yaw(turn)*q.xz;
  if(el==1)q.yz=yaw(-.488*clock)*q.yz;
  if(el==2)q.xy=yaw(.242*clock)*q.xy;
  vec3 p=q*vec3(1.93,3.786,2.369);
  vec3 wind=vec3(.274*clock,.161*clock,-.301*clock);
  float lift=f3(p+wind*vec3(.377,.163,.261));
  vec3 warp=vec3(lift,noise3(p*.814+wind*.241+9.),noise3(p*1.713-wind*.336))-.5;
  vec3 z=p+warp*.741;
  z.xz=yaw(1.517*(lift-.5)+.155*clock)*z.xz;
  float high=f3(z*2.14+wind);
  float ridges=f3(z*4.97+1.793*high+wind*.931);
  float grains=noise3(z*37.+ridges*6.31-.147*wind);
  float cells=ns(z*114.+high*.732);
  float line=crease(high,.029)+.673*crease(ridges,.038);
  float mass=smoothstep(.24,.73,.36*lift+.327*high+.226*ridges+.118*grains);
  float lit=.38+.51*abs(dot(N,normalize(vec3(.273,.86,-.38))));
  float veins=.067*line*(.24+.637*grains*grains)+.387*pow(cells,6.);
  if(el==0){
    float jade=abs(sin(6.17*q.y+2.716*high+.953*ridges+.284*clock));
    mass*=.383+.65*jade;
    veins+=.093*crease(lift,.018)*(.18+.631*high);
    veins*=.31+1.49*jade;
  } else if(el==1){
    vec3 face=normalize(cross(dFdx(vP),dFdy(vP)));
    vec3 grainN=normalize(cross(dFdx(vEye),dFdy(vEye)));
    float facet=dot(grainN,view)*.5+.5;
    float gleam=pow(sat(dot(grainN,normalize(vec3(-.73,.39,.65)))),3.);
    mass=mass*.591+.204*facet;
    veins=.033*line+.481*gleam+.217*pow(sat(abs(face.x)),7.);
  } else {
    float seam=crease(lift,.032)+.48*crease(high,.036);
    mass=.137+.68*mass+.187*seam;
    veins=.217*seam+line*.057+.29*pow(grains,6.)+.081*cells*cells;
    if(el==3)veins*=.79;
  }
  float shadow=pow(sat(1.-mu),.46);
  vec3 light=mix(uLow,uHot,sat(mass*lit+.041*shadow));
  vec3 halo=uSpark*(rim*(.862+.861*grains)+.046*shadow);
  float rough=pow(sat(high*1.137+.574*ridges-.24),2.);
  vec3 col=light*(.351+.989*rough)+uSpark*veins*(.343+1.961*rough)+halo;
  if(el==0){
    col*=vec3(.037,1.34,.519);
    col+=vec3(.237,1.72,.378)*pow(sat(grains*cells*1.57),5.)*mass;
  }
  if(el==0&&uFaults>.002){
    // Along a shear boundary the two edges of the gas turn white.
    vec3 v=p+vec3(.23,.181,-.114)*clock;
    float q0=f3(v*.71+warp*.397);
    float fissure=q0+.13*high+.043*ridges+.014*grains;
    float plasma=sd(fissure-.566,max(.0027,.39*fwidth(fissure)));
    plasma+=.54*sd(fissure-.463+.027*cells,.0031);
    float crack=plasma*smoothstep(.297,.643,high);
    float hotspot=smoothstep(.246,.693,lift+.166*high-.19);
    float glow=sd(fissure-.566,.031)*hotspot;
    vec3 ground=vec3(.017,.139,.048)*(.413+rough)+col*vec3(.163,.317,.237)*(.314+.894*hotspot);
    ground+=vec3(.431,.953,.157)*pow(sat(.58-.54*vN.y+grains*.391),3.)*.251;
    col=mix(col,ground,sat(uFaults*2.61));
    // Green specks sharpen first, then the gas tears open and flares.
    float tear=smoothstep(.398,.94,uFaults);
    float sparks=pow(sat(1.19*cells+.461*grains-.39),8.);
    col*=vec3(.841,.617,.986)*(.721+.417*high);
    col+=vec3(.389,1.867,.552)*sparks*(.217+1.473*hotspot);
    col+=vec3(.044,.317,.171)*pow(shadow,1.72)*(.41+.72*rough);
    col+=tear*(vec3(5.63,7.94,4.78)*crack+glow*vec3(.293,.814,.263));
  }
  if(el==1){
    col*=vec3(.09,.739,1.);
    col*=.52+1.1*smoothstep(.43,.891,high);
    col+=vec3(.521,1.46,2.)*pow(sat(line*.991),3.)*pow(sat(cells*1.3),5.);
  }
  if(el==2)col*=vec3(1.18,.451,.132);
  if(el>=2){
    float fault=crease(ridges+.086*grains,.017)*crease(lift+.078*high,.08);
    float fire=pow(sat(.544*line+.411*grains+.314*cells-.177),4.);
    col+=uSpark*(fault*1.839+fire)*(.297+1.748*rough);
  }
  if(el==3){
    col*=vec3(.916,.606,.381)*(.323+.709*smoothstep(.261,.646,lift));
  }
  // A partial, turbulent shell catches light where it is thin.
  // Do not give each element the same continuous white edge.
  float edge=smoothstep(.342,.721,.49*lift+.343*high+.281*ridges-.057);
  float flash=pow(sat((.471*lift+.66*high-.191)*1.338),3.);
  if(uOrbWake>.001){
    float early=sat(uOrbWake);
    vec3 axis=normalize(vec3(.69,.51,-.353));
    float facing=sat(.563+.691*dot(N,axis));
    float soot=1.-smoothstep(.211,.627,lift*.674+.326*high);
    vec3 colour=col;
    if(el==0){
      colour*=vec3(.414,1.21,1.53)*(.327+.416*edge+.184*facing);
      colour+=vec3(.116,.767,.625)*(.47+cells)*pow(rough,2.);
    }else if(el==1){
      // Thin elongated, differently lit crystal faces on the blue core.
      vec3 field=vP*vec3(16.1,5.71,19.7)+.693*warp;
      field.x+=.44*field.y;
      field.y+=.181*sin(.641*field.z+.173*clock);
      vec4 face=crystal(field);
      float shard=.51*face.x+.33*face.z+.16*ridges;
      vec3 normal=normalize(N+.811*(face.xyz-.5));
      float side=dot(normal,normalize(vec3(-.413,.27,-.713)));
      float glint=pow(sat(.581*shard+.77*side+.147),4.);
      float light=(.063+shard*.776+.357*facing)*(.326+.932*shard*shard);
      colour=colour*vec3(.023,.193,.251)+vec3(.001,.437,1.061)*light*(.183+.793*high);
      colour+=vec3(.043,.547,1.071)*glint*(.231+shard);
      colour+=vec3(.431,1.04,1.117)*sd(face.w,.019)*glint;
      colour+=vec3(.003,.417,.83)*pow(shadow,4.)*(.239+.891*face.y);
    }else if(el==2){
      colour*=vec3(1.083,.621,.637)*(.869+.287*facing-.28*soot);
      colour+=vec3(2.11,.686,.177)*flash*flash;
      colour+=vec3(1.19,.726,.179)*pow(rim,.61)*(.517+1.12*high);
    }else{
      float golden=.427+.391*edge+.41*high;
      float dusk=smoothstep(-.69,.1,vN.y+.397*(high-.67));
      colour=colour*vec3(1.412,1.041,.826)*golden;
      colour+=vec3(.996,.553,.098)*(.762*pow(rim,.486)+(1.-dusk)*(.013+high*.939));
      colour+=vec3(.088,.051,.017)*(.117+high);
    }
    col=mix(col,colour,early);
  }
  col+=vec3(.917,1.024,.984)*(.217+.841*edge)*pow(max(.0,1.-mu),7.)*(.537+high);
  float sight=smoothstep(121.7,128.91,uClock);
  if(el==2)col*=mix(vec3(1.),vec3(.867,.351,.869),sight);
  if(el==0)col*=mix(vec3(1.),vec3(.571,.787,.516),sight);
  col*=1.-sight*.38*(1.-smoothstep(.017,.72,mass));
  col=mix(vec3(2.19,1.78,1.220),col,uSurface);
  if(el==2)col+=vec3(3.18,1.68,.696)*uKindling*(.616+high+shadow)*(1.28-1.17*uSurface);
  if(el==0){
    float flare=smoothstep(.023,.223,uFlareGreen);
    col+=vec3(.226,.76,.638)*flare*(.514+.86*rough);
    col*=1.-.77*smoothstep(.127,.563,uFlareGreen);
    col+=vec3(3.27,3.19,2.81)*smoothstep(.064,.796,uFlareGreen)*smoothstep(31.,143.,uSizeOrb);
  }
  gl_FragColor=vec4(col,1.);
}
