import {mist} from './灵体.js'
// 光由胸廓带动，在身体局部空间内取样。球内弦积分与轮弧共享坐标，轮面侧转时雾仍有厚度。
const core=mist+`
uniform vec3 uFocus;
uniform float uLamp,uEcho,uWell;
varying vec3 vRay;
vec3 prism(float x){
  return vec3(bell(x-.007,.0067),bell(x,.0058),bell(x+.009,.0066));
}
const vec3 gold=vec3(1.,.405,.071),ice=vec3(.082,.754,1.),jade=vec3(.064,1.,.67);
const vec3 sun=vec3(1.,.615,.146),frost=vec3(.48,1.,.89);
`
const v= `varying vec3 vRay;void main(){
  vRay=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`
const end=`
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
// 解析高斯径向的线积分，局部用三层沿光路错开的噪流调制。只对光源包围体内部求积。
const puff=core+`
#ifdef FX_INTEGRATE
 uniform vec2 uStride;
#else
 uniform highp sampler2D uRadiance;
 uniform vec2 uView;
#endif
vec4 grain(vec3 p){
 #ifdef FX_INTEGRATE
  return textureGrad(uNoise,p,dFdx(p)/uStride.x,dFdy(p)/uStride.y);
 #else
  return texture(uNoise,p);
 #endif
}
float vapor(vec3 p){
 vec4 a=grain(p);
 return .53*a.r+.29*a.g+.13*a.b+.05*a.a;
}
float field(vec3 p,vec3 offset){
  vec3 curl=grain(p*.53+offset*.8).agb-.5;
  float r=vapor(p+curl*.147+offset);
  float a=vapor(p*1.976+vec3(-.3,.1,.5)+curl*.356+offset*.61);
  return .72*r+.28*a;
}
float filaments(vec3 p,vec3 vel){
 vec4 v=grain(p+vel);
 return .08+.69*pow(v.x,3.7)+.32*pow(v.y,5.)+.60*pow(v.z,7.)+1.65*pow(v.w,13.);
}
void main(){
  vec3 E=uViewer-uSource;
  vec3 D=normalize(vRay-E);
  float axis=dot(-D,E);
  vec3 M=E+axis*D;
  float w=uWarm,b=1.-smoothstep(.09,1.26,uBreak),s=uShock;
  float spread=.99+.035*w+.39*s+.16*uWell;
  float r=length(M)/spread;
  if(r>1.74)discard;
  // 轮心的角向细束密集，仍逐像素求值。外圈仅共享雾中弦积分，轮弧和放射独立绘制。
  float coreRadius=.124+.36*smoothstep(.07,.81,w);
  #ifdef FX_INTEGRATE
   if(r<coreRadius-max(.02,2.*fwidth(r)))discard;
  #else
   if(r>coreRadius){
    gl_FragColor=texture(uRadiance,gl_FragCoord.xy/uView);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    return;
   }
  #endif
  vec3 choose=normalize(M+vec3(.00001,0.,.00001));
  vec3 drift=uT*vec3(-.011,-.029,.026);
  float height=length(uViewer-uFocus);
  float over=.57+.43*smoothstep(.053,.204,height);
  float align=smoothstep(-.02,.2,axis);
  vec3 warp=grain(M*1.38+drift*.62).rgb-.5;
  float a=field(1.09*(M+.099*D)+warp*.09,drift);
  float c=field(1.7*(M-.091*D)+warp*.167,drift*1.37);
  float g=field(3.4*(M+.011*D)+warp*.16,drift*.92);
  float air=sat(.51*a+.37*c+.36*g-.102);
  vec3 vel=vec3(.23,.15,-.35)*(.021*uT);
  float beams=filaments(choose*.646+M*.081,vel);
  float stripes=filaments(choose*1.32+M*.046,vel*.5);
  float flow=sat(.13+dot(warp,vec3(.23,.27,-.1))+air*.92);
  vec3 day=mix(mix(jade,ice,.38),sun,w);
  vec3 deep=mix(vec3(.002,.413,.682),gold,w);
  vec3 edges=mix(mix(ice,jade,flow),sun,w);
  float ramp=bell(r,.116);
  float facing=dot(normalize(E),vec3(0,0,1));
  float hot=bell(r,.063+.028*w);
  float body=bell(r,.168+.041*w)*(.33+1.23*sq(air));
  float reach=bell(r,.248+.053*w+.31*uWell);
  float str=1.-smoothstep(.09,1.,r);
  float tube=1.-smoothstep(.05,.52,r);
  float pulse=(.6+.86*w+.68*s+.45*uWell);
  vec3 color=day*(.46*hot+.76*ramp)*(.33+.42*a+.86*flow);
  color+=deep*(body*(.37+1.06*air)*1.16+.18*reach*sq(air));
  color+=edges*reach*.21*pow(sat(.18+air),5.);
  color+=mix(day,edges,.31)*(beams*.86+stripes*.56)*flow*str*str*(.18+tube)*pulse;
  color+=mix(ice,sun,w)*(.062*reach+.079*body)*c;
  float feather=bell(air-.68,.018)*(.08+.79*g*g)*reach;
  color+=edges*feather*.216;
  // 暖逆光中靠近光心的短波散射，棱彩随透视夹角位移。
  float haze=bell(r-.294,.055)*.033+bell(r-.359,.064)*.06;
  color+=prism((r-.313+.011*(c-.5))*.49)*w*(.023+.194*sq(air));
  color+=prism((r-.151+.003*(g-.5))*.559)*w*(.054+.365*sq(flow));
  color+=jade*haze*flow*w;
  vec3 clear=color;
  float flank=1.-smoothstep(.86,1.,facing);
  float arc=1.-smoothstep(.047,.294,r);
  float flowA=field(choose*.59+M*1.31,drift*1.26);
  float curl=field(M*2.4+.11*D+warp*.37,drift*.38);
  float cove=smoothstep(.29,.72,.56*c+.66*flowA+.38*g-.267);
  float warm=smoothstep(.485,.78,.71*a+.39*curl+.15*flowA);
  vec3 central=mix(vec3(.339,1.,.893),vec3(1.53,1.,.33),w);
  color+=central*(.46+.36*flank+1.39*a+.34*s)*arc*(.17+flow+.69*cove);
  color+=mix(jade,vec3(1.,.667,.294),sat(.161+warm*.72+.24*w))*reach*(.39+.62*flank)*cove;
  color+=mix(vec3(.166,.476,.42),gold,w)*bell(r,.349)*sq(cove)*.49;
  color+=mix(vec3(.099,.826,.54),vec3(.97,.497,.052),w)*.132*flowA*reach;
  color+=mix(mix(ice,jade,flowA),sun,w)*(.13+.67*beams+.45*stripes)*cove*str*.61*(.32+flank);
  color+=prism((r-.344+.041*(a-.65))*.404)*w*(.088+.36*sq(flow));
  float well=bell(r,.179);
  float cover=(.057+.207*well+.033*flank)*(1.-.39*w);
  color=mix(clear,color,cover);
  // 近核承受大部分辐照。体积远端更暗，放射有去处，外圈有缺口。
  float scatter=smoothstep(.168,.49,r)*(.42+.47*air);
  float spokes=.33+.63*beams+.48*stripes;
  float aureole=bell(r-.184,.066);
  color*=1.-.39*scatter-.29*w*smoothstep(.17,.55,r);
  color+=mix(frost,vec3(1.,.597,.163),w)*(.28*hot+.16*ramp+.057*arc)*(.52+.76*flow);
  color+=vec3(1.,.518,.114)*w*(1.19*ramp+.22*aureole)*(.08+spokes)*(.26+.91*cove);
  color+=mix(ice,jade,c)*bell(r,.23)*(.039+spokes*.14)*(.24+.73*cove)*(1.-w);
  color+=prism(.376*(r-.479+.027*(flowA-.54)))*bell(r-.479,.051)*w*.236*sq(flow);
  // 幽暗的环心和外沿分离，金光聚在发肩背后。偏侧时保留青蓝的高光缺口。
  float flankPower=smoothstep(.38,.91,abs(facing));
  float blind=smoothstep(.07,.26,r);
  float headwind=smoothstep(26.5,27.83,uNow)*(1.-smoothstep(32.15,33.71,uNow));
  float held=bell(uNow-16.12,1.96)+bell(uNow-25.11,1.54);
  float plume=bell(r-.104,.109)*(.13+.87*sq(air));
  color*=mix(vec3(.64,.84,.967),vec3(1.31,.887,.471),w);
  color*=1.-.38*headwind-.22*held-.34*blind;
  color+=vec3(.034,.54,1.34)*plume*sat(.74-.63*w)*(.42+.46*spokes);
  vec3 ember=mix(vec3(.61,.169,.037),vec3(2.33,1.06,.098),sat(.51+.56*air+.31*beams));
  float rad=smoothstep(.061,.17,r);
  float tongues=.32+.92*beams+.65*stripes+.24*warm;
  color+=ember*w*(1.1*hot+.242*body+.173*aureole)*tongues*(1.-.68*blind);
  color+=vec3(.011,.512,.59)*bell(r-.162,.027)*w*(.11+.41*spokes);
  color+=vec3(1.,.55,.073)*bell(r,.087)*sq(w)*(.84+.57*air+.31*beams);
  color*=1.-.51*w-.18*headwind;
  color*=mix(vec3(1.),vec3(1.13,1.087,.693),w);
  color+=vec3(1.,.72,.136)*w*bell(r-.09,.087)*(.24+.48*cove+.87*beams+.31*stripes)*(.31+.81*flankPower);
  color+=vec3(.041,.34,.427)*w*bell(r-.172,.024)*(.11+.24*air);
  color*=1.-.37*uEcho;
  color+=vec3(.129,1.12,.903)*headwind*bell(r,.163)*(.19+.92*flow+.71*beams)*(.18+.49*air);
  color+=vec3(.12,.621,.59)*headwind*bell(r-.184,.072)*(.11+.29*spokes);
  float edgeFade=1.-smoothstep(.08,.269,r);
  float north=smoothstep(.012,.154,M.y);
  float dawn=1.-smoothstep(.036,.171,r);
  float sweep=bell(r-.126,.079);
  vec3 turquoise=mix(vec3(.136,.983,.813),vec3(.026,.491,.73),sq(c));
  float hollow=.42+.49*edgeFade;
  color*=mix(vec3(1.13,.987,.796),vec3(.98,.971,.79),w)*hollow;
  color*=1.-.45*north*(1.-.38*w);
  color+=turquoise*(dawn*(.42+.76*flow)+sweep*(.25*c+.33*sq(cove)))*(1.-w);
  color+=vec3(.35,.941,.82)*headwind*(.34+.45*flowA)*bell(r,.105);
  color+=vec3(1.,.49,.095)*w*(.34+1.02*flow+.78*cove)*bell(r,.134);
  color+=vec3(1.,.786,.44)*w*bell(r,.091)*(.3+1.11*sq(a)+.91*flow);
  color+=vec3(1.,.593,.246)*w*bell(r,.34)*(.069+.19*beams+.12*sq(air));
  // 金相的远束由近核向外张开。角域采样使主束保持放射，亮线按远近显出深浅。
  vec3 ray=normalize(M+.002*D);
  vec3 seed=vec3(.058,-.013,-.043)*uT;
  vec3 wind=vec3(.007,.06,.032)*uT;
  vec4 t0=textureLod(uNoise,.463*ray+.064*M+wind*.19,0.);
  vec4 t1=textureLod(uNoise,1.263*ray+.046*M+wind*.33,0.);
  vec4 t2=textureLod(uNoise,2.443*ray+.034*M+wind*.183,0.);
  float folds=.27*pow(t0.x,2.)+.57*pow(t0.y,3.)+.76*pow(t1.x,4.)+.86*pow(t0.a,7.);
  float hairs=.49*pow(t2.x,7.)+.26*pow(t2.z,11.)+.86*pow(t2.y,9.);
  float shafts=folds+.9*hairs;
  float beam=smoothstep(.015,.091,r)*(1.-smoothstep(.126,.869,r));
  float split=bell(r-.144,.176)*(.34+1.73*air);
  vec3 flare=vec3(1.02,.554,.158)*(.41+2.04*shafts)*split;
  flare+=vec3(1.,.768,.425)*beam*(.032+shafts*.67+.89*hairs)*(.19+.68*c);
  flare+=vec3(.932,.889,.67)*bell(r-.164,.014)*(.08+.67*facing*facing*folds);
  flare+=vec3(.141,.46,.41)*bell(r-.401,.083)*(.06+.19*hairs+.09*beams)*flow;
  color*=mix(.932,.53,w);
  float faceward=smoothstep(.41,.96,abs(D.z));
  float encounter=smoothstep(32.21,33.25,uNow)*(1.-smoothstep(34.81,35.38,uNow));
  // 借由角度相干的窄窗，将厚云间的几束直射与近核的暖漫射分开。
  vec3 span=normalize(M+.0005*D);
  vec3 turn=span*vec3(1.16,.997,1.044);
  vec4 s1=grain(.414*turn+.111*wind+.038*M);
  vec4 s2=textureLod(uNoise,.91*turn+.136*seed+.043*M,0.);
  vec4 s3=textureLod(uNoise,2.25*turn+.103*wind+.061*M,0.);
  float fan=smoothstep(.207,.81,.79*s1.x+.375*s1.y+.14*s1.z);
  float cloth= .186+.681*fan+.32*s1.w+.17*s2.z;
  float needles=.89*pow(s1.w,6.)+.517*pow(s2.z,6.)+.69*pow(s2.y,9.)+1.79*pow(s3.y,9.)+.74*pow(s3.w,9.);
  float planes=pow(s2.x,4.)+.46*pow(s2.y,4.)+.69*pow(s1.y,6.);
  float spikes=(.14*sq(fan)+.92*planes+2.38*needles)*cloth;
  float closeEast=smoothstep(.0,.104,r)*(1.-smoothstep(.162,.68,r));
  float lasting=bell(r,.186)*(.96+.17*faceward);
  float flame=bell(r,.086)*(.41+.63*spokes);
  float inHaze=.39+1.43*lasting;
  color*=1.-.39*headwind-.14*held-.57*w*smoothstep(.058,.293,r);
  color*=1.-.33*encounter-.374*headwind*sat(w*3.);
  color+=flare*w*(.091+.462*lasting)*(.6+.72*fan);
  color+=vec3(.991,.657,.254)*w*(.72*flame+.67*lasting*sq(fan)+(.19+.78*fan+.47*faceward)*spikes*inHaze*(closeEast+.52*lasting));
  color+=vec3(1.14,.862,.491)*w*(.33*flame+.14*lasting+1.01*closeEast*needles+.23*lasting*sq(fan))*inHaze;
  color*=1.-.58*encounter*smoothstep(.082,.24,r);
  color+=vec3(.916,.896,.776)*encounter*bell(r,.091)*(.86+1.09*flow+.84*needles);
  color+=vec3(.015,.284,.661)*headwind*bell(r,.11)*(.28+.63*planes+1.1*needles);
  color+=vec3(.087,.246,.124)*w*bell(r-.153,.024)*(.17+.71*needles);
  color+=vec3(1.,.641,.256)*(1.-w)*north*bell(r-.148,.067)*sat(held)*(.24+.73*air+.17*fan);

  float billow=smoothstep(6.158,8.87,uNow)*(1.-smoothstep(13.66,14.31,uNow));
  float energy=uLamp*uPower*uSpirit*uField*(.396-.051*w+.001*s);
  color=mix(color,color*vec3(.171,.52,.648),billow);
  color+=vec3(.073,.857,.992)*billow*bell(r-.108,.059)*(.39+1.37*sq(air)+.347*spokes);
  float hold=smoothstep(13.63,14.11,uNow)*(1.-smoothstep(17.17,17.82,uNow));
  float tilt=smoothstep(31.93,33.36,uNow)*(1.-smoothstep(34.74,35.74,uNow));
  color+=vec3(.033,.52,.731)*((hold+.51*held)*.73*bell(r,.133)+.57*tilt*bell(r,.147))*(.31+1.03*fan);
  color+=vec3(.028,.914,.867)*headwind*bell(r,.103)*(.26+.78*spokes+.31*sq(flow));
  color*=1.-.26*sq(w)*smoothstep(.093,.331,r);
  energy*=1.-.26*held-.46*sq(uShock);
  color*=1.-.37*w*bell(r-.121,.042);
  color+=vec3(.031,.396,.32)*bell(r,.22)*cove*(.09+.71*sq(air));
  color*=mix(vec3(1.),vec3(.79,1.066,1.373),sat(held*.764+.763*encounter));
  color+=vec3(.011,.73,1.14)*bell(r,.156)*held*(.13+.47*air+.44*planes)*(.19+spokes);
  color+=vec3(.047,.88,.94)*encounter*bell(r,.19)*(.13+.48*fan+.461*sq(air));
  float eyes=smoothstep(22.92,24.26,uNow)*(1.-smoothstep(26.73,27.72,uNow));
  float quiet=sat(.71*hold+.94*eyes);
  float pool=bell(r-.073,.037);
  float edge0=smoothstep(.086,.209,r);
  color*=1.-.514*quiet*edge0-.47*billow*(1.-smoothstep(.07,.171,r));
  color+=vec3(.052,1.112,.889)*pool*quiet*(.123+.77*sq(air)+.12*sq(planes)+.24*sq(flow));
  color+=vec3(.084,.421,.861)*pool*eyes*(.136+.434*sq(spokes)+.21*sq(air));
  // 余光落在轮内侧，暖光转为窄日晕。保持金与青的交界。
  float around=bell(r-.067,.072);
  float passing=smoothstep(32.25,33.19,uNow)*(1.-smoothstep(34.49,35.46,uNow));
  color*=mix(vec3(1.),vec3(.48,.91,1.071),quiet*.89);
  color*=mix(vec3(1.),vec3(1.13,.836,.53),sat(.81*passing+.39*w));
  energy*=1.-.27*quiet-.263*passing-.09*w-.21*around*sat(held+.91*eyes);
  color+=vec3(.097,1.17,1.72)*quiet*bell(r-.091,.041)*(.077+.64*sq(flow));
  float luminousArc=bell(r,.146)*headwind;
  color+=vec3(.04,.56,.74)*luminousArc*(.17+1.26*sq(air)+.29*needles);
  color+=vec3(1.,.75,.343)*passing*bell(r,.19)*(.074+.47*spokes+.79*air);
  // 低首时蓝青色的内气包住发冠，手印缓升时亮面退到颊后。
  float bow0=smoothstep(5.18,8.62,uNow)*(1.-smoothstep(11.41,13.67,uNow));
  float seal0=smoothstep(13.61,14.15,uNow)*(1.-smoothstep(17.26,17.98,uNow));
  float watch0=smoothstep(34.27,35.67,uNow)*(1.-smoothstep(42.09,43.34,uNow));
  float wake0=smoothstep(42.12,43.17,uNow)*(1.-smoothstep(45.04,46.19,uNow));
  float crown0=bell(r-.084,.104);
  float cloud0=field(M*2.77+.047*D+warp*.117,drift*1.38);
  float edge1=bell(air-.59,.037)+.38*bell(a-.44,.033);
  float rush0=pow(sat(.446*fan+.403*air+.31*cloud0+.43*spokes),3.);
  color*=mix(vec3(1.),vec3(.76,.794,.817),sat(seal0+.63*eyes));
  color+=mix(vec3(.021,.614,1.062),vec3(.321,1.479,1.23),sat(.46*cloud0+.72*fan))*crown0*(bow0*1.65+.38*seal0+.89*eyes+.32*wake0)*(.62+1.62*air+.26*edge1+.64*rush0);
  color+=vec3(.071,.931,1.394)*bow0*bell(r-.16,.118)*(.26+.86*sq(fan)+.76*needles+.26*edge1);
  color*=mix(vec3(1.),vec3(1.18,.862,.407),watch0*.81);
  color+=vec3(1.21,.599,.139)*watch0*bell(r,.141)*(.32+1.37*cloud0+1.16*sq(spokes));
  color*=mix(vec3(1.),vec3(.67,.631,.524),wake0);
  color*=1.-.31*flank*bell(r,.186);
  color*=1.-.23*uShock;
  float calm0=bell(uNow-10.06,1.96);
  float darkSeal=bell(uNow-15.36,2.77);
  float sweep0=bell(uNow-25.1,2.67);
  color*=mix(vec3(.47,.841,.94),vec3(1.),sat(w+.317*uEcho));
  color*=1.-.38*darkSeal-.27*sweep0-.33*calm0;
  float profile=bell(uNow-30.94,.966)+.47*bell(uNow-29.08,.8);
  color+=vec3(.045,.593,.857)*profile*bell(r,.266)*(.34+.64*air+.41*flow);
  color+=vec3(.047,.959,1.23)*bell(r-.097,.074)*eyes*(.142+.79*sq(flow)+.47*sq(fan));
  color*=mix(vec3(1.),vec3(.293,.817,1.069),profile*.799);
  color+=vec3(.093,.693,1.147)*bell(r,.082)*profile*(.17+.73*fan+.23*flow);
  color+=vec3(.091,1.11,.857)*bell(r,.137)*hold*(.17+.33*air+.57*sq(flow));
  color*=mix(vec3(1.),vec3(.31,.793,.619),seal0*.69+eyes*.39);
  color*=mix(vec3(1.),vec3(.51,.716,.83),wake0);
  color+=vec3(.019,.741,.497)*bell(r,.2)*bow0*(.36+.31*air+.17*flow);
  float lifting=uTerrace*smoothstep(3.66,5.81,uNow)*(1.-smoothstep(7.99,9.93,uNow));
  color*=1.-.596*lifting*bell(r,.107);
  color+=vec3(.023,.776,.567)*lifting*bell(r-.139,.082)*(.32+.69*flow+.23*fan);
  gl_FragColor=vec4(color*energy*over*(.76+.24*abs(facing))*align,1.);
}`.slice(0,-1)+end
// 主轮是一张有朝向的环面，火舌、缺口和折射来自不同角速度的四路噪声。
const halo=core+`
void main(){
 vec3 U=uViewer-uSource;
 float facing=abs(normalize(U).z);
 float w=uWarm;
 vec2 xy=vRay.xy;
 float r=length(xy);
 float radius=(.16-.011*w-.014*bell(uNow-11.86,1.75))*(1.+.176*uShock+.069*uEcho);
 float birth0=bell(uNow-9.85,2.81);
 radius+=.004*bell(uNow-15.51,2.1)+.019*birth0+.009*uTerrace*birth0-.003*bell(uNow-26.24,1.26);
 float dr=r-radius;
 if(abs(dr)>.114)discard;
 vec2 ab=xy/max(r,.0001);
 vec3 radial=vec3(ab,.12);
 vec3 shift=vec3(0.,.006,-.040)*uT;
 vec3 point=radial*vec3(.332,.341,.6)+vec3(.63,.136,.476);
 vec4 base=texture(uNoise,point+shift);

 float q=dot(base,vec4(.49,.29,.18,.04));
 float b=cloud(point*1.94+vec3(.106,.5,.2)-shift*.56);
 float field1=cloud(point*1.77+vec3(xy,.11)*7.41+shift*1.31);
 float field2=cloud(point*2.4+radial*dr*11.7+base.rgb*.047+shift*.68);
 float field3=cloud(point*5.4-vec3(xy,.13)*3.12+radial*dr*18.2+shift*.93);
 float knot=smoothstep(.3,.725,.54*q+.32*b+.28*field2);
 float scar=smoothstep(.311,.692,.711*field1+.336*field3);
 float lift=.58+.42*ab.y;
 float sway=.0036*(q-.5)+.0061*(field1-.5)+.00268*(field3-.5);
 float tremor=.0147*(field1-.5)+.0121*(field2-.5)+.009*(b-.5);
 float tube=dr+sway*(1.-.82*w);
 float pixel=.42*fwidth(dr);
 float ridge=bell(tube,.00048+pixel)*.00076/(.00048+pixel);
 float arc=bell(tube+(.0001+.00034*scar),.00128+pixel);
 float drift=bell(dr+.46*tremor,.0035+pixel);
 float strike=bell(dr+.021*(field2-.58)+.003*(field3-.51),.002+pixel);
 float ion=bell(dr-.005,.013)*bell(field1+.49*field3+.34*b-.946,.068);
 float cloudlet=bell(dr-.006,.021)*bell(field2+.41*field3-.633,.044);
 float feath=bell(dr-.031*(q-.489),.011)*bell(field2-.62,.063);
 float iris=bell(dr-.002,.028)*sq(scar)*sq(knot);
 float sidefall=.7+.27*lift;
 float space=.16+.92*smoothstep(.41,.672,.76*q+.29*b+.053*field1);
 vec3 color=mix(vec3(.061,.641,1.),vec3(.291,1.,.869),q);
 vec3 hot=vec3(.52,1.056,.935);
 vec3 gas=color*(.063+.769*ion+.61*feath)*(.08+.89*knot)*bell(dr,.042);
 gas+=color*(.22+.57*field3)*(.17*strike+.44*cloudlet+.84*iris+.49*drift)*sq(lift);
 gas+=hot*(.093+.78*knot)*(.35*ion+.43*strike)*scar;
 gas+=hot*(.37*ridge+.26*arc+.11*drift)*(.52+.82*scar+.44*sq(b));
 gas*=sidefall*(.28+.66*space)*(.47+.84*lift);
 gas+=color*.117*bell(tube,.0031+pixel);
 float tang=.13*field1+.21*field2+.27*field3+.46*q;
 vec3 spectral=vec3(bell(tube+.0043,.0051),bell(tube-.0005,.0045),bell(tube-.0056,.0051));
 float sheen=.32+1.08*sq(b)+.78*sq(knot)+2.16*sq(sat(.17+scar))*sq(field3);
 vec3 sunset=spectral*(.41+.63*sq(tang))*sheen;
 sunset+=vec3(.061,.216,.017)*bell(tube+.001,.0062)*(.13+.44*sheen+.58*scar);
 sunset+=vec3(.43,.019,1.)*bell(tube-.011,.0061)*(.12+.23*scar);
 sunset+=hot*bell(tube+.005,.003)*(.036+.27*sq(base.y));
 vec3 col=mix(gas*(.93+.96*bell(uNow-11.63,2.5)),sunset*.61+.08*gas,w);
 col+=.17*color*(1.-w)*bell(dr+.048,.0022)*sq(knot)*uEcho;
 float strength=uLamp*uField*uSpirit*uPower*(.923+.52*(1.-facing));
 col*=mix(vec3(1.),vec3(1.31,.81,1.26),w);
 col+=w*vec3(.003,.09,.196)*bell(dr,.009)*(.132+.98*scar);
 // 沿轮周跑动的弧焰。长舌向径向逸出，细线与外圈分开，近处保留缺口。
 float flame0=cloud(point*1.63+ab.xyx*.22+base.gbr*.17+shift*1.37);
 float plume=cloud(point*3.3+vec3(xy,.06)*9.11+radial*.25*dr+field2*.073-shift*1.73);
 float spray=bell(dr+.021*(flame0-.36)+.019*(field2-.48),.0053+.0016*scar);
 float glow0=bell(dr+.036*(field3-.46)+.033*(plume-.51),.0064);
 float gap=smoothstep(.21,.673,.42*b+.29*scar+.44*plume);
 float footprint=bell(dr,.029);
 float portal=bell(uNow-15.47,2.21)+.59*bell(uNow-25.77,2.17);
 float damage=bell(uNow-18.04,.489);
 col*=.33+.51*gap+.19*w;
 col+=mix(vec3(.018,.618,.981),vec3(.43,1.167,.937),sat(.21+.59*scar+.32*plume))*(.14+.59*gap)*(.21+.96*scar+.57*sq(ion))*(.43*spray+.47*glow0+.37*drift+.74*cloudlet+.31*iris+.38*feath)*(1.-.77*w);
 col+=vec3(.16,.786,1.12)*footprint*(.071+.27*sq(scar))*(.17+.78*flame0)*portal;
 col+=vec3(.021,.769,1.061)*uEcho*bell(dr+.034+.016*(knot-.5),.003+pixel)*(.27+1.24*scar);
 col*=1.-.68*damage-.38*birth0;
 float hollow=smoothstep(.319,.68,.68*flame0+.44*field1+.19*(q-.5));
 float gap0=smoothstep(.21,.7,.71*q+.31*field3+.06*field1);
 float throat=bell(uNow-24.91,2.36);
 col*=mix(vec3(.329,.797,.923),vec3(1.),w);
 col*=.28+.29*hollow+.21*gap0+.47*w-.173*throat;
 col+=color*(1.-w)*(.088+.18*hollow+.071*gap0)*(ridge+.69*arc+.46*cloudlet);
 col*=.91+.184*birth0;
 col*=mix(vec3(1.),vec3(.207,.774,.99),smoothstep(41.4,43.6,uNow));
 col*=.73+.123*birth0+.247*w+.12*bell(uNow-24.66,2.2);
 col*=1.-.529*bell(uNow-25.59,2.31);
 col*=1.+.344*bell(uNow-30.89,1.36);
 float firstArc=uTerrace*smoothstep(4.08,6.17,uNow)*(1.-smoothstep(8.51,10.19,uNow));
 col+=vec3(.159,1.19,.974)*firstArc*(.146*bell(dr,.021)+.616*ridge+.437*arc+.212*cloudlet)*(.21+.97*gap0);
 gl_FragColor=vec4(col*strength*(.28+.72*smoothstep(.021,.224,facing)),1.);
}`.slice(0,-1)+end
const glass=core+`
void main(){
 vec3 E=uViewer-uSource;
 vec3 D=normalize(vRay-E);
 float axis=dot(-E,D);
 vec3 M=E+axis*D;
 float d=length(M);
 float sight=smoothstep(.08,.67,axis);
 float w=uWarm;
 vec3 flow=texture(uNoise,.46*M+vec3(.01,.009,-.018)*uT).agb;
 vec4 arc=texture(uNoise,normalize(M+.003)*.514+vec3(.007,-.021,-.018)*uT);
 float x=d-.375-.003*(arc.x-.5);
 float height=1.-smoothstep(-.039,.27,M.y);
 vec3 spectrum=vec3(bell(x+.016,.014),bell(x,.014),bell(x-.019,.019));
 float occ=.34+.66*(1.-smoothstep(.52,.997,E.x));
 vec3 col=.51*spectrum+vec3(.003,.854,.074)*bell(x,.007)*.534;
 col+=vec3(.104,.241,.56)*bell(x-.039,.027)*.28;
 col*=.042+.131*dot(arc,vec4(.4,.3,.2,.1))+.052*flow.x;
 col*=.73+.27*sq(arc.g);
 col*=uLamp*uField*uSpirit*uPower*height*sight*w*w*occ;
 gl_FragColor=vec4(col,1.);
}`.slice(0,-1)+end
const rayV=mist+`
attribute vec4 line;
attribute vec4 hue;
varying vec3 tone;
varying vec2 section;
varying float weight;
uniform float uLamp,uEcho,uWell;
void main(){
 float x=position.x;
 float wing=position.y;
 section=vec2(x,wing);
 float t=uT*(.28+line.w*.96)+hue.w;
 float life=fract(t);
 float offset=life*life;
 float start=line.y*(.44+1.16*offset)+.053*offset;
 float len=line.z*(.661+.374*life)*(1.+.67*uWarm);
 float warm=uWarm;
 float wide=hue.z;
 float r=(start+x*len)*(.94+.46*warm+uWell*.39+uShock*.53);
 float a=line.x+.007*sin(6.283*life+hue.w*11.);
 vec3 dir=normalize(vec3(cos(a),sin(a),hue.x));
 vec3 axis=cross(normalize(uViewer-uSource),dir);
 vec3 lateral=normalize(axis+vec3(.0001,0.,0.));
 vec3 p=uSource+dir*r;
 vec4 dst=modelViewMatrix*vec4(p,1.);
 float pixel=-dst.z/(length(modelMatrix[0].xyz)*projectionMatrix[1][1]*560.);
 float width=mix(.000298,.0171,wide*wide)*(.57+.74*x);
 width*=1.+.69*uWarm+.16*uShock;
 float w=max(width,pixel*2.61);
 p+=lateral*wing*w;
 vec3 tint=mix(vec3(.21,.874,1.),vec3(.08,1.29,.19),smoothstep(.24,.55,hue.y));
 tint=mix(tint,vec3(.76,1.17,.07),smoothstep(.57,.63,hue.y));
 tone=mix(tint,vec3(1.,.71,.34),warm*.87);
 float spectral=smoothstep(.57,.86,hue.y)*(1.-warm);
 tone=mix(tone,vec3(.834,.742,1.),spectral*.58);
 tone=mix(tone,vec3(.86,1.,1.),line.w*.26);
 float energy=uLamp*uField*uPower*uSpirit;
 weight=pow(sin(3.14159*life),1.4)*energy*(width/w)*(.62+1.68*line.w)*(.031+1.61*exp(-wide*5.27));
 weight*=1.36+(3.96*uWarm*wide+.51*uShock);
 weight*=.61+1.31*smoothstep(.13,.94,hue.w);
 weight*=1.-.754*smoothstep(.22,.79,uWarm);
 float closeLight=bell(uNow-15.58,1.87)+.711*bell(uNow-25.7,1.49);
 weight*=.714+.27*line.w+closeLight*(.28+2.47*pow(line.w,3.71));
 weight*=1.-.66*bell(uNow-18.086,.44);
 weight*=1.067+.691*smoothstep(.29,.79,hue.y);
 weight*=.66+.24*line.w;
 weight*=.124+.91*smoothstep(.14,.54,uWarm+exp(-8.*wide));
 weight*=.01+.99*smoothstep(.19,.63,length(axis));
 weight*=1.-.847*smoothstep(22.64,23.93,uNow)*(1.-smoothstep(26.93,27.48,uNow));
 weight*=1.+.46*closeLight*(1.-wide)+.34*bell(uNow-9.7,2.1);
 tone=mix(tone,tint,.52*(1.-warm));
 tone=mix(tone,vec3(1.23,.14,.57),smoothstep(.86,.96,hue.y)*(1.-warm)*.74);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const rayF=`
varying vec3 tone;varying vec2 section;varying float weight;
void main(){
 float x=section.x,y=section.y;
 float r=exp(-4.61*y*y);
 float mask=smoothstep(.0,.419,x)*(1.-smoothstep(.73,.97,x));
 gl_FragColor=vec4(tone*weight*(1.46*exp(-3.74*y*y))*mask,1.);
}`.slice(0,-1)+end
export function coronas({T,lightField,common,random,make}){
 const rnd=random(19261),n=175
 const sphere=make(new T.SphereGeometry(1.83,40,26),v,puff,28)
 sphere.material.side=T.BackSide;sphere.name='轮光 · 雾中弦积分'
 lightField(sphere,'#define FX_INTEGRATE\n'+puff,2)
 const lens=make(new T.SphereGeometry(1.38,48,30),v,glass,46.3)
 lens.name='内折色散 · 临台';lens.material.side=T.BackSide;lens.material.depthTest=false
 const rim=make(new T.PlaneGeometry(1.16,1.16),v,halo,29)
 rim.name='轮光 · 涡弧'
 const g=new T.BufferGeometry(),p=[],row=[],col=[],idx=[]
 for(let i=0;i<n;i++){
  const angle=(i*.61803398875+rnd()*.043)*Math.PI*2,wide=i>76?.29+.71*rnd():.083*rnd()
  const seed=[angle,.049+.146*rnd(),(.033+.163*rnd()**2)*(1.+wide*1.97),rnd()]
  const hc=[(rnd()-.57)*.67,rnd(),wide,rnd()]
  for(let x=0;x<=1;x++)for(let y=-1;y<2;y+=2){
   p.push(x,y,0);row.push(...seed);col.push(...hc)
  }
  const a=i*4;idx.push(a,a+2,a+1,a+1,a+2,a+3)
 }
 for(const [id,a,k] of [['position',p,3],['line',row,4],['hue',col,4]])g.setAttribute(id,new T.Float32BufferAttribute(a,k))
 g.setIndex(idx)
 const rays=make(g,rayV,rayF,30);rays.name='轮光 · 发散与聚焦'
 return function(a,opts,{source}){
  rim.position.copy(source);sphere.position.copy(source)
  lens.position.copy(source)
  lens.visible=opts.atmosphere&&a.warm>.002
  // 光轮随结印与展臂侧转，保留法线，纵深机位仍可看到椭圆。
  const t=common.uNow.value
  const sway=(x,w)=>Math.exp(-(((t-x)/w)**4))
  rim.rotation.y=-.229*sway(11.72,2.51)-.187*sway(17.521,1.45)-.18*sway(29.28,2.45)+.361*sway(34.157,1.61)
  rim.rotation.x=.062*Math.sin(.56*t)+.64*sway(11.55,2.36)
  if(common.uTerrace.value){
   const a=sway(10.45,2.74)
   rim.rotation.y*=1.-.64*a
   rim.rotation.x+=.178*a-.566*sway(11.55,2.36)+.398*a
  }
  for(const m of [sphere,rim,rays])m.visible=opts.atmosphere&&a.lamp>0
 }
}
