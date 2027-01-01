uniform vec2 uVault;
uniform float uCrownShade;
uniform float uSkyReach,uUmbra,uJourney,uClock, uWeather, uDay, uAirSun, uAirRifts, uPointGlow, uAirRays, uGold, uRift, uVis, uFxTime;
uniform vec3 uAirShadow, uAirFire, uAirHaze, uSunVec;
varying vec3 vRay;
const float PI=3.14159265;
// The projected wind layers get very thin near the horizon. Suppress
// unresolved octaves around their mean instead of aliasing them into specks.
float skyDetail(vec2 p){
  float width=max(length(dFdx(p)),length(dFdy(p)));
  vec4 band=1.-smoothstep(vec4(.4),vec4(1.4),width*vec4(2.03,4.18,8.74,18.45));
  return f2(p,band);
}
float cloudLayer(vec2 uv, float evolution) {
  vec2 bend=n3(uv*.8+evolution*.6).rg-.5;
  vec2 p=uv+bend*.55;
  float a=skyDetail(p);
  float ridge=abs(skyDetail(turn*p*2.44+evolution*.32+8.15)-.48);
  float fine=1.-smoothstep(.4,1.4,37.*max(length(dFdx(p)),length(dFdy(p))));
  return a*.81+ridge*.37+mix(.5,sn(37.*p),fine)*.042;
}
void main() {
  vec3 ray=normalize(vRay);
  float above=ray.y;
  float storm=uWeather;
  float c=clamp(dot(ray,uSunVec),0.,1.);
  float eye=max(.04,.06+above);
  float gleam=pow(c,11.);
  float horizon=exp(-max(0.,above)*5.);
  vec3 clear=mix(vec3(.125,.341,.574),vec3(.82,1.,1.12),horizon);
  clear=mix(clear,vec3(.124,.293,.48),uDay*.18);
  vec3 night=mix(uAirShadow*.74,vec3(.139,.231,.273),horizon*horizon);
  vec3 sky=mix(clear,night,storm);
  vec3 direct=uAirFire*(pow(c,7.)*.39+pow(c,45.)*1.35+pow(c,255.)*3.25)*uAirSun;
  float time=uClock*.0058;
  // Intersect high and lower wind layers. Their drift, lighting and bases differ.
  vec2 wind=vec2(-time,time*.42);
  vec2 floorXZ=.00029*cameraPosition.xz;
  vec2 sp=ray.xz/(.133+.88*max(-.035,above));
  vec2 high=1.8*sp+floorXZ*.69+wind*.63;
  float upper=cloudLayer(high, time);
  float windowing=pow(c,20.);
  float suffuse=smoothstep(.15,.64,upper-.088*windowing);
  vec3 lit=mix(vec3(1.42,1.61,1.73),uAirFire*(.35+1.06*gleam),storm);
  vec3 shade=mix(vec3(.21,.39,.54),uAirShadow*.81,storm);
  sky+=direct*(1.-.72*suffuse);
  sky=mix(sky,mix(lit,shade,smoothstep(.28,.74,upper)),suffuse*.82);
  vec2 uv=sp*3.35+floorXZ+wind+vec2(8.5,-7.9);
  vec2 swirl=turn*vec2(ray.x,ray.z)*1.3;
  uv+=.33*n3(uv*.62+swirl+time*.63).xy;
  float low=cloudLayer(uv,time+10.);
  float threshold=mix(.469,.38,storm)+.124*windowing*uAirRifts;
  float coverage=smoothstep(threshold-.042,threshold+.167,low);
  vec2 dSun=normalize(uSunVec.xz/(.18+uSunVec.y)-sp+.00001);
  float shadeSample=skyDetail(uv+.24*dSun-time*.019);
  float cut=clamp((low-threshold)*3.6+(shadeSample-low)*.76,0.,1.);
  float rim=1.-smoothstep(.035,.49,cut);
  float flash=pow(c,5.)*uAirSun;
  vec3 deep=mix(vec3(.34,.49,.617),uAirShadow*.48,storm);
  vec3 nimbus=mix(deep,lit,.063+.937*(1.-cut)*(1.-cut));
  nimbus+=uAirFire*rim*(.081+flash*flash*1.12)*uAirRifts;
  nimbus*=.81+.48*(.4+upper*.72-low*.57);
  sky=mix(sky,nimbus,coverage);
  // Diffuse amber slit in the storm and dust below the cloud base.
  float radiance=(1.-coverage*.91)*(.28+1.1*windowing)*storm;
  sky+=uAirFire*radiance*flash*.98;
  sky+=uAirFire*pow(c,900.)*(1.-coverage*.85)*mix(8.,2.6,storm)*uAirSun;
  float column=sn(vec2(53.*atan(ray.x,ray.z+.000001),time));
  sky+=uAirFire*uAirRays*pow(column,4.)*gleam*(.09+.13*above);
  float horizonFog=1.-smoothstep(-.056,.11,above);
  vec3 hazy=mix(vec3(.65,.822,.931),uAirHaze*(.62+1.9*gleam),storm);
  sky=mix(sky,hazy,.77*horizonFog);
  sky=mix(sky,hazy*.37,1.-smoothstep(-.33,-.01,above));
  // Storm cover is densest over the valley. Broken horizontal slots
  // reveal a warm cloud base. Keep the light bounded ahead of bloom.
  vec2 az=normalize(ray.xz+vec2(.00002));
  float late=smoothstep(40.,44.,uFxTime);
  float slit=pow(max(0.,dot(az,normalize(vec2(-.255+.411*late,-.947)))),5.+19.*late);
  float rear=pow(max(0.,dot(az,normalize(vec2(-.25,.96)))),3.);
  float opening=sat(slit+.251*rear);
  float tear=f2(uv*vec2(.21,.41)+time*.064)*.59+low*.36+.112*(upper-.44);
  float gap=1.-smoothstep(.273,.545,tear);
  float brume=sn(uv*.546+time*.24);
  float bank=sn(vec2(ray.x-ray.z*.66,above*3.67)*3.3+time*.8);
  float line=exp(-abs(above-.109)*4.4)*(.61+.52*bank);
  float shafts=.84+.34*n3(uv*.65).r;
  float w=(.026+1.08*opening)*uAirSun;
  vec3 warm=uAirFire*(.006+.91*gap*gap)*(.16+line)*w;
  vec3 blue=uAirShadow*(.38+1.22*gap)+vec3(.011,.022,.028)*horizonFog;
  vec3 clouds=blue+warm*shafts*(1.-.597*smoothstep(.65,1.,uVis)*(1.-uRift));
  clouds+=uAirFire*gap*gap*.06*uVis*opening;
  clouds+=sky/(1.+sky*2.)*vec3(.021,.024,.026);
  if(uRift>.0001) {
    float band=.286+.02*sin(14.*ray.x+time)+.077*(brume-.48);
    float mark=exp(-abs(above-band)*4.93);
    float openingArea=smoothstep(.039,.88,opening)*(.67+.33*gap)*mark;
    float blades=pow(sn(az*18.4+time*.35),3.)+.45*pow(sn(az*83.+time*.4),2.9);
    float shaft=uAirRays*blades*(1.-smoothstep(.06,band+.11,above));
    float transmission=smoothstep(.09,.55,(.62-tear)*1.11+.39*mark);
    float gapLight=openingArea*(.19+1.14*transmission*transmission+.92*shaft);
    clouds+=uRift*gapLight*uAirFire*vec3(1.09,.886,.57)*uAirRifts*uAirSun;
    clouds+=uAirHaze*uRift*mark*(.061+.25*gap)*(.31+opening);
  }
  clouds=mix(clouds,uAirHaze*.238+uAirFire*(.024+.22*uRift)*opening,1.-smoothstep(-.153,.095,above));
  float lateGlow=exp(-abs(above-.392)*5.89)*pow(max(0.,dot(az,normalize(vec2(.16,-1.)))),14.);
  clouds+=uAirFire*lateGlow*late*storm*(.015+.311*gap+.24*brume)*uAirSun;
  float oblique=smoothstep(32.59,34.31,uFxTime)*(1.-smoothstep(35.16,36.69,uFxTime));
  clouds+=uAirFire*uAirSun*oblique*gap*(.142+.35*brume);
  sky=mix(sky,clouds,storm);
  sky+=vec3(.003,.009,.012)*uPointGlow;
  if(uUmbra>.0001){
    vec3 vapour=vec3(.003,.011,.032)*(.311+1.79*upper);
    vapour+=vec3(.009,.074,.139)*smoothstep(.363,.836,tear+low*.17);
    vec3 nightBlue=vapour+.163*sky*vec3(.569,.947,1.181);
    sky=mix(sky,nightBlue,uUmbra);
  }
  if(uJourney>.0){
    float lobe=pow(c,20.);
    float lineDay=smoothstep(-.165,.23,above);
    vec3 skyHigh=mix(vec3(.212,.42,.701), vec3(.049,.205,.485),smoothstep(.06,.581,above));
    vec3 plain=mix(vec3(.69,.842,1.),skyHigh,lineDay);
    float veil=smoothstep(.38,.706,upper)*(1.-smoothstep(.44,.767,upper));
    float m=smoothstep(.463,.699,low+.141*(upper-.52));
    float rimDay=smoothstep(-.079,.094,above)*(1.-smoothstep(.19,.71,above));
    vec3 clearSun=plain+vec3(1.46,.936,.539)*pow(c,10.)*.45;
    vec3 stratus=mix(vec3(1.03,1.,.914),vec3(.212,.287,.381),smoothstep(.54,.71,low+.069*(shadeSample-.3)));
    stratus+=uAirFire*(.4+lobe*.95);
    clearSun=mix(clearSun,vec3(.798,.89,1.03),veil*.27);
    clearSun=mix(clearSun,stratus,mix(.74,1.,rimDay)*m*(.17+.83*smoothstep(3.5,12.,uClock)));
    clearSun+=vec3(1.15,.894,.581)*(.49*lobe+.94*pow(c,245.)+13.*pow(c,4261.))*(1.-.74*m);
    float evening=smoothstep(33.,55.71,uClock)*(1.-storm);
    clearSun=mix(clearSun,clearSun*vec3(1.,.92,.834)*.88,evening*min(1.,.36+lobe));
    clearSun+=vec3(1.,.738,.487)*evening*(6.21*pow(c,5894.)+.571*pow(c,113.)+.91*pow(c,1721.));
    float duskMix=smoothstep(.08,.86,storm);
    sky=mix(sky,clouds*vec3(1.,1.04,.99),duskMix*.67);
    sky=mix(sky,clearSun,uJourney*pow(1.-storm,2.15));
    float shadow=smoothstep(60.,72.,uClock)*(1.-smoothstep(94.,110.,uClock));
    float midnight=exp(-abs(above-.316)*2.71);
    float mist=f2(.37*uv+.24*time+swirl*1.931);
    float relief=1.-smoothstep(.307,.686,mist+.31*(upper-.47));
    sky*=1.-shadow*midnight*(.854-.761*relief);
    sky=mix(sky,sky*vec3(.387,.65,.716)+.014*uAirHaze,shadow*opening*.681*smoothstep(.386,.656,mist));
  }
  // A bank of dense vapour behind the rising branches filters the
  // warm slit. Intersect a world-space canopy, keeping gaps in the cloud.
  if(uCrownShade>0.){
    vec3 delta=vec3(.0,1143.,.0)-cameraPosition;
    float along=max(.0,dot(ray,delta));
    vec3 radial=delta-ray*along;
    float overlap=exp(-.00000159*dot(radial,radial))*smoothstep(47.,697.,along);
    float ragged=.68+.31*smoothstep(.183,.684,tear+.39*brume-.17*low);
    float bankShade=overlap*ragged*uCrownShade;
    sky*=mix(vec3(1.),vec3(.011,.024,.061),bankShade);
  }
  // Where the shaft pierces the cloud base, light the same moving
  // wisps seen from every viewpoint. No camera-facing halo at the tip.
  float contact=uSkyReach+1.46*uVault.y;
  if(contact>.001 && above>.01){
    vec3 tone=mix(vec3(.129,.324,.716),vec3(.762,.377,.119),uVault.x);
    if(uVault.y>0.)tone=vec3(.263,.653,.396);
    float range=(1940.-cameraPosition.y)/above;
    vec2 hit=(cameraPosition.xz+range*ray.xz)*.0018;
    float d2=dot(hit,hit);
    if(range>0. && d2<10.){
      float lit=smoothstep(.082,.72,contact)*contact*(1.-.49*uCrownShade);
      float vapor=.25+.75*smoothstep(.17,.68,tear+.39*upper);
      float wake=f2(hit*vec2(3.17,4.56)+time*.16+low*1.14);
      float mist=exp(-d2*(1.43+1.05*wake))*vapor;
      float fleece=smoothstep(.28,.66,wake+.13*brume)*mist;
      sky+=lit*tone*vec3(.264,.349,.228)*(mist*.34+fleece*1.6);
      sky+=lit*tone*vec3(.845,.793,.521)*exp(-d2*9.1)*(.39+.56*upper);
    }
    // Looking almost vertically up, see light diffuse through the last
    // cloud layer well before the finite end of the column.
    if(above>.79){
      vec2 vault=cameraPosition.xz+ray.xz*((13200.-cameraPosition.y)/above);
      float cone=dot(vault,vault)*.000000314;
      if(cone<7.){
        float strand=f2(vault*.00126+2.46*upper+.43*time);
        float bed=smoothstep(.245,.756,strand+.22*(low-.34));
        float glow=exp(-cone*.934)*(.134+.96*bed);
        glow+=exp(-cone*6.2)*(.43+.91*upper);
        // Finish in a hot pocket with a softly broken cloud rim.
        glow+=exp(-cone*31.)*(1.47+1.07*bed);
        sky+=contact*tone*glow*smoothstep(.79,.921,above);
      }
    }
  }
  gl_FragColor=vec4(max(vec3(0.),sky),1.);
}
