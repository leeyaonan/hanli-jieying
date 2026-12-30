// Each family has one shared rising path and two later splits. The camera
// controls strip width and radiance, never a path, split or seed.
attribute vec4 aRand,aVary;
uniform float uDiskCrown,uDiskLift;
uniform float uClock,uCrown,uKnot,uBlossom,uBranchMix,uBranchPower;
varying vec4 vStream;
varying vec3 vColour;
varying float vEnergy,vHalfWidth,vRim,vCrest;
const float fanStart=.54;
struct Branch {
  vec3 root,elbow,shoulder,tip;
};
float spread(float t){return smoothstep(fanStart,.86,t);}
float rimClearance(){return smoothstep(268.,428.,uDiskLift);}
// Coordinates in a fixed frame rotated over the valley. The small counter-
// curves at the elbows keep the low forks apart from the more vertical ones.
Branch path(int arm){
  if(arm==0)return Branch(vec3(-6.,462.,12.), vec3(39.,874.,-81.),vec3(-643.,765.,-199.),vec3(-956.,1540.,-342.));
  if(arm==1)return Branch(vec3(6.,566.,-3.),vec3(91.,731.,56.),vec3(565.,871.,-106.),vec3(857.,1440.,-82.));
  if(arm==2)return Branch(vec3(-9.,573.,5.),vec3(-232.,861.,74.),vec3(-199.,1073.,201.),vec3(-668.,1741.,-72.));
  if(arm==3)return Branch(vec3(2.,604.,-9.),vec3(134.,915.,-96.),vec3(172.,1299.,-165.),vec3(523.,1701.,-354.));
  if(arm==4)return Branch(vec3(11.,528.,6.),vec3(62.,967.,-96.),vec3(-482.,1138.,-414.),vec3(-516.,1655.,-659.));
  return Branch(vec3(5.,581.,8.),vec3(-8.,807.,107.),vec3(284.,1259.,148.),vec3(687.,1591.,301.));
}
vec3 pointOnBranch(Branch b,float t,float arm,float split,float start,float lane){
  float clock=uClock-84.;
  float r=1.-t;
  vec3 v=b.root*r*r*r+3.*b.elbow*r*r*t+3.*b.shoulder*r*t*t+b.tip*t*t*t;
  float s=max(0.,(t-start)/(1.-start));
  float lead=smoothstep(.0,.11,s)*s;
  float seed=hash(arm+51.73);
  float side=mod(arm,2.)*2.-1.;
  float bend=sin(3.71*lead+.21*clock+arm);
  if(split>.5){
    float k=(split<1.5?1.:-1.)*(.77+.331*seed);
    vec3 separate=vec3(-side*304.,122.,(seed-.5)*543.)*k;
    v+=separate*(lead*(1.82-.82*lead));
    v+=vec3(97.*bend,52.*sin(lead*7.+arm),112.*k)*lead;
  }
  float turn=arm*2.62+clock*.62;
  float climb=t*5.24-.739*clock;
  vec2 wind=vec2(arm*29.14+.126*clock,climb);
  vec3 gust=n3(wind)-.5;
  gust+=.346*(n3(2.114*wind+16.21)-.5);
  float loose=smoothstep(.0,.45,t);
  v+=gust*(19.+123.*loose);
  v.xz+=vec2(sin(turn+t*7.1),cos(turn+t*5.3))*(14.+56.*loose);
  // Each daughter shares her parent's parcels up to the junction. Limit
  // high frequency motion on broad ribbons to avoid folding their edges.
  float filament=smoothstep(4.,10.,lane);
  float twist=10.73*t+6.2832*aRand.y-1.48*clock;
  vec3 noise=n3(vec2(193.*aRand.z+.212*clock,1.31*climb))-.5;
  noise+=.38*(n3(vec2(37.*aRand.w,3.1*climb)+.13*clock)-.5);
  vec3 spiral=vec3(sin(twist),.4*noise.z,cos(twist));
  float thickness=(.33+.67*loose)*(.264+1.53*filament)*(.04+.96*smoothstep(.0,.18,s));
  v+=(noise*(29.+67.*filament)+spiral*(19.+32.*aVary.z))*thickness;
  float lift=smoothstep(.11,.94,uCrown);
  lift+=.58*uDiskCrown*lift*(1.-lift)*smoothstep(.26,.61,t);
  // Unfurl the ends later than the stems, with a little lateral shear
  // as the disk rises underneath. The shear belongs to the valley.
  float swell=smoothstep(.28,.92,t);
  v.xz+=swell*vec2(72.*sin(.52*clock+arm+t*6.47),48.*cos(.39*clock+arm));
  v.xz*=.22+.78*lift;
  v.y=b.root.y+(v.y-b.root.y)*(.685+.315*lift)+uBlossom*(233.+41.*t);
  // Open the low arms earlier along the curve once the rim has
  // climbed. Keep the inner and outer streams at different slopes.
  float wing=uDiskCrown*rimClearance()*(1.-step(2.,arm));
  // Both junctions lie below .525. Expand along the parent coordinate
  // so daughters stay attached, even as the roots rise with the disk.
  float sheet=(lane-5.)*step(4.,lane)*(1.-step(7.,lane));
  if(t>fanStart){
    vec3 reach=v-(b.root+vec3(0.,233.*uBlossom,0.));
    float opening=wing>0.?smoothstep(fanStart,.86-.108*wing,t):spread(t);
    float rise=smoothstep(fanStart,.71+.06*seed+.069*wing,t);
    // Two outer folds turn around the spine at staggered depths.
    // Keep the 1.5 radius and 1.6 height profile while changing the
    // slope of the lower arms. Disk eddies are added after this step.
    float roll=19.4*t-.93*clock+1.42*arm+split;
    float phase=24.*t-1.17*clock+2.37*arm+split*1.56;
    float curl=(4.-2.58*uDiskCrown)*opening*(1.-opening)*(.168*sin(phase)+.076*gust.x+.24*sheet*sin(roll));
    vec2 radial=reach.xz*cos(curl)+vec2(-reach.z,reach.x)*sin(curl);
    opening-=opening*(1.-opening)*abs(sheet)*(.64+.29*sheet*cos(roll));
    rise-=rise*(1.-rise)*abs(sheet)*(.43-.32*sheet*sin(roll));
    v.xz+=radial*mix(1.,1.5,opening)-reach.xz;
    v.y+=reach.y*(1.6-1.)*rise;
  }
  if(uDiskCrown>0.){
    // Offset the two outer folds in depth around the central veil.
    float roll=14.*t-1.09*clock+1.63*arm+.89*split;
    float mantle=uDiskCrown*smoothstep(.26,.69,t)*smoothstep(.0,.16,s);
    float curl=sheet*mantle;
    v.xz+=curl*vec2(72.*cos(roll),118.*sin(.71*roll+arm));
    v.y+=curl*46.*sin(roll);
    // The end of a branch separates into irregular ribbons.
    v+=noise*mantle*(25.+32.*filament+39.*smoothstep(.66,.93,t));
    v+=mantle*vec3(64.*sin(roll*.44+arm),41.*cos(roll*.73),44.*gust.z);
    // This bend follows the parent coordinate even at both junctions.
    v.x+=side*wing*smoothstep(.38,.84,t)*(164.+51.*sin(turn+5.6*t));
  }
  return vec3(.878*v.x+.479*v.z,v.y,-.479*v.x+.878*v.z);
}
void main(){
  int arm=gl_InstanceID/40;
  int strand=gl_InstanceID-40*arm;
  float split=strand<18?0.:strand<30?1.:2.;
  float lane=float(strand-(strand<18?0:strand<30?18:30));
  // Retire whole filaments in a stable order. The two centre lines of
  // each limb stay together while its outer vapour peels away.
  float offset=lane<2.?.21:.52*aVary.y;
  float weight=smoothstep(offset,offset+.48,uBranchMix+uDiskCrown);
  if(weight<=0.){
    gl_Position=vec4(0.,0.,2.,1.);
    vEnergy=0.;vCrest=0.;vHalfWidth=1.;vRim=1.;vColour=vec3(0.);vStream=vec4(0.);
    return;
  }
  float id=float(arm);
  float start=split<.5?0.:split<1.5?.235+.104*hash(id+11.):.45+.075*hash(id+63.);
  float s=position.x;
  float t=mix(start,1.,s);
  Branch b=path(arm);
  float haze=step(4.,lane)*(1.-step(7.,lane));
  float upper=smoothstep(fanStart,.77,t);
  // Broader veils use a longer tangent footprint on the upper bend.
  float upperHaze=haze*upper;
  float stepT=mix(.014,.033,upperHaze);
  vec3 at=pointOnBranch(b,t,id,split,start,lane);
  vec3 back=pointOnBranch(b,max(start,t-stepT),id,split,start,lane);
  vec3 ahead=pointOnBranch(b,min(1.,t+stepT),id,split,start,lane);
  // The rim moves the whole fork, so it does not alter its tangent.
  vec3 bend=ahead+back-2.*at;
  float height=at.y-b.root.y-233.*uBlossom;
  at.y+=uDiskLift;
  vec3 sight=cameraPosition-at;
  vec3 eye=normalize(sight+.0001);
  vec3 direction=(ahead-back)*.5;
  vec3 side=cross(direction,eye);
  float span=length(side);
  vec3 axis=side/max(.001,span);
  float sine=span/max(.001,length(direction));
  float facing=smoothstep(.11,.64,sine);
  float spine=1.-step(2.,lane);
  float width=mix(9.+31.*aRand.z,91.+89.*aVary.x,haze);
  width=mix(width,17.+11.*aRand.w,spine);
  float wick=smoothstep(.77,.90,t);
  // Projected size changes continuously with lens and distance.
  float close=smoothstep(.78,1.48,1000.*projectionMatrix[1][1]/max(1.,length(sight)));
  width*=1.+upper*(.09+.37*spine+.36*haze+.19*wick)*(1.-.65*close);
  // Keep a wide central veil, compress the outer folds and faint filaments.
  float fine=step(7.,lane);
  float outer=haze*abs(lane-5.);
  width*=1.-upper*(.19*outer+.24*fine);
  float mantle=uDiskCrown*smoothstep(.18,.63,t);
  width*=1.+mantle*(.11*spine+.46*haze+.08*fine)*(1.-.54*close);
  width*=1.-.265*step(.5,split);
  width*=(.56+.94*sn(vec2(id+t*6.6-uClock*.943,aVary.w*24.)))*(1.-.69*t*t*t);
  float curvature=span*span/(.09+abs(dot(axis,bend)));
  float limit=min(.245*length(sight),1.04+(1.28-.53*upperHaze)*curvature);
  // At an inflection the curvature radius momentarily diverges.
  // Also taper across short projected chords to avoid a pointed fold.
  float foreshorten=upperHaze*width*stepT/max(.001,.081*span);
  float taper=limit*inversesqrt(limit*limit*(1.+foreshorten*foreshorten)+width*width);
  width*=taper*(.083+.917*facing);
  // Clip the faint fringe on large ribbons. Keep the bright core at
  // its original cross-section coordinate, even on the shorter strip.
  float fringe=mix(.61+.08*spine,.76-.084*step(.5,split),haze);
  vRim=mix(1.,fringe,upper);
  // Trim transparent tails on the broad lower strips. Preserve the
  // noise coordinates of the centre so the two stages never slide.
  vRim=mix(vRim,mix(.573,.705,haze)-.078*upper*haze,uDiskCrown);
  float rim=position.y*vRim;
  gl_Position=projectionMatrix*viewMatrix*vec4(at+axis*rim*width,1.);
  float flow=clamp(.15+.86*aRand.w+.052*id,0.,1.);
  vec3 hue=mix(vec3(.014,.451,1.131),vec3(.021,1.26,.37),flow);
  if(aVary.w<.187)hue=vec3(.17,.28,1.79);
  if(aVary.w>.839)hue=vec3(.985,1.132,.173);
  vColour=mix(hue,mix(vec3(.056,1.271,.946),vec3(.54,1.375,.286),aRand.y),spine);
  vec3 vapour=mix(vec3(.008,.613,.567),vec3(.021,1.11,.332),aVary.y);
  vColour=mix(vColour,vapour,haze*.87);
  vec3 jade=mix(vec3(.12,1.24,.74),vec3(.78,1.25,.39),aVary.z);
  vColour=mix(vColour,jade,upper*spine*.78);
  vec3 layer=mix(vec3(.012,.77,1.13),vec3(.26,1.04,.19),sat(.5*(lane-4.)));
  vColour=mix(vColour,layer,upperHaze*.64);
  // A pale crest separates each stem from its cooler veil.
  float ridge=upper*(1.-step(.5,lane))*(1.-.60*step(.5,split))*(1.-.76*close);
  vColour=mix(vColour,vec3(.93,1.38,.86),.84*ridge);
  float energy=smoothstep(.033,.78,uCrown)*weight*(1.-.821*uKnot);
  energy*=smoothstep(54.,301.,length(sight))*facing*(.26+.74*taper);
  energy*=smoothstep(.004,.14,s)*(1.-smoothstep(.68+upper*mix(.126,.043,step(.5,split)),.996,s));
  energy*=mix(1.,.697,step(.5,split))*(arm<4?1.:.491);
  float hollow=smoothstep(46.,332.,length(at.xz));
  // Share a finite amount of light near the trunk. Bright strands
  // survive here, but the wide vapour opens up only beyond the fork.
  energy*=mix(.51+.37*aVary.z,.21+.187*hollow,haze)+spine*.717;
  energy*=.089+.911*hollow;
  // Spread emission over the arc. Foreshortened sheets share the
  // same light budget rather than bleaching the centre on close passes.
  float veil=mix(.52,.65,haze)+1.04*wick;
  veil*=1.+.63*smoothstep(880.,1570.,height);
  energy*=mix(1.,veil*(1.-.41*close),smoothstep(fanStart,.65,t));
  energy*=1.+1.16*ridge+upper*(.15*outer+.17*fine+.116*haze);
  // Recover the light carried by the distant haze without widening it.
  energy*=1.+upperHaze*(.14+.15*wick)*(1.-close);
  if(uDiskCrown>0.){
    // Let the disk show through the stems. Foreshortened filaments
    // give way to cool translucent folds instead of bleaching the tips.
    vec3 green=mix(vec3(.008,.84,.94),vec3(.21,1.31,.371),aVary.y);
    vColour=mix(vColour,green,mantle*(.31+.38*haze-.12*spine));
    energy*=1.+mantle*(.48*haze-.15*spine+.19*fine-.18*close);
    energy*=1.-.48*mantle*fine*(1.-smoothstep(.78,.966,sine));
    energy*=1.-mantle*(.28+.21*spine)*smoothstep(.77,.93,t);
    float lower=1.-smoothstep(.26,.62,t);
    energy*=1.-uDiskCrown*lower*(.41+.18*close);
    energy*=1.-mantle*(.18+.12*spine)*close;
    energy*=1.+mantle*rimClearance()*(arm<2?.11:-.17);
    vColour*=mix(vec3(1.),vec3(.72,1.,.92),mantle);
  }
  vEnergy=energy*uBranchPower;
  // Interpolate the distance to the spine and the width separately.
  // Directly interpolating -1..1 kinks at the diagonal of a tapered quad.
  vHalfWidth=mix(mix(24.,128.,haze),max(.01,width),smoothstep(fanStart,.61,t));
  // Increase the flow coordinate only along the added length.
  vStream=vec4(t+.42*spread(t),rim*vHalfWidth,aRand.z,haze);
  // Interpolate the broad crest across the upper strip. Fine turbulence
  // and the original lower forks still sample the texture per fragment.
  vCrest=sn(vec2(vStream.x*6.31-(uClock-84.)*1.28,aRand.z*51.));
}
