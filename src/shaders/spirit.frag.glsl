uniform float uFxTime,uBreak,uClock,uVis,uGold,uWaves,uGroundLight,uPointGlow,uSize;
uniform vec3 uHero,uAirHaze;
uniform vec3 uCore,uDepth,uEdge,uHair,uGilt,uFlesh,uEye;
uniform float uOpacity,uSkinOpacity,uHairLight,uGiltLight,uFresnel,uFresnelPower,
 uFormLight,uScattering,uFlow,uFlowScale,uFlowSpeed,uDust,uHemLow,uHemHigh,uBreathe,uEyeLight;
uniform float uBlink,uPatterns,uFiligree,uHairContrast,uCrossLight,uFalloff,uScatterDust;
varying vec4 vProfile,vFacets,vCarve;
varying vec4 vMouth;
uniform float uFaceShade,uBrowLight,uFaceDust,uCry;
varying vec3 vN,vP,vBase,vWeave,vForm,vRelief;
void main() {
  float t=uFxTime;
  vec3 p=vP;
  vec3 base=vBase;
  vec3 world=uHero+p*uSize;
  vec3 V=normalize(cameraPosition-world);
  vec3 N=normalize(vN);
  float isHair=vWeave.r,gilt=vWeave.g,skin=vWeave.b;
  float palm=vForm.g,sleeve=vForm.b,cloth=vRelief.b;
  float handOrFace=max(palm,skin);
  float release=smoothstep(41.34,45.27,t);
  float cool=smoothstep(21.,28.,t)*(1.-smoothstep(41.54,43.84,t));
  float train=(1.-smoothstep(-.736,-.184,p.z))*smoothstep(16.4,23.,t)*(1.-smoothstep(33.,37.,t));
  // Behind the belt the train sweeps back into the mist. Viewed
  // from the terrace it should dissolve with the rest of the hem.
  train*=1.-smoothstep(-.19,.57,V.z);
  float lower=smoothstep(uHemLow,uHemHigh,p.y+.54*train+.168*(ns(p*5.+uClock*.063)-.5));
  float depart=0.;
  if(uBreak>.0001) {
    vec3 loc=base*vec3(5.,3.8,5.)+vec3(.0,-t*.16,.0);
    float erosion=.22*(p.y+.32)+.34*f3(loc)+.149*(1.-sleeve)+.041*ns(p*25.);
    depart=1.-smoothstep(uBreak-.059,uBreak+.064,erosion);
    if(depart>.99)discard;
  }
  if(lower*uVis<.005)discard;
  #ifdef COVERAGE_ONLY
    gl_FragColor=vec4(0.,0.,0.,1.);return;
  #endif
  // Form before surface ornament. The normals and lid selection are from
  // the posed, scanned surface. No face features are traced in screen space.
  float nv=sat(dot(V,N));
  float h=(base.y-1.24)*.866025+(base.z+.052)*.5+1.24;
  float jaw=smoothstep(1.02,1.19,base.y)*(1.-smoothstep(1.38,1.49,h))*(1.-smoothstep(.108,.24,abs(base.x-.064)));
  float f=pow(1.-nv,uFresnelPower)*(1.-.95*jaw);
  vec3 key=normalize(vec3(-.79,.65,.34));
  vec3 bounce=normalize(vec3(.64,-.43,.55));
  float sun=sat(.22+.83*dot(N,key));
  float fold=sat(.47+1.09*(vRelief.x-.44));
  float second=pow(sat(dot(N,bounce)),2.);
  float broad=pow(max(.0,1.0-nv),1.45)*(1.-.72*jaw);
  float glint=pow(sat(dot(N,normalize(V+key))),26.);
  float shade=.502+.42*fold+.156*second;
  float breath=1.+uBreathe*(sin(t*1.21)+.4*sin(t*2.53));
  vec3 cold=mix(uDepth,uCore,smoothstep(.08,1.2,p.y)*.74+.13);
  vec3 interior=mix(cold,uFlesh,skin*.81+palm*.58);
  interior*=shade*(.48+uFormLight*(2.4*sun+.79*second));
  interior+=uEdge*(uFormLight*(.148*broad+.034*second+.118*glint));
  // Light reflected by the valley enters the negative space between arm and
  // chest. The amount follows the unposed folds and the vertex division.
  float drape=1.-max(max(palm,isHair),max(skin,sleeve));
  float robeMask=drape*smoothstep(.31,.68,base.y)*inversesqrt(1.+max(0.,abs(base.x)-.46));
  float drapeRim=smoothstep(.19,.43,abs(base.x-.039));
  float crook=1.-smoothstep(.15,.75,abs(base.y-.738));
  float inward=smoothstep(-.34,.08,base.z);
  float support=sat(1.-abs(base.y-.45)*2.13);
  float underarm=(drape*drapeRim*.74+.35*sleeve*sat(1.-(base.z+.06)*3.7))*crook;
  float clothRidge=smoothstep(.53,.85,vRelief.x);
  float crossed=abs(abs(base.x-.04)-(.063+.59*(base.y-1.054)));
  float crossover=(1.-smoothstep(.024,.089,crossed))*robeMask*inward;
  float border=(1.-smoothstep(.002,.009,abs(crossed-.061)))*robeMask*inward;
  float braid=sn(vec2(base.x*133.,base.y*25.));
  interior=mix(interior,uDepth*(1.07+.43*fold),robeMask*inward*(.38+.53*cool));
  interior+=uGilt*.093*border*(.19+.71*braid);
  interior+=uEdge*(uCrossLight*(.096*underarm+.148*crossover*(.46+.82*braid)+.21*clothRidge*support*drape)*(.32+.81*fold));
  interior+=uCore*(.15+.43*uWaves)*breath;
  vec3 n=base*uFlowScale;
  vec3 grain=vec3(n.x*1.68,n.y*.58-uFlowSpeed*t,n.z*1.74);
  float high=ns(grain*11.7);
  float coarse=f3(grain);
  vec3 warp=grain+.45*vec3(coarse,high*.18,coarse);
  float stream=f3(warp*2.12);
  float folds=pow(sat(1.-abs(stream-.49)*25.),2.)*smoothstep(.35,.64,coarse);
  float roots=base.x-.066;
  float front=(base.z+.052)*.866-.5*(base.y-1.24);
  // Local coordinates in the plane normal to the pull of the upper knot.
  // Keep the original projecting temple lock distinct from the combed crown.
  float bang=smoothstep(.288,.327,front)*(1.-smoothstep(-.08,.011,roots))*smoothstep(1.4,1.63,h);
  float scalp=h-1.493+.448*front;
  float comb=atan(roots+.041*front+.037*sin(5.2*(front-.156)),scalp)*.428;
  float nearEar=smoothstep(.135,.234,abs(roots))*(1.-smoothstep(.07,.235,front));
  float earShade=(1.-smoothstep(.84,1.23,length(vec2((h-1.456)/.143,(front-.004)/.096))))*nearEar;
  float parting=smoothstep(1.49,1.743,h)*(1.-vRelief.y);
  float sideHair=roots+.035*sin(5.3*base.y+base.z*4.2)+.14*front;
  float strand=mix(sideHair,comb,parting);
  float sweptBack=smoothstep(1.54,1.714,h)*smoothstep(.085,.212,front);
  float swipe=roots-.009+.09*(h-1.67);
  float fan=atan(swipe,max(.024,h-1.604+.071*front))*.281;
  strand=mix(strand,fan+.038*sin(7.*h+6.*swipe),.87*sweptBack);
  // The frontal locks have a softer cross section than the back knot.
  // Bend the tangent field around the part into the two temple locks.
  float sweptCap=smoothstep(1.586,1.781,h)*smoothstep(-.13,.198,front);
  float channel=roots+.012+.093*front;
  float sideSweep=channel/sqrt(channel*channel+.0014);
  float offsetArc=h-1.683+.19*(.34-front);
  float travel=channel*(1.-.67*offsetArc)-.219*offsetArc*sideSweep;
  travel+=.013*sin(14.*h+7.*front+.89*sin(11.*channel))-.11*front;
  strand=mix(strand,travel,.77*sweptCap);
  float across=mix(base.y,front-.52*h,parting);
  float arch=smoothstep(.18,.73,vMouth.w);
  // A separate tangent basis for each combed lock. At the part the
  // strands turn out of the plane of the crown before dropping vertically.
  float sweep=mix(-.066,.09,smoothstep(-.012,.033,roots));
  vec2 fore=vec2(roots-sweep,(h-1.591)*.91);
  float radius=length(fore)+.019*sin(12.*roots);
  float wave=atan(fore.x,max(.001,fore.y));
  float foreStrand=radius+.009*sin(wave*1.28+radius*5.);
  foreStrand+=.036*front+.013*sin((roots-.73*front+h)*15.);
  foreStrand=mix(foreStrand,travel,smoothstep(1.751,1.871,h));
  float warpHair=strand+.021*sn(vec2(strand*4.1,across*3.6))+.006*sn(vec2(strand*9.,across*6.7));
  float flowBand=sn(vec2(warpHair*30.+sin(across*12.)*.21,across*3.87));
  float lockBand=.58*sn(vec2(foreStrand*57.,wave*1.18))+.42*sn(vec2(foreStrand*133.,wave*1.52));
  flowBand=mix(flowBand,lockBand,arch);
  warpHair=mix(warpHair,foreStrand,arch);
  vec2 group=vec2(warpHair*59.,across*2.46);
  float fiber=sn(group);
  float filaments=pow(sat(.94*fiber+.39*sn(group*vec2(6.4,2.))),3.)*.71+.4*sn(group*vec2(13.,1.27));
  float lines=folds*(.13+.32*vRelief.z+.64*sleeve)*(1.-handOrFace);
  float salt=ns(base*238.+.16*t);
  float nano=ns(base*744.+.065*t);
  float speck=smoothstep(.74,.943,salt)*smoothstep(.31,.82,high);
  speck+=smoothstep(.765,.93,nano)*.57;
  float points=smoothstep(.69,.9,salt)*smoothstep(.39,.77,ns(base*47.+.27*t));
  float arcLight=pow(sat(.96-.89*nv),2.3);
  float spray=sat(.219+clothRidge*.33+1.2*arcLight+.212*sleeve+.279*skin);
  float shimmer=pow(sat(.053+1.017*sn(vec2(warpHair*63.,across*3.43))+.26*sn(vec2(warpHair*310.,across*3.1))),4.);
  float hairFleck=.073+.64*filaments+.31*shimmer+.152*clothRidge;
  float stripe=sn(vec2(warpHair*190.+high*.21,across*4.53));
  float strandInk=smoothstep(.392,.8,hairFleck+.245*(stripe-.58));
  strandInk*=.661+.55*stripe;
  isHair=smoothstep(.18,.81,isHair+.391*(flowBand-.5)*sweptBack*uPatterns+.152*(stripe-.46)*sweptBack*uPatterns);
  float feathery=sn(vec2(warpHair*524.+front*.55,across*3.43));
  float catchLight=smoothstep(1.5,1.83,h)*smoothstep(.008,.21,front);
  float sparkHair=smoothstep(.47,.86,feathery+.21*salt);
  float crest=sat(.56*strandInk+.331*shimmer+.369*stripe+.335*feathery);
  float litLock=pow(sat(crest),3.51)*.96+.116*feathery+.113*stripe+.053+.126*shimmer;
  litLock+=.409*catchLight*sparkHair+.169*bang*stripe+.914*speck;
  float strandGradient=length(vec2(dFdx(warpHair),dFdy(warpHair)));
  litLock=mix(litLock,.589+.66*speck,smoothstep(.002,.014,strandGradient)*.56);
  float hairBeams=mix(.72,litLock,sat(uHairContrast)*uPatterns);
  float rootShade=1.-.87*(1.-smoothstep(1.654,1.786,h))*sweptBack*(1.-arch);
  float silk=.054+.102*sun+.056*broad+.28*hairBeams+.82*flowBand*flowBand+.12*fiber;
  vec3 locks=silk*(.24+.94*flowBand+.31*stripe)*uHair*uHairLight*shade*rootShade;
  locks+=uHair*uHairLight*arch*(.052+.57*flowBand+.224*fiber)*(.23+.94*fold+.41*clothRidge);
  locks*=1.-.39*pow(sat(1.-N.y),3.)*arch;
  locks*=1.-.65*earShade;
  // A dark root between the locks gives the crown a direction. Let only
  // individual fibres catch the corona, especially on the windward side.
  float filament=.81*pow(sat(.54*stripe+.56*feathery+.1*high),3.1);
  float combed=smoothstep(1.41,1.63,h)*smoothstep(.011,.23,front);
  locks*=mix(1.,.469+.436*flowBand+.013*filament,combed*uPatterns);
  float knotLight=.33+.67*smoothstep(.24,.76,flowBand);
  locks+=uHair*uHairLight*(filament*knotLight+.74*speck)*(.095+.188*combed)*uPatterns;
  locks+=uEdge*combed*(.061+.167*filament)*broad;
  float swept=smoothstep(.09,.619,h-1.24)*smoothstep(-.139,.168,front);
  float fromAbove=pow(sat(dot(N,normalize(vec3(-.53,.81,.31)))),2.);
  float glowHair=smoothstep(7.,11.,t)*(1.-smoothstep(32.1,36.,t));
  float fleck=smoothstep(.553,.936,salt+.233*stripe+.093*high);
  float scaleHair=pow(sat(.864*filament+.51*stripe+.29*feathery),2.571);
  locks*=1.+swept*(-.217+.456*glowHair+.644*fromAbove);
  locks+=uHair*uHairLight*swept*(.061+1.116*glowHair)*(.081+1.53*scaleHair)*(.032+1.92*fleck*fleck)*uPatterns;
  float sheenGold=.163+.786*flowBand+.461*stripe+.814*fromAbove;
  locks*=mix(1.,.284*sheenGold*sheenGold+.054,uGold*.923);
  float lockSide=arch*smoothstep(-.009,.175,-roots)*(1.-smoothstep(.184,.275,-roots));
  float lockRim=smoothstep(.256,.354,front)*(1.-smoothstep(1.702,1.81,h));
  float crestBeam=lockRim*lockSide*(.022+.494*filaments+.394*flowBand*flowBand+.551*scaleHair);
  locks+=uHair*uHairLight*(.128+.338*uGold)*crestBeam;
  // The swept-back locks sit behind the temples. Keep them translucent,
  // separating the narrow front strands from the brighter outer contour.
  float behind=1.-smoothstep(.048,.229,front);
  float temple=smoothstep(.115,.247,abs(roots+.016))*smoothstep(1.146,1.376,h);
  temple*=1.-smoothstep(1.602,1.822,h);
  locks*=1.-behind*temple*(.25+.24*(1.-broad));
  vec3 dressed=mix(interior,locks,isHair);
  // Narrow gilt bindings turn down from the raised shoulder embroidery;
  // the two robe edges cross in the negative space between the front locks.
  float seamX=abs(base.x-.047);
  float stole=seamX-(.325-.029*smoothstep(.68,1.26,base.y)+.017*sin(base.y*6.4));
  float binding=(1.-smoothstep(.022,.046,abs(stole)))*inward*(1.-handOrFace);
  binding*=smoothstep(.27,.64,base.y)*(1.-smoothstep(1.2,1.318,base.y))*(1.-isHair)*(1.-sleeve);
  float rib=abs(stole+.018)*1.18;
  float threading=.81+.13*braid+.06*sin(365.*stole+5.*coarse);
  float metal=smoothstep(.235,.913,gilt)*(.027+.973*smoothstep(.457,.673,fold));
  metal=max(metal,binding*threading*smoothstep(.184,.53,fold));
  float pleat=abs(abs(base.x-.035)-(.101+.435*(base.y-1.015)));
  float collar=robeMask*inward*(1.-smoothstep(.001,.209,pleat));
  dressed=mix(dressed,uDepth*(.63+.54*fold),.73*collar);
  dressed+=uEdge*collar*(.058+.251*clothRidge+.271*border)*uCrossLight;
  dressed+=uGilt*uFiligree*binding*(.25+.91*(1.-smoothstep(.001,.005,rib)));
  float cord=metal*(.72+.28*smoothstep(.12,.99,fold));
  vec3 thread=uGilt*(.26+.56*sun+.66*fold+1.22*glint)*uGiltLight;
  dressed=mix(dressed,thread,cord);
  dressed+=uGilt*metal*uFiligree*(.13*clothRidge+.73*points);
  float aura=uFresnel*f*(.64+.35*fold+.37*isHair)*breath;
  aura+=uFresnel*.077*broad*clothRidge*(1.-handOrFace);
  aura*=1.-skin*.81*smoothstep(.15,.855,-N.y);
  aura*=1.-.78*isHair*parting*smoothstep(.04,.19,front);
  vec3 energy=dressed+mix(uEdge,uGilt,gilt*.82)*aura;
  energy+=uEdge*uPatterns*(uFlow*(lines*1.46+.123*coarse+.19*filaments*isHair)+uDust*speck*spray*(1.91+.7*f));
  energy+=uEdge*points*uScatterDust*(.21+.93*spray+.5*arcLight+.72*gilt)*uPatterns;
  // The broad normal travels with the head. Local sky visibility excludes
  // the moving hands and sleeves. Posed normals still respond to the valley.
  float portrait=sat(vProfile.x)*(1.-isHair)*(1.-sat(gilt));
  float bridge=abs(roots+.016-.018*(h-1.417));
  float altitude=h-1.24;
  vec3 plane=normalize(vFacets.xyz+vec3(0.,0.,.0001));
  float skyLight=sat(vFacets.w);
  float slopeX=abs(plane.x);
  float underside=sat(-plane.y);
  float underJaw=(1.-smoothstep(.006,.086,altitude))*smoothstep(.02,.88,underside);
  float wing=smoothstep(.106,.196,bridge);
  float ridge=max(0.,2.*fold-1.);
  float lee=sat(.59*skyLight+.41*fold);
  // The high key grazes the cheekbone. Only the return from the
  // valley reaches the outside of the opposite cheek at full strength.
  float leftTurn=sat(dot(plane,normalize(vec3(-.746,.681,.238))));
  float rightTurn=sat(dot(plane,normalize(vec3(.891,.46,.036))));
  float sidelighting=.675*leftTurn+.446*rightTurn;
  float reflected=sat(dot(N,normalize(vec3(-.57,-.53,.539))));
  float caustic=pow(sat(1.-nv),2.914);
  float edges=(.064*caustic+.012*wing)*(.28+.72*lee);
  float lift=(1.-smoothstep(.124,.299,altitude))*(.44+.56*smoothstep(.003,.069,altitude));
  float lit=.032+.085*lift+.023*wing+.02*sun;
  lit+=uFormLight*(.851*sidelighting+.023*reflected+.038*glint+.103*ridge);
  lit*=mix(.451,1.167,lee);
  float nasal=sat(vMouth.z);
  float planeEdge=smoothstep(.24,.67,slopeX);
  // The front plane of the nose is in shadow. Let reflected light escape
  // through the sides of the bridge, the rounded alae, and the lip.
  float basal=1.-smoothstep(.178,.272,altitude);
  float nasalBase=(1.-smoothstep(.167,.218,altitude))*nasal;
  vec3 tears=mix(uEdge,vec3(.86,1.,.97),.57);
  float glitter=pow(sat(.748*salt+.53*high+.28*fold),4.314);
  float splitLight=.067+.711*glitter+2.316*speck;
  float innerLight=.112+.131*lift+.025*smoothstep(.055,.18,bridge);
  vec3 flesh=mix(uDepth,uFlesh,.778)*innerLight*1.81;
  float jawFall=1.-.62*(1.-smoothstep(.003,.12,altitude));
  float reliefLight=mix(.46,1.,smoothstep(.16,.68,slopeX));
  // Let the upper bridge receive the sky that lights the cheek.
  // The dome of the nose turns away from it at the lower end.
  float skyward=smoothstep(-.15,.31,plane.y);
  float upperBridge=smoothstep(.159,.292,altitude);
  float fall=nasal*(.764-.226*upperBridge*skyward);
  float normalLight=lit*lit*(1.-fall)+.032*reliefLight*nasal+.021*nasal*upperBridge+.018*nasalBase*(.56+.44*skyward);
  flesh+=uEdge*uFaceShade*(1.018*normalLight*breath+edges*.73+.031*sun*sun*(1.-.882*nasal))*(.32+.68*skyLight)*jawFall;
  flesh+=uEdge*uFresnel*(.019*broad+.163*caustic)*(.31+lee)*jawFall;
  flesh+=uEdge*nasal*planeEdge*(.016+.055*glitter)*(.38+basal*.62);
  float groove=1.-smoothstep(.006,.041,bridge);
  flesh*=1.-.162*nasalBase*groove;
  float boneEdge=(1.-smoothstep(.204,.294,altitude))*smoothstep(.176,.204,altitude);
  float ridgeReflection=sat(dot(plane,normalize(vec3(-.467,.833,.31))));
  flesh+=uEdge*nasal*boneEdge*(.011+.081*ridgeReflection*ridgeReflection)*skyLight;
  flesh+=tears*vCarve.x*(.112+2.741*splitLight)*(.063+.973*smoothstep(.001,.028,bridge));
  float turn=smoothstep(.002,.056,altitude)*(1.-smoothstep(.056,.095,altitude));
  flesh+=uEdge*turn*(1.-wing)*(.011+.016*lee);
  flesh+=tears*nasalBase*basal*(.023+.14*speck)*smoothstep(.68,.91,underside);
  flesh+=tears*nasal*planeEdge*(.058*glitter+.311*speck)*smoothstep(.008,.042,bridge)*(.41+.61*basal);
  float lip=sat(vMouth.y)*(1.-sat(vMouth.x));
  float cleft=sat(vMouth.x);
  flesh*=1.-sat(cleft*(.163+.869*uCry));
  flesh+=uEye*.044*lip*uCry;
  // The wet line on the lip remains thin as the mouth opens.
  float relax=smoothstep(.092,.68,uCry);
  float lipGlint=mix(.631,.04,relax);
  flesh+=tears*((.16+1.516*splitLight)*lipGlint)*vCarve.y;
  flesh+=tears*lip*splitLight*ridge*(.521-.41*relax);
  // Bright inclusions inside the glass. Smooth the smallest ones in
  // proportion to the footprint of the surface, not to distance alone.
  vec3 field=base*89.;
  vec3 cell=floor(field);
  vec3 offset=.6*(vec3(hash(dot(cell,vec3(39.,87.,21.))),hash(dot(cell,vec3(54.,61.,18.))),hash(dot(cell,vec3(65.,23.,51.))))-.5);
  float dist=length(fract(field)-.5+offset);
  float pulseDust=.5+.5*sin(t*1.22+dot(offset,vec3(36.,87.,42.)));
  float blur=min(.31,length(fwidth(field))*.382);
  float dust=(1.-smoothstep(.012,.163+blur,dist))*(.73+.69*pulseDust)*.189/(.189+blur);
  dust*=smoothstep(.269,.789,.58*high+.42*salt);
  // The lips and jaw move at different rates. Don't stretch a crystal
  // across the dark opening between them during the roar.
  float emission=1.-uCry*sat(2.72*vMouth.y);
  emission*=1.-.81*underJaw;
  flesh+=tears*uPatterns*uFaceDust*(1.-.924*uGold)*emission*(.96*speck+.82*points+17.29*dust+.046*(high-.51));
  flesh+=uEdge*(.017*uWaves+.014*glint);
  flesh+=uEdge*lift*.009*(1.-.55*nasal)*(1.-.63*uBlink);
  flesh=mix(flesh,uDepth*.16+uFlesh*.226,underJaw*.13);
  energy=mix(energy,flesh,portrait);
  // The sculpted upper lid opens over the iris, leaving a fine glint
  // along the lower edge. The brow catches more light towards the temple.
  float lid=sat(vForm.x),brow=sat(vProfile.z);
  float glimmer=.153+.362*fold+.196*sun+.27*glint+.226*high+.349*salt;
  float ignite=smoothstep(.01,.85,uBlink);
  float aperture=sat(vProfile.y+.09*lid);
  float corner=smoothstep(.092,.151,bridge);
  float cilia=sn(vec2((bridge-.42*altitude)*623.+.21*high,altitude*278.+t*.09));
  float flicker=smoothstep(.561,.91,cilia+.179*salt);
  float sparkle=.69*points+1.94*speck+.312*flicker;
  energy*=1.-.54*aperture*(1.-.277*ignite);
  energy*=1.-.594*vCarve.z*(1.-ignite);
  float arc=smoothstep(.044,.094,bridge);
  float hairs=pow(brow,1.727)*(flicker*flicker+.82*points);
  float crestLight=pow(brow,4.54)*(.82+fold+sparkle)*(.174+.81*arc);
  energy+=tears*uBrowLight*glimmer*(.853*crestLight+1.723*hairs*(1.-.687*arc))*(1.-.34*ignite);
  float lashes=pow(lid,1.19)*(.874*speck+1.27*flicker*flicker);
  float caustics=pow(lid,5.51)*(.734+.921*arc+.218*salt+sparkle);
  energy+=tears*uEyeLight*glimmer*(.971-.914*ignite)*(.931*caustics+1.276*lashes);
  // Shade the exposed part of the eye in the local frame of the head.
  // The sclera catches a cold edge, the iris refracts the brighter sky.
  // Keep the glint below the closing lid and keep its centre dark enough
  // to see the direction of the gaze after bloom.
  float flashLid=smoothstep(17.89,18.21,t)*(1.-smoothstep(18.32,20.56,t));
  float lookDown=smoothstep(22.61,26.75,t)*(1.-smoothstep(32.21,34.13,t));
  vec2 sheen=vec2(bridge-.0878,altitude+.006*roots-.2802+.001*flashLid+.0016*lookDown);
  float pupil=length(sheen*vec2(.99,.951));
  float core=1.-smoothstep(.003,.017,pupil);
  float iris=1.-smoothstep(.009,.017,pupil);
  float crescent=exp(-pow(abs(pupil-.0116)*388.,2.))*(1.-smoothstep(-.009,.002,sheen.y));
  float intensity=uEyeLight*ignite*(1.216+.63*uWaves);
  float exposure=pow(aperture,1.29);
  float reflection=exposure*(.039*core+1.921*crescent*(.67+.59*high)+.012*high);
  float gleam=pow(aperture,3.46)*(.014+.092*corner);
  float wetEdge=pow(sat(4.*aperture*(1.-aperture)),5.81);
  wetEdge*=smoothstep(.64,.972,aperture+vCarve.z*.63+.24*lid);
  float roll=smoothstep(.276,.285,altitude);
  float upper=smoothstep(.531,.955,vCarve.z);
  vec3 stormEye=mix(uEdge,uEye,.066+.92*flashLid);
  energy*=1.-upper*(.13+.71*ignite);
  energy+=tears*upper*(.113+1.1*speck+.61*flicker)*(.21+.79*ignite);
  float tearEdge=upper*corner+smoothstep(.23,.88,aperture)*corner;
  energy+=stormEye*intensity*(gleam+.078*corner*corner*upper);
  energy+=uEdge*intensity*tearEdge*(.028+.832*speck+.59*points+.221*flicker);
  energy+=uEye*flashLid*intensity*(.098*upper+.086*aperture)*(.36+corner);
  energy+=tears*intensity*(.091+2.52*speck+sparkle)*pow(lid,3.76)*(.31+.084*fold);
  energy+=uEdge*intensity*(.049+1.51*corner)*roll*aperture*(.264+sparkle);
  energy+=uEdge*intensity*corner*vCarve.z*(.065+.735*speck+.229*flicker);
  energy+=uEdge*intensity*vCarve.z*(.008+.018*arc);
  energy+=uEdge*(.014+.135*ignite)*wing*portrait*lee*smoothstep(.027,.124,altitude);
  energy+=uEye*(uEyeLight*ignite*.51+.25)*max(aperture,lid)*points*uPatterns;
  float catchSky=smoothstep(.96,.996,sat(dot(N,normalize(vec3(-.36,.34,.871)))));
  energy*=1.-ignite*exposure*iris*.868;
  energy+=tears*intensity*wetEdge*(.046+.176*high+.92*speck+.148*flicker);
  energy+=uEye*intensity*exposure*(.125+.146*flashLid)*(1.-.718*iris);
  energy+=stormEye*intensity*(reflection+exposure*iris*(.083+.235*catchSky));
  vec3 jadeLight=mix(uEdge,uEye,.214+.76*flashLid);
  energy+=jadeLight*intensity*exposure*core*(.086+.132*flashLid+.126*uGold+.042*sparkle);
  energy*=1.-.44*sleeve*(1.-sun);
  energy*=1.-.179*(1.-palm)*cloth;
  energy*=1.-.184*palm;
  energy*=1.-.52*sleeve*(1.-metal);
  energy*=mix(vec3(1.),vec3(.46,.67,.99),cool*.92*sat(sleeve+.84*drape)*(1.-metal));
  energy+=uEdge*uCrossLight*(.057*support*drape+.018*sleeve*clothRidge+.291*underarm)*(.16+.85*coarse);
  float late=smoothstep(32.91,37.,t)*(1.-smoothstep(41.32,43.3,t));
  energy*=1.-uGold*(.603*brow+.276*lid);
  energy+=uHair*late*isHair*arch*flowBand*(.19+.46*filament)*(.35+.71*sun);
  energy*=1.-late*portrait*(.313+.351*wing);
  energy+=late*intensity*uEye*(1.78*tearEdge+.123*aperture)*(.137+sparkle);
  energy+=late*uHair*isHair*swept*.47*flowBand*(.146+fromAbove+.94*filament);
  energy+=uEdge*release*(.072+.38*speck)*(.51+.41*vRelief.x);
  energy*=mix(vec3(1.),vec3(.78,1.12,.91),1.-metal);
  energy+=uEdge*(.024+f*.7)*uWaves;
  vec3 blown=base*vec3(6.7,3.8,7.1)+vec3(0.,-.39*t,0.);
  float drift=noise3(blown+coarse*1.36);
  float seam=pow(sat(1.-abs(drift-.49)*16.),2.1);
  float current=smoothstep(.25,.84,coarse)*sat(.399*sleeve+.39*cloth+train+.41*release);
  energy+=uEdge*uPatterns*current*(.049+.641*seam+.419*folds);
  // Reduce the broad grazing reflection on the back locks. Use the same
  // comb coordinate and footprint as the crown, so strands keep their
  // highlights as they turn and converge to a soft sheen at a distance.
  float airborne=isHair*vRelief.y*(1.-smoothstep(-.39,-.12,p.z));
  float silkPeak=smoothstep(.38,.92,.55*stripe+.58*feathery);
  float luster=.12+.72*flowBand*flowBand+.29*stripe+.71*silkPeak*silkPeak;
  luster=mix(luster,.29+.319*flowBand,smoothstep(.002,.014,strandGradient));
  luster=mix(.45,luster,uPatterns);
  vec3 tress=mix(uCore,uHair,sat(.26+.66*luster))*uHairLight*(.32+.68*luster+.25*broad+.12*fold);
  tress+=uEdge*(.11*strandInk+.72*speck+.24*filament)*uPatterns;
  energy=mix(energy,.05*energy+.67*tress,airborne*.985);
  // The throat lies in the shadow of the chin. Reduce transmitted light
  // under the mandible, including the transition from skin to the neck.
  float throat=(1.-smoothstep(-.018,.052,altitude))*smoothstep(-.156,-.051,altitude);
  throat*=smoothstep(-.073,.164,front)*(1.-smoothstep(.099,.181,bridge))*(1.-isHair);
  // Occlusion under a raised chin broadens toward the throat. Keep the
  // lower lip and cheek highlights intact, even during the roar.
  float shadeNeck=(1.-smoothstep(.036,.129,altitude))*smoothstep(-.201,-.065,altitude);
  shadeNeck*=(1.-smoothstep(.006,.179,bridge))*smoothstep(-.176,.084,front);
  shadeNeck*=1.-sat(portrait+isHair+sleeve+palm);
  energy*=1.-(.53*throat*(1.-palm)+.331*shadeNeck);
  energy+=uDepth*.114*shadeNeck;
  // Direct backlight behind the neck otherwise shows through the collar.
  // As the sun comes through, move the spill to the rim of the garment.
  float throatPlane=(1.-smoothstep(.112,.235,bridge))*smoothstep(.43,.94,base.y)*
    (1.-smoothstep(1.32,1.47,base.y))*(1.-portrait)*(1.-isHair)*(1.-sleeve)*(1.-palm);
  float mantle=sat(drape+.56*sleeve)*(1.-sat(metal))*(1.-portrait);
  float ochre=uGold*(1.-smoothstep(41.78,43.5,t));
  energy=mix(energy,energy*vec3(.437,.68,.98)+uDepth*.286,ochre*mantle);
  energy+=uEdge*ochre*throatPlane*(.017+.038*fold);
  energy+=uEdge*depart*(1.-depart)*8.;
  float haze=sat(uScattering*(.51+.55*length(cameraPosition-world)/1800.));
  vec3 air=mix(uAirHaze,vec3(.4,.61,.63),uGold*.39);
  energy=mix(energy,air,haze);
  float opacity=mix(uOpacity,uSkinOpacity,max(handOrFace,max(metal,isHair)));
  opacity=max(opacity,.919*sleeve*(1.-.19*cloth));
  opacity*=1.-uFalloff*(.49*underarm+.043*cloth+.227*isHair*vRelief.y);
  opacity*=.934+.06*nv-.031*cloth+.186*(coarse-.4)*uPatterns;
  opacity=mix(opacity,1.,sat(.87*f+.06*isHair+.43*handOrFace+.06*sleeve));
  opacity=max(opacity,(.976-.169*release)*sleeve);
  // The central planes scatter transmitted light. Preserve the
  // backlit extremities without seeing individual sun shafts through skin.
  opacity=mix(opacity,1.,sat(vCarve.w*2.7+portrait*.96));
  float dense=sat(1.34*throatPlane+.879*mantle+.312*isHair);
  opacity=mix(opacity,1.,max(dense*ochre,.808*shadeNeck));
  opacity*=uVis*lower*(1.-depart);
  gl_FragColor=vec4(energy,sat(opacity));
}
