import {jadeTools,spiritFace} from './神采.js'
export const dissolve={start:45.17,end:49.65,peak:1.39}
// 首面保体积蒙皮。按原顶点组顺序累加，以已加权的实部确定下一骨的四元数符号。
// 骨骼、体内采样、光心及气流都在相同的人物局部坐标中，米，Y 向上。
export const dq=`
uniform highp sampler2D uBones;
vec3 qrot(vec4 q,vec3 p){return p+2.*cross(q.xyz,cross(q.xyz,p)+p*q.w);}
void joint(float id,float wt,vec4 refQ,inout vec4 q,inout vec4 dq){
 if(wt>0.){
   int i=int(id);vec4 u=texelFetch(uBones,ivec2(0,i),0);
   float w=dot(q,u)<0.?-wt:wt;
   q+=w*u;dq+=w*texelFetch(uBones,ivec2(1,i),0);
 }
}
void four(vec4 id,vec4 wt,vec4 refQ,inout vec4 q,inout vec4 d){
 joint(id.x,wt.x,refQ,q,d);joint(id.y,wt.y,refQ,q,d);
 joint(id.z,wt.z,refQ,q,d);joint(id.w,wt.w,refQ,q,d);
}
vec3 pose(vec3 p,vec4 q,vec4 d){
 float norm=inversesqrt(max(dot(q,q),1.e-9));q*=norm;d*=norm;
 return qrot(q,p)+2.*(q.w*d.xyz-d.w*q.xyz+cross(q.xyz,d.xyz));
}`
export const surfaceVertex=`
#include <common>
#include <morphtarget_pars_vertex>
`+dq+`
attribute vec4 _fx;
#if INFLUENCES > 1
attribute vec4 joints_1,weights_1;
#endif
#if INFLUENCES > 2
attribute vec4 joints_2,weights_2;
#endif
varying vec3 nHat,vEye,vP,vRest;
varying vec2 vUv0;
varying vec4 vFX;
uniform vec3 uViewer;
void main(){
 vec3 transformed=position,objectNormal=normal;
 #include <morphtarget_vertex>
 #include <morphnormal_vertex>
 vec4 refQ=texelFetch(uBones,ivec2(0,int(skinIndex.x)),0), q=vec4(0.),d=vec4(0.);
 four(skinIndex,skinWeight,refQ,q,d);
 #if INFLUENCES > 1
 four(joints_1,weights_1,refQ,q,d);
 #endif
 #if INFLUENCES > 2
 joint(joints_2.x,weights_2.x,refQ,q,d);
 #endif
 vec3 p=pose(transformed,q,d);
 nHat=qrot(normalize(q),objectNormal);
 vFX=_fx;vP=p;vRest=position;vUv0=uv;vEye=uViewer-p;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
export const mist=`
uniform float uTerrace,uT,uField,uBloom,uDust,uOriginal,uWarm,uBreak,uBirth,uPower,uShock,uOpen,uEye,uSpirit,uAfter,uWind,uGust,uNow;
uniform vec3 uSource,uViewer;
uniform highp sampler3D uNoise;
float sq(float x){return x*x;}
float norm2(vec2 p){return dot(p,p);}
float sat(float x){return clamp(x,0.,1.);}
float bell(float a,float w){return exp(-sq(a/w));}
float noise3(vec3 x){return texture(uNoise,x).x;}
float cloud(vec3 p){
 vec4 a=texture(uNoise,p);
 return .53*a.r+.29*a.g+.13*a.b+.05*a.a;
}
float border(vec3 p,vec3 r){
 float t=min(44.66,uT);
 vec3 g=texture(uNoise,r*1.72+vec3(.11,.23,-.071)*t).gbr-.5;
 float a=cloud((r*vec3(.97,.64,1.65)+g*.236)+vec3(.019*t,-.107*t,.092*t));
 float b=cloud(r*4.7+g*.27+vec3(2.,.063*t,.038*t));
 float f=clamp(.642+.23*r.y-.29*abs(r.x)-.32*abs(r.z)+.85*(a-.5)+.45*(b-.5),.086,1.267);
 // 临散时五官和额发同时化开，微小起伏只进入发梢，避免瞳、鼻先于脸颊穿洞。
 float intact=(1.-smoothstep(.042,.096,abs(r.x)))*smoothstep(.815,.881,r.y);
 // 发冠先变亮，后与额颧一同散去。消散边界按静置空间连续穿过重叠发层。
 float core=.804-.065*smoothstep(.895,1.,r.y)+.179*(a-.5)+.079*(b-.5);
 float mantle=smoothstep(.029,.164,abs(r.x))*.211+.154*smoothstep(.62,.78,r.y)*(1.-smoothstep(.80,.94,r.y));
 return clamp(mix(f+.043-mantle,core,intact),.121,1.164);
}
float density(vec3 p,vec3 r){
 if(uBirth>1.36&&uBreak<.001)return 1.;
 if(uBreak>0.)return border(p,r)-uBreak;
 float ripple=cloud(vec3(r.x*.83,r.y*.49,r.z*.79)+vec3(.037*uT,-.046*uT,-.015*uT));
 float fin=noise3(r*3.11-vec3(.028,.091,.022)*uT);
 float age=.60*r.y+.53*(ripple-.5)+.24*(fin-.5)-.1*abs(r.x);
 return uBirth+age-.55;
}
`
// 贴发与细发共用由额心到后髻的切向坐标。大束、细缝和单丝有不同的节距。
// 发根较深，束脊透青。仅稀疏的反光可过白，不在发面上均匀撒亮斑。
export const combed=`
float threadLine(float a,float w){
 float dw=clamp(fwidth(a),.0,3.14);
 float sa=abs(sin(a));
 return mix(exp(-pow(sa/(w+.31*dw),2.))*w/(w+.31*dw),w*.576,smoothstep(.46,1.74,dw));
}
vec3 silkgate(vec3 O,float rim,float bang,float flash){
 float x=O.x,z=O.z,y=O.y-.917,h=abs(x);
 float a=atan(y,z-.012);
 float B=atan(1.19*x,y-.007+.006*sin(z*42.)-.011*(1.-smoothstep(-.037,.008,z)));
 float u=sin(B*.78);
 float e=.69+.31*smoothstep(.015,.052,h);
 u+=.055*sin(3.18*a+.04*cos(B*9.2)+1.19*x*54.)+.017*cos(12.37*a*.49+11.17*B)+.019*cos(7.41*a)*sin(6.27*B);
 // 额发向面颊分，下端顺鬓外翻。小发梢转到另一个曲面标架。
 float side=sign(x);
 float lock=h+.298*z-.081*y+.0112*exp(-pow((y-.049)/.02,2.))+.00087*cos(y*107.+z*21.);
 u=mix(u,side*lock*26.47+.017*cos(67.*z+89.*y),bang);
 float ridge=u+.0123*sin(23.2*u+1.412*a)+.0064*sin(13.77*u+5.71*a);
 float bias=texture(uNoise,vec3(2.1*ridge,.074*a,.521)).g;
 float wave=.6+.24*sin(16.12*ridge+.51*a+.53*sin(3.*a))+.18*sin(39.94*ridge+.41*a-.89);
 float tire=sin(44.6*ridge+.39*a+.76*sin(18.2*ridge))*.5+.5;
 float gloss=threadLine(51.3*ridge+1.02*sin(24.1*ridge)+.76*a,.44);
 float stripe=threadLine(102.2*ridge+1.39*sin(57.8*ridge)+1.19*a,.52);
 float fibre=threadLine(263.7*ridge+1.71*bias+.88*sin(129.*ridge+.381*a),.31);
 float fine=threadLine(743.1*ridge+.64*sin(117.*ridge+.51*a)+a*2.16,.208);
 float caustic=pow(sat(.47+.31*sin(ridge*10.52+a*3.17+.179*sin(14.*a))+.34*bias),2.1);
 float arch=sat(.173+.36*wave+.22*tire+.33*bias+.17*gloss+.15*stripe+.17*fibre);
 float pool=pow(smoothstep(.46,1.11,arch),1.78);
 float rise=1.-smoothstep(10.9,13.92,uNow);
 float warm=smoothstep(.39,.858,uWarm);
 float crossing=smoothstep(17.77,18.09,uNow)*(1.-smoothstep(18.38,19.71,uNow));
 float cool=1.-sat(warm+.42*crossing);
 float valley=smoothstep(.001,.077,abs(u))*smoothstep(.012,.036,y);
 vec3 ink=vec3(.00081,.0162,.0124);
 vec3 mid=mix(vec3(.034,.337,.207),vec3(.041,.47,.336),cool);
 vec3 light=mix(vec3(.274,1.041,.697),vec3(.48,1.14,.938),cool);
 vec3 white=vec3(.994,1.44,1.246);
 vec3 c=ink+mid*(.017+.088*valley+.074*caustic+.24*wave)*(.24+.66*bias+.48*fibre);
 c+=light*(.101+.79*caustic+.39*rim+.13*rise)*(.033+pool+.06*stripe+.073*fibre);
 c+=white*(.22*gloss+.14*fibre+.069*fine)*(.067+.24*wave+.43*caustic+.31*rim)*(.18+.96*pool);
 c*=.23+.761*valley+.21*bang;
 c*=1.-.54*warm-.29*crossing;
 c+=light*(.13+.62*pool+.08*fibre+.14*gloss+.14*fine)*(.61*rise+.46*cool+.35*crossing)*(.41+.53*wave);
 float sky=smoothstep(.011,.041,y);

 float trickle=pow(texture(uNoise,O*19.3+vec3(.04,-.017,.006)*uT).a,9.);
 c+=white*(flash+.73*trickle*uDust)*(.22+.34*wave+.42*caustic)*(.67+cool);
 c+=light*sky*(.056+.23*stripe+.36*fibre+.14*gloss)*(.21+.24*wave+.14*rim+.169*rise);
 c*=1.-.37*bell(y-.029,.0079)*smoothstep(.038,.077,z);

 return c;
}
`
export const surfaceFrag=mist+combed+`
varying vec3 nHat,vEye,vP,vRest;
varying vec2 vUv0;
varying vec4 vFX;
uniform sampler2D uMap,uRelief;
uniform float uPart;
uniform float uLamp,uEcho;
uniform vec3 uFocus;
// 静置坐标内的细粒与更深一层的浮尘。按一个像素扫过的面积积分，远处并为光。
vec3 hashV(vec3 p) {
 p=fract(p*vec3(.1031,.1073,.11369));
 p+=dot(p,p.yxz+33.33);
 return fract((p.xxy+p.yxx)*p.zyx);
}
float mote(vec3 p,float radius){
 p=mat3(.739,-.654,.158,.562,.469,-.681,.371,.592,.717)*p;
 vec3 h=hashV(floor(p)+vec3(28.,17.,13.));
 vec3 x=fract(p)-.5-(h-.5)*.667;
 float w=max(length(dFdx(p)),length(dFdy(p)));
 float rr=radius*radius+.147*w*w;
 float q=exp(-dot(x,x)/rr)*radius*radius/rr;
 float m=pow(h.x*.5+h.z*.5,5.);
 return mix(q*(.09+6.8*m),.0073,smoothstep(.54,1.32,w));
}
float filament(float t,float w){
 float a=clamp(fwidth(t),.01,3.);
 float e=exp(-sq(sin(t)/(w+a*.351)));
 return mix((e*w)/(w+.351*a),w*.573,smoothstep(.36,1.68,a));
}
vec3 normalDetail(vec3 N,vec3 p,vec2 uv,vec3 nTex,float strength){
 vec3 a=dFdx(p),b=dFdy(p);vec2 s=dFdx(uv),t=dFdy(uv);
 vec3 X=cross(b,N),Y=cross(N,a);vec3 A=X*s.x+Y*t.x,B=X*s.y+Y*t.y;
 float inv=inversesqrt(max(1.e-17,max(dot(A,A),dot(B,B))));
 return normalize(N*max(nTex.z,.36)+(A*nTex.x-B*nTex.y)*(inv*strength));
}
// 在真实眉片上分出不同倾斜角的毫束。深度和着色共用同一细边，毫束间露出眉骨。
`+jadeTools+`
vec3 browField(vec3 rest){
 float x=abs(rest.x)*1000.;
 float peak=924.16+.181*x+1.451*bell(x-23.7,4.9)-1.74*smoothstep(25.,32.1,x)-.34*(1.-smoothstep(5.,12.,x));
 peak+=.068*sin(2.2*x)+.052*sin(x*4.79);
 float y=rest.y*1000.-peak;
 float sweep=.19+.61*smoothstep(9.,25.,x);
 float fan=sin(7.7*(x-y*sweep)+1.23*sin(3.27*x+.54*y)+1.97*sin(1.67*x+1.78*y)+.71*y);
 fan=.67*fan+.52*sin(13.36*(x-.26*y)-1.68*sin(x+y*2.13))+.19*sin(1.62*x+1.26*y);
 float tail=smoothstep(7.,22.,x)*(1.-smoothstep(29.3,32.4,x));
 float taper=bell(y,.799+.437*bell(x-13.,8.4)+.111*sin(2.7*x))*(.314+.686*tail);
 float strands=bell(y,1.17+.53*bell(x-13.4,7.))*smoothstep(.05,.92,fan);
 return vec3(taper,strands,tail);
}
void main(){
 vec3 P=vP,O=vRest;
 if(uPart>79.5&&uOriginal<.5){
  vec3 field=browField(O);
  if(field.x+.57*field.y<.15)discard;
 }
 float live=density(P,O);
 if(live<0.)discard;
 // 台前只显半身。以未弯腰的衣料高度判别腰封和袍带，双手及袖底单独保留。
 // 同一条边界同时用于首面、颜色和下游的云层遮挡。
 float bank=1.;
 if(uTerrace>.5&&uOriginal<.5&&O.y<.825&&(uPart<61.5||uPart>65.5)){
  bool sleeve=uPart>=65.5&&uPart<69.5;
  vec3 flow=vec3(.037,-.044,.016)*uT;
  float roll=cloud(P*vec3(1.41,2.97,1.15)+flow)-.5;
  float wave=cloud(O*vec3(5.33,8.37,3.61)-.69*flow)-.5;
  float wash=O.y+.151*roll+.061*wave+.014*sin(O.x*22.1+.73*uT);
  float returning=smoothstep(43.25,47.28,uNow);
  float gathered=.17*returning;
  float belly=smoothstep(.468,.609,wash-gathered);
  float fall=P.y+.097*roll+.054*wave+.023*sin(O.x*15.7-.44*uT);
  fall+=.047*smoothstep(7.44,9.33,uNow)*(1.-smoothstep(11.08,12.68,uNow));
  bank=sleeve?smoothstep(.365,.542,fall-gathered):belly;
  if(bank<.002)discard;
 }
 #ifdef FX_DEPTH
 gl_FragColor=vec4(0.);
 #else
 int m=int(vFX.x+.5),part=int(uPart+.5);
 bool face=part==0||part==80, hand=(part>=62&&part<=65);
 bool hair=(m==11||m==12||m==13||m==33||m==34||m==36||part==75||part==3);
 bool gold=m==14||m==25||m==30||m==32||part==2;
 bool eye=m>=5&&m<=9;
 bool lip=m==24||m==10||(part>=19&&part<=22);
 vec3 raw=texture2D(uMap,vUv0).rgb;
 vec3 V=normalize(vEye);
 vec3 N=normalize(nHat)*(gl_FrontFacing?1.:-1.);
 vec3 detail=texture2D(uRelief,vUv0).rgb*2.-1.;
 N*=dot(N,V)<0.?-1.:1.;
 N=normalDetail(N,P,vUv0,detail,hair?.60:face?.13:.46);
 vec3 key=normalize(vec3(-.26,.64,.58));
 vec3 L=normalize(uSource-P);
 float nl=dot(N,key),front=sat(dot(V,N)),side=1.-front;
 float ri=pow(side,2.65),edge=pow(side,5.7);
 float form=sat(.53+.47*nl);
 float warm=sat(uWarm+.13*(1.-O.y));
 float light=max(dot(N,L),0.);
 float y=dot(raw,vec3(.2126,.7152,.0722));
 float clothGold=sat((raw.r-raw.b)*6.+.04)*smoothstep(.016,.29,y);
 float metal=max(gold?.67:0.,clothGold);
 vec3 lit=raw*(.29+1.18*form)+vec3(.026,.037,.053)*(.08+ri);
 lit+=vec3(1.,.86,.6)*(pow(sat(dot(normalize(key+V),N)),58.)*(.09+metal*.59)+light*.14*ri);
 if(uOriginal>.5){
    gl_FragColor=vec4(lit,1.);
 }else{
  // 光程随观察方向变化。纹理一半沿静置表面，一半取形变后的内点。
  bool trim=m==14||m==29||m==31||m==32;
  bool neck=m==2||m==35;
  float thick=face?.027:hair?.012:hand?.013:.046;
  vec3 drift=vec3(.016,-.069,.028)*uT;
  vec3 deep=P-V*thick*(.39+.72*front);
  vec3 streaks=mix(O,deep,.43);
  vec3 turn=texture(uNoise,streaks*vec3(1.87,1.02,1.42)+drift*.34).gbr-.5;
  float ember=cloud(streaks*vec3(2.15,1.07,1.71)+drift+turn*.093);
  vec3 warp=texture(uNoise,O*.79+drift*.36).gbr-.5;
  float wisp=cloud((O*.43+P*.57)*vec3(.81,.38,.89)+warp*.18+drift*.69);
  float silk=bell(wisp-.5,.044);
  float vein=bell(wisp-.5,.011);
  float ti=cloud(O*8.70+warp*0.053+drift*.074);
  float dust=pow(max(0.,texture(uNoise,(deep+O)*8.21+drift*.327).a),20.);
  float dots=sat(dust*.73)*uDust;
  float size=face?.00097:(hair?.00117:hand?.00114:.00218);
  float mote0=mote(O/size+turn*.17,.166);
  float mote1=mote((O*.73+deep*.27)/size*.676+drift*3.13,.206);
  float pack=sat(.14+1.28*(.73*ti+.64*ember-.4));
  float grains=uDust*(mote0*(.16+1.49*sq(pack))+.42*mote1*pack);
  vec3 white=vec3(.66,1.,.91),aqua=vec3(.098,.96,.72),teal=vec3(.018,.52,.47),blue=vec3(.01,.13,.24);
  vec3 sun=mix(vec3(.36,1.,.86),vec3(1.,.577,.205),warm);
  float through=(.42+.58*light)*(.3+.7*side);
  float inner=(.34+.66*form)*(.56+.75*ember+.24*wisp);
  float br=smoothstep(.25,.77,ember);
  float dSun=length(uSource-P);
  float rad=dot(-L,V);
  float spec=pow(sat(dot(N,normalize(key+V))),38.);
  float fres=pow(side,1.48),back=.3*light+.7*pow(sat(rad),3.);
  float skinshine=pow(sat(dot(N,normalize(V+normalize(vec3(0.,-.19,.91))))),22.);
  float beam=sat(.31+.68*br+.31*silk);
  float deepglow=sat(.1+.37*form+.58*br)*.63;
  float eruption=smoothstep(.65,1.4,uShock);
  vec3 col;float a=.9;
`+spiritFace+`
  }else if(hand){
   float k=sat(1.18*sqrt(y)+.091*br);
   col=mix(vec3(.001,.013,.02),vec3(.014,.122,.092),k)*(.62+.54*form);
   col+=aqua*(.13*ri+.04*spec+.02*silk+.013*br+.06*uShock);
   col+=white*(.14*edge+.094*ri+.35*dots+light*.043+.28*grains);
   col+=aqua*(.037+.026*form+.094*fres+.096*br*uEcho)*(.31+ember);
   col+=aqua*(.12*fres+.24*grains+.146*vein)*(.24+.88*br)*(.38+.84*uGust);
   float pass=smoothstep(27.38,28.91,uNow)*(1.-smoothstep(29.38,30.61,uNow));
   float speedLine=bell(P.y-.732,.067)*smoothstep(.179,.34,P.x);
   col*=1.-.24*pass-.3*uWarm;
   col+=mix(aqua,vec3(.991,.741,.299),smoothstep(.52,.71,ti))*(.041+.89*grains+.33*dots+.029*vein)*speedLine*pass;
   float unseal=smoothstep(17.52,17.806,uNow)*(1.-smoothstep(18.012,18.39,uNow));
   float gathering=bell(uNow-16.54,1.12);
   col*=1.-.43*gathering-.39*pass-.27*unseal;
   col+=mix(vec3(.018,.121,.671),vec3(.272,.472,1.),sq(ti))*(.044+.043*br+.311*grains)*unseal;
   col+=mix(aqua,vec3(.98,.462,.126),br)*(.61*grains+.93*dots)*gathering;
   float meet=smoothstep(12.62,13.99,uNow)*(1.-smoothstep(17.54,18.21,uNow));
   col*=mix(vec3(.63,.67,.74),vec3(.17,.337,.207),meet);
   col+=mix(vec3(.11,1.,.681),vec3(.73,1.,.73),ti)*grains*(.41+.72*meet+.62*pass);
   col+=aqua*(.021*meet+.067*fres*form+.083*ri)*(.34+.87*ti);
   col+=mix(aqua,white,.477)*(.163*spec+.19*grains+.138*vein+.18*edge)*(.37+br)*meet;
   col+=aqua*meet*(.086*edge+.023*ri+.017*beam)*(.42+.73*inner);
   col+=mix(aqua,white,.32)*(.31*grains+.044*vein+.142*fres)*(1.-meet);
   col*=mix(vec3(1.),vec3(.33,.723,.69),.694*meet);
   col+=vec3(.13,.969,.579)*(.019+.176*edge+.148*grains)*meet;
   a=.986-.059*side-.36*pass*speedLine-.31*unseal;
  }else if(hair){
   float x=abs(O.x);
   float fore=smoothstep(.041,.084,O.z);
   float crown=smoothstep(.903,.955,O.y);
   float sideburn=smoothstep(.014,.047,x)*(1.-smoothstep(.012,.059,O.z));
   float cap=part==75||part==55?1.:0.;
   float longBack=part==47||part==45||part==48||part==56?1.:0.;
   float nearEar=part==6||part==53||part==54||part==59?1.:0.;
   float behind=1.-smoothstep(-.057,.007,O.z);
   float fringe=part==5||part==57||part==58||part==60||part==61||part==8?1.:0.;
   float reveal=1.-smoothstep(11.67,13.91,uNow);
   float prayer=smoothstep(12.4,14.07,uNow)*(1.-smoothstep(17.49,18.31,uNow));
   float gust=smoothstep(26.59,28.72,uNow)*(1.-smoothstep(31.76,33.71,uNow));
   float solar=bell(dSun,.158);
   float bright=smoothstep(.26,.60,sqrt(y)+.11*form+.07*detail.x+.14*br);
   float lightFlow=sat(.17+.27*form+.22*light+.32*ti+.21*bright);
   float t=O.y-.913;
   float dr=O.z-.023;
   float arc=atan(t*.83,dr+.00011);
   float root=bell(O.y-.952-.004*sin(95.*x),.007)*fore;
   float pitch=x/(1.+16.5*max(0.,O.y-.951)+.37*sat(arc-.98))+.0013*sin(6.14*arc+64.*x);
   float temporal=t+.153*dr+.0024*cos(48.1*dr+7.8*t)+.00091*sin(52.*dr-21.2*t);
   float fall=x+.32*O.z+.0031*sin(64.*O.y+21.*O.x)+.0012*sin(61.*O.y+81.*O.z);
   float lateral=x-.46*(O.y-.918)+.19*O.z+.00103*sin(71.*O.y);
   float combed=mix(pitch,temporal,smoothstep(.006,.041,x)*(1.-smoothstep(.048,.077,O.z)));
   float shaft=mix(mix(fall,lateral,fringe),combed,cap);
   float wave=cloud(vec3(shaft*20.,O.y*3.2,O.z*2.1)+drift*.19);
   float temples=bell(O.y-.957,.024)*fore;
   float isFrontal=smoothstep(.034,.076,O.z);
   float wisps=x-.68*max(0.,O.y-.944)+.209*(O.z-.061)+.00133*sin(O.y*119.+.061*O.z);
   float s=shaft+.00084*wave+.00041*br;
   s=mix(s,wisps+.001*wave,.52*temples*(1.-cap));
   float ripple=sin(322.*s+.61*sin(913.*s)+.99*wave);
   float w=filament(719.*s+.83*wave+.74*ripple,.347);
   float fibre=filament(2357.*s+.29*sin(501.*s)+2.22*wave,.22);
   float edge0=filament(4316.*s+1.61*wave,.17);
   float flake=mote(O/.00106+.121*turn,.178)*uDust;
   float gap=smoothstep(.08,.71,.53*bright+.29*w+.17*form+.13*br+.28*ripple);
   float comb=.09+.76*gap+.64*w+.42*fibre+.31*edge0;
   float life=.34+.53*lightFlow+.41*form+.39*solar+.19*through+.26*gust;
   vec3 jade=vec3(.042,.735,.442),silkWhite=vec3(.674,1.31,.967),shade=vec3(.004,.052,.041);
   float locks=mix(.25,.84,gap);
   float ven=sat(.11+.56*wave+.27*lightFlow+.29*ti);
   col=mix(shade,jade*.73,locks*ven)*(.21+1.13*comb)*life;
   col+=mix(jade,silkWhite,sat(.14+.52*gap+.19*fore+.15*gust))*(.721*fibre+.28*edge0+.34*w+.21*spec+.48*fres)*life*(.31+.94*gap);
   col+=silkWhite*(.43*edge+.097*through+.17*light+.12*ri)*(.53+.71*br);
   col*=.72+.22*bright+.13*wave;
   col*=1.-.38*nearEar-.24*longBack-.42*root;
   col+=jade*(.047+.32*comb)*(.22+.89*gap)*longBack*(.31+1.13*gust+.52*reveal);
   // 发芯暗部和内侧银光的厚度由转身角度、根梢和簪后距离共同决定。
   col*=mix(vec3(1.),vec3(.512,.721,.647),uWarm);
   col*=1.-.78*cap*sideburn;
   col+=silkWhite*cap*sideburn*(.067+.63*fibre+.28*w+.16*edge0)*(.13+.4*gap);
   col+=mix(vec3(.063,.83,.511),silkWhite,.43+.38*gap)*(.41+.97*comb)*(prayer*.84+reveal*.61)*(.13+.87*crown)*(.28+.81*gap)*.26;
   col+=jade*(.13+.51*fore+.26*light)*fringe*(.13+.71*comb);
   col+=silkWhite*(.49*grains+.85*flake+.14*dots)*(.48+.91*crown+.33*solar)*(1.+.77*prayer);
   col+=mix(jade,silkWhite,.49)*(.21+.64*fibre+.47*w+.29*light)*gust*sat(.53*longBack+.42*behind);
   col+=mix(jade,silkWhite,.37)*(.28+.52*gap)*(.11+.72*comb)*uWarm*(1.-sideburn)*(.62+.52*fringe);
   float outerLock=.43+.54*smoothstep(.01,.046,x);
   float grass=bell(O.y-.963,.0082)*fore;
   float split=bell(x,.007+.099*max(0.,O.y-.956));
   float valleys=smoothstep(.17,.71,.35*w+.26*fibre+.35*wave+.31*ripple);
   col*=mix(.96,.549,cap*crown)*mix(.94,.44,fringe*(.66+.33*fore));
   col*=1.-.25*fore*crown-.29*prayer*crown-.19*sideburn;
   col*=1.-.32*uWarm*sat(.42+sideburn+.41*fringe);
   col+=mix(shade,silkWhite,.74)*(.21*edge0+.21*ri+.18*fibre+.22*grains)*(.21+.72*gap)*(.26+.63*crown);
   col+=jade*valleys*(.076+.19*w+.189*comb)*(.18+.63*bright+.31*br);
   col+=silkWhite*(.19*flake+.46*grains+.16*dots)*(.39+.72*temples+.71*grass+.41*edge);
   col*=1.-.13*split*fore*cap*(1.-.74*valleys);
   col+=mix(jade,silkWhite,.23+.58*wave)*(fibre*.35+.57*w+.168+.33*grains)*sat(.54*fringe+.67*crown)*(.27+.72*fore+.91*prayer);
   col+=silkWhite*(.37*grains+.16*flake+.031*br)*fringe*(.24+.64*prayer);
   col*=1.-.37*sideburn*(1.-prayer);
   col*=mix(vec3(1.),vec3(.31,.851,.572),longBack*gust);
   col+=vec3(.104,1.13,.69)*longBack*gust*(.19+.32*w+.14*through);
   float shimmer=mote(O/.00131+vec3(1.39,.14,.82)+turn*.058,.188)*uDust;
   vec3 directed=silkgate(O,fres,fringe,.37*grains+.82*shimmer+.17*dots);
   float knot=part==3?1.:0.;
   float nearKnot=knot+(1.-knot)*sat(.93*behind*nearEar);
   float lineMask=max(cap,smoothstep(.904,.934,O.y));
   float locked=sat(max(max(lineMask,fringe),knot));
   float sunlit=smoothstep(.28,.83,uWarm);
   float bowed=smoothstep(4.13,6.54,uNow)*(1.-smoothstep(11.25,13.67,uNow));
   if(part==3){
    vec2 rope=O.yz-vec2(.928,-.053);
    float loop=length(rope*vec2(.85,1.173))+.0013*sin(O.x*294.);
    float gleam=filament(1191.*loop,.37);
    directed=vec3(.001,.018,.019)+vec3(.032,.243,.191)*(.79*gleam+.12*ri+.31*grains);
   }
   float upperLight=bell(O.y-.96,.029);
   float vaporHair=smoothstep(.037,.071,O.z);
   float spell=smoothstep(13.48,14.31,uNow)*(1.-smoothstep(17.39,18.32,uNow));
   float streams=pow(texture(uNoise,O*19.+uT*vec3(.017,-.047,.013)).g,5.);
   float fields=texture(uNoise,O*vec3(6.713,7.91,8.117)+.37*turn).a;
   float scale0=sat(.29*spell+.44*bell(uNow-25.6,1.79)+.07*bowed);
   directed*=1.-.37*upperLight*scale0;
   directed+=vec3(.313,1.28,1.02)*(.16+.4*fields+.56*streams+.22*bright)*scale0*upperLight;
   directed+=vec3(.89,1.37,1.13)*scale0*(.14*streams+.467*shimmer+.083*grains+.23*sqrt(max(.0,fields-.39)))*(.67+vaporHair);
   col=mix(col,directed,locked);
   float sideL=sat(.344+.567*ri+.537*bright);
   col*=mix(1.,.173+.83*sideL,(1.-locked)*sat(.31*nearEar+.39*behind+.27*longBack));
   float curtain=sat(longBack+nearEar+.41*behind)*smoothstep(.77,.894,O.y);
   float fallLock=filament(704.*(x+.49*O.z+.151*O.y+.0021*sin(74.*O.y)),.611);
   col+=vec3(.171,1.22,.792)*(sunlit+.61*gust+.21*prayer)*(.37+.66*fibre+.47*light+.26*wave+.416*comb+.67*fallLock)*curtain*(.29+.81*gap);
   col+=vec3(.34,1.31,1.08)*(.039+.14*comb+.22*shimmer)*sat(behind+longBack)*(.13+.31*sunlit+.17*gust);
   col*=1.-.41*nearKnot;
   col*=1.-.18*(1.-locked)*sunlit;
   col+=vec3(.112,.951,.891)*bowed*sat(.66*lineMask+.21*fringe)*(.067+.158*ri+.11*fibre+.16*bright);
   col*=1.-.16*bowed*(.29+.71*cap);
   a=mix(.913+.081*gap-.073*longBack-.061*behind,.999,locked);
   a=mix(a,.989,sunlit*.92);
   // 发面分为墨青的长束、半透的中束与少数白色发梢，明暗沿发流而行。
   float viewSide=abs((mat3(uHeadLocal)*V).x);
   float air0=beat(uNow,17.72,18.05,18.54,19.72);
   float shimmer0=beat(uNow,13.56,14.37,17.27,17.81)+.69*beat(uNow,24.03,25.87,26.94,27.68);
   float thread0=speck(O*1011.+.16*turn,.151,.72)*uDust;
   float ridge0=(abs(O.x)+.23*O.z-.111*(O.y-.914)+.0041*sin((O.y-.91)*50.+O.z*27.))*(686.+49.*sign(O.x))+.39*wave;
   float lane0=sin(ridge0)+.47*sin(ridge0*2.91+1.67)+.21*cos(ridge0*5.13+.43);
   float canal=smoothstep(-.76,.94,lane0);
   float parting0=sat(.78*cap+.52*fringe+.52*behind+.23*upperLight);
   float ratio=(.072+.76*canal+.117*ri+.036*br)*(.87+.19*shimmer0-.42*air0-.2*viewSide);
   vec3 core0=vec3(.001,.022,.021)+vec3(.014,.223,.167)*(.36+.27*wave)*(.32+.33*canal+.31*bright);
   col=mix(col,core0+col*ratio*vec3(.63,.93,.942),sat(.42+.57*parting0+.24*nearEar));
   col+=vec3(.44,1.17,.962)*(.049+.69*thread0+.53*grains)*shimmer0*(.19+.87*canal+.25*fibre);
   col+=vec3(.041,.696,.592)*(.046+.21*lineMask)*side*canal;
   if(m==13)col=col*vec3(.033,.161,.133)+vec3(.006,.067,.054)*(.27+.38*form)+aqua*(.05+.26*ri)*(.49+.42*ti);
  }else{
   // 在绸面、雾纱与深处各取一层光。深层随视线移动，表层顺着身体在静置空间的经向展开。
   float train=m==18||part==70||part==71?1.:0.;
   float shoulder=part==23||part==25||part==44?1.:0.;
   float gauze=part==24||part==26?1.:0.;
   float sleeve=part>=66&&part<=69?1.:0.;
   float cuff=part==67||part==69?1.:0.;
   float sash=part>=27&&part<=32?1.:0.;
   float pin=part==2?1.:0.;
   float collar=part==33||part==34||part==1?1.:0.;
   float lining=m==16||m==17||m==21?1.:0.;
   float watch=smoothstep(.19,.94,uWarm);
   float stamp=smoothstep(13.08,15.31,uNow)*(1.-smoothstep(17.9,18.66,uNow));
   float wave=bell(uNow-17.97,.14)+bell(uNow-18.53,.28)+.54*bell(uNow-20.56,2.27);
   float fold=smoothstep(26.16,28.29,uNow)*(1.-smoothstep(32.26,34.93,uNow));
   vec3 motif=vec3(1.89,1.23,1.66)*mix(O,P,.66)+.42*drift+.164*turn;
   vec3 b0=texture(uNoise,motif*.706).rgb-.5;
   float body=cloud(motif*.913+b0*.213+.051*warp);
   float inside=cloud(deep*vec3(2.61,1.71,2.86)+b0*.169+drift*.88);
   float haze=cloud(O*vec3(4.21,1.16,3.81)+turn*.14+.21*drift);
   float hold=smoothstep(.39,.668,.52*haze+.39*inside+.164*ember);
   float ring=body-.49+.18*(inside-.5);
   float width=min(.136,fwidth(ring));
   float rip=bell(ring,.011+.74*width)*(.012/(.012+.68*width));
   float line=bell(inside-.549,.017+.48*width)*(.016/(.016+.39*width));
   float wake=bell(body-.472,.104);
   float fib=bell(.61*haze+.39*inside-.487,.015+.5*width)*(.016/(.016+.32*width));
   float fabric=sat(.57*form+.43*sqrt(y)+.17*ti);
   float dapple=smoothstep(.39,.712,.36*ti+.41*inside+.27*body);
   float thread=(.231*rip+.078*line+.14*fib+.023*wake)*(.11+.96*hold)*(.34+.56*light+.47*ri+.29*fold+.67*dapple);
   float spark=sat(.27+.81*hold+.34*br-.43*lining);
   float scatter=(.038*wake+.12*thread+.022*silk)*(.36+.77*br);
   float stratum=sat(.03+.84*form+.35*hold+.19*inside-.13*lining);
   float soak=exp(-(.534+.71*(1.-stratum))*(1.+.52*front));
   float edgeLight=sat(.041+.66*ri+.39*fres+.132*light+.154*through);
   vec3 deepBlue=mix(vec3(.002,.017,.037),vec3(.003,.031,.089),watch);
   vec3 indigo=mix(vec3(.006,.052,.102),vec3(.006,.073,.155),watch);
   vec3 jade=mix(vec3(.018,.694,.531),vec3(.019,.529,.71),watch);
   vec3 glass=mix(vec3(.21,.912,.728),vec3(.139,.706,1.),sat(.63*watch+.364*fold));
   float windCloth=sat(sleeve+train+.53*gauze);
   float under=sat(.47*front+.29*lining+.32*collar+.42*watch-.31*hold);
   float backFill=(.21+.43*light+.73*ri+.31*br)*(.44+.82*dapple)*(.62+.55*uLamp);
   col=deepBlue*(.48+.78*stratum)+indigo*(.21+.43*hold+.44*fabric);
   col+=jade*(.016+.122*fabric+.117*edgeLight+.048*haze+.148*through)*(.23+.83*stratum)*soak;
   col*=mix(vec3(1.),vec3(.67,.83,.545),windCloth*(1.-.77*watch));
   col*=1.-.37*under-.12*sash;
   col+=jade*(.26*thread+.33*scatter+.023*spec)*(.21+.45*br+.39*windCloth);
   col+=glass*(.82*thread+.018*silk+.039*vein)*windCloth*(.18+.79*backFill);
   col+=mix(aqua,white,.58)*(.09*fres+.11*edge+.05*through)*(.18+.52*ti+.52*hold)*(.47+.74*br+.51*fold);
   col+=vec3(.026,.341,.723)*(.142+.62*watch)*edgeLight*backFill*(.18+.71*gauze+.32*windCloth);
   col*=1.-.36*sleeve*stamp-.14*cuff-.16*collar;
   col*=1.-.49*watch-.19*fold*windCloth-.11*stamp;
   col*=mix(vec3(1.),vec3(.52,.891,.67),sat(.73*windCloth+.63*collar+.54*watch));
   col+=vec3(.048,.547,.516)*(.021+.11*edgeLight+.24*thread)*windCloth*(.11+hold)*(.32+.84*watch);
   // 衣缘和云肩保留贴图中的孔花，肩顶向金色过渡，中衣和腰扣更接近青铜。
   float filigree=sat((raw.r-raw.b)*3.37+.082);
   float plate=gold?.082+.878*filigree:max(trim?.764:0.,clothGold*.876);
   float worn=smoothstep(.18,.96,plate+.093*form+.061*ti);
   float leaf=sat(.77*plate+.44*worn);
   float glimmer=(.19+.59*form+.54*light+.38*through+.29*hold+.37*ri);
   float hot=sat(.82*shoulder+.35*pin);
   float rise=smoothstep(.68,.82,O.y);
   vec3 sunGold=mix(vec3(.593,.261,.051),vec3(1.,.771,.232),sat(.161+.48*glimmer+.31*br));
   vec3 goldPulse=vec3(1.,.693,.257)*(.61*spec+.19*grains+.054*vein+.19*ri);
   vec3 gilt=sunGold*(.124+.44*glimmer+.28*sqrt(y))*(.78+.41*ti)+goldPulse;
   gilt*=.34+.46*hot+.24*rise+.34*pin;
   gilt*=1.-.407*sash-.46*watch+.31*wave+.22*stamp;
   gilt+=vec3(.75,.954,.921)*(.073+.12*edge+.32*grains+.11*hold)*(.31+.52*light+.69*through)*(.27+.87*shoulder+.53*pin);
   float emboss=shoulder*(1.-leaf)*(.61+.42*br);
   col=mix(col,gilt,sat(leaf*(.76+.327*shoulder+.34*pin)));
   col+=aqua*emboss*(.022+.29*ri+.063*thread+.051*through);
   col+=white*(.077+.43*ri+.089*hold)*pin*(.15+.93*filigree);
   // 稀密随水纹和来光。臂甲把深蓝的星屑送到袖山，胸前让出暗色大面。
   float shoulderGauze=sat(gauze+.28*shoulder+.68*sleeve*smoothstep(.59,.847,O.y));
   float crest=.171+.71*shoulderGauze+.084*train+.086*collar+.66*uEcho;
   float localSpark=(.42*grains+1.09*dots)*sq(spark)*(.39+1.12*dapple+.46*br);
   col+=mix(vec3(.063,.366,1.16),vec3(.453,.924,1.34),sat(.44*form+.46*br+.19*watch))*crest*localSpark;
   col+=vec3(.054,.49,1.)*(.015+.24*edgeLight+.032*line)*shoulderGauze*(.28+.42*dapple+.49*fold);
   col+=mix(jade,white,.51)*(thread*.31+.11*fres+.06*light)*train*(.51+.73*hold);
   col+=mix(vec3(.072,.77,.63),white,.21)*uEcho*(.039+.13*edgeLight+.34*thread+.44*localSpark);
   col*=1.-.33*uShock*sat(.69*sleeve+.61*gauze+.47*collar);
   a=.967+.068*leaf-.124*train-.046*gauze-.104*windCloth*hold-.197*wave*windCloth;
   col+=mix(vec3(.016,.63,.427),vec3(.14,.91,.916),spark)*(.122*line+.147*rip+.079*vein)*(.48+train+.47*sleeve)*(.13+.84*hold);
   col+=vec3(.093,.527,1.21)*localSpark*shoulderGauze*(.76+.96*watch+.54*fold);
   // 颈根至内襟有一层随衣褶偏折的天青内光。袖里靠暗折和泛青绲边读重量。
   float liningLight=collar*smoothstep(.68,.816,O.y)*(1.-smoothstep(.031,.095,abs(O.x)));
   float refold=bell(O.x+.54*(O.y-.768)+.003*cos(161.*O.y),.019)*smoothstep(.74,.78,O.y);
   vec3 icy=mix(vec3(.003,.057,.076),vec3(.048,.366,.217),sat(.23*form+.39*inside+.39*br+.14*refold));
   icy+=mix(aqua,white,.61)*(.033+.23*refold+.16*thread+.32*grains+.16*edgeLight)*(.29+.66*hold);
   col=mix(col,icy,.43*liningLight);
   col+=mix(aqua,white,.36)*liningLight*(.024+.171*refold+.17*edgeLight+.13*grains)*(.28+.49*hold+.31*br);
   a*=1.-.038*liningLight;
   float drag=sleeve*smoothstep(16.83,17.34,uNow)*(1.-smoothstep(17.86,18.41,uNow));
   col*=1.-drag*(.16+.221*lining+.12*hold);
   col+=vec3(.007,.237,.246)*drag*(.031+.139*spec+.188*edgeLight+.071*hold);
   if(part==2){
    float shaft=smoothstep(.016,.028,abs(O.x));
    float cut=smoothstep(.027,.046,O.x);
    vec3 engraving=mix(vec3(.117,.031,.003),vec3(.86,.466,.037),sat(.61*form+.18*grains+.29*light));
    engraving+=vec3(1.53,.641,.167)*(.072+.53*ri+.34*spec+.33*grains);
    col=mix(col,engraving,.41+.41*shaft+.14*cut);
    a=1.;
   }
   col+=aqua*shoulderGauze*fold*(.017+.116*grains+.042*thread);
   col*=1.-.114*sleeve*smoothstep(22.28,23.56,uNow)*(1.-smoothstep(26.71,27.57,uNow));
   // 手从云中斜落时保留中蓝袖腹和腰扣的来光，离肩越远越接近外气的冷色。
   float armature=sat(.68*sleeve+.52*collar+.62*gauze);
   float distanceArm=smoothstep(.1,.35,abs(P.x));
   float runLight=sat(.48*through+.66*edgeLight+.32*spark+.24*light);
   vec3 azure=mix(vec3(.001,.021,.089),vec3(.006,.159,.24),runLight);
   col+=.613*watch*armature*azure*(.27+.741*distanceArm+.58*br+.61*thread)*(.27+.66*form+.44*ti);
   col+=vec3(.024,.267,.256)*watch*sleeve*(.009+.071*fres+.17*grains+.082*edgeLight)*(.47+.63*hold);
   float buckle=(part==32?1.:0.)*smoothstep(.021,.074,O.z);
   col+=vec3(.432,.447,.219)*buckle*watch*(.007+.049*leaf*filigree+.201*spec+.151*grains+.075*fres)*(.48+.53*form+.36*br);
   col*=1.-.27*sash*fold*(1.-leaf);
   a=mix(a,.993,sat(watch*(.83*sleeve+.73*collar+.37*gauze+.67*sash)));


   // 金线与青绢。按交领、腰带、鳞护、袖里分别吸光，保留原云肩贴图的镂花。
   float handSign=smoothstep(13.2,14.7,uNow)*(1.-smoothstep(17.32,18.35,uNow));
   float skyView=smoothstep(26.45,28.16,uNow)*(1.-smoothstep(32.46,34.83,uNow));
   float returnLight=smoothstep(32.5,33.58,uNow)*(1.-smoothstep(34.34,35.49,uNow));
   float dispel=smoothstep(10.38,11.34,uNow)*(1.-smoothstep(13.5,14.32,uNow));
   float stress=max(max(1.-smoothstep(7.,11.,uNow),dispel),uEcho);
   float turning=sat(skyView+.41*handSign+.82*returnLight);
   float brightLine=leaf*(1.-.71*sash);
   float silkWarp=filament(5360.*(O.x+.076*O.z+.00031*turn.x),.291);
   float silkWeft=filament(4780.*(O.y+.12*O.z+.00048*turn.y),.312);
   float weave=.71+.29*silkWarp+.34*silkWeft;
   float glade0=cloud((mix(O,P,.35)-.011*V)*vec3(2.35,2.62,1.46)+turn*.10+drift*.29);
   float opal=smoothstep(.337,.784,.56*glade0+.21*br+.21*inside+.19*fres);
   vec3 snow=vec3(.661,1.242,.983);
   vec3 fern=vec3(.015,.594,.31);
   vec3 sea0=vec3(.003,.061,.169);
   float water=cloud((.26*P+.74*O)*vec3(2.3,1.32,2.67)+.369*turn+.073*warp+drift*.421);
   float marble=water+.14*(inside-.5)+.31*(glade0-.5);
   float dd=min(.108,fwidth(marble))*.44;
   float ridge=bell(marble-.531,.0084+dd)*(.0084/(.0084+dd));
   float foldline=bell(marble-.488,.021+dd)*(.021/(.021+dd));
   float traverse=bell(marble-.594,.0047+dd)*(.0047/(.0047+dd));
   float wavelets=(.84*ridge+.26*foldline+.51*traverse)*(.29+.81*opal);
   float caustic=(.34*line+.31*rip+.43*fib+.13*wavelets+.053*silk)*(.13+1.62*opal);
   float silkFall=sat(.24+.45*form+.29*br+.41*light+.37*edgeLight);
   if(collar>.5 || part==41 || part==76 || part==77){
    // 两襟一进一出。内领月白斜收，外袍交叠的另一端纳入腰封。
    float h=O.y,x=O.x;
    float isFront=smoothstep(.031,.059,O.z);
    float opened=smoothstep(.62,.767,h);
    float crossing=(h-.792)*.596+(O.z-.073)*.187+.00094*sin(h*71.);
    float dr=x-crossing-.0032;
    float dl=x+crossing+.0032;
    float neckEdge=sat((1.-smoothstep(.0064,.0078,abs(dr)))+smoothstep(.786,.801,h)*(1.-smoothstep(.0051,.0065,abs(dl))));
    float whiteIn=1.-smoothstep(.0102,.0118,abs(dr-.0013));
    whiteIn=max(whiteIn,(1.-smoothstep(.0101,.0119,abs(dl+.0013)))*smoothstep(.772,.792,h));
    float panel=1.-smoothstep(.002,.004,abs(x)-(.035+.095*(h-.777)+.004*sin(19.*h)));
    float hemLight=bell(dr-.009,.00052)+.81*bell(dr+.009,.00068)+smoothstep(.781,.787,h)*bell(dl+.009,.00121);
    float V0=(1.-smoothstep(.0041,.0073,abs(x)-max(.0,h-.789)*.54))*smoothstep(.783,.805,h);
    float neckTop=smoothstep(.714,.771,h);
    float lapel=isFront*opened*sat(panel+neckTop*(1.-smoothstep(.043,.06,abs(x))));
    float fall=abs(x)-.062+.013*bell(h-.692,.078);
    float edging=bell(fall,.0034)*isFront;
    vec3 ink=mix(vec3(.002,.012,.051),vec3(.008,.122,.218),.27*form+.64*opal);
    ink+=vec3(.012,.174,.315)*(.09+.77*watch)*(.38+.29*form+.45*br)*(.29+.47*panel);
    vec3 green0=vec3(.024,.224,.169)*(.43+.48*opal+.31*form)+fern*(.041+.16*fres+.056*caustic);
    float ridgeIn=bell(dr+.0057,.00731)+.76*bell(dl+.0022,.0089)*smoothstep(.791,.799,h);
    float seam=filament(4247.*dr+.311*detail.y,.182);
    float slack=smoothstep(.13,.74,opal+.13*ti-.09*seam);
    vec3 innerLap=mix(green0,vec3(.057,.211,.163)*(.53+.37*form+.35*br),whiteIn*.49);
    innerLap+=mix(fern,snow,.41)*(.14*ridgeIn+.076*seam+.028*silkWarp+.32*grains+.039*detail.y)*(.12+.88*slack);
    innerLap+=mix(fern,snow,.41)*weave*(.12+.6*neckEdge)*(.16+.24*ti+.11*opal);
    innerLap+=snow*(.116*hemLight+.141*grains+.086*thread+.061*vein);
    innerLap*=1.-.49*V0-.46*watch;
    innerLap*=.62+.28*form+.18*detail.y+.17*br+.19*slack;
    innerLap+=snow*(.33*spec+.16*through+.038*edgeLight+.18*grains)*(.37+.61*slack);
    ink+=vec3(.003,.063,.049)*(.33+.47*br+.41*opal+.36*detail.y);
    vec3 coat=mix(ink,innerLap,neckTop*sat(whiteIn+.68*V0));
    vec3 sides=green0*(.43+.44*br+.41*light)+sea0*(.28+.38*watch);
    sides+=snow*(.041*caustic+.14*fres+.034*weave+.21*grains+.039*spec);
    coat=mix(sides,coat,lapel);
    coat+=vec3(1.,.633,.219)*edging*(.23+.51*form+.17*light+.34*br);
    coat*=weave*(.81+.22*silkFall);
    coat=mix(coat,gilt,.41*leaf*(1.-lapel));
    col=mix(col,coat,.793*sat(.32+isFront+.63*collar));
    col+=snow*(.12*spec+.077*through+.072*fres+.183*grains+.052*ridge)*weave*(.23+br);
    col*=1.-.31*handSign;
    float liningHold=smoothstep(23.01,23.87,uNow)*(1.-smoothstep(26.73,27.59,uNow));
    float shadowLap=smoothstep(13.43,14.27,uNow)*(1.-smoothstep(17.04,17.74,uNow));
    float threadIn=filament(2551.*dr+.31*detail.x,.14);
    vec3 backing=mix(vec3(.003,.044,.056),vec3(.008,.177,.149),.44*opal+.39*form+.27*slack);
    backing+=vec3(.171,.701,.521)*(.032+.17*br+.184*threadIn+.073*hemLight+.269*grains)*neckEdge;
    float crossingLight=sat(1.-smoothstep(.0127,.0189,abs(dr))+(1.-smoothstep(.0104,.0143,abs(dl)))*smoothstep(.782,.805,h));
    col=mix(col,backing,lapel*(.64*liningHold+.53*shadowLap)*(1.-.45*neckEdge));
    col+=mix(fern,snow,.43)*sat(.68*liningHold+.62*shadowLap)*lapel*crossingLight*(.079+.173*slack+.131*threadIn+.182*hemLight+.28*grains+.36*through);
    col+=vec3(.823,1.14,.938)*sat(.64*liningHold+.57*shadowLap)*(.181*hemLight+.039*spec+.087*slack+.073*weave)*lapel*neckEdge;
    a=.978-.048*opal;
   }
   if(shoulder>.5){
    float heroPlate=smoothstep(.47,.943,leaf-.101+.114*detail.y);
    float giltTexture=sat(.15+.58*sqrt(y)+.23*detail.x+.29*detail.y+.28*form);
    float curl=sin(1371.*O.x+88.*O.z+.7*sin(38.*O.y));
    float grain=filament(612.*O.y+1.58*curl+1.33*br,.21);
    float lace=bell(abs(O.x)-.072+.009*bell(O.y-.717,.067),.0046);
    vec3 bronze=mix(vec3(.113,.046,.008),vec3(1.04,.62,.128),giltTexture);
    vec3 sunny=mix(bronze,vec3(1.29,.863,.32),sat(.19+.33*br+.29*spec+.24*grain+.21*fres));
    sunny*=.44+.074*grain+.29*form+.27*light+.16*br+.16*ri;
    sunny*=1.-.85*watch-.12*returnLight+.42*handSign+.86*wave+.21*dispel;
    float recess=sat(.31+.417*form-.12*through+.34*br+.19*grain+.49*detail.x+.34*detail.y);
    float enamel=.431+.59*recess+.21*grain+.23*weave*opal;
    sunny*=enamel*(.71+.329*handSign+.226*wave);
    sunny*=mix(vec3(.941,.966,1.083),vec3(.48,.674,.667),watch);
    sunny+=vec3(.762,.693,.406)*(.462*grain+.27*grains+.31*fres)*(1.-.86*watch)*(.19+.41*opal);
    sunny+=vec3(1.06,.831,.449)*(.281*spec+.13*grains+.093*edge+.033*grain)*(.83+.74*light);
    vec3 silkPlate=mix(vec3(.002,.066,.064),vec3(.063,.336,.218),.64*opal+.34*silkFall);
    silkPlate*=weave*(1.-.75*watch);
    silkPlate+=sea0*(.23+.76*watch)+snow*(.068*caustic+.16*ri+.087*grains+.084*light)*weave;
    silkPlate*=.62+.39*form+.13*opal;
    silkPlate+=snow*(.084*thread+.094*caustic+.16*grains+.121*ri+.027*fib);
    sunny*=1.-.21*skyView;
    col=mix(silkPlate,sunny,heroPlate);
    float fierce=smoothstep(17.51,18.056,uNow)*(1.-smoothstep(18.9,19.77,uNow));
    float appear=smoothstep(13.16,14.17,uNow)*(1.-smoothstep(17.19,17.73,uNow));
    col+=vec3(1.74,1.37,.366)*(1.02*fierce+.294*appear)*(.34+.86*recess)*heroPlate;
    col*=1.-.279*watch-.165*skyView;
    float emerge=smoothstep(4.49,7.14,uNow)*(1.-smoothstep(13.44,14.19,uNow));
    col+=vec3(1.21,.751,.327)*emerge*heroPlate*(.34+.39*opal+.21*form);
    col+=vec3(.172,1.18,.864)*(.33+.52*opal)*emerge*(.11+.29*edge+.61*grains);
    col+=mix(fern,snow,.61)*(.028+grains*.314+thread*.176)*(.397+.62*skyView)*(.21+.873*opal);
    col+=snow*(.077*edgeLight+.093*thread+.17*ri+.13*grains)*(.41+.39*form+.62*skyView);
    // 镂金纹高于底绢。让镂空处保持油青，开目时由金丝的脊面闪出暖光。
    float foil0=clamp(.31*detail.x+.21*detail.y+.36*light+.38*form+.17*giltTexture+.27*grain,.05,1.);
    vec3 inlay=mix(vec3(.002,.019,.027),vec3(.024,.149,.109),.29*br+.48*opal+.21*form);
    inlay+=vec3(.101,.72,.62)*(.23*ri+.16*caustic+.24*grains+.13*spec);
    vec3 plate0=mix(vec3(.149,.071,.013),vec3(1.077,.619,.125),foil0);
    plate0*=.63+.49*form+.48*light+.62*fierce+.19*appear+.41*grain;
    plate0+=vec3(1.239,.851,.278)*(.19*edge+.84*spec+.39*grains+.061*thread+.113*silk+.113*grain);
    vec3 leaf0=mix(inlay,plate0,heroPlate);
    leaf0*=1.-.419*watch;
    col=mix(col,leaf0,.768+.099*fierce+.073*emerge);
    a=.993-.079*(1.-heroPlate)*opal;
   }
   if(part==34||part==23||part==25){
    float height=O.y;
    float fromNeck=1.-smoothstep(.686,.832,height);
    float center=.0668-.0034*fromNeck+.0027*sin(height*34.57+.4)+.0037*smoothstep(.783,.834,height);
    float dist=abs(O.x)-center;
    float forward=smoothstep(.008,.035,O.z+.014*smoothstep(.791,.841,height));
    float scale=smoothstep(.625,.692,height)*(1.-smoothstep(.813,.852,height));
    float drop=smoothstep(.622,.641,height)*(1.-smoothstep(.823,.851,height));
    float seam=.0017+.0036*scale;
    float l=dist/seam;
    float panel0=(1.-smoothstep(.864,1.009,abs(l)))*forward*drop;
    float edge0=bell(abs(l)-.862,.069)+.53*bell(abs(l)-.64,.063);
    float roll0=.67*sin(height*307.+1.4*sin(l*3.1));
    float scroll=cos(571.*height+.69*sin(147.*height)+3.7*cos(l*3.14+roll0));
    float tread=filament(3261.*height+.63*scroll,.32);
    float scrollLight=sat(.32+.33*scroll+.27*detail.x+.14*detail.y+.23*tread+.17*br);
    vec3 thread0=mix(vec3(.24,.101,.014),vec3(.921,.639,.234),scrollLight)*(.61+.61*form+.29*opal+.53*spec);
    thread0+=mix(snow,vec3(1.,.761,.352),.64)*(.113+.83*edge0+.44*grains+.129*tread+.31*spec+.46*ri);
    thread0*=.781-.47*watch+.34*wave+.17*handSign;
    thread0+=vec3(.164,.229,.155)*(.13+.46*scrollLight+.36*tread)*watch;
    col=mix(col,thread0,panel0*(1.-.13*through));
   }
   if(sleeve>.5 || train>.5 || gauze>.5){
    // 纱腹留深色，纹路从折面内部透出。宽幅顺风翻动时，内衬与袖缘交替受光。
    float stream=1.-smoothstep(.309,.735,.61*watch+.16*handSign+.34*stamp);
    float frontWall=bell(O.y-.734,.131);
    float storm=sat(.46*turning+.37*stress+.18*uShock);
    vec3 ink=vec3(.001,.013,.023)*(.71+.94*form);
    ink+=mix(vec3(.001,.09,.047),vec3(.001,.057,.109),watch)*(.011+.71*form+.37*br);
    ink+=mix(fern,vec3(.006,.369,.62),watch)*(.014+.18*opal+.043*light+.141*ri)*(.27+silkFall);
    ink*=.72+.29*weave+.11*opal;
    ink*=1.-.44*lining-.44*watch-.27*handSign;
    vec3 glow=mix(snow,vec3(.41,.981,.81),.684*skyView);
    float stampWave=.61*handSign+.68*skyView+.78*dispel+.26*uEcho;
    vec3 run=glow*(.146*caustic+.076*wavelets+.081*thread)*(.14+stampWave*1.86+.91*br);
    run+=fern*(.081+.33*caustic+.18*wake)*(.27+.72*form)*(.19+skyView+.76*stress);
    run+=snow*(.36*ri+.103*edge+.084*spec+.019*silkWeft)*(.37+.45*light+.4*glade0);
    run+=mix(fern,snow,.66)*(.11*weave+.61*grains+.31*dots)*(.13+.43*stress+.29*turning);
    run*=1.-.86*watch-.32*drag;
    vec3 fabric0=(ink+run)*(.9+.33*storm);
    fabric0+=vec3(.002,.103,.181)*watch*(.066+.19*form+.16*br);
    col=mix(col,fabric0,.79+.17*watch);
    float lowerFold=sat(.52+.31*form+.39*detail.y+.24*detail.x+.23*br);
    float trough=smoothstep(.27,.71,inside+.16*detail.y+.23*stress);
    float lining0=sat((1.-lowerFold)*1.34+.21*detail.x+.24*detail.y+.11*side);
    col*=mix(vec3(.92,1.,.973),vec3(.114,.34,.43),.41+.51*handSign+.19*watch);
    col*=.417+.64*lowerFold+.079*trough;
    col+=fern*(.197*ridge+.128*traverse+.051*thread+.27*ri+.063*br)*(.41+.78*opal)*(.13+1.04*lowerFold);
    col+=snow*(.31*edge+.087*wavelets+.049*caustic+.46*spec+.131*grains)*(.174+trough);
    col*=1.-.6*watch;
    col+=vec3(.008,.034,.076)*watch*(.24+form+.66*lining0);
    col+=vec3(.127,1.21,.751)*(.11*wavelets+.13*line+.16*edgeLight+.31*ri+.25*grains)*(skyView+.73*dispel+.39*stress)*(.16+.91*opal);
    col+=snow*weave*(.061+.39*ri)*smoothstep(.596,.78,glade0+.235*detail.y)*(.62+.26*watch);
    col+=vec3(.008,.93,.61)*.67*watch*(.3*edge+.093*fres+.094*grains+.086*spec);
    col=mix(col,gilt,.37*leaf);
    // 袖身以吸收为主，袖口的反折和掠入的风脉后亮。留出内侧宽阔的墨色。
    if(sleeve>.5){
     float foldAmp=sat(.413+.37*detail.x+.29*detail.y+.54*br+.23*light);
     float wire=sat(.16+.59*caustic+.34*edge+.24*line+.31*ridge+.13*form);
     vec3 sea=mix(vec3(.001,.031,.027),vec3(.002,.064,.059),.44*br+.21*lowerFold+.34*opal)*(.14+.91*foldAmp);
     float ox=.076+.22*wire+.11*foldAmp;
     ox*=1.-.69*skyView-.77*handSign-.26*returnLight+.53*watch;
     vec3 glass=col*vec3(.86,1.,1.)*ox;
     glass+=snow*(.087*ridge+.097*traverse+.17*thread+.081*spec+.094*grains)*(.051+.81*wire);
     glass+=vec3(.031,.716,.393)*(.064*opal+.27*ri+.026*br+.153*caustic)*(.15+.742*foldAmp);
     glass*=1.-.44*watch;
     col=mix(sea,vec3(.001,.023,.048)*(.63+form),watch)+glass;
     col+=mix(fern,snow,.53)*(.28*edge+.066*vein+.123*grains+.18*wavelets)*(.14+.6*br+.57*stress);
     col+=mix(fern,snow,.72)*smoothstep(.46,.73,glade0+.18*detail.y)*(.093*weave+.08*through+.074*grains)*(.18+.69*wire);
    }
    if(gauze>.5){
     // 鳞片沿手臂外周分行，以身体坐标固定，边缘一侧折出蓝白亮点。
     // 同一道排线上每颗蓝玉有独立半径、朝向和缺口，缩小时按像素足迹衰减。
     vec2 shell=vec2(abs(O.x)-.119,O.z+.001);
     float bearing=atan(shell.y,shell.x);
     float radial=length(shell);
     vec2 map=vec2(4.92*bearing,(O.y-.792)*123.-radial*51.);
     float col0=floor(map.y);
     map.x+=.5*mod(col0,2.);
     vec3 id=hashV(vec3(floor(map),17.42));
     vec2 uv=fract(map)-.5-.103*(id.gb-.5);
     float sz=max(.002,length(fwidth(map))*.35);
     float j=length(uv*vec2(.93,1.09));
     float k=.108+.071*id.x;
     float c=bell(j-k,.039+.64*sz)*.039/(.039+.64*sz);
     float plate=1.-smoothstep(k-.012,k+.029+.24*sz,j);
     float lustre=(.58+.41*br+.76*form)*(.39+.61*id.y);
     vec3 bead=vec3(.002,.016,.103)*(.18+.76*smoothstep(-.1,.13,uv.y));
     bead+=vec3(.081,.318,1.74)*c*(.66+lustre*1.41);
     bead+=vec3(.783,1.436,2.2)*bell(length(uv-vec2(-.047,.085)),.051+.71*sz)*(.051/(.051+.71*sz))*.681*lustre;
     vec3 backing=ink*(.33+.84*weave)+.13*run+vec3(.07,.16,.12)*(.021+.16*opal)*weave;
     backing+=fern*(.091*caustic+.081*thread+.24*edge+.315*grains);
     float mask0=smoothstep(.106,.121,abs(O.x));
     float turnHeld=smoothstep(23.02,24.04,uNow)*(1.-smoothstep(26.9,27.73,uNow));
     backing=mix(backing,vec3(.003,.027,.051)*(.53+.73*opal)+snow*(.19*grains+.083*edge+.04*caustic),.74*turnHeld);
     float lightStone=smoothstep(.1,.86,.167+.89*br+.219*form-.139*opal);
     bead*=.61+.191*lightStone+.373*turnHeld;
     col=mix(col,mix(backing,bead,sat(plate+1.43*c))+.31*snow*grains,mask0*(1.-smoothstep(.25,.87,sz)));
    }
    float seal0=smoothstep(13.12,14.16,uNow)*(1.-smoothstep(17.29,17.78,uNow));
    col*=1.-.716*seal0;
    col+=mix(vec3(.226,1.134,.788),snow,.49)*seal0*(.217*edge+.44*traverse+.254*wavelets+.16*thread+.277*grains)*(.31+1.17*opal);
    float cast0=smoothstep(17.,17.33,uNow)*(1.-smoothstep(18.05,18.67,uNow));
    float orbital=smoothstep(26.5,28.3,uNow)*(1.-smoothstep(31.67,33.33,uNow));
    float reigh=.46+.34*br+.29*opal;
    vec3 lightning=vec3(.284,1.21,.871)*(.61*edge+.21*ri+.17*wavelets+.223*traverse+.169*thread+.18*grains+.051*spec);
    col*=1.-sat((.45*cast0+.26*orbital)*sleeve+.28*orbital*train);
    col+=lightning*reigh*(.31*cast0+.43*orbital)*(.17+.91*opal+.29*turning);
    a=sat(.996-.093*skyView*train-.164*stress*(.46+.76*opal)-.167*wave-.051*turning*opal+.021*watch+.137*cast0+.084*orbital);
   }
   if(sash>.5){
    float finish=sat(.22+.54*form+.17*through+.21*br);
    vec3 brocade=mix(vec3(.034,.026,.013),vec3(.842,.515,.153),finish*sat(leaf+.17));
    brocade*=.47+.48*detail.y+.31*detail.x+.61*opal+.34*light+.21*form;
    brocade+=mix(snow,vec3(1.,.684,.171),.56)*(.63*spec+.21*ri+.48*grains);
    col=mix(col,brocade,.65*leaf)*(.68+.044*watch);
    float cut=sat(.29+.43*detail.x+.56*detail.y+.48*form+.14*br);
    col*=mix(vec3(.461,.509,.46),vec3(.946,1.097,.94),cut);
    col*=mix(vec3(1.),vec3(.641,.851,.768),watch);
    col+=vec3(.93,.874,.413)*watch*(.07+.161*leaf+.083*spec+.61*grains)*(.116+.89*br+.61*form);
    col+=vec3(.57,1.013,.746)*watch*(.23*edge+.143*caustic+.054*weave+.079*filigree);
    col+=mix(fern,snow,.48)*(spec*.169+ri*.049+grains*.171)*(.43+.31*light);
   }
  }
  if(part==23||part==25){
   float maskGold=sat(.023+.62*metal+.07*br);
   col*=mix(vec3(1.),vec3(.88,.838,.51),maskGold);
   col+=vec3(.186,.116,.027)*maskGold*(.21+.64*light+.26*grains);
   col*=1.-.206*sat(uWarm+.287*bell(uNow-16.,2.7));
  }
  if(part==24||part==26){
   col*=mix(vec3(.223,.438,.854),vec3(.618,.712,1.079),sat(.137+.43*br+.23*spec));
   col+=mix(vec3(.048,.913,.384),white,.28)*(.114*ri+.31*grains+.197*spec+.067*light);
  }
  // 手和广袖共享一片穿过衣料的体光，薄处透入云色，厚折留青蓝。
  if(hand||part==66||part==67||part==68||part==69){
   float arc=beat(uNow,8.7,10.32,16.79,17.91);
   float nearPalm=beat(uNow,26.43,27.48,30.1,31.58);
   float wave=beat(uNow,17.23,17.59,18.59,19.44);
   float side0=beat(uNow,30.32,31.16,35.02,35.72);
   float cloud0=cloud(O*vec3(1.94,2.23,1.77)+.214*turn+vec3(.081,.026,-.111)*uT);
   float rise=cloud((P*.37+O*.63)*vec3(3.72,6.14,3.21)+vec3(.021,-.128,.049)*uT+.193*warp);
   float powder=speck(O*519.+.14*warp,.149,.71)*uDust;
   float silk0=bell(.541*rise+.459*cloud0-.519,.041);
   float fold=sat(.51*cloud0+.301*rise+.21*br+.21*ri);
   float flash=pow(smoothstep(.381,.806,fold),2.);
   float gate=beat(uNow,42.36,43.42,46.34,47.88);
   if(hand){
    float shade0=.37+.58*form+.17*br;
    vec3 skin0=mix(vec3(.001,.027,.031),vec3(.007,.159,.088),fold)*shade0;
    skin0+=mix(vec3(.021,.619,.464),vec3(.041,.43,.71),.21*wave+.14*side0)*(.063+.11*silk0+.29*ri+.27*flash)*(.28+.81*rise);
    skin0+=vec3(.082,.656,.397)*.047*form*arc;
    col=mix(col,skin0,.561+.19*nearPalm);
    col+=mix(vec3(.133,1.,.734),vec3(1.17,.771,.263),smoothstep(.49,.78,rise))*(powder*.817+grains*.64)*(.22+flash+.44*arc+.36*nearPalm);
    float press=beat(uNow,12.47,14.15,17.37,17.97);
    float cold=beat(uNow,8.1,9.31,11.84,13.36);
    float openPalm=beat(uNow,27.32,28.47,29.73,31.06);
    float favor=press+.6*openPalm+.27*cold;
    col*=mix(vec3(1.),vec3(.2,.38,.473),favor);
    col+=vec3(.019,.691,.418)*(.037+.16*ri+.11*edge+.058*spec)*favor*(.17+.94*rise);
    col+=vec3(1.23,.864,.347)*(.48*powder+.36*grains)*favor*sq(br);
    a=mix(a,.967-.129*nearPalm-.112*wave-.123*gate,.64);
   }else{
    vec3 ocean=mix(vec3(.0004,.012,.023),vec3(.004,.084,.096),.58*form+.28*rise);
    ocean+=vec3(.021,.194,.118)*flash*(.44+.37*rise+.31*silk0);
    ocean+=vec3(.011,.416,.328)*(.057*silk0+.139*ri+.05*edge+.089*vein)*(.38+br);
    float striation=bell(.56*rise+.44*ember-.576,.036);
    ocean+=mix(vec3(.013,.531,.442),vec3(.42,1.11,.97),.33*flash)*(.076*striation+.12*powder+.078*grains)*(.63+through);
    col=mix(col*vec3(.714,.931,1.066),ocean,.29+.21*nearPalm+.19*wave+.119*uWarm);
    col+=mix(vec3(.021,.757,.688),vec3(1.107,.703,.211),smoothstep(.48,.719,cloud0+.153*turn.y))*(.063*striation+.29*powder+.326*grains+.061*silk0)*(.64+flash)*(nearPalm+.34*arc+.86*side0+.79*gate);
    col+=vec3(.116,1.,.822)*(.051+.33*edge+.096*striation+.17*powder+.134*vein)*beat(uNow,9.21,11.46,13.33,14.04)*(.44+flash);
    // 迎风面取一层深部流云，折线只在局部被冷光挑出。
    float seal3=beat(uNow,13.19,14.07,17.31,17.85);
    float zenith=beat(uNow,8.09,9.62,10.78,12.41);
    float roll=beat(uNow,28.23,28.91,29.62,30.44)*step(.0,O.x);
    float sweep3=beat(uNow,30.38,31.11,31.521,32.53);
    float fold3=cloud(O*vec3(3.8,3.64,1.67)+.317*turn+vec3(.148,.083,.021)*uT);
    float root3=cloud((P*.23+O*.77)*vec3(1.531,3.3,2.76)+.14*warp+vec3(-.041,.079,.11)*uT);
    float micro=speck(O*783.+.42*warp,.143,.78)*uDust;
    float mix3=.31*cloud0+.56*fold3+.35*root3;
    float foamy=bell(mix3-.58,.048)+.58*bell(mix3-.744,.033);
    float thin=bell(mix3-.596,.011)+.49*bell(root3-.47,.009);
    float emb=smoothstep(.4,.75,fold3+.14*root3);
    float silver=seal3*.54+.71*zenith+.627*nearPalm+.51*wave+.46*sweep3+.33*gate;
    col*=vec3(1.)-vec3(.47,.21,.12)*silver;
    col+=vec3(.41,1.19,.952)*(.091*foamy+.21*thin+.14*silk0+.49*powder+.42*grains+.31*micro)*silver*(.11+.73*emb+.33*ri);
    col+=vec3(.31,.96,.717)*(.022+.097*foamy+.22*ri+.17*edge+.22*vein)*seal3*(.22+.94*rise);
    vec3 bronze=mix(vec3(.091,.972,1.),vec3(1.3,.732,.241),smoothstep(.511,.761,root3+.141*warp.x));
    col+=bronze*roll*(.13*foamy+.43*thin+.91*grains+.46*micro+.64*powder)*(.39+.891*emb);
    col*=1.-.261*sweep3-.14*seal3;
    a=mix(a,.927-.109*arc-.18*nearPalm-.09*side0-.119*gate,.69);
   }
  }
  float skirt=1.-smoothstep(.158,.548,P.y+.216*(wisp-.5)+.061*(ti-.5));
  if(hand)skirt*=.296;
  if(part>=66&&part<=69)skirt*=1.-.51*uWarm*smoothstep(.26,.56,P.y);
  // 远景在化形中露出山谷，手眼与簪不随衣身一起丢失。
  float materialize=1.-smoothstep(12.47,14.29,uNow);
  float breaking=smoothstep(42.75,46.89,uNow)*(1.-smoothstep(.62,1.,uBreak));
  float lower=1.-smoothstep(.51,.93,P.y);
  float veilPower=sat(materialize*.46+.31*breaking);
  float opt=sat(.34*lower+.62*ember+.19*warp.x);
  if(!hair&&!face&&!eye&&!lip&&!hand){
   float shift=bell(uNow-12.2,1.82);
   float silkScale=1.-smoothstep(.77,.88,O.y);
   a*=1.-sat(.44*veilPower+.23*shift+.25*uShock)*silkScale*sat(.77+.57*opt);
   col+=vec3(.24,1.3,.933)*silkScale*(.35*materialize+.64*breaking+.49*shift)*(.19*vein+.19*silk+.21*fres+.24*edge+.91*grains);
  }
  // 外浪透过衣袖，内襟和手臂仍有玉色。保留衣缘冷光、金饰和蓝玉鳞片。
  float tide=smoothstep(18.192,18.711,uNow)*(1.-smoothstep(22.97,23.52,uNow));
  if(hand||(part>=66&&part<=69)||part==1||part==33||part==34||part==41||part==76||part==77){
   float jade=max(blueFlash,tide)*(1.-metal)*(1.-fres);
   col+=vec3(.014,.97,.61)*jade*(.019+.037*br+.026*silk);
   col.b*=1.-.16*jade;
  }
  a=mix(a,(face||hair||eye||lip?.72:.61)*sat(.42+1.46*a),.41*tide);
  col*=1.-tide*.13;
  // 回收灵气时，袖与面各走一路。五官沿原法线透光，衣褶和发梢才承接撕开的亮纹。
  vec3 litBeforeReturn=col;
  float alphaBeforeReturn=a;
  float away=smoothstep(42.61,44.31,uNow)*(1.-smoothstep(47.16,48.23,uNow));
  float awaken=smoothstep(17.8,18.13,uNow)*(1.-smoothstep(18.49,19.67,uNow));
  float trimGate=gold||uPart>69.5?1.:0.;
  col*=1.-(face||eye||hair?.29:.46)*away*(.43+.57*front);
  if(!face&&!hand&&!eye&&!hair){
   vec3 mint=vec3(.131,1.07,.697);
   float lose0=smoothstep(.11,.69,uBreak);
   float ether=cloud(O*vec3(5.9,1.57,7.29)+warp*.23+drift*.57);
   float rimline=bell(ether-.507,.034)+.66*bell(ether-.673,.013);
   float salt=mote(O/.00336+.53*turn,.23)*uDust;
   float feather=(.19*silk+.16*vein+.37*rimline+.614*edge+.91*salt+.43*grains)*(.073+.76*sq(br)+.26*light);
   col+=mix(mint,white,.24)*feather*away*(.74+.94*lose0);
   col+=mix(mint,white,.19)*(.057+.74*ether)*awaken*(.14*rimline+.23*grains+.068*edge);
   col+=vec3(1.15,.92,.261)*tide*(.13+.41*spec+.28*br)*trimGate;
   col*=1.+.077*away;
   col+=mint*away*lose0*(.088+.89*salt+.33*edge+.641*feather)*(.39+br);
   col+=mix(vec3(.079,.851,.754),white,.46)*tide*(.161*edge+.14*ri+.124*grains);
   a=mix(a,.91,smoothstep(.63,.824,P.y)*tide*.58);
  }

  float breakEye=smoothstep(18.095,18.181,uNow)*(1.-smoothstep(18.424,19.19,uNow));
  if(eye){
   col*=mix(vec3(1.),vec3(.63,.964,1.19),breakEye);
   // 让青色只爬过睑缘和虹膜外圈，中心维持暗瞳。
   if(m==5||m==6||m==9){
    float rimIris=smoothstep(.00189,.00341,length(vec2(abs(O.x)-.01755,O.y-.92104)));
    col+=vec3(.008,.334,1.053)*rimIris*breakEye*uOpen*(.084+.269*beam+.17*grains);
   }
  }
  col+=teal*(.043+.18*silk+.13*br)*skirt;
  col+=mix(white,vec3(.156,.977,.87),smoothstep(43.,45.,uNow))*(1.-smoothstep(0.,.136,live))*(.297+.993*ember);
  col+=mix(aqua,sun,.3)*through*sq(uBreak)*(.452+.63*silk);
  col+=aqua*(uShock*.032+.006*ember)*(face||eye?.21:1.);
  float solarRim=bell(uNow-38.1,3.43);
  if(!eye&&!face&&!lip&&!hair){
   float summit=smoothstep(.56,.791,O.y);
   float sweep=smoothstep(26.51,27.18,uNow)*(1.-smoothstep(32.77,33.49,uNow));
   float wind=cloud(O*vec3(7.33,3.13,5.146)+.24*warp+drift*.89);
   float border0=bell(wind-.48,.019)+.41*bell(wind-.621,.008);
   float foil=(.13*edge+.23*ri+.086*vein+.171*border0+.063*silk+.19*grains)*(.49+.76*ti+.39*light);
   col*=1.-.256*solarRim*(1.-.41*light);
   col+=vec3(.041,1.06,.687)*foil*(.81*solarRim+.471*sweep+.31*away)*(.263+.83*sat(.67*light+.57*edge+.39*br));
   col+=vec3(.341,1.136,.819)*(.11+.61*summit)*(.154*edge+.173*ri+.131*spec+.21*grains+.061*through)*sat(uWarm+.17*sweep);
  }
  col+=mix(vec3(.036,1.,.643),white,sat(.16+uBreak))*(.01+.126*silk+.154*ri+.183*grains)*uEcho*pack;
  col+=aqua*(.019+.146*through+.145*br+.32*grains+.029*beam)*uEcho*sq(1.-smoothstep(.37,.895,P.y));
  if(uNow>42.36){
   float dissolving=smoothstep(43.26,46.96,uNow);
   float ends=smoothstep(.11,.84,uBreak);
   float head0=(1.-smoothstep(.037,.119,abs(O.x)))*smoothstep(.804,.904,O.y);
   float tendril=cloud(O*vec3(6.99,1.93,7.16)+.54*turn+drift*1.41);
   float flash0=bell(tendril-.57,.019)+.43*bell(tendril-.42,.039);
   vec3 glaze=mix(vec3(.093,1.03,.741),vec3(.973,1.39,.87),sat(.46*tendril+.34*br+.19*light));
   col+=glaze*(.051+.73*grains+.14*flash0+.31*ri+.11*silk)*dissolving*(.29+.72*ends+.021*head0);
   col+=glaze*(.082+.43*flash0+1.24*grains)*smoothstep(.43,.89,uBreak);
   // 能量从衣缘和袖底爬向云肩，最后抹过眉心。先亮再散，与离体粒子的发射同源。
   float shell0=bell(live-.149,.118);
   float veins0=bell(tendril-.508,.033)+.29*bell(tendril-.614,.022);
   float frost0=speck(O*452.+.13*turn,.174,.59)*uDust;
   float band0=sat(.66*ri+.25*through+.42*shell0+.47*skirt+.21*silk+.31*veins0);
   float split0=beat(uNow,42.86,44.21,46.82,48.12)*(1.-.821*head0);
   col*=mix(vec3(1.),vec3(.334,.708,.844),split0*(1.-band0));
   col+=vec3(.139,1.36,1.26)*split0*(.12+.69*veins0+.68*edge+1.86*frost0+1.16*grains)*(.27+.97*band0+.87*shell0);
   col+=vec3(.68,1.58,1.33)*(.21+.41*veins0+1.33*frost0+1.87*grains+.41*ri)*shell0*(.23+band0)*dissolving;
   // 闪亮的释放边缘包住较暗的半透明内核。最后一小段留出低头轮廓。
   float off=beat(uNow,42.51,44.13,47.67,48.84);
   float mask0=sat(.19+.41*shell0+.39*edge+.34*ri+.19*veins0+.18*through+.67*grains);
   vec3 flux=mix(vec3(.011,.829,.608),vec3(.036,.693,1.4),sat(.131+.76*tendril-.29*turn.x));
   float trace0=bell(tendril-.514,.019);
   float back0=sat(.68-.64*shell0-.21*edge);
   col*=mix(vec3(1.),mix(vec3(.032,.326,.477),vec3(.499,1.18,1.23),sq(mask0)),off*(1.-.58*head0));
   // 轮廓先透青，再从眉心移向发冠。保留双颧反差，散形时不出现一块黑色面甲。
   vec3 dye=mix(vec3(.077,1.08,.77),vec3(.117,.739,1.34),sat(.371+.649*turn.x+.37*tendril));
   float ebb=cloud(O*vec3(11.31,5.3,8.1)+vec3(.031,-.183,.051)*uT+turn*.281);
   float surge0=bell(ebb-.476,.042)+.453*bell(ebb-.62,.012);
   float maskEtch=bell(O.y-(.786+.159*smoothstep(43.02,47.25,uNow)+.037*(ebb-.5)),.049);
   col+=dye*off*head0*(.013+.038*trace0+.116*veins0+.31*grains+.041*ri+.027*surge0)*(.48+.7*dissolving);
   col+=dye*off*(.086+.41*frost0+.21*surge0+.32*shell0)*maskEtch*(.18+.61*head0);
   col*=1.-.277*ends*(1.-head0)*(1.-sat(.399*veins0+.323*ri+.21*edge));
   col+=flux*off*(.019+.253*trace0+.21*grains+.21*ri+.19*veins0)*(.23+.43*mask0+.52*shell0)*(1.-.74*head0);
   col+=vec3(.38,1.37,1.36)*off*shell0*(.19+.51*edge+.93*frost0+.76*trace0);
   a=mix(a,.822+.094*head0-.316*ends+.092*back0,off*.8);
   a*=1.-head0*(.138*dissolving+.459*smoothstep(.22,.83,uBreak));
   a*=1.-.68*head0*smoothstep(.449,.74,uBreak);
   a*=1.-.24*shell0*(1.-head0)*off;
   if(face||lip||eye||part==9||part==14){
    // 保持眼窝、嘴角及鼻翼的暗面，光从颏侧与发际合围，至脱离前才融入亮雾。
    float perimeter=smoothstep(.021,.044,abs(O.x));
    float temple=smoothstep(.928,.962,O.y);
    float throat0=1.-smoothstep(.835,.871,O.y);
    float bevel=sat(.64*perimeter+.81*temple+.86*throat0+.54*ri);
    float wake=smoothstep(42.42,44.57,uNow);
    float drain=smoothstep(45.58,47.37,uNow);
    float lip0=bell(O.y-.882,.008)*(1.-smoothstep(.01,.021,abs(O.x)));
    float stars=speck(O*663.+turn*.047,.154,.71)*uDust;
    float retreat=bell(O.y-(.826+.161*drain+.024*(ebb-.5)),.046);
    float crumble=bell(live-.173,.116);
    vec3 cold=mix(vec3(.057,.961,.684),vec3(.051,.789,1.21),sat(.14+.58*ebb+.2*form));
    // 化光先照到轮廓，脸心保留翡翠底色，等轮廓开始消散再汇回蓝色灵气。
    float jadeCore=part==0&&!eye&&!lip?(1.-.62*bevel)*(1.-drain):0.;
    vec3 returnTint=mix(vec3(.663,.942,1.19),vec3(.81,1.044,.856),jadeCore);
    vec3 intact=litBeforeReturn*mix(vec3(1.),returnTint,wake);
    intact+=cold*wake*(.015+.032*ti+.019*surge0+.082*grains)*(.21+bevel);
    intact+=mix(cold,vec3(.67,1.13,1.23),.39)*wake*(.331*stars+.211*grains+.12*ri+.042*spec)*(.17+.84*bevel+.39*lip0+.22*retreat);
    intact+=cold*(.122+.2*bevel+.075*ti+.26*stars+.16*grains)*(drain*(.21+.53*retreat)+.63*crumble);
    // 须在离体密度切到鼻尖之前让整个面部与鬓发一起变淡，不留下单眼或独立下颌。
    float fadeMask=1.-smoothstep(.367,.711,uBreak);
    float edgeMix=sat(.047*bevel+.108*throat0+.34*perimeter*perimeter*drain+.23*crumble);
    col=mix(intact,col,edgeMix*wake);
    a=mix(alphaBeforeReturn,a,.42*bevel*wake)*(1.-.071*wake-.206*drain)*fadeMask;
   }else{
    // 保留云肩金纹、深色胸襟和衣页内部的大块暗面，剥离沿衣缘先行。
    float sleevePart=(part>=66&&part<=69)?1.:0.;
    float trim0=(gold||part==23||part==25||part==24||part==26)?1.:0.;
    float chest=(1.-smoothstep(.089,.178,abs(O.x)))*smoothstep(.497,.706,O.y);
    float reset=sat(.23+.27*chest+.31*trim0-.18*sleevePart+.18*head0);
    reset*=1.-.76*shell0;
    vec3 base=litBeforeReturn*mix(vec3(.41,.65,.81),vec3(.84,.93,1.04),trim0);
    col=mix(col,base,reset*off*(1.-smoothstep(.231,.699,uBreak)));
   }
  }
  if(uTerrace>.5&&hand){
   // 仰望时逆光从掌缘掠过。保留掌心的暗部，让竖指能从深色衣襟中读出。
   float hold=smoothstep(8.33,10.73,uNow)*(1.-smoothstep(17.11,18.21,uNow));
   float warmPalm=speck(O*469.+.37*warp,.183,.77)*uDust;
   float crawl=cloud(O*3.7+.39*turn+vec3(.091,-.147,.016)*uT);
   col*=mix(vec3(1.),vec3(.17,.449,.607),.74*hold);
   col+=vec3(.21,1.21,.741)*hold*(.014+.061*grains+.19*ri+.103*edge)*(.36+1.13*crawl);
   col+=mix(vec3(.318,1.27,1.112),vec3(1.37,.714,.11),smoothstep(.309,.68,crawl+.14*O.y))*hold*(.42*warmPalm+.087*silk+.21*grains)*(.31+through);
  }
  // 在手印两旁透出袖褶。光来自人物内部，山体对手臂的遮挡仍由场景深度决定。
  if(uTerrace>.5&&!hand&&!face&&!hair&&!eye){
   float bow1=beat(uNow,7.39,9.21,11.09,12.47);
   float held1=beat(uNow,10.19,12.07,16.72,17.91);
   float cloud2=cloud(O*vec3(1.47,2.61,1.87)+.22*turn+vec3(.031,.083,-.047)*uT);
   float hollow0=bell(cloud2-.479,.041);
   float edge3=speck(O*531.+.08*turn,.151,.72)*uDust;
   if(part>=66&&part<=69){
    float flare3=1.24*bow1+.561*held1;
    col*=1.-.211*flare3;
    col+=vec3(.241,1.04,.911)*(.044+.39*edge+.23*ri+.11*hollow0+.11*silk+.54*edge3+.43*grains)*flare3*(.32+.83*cloud2);
   }else if(!gold){
    float inner0=bell(O.x,.069)*bell(O.y-.703,.132);
    col+=vec3(.031,1.32,.641)*inner0*(.31*bow1+.19*held1)*(.54+.73*cloud2+.39*silk+.34*grains);
   }
  }
  // 掌心翻转时先照到袖底，再让青色轮廓绕过肩胛和发梢。
  if(uNow>12.76&&uNow<35.84){
   float palmPass=beat(uNow,28.16,28.84,29.41,30.45);
   float flying=beat(uNow,29.63,30.71,31.43,32.36);
   float turnBack=beat(uNow,32.16,33.14,34.79,35.84);
   float folding=beat(uNow,12.76,14.31,17.39,17.96);
   float cc=cloud(O*vec3(3.64,1.71,5.37)+.323*turn+vec3(-.098,.093,.042)*uT);
   float veilSweep=bell(cc-.426,.037)+.58*bell(cc-.578,.022);
   float dewDrop=speck(O*428.+.23*warp,.154,.72)*uDust;
   if(part>=66&&part<=69){
    float fineArm=(part==68||part==69)?1.:.72;
    float waft=palmPass*fineArm;
    col*=mix(vec3(1.),vec3(.11,.267,.429),waft*(.97-.227*ri-.147*edge));
    col*=mix(vec3(1.),vec3(.319,.487,.711),sat(.78*flying+.52*folding));
    col+=vec3(.027,.667,.74)*(.024+.21*veilSweep+.147*silk+.23*edge+.16*ri+.98*dewDrop)*(.614*waft+.71*flying+.13*folding);
    vec3 dustMix=mix(vec3(.161,1.24,1.14),vec3(1.36,.832,.22),smoothstep(.217,.713,cc-.093*turn.y));
    col+=dustMix*waft*(.029+.14*veilSweep+1.87*dewDrop+.341*grains)*(.33+.35*br+.113*through);
    col*=1.-.28*waft*(1.-smoothstep(.23,.62,br+.31*edge+.19*ri));
    a=mix(a,.897,.56*waft);
   }
   if(hair&&!face){
    float lum=.52*palmPass+1.09*flying+.77*turnBack;
    float summer=bell(O.y-.937,.092);
    col+=mix(vec3(.043,1.18,.679),vec3(.161,.781,1.413),.19+.71*flying)*lum*(.067+.23*edge+.23*ri+.049*veilSweep+.116*silk+.663*dewDrop+.26*grains)*(.316+.74*summer+.57*cc);
   }
  }
  if(hair&&!face&&!eye){
   float gathered=beat(uNow,7.14,9.38,16.99,17.61);
   float hush=beat(uNow,23.01,24.12,26.49,27.61);
   float detail0=speck(O*683.+.137*turn,.172,.79)*uDust;
   float lock0=cloud(O*vec3(31.23,4.62,32.5)+.091*turn+vec3(.019,-.117,.039)*uT);
   float luster=bell(lock0-.501,.046);
   float bend0=bell(O.y-.941,.049);
   float vertex0=sat(.63*edge+.483*ri+.36*luster+.32*silk+.23*spec+.231*vein);
   col*=1.-.21*gathered*(1.-vertex0)*bend0;
   col+=vec3(.51,1.25,1.061)*(gathered+.52*hush)*(.029+.089*luster+.297*edge+.126*ri+.81*detail0+.286*grains)*(.47+.64*bend0+.81*vertex0);
   // 头顶与发根分开受光。眉额上方的深色细股让亮发不和光轮融为一片。
   float hairTop=smoothstep(.909,.964,O.y)*smoothstep(.016,.064,O.z);
   float rootLock=bell(O.y-.947,.019)*smoothstep(.027,.062,O.z);
   float parted=smoothstep(.31,.74,lock0+.14*warp.x);
   float partShadow=bell(O.x-.0012-.075*(O.y-.949),.0061+.0041*parted);
   col*=1.-(.18+.283*parted+.162*partShadow)*max(hairTop,rootLock)*(.61+.32*gathered+.11*uWarm);
   col+=vec3(.153,.921,.654)*luster*.047*hairTop;
   // 逆着日轮的贴发保留暗底和细纹，让上方的实丝能过渡到本色发根。
   float capSheen=bell(O.y-.963,.044)*smoothstep(.017,.078,O.z);
   float furrow=sin(1171.*O.x-413.*O.y+413.*O.z+1.27*sin(O.x*284.+O.y*96.));
   float curlSpec=smoothstep(.241,.968,furrow+.32*lock0)*luster;
   col=mix(col,mix(vec3(.004,.079,.069),vec3(.024,.326,.203),.53*parted+.32*ti+.15*curlSpec),capSheen*(.231+.154*gathered+.172*uWarm));
   col+=vec3(.069,.67,.501)*capSheen*(.078*curlSpec+.33*detail0);
   a*=1.-smoothstep(.372,.683,uBreak)*smoothstep(.751,.839,O.y);
  }
  if(hand){
   float still0=beat(uNow,12.56,14.1,17.12,17.8);
   float muted=beat(uNow,8.57,10.01,12.49,13.92);
   col*=mix(vec3(1.),vec3(.42,.73,.741),.39*still0+.23*muted);
   col+=vec3(.054,.743,.566)*(.041+.09*edge+.059*ri+.016*br)*(still0+muted);
   a=mix(a,.989,still0*.759);
  }
  // 解印前近袖扫过下方视线，绲边仍透青光，衣褶内是冷色阴影。
  if(part>=66&&part<=69){
   float knife=beat(uNow,17.16,17.39,17.82,18.08);
   float blackSea=beat(uNow,29.28,29.89,31.32,32.91);
   float crane=beat(uNow,27.27,28.21,29.19,30.13);
   float nearest=part==66||part==67?1.:.24;
   float burst2=sat(knife*nearest+.713*blackSea+.382*crane);
   float fabric=cloud(O*vec3(1.26,1.81,1.241)+turn*.163+vec3(.011,-.086,.04)*uT);
   float thread=bell(fabric-.459,.024)+.39*bell(fabric-.533,.017);
   float fringe0=sat(.31*ri+.46*edge+.13*thread+.22*vein+.34*silk+.13*br);
   vec3 darkMint=mix(vec3(.0007,.009,.024),vec3(.003,.091,.077),sat(.09+.87*fabric+.27*light));
   darkMint+=vec3(.027,.791,.613)*(.034*thread+.074*ri+.133*edge+.043*silk+.201*grains)*(.29+.73*br+.34*ti);
   col=mix(col,darkMint,burst2*(.919-.29*fringe0));
   col+=vec3(.024,.876,.687)*burst2*(.076*vein+.068*thread+.073*ri+.039*silk)*(.447+.92*br)*(.36+fringe0);
   a=mix(a,.986,.82*burst2);
  }
  // 台前出云。低首经过山口时簪根先亮，发束沿头骨分出窄的青白脊和较宽的暗面。
  // 受光按法相局部坐标追随发旋，不改变首面、相机、骨骼及举头时机。
  if(uTerrace>.5&&uNow<10.19){
   float clearing=beat(uNow,3.1,4.29,7.42,10.19);
   float mistLight=beat(uNow,5.08,6.63,8.14,9.71);
   if(hair){
    float angle0=atan(O.y-.917,O.z-.012);
    float stem=O.x/(.076+.025*sin(angle0+.3));
    float rise0=stem+.034*sin(2.91*angle0+17.63*stem)+.011*sin(2.7*angle0-21.2*stem);
    float lane=rise0*71.+.87*sin(35.*rise0+angle0)+2.31*angle0;
    float type=smoothstep(-.62,.92,.79*sin(lane)+.39*cos(1.73*lane-.73)+.29*sin(3.1*lane));
    float fiber0=threadLine(lane*3.47+.1*sin(lane)+.31*angle0,.26);
    float crest=smoothstep(.913,.977,O.y);
    float ribbon=smoothstep(.02,.86,type)*(.26+.31*fiber0+.51*ti);
    float bright0=sat(.23*edge+.34*ri+.27*fiber0+.68*ribbon+.14*br);
    col*=1.-clearing*crest*(.66-.47*bright0);
    col+=mix(vec3(.013,.91,.544),vec3(.67,1.32,1.146),type)*clearing*crest*(.018+.214*ribbon+.29*fiber0+.19*edge+.673*grains)*(.21+.87*type);
    col+=vec3(.23,1.12,.816)*mistLight*(.079+.13*ri+.19*grains)*(.31+.79*type);
   }else if(face||eye||lip||part==9||part==14){
    float clearBrow=smoothstep(.865,.912,O.y);
    float side0=smoothstep(.021,.04,abs(O.x));
    float flow0=speck(O*689.+.23*turn,.184,.73)*uDust;
    col+=vec3(.171,1.06,.857)*mistLight*(.014+.21*ri+.032*silk+.31*grains+.43*flow0)*(.23+.49*side0+.44*clearBrow);
    col*=1.+mistLight*(.081+.116*clearBrow);
   }else{
    float robes0=smoothstep(.521,.827,O.y);
    float plume=cloud(O*vec3(2.51,4.92,2.73)+vec3(-.07,-.089,.014)*uT);
    float strip=bell(plume-.563,.046);
    float shoulder=(part==23||part==25||gold)?1.:0.;
    col+=mix(vec3(.094,.971,.793),vec3(1.16,.911,.513),shoulder)*mistLight*robes0*(.081+.23*strip+.16*ri+.103*silk+.531*grains)*(.367+.64*br+.29*shoulder);
   }
  }
  if(bank<1.){
   col=mix(teal*(.036+.127*inner+.074*silk),col,.29+.71*bank);
   a*=bank;
  }
  a*=1.-.999*skirt;a*=smoothstep(0.,.22,live);
  gl_FragColor=vec4(max(col,vec3(.0))*uSpirit,clamp(a,0.,1.));
 }
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 #endif
}`
