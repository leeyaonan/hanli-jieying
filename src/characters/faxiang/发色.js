// 仅给头发分件装配。各主束从根到梢共享连续的横截面坐标，光跟着头、发流和背光走。
import {mist} from './灵体.js'

export const hairSurface=mist+`
varying vec3 nHat,vEye,vP,vRest;
varying vec2 vUv0;
varying vec4 vFX;
uniform float uPart,uLamp;
uniform mat4 uHeadLocal;

float fibre(float phase){
 float w=fwidth(phase);
 return cos(phase)*(1.-smoothstep(.85,3.14,w));
}
// 白光沿发束贯通，在解印及仰首时透出，侧转后收回青色。两台相机共用同一盏背光。
float iceLight(){
 float cold=1.-smoothstep(26.45,29.18,uNow);
 return cold*(.75+.26*uLamp+.12*uShock)*(1.-.8*uWarm);
}
void main(){
 vec3 P=vP,O=vRest;
 float live=density(P,O);
 if(live<0.)discard;
 int id=int(uPart+.5);
 bool bun=id==55&&abs(vFX.x-3.)<.4;
 bool cap=id==55&&!bun,base=id==75;
 bool nape=cap&&vFX.x>7.5;
 bool fringe=id==5||id==8||id==57||id==58||id==60||id==61;
 bool tied=cap||bun||fringe;
 bool stream=id==45||id==46||id==47||id==49;
 bool front=id==46||id==49;
 bool behind=id==53||id==54;
 vec3 V=normalize(vEye),N=normalize(nHat);
 vec3 localView=mat3(uHeadLocal)*V;
 vec3 localLight=mat3(uHeadLocal)*normalize(uSource-P);
 float rim=sq(1.-abs(dot(N,V)));
 float shine=sat(.48+.52*dot(N,normalize(uSource-P)));
 float q=vUv0.x,t=vUv0.y,seed=vFX.y,tone=vFX.z;
 if(stream){
  // 在每一圈真实截面上传递正弦和余弦，消除圆周接缝。不把每一根发丝单独照亮。
  q=.5+.41*vFX.x+.18*vFX.y;
  seed=4.1*vFX.w;
  t=vFX.z;tone=vFX.w;
 }else if(!tied){
  seed=float(id)*.318;t=clamp((.936-O.y)*3.1,0.,1.);
  q=O.x*51.+O.z*24.+.35*sin(16.*O.y+seed);
  tone=.6;
 }
 float phase=6.28318*q+.72*sin(t*4.3+seed)+.15*cos(t*8.1+seed*2.7);
 float warp=phase+.21*sin(phase*2.+seed)+.088*sin(phase*4.+seed);
 float weft=.24*fibre(warp*2.+seed)+ .16*fibre(phase*4.+seed*2.)+.08*fibre(warp*9.+seed);
 float silk=.56*fibre(warp*13.+seed)+.36*fibre(phase*23.+t*5.)+.24*fibre(warp*41.+seed);
 float spec=pow(sat(.5+.5*cos(6.65*t+.47*seed+.63*localView.y+.81*localLight.z+.27*sin(.87*uT+seed))),4.);
 float emergence=(1.-smoothstep(10.4,14.,uNow))*smoothstep(3.,7.,uNow);
 float rear=smoothstep(.28,.88,-localView.z);
 float silver=bell(length(uSource-P)-.068,.124)*uLamp;
 float colour;
 float fibreLight=0.,seam=0.,wire=0.,sheet=0.;
 float ice=iceLight();
 float detail=1.-smoothstep(.048,.677,uBreak);
 float rising=1.-smoothstep(9.9,14.6,uNow);
 float forming=smoothstep(.87,1.495,uBirth);
 // 光轮从簪后上升时减弱发面自发光，避免与轮光叠成白块。
 float passing=smoothstep(7.18,8.95,uNow)*(1.-smoothstep(10.56,13.41,uNow));
 float charge=smoothstep(12.6,15.4,uNow)*(1.-smoothstep(17.3,18.1,uNow));
 float gaze=smoothstep(18.95,22.15,uNow)*(1.-smoothstep(26.4,28.12,uNow));
 float frostLight=charge+gaze;
 if(nape){
  fibreLight=.2+.51*tone+.25*weft;
  float sweep=.5+.5*fibre(phase*2.+sin(7.*t+.8*seed));
  colour=.127+(.184+.204*tone+.123*sweep+.032*spec+.245*weft+.195*silk+.107*rear)*smoothstep(.019,.232,t);
  colour*=1.-.15*smoothstep(.68,.98,t);
 }else if(cap&&vFX.x>6.5){
  fibreLight=smoothstep(.42,.83,tone+.25*weft)*smoothstep(.04,.23,t)*(1.-smoothstep(.68,.97,t));
  float turn=.54+.46*cos(4.4*t+seed);
  colour=.035+(.079+.718*tone+.091*turn+.201*weft+.079*silk)*(.34+.68*sin(3.14159*t));
 }else if(cap&&vFX.x>4.5&&vFX.x<5.5){
  fibreLight=smoothstep(.14,.61,t)*smoothstep(.31,.80,tone+.41*weft+.22*silk)*.52;
  colour=.13+(.072+.211*tone+.121*weft+.118*silk+.045*spec)*smoothstep(.035,.56,t);
 }else if(cap&&vFX.x>3.5){
  // 耳下的主束与内层共享一片透光，明暗在转入肩后时散开。
  float frontLock=step(5.5,vFX.x);
  float turn=sin(5.1*t+.48*seed+localLight.y);
  float veil=.50+.50*turn;
  float sweep=mix(tone,.63+.11*turn,.21+.19*veil);
  fibreLight=smoothstep(.31,.96,tone+.23*weft+.12*silk)*smoothstep(.02,.24,t);
  float width=.12+.87*smoothstep(.035,.259,t);
  colour=(.123+.58*sweep+.083*spec+.086*veil+.235*weft+.114*silk)*width;
  colour+=.087*(1.-frontLock)*smoothstep(.61,.86,tone)*smoothstep(.1,.42,t);
  colour*=mix(.59,1.,smoothstep(.34,.76,tone))*(1.-.17*frontLock);
 }else if(cap){
  // 发面的横坐标由两鬓之间连续传递，在分缝两边采样同一绺的底色和高光。
  float x=vFX.w;
  float p=x+.016*sin(11.*x-6.7*t)+.005*sin(31.*x+5.3*t);
  vec4 strand=texture(uNoise,vec3(1.47*p,.38*t,.92+t*.11));
  float bent=p+.009*(strand.g-.5)+.003*sin(51.*p+7.*t);
  float sweep=14.1*p+1.27*sin(5.*p+1.5)+.46*sin(7.*t+2.*p);
  float body=.5+.5*fibre(sweep);
  float broad=.4+.60*strand.r;
  float thread=.63*fibre(117.*bent+6.*t)+.39*fibre(267.*bent+3.*strand.r)+.33*fibre(529.*bent);
  float weave=.25*(strand.g-.5)+.18*(strand.b-.5)+.113*(strand.a-.5);
  float root=smoothstep(.039,.231,t)*(1.-smoothstep(.703,.962,t));
  float high=bell(t-.42+.115*sin(4.*x-1.)-.092*localView.y+.08*localLight.z,.208);
  float top=1.-smoothstep(.39,.97,abs(x));
  float flow=.072+.229*body+.19*broad+.14*high+.129*thread+1.31*weave;
  float side=smoothstep(.44,.99,abs(localView.x));
  float buried=smoothstep(.62,.985,abs(x));
  float ridges=.5+.5*fibre(57.*bent-2.4*t+1.73*strand.r);
  float streak=smoothstep(.52,.935,.74*ridges+.26*strand.g)*(.65+.35*strand.a);
  float coat=.964-.34*buried-.435*side-.122*uWarm;
  // 盘发里的透光由相邻绺共享的弧长控制。梢根和底层保留蓝青暗缝，避免整面泛白。
  float arc=bent+.007*sin(14.1*p+3.8*t)+.004*cos(26.*p-3.1*t);
  float bundle=.48+.26*fibre(32.6*arc+2.2*strand.r)+.17*fibre(53.1*arc+1.8*strand.g)+.12*body;
  float glint=.46+.37*fibre(86.*arc+1.3*strand.r)+.13*fibre(146.*arc-.72*strand.g);
  vec4 vein=texture(uNoise,vec3(arc*1.21,.184*t,arc*.47+.33));
  float strandlet=fibre(198.*arc-1.1*strand.b);
  float ray=.31*thread+.21*(vein.a-.5)+.12*strandlet;
  // 宽窄不等的透光面之间留出深缝，窄丝沿同一组弧线延伸，偶尔跨入暗处。
  seam=smoothstep(.17,.68,.68*fibre(19.48*arc-1.72+1.17*strand.r)+.38*fibre(30.2*arc+1.08)+.3*weave);
  float bank=.53+.37*fibre(25.74*arc+.54*strand.r+.63)+.18*fibre(46.3*arc+1.9*strand.g);
  sheet=smoothstep(.31,.73,.84*bank+.14*body+.19*thread+.12*(vein.b-.5)-.54*seam);
  float streamLight=smoothstep(.449,.68,bundle+.52*ray+.82*weave+.27*(vein.b-.5)-.267*seam);
  wire=smoothstep(.74,.965,.71*fibre(83.*arc+1.21)+.22*thread+.26*vein.g+.17*strandlet);
  wire+=.72*smoothstep(.785,.971,.79*fibre(139.*arc-1.6*strand.g)+.37*vein.b+.13*strandlet);
  float dart=smoothstep(.715,.935,glint+.20*thread+.136*strandlet);
  float entry=smoothstep(.005,.116,t)*(1.-smoothstep(.802,.995,t));
  fibreLight=(.82*streamLight+.53*dart+.021*high+.14*smoothstep(.52,.95,strandlet))*(.17+.86*entry);
  fibreLight*=1.-.33*side-.21*buried;
  // 迎光的发冠先亮起。越靠近额角，能透出白光的发丝越细、越短。
  fibreLight*=mix(.032+.29*vein.b,1.17,smoothstep(.061,.33,t));
  fibreLight+=.53*rising*smoothstep(.27,.68,t)*(.89*streamLight+.27*dart+.37*ridges);
  fibreLight*=1.-.4*frostLight;
  fibreLight*=1.-.77*seam;
  colour=.039+.025*top+(flow*coat+streak*(.089+.207*side+.137*buried))*(.23+.85*root);
  colour+=emergence*(.06+.136*body)+.039*top*root;
 }else if(fringe){
  // 额前的主弧在转折处连成面，耳侧副束收光，根部和梢部分别逐渐融入下层。
  float lead=id==5?1.:id==8?.69:.2;
  float arch=bell(t-.37-.054*localView.y,.25);
  float root=smoothstep(.004,.177,t);
  float split=.5+.5*fibre(phase+.87*seed+.86*sin(8.*t));
  vec3 layer=texture(uNoise,vec3(cos(phase)*.31,sin(phase)*.31,.38*t+seed*.42)).rgb;
  float scatter=dot(vec3(.53,.31,.16),layer);
  fibreLight=smoothstep(.24,.84,.18*lead+.18*arch+.24*split+.70*weft+.39*silk+.59*scatter-.12);
  fibreLight*=(.18+.58*root+.07*lead)*(1.-.49*smoothstep(.48,.97,t));
  colour=.062+(.143+.145*tone+.138*lead+.103*arch+.09*split+.103*spec+.275*weft+.139*silk+.414*(scatter-.5))*(.16+.84*root);
  colour*=1.-.233*smoothstep(.57,1.,t)-.059*uWarm+.102*emergence;
  colour+=.087*lead*smoothstep(.41,.82,t)+.031*emergence;
  if(seed>=20.&&seed<28.)colour+=.185*bell(t-.34,.29);
 }else if(bun){
  fibreLight=.16+.31*(.5+.5*fibre(phase*5.))+.25*weft;
  float fold=smoothstep(.06,.3,t)*(1.-smoothstep(.71,.93,t));
  colour=.029+(.321+.175*fibre(phase*5.)+.35*weft+.17*silk+.194*spec)*fold;
 }else if(base){
  // 束间只透出一层深青底发，鬓线上无横向纹路。
  float loose=(1.-smoothstep(.92,.947,O.y))*(1.-smoothstep(-.034,.01,O.z));
  colour=.089+.077*shine+.035*rim+.31*loose;
 }else if(stream){
  fibreLight=smoothstep(.30,.92,.23+.49*tone+.54*weft+.23*silk);
  float crest=.56+.39*fibre(phase*1.22+seed);
  colour=.323+.276*tone+.105*crest+.076*spec+.26*weft+.15*silk;
  colour*=.82+.14*sin(t*4.76+seed*.4);
  colour+=.106*(1.-smoothstep(.71,.87,t))*smoothstep(.46,.91,-localView.x);
  if(front)colour*=1.127;
  colour+=.193*rear;
 }else{
  float tail=id==48?.32:behind?.345:.34;
  colour=tail+.072*fibre(phase+.3)+.087*weft+.05*silk+.077*spec+.062*rear;
  if(behind){
   float under=smoothstep(.025,.048,abs(O.x))*(1.-smoothstep(.877,.941,O.y));
   colour+=.149*under-.13*(1.-under);
  }
 }
 vec4 g=texture(uNoise,O*vec3(6.7,4.01,6.7)+uT*vec3(.013,-.025,.008));
 if(id==53||id==54)colour*=.81+.26*(1.-smoothstep(.869,.931,O.y));
 if(cap&&abs(vFX.x-6.)<.4)colour*=.85+.108*weft+.25*smoothstep(.44,.81,t);
 if(bun)colour*=.43+.49*smoothstep(.22,.64,t);
 if(tied&&!nape)colour*=.838+.204*g.g+.13*g.r+.034*emergence;
 if(cap&&vFX.x<1.5)colour+=.014*silver+.034*emergence;
 if((fringe||cap)&&!nape)colour+=.058*(g.b-.5)+.24*(g.g-.5)*smoothstep(.18,.72,colour);
 // 顺着头皮把额角的暗根揉进亮绺，鬓梢仍在眉尾之外。
 float scalp=smoothstep(.067,.076,O.z)*(1.-smoothstep(.945,.966,O.y))*smoothstep(.939,.944,O.y);
 if(tied||base)colour=mix(colour,.20+.043*weft+.019*silk,scalp*.69);
 float lit=colour*(.798+.22*(nape?.49:g.r)+.068*shine+.067*silver)+.079*rim;
 // 化光时保留几缕主发的体积和流动，细纹先被雾吞没。
 float mistFlow=g.g;
 if(uBreak>.015){
  mistFlow=.56*g.g+.44*cloud(O*vec3(11.,6.1,8.)+vec3(.011,-.076,.013)*uT);
  lit=mix(.23+.44*mistFlow+.16*rim+.109*shine,lit,detail);
 }
 vec3 deep=vec3(.0007,.018,.016),jade=vec3(.018,.339,.202),mint=vec3(.258,.948,.703);
 vec3 c=mix(deep,jade,smoothstep(.014,.607,lit));
 c=mix(c,mint,smoothstep(.412,.929,lit));
 c+=vec3(.413,.798,.679)*smoothstep(.81,1.23,lit);
 c+=vec3(.078,.931,.523)*(.081*silver+.063*emergence+.212*uWarm)*lit;
 if(tied&&!nape)c+=vec3(.24,.37,.296)*(.027+.165*silver+.171*rim+.062*g.b)*(.12+.91*lit);
 // 亮束与深色透光分别求值。只在灵体材质上着色，交还原有的首面深度和消散次序。
 float crownTop=cap&&vFX.x<1.5?1.:0.;
 float weight=base?.05:(stream||nape?.35:behind?.18:1.);
 float light=clamp(fibreLight,0.,1.22);
 float frost=smoothstep(.18,.83,.72*g.a+.28*g.b);
 float grazing=smoothstep(.47,.92,localView.y);
 float hairline=(1.-grazing)*smoothstep(.009,.066,O.z);
 light*=mix(.72+.51*frost,.21+1.06*frost,hairline);
 if(fringe||cap&&vFX.x>3.5)light*=.71+.16*grazing;
 float field=(.81+.31*g.g+.25*g.b)*(.85+.28*silver+.14*shine);
 float edge=pow(rim,1.4);
 float power=ice*(1.+.07*uEye);
 float bodyLight=.29*light+.48*light*light+.068*edge;
 vec3 core=vec3(.615,2.11,1.43)*min(.924,bodyLight)*power;
 vec3 halo=vec3(.044,.268,.29)*(.158+.19*light+.46*edge+.16*g.r+.35*grazing*crownTop)*ice;
 vec3 hollow=c*mix(vec3(1.),vec3(.34,.49,.67),sat(max(crownTop*(1.-.28*light),(.63+.32*hairline)*ice)));
 vec3 luminous=hollow+(core+halo)*field;
 // 发顶见光时，较宽的青色透光沿弧线连到簪下。细白亮边独立于宽束。
 luminous+=vec3(.037,.225,.246)*ice*crownTop*smoothstep(.25,.68,t);
 float archLight=rising*smoothstep(.065,.384,t)*(.29+1.36*sheet);
 luminous+=vec3(.179,.87,.495)*ice*crownTop*archLight;
 luminous+=vec3(.112,.521,.384)*frostLight*crownTop*(.39+.61*sheet);
 if(crownTop>.5||fringe){
  // 逆光只在束缘穿出来，发束转到正面时保留一层短小的晶亮断丝。
  vec3 flake=texture(uNoise,O*vec3(16.,17.,14.)+vec3(.0,.031,-.022)*uT).gba;
  float cut=smoothstep(.38,.77,.51*flake.y+.49*flake.z+.24*(g.b-.5));
  float lace=smoothstep(.46,.86,.65*flake.z+.32*cut+.26*silk+.33*weft+.24*lit);
  float borderLight=smoothstep(.31,.81,1.-abs(dot(V,N)));
  float peak=(.76*charge+.41*gaze)*(.14+.57*cut+.51*lace);
  float breath=ice*(.22+.42*rising)*borderLight;
  luminous+=vec3(.21,.96,.71)*breath*(.21+.61*lace+.43*cut);
  luminous+=vec3(.12,.57,.398)*peak*(.25+.85*lit);
  luminous+=vec3(.73,1.53,1.19)*peak*lace*lace*uDust;
  luminous*=mix(vec3(1.),vec3(.29,.44,.73),seam*ice*(1.-.81*frostLight));
  luminous+=vec3(.22,.97,.71)*rising*borderLight*(.16+.93*cut)*(.84+.19*lace);
  luminous+=vec3(.92,1.58,1.27)*wire*ice*(.74+.37*flake.z)*(.95-.54*frostLight)*smoothstep(.018,.25,t);
  if(crownTop>.5)luminous*=1.-.55*(1.-smoothstep(.04,.24,t))*(1.-.32*g.b)*ice*(1.-.91*frostLight);
 }
 // 金光从侧后方移到头顶时，发面仍透出青绿，留出束底的背光阴影。
 float late=smoothstep(27.1,31.4,uNow);
 vec3 reflection=vec3(.012,.38,.199)*(.041+light*.56+lit*.33)*(1.-.67*seam);
 luminous*=mix(vec3(1.),vec3(.42,.78,.69),late*.87);
 luminous+=vec3(.012,.42,.186)*late*crownTop*(.28+sheet*.63+.09*wire)*(.24+.76*uWarm);
 luminous+=late*(reflection*(.33+.47*crownTop+.25*uWarm)+vec3(.006,.069,.022)*rim);
 luminous.r*=1.-.56*late;
 if(fringe){
  float tip=smoothstep(.43,.96,lit+.45*weft+.14*silk);
  luminous+=vec3(.138,.57,.331)*late*tip;
 }
 if(crownTop>.5){
  luminous*=1.-passing*(.8-.29*sheet);
  luminous+=vec3(.16,.27,.22)*wire*passing;
  luminous*=1.-.21*charge;
  float rimLock=smoothstep(.65,.98,abs(vFX.w));
  luminous+=vec3(.053,.48,.311)*rising*rimLock*(.26+.7*frost);
  luminous*=1.-.34*late*(1.-uWarm)*(1.-sheet);
  luminous+=vec3(.161,.42,.275)*late*wire*(.73+.24*frost);
 }
 // 初生时簪下的强背光已经透出，先让青色发缝成形，再放开亮丝。
 if(crownTop>.5||fringe){
  float early=(1.-forming)*(.58+.42*crownTop);
  luminous*=mix(vec3(1.),vec3(.197,.367,.353),early);
  luminous+=vec3(.15,.41,.27)*wire*early;
  float jadeRidge=smoothstep(.31,.79,.58*lit+.35*light+.39*sheet+.31*weft);
  vec3 green=vec3(.003,.081,.054)+vec3(.039,.782,.405)*jadeRidge;
  luminous=mix(luminous,green,uWarm*.61);
 }
 c=mix(c,luminous,weight*detail);
 float alpha=tied||base?.959:stream?.912:.806;
 // 有首面遮挡的发根只渐变颜色，压低覆盖率会把身后的天光透到额上。
 if(fringe||cap)alpha=mix(.995,.969,smoothstep(.08,.30,t));
 if(!tied&&!base)alpha*=1.-.23*smoothstep(.25,.84,t);
 if(uOriginal>.5){
  c=vec3(.008,.012,.018)*(.5+lit*2.)+vec3(.033,.048,.056)*rim;
  alpha=1.;
 }
 alpha*=smoothstep(.0,.22,live)*(1.-smoothstep(.276,.685,uBreak+.136*(.5-mistFlow)));
 if(uTerrace>.5&&uOriginal<.5&&O.y<.70)alpha*=smoothstep(.478,.627,O.y);
 gl_FragColor=vec4(c*uSpirit,alpha);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
