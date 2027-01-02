import {mist} from './灵体.js'
import {rail} from './星尘.js'
// 一处局部光场。胚心取胸骨和颅底之间的点，帘后聚形，破体后下移至云谷。
// 画面明暗来自有界光程、受风涡流和实面抛出的丝缕。没有屏幕空间素材。
const sky=mist+`
uniform vec4 uCycle;
uniform float uWell,uEcho;
uniform vec3 uHeart,uFocus;
uniform mat4 uChest;
const vec3 ice=vec3(.041,.591,1.),cyan=vec3(.006,.963,.63),mint=vec3(.439,1.,.707);
const vec3 blue=vec3(.009,.095,.524),jade=vec3(.003,.423,.33),white=vec3(.844,.971,1.);
const vec3 gold=vec3(1.,.541,.112),sun=vec3(1.,.828,.421);
float flow(vec3 p){
 vec4 a=textureLod(uNoise,p,0.);
 return .48*a.r+.29*a.g+.15*a.b+.08*a.a;
}
float range(float t,float a,float b,float c,float d){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
`
const boundary=sky+`
varying vec3 B;
varying float invZ;
varying vec2 project;
void main(){
 B=position;
 vec4 v=modelViewMatrix*vec4(B,1.);
 float scale=length(modelMatrix[1].xyz);
 invZ=-v.z/scale;
 project=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]/scale);
 gl_Position=projectionMatrix*v;
}`
const header=sky+`
uniform float uHasSolid;
uniform highp sampler2D uSolid;
varying vec3 B;
varying float invZ;
varying vec2 project;
`
const field=header+`
uniform vec2 uStride;
float sheer(float x,float w){
 float s=.37*(abs(dFdx(x))/uStride.x+abs(dFdy(x))/uStride.y);
 return bell(x,w+s)*w/(w+s);
}
vec4 volume(vec3 p,float age,float distance,float offset){
 vec3 unit=normalize(p+.0001);
 float r=length(p);
 vec3 drift=vec3(.041,.027,-.113)*age;
 vec3 curl=textureLod(uNoise,.49*p-.034*unit*age+drift,0.).gba-.5;
 vec3 stretch=(p*.43+unit*.28)*(1.01+.096*offset);
 vec3 u=stretch+.194*curl-unit*age*.089;
 float a=flow(u+drift*.13);
 vec3 warp=textureLod(uNoise,p*.72+u*.351+curl*.17+drift*.86,0.).gbr-.5;
 float b=flow(1.931*u+warp*.22-drift*.34);
 float c=flow(p*2.071+warp*.41+curl*.3+drift*1.78);
 float d=flow(p*4.25+warp*.31+curl*.51-unit*age*.58);
 float f=.414*a+.31*b+.165*c+.11*d;
 float cold=flow(p*.31+vec3(.3,.8,.5)+unit*.41+curl*.151);
 float heat=sat(.73*f+.53*cold-.148+.12*offset);
 float peak=smoothstep(.326,.78,f);
 float fire=smoothstep(.52,.78,heat+.11*offset);
 vec3 hue=mix(mix(blue,ice,.16+.78*peak),cyan,smoothstep(.32,.64,cold));
 hue=mix(hue,mint,smoothstep(.42,.71,f));
 hue=mix(hue,sun,smoothstep(.603,.81,heat));
 float ridge=f+.22*(b-.5)+.077*(d-.5);
 float whorls=sheer(ridge-.514,.021)+.46*sheer(ridge-.594,.013)+.31*sheer(ridge-.419,.008);
 float veil=bell(heat-.483,.101);
 vec3 color=hue*(.13+.71*peak+sq(fire))*(.28+.85*c);
 color+=mix(ice,white,heat)*whorls*(.054+1.53*sq(peak))*(.32+.54*b+.51*c);
 color+=mix(jade,sun,fire)*.39*sq(veil)*c;
 color+=mix(cyan,white,b)*.41*bell(peak-.62,.13)*f;
 return vec4(color,heat);
}
void main(){
 // 在雾球内找当下视线离胚心最近的一点，按不同弦段取样。
 vec3 Z=uViewer-uHeart;
 vec3 ray=B-Z;
 float len=length(ray);
 vec3 V=ray/len;
 float axis=dot(-V,Z);
 vec3 M=Z+V*axis;
 float r=length(M);
 float appear=uCycle.x,blast=uCycle.y,part=uCycle.z,after=uCycle.w;
 float reach=sat(uBreak*.89);
 float fade=smoothstep(-.17,.264,axis);
 float over=1.-smoothstep(.72,1.711,r*.72);
 if(fade*over<.0001)discard;
 float age=uT-.28;
 if(uNow>13.8)age=uT-18.23;
 if(uNow>39.)age=uT-43.04;
 float velocity=1.-1.24*step(13.8,uNow);
 float fly=max(.0,age);
 float up=1.-smoothstep(.32,.78,uBreak);
 vec3 drift=vec3(.012,.013,.023)*age;
 vec3 M0=M;
 vec3 curl=textureLod(uNoise,M0*.581+drift*1.32,0.).rgb-.5;
 vec3 N=normalize(M+.083*V+.081*curl);
 vec3 A=normalize(M+.028*V+.102*curl);
 vec3 spin=textureLod(uNoise,N*.79-drift*.36,0.).grb-.5;
 vec3 R=normalize(M+.012*V+.023*spin);
 vec3 knot=normalize(M+.013*V+.026*curl);
 float angle=flow(A*.61+drift);
 float hair=flow(N*2.131+drift*.831+.136*spin);
 vec4 stripe=textureLod(uNoise,R*.846+drift*.277+M*.156+spin*.058,0.);
 vec4 dust=textureLod(uNoise,knot*1.41+drift*.121+M*.018,0.);
 float shafts=pow(stripe.x,3.)+.57*pow(stripe.y,4.)+.61*pow(stripe.z,6.)+.51*pow(stripe.w,12.);
 float split=pow(dust.y,5.)+.71*pow(dust.g,7.)+.23*pow(dust.w,9.);
 float dye=flow(N*.619+vec3(.42,.64,.36)-spin*.063+drift*.36);
 vec3 tint=mix(mix(blue,ice,smoothstep(.28,.54,dye)),cyan,smoothstep(.44,.71,angle));
 tint=mix(tint,white,sq(smoothstep(.34,.83,hair)));
 tint=mix(tint,sun,smoothstep(.665,.818,angle+.12*(hair-.5)));
 float root=length(Z);
 float frustum=smoothstep(.053,.369,root);
 float front=r+.129*(hair-.5)+.186*(angle-.53);

 float shear=1.+.093*sin(age*4.531);
 vec3 q=vec3(M.x,M.y*.956,M.z)*shear;
 vec4 one=volume(q+V*(.22+.087*angle),age,r,.0);
 vec4 two=volume(q-V*.126+spin*.09,age,r,.31);
 vec4 three=volume(q*.641+.431*V+vec3(.13,.06,-.18),age,r,-.04);
 float life=1.-smoothstep(.55+angle*.23,1.88,r);
 float roll=flow(M*.51+.42*N+drift);
 float l=pow(.21+roll,3.);
 float strength=clamp(.32+.83*one.a+.35*two.a,.0,1.31);
 vec3 mantle=(one.rgb*.638+two.rgb*.581+three.rgb*.452)*strength;
 vec3 luminous=tint*(.082+.33*shafts+.09*split)*(.6+hair)*(.36+angle);
 float horizon=sat(1.-smoothstep(.12,1.03,front));
 float nimbus=bell(front-.432,.313);
 float power=1.06+.34*sin(age*2.04)+.13*sin(age*3.34);
 float span=bell(front,.76);
 float volumePower=(.14+.68*nimbus+.31*horizon)*(.51+l);
 vec3 body=mantle*volumePower;
 vec3 outside=mix(tint,ice,.094)*life*smoothstep(.09,.48,r)*(.15+1.21*shafts+.58*split)*(.61+1.33*l);
 outside+=luminous*life;
 vec3 burst=(body*(.866+.17*power)+outside+.43*mantle*span+.18*mint*span)*(1.-smoothstep(.98,2.2,r));
 burst+=tint*(.23+1.431*shafts+.42*split)*life*life*power;
 float shockRadius=.16+1.65*clamp(age/.87,0.,1.);
 burst+=mantle*.68*bell(front-shockRadius,.146);
 vec3 draw=mix(mantle,vec3(.041,.78,.61)*one.rgb,.45)*bell(front,.476)*(.23+.43*l);
 draw+=tint*(.91*shafts+.68*split+.081)*(.14+.96*l)*bell(front,.69);
 draw+=mix(sun,white,dye)*.38*bell(front,.13);
 vec3 release=.82*body+.46*outside+.34*mantle*span;
 release+=tint*(.11+.84*shafts+.25*split)*(.46+.61*l)*life;
 release+=mix(cyan,sun,smoothstep(.392,.788,angle))*sq(nimbus)*.34*two.a;
 float gate=1.-smoothstep(.21+.33*(1.-reach),1.84,r);
 float born=smoothstep(1.57,4.95,uNow);
 float hold=smoothstep(46.31,48.23,uNow);
 vec3 left=release*(.31+.44*hold)*(.29+.72*gate)*(.49+.73*smoothstep(.07,.39,r));
 left+=mantle*bell(front,.412)*.36;
 float channel=smoothstep(.17,.71,angle+.26*(roll-.5));
 float beam=.094+.32*channel+.86*pow(hair,2.);
 burst*=.46*(.39+.93*beam)*(.56+.54*smoothstep(.01,.426,r));
 burst*=mix(vec3(.41,.68,1.06),vec3(1.23,1.14,.58),smoothstep(.34,.68,angle));
 burst+=tint*life*pow(sat(.18+hair),6.)*.68*nimbus;
 // 地面留出暗口。青气沿腰侧外泄，随破体的瞬间冲开金色上涡。
 float top=smoothstep(-.28,.227,M.y+.13*(roll-.51));
 float vertical=smoothstep(.18,.93,N.y);
 float shoot=smoothstep(.27,.84,.72*vertical+.43*dye-.23*spin.y);
 float lower=bell(M.y+.127,.233);
 vec3 dye0=mix(vec3(.041,.57,1.53),vec3(.054,1.65,.938),smoothstep(.22,.59,roll+.17*spin.x));
 dye0=mix(dye0,vec3(2.54,1.27,.461),shoot);
 vec3 misty=(release*.095+left*.136)*dye0;
 misty+=tint*(.16*span+.245*shafts)*top*shoot*gate;
 misty+=vec3(.019,.73,.433)*lower*(.014+sq(hair)*.34+.14*shafts)*life;
 misty*=(.15+.85*top)*(.91+.35*vertical);
 // 凝聚时取暖色天顶，在最亮一圈之外保留折射出的青紫窄缝。
 burst*=mix(vec3(.614,.89,1.016),vec3(1.67,1.08,.84),sat(.19+.39*vertical+.456*dye));
 burst+=vec3(1.4,.78,.32)*span*pow(sat(.18+angle),5.)*(.22+shafts)*roll;
 burst*=.4+.6*smoothstep(-.77,-.216,M.y+.14*(hair-.5));
 // 形体退后，余光从更低的云中沿径向抽出，保留空气本身的暗处。
 float sweep=pow(max(.0,stripe.x),3.)+sq(dust.g)*.29+pow(dust.r,8.);
 float arc=smoothstep(.3,.8,angle+.37*(dye-.49));
 vec3 sparks=mix(mix(ice,cyan,smoothstep(.38,.62,dye)),sun,arc);
 float exit=smoothstep(47.84,49.71,uNow);
 float lane=sat(r*.89)*.44+.56;
 vec3 rays=sparks*lane*(.13+1.22*shafts+.56*split+.531*sweep)*pow(sat(.24+hair),3.)*life;
 vec3 wake=(.051*left+.266*rays+.064*outside)*mix(vec3(.261,1.19,1.06),vec3(2.92,1.07,.77),arc);
 wake+=vec3(.0,.196,.19)*pow(sat(one.a),2.)*bell(front,.57);
 // 星云从胸腹上方打开。在同一条光路内将横向细节冻结在方向上，
 // 纵向按各层风速采样。升温在浪头内缘发生，保留青蓝的缝隙。
 float flare=range(uNow,18.146,18.52,18.676,19.394);
 float held=range(uNow,17.996,18.086,18.202,18.49);
 float sustained=range(uNow,18.417,19.311,23.17,23.727);
 float filaments=pow(sat(.084+stripe.b),7.)+.61*pow(dust.r,7.);
 vec3 sector=normalize(M+.061*V);
 vec3 streak=M*.219+sector*.374;
 vec3 laneV=vec3(.014,.019,-.017)*age;
 vec3 bruise=textureLod(uNoise,.93*streak-laneV*.38-.033*age*sector,0.).rga-.5;
 vec3 rip=textureLod(uNoise,streak*1.68+bruise*.096+laneV*.45-.071*age*sector,0.).gab-.5;
 vec3 fan=sector*.492+.097*M+.061*bruise+.036*rip;
 float spoke=flow(fan+laneV*.881);
 float lace=flow(fan*1.981+.094*bruise-laneV*.441);
 float ray1=flow(1.03*streak+laneV*.81+bruise*.104-.077*age*sector);
 float ray2=flow(1.76*streak+laneV*.57+rip*.127-.162*age*sector);
 float ray3=flow(4.81*streak+laneV*.61+rip*.233-.449*age*sector);
 vec4 sparkle=textureLod(uNoise,sector*2.381+.15*M+.086*laneV+.019*rip,0.);
 float arm=flow(.732*fan+vec3(.469,.017,.91)+laneV*.47);
 float temp=.396*ray1+.254*ray2+.112*ray3+.27*spoke+.102*lace;
 float beamWave=smoothstep(.342,.728,temp);
 float crown=.64*arm+.164*spoke+.314*ray1+.086*ray3;
 float noise=.52*one.a+.26*two.a+.24*three.a;
 float radius=r+.374*(noise-.549)+.294*(arm-.5)+.194*(ray2-.521)+.211*(spoke-.47);
 float middle=bell(radius-.136,.214);
 float flash=bell(radius-.283,.289)*(.27+sq(.254+noise));
 float ball=bell(radius,.684);
 float outer=bell(radius-.53,.49);
 float fadeout=1.-smoothstep(.197,1.667,radius);
 float beads=pow(sparkle.r,5.)+.517*pow(sparkle.g,6.)+.33*pow(sparkle.b,8.);
 float splitray=.056+.839*beamWave+.63*pow(lace,4.)+.31*beads+.33*sq(spoke)+.16*pow(ray3,4.);
 float flame=smoothstep(.493,.731,crown);
 vec3 primary=mix(vec3(.006,.128,.237),vec3(.002,.826,.473),smoothstep(.455,.681,crown));
 primary=mix(primary,vec3(.037,.467,1.59),smoothstep(.337,.691,spoke+.264*spin.y)*smoothstep(.37,.754,ray1+.117));
 float amethyst=smoothstep(.521,.729,.57*lace+.437*roll+.29*ray2-.081*ray3);
 primary=mix(primary,vec3(.495,.187,1.27),amethyst*.667);
 primary=mix(primary,vec3(.016,1.008,.979),smoothstep(.517,.764,ray1-.221*spin.x)*.847);
 // 汇聚与化光分别从谷底和袖后起势，留出上方的金色云隙。
 vec3 columnDir=normalize(M+.087*V);
 float upwind=smoothstep(.16,.936,columnDir.y+.23*(spoke-.52));
 float hotshaft=bell(M.x+.18*M.z,.246+.319*abs(M.y))*smoothstep(.04,.336,M.y);
 vec3 solar=vec3(1.52,.861,.27)*(.077+.97*sq(lace)+.73*sq(ray1)+.63*beads);
 vec3 cool=mix(primary,vec3(.028,.529,.749),.23);
 // 汇聚时没有爆发和逸流，后面的光谱、破体与散印层权重均为零。
 if(appear>0.){
  draw*=.29+.49*upwind+.13*sq(spoke);
  draw+=cool*life*pow(sat(splitray),2.)*.29;
  draw+=solar*(.13+.31*hotshaft)*upwind*gate;
  draw*=.83+.311*beamWave;
  vec3 col=draw*appear*(.49+.26*(1.-born));
  col*=mix(vec3(.49,1.09,.863),vec3(1.04,1.,1.05),smoothstep(.18,.61,dye));
  gl_FragColor=vec4(col*fade*frustum*over*uSpirit*uField,1.);
  return;
 }
 vec3 filament=mix(vec3(.058,.953,.793),vec3(.377,.618,1.332),.37+.58*spoke);
 filament=mix(filament,vec3(.926,.487,1.221),.83*amethyst);
 filament=mix(filament,vec3(.746,1.41,.183),smoothstep(.453,.702,dye+.214*(ray3-.5)));
 vec3 ivory=mix(vec3(.269,1.085,.921),vec3(1.861,1.37,.211),flame);
 vec3 opal=mix(vec3(.273,.662,1.71),vec3(.734,1.32,.882),smoothstep(.401,.618,spoke+.08*ray2));
 vec3 full=mix(opal,ivory,smoothstep(.411,.739,noise+.43*(ray1-.493)));
 float bodyWave=smoothstep(.37,.679,temp+.163*(noise-.511));
 float ribbon=sheer(temp-.594,.027)+.23*sheer(temp-.681,.009);
 float arch=sheer(ray2+.21*ray3+.29*noise-.785,.018);
 float wave=bell(radius-.386,.316);
 vec3 nebula=primary*sq(splitray)*fadeout*1.063;
 nebula+=filament*fadeout*(.061+1.04*beads+.52*pow(ray3,5.))*sq(.182+beamWave)*(.21+.79*outer);
 nebula+=opal*ball*(.077+.434*splitray+.592*bodyWave)*(.43+.64*ray2);
 nebula+=full*flash*(.527+1.21*bodyWave+.951*sq(ray1)+.68*l);
 nebula+=ivory*middle*(.363+1.1*sq(ray2)+.43*beamWave);
 nebula+=vec3(.244,.625,.568)*ball*(.13+.673*sq(ray2)+.29*splitray);
 nebula+=filament*wave*(ribbon*.519+.57*arch)*(.245+.61*spoke);
 nebula+=mix(white,sun,smoothstep(.418,.683,arm))*flash*(.121+1.14*sq(ray2)+.43*lace+.632*beamWave);
 // 透过星云仍能看见近山，最亮的一圈环绕身体，而非压在眉心。
 float foldThrough=smoothstep(.47,.769,beamWave+.37*(ray1-.49));
 nebula*=.27+.36*foldThrough+.46*ball+.21*noise;
 nebula+=primary*.043*life*sq(lace);
 vec3 impact=mix(vec3(.141,.764,.611),vec3(.457,.762,1.16),ray1);
 impact=impact*(.292+.83*sq(beamWave)+.64*sq(ray2)+.279*filaments+.383*sq(ray1))*ball;
 impact+=mix(sun,mint,arm)*flash*(.231+1.19*arch+.473*ribbon+.63*sq(ray1));
 impact+=vec3(.764,1.01,.91)*flash*noise*(.16+.693*beamWave);
 impact+=primary*sq(splitray)*.41*life;
 burst=mix(burst*.51+impact*.839,nebula*.84+burst*.087,sustained);
 burst+=flare*impact*.862;
 burst*=mix(vec3(1.),vec3(.22,.194,.961),held);
 burst+=held*vec3(.078,.326,.219)*splitray*span;
 burst*=.26+.74*range(uNow,17.635,17.954,23.25,23.714);
 // 浪心保留金白的间隙。限制近核辐量后再引出外圈彩色光束。
 vec3 origin=burst;
 float armature=bell(radius-.254,.171)*(.41+.82*sq(noise)+.19*arch);
 float cloudPatch=bell(radius-.397,.286)*smoothstep(.384,.724,.34*ray1+.28*spoke+.61*noise);
 vec3 laceLight=mix(vec3(.046,.77,.84),vec3(1.64,1.19,.274),smoothstep(.436,.626,crown));
 vec3 sapphire=mix(vec3(.009,.341,1.18),vec3(.032,.771,.388),smoothstep(.32,.65,arm+.31*(spoke-.53)));
 sapphire=mix(sapphire,vec3(.432,.093,.947),smoothstep(.63,.82,.71*lace+.25*ray1+.17*spoke)*.44);
 vec3 polar=normalize(M+.017*V);
 vec3 current=polar*.517+.087*M-.033*age*polar+vec3(.16,.82,.94);
 vec4 thin=textureLod(uNoise,current*2.19-.27*laneV+.036*bruise,0.);
 vec4 clouded=textureLod(uNoise,current+.052*rip,0.);
 float pole=.403*pow(thin.g,5.)+.84*pow(thin.r,3.)+.31*pow(thin.a,7.)+.52*pow(clouded.b,5.);
 float throwOff=smoothstep(.076,.581,radius)*(1.-smoothstep(.48,1.783,radius));
 float fingers=.42*beamWave+.146*lace+.44*pow(ray1,3.)+.57*pole+.43*sq(clouded.g);
 float darkgap=.23+.74*smoothstep(.265,.94,fingers);
 burst*=vec3(.239,.171,.171)*(.69+.61*foldThrough+.24*arch);
 burst+=cloudPatch*laceLight*.239*darkgap;
 burst+=sapphire*throwOff*darkgap*(.094+.774*sq(fingers)+.39*sq(beamWave));
 burst+=vec3(.038,.491,.5)*throwOff*sq(pole)*.49;
 burst+=filament*throwOff*darkgap*(.39*pow(1.-thin.x,7.)+.491*pow(clouded.g,8.)+.127*arch);
 burst+=laceLight*armature*(.13+.62*ribbon+.51*sq(ray2))*(.27+.89*foldThrough);
 burst+=vec3(1.73,1.21,.417)*bell(radius-.347,.166)*(.02+.69*arch+.32*foldThrough)*sq(arm+.19);
 burst=mix(origin*(.46-.29*held-.21*flare)+(.39+.72*held)*sapphire*throwOff*.67*beamWave,burst,smoothstep(18.293,18.97,uNow));
 burst*=.74+.21*sustained;
 // 用三个球面层把内侧的白焰推开。前层游丝较快，外层留出饱和蓝、翠、紫和黑的缝。
 float whitehot=range(uNow,18.116,18.511,22.81,23.678);
 float previous=range(uNow,17.66,17.89,18.056,18.219);
 float lag=range(uNow,23.16,23.91,24.46,25.82);
 float time0=age*1.33;
 vec3 wedge=normalize(M+.024*V+.061*curl);
 vec3 bed=wedge*.33+M*.178;
 vec3 slush=textureLod(uNoise,bed+.18*laneV-wedge*.099*time0,0.).gba-.5;
 vec4 river0=textureLod(uNoise,bed+.069*slush-.097*time0*wedge+.073*laneV,0.);
 vec4 river1=textureLod(uNoise,bed*1.83+.087*slush-.164*time0*wedge+.52*laneV,0.);
 vec4 river2=textureLod(uNoise,bed*4.31+.086*slush-.483*time0*wedge+.31*laneV,0.);
 float oil=.43*dot(river0,vec4(.681,.261,.049,.009))+.32*dot(river1,vec4(.47,.37,.134,.026))+.21*dot(river2,vec4(.381,.379,.203,.037));
 float channel0=smoothstep(.28,.641,oil);
 float spray=sheer(oil-.481,.031)+.39*sheer(oil-.412,.016)+.48*sheer(oil-.598,.021);
 float froth0=.23+.36*channel0+.69*pow(river2.g,5.)+.37*spray+.64*pow(river1.r,4.);
 float weave=smoothstep(.241,.721,.62*spoke+.47*arm-.16*spin.z);
 vec3 storm=mix(vec3(.001,.389,1.27),vec3(.018,1.107,.653),weave);
 storm=mix(storm,vec3(.43,.196,1.28),.41*smoothstep(.631,.821,laneV.y+.62*lace+.34*crown));
 float irisPower=.16+1.26*sq(channel0)+.23*spray+.33*pow(1.-river1.b,6.);
 float arg0=radius+.352*(oil-.46)+.176*(ray1-.51);
 float outer0=smoothstep(.204,.739,arg0)*(1.-smoothstep(.861,1.83,arg0));
 float inner0=bell(arg0-.288,.311);
 vec3 salt=mix(vec3(.184,.946,1.077),vec3(.908,1.327,.567),smoothstep(.41,.623,.51*arm+.49*spoke+.23*(river1.g-.59)));
 vec3 streaks0=storm*outer0*irisPower*(.38+.47*sq(splitray)+1.17*pow(river2.r,5.)+.74*pow(river1.g,4.));
 vec3 nimbus0=(salt*(.28+.763*irisPower+.211*spray)+vec3(1.09,.872,.77)*(.09+.31*spray+.377*channel0))*inner0;
 nimbus0+=salt*bell(arg0-.497,.191)*(.024+.713*spray+.19*irisPower)*(.137+1.21*channel0);
 float cut0=bell(M.y-.174,.101)*bell(M.x,.227);
 float hold0=smoothstep(.08,.391,length(Z));
 vec3 front0=vec3(.918,1.24,1.07)*inner0*(.08+.36*spray+.461*irisPower)*(.24+.38*ray1+.26*spoke);
 burst=burst*mix(vec3(1.),vec3(.426,.717,.96),whitehot);
 burst*=1.-.39*whitehot*cut0;
 float wash=smoothstep(18.32,18.97,uNow);
 float cutLight=(.21+.81*wash)*(.37+.74*channel0);
 burst+=whitehot*(.64*streaks0+.41*nimbus0+.36*front0)*cutLight;
 burst*=mix(vec3(1.),vec3(.793,.927,.98),whitehot);
 float gulf=bell(arg0-.472,.271)*sq(1.-channel0);
 burst*=1.-.61*gulf*whitehot;
 burst+=vec3(1.161,1.177,.491)*whitehot*bell(arg0-.34,.26)*(.077+.157*spray+.416*sq(arm))*(.31+1.12*sq(froth0));
 burst+=vec3(.019,.484,.687)*whitehot*(.171+.216*sq(arm))*sq(irisPower)*outer0;
 burst*=1.-.331*flare;
 burst+=vec3(.092,.67,.973)*previous*(.046+.489*channel0)*(.31+.57*froth0);
 burst+=vec3(.026,.641,.97)*held*(.092+.329*spray+.557*froth0)*(.24+1.021*irisPower);
 burst=mix(burst,burst*vec3(.15,.37,.66),lag);
 burst+=lag*(.277*storm+.119*salt)*bell(r-.19,.321)*(.16+.623*spray+.847*irisPower+.21*foldThrough);

 burst+=vec3(.013,.32,.29)*sustained*life*sq(thin.b)*.051;
 // 第一场气浪逐渐变为沿弦撕开的高饱和外束，层间保留山体的暗隙。
 float sprint=range(uNow,18.361,18.794,22.75,23.369);
 float fracture=bell(arg0-.527,.416);
 float spray0=smoothstep(.32,.89,.59*river0.r+.49*river1.g+.21*river2.b-.13);
 float depth0=sat(.71*foldThrough+.671*spray0-.23*channel0);
 burst*=1.-sprint*(.24*inner0+.441*sq(1.-spray0)*bell(arg0-.64,.54));
 burst+=mix(vec3(.023,1.103,.78),vec3(.013,.51,1.39),river0.g)*sprint*fracture*(.087+.594*sq(spray0)+1.131*pow(river1.r,6.))*(.163+1.483*sq(depth0)+.347*spray);
 burst+=mix(vec3(1.123,.916,.492),vec3(.64,1.179,1.02),arm)*sprint*bell(arg0-.514,.244)*(.024+.44*spray+.164*sq(irisPower))*(.291+.813*sq(spoke));
 // 逸流低处留蓝，金色流明沿竖向上行。让开腰肩的暗廓，解体以后再填满。
 float ending=range(uNow,42.03,45.71,47.807,49.1);
 float branch=sat(.42*roll+.24*dye+.51*shoot+.21*channel);
 vec3 hue=mix(vec3(.039,.461,1.33),vec3(.071,.941,.919),smoothstep(.297,.673,branch));
 hue=mix(hue,vec3(1.89,.961,.32),smoothstep(.637,1.11,shoot+.29*(angle-.5)+.153*vertical+.128*(roll-.5)));
 float grey=dot(misty,vec3(.18,.64,.18));
 misty=mix(misty,grey*hue,.89);
 misty*=1.-.538*ending*bell(r,.317);
 misty*=mix(vec3(.431,.548,.713),vec3(.227,.194,.217),shoot);
 misty+=hue*(.009+.69*filaments+.148*split+.052*shafts)*(.14+.611*shoot+.172*channel)*gate*ending;
 misty*=.39+.66*channel+.18*sq(sat(.38+hair));
 wake*=vec3(.78,.877,.97);
 misty*=.52;
 misty+=mix(cool,filament,.19)*(.01+.171*sq(splitray)+.159*beads+.117*ribbon)*gate*(.03+.97*top);
 misty+=solar*(.067+.27*hotshaft+.113*upwind)*gate*upwind;
 misty+=vec3(.039,.769,.587)*bell(M.y+.026,.138)*(.024+.123*splitray)*gate;
 wake=mix(wake,wake*.542+(.137*cool+.096*opal)*splitray*life,.82);
 // 化光时天柱从两肩之间升起，两翼在暗部错开。底部不落下整片白雾。
 float apex=smoothstep(-.162,.56,M.y+.16*(oil-.56));
 float sheath=bell((M.x+.24*M.z)*.86,.127+.112*abs(M.y))*(.182+.78*apex);
 float torch=smoothstep(.42,.91,wedge.y+.31*(lace-.56));
 float neck=smoothstep(.081,.77,r);
 float gutter=smoothstep(.043,.531,abs(M.x));
 float spark0=pow(river1.x,7.)+.57*pow(river2.b,6.);
 vec3 upward=vec3(1.27,.78,.283)*(.12+.76*pow(river0.g,3.)+.39*sq(spoke)+.79*spark0);
 vec3 sea=mix(vec3(.001,.63,.549),vec3(.029,.341,1.13),smoothstep(.33,.67,arm-.13*spin.z));
 float splitting=range(uNow,43.23,45.29,47.71,48.88);
 float fragment=.17*irisPower+.37*sq(channel0)+.11*spray+.34*spark0;
 misty*=.217-.186*neck;
 misty*=.39+.61*clamp(.35*apex+.57*channel0,0.,1.);
 misty+=upward*(.81*sheath+.134*torch)*gate*apex;
 misty+=sea*fragment*(.063+.55*sq(beamWave)+.21*sq(arm))*(1.-.89*torch)*(.27+.19*gutter+.23*top)*gate;
 misty+=vec3(.021,.69,.57)*(.017+.21*fragment)*bell(M.y-.041,.188)*gate;
 wake*=.641;
 wake+=mix(sea,vec3(.89,.916,.49),smoothstep(.61,.741,spoke))*life*(.219*pow(irisPower,1.27)+.117*pow(fingers,3.))*(.29+.43*sq(beamWave));
 vec3 col=burst*blast+misty*part+wake*after;
 // 随展臂扩散的青焰。更深处保留紫蓝，只有先破出的气脉透出金辉。
 float incandescence=range(uNow,18.143,18.822,22.96,23.6);
 float openingRay=incandescence*sat(.18+.81*blast)*(.56+.15*sq(weave));
 float split0=smoothstep(.32,.61,.24*river2.g+.51*river0.r+.21*river1.g+.11*crown-.07*ray1);
 float trace1=sheer(oil+.053*(ray1-.5)-.481,.042);
 float bloom1=bell(radius-.36,.37)*(.18+.71*sq(weave)+.153*trace1+.37*spray);
 float fringePrism=smoothstep(.36,.68,arg0);
 vec3 yellow=mix(vec3(.136,1.183,.482),vec3(1.172,1.31,.247),smoothstep(.42,.688,wedge.y+.43*split0));
 vec3 violet=mix(vec3(.03,.39,1.423),vec3(.436,.113,1.729),smoothstep(.37,.648,.41*river0.g+.69*ray1-.1*river1.r));
 vec3 prism=mix(violet,yellow,split0);
 vec3 releaseCol=col*mix(vec3(.901,.912,1.069),vec3(1.063,1.18,.83),split0)*(.88+.17*trace1);
 releaseCol+=prism*(.421*irisPower+.75*sq(channel0)+.314*spray+.14*trace1)*(.056+1.084*bloom1)*(.19+.81*fringePrism);
 releaseCol+=yellow*(.137+.317*irisPower+.073*trace1)*bloom1*(.423+.723*crown);
 col=mix(col,releaseCol,openingRay);
 col*=mix(vec3(.49,1.09,.863),vec3(1.04,1.,1.05),smoothstep(.18,.61,dye));
 // 迎面的闪光保留光脉间的缝隙，主观镜头里让出两眼和手印。
 float azureWave=range(uNow,17.84,18.61,22.67,23.58);
 float waking=range(uNow,42.59,44.07,47.83,48.87);
 float hueWave=sat(.31*arm+.46*weave+.34*spoke+.46*spark0);
 float silver=smoothstep(.591,.899,hueWave);
 col*=mix(vec3(1.),mix(vec3(.417,.748,.934),vec3(1.,1.12,.938),silver),azureWave);
 col*=mix(vec3(1.),mix(vec3(.187,1.13,1.039),vec3(1.063,.874,.579),smoothstep(.38,.63,apex+.11*spoke)),waking);
 col*=1.-.21*uTerrace*azureWave;
 float living=range(uNow,42.27,43.79,48.11,49.8);
 float variation=smoothstep(.224,.758,.49*river0.g+.31*ray1+.213*river1.b+.136*spoke);
 float tall=bell(radius,.334);
 vec3 colorFall=mix(vec3(.081,.723,1.21),vec3(.061,1.13,.692),variation);
 colorFall=mix(colorFall,vec3(1.17,.86,.341),smoothstep(.521,.91,apex+.13*variation)*(.21+.76*sq(variation)));
 col*=mix(vec3(1.),colorFall*(.64+.52*variation-.133*tall),living);
 // 发散处保留金顶，两翼按各自的涡流速度分出蓝白和翡翠色。
 float raking=range(uNow,43.37,45.29,48.93,50.14);
 float curtain=smoothstep(.027,.689,abs(M.x)+.27*(ray1-.41)-.28*M.y);
 vec3 paintRibbon=mix(vec3(.074,.877,1.563),vec3(.117,1.34,.773),smoothstep(.284,.77,variation+.27*river0.r-.23*ray1));
 col*=mix(vec3(1.),paintRibbon,raking*curtain);
 col*=mix(vec3(1.),vec3(.77,.981,1.19),raking*(1.-smoothstep(.21,.93,apex)));
 gl_FragColor=vec4(col*fade*frustum*over*uSpirit*uField,1.);
}`
const billow=header+`
uniform highp sampler2D uRadiance;
uniform vec2 uView;
void main(){
 vec3 Z=uViewer-uHeart;
 vec3 ray=B-Z;
 float len=length(ray);
 vec3 V=ray/len;
 float axis=dot(-V,Z);
 float r=length(Z+V*axis);
 float appear=uCycle.x,part=uCycle.z,after=uCycle.w;
 vec3 col=texture(uRadiance,gl_FragCoord.xy/uView).rgb;
 // 大涡的遮挡深度取在胚心后侧。原先偏向镜头会剖开近山，树梢会悬空。
 float depth=.216+.23*smoothstep(.05,.84,r)+.112*part;
 float anchor=axis+depth-.267*after;
 float z=max(.0001,anchor*invZ/len);
 if(uHasSolid>.5){
  // 只借当前帧不透明物体的深度，按雾团在遮挡物之前的可见光程作积分近似。
  float raw=texelFetch(uSolid,ivec2(gl_FragCoord.xy),0).r;
  float depthRay=project.y/min(-1.e-8,(2.*raw-1.)-project.x)*len/invZ;
  float sigma=.349+.274*after+.203*part+.212*appear;
  float clip=smoothstep(-1.11,1.13,(depthRay-anchor)/sigma);
  col*=clip;
  z=max(.001,min(anchor,depthRay*.999)*invZ/len);
 }
 gl_FragDepth=.5+.5*(project.x+project.y/z);
 gl_FragColor=vec4(col,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const streamV=sky+rail+`
attribute vec4 row0;
attribute vec4 row1;
varying vec4 beam;
varying vec2 slice;
varying vec3 P;
varying float lineKind;
uniform float uH;
void main(){
 float m=position.x;float edge=position.y;
 int id=int(position.z);
 float birth=uCycle.x,blast=uCycle.y,release=uCycle.z,after=uCycle.w;
 float angle=row0.x,speed=row0.y,bend=row0.z,w=row0.w;
 float wide=row1.x,delay=row1.y,hue=row1.z,ring=row1.w;
 bool incoming=uNow<14.;
 bool rising=uNow>39.;
 bool ribbon=wide>.53;
 float t=uT,phase=0.;
 vec3 stem,N;
 float f=fract(hue*11.37);
 float loose=smoothstep(43.1,46.86,uNow);
 float end=smoothstep(46.11,49.31,uNow);
 float burst=smoothstep(17.52,19.3,uNow)*(1.-smoothstep(22.89,24.11,uNow));
 float shedAt=18.1;
 if(rising){
  vec3 O=unpackPos(source4(id,1));
  shedAt=shed(O,O);
  stem=peg(id,min(uNow,shedAt),N);
 }
 float exit=smoothstep(shedAt-.57,shedAt+.93,uNow);
 float age=max(.0,uNow-shedAt);
 float spread=(uNow-42.-delay)*.64;
 float travel=fract(t*(.12+.27*speed)+delay-.43);
 float fade=1.;
 vec3 dir=normalize(vec3(cos(angle),sin(angle),bend));
 float len=1.;
 float start=0.;
 float amp=(.37+ring*.66);
 vec3 center=uHeart;
 float value=0.;
 vec3 color=vec3(.0);
 float size=wide;
 // 进入云巅的束流，散印时的径向浪峰，离体后的惯性飞散。
 if(incoming){
  float p=fract((.21+.18*speed)*t+delay);
  dir=normalize(vec3(1.42*cos(angle),.32+1.19*w,1.089*sin(angle)));
  start=.024+(1.-p)*(.26+1.19*ring);
  len=.34+1.18*speed;
  fade=sq(sin(3.1415926*p));
  value=(.041+.91*fade)*birth*.61;
  center.y-=.07;
  color=mix(ice,cyan,smoothstep(.29,.71,hue));
  phase=t*.71;
 }else if(!rising){
  dir=normalize(vec3(cos(angle),sin(angle),.71*bend));
  float p=fract((.39+.41*speed)*(t-18.)+delay);
  start=.119+(.2+1.07*ring)*p*p;
  len=.53+.98*speed;
  value=blast*.35*(.0+1.62*sq(sin(3.1415926*p)));
  color=mix(ice,cyan,smoothstep(.21,.74,hue));
  phase=-(t-18.)*.91;
 }else{
  vec3 moon=normalize(vec3(cos(angle),.174+1.14*abs(sin(angle))+.41*ring,bend*.879));
  vec3 outward=normalize(vec3(cos(angle),bend*.64,sin(angle)));
  vec3 fling=normalize(stem-vec3(0.,.51,.0)+.05*N+.18*moon);
  dir=normalize(mix(moon,outward,smoothstep(.63,.94,ring)*.94)+.31*fling);
  float p=fract((t-43.)*(.103+.278*speed)+delay);
  float e=smoothstep(.03,.72,p);
  float pulse=sq(sin(3.1415926*p));
  float rush=pow(max(.0,uNow-47.88-delay),1.48);
  start=max(0.,spread-1.79)*(.061+.077*w)+rush*(.136+.29*speed);
  start+=(.074+.236*ring)*p*p;
  start*=.17+.83*smoothstep(.03,.76,ring);
  len=(.16+.84*e)*(.217+1.21*sq(speed)+.18*loose+.56*end+.401*w);
  value=(.68*release+.57*after)*(1.62*pulse);
  value+=pulse*.871*range(uNow,42.78+.51*f,43.67+delay,46.24,47.64);
  color=mix(cyan,ice,smoothstep(.34,.75,hue));
  phase=-(.82+1.18*speed)*(t-43.);
  center=mix(stem,uHeart,.056+.151*loose+.457*end);
  center+=.06*exit*(fling+N*.34);
  center.y-=.084*(1.-exit);
  // 由围腰的短浪展开为上冲长光，不因转镜而改轴。
  float windup=smoothstep(42.9+delay,46.21+.55*w,uNow);
  dir=normalize(mix(normalize(vec3(1.24*cos(angle),.13*sin(angle)-.07,sin(angle))),dir,.072+.928*windup));
  len*=.44+.714*windup;
  start*=.24+.76*windup;
 }
 if(hue<.22)color=mix(gold,sun,smoothstep(.07,.22,hue));
 if(hue>.88)color=mix(ice,vec3(.32,.21,1.),smoothstep(.88,1.,hue));
 if(hue>.38&&hue<.53)color=mix(mint,white,smoothstep(.38,.53,hue));
 if(rising){
  float a=smoothstep(.34,.93,dir.y)*smoothstep(.18,.81,ring+.18*bend);
  if(ring>.72)color=mix(cyan,mint,sq(speed)*.64);
  else if(hue>.711)color=mix(vec3(.034,.146,1.63),vec3(.216,.948,1.82),smoothstep(.7,1.,hue));
  else color=mix(cyan,mint,smoothstep(.42,.89,hue));
  color=mix(cyan,color,smoothstep(43.24,44.81,uNow));
  color=mix(color,mix(gold,vec3(1.,.708,.224),.76*a),hue<.13?1.:smoothstep(.26,.67,a));
 }
 float dist=start+len*m;
 float x=angle+delay*7.9;
 float axisRate=rising?mix(4.23,1.52,end):3.1;
 float D=dist*axisRate+phase;
 vec3 ref=normalize(cross(dir,vec3(.36,.071,.61)));
 vec3 side=normalize(cross(dir,ref));
 float swirl=(rising?.073*mix(.24,1.39,f):(incoming?.108:.029))*(.4+.87*ring)*(1.-.41*end);
 float fan=.68*sin(D+angle*3.14)+.33*sin(D*2.37+.94*x)+.18*sin(D*4.83+x);
 float fold=sin(D*1.12+x+.41*sin(D*2.19))+.23*sin(D*3.24+x);
 float k=swirl*(.39+.92*m)*smoothstep(.0,.331,dist)*(ribbon?.87:1.22);
 vec3 p=center+dir*dist+k*(side*fan+ref*fold);
 vec3 noise=textureLod(uNoise,p*.66+vec3(.04*phase,.037*sin(x),.09*phase),0.).rgb-.5;
 p+=noise*k*.39;
 float r=sin(3.1415926*clamp(m,0.,1.));
 vec3 V=normalize(uViewer-p);
 // 条带沿三维曲线切向展开。掠过视线时先收细，缓解尖折、投影翻转和过曝。
 float dFan=.68*cos(D+angle*3.14)+.7821*cos(D*2.37+.94*x)+.8694*cos(D*4.83+x);
 float dFold=(1.12+.8979*cos(D*2.19))*cos(D*1.12+x+.41*sin(D*2.19))+.7452*cos(D*3.24+x);
 vec3 tangent=normalize(dir+axisRate*k*(dFan*side+dFold*ref));
 vec3 crossAxis=cross(V,tangent);
 float grazing=length(crossAxis);
 vec3 Z=crossAxis/max(.083,grazing);
 float camZ=-(modelViewMatrix*vec4(p,1.)).z/length(modelMatrix[0].xyz);
 float viewFade=smoothstep(.064,.47,camZ)*smoothstep(.153,.48,grazing);
 float endFade=1.-smoothstep(47.52+.83*speed,50.72+.67*ring,uNow);
 float thickness=mix(.002,.069,pow(size,2.1))*(.62+.71*speed)*(.37+.93*r);
 float px=length(p-uViewer)/(projectionMatrix[1][1]*max(160.,uH));
 thickness*=.38+1.1*w;
 thickness*=1.+.43*burst;
 if(rising)thickness*=.81+.68*w+.49*sq(sin(D*.97+speed*18.));
 thickness=min(thickness,.034+.042*length(p-uViewer));
 float rad=max(2.1*px,thickness);
 P=p+Z*edge*rad;
 slice=vec2(m,edge);lineKind=wide;
 float opacity=.039+.223*pow(1.-wide,4.)+.074*(1.-wide);
 float amp0=(.23+.79*ring)*(.57+.73*w);
 value*=smoothstep(.08,.33,length(uViewer-p))*thickness/rad;
 value*=amp0*opacity*(.76+.26*exit)*viewFade*endFade;
 if(!rising&&incoming)value*=.86*sq(sin(3.1415926*fract((.21+.18*speed)*t+delay)));
 if(rising)value*=1.24*(.32+1.36*pow(delay,1.6))*(.35+.81*smoothstep(-.38,.03,p.y-uHeart.y));
 float scatter0=range(uNow,42.71,44.33,47.93,49.73);
 color*=mix(vec3(1.),mix(vec3(.124,.881,1.16),vec3(.91,.667,.346),smoothstep(.47,.86,dir.y+.12*speed)),scatter0);
 beam=vec4(color,value*uSpirit*uField);
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const streamF=sky+`
varying vec4 beam;
varying vec2 slice;
varying vec3 P;
varying float lineKind;
void main(){
 float u=slice.x,v=slice.y;
 if(beam.a<=0.||abs(v)>=.994||u>=.998)discard;
 float a=flow(P*.79+vec3(.086,-.127,.149)*uT);
 float b=flow(P*2.87+vec3(.03,.036,.052)*uT);
 float x=v+.737*(a-.5)+.18*(b-.5);
 float k=smoothstep(.0,.136,u)*(1.-smoothstep(.53,.998,u));
 k*=1.-smoothstep(.68,.994,abs(v));
 float middle=exp(-6.63*x*x);
 float wisps=bell(x,.079)*.76+bell(x-.36*b,.43)*.21;
 float gap=.9*bell(a+.36*b-.73,.071);
 float brightness=mix(middle*.49+wisps*1.32,.16+.58*middle+.61*gap*middle,lineKind);
 float lit=brightness*k*beam.a*(.5+.84*a+.47*b);
 if(uNow>39.)lit*=.041+1.67*smoothstep(.241,.742,.81*a+.28*b);
 vec3 color=mix(beam.rgb,white,sq(middle)*.086)*lit;
 float peel=bell(x+.195*(b-.5),.041);
 if(uNow>41.)color*=.397+.83*gap+.69*peel;
 else if(uNow<12.7)color*=.46+.67*middle+.73*peel;
 gl_FragColor=vec4(color,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function arcs(T,random){
 const g=new T.BufferGeometry(),rnd=random(156044),segments=104
 const positions=[],row0=[],row1=[],indices=[]
 for(let i=0;i<356;i++){
  const a=(i*.618034+rnd()*.073)*Math.PI*2
  const line=[a,rnd(),rnd()*2.-1.,rnd()]
  const wide=i<161?.29*rnd():.39+.61*rnd()
  const color=[wide,rnd(),rnd(),rnd()]
  const id=Math.floor(7532*rnd())
  const t=positions.length/3
  for(let j=0;j<=segments;j++)for(let v=-1;v<=1;v+=2){
   positions.push(j/segments,v,id);row0.push(...line);row1.push(...color)
   if(j>0&&v>0){const b=t+j*2;indices.push(b-2,b-1,b,b,b-1,b+1)}
  }
 }
 g.setIndex(indices)
 g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 g.setAttribute('row0',new T.Float32BufferAttribute(row0,4))
 g.setAttribute('row1',new T.Float32BufferAttribute(row1,4))
 return g
}
export function release({T,lightField,common,make,random}){
 const heart=new T.Vector3()
 common.uHeart={value:heart};common.uCycle={value:new T.Vector4()}
 const fibers=make(arcs(T,random),streamV,streamF,33)
 fibers.name="体外流光 · 凝、爆、散"
 fibers.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 const shell=make(new T.SphereGeometry(2.72,39,28),boundary,billow,27)
 shell.material.side=T.BackSide
 // 散印时导演镜头的近身涡纹最密，单独按原像素计算。
 lightField(shell,field,u=>!u.uTerrace.value&&u.uCycle.value.y>0?1:2)
 shell.name='汇聚、散印、出体 · 涡场'
 const clamp=x=>Math.min(1,Math.max(0,x))
 const s=(t,a,b)=>{const r=clamp((t-a)/(b-a));return r*r*(3-2*r)}
 const pulse=(t,a,b,c,d)=>s(t,a,b)*(1.-s(t,c,d))
 return function(a,o,pose,t){
  const {chest,focus}=pose
  const show=pulse(t,-.6,.47,5.23,12.68)*(.39+.2*s(t,1.,4.2))
  // 袖浪回卷时仍给眼光留一层前缘，随后由向外的第二股气接过。连续换角也不会熄掉一拍。
  const strike=.235*pulse(t,17.788,17.904,18.009,18.233)+.089*pulse(t,17.876,18.068,18.29,18.561)
     +.367*pulse(t,18.108,18.497,18.508,18.958)+.244*pulse(t,18.496,18.94,19.41,20.67)+.416*pulse(t,19.21,20.39,22.85,23.834)+.171*pulse(t,23.14,23.58,24.1,25.82)
  const late=.807*pulse(t,42.71,46.6,47.84,48.93)
  const rest=pulse(t,47.55,48.84,49.32,53.18)*1.13
  // 半身靠近观礼台后，避开近镜时遮没双臂的连续白雾，仍保留开眼的两下冲击。
  const field=common.uTerrace.value
  const pass=field?1.-.69*pulse(t,18.94,19.83,23.22,25.16):1.
  common.uCycle.value.set(show,strike*pass,late*(field?.894:.91),rest)
  const early=1.-s(t,4.,8.6)
  heart.set(0,.724,-.069).applyMatrix4(chest)
  heart.lerp(focus,.2+.72*early+.68*pulse(t,17.706,17.91,18.34,18.91))
  heart.y+=.179*early-.051*pulse(t,18.45,19.09,22.89,23.759)-.145*s(t,41.6,44.)-.42*s(t,47.53,49.39)
  shell.position.copy(heart)
  fibers.visible=o.atmosphere&&(show+strike+late+rest>.0001||t>42.87&&t<47.64)
  shell.visible=o.atmosphere&&(show+strike+late+rest>.0001)
 }
}
