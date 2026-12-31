export const dissolve={start:45.82,end:48.83,peak:1.39}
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
 return mix(f,.891+.165*(r.y-.903)+.096*(a-.5)+.061*(b-.5),intact);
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
vec3 browField(vec3 rest){
 float x=abs(rest.x)*1000.;
 float peak=924.07+.191*x+.87*bell(x-24.,4.4)-1.29*smoothstep(25.,32.1,x)-.34*(1.-smoothstep(5.,12.,x));
 peak+=.068*sin(2.2*x)+.052*sin(x*4.79);
 float y=rest.y*1000.-peak;
 float sweep=.19+.61*smoothstep(9.,25.,x);
 float fan=sin(7.7*(x-y*sweep)+1.23*sin(3.27*x+.54*y)+1.97*sin(1.67*x+1.78*y)+.71*y);
 fan=.67*fan+.52*sin(13.36*(x-.26*y)-1.68*sin(x+y*2.13))+.19*sin(1.62*x+1.26*y);
 float tail=smoothstep(7.,22.,x)*(1.-smoothstep(29.3,32.4,x));
 float taper=bell(y,.64+.34*bell(x-13.,8.4)+.111*sin(2.7*x))*(.24+.76*tail);
 float strands=bell(y,1.16+.71*bell(x-13.4,7.))*smoothstep(.05,.92,fan);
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
  float wash=O.y+.156*roll+.061*wave+.014*sin(O.x*22.1+.73*uT);
  float returning=smoothstep(43.25,47.28,uNow);
  float gathered=.17*returning;
  float belly=smoothstep(.468,.609,wash-gathered);
  float fall=P.y+.097*roll+.054*wave+.023*sin(O.x*15.7-.44*uT);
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
  // 半开时的光在虹膜和巩膜相接处漫开，随真实睑裂消失，亮心仍在球面内。
  float parted=smoothstep(.073,.42,uOpen)*(1.-smoothstep(.657,.967,uOpen));
  vec3 sea=mix(vec3(.017,.743,.537),vec3(.023,.689,1.04),smoothstep(.41,.84,uEye));
  if(eye||part==9||part==14||part==80){
   float blink=1.-uOpen;
   if(part==80){
    // 眉毫在母版眉峰内走向外缘，眉头不连成一道亮板，眉弓下压入暗面。
    vec3 hairs=browField(O);
    vec3 base=vec3(.006,.121,.087)*(.67+.27*form+.25*br);
    float glint=(.39*hairs.x+.244*hairs.y+.42*grains)*(.53+.82*ti);
    glint*=.64+.34*dots+.36*br;
    col=base+mix(aqua,white,.65)*glint*(.56+.67*hairs.z);
    col+=white*(.092+.47*hairs.y+.125*ti)*(.34+.62*hairs.x)*(.36+.81*hairs.z);
    col*=.837+.305*(1.-uOpen);
    float moteH=mote(O/.00097+vec3(.4,.16,.6),.26)*uDust;
    col+=vec3(.417,1.23,.92)*(.37*hairs.x+.093*hairs.z+.35*grains+.69*moteH)*(.21+.54*ti+.47*hairs.z);
    a=1.;
   }else if(part==9||part==14){
    float wing=smoothstep(.012,.028,abs(O.x));
    float shine=.058+.306*blink+.358*uEye+.079*parted+1.46*grains;
    col=vec3(.012,.072,.081)+vec3(.11,.93,.83)*shine*(.47+ti)*(.69+.84*wing);
    col+=white*(.041+.21*ri+.073*uEye+.245*blink)*(.32+grains+.34*wing);
    col*=1.16+.723*blink+.574*uEye;
    col+=white*pow(sat(.37+.46*ti+.32*grains),4.)*(.44+blink+uEye);
    col*=.641+.48*grains+.31*ti-.26*uOpen;
    a=.996;
   }else if(m==5){
    // 光落在真实眼球上。巩膜比虹膜低两档，眼角保留青色。
    vec2 iris=vec2(abs(O.x)-.01755,O.y-.92104);
    float r=length(iris)/.0081;
    vec3 innerSea=mix(vec3(.002,.035,.041),vec3(.014,.198,.126),sat(.6*form+.23*inner));
    col=innerSea+vec3(.026,.92,.81)*(.043+.108*ri+.131*bell(r,.83)+uEye*(.134+.299*bell(r,.68)))*uOpen;
    col+=sea*(.052+.131*grains)*sq(uEye)*uOpen+aqua*grains*.29*uOpen+sea*parted*(.043+.056*bell(r,.86));
    col*=vec3(.51,.613,.49);
    float ribbon=bell(iris.y+.00142-.156*iris.x,.00156);
    float upper=smoothstep(-.0006,.0027,iris.y-.087*iris.x);
    float lacrimal=(1.-smoothstep(.005,.0095,length(iris)))*(.54+.74*form);
    float wet=sat(.54*light+.487*ti+.27*ri);
    col=col*(.48+.38*ribbon+.53*lacrimal-.29*upper)+vec3(.007,.087,.041)*smoothstep(.55,1.,uOpen);
    col+=mix(aqua,white,.49)*(.097*ribbon+.13*wet+.067*grains+.24*dots)*(.37+lacrimal)*uOpen*(.33+.73*uEye);
    col+=sea*(.24*ribbon+.29*ri+.12*grains)*uOpen*sq(uEye)*(.35+.93*ti);
    float film=bell(iris.y+.00239-.18*iris.x,.00059);
    col*=vec3(.67,.77,.648)*(.56+.36*ribbon+.37*film+.32*wet);
    col+=vec3(.038,.421,.27)*uOpen*(.19+film*(.64+1.21*grains));
    a=1.;
   }else if(m==6){
    vec2 xy=vec2(abs(O.x)-.01755,O.y-.92104);
    float k=length(xy)/.00352;
    float spoke=.58+.42*pow(sin(atan(xy.y,xy.x)*19.+2.*k)*.5+.5,4.);
    float corona=.71*spoke*bell(k-.62,.235)+.50*bell(k-.89,.065);
    vec3 pigment=mix(vec3(.012,.93,.531),vec3(.028,.75,1.),sat(.84*uWarm+.67*uShock));
    float gaze=(.019+.074*form+.123*corona+(.147+.43*corona)*uEye)*smoothstep(.015,.6,uOpen);
    col=pigment*gaze*(1.-.82*bell(k-.965,.083))+.13*white*corona*uEye;
    col+=sea*(.142+.137*bell(k-.69,.32)+.033*spoke)*parted;
    col*=vec3(.29,.64,.68);
    col+=mix(vec3(.012,.91,.37),vec3(.02,.53,1.13),max(uShock,uWarm))*(.064+.27*spoke+.69*bell(k-.778,.101))*sq(uEye)*smoothstep(.12,.58,uOpen);
    float top0=smoothstep(-.00083,.0021,xy.y);
    float curve0=bell(length(xy-vec2(-.00034,.00026))-.00221,.00084);
    float lower0=bell(length(xy-vec2(.0004,.00084))-.00279,.00047);
    vec3 flame=mix(vec3(.037,1.139,.511),vec3(.047,.748,1.74),sat(uWarm+.77*uShock));
    col*=.42+.163*spoke+.27*curve0+.21*(1.-top0);
    col+=flame*(.113+.17*corona+.45*curve0+.67*lower0)*(1.-.81*top0)*uOpen*uEye;
    col+=vec3(.61,1.71,1.16)*(.046+.37*spoke+.41*curve0+.263*grains)*(1.-top0)*uOpen*sq(uEye);
    col*=vec3(.262,.557,.461)*(.461+.37*curve0+.32*lower0+.24*spoke);
    col+=vec3(.014,.11,.06)*(.87+.51*corona)*uOpen;
    a=1.;
   }else if(m==7||m==8){
    vec2 xy=vec2(abs(O.x)-.01755,O.y-.92104);
    float k=length(xy)/.00167;
    float lamp=smoothstep(.16,.86,uOpen)*(.087+sq(uEye)*.65+.49*uEye);
    float core=bell(k,.429);
    col=vec3(.007,.108,.09)*(.37+.67*uOpen)+aqua*(.116+.097*lamp)*uOpen;
    col+=mix(vec3(.24,1.,.68),white,.86*core)*lamp*(core+.052*bell(k-.772,.13));
    col+=sea*(.083+.043*core+.061*lamp)*parted;
    if(m==8)col+=white*(.037+.084*lamp)*uOpen;
    col+=mix(vec3(.138,.958,.458),vec3(.075,1.09,2.08),sat(.31*uWarm+uShock))*smoothstep(.16,.89,uOpen)*sq(uEye)*bell(k,.87);
    col+=white*sq(uEye)*core*.704*uOpen;
    col*=.21+.77*smoothstep(.077,.847,k);
    float glint=bell(length(xy-vec2(-.00049,.00069)),.000412);
    float shade0=smoothstep(-.00094,.00028,xy.y);
    float crescent=bell(length(xy-vec2(-.00028,.000473))-.00162,.00044);
    float sparkle=bell(length(xy-vec2(.00073,.00027)),.000393);
    col*=.14+.293*(1.-shade0);
    col+=vec3(.021,.261,.126)*uOpen*(.32+.83*uEye);
    col+=mix(vec3(.124,1.27,.651),vec3(.116,.981,1.89),sat(.78*uWarm+uShock))*(.68*crescent+.883*(1.-shade0))*sq(uEye)*uOpen;
    col+=vec3(1.,2.7,2.23)*(.41*glint+.72*bell(length(xy-vec2(.00041,-.000961)),.00055)+.49*sparkle+.16*crescent)*sq(uEye)*uOpen;
    col*=vec3(.461,.712,.579)*(.631+.61*crescent+.69*sparkle);
    col+=vec3(.007,.217,.079)*lamp;
    a=1.;
   }else {col=teal*.213*inner+aqua*(.213+.263*uEye)*uOpen+white*grains*.394;a=1.;}
  }else if(lip){
   // 上下齿、口内和唇内各自保留颜色，腔底接颈根传来的弱青光。
   float recess=smoothstep(.03,.068,O.z);
   col=vec3(.008,.032,.041)*(.76+.43*form)+vec3(.043,.189,.137)*(.29+.27*recess+.14*br+.11*through);
   if(m==40)col+=vec3(.18,.28,.21)*(.29+.38*form)*smoothstep(.021,.69,y);
   if(m==24)col+=aqua*(.024+.084*ri+.062*grains);
   a=.997;
  }else if(face){
   vec2 xy=vec2(abs(O.x),O.y);
   float mask=smoothstep(.027,.054,O.z);
   vec2 win=xy-vec2(.0179,.9201);
   float pad=exp(-norm2(win/vec2(.0112,.0056)))*mask;
   float corner=exp(-norm2((win-vec2(.0117,.0017))/vec2(.0082,.0046)))*mask;
   float cheek=exp(-norm2((xy-vec2(.022,.902))/vec2(.014,.014)))*mask;
   float brow=bell(xy.y-.933,.009)*mask;
   float bridge=exp(-norm2((xy-vec2(0.,.903))/vec2(.009,.015)))*mask;
   float temples=smoothstep(.025,.045,xy.x)*mask;
   float edgeLip=exp(-norm2((xy-vec2(.003,.88232))/vec2(.011,.0016)))*mask;
   float softLip=exp(-norm2((xy-vec2(.003,.882))/vec2(.014,.005)))*mask;
   float chin=exp(-norm2((xy-vec2(.0,.867))/vec2(.016,.011)))*mask;
   float top=smoothstep(.946,.981,O.y);
   // 额颧留深浅，鼻翼内藏并用薄光勾出折面，浮尘贴着颊与颏外沿。
   float root=mask*bell(xy.y-.9257,.0067)*bell(xy.x-.0165,.0137);
   float crown=mask*bell(xy.y-.94,.015)*bell(xy.x-.006,.024);
   float ridge=mask*bell(xy.y-.906,.021)*bell(xy.x-.0015,.0078);
   float ala=bell(xy.y-.899,.0052)*bell(xy.x-.0056,.0045)*mask;
   float under=bell(xy.y-.87,.012)*mask;
   float inlet=smoothstep(.016,.041,xy.x)*smoothstep(.865,.935,xy.y);
   float exitSide=sat(.51*temples+.35*inlet+.42*top+.41*side);
   float thickSkin=cloud((.24*deep+.76*O)*vec3(3.72,1.65,2.44)+drift*.37+turn*.063);
   float depth=sat(.21+.57*thickSkin+.32*ember+.18*ti);
   float contour=sat(.19+.77*sqrt(max(y,.001))+.19*form);
   float presence=.52+.44*depth+.28*br+.19*form;
   vec3 cool=vec3(.023,.562,.383);
   vec3 glaze=mix(vec3(.027,.85,.63),vec3(.024,.59,.89),uWarm);
   vec3 shade=mix(vec3(.004,.026,.041),vec3(.016,.188,.119),contour*presence);
   col=shade*(.79+.31*form+.14*thickSkin)*vec3(.78,.81,.94);
   // 唇下、鼻尖和眉心是三块独立的暗区，细光只在折角内走。
   float sink=sat(.36*root+.21*crown+.42*ridge+.12*under+.32*softLip+.21*chin);
   vec3 deepColor=vec3(.007,.018,.031)+vec3(.007,.011,.019)*thickSkin;
   col=mix(col,deepColor,sink);
   col+=glaze*(.017+.019*form+.013*spec+.019*skinshine)*(.16+.87*depth)*(1.-.68*sink);
   col+=glaze*(.058*cheek+.047*temples+.025*inlet+.12*top)*(.32+.81*ember);
   col+=mix(glaze,white,.085)*(.061*light+.072*ri+.018*fres+.026*edge)*(.51+thickSkin);
   float lipArc=bell(xy.y-.88225+.00048*bell(xy.x-.0052,.0028),.00062)*bell(xy.x-.002,.011)*mask;
   col+=mix(aqua,white,.47)*(.034*softLip+.033*edgeLip+.143*lipArc)*(.31+ti+.94*grains);
   col+=white*(.047*ala+.036*edgeLip+.036*chin)*(.29+ri+br*.31);
   col+=glaze*(.055*ala+.016*ridge)*(.28+.51*spec+.26*fres);
   float ear=smoothstep(.029,.043,xy.x)*(1.-smoothstep(.018,.052,O.z))*smoothstep(.843,.889,O.y);
   float helix=smoothstep(.017,.249,y)*sat(.034+.81*form+.25*ri);
   vec3 recess=mix(vec3(.006,.038,.047),vec3(.024,.244,.144),helix)*(.52+.55*depth)+glaze*(.023+.14*ri);
   col=mix(col,recess,ear*.88);
   // 上下睑合拢时保留细亮的睑线，外眦的光不随瞳熄灭。
   float upper=bell(xy.y-.91937+.00089*bell(xy.x-.017,.008),.00071)*mask*smoothstep(.008,.013,xy.x)*(1.-smoothstep(.026,.032,xy.x));
   float outer=smoothstep(.014,.036,xy.x)*bell(xy.y-.923,.0097)*mask;
   float emission=.12+.4*sqrt(max(0.,uEye))+.38*uEye;
   float accent=bell(xy.y-.9208,.00281)*mask*bell(xy.x-.019,.0113);
   float lid=bell(xy.y-.9203,.0038)*mask*bell(xy.x-.017,.013);
   col+=glaze*(pad*(.099+.155*emission)+.147*accent*(.31+uOpen)*emission);
   col+=vec3(.076,.566,1.)*accent*(.233*bell(uNow-18.195,.089)+.081*bell(uNow-24.62,.313))*(.49+uOpen);
   col+=white*(.134+.712*grains)*upper*(1.-uOpen);
   col+=aqua*upper*(.086+.44*bell(uNow-16.38,2.18))*(1.-uOpen);
   col+=mix(vec3(.092,.84,1.),aqua,.44)*(.098*outer+.229*corner)*(.38+.59*emission);
   col+=white*(.046*corner+.011*lid+.002*outer)*(.23+.81*emission);
   float shadow=sat(.28*root+.24*crown+.21*bridge+.31*chin);
   col*=1.-.21*shadow;
   // 颗粒由真实深点和表面共同供给，细星聚在额、鬓、唇缘。中央保留透色。
   float gleam=sat(.146+.31*smoothstep(.43,.64,thickSkin)+.54*crown+.38*inlet+.57*top+.34*chin+.63*upper+.71*ala+.51*edgeLip+.47*corner);
   float flakes=grains*gleam*(.37+.27*ti)+.15*dots;
   col+=mix(glaze,white,.72)*flakes*(.49+.67*gleam+.68*exitSide);
   col+=vec3(.052,.119,.082)*(.13+.21*thickSkin+.092*br)*(.21+.57*cheek+.48*chin+.56*temples+.39*ridge);
   col+=white*(.19*ala+.29*softLip+.47*corner+.27*chin+.28*pad+.53*inlet)*grains;
   col+=mix(glaze,white,.72)*(.068*lipArc+.062*ala+.104*cheek)*(.23+.34*ti);
   col+=mix(glaze,white,.34)*(.039+.21*flakes)*(.36+depth)*exitSide;
   col+=mix(aqua,white,.14)*(.021+.108*ri+.14*grains)*(.47+inlet)*(.14+.73*light)*uLamp;
   col+=mix(glaze,white,.58)*(.13+.16*light+.21*flakes)*smoothstep(.028,.049,xy.x)*mask*(.37+.79*depth);
   col*=mix(vec3(1.),vec3(.45,.79,1.17),.91*uWarm);
   // 平滑经过颏底，颈筋和颈根不依赖三角形分区的硬切口。
   float collar=1.-smoothstep(.825,.871,O.y);
   float cord=bell(xy.x-.013,.0053)*smoothstep(.79,.859,O.y);
   vec3 neckLight=vec3(.011,.094,.087)*presence+glaze*(.012+.074*light+.129*fres+.045*cord+.051*thickSkin);
   neckLight+=sun*back*(.068+.147*ri)+white*(.014+.052*through+.21*flakes);
   // 鼻弓、眶下和颏底有更长的吸收光程。内层来自后方，不把脸的中央压成单色。
   vec3 layer=(.56*O+.44*deep)*vec3(8.3,6.3,9.1)+turn*.198+drift*.32;
   float seethe=cloud(layer);
   float purl=cloud(layer*1.76+turn*.251+.152*warp);
   float gauze=smoothstep(.33,.678,.43*seethe+.39*purl+.19*ti);
   float bevel=sat(.32*sqrt(max(.0,y))+.38*form+.31*light+.21*spec);
   float cupid=bell(xy.y-.89,.0049)*bell(xy.x,.0064)*mask;
   float mandible=bell(xy.y-.861,.0057)*mask;
   float glabella=bell(xy.x,.0089)*bell(xy.y-.928,.0135)*mask;
   float browbone=bell(xy.y-.929-.002*bell(xy.x-.023,.008),.0046)*bell(xy.x-.021,.0122)*mask;
   float hollows=sat(.674*bridge+.222*root+.29*chin+.36*cupid+.28*softLip+.091*mandible+.27*glabella+.16*crown);
   float malar=bell(xy.y-.910,.0108)*bell(xy.x-.022,.0086)*mask;
   float trans=exp(-1.17*hollows)*(.59+.29*gauze+.234*bevel);
   vec3 luster=mix(vec3(.081,.935,.629),vec3(.068,.829,.85),.71*uWarm);
   col*=trans*(1.-.111*mask);
   col+=vec3(.015,.019,.024)*hollows*(.66+.37*gauze);
   col+=luster*(.052*malar+.046*browbone+.049*mandible+.019*chin)*(.21+.72*gauze+.54*bevel);
   col+=luster*(.047*spec+.089*fres+.243*edge)*(.22+.79*gauze+.92*ti)*(.23+.73*exitSide);
   col+=vec3(.018,.493,.296)*sat(.43+.42*gauze+.34*light)*(.053*exitSide+.11*top);
   float nave=bell(xy.y-.8938,.0075)*bell(xy.x-.0049,.0029)*mask;
   float facet=bell(xy.y-.9004,.0071)*bell(xy.x-.0075,.0014)*mask;
   float rimLip=bell(xy.y-.88266+.00038*bell(xy.x,.002),.00121)*bell(xy.x-.0039,.0086)*mask;
   col+=mix(white,luster,.55)*(.105*facet+.097*rimLip+.041*ala+.124*lipArc)*(.15+.52*fres+.37*bevel+.31*gauze);
   col+=white*(.383*facet+.38*ala+.32*nave+.78*rimLip+.259*chin+.36*temples+.32*upper)*grains;
   // 光被睑遮挡后，主要来自睫根、外眦和睑线。起睑时先见青光，再露出瞳心。
   float recon=bell(uNow-23.476,.64);
   float flint=bell(uNow-18.213,.105);
   float findEye=bell(uNow-25.55,.461);
   float lidBed=.078+.11*(1.-uOpen)+.158*recon+.218*flint+.149*findEye+.061*parted;
   col+=mix(aqua,white,.4)*(.126*corner+.029*accent+.32*upper*(1.-uOpen))*(.77+.47*ti+1.19*grains);
   col+=mix(vec3(.031,.71,.449),vec3(.013,.489,.959),flint)*lidBed*(.56*pad+.78*accent)*(.27+.41*ti+.27*gauze);
   col+=sea*parted*(.034*accent+.028*corner)*(.49+.37*ti);
   float halo=smoothstep(.028,.046,xy.x)*mask*(.271+.73*exitSide);
   col+=mix(luster,white,.47)*halo*(.058+.217*ri+.092*light+.029*side+1.03*grains)*(.32+.81*gauze);
   col+=white*edge*(.059+.086*gauze+.16*br)+mix(aqua,white,.441)*(.017+.057*gauze)*top;
   float tendon=sq(bell(xy.x-.012,.005))*(.59+.47*gauze);
   neckLight*=.29+.48*seethe+.131*ti;
   neckLight+=luster*(.096*tendon+.082*light+.18*fres+.068*gauze)*(.29+.48*form+.26*bevel);
   neckLight+=white*(.074*edge+.147*grains+.026*vein)*(.32+gauze);
   vec3 turquoise=mix(vec3(.063,.83,.559),vec3(.043,.769,.827),.78*uWarm);
   float burstBack=bell(uNow-18.24,.16)+.52*bell(uNow-20.85,1.73);
   float watchH=smoothstep(.62,.93,uWarm);
   float glowFromEdge=sat(.81*side+.27*light+.23*inlet+.38*temples);
   float passing=smoothstep(.318,.731,.69*gauze+.58*ti+.21*br);
   col+=turquoise*(.091+.145*bevel+.094*passing)*burstBack*(.1+.52*glowFromEdge+.28*cheek+.26*under);
   col+=mix(turquoise,white,.64)*(.038*edge+.046*inlet+.143*temples+.014*malar+.042*mandible)*(.16+.45*bevel+.64*passing)*smoothstep(.019,.034,xy.x)*(.57+.38*light+.43*uEye);
   col+=turquoise*watchH*(.021+.061*light+.097*glowFromEdge+.04*edge+.019*spec)*(.31+.63*passing+.31*bevel);
   float frost=sat(.25*cheek+.53*crown+.59*inlet+.66*corner+.19*mandible+.54*chin+.29*root+.32*ala);
   col+=mix(turquoise,white,.89)*frost*grains*(.253+.39*ti+.29*br);
   float band=smoothstep(.893,.945,xy.y)*smoothstep(.013,.062,O.z);
   float roots=bell(xy.y-(.9477+.0043*bell(xy.x-.016,.012)-.0081*smoothstep(.017,.042,xy.x)),.0039);
   col+=turquoise*band*roots*(.024+.089*grains+.031*bevel+.128*inlet);
   neckLight+=turquoise*(.043+.11*ri+.17*cord)*(.34+.46*passing+.21*burstBack);
   // 光从耳根、颧骨和下颏进入，中央留出鼻唇的阴面。
   float seal=smoothstep(12.18,14.24,uNow)*(1.-smoothstep(17.41,18.23,uNow));
   float turned=smoothstep(26.39,28.12,uNow)*(1.-smoothstep(31.28,34.32,uNow));
   float dawn=bell(uNow-18.23,.216);
   float edgeIn=smoothstep(.023,.041,xy.x)*mask;
   float gate=sat(.15+.91*edgeIn+.32*light+.37*side+.22*bevel);
   float lowerFace=sat(.42*under+.41*mandible+.44*edgeIn+.69*chin);
   float well=sat(.47*crown+.75*root+.57*glabella+.87*ridge+.41*chin+.26*cupid+.27*softLip);
   float faceLight=bell(uNow-25.93,2.65);
   float irisCharge=sq(uEye)*smoothstep(.17,.94,uOpen);
   vec3 moon=vec3(.073,1.14,.74);
   vec3 silver=vec3(.67,1.31,1.07);
   // 先给半透明的面内留出阴影，再把另一侧的透光送到皮下。
   col*=mix(vec3(.71,.78,.765),vec3(.29,.328,.34),sat(1.17*seal+.33*turned));
   col*=1.-.348*well;
   col*=mix(vec3(1.),vec3(.854,1.23,.84),watchH);
   float refraction=cloud(O*vec3(2.4,3.7,3.3)+.27*warp+drift*.47);
   float scatter0=bell(xy.x-.031,.0086)*mask;
   float veil=sat(.13+.57*refraction+.33*gauze+.21*ti);
   vec3 innerGreen=mix(vec3(.018,.604,.264),vec3(.087,.614,.58),.27*watchH);
   col+=innerGreen*(.048+.171*scatter0+.023*malar+.061*inlet)*(.23+.87*veil)*(.33+.7*faceLight+.08*turned+.69*dawn+.18*seal)*(1.-.61*well);
   col+=silver*(.008+.26*sq(ri)+.043*edgeIn+.029*light)*(.13+.76*veil)*(.39+gate+.58*seal+.6*dawn);
   col+=moon*(1.-.74*well)*(.27*dawn+.034*seal+.037*faceLight+.062*turned)*(.29+.75*veil)*sat(.73*exitSide+.6*lowerFace+.14*cheek);
   // 眼窝的散射只由眼球与睑面提供。光晕沿皮肤扩散，映在侧转时的颧骨上。
   float browcut=bell(xy.y-(.924+.18*xy.x),.0022)*bell(xy.x-.021,.0115)*mask;
   float gorge=bell(xy.y-.920,.0046)*bell(xy.x-.017,.0107)*mask;
   vec3 eyeCol=mix(vec3(.009,1.21,.67),vec3(.061,.656,1.53),sat(.43*watchH+.66*dawn+.21*turned));
   col+=eyeCol*(.21*pad+.18*accent+.069*outer+.17*corner+.091*gorge)*(.067+.372*irisCharge)*(.43+veil);
   col+=silver*(.081*browcut+.317*corner+.39*upper)*(1.-.76*uOpen)*(.24+.65*ti+1.53*grains);
   // 发际、鼻翼、唇锋都随网格弯折，额心的小星在深处慢动。
   float alaTip=bell(xy.x-.0063,.0048)*bell(xy.y-.8996,.0044)*mask;
   float lowerLip=bell(xy.y-.8814+.00067*smoothstep(.003,.013,xy.x),.00059)*mask*(1.-smoothstep(.009,.014,xy.x));
   float small=bell(xy.x-.0096,.0014)*bell(xy.y-.899,.0052)*mask;
   float grainA=mote(O/.00133+vec3(.83,.16,.54)+.22*turn,.151)*uDust;
   float patches=.37+.93*smoothstep(.33,.744,.43*seethe+.44*thickSkin+.22*ti);
   float plume=grains*.82+grainA*(1.08+.55*seal);
   float residual=plume*patches*(.22+.71*inlet+.23*cheek+.49*chin+.57*alaTip+.33*crown+.51*softLip+.23*browbone+.63*pad);
   col+=mix(moon,silver,.64)*residual*(.44+.802*seal+.25*faceLight+.32*turned+.13*watchH);
   col+=silver*(.131*lowerLip+.166*small+.027*alaTip+.092*edgeLip+.043*lipArc)*(.37+ti+.56*plume);
   col+=vec3(.023,.183,.129)*seal*bell(xy.y-.873,.027)*(.29+veil);
   col*=1.-.23*seal*bell(xy.y-.935,.018)*mask;
   float jawlight=bell(xy.y-.864,.014)*mask;
   neckLight*=vec3(.69,.83,.77);
   neckLight+=moon*(.024+.084*tendon+.039*light)*(.35+veil)+silver*.4*residual;
   col+=moon*(.093*jawlight+.17*cheek+.07*inlet)*sat(dawn+.27*watchH)*(.34+veil);
   // 光停在真实的鼻翼、眉骨和上下唇交界，嘴角仍保持原有明暗。
   float valley=bell(xy.x,.009)*bell(xy.y-.906,.027)*mask;
   float crease=bell(xy.y-.8838-.00085*bell(xy.x-.0052,.0033),.00086)*bell(xy.x-.005,.0104)*mask;
   float hush=bell(xy.y-.883,.00371)*bell(xy.x,.017)*mask;
   float lipBeam=mote(O/.000997+turn*.01,.232)*uDust;
   float skinLight=smoothstep(.06,.85,veil+.33*bevel);
   col*=1.-.034*valley-.27*hush-.31*crease;
   col+=moon*(.021*valley+.031*chin+.033*crown)*(.22+.62*skinLight);
   col+=silver*hush*(.38*lipBeam+.019*rimLip+.093*lowerLip)*(.26+1.07*ti);
   col+=mix(moon,silver,.367)*(.059*alaTip+.071*lipArc+.061*small)*(.11+.79*skinLight+1.87*grains);
   col+=moon*(.044*cheek+.06*root+.052*inlet+.025*browbone)*(.28+.8*br+.39*ti);
   col+=vec3(.074,.822,.535)*(.011+.061*rimLip+.061*mandible+.068*upper)*(.14+.24*faceLight+.62*turned+.481*dawn);
   col*=1.-.25*seal*(1.-.47*well);
   // 实面上的微光，最清楚的一线落在鼻翼、睑缘和唇峰。颗粒随面控与转头走。
   float fwd=sat(.17+.91*front);
   float hold=sat(1.12*faceLight+.88*seal+.51*turned+.62*dawn);
   float mouth=bell(xy.y-.882,.0033)*mask*(1.-smoothstep(.011,.021,xy.x));
   float curve0=xy.y-.88259+.00081*sq(xy.x/.015)-.00031*bell(xy.x-.0059,.0029);
   float upper0=bell(curve0,.000447)*mask*(1.-smoothstep(.0079,.0147,xy.x));
   float lipFleck=mote(O/.0012+vec3(.13,.01,.08),.238)*uDust;
   float cutoff=1.-smoothstep(.006,.0174,xy.x);
   col*=1.-.77*mouth*(1.-.49*upper0);
   col+=silver*upper0*(.051+.22*lipFleck+.016*br)*(.51+.47*cutoff+.19*ti);
   col+=moon*(.015*mouth+.041*upper0)*(.17+ti);
   // 暗鼻孔夹在鼻翼和软骨间。光顺真实外沿掠过去，侧面仍读得到鼻梁。
   float nostril=bell(xy.x-.0057,.0029)*bell(xy.y-.8952-.21*(xy.x-.0043),.00117)*mask;
   float bridge0=bell(xy.x-.00564,.00236)*bell(xy.y-.912,.0084)*mask;
   float alar=length((xy-vec2(.0067,.8981))*vec2(1.,.84));
   float noseArc=bell(alar-.00364,.00049)*mask*(1.-smoothstep(.896,.9008,xy.y))*smoothstep(.0044,.0076,xy.x);
   float underArc=bell(xy.y-.8931-.00079*bell(xy.x-.0038,.0026),.00059)*mask*bell(xy.x,.0062);
   float frontA=smoothstep(.069,.086,O.z);
   col*=1.-.756*nostril-.527*small-.21*alaTip-.129*valley;
   col+=mix(moon,silver,.49)*(.161*noseArc+.041*underArc+.021*bridge0)*(.47+ti+1.74*grains)*(.32+.67*hold);
   col+=moon*(.021*bridge0+.016*valley*frontA+.012*chin)*veil;
   // 接近原片的薄翡翠：有变化的暗心，发际、耳后、眉尾和颊骨附近从里往外透。
   float pit=sat(.146*crown+.407*crease+.26*glabella+.279*bridge+.28*chin+.16*softLip+.26*mandible);
   float gleam0=sat(.42*light+.92*sq(exitSide)+.67*sq(ri)+.37*bevel+.24*inlet);
   float scatter1=bell(xy.x-.037,.0062)*mask;
   float disperse=bell(xy.x-.033,.0133)*bell(xy.y-.917,.029)*mask;
   float clouds=cloud(vec3(O.x*6.7,O.y*13.,O.z*4.)+warp*.13+drift*.14);
   float cell=smoothstep(.25,.66,.42*seethe+.52*clouds+.16*ti);
   vec3 darkSea=mix(vec3(.002,.026,.024),vec3(.012,.063,.052),.43*cell+.44*veil);
   col=mix(col,darkSea,sat(.67*cheek+.28*crown+.41*mandible+.36*chin+.16*bridge+.29*scatter0)*(.67+.32*hold));
   col*=mix(vec3(1.),vec3(.633,1.17,.894),sat(.67*faceLight+.37*seal+.31*watchH));
   col+=mix(vec3(.093,.792,.374),silver,.046+.13*gleam0)*hold*(.029*clouds+.084*cell+.032*glabella+.031*scatter0+.064*sq(gleam0))*(1.-pit)*(.26+.62*watchH+.33*seal+.57*faceLight);
   col+=mix(moon,silver,.18+.47*gleam0)*hold*(.174*scatter1+.091*disperse+.053*edge+.071*gorge+.044*cheek)*(.21+.92*cell);
   col+=silver*(.104*scatter1+.091*disperse)*(.17+.61*gleam0+.53*seal+.57*faceLight)*(.21+.77*br+.31*clouds);
   float burn=mote(O/.00166+vec3(1.7,.362,-.53)+.019*turn,.138)*uDust;
   float gleam2=mote(O/.000773+vec3(.112,.72,.337),.201)*uDust;
   float fire=(1.127*burn+.291*gleam2)*(.11+1.27*sq(cell)+.43*sq(veil));
   float catchlight=.124+.34*pad+.215*cheek+.51*corner+.444*noseArc+.36*upper0+.31*alaTip+.21*scatter1+.076*mandible+.085*glabella+.15*scatter0;
   col+=silver*fire*catchlight*(.19+.91*hold+.14*uWarm)*(.46+.45*gleam0+.32*faceLight+.11*seal);
   float eyelight=bell(xy.y-.9187+.0012*bell(xy.x-.0179,.0084)-.21*(xy.x-.0161),.001)*mask*bell(xy.x-.019,.0091);
   float socket=bell(xy.y-.9247,.00234)*bell(xy.x-.018,.0101)*mask;
   col*=1.-.46*socket-.23*glabella;
   col+=mix(moon,silver,.64)*(.13+.79*(1.-uOpen)+2.71*burn)*eyelight*(.46+.78*ti+.31*dawn+.27*seal);
   col+=eyeCol*(.097*pad+.083*corner+.039*upper)*uEye*(.627+.43*faceLight+.72*turned+.388*watchH);
   float speed0=smoothstep(17.56,18.13,uNow)*(1.-smoothstep(18.31,18.99,uNow));
   float quiet=smoothstep(13.02,14.19,uNow)*(1.-smoothstep(17.06,17.81,uNow));
   col*=1.-.29*speed0*crown-.19*quiet*valley-.24*quiet*chin;
   col+=vec3(.038,.841,.477)*(speed0+.43*quiet)*(.079+.054*cell+.078*gleam0)*(.14+.96*lowerFace);
   col+=silver*(.021*pit+.011*cheek+.019*inlet)*(.18+.93*faceLight);
   float bowed=smoothstep(5.63,8.19,uNow)*(1.-smoothstep(13.18,14.41,uNow));
   col+=moon*bowed*(.053+.17*gleam0+.33*fire+.23*ri+.189*eyelight);
   float sense=bell(xy.x-.0202,.0097)*bell(xy.y-.9207-.181*(xy.x-.0188),.0043)*mask;
   float point0=bell(xy.x-.00981,.00164)*bell(xy.y-.8983,.0038)*mask;
   float cheek0=bell(xy.x-.027,.0097)*bell(xy.y-.908,.0096)*mask;
   float underlight=bell(xy.y-.9148-.19*(xy.x-.021),.00125)*bell(xy.x-.0217,.0084)*mask;
   float eyesky=sq(uEye)*uOpen;
   float lock0=smoothstep(22.79,23.851,uNow)*(1.-smoothstep(26.92,27.89,uNow));
   float warm0=smoothstep(32.9,35.08,uNow)*(1.-smoothstep(42.1,43.67,uNow));
   float jaw0=bell(xy.y-.868,.008)*bell(xy.x,.0187)*mask;
   float facefield=sat(.55*seal+.23*turned+.78*lock0);
   float contours=sat(.38*pit+.33*jaw0+.24*chin+.27*cheek0+.32*mandible+.23*browbone+.29*crown+.47*valley);
   float fade0=sat(.24*facefield+.23*warm0+.11*bowed);
   col*=1.-fade0-.26*contours-.257*sat(sense+.84*cheek0+.52*pad);
   float lowLight=bell(xy.x-.0184,.0122)*bell(xy.y-.91514-.206*(xy.x-.018),.000987)*mask;
   float eyeRim=bell(xy.x-.0193,.0107)*bell(xy.y-.92232-.167*(xy.x-.018),.000884)*mask;
   col+=vec3(.18,1.27,.826)*(lowLight+.86*eyeRim)*(.073+.44*burn+.46*grains)*uOpen*(.16+.91*uEye);
   col+=mix(moon,silver,.477)*(.03+.76*burn+.17*grains)*(.49*underArc+.49*noseArc+.66*point0+.21*lipArc+.21*crease)*(.29+.79*lock0);
   col*=mix(vec3(1.),vec3(.69,1.11,.91),.63*facefield+.41*warm0);
   col+=moon*(.213*point0+.089*underArc+.071*softLip+.037*edgeLip)*(.13+.76*ti+3.39*burn);
   col+=silver*(.011*alar+.126*noseArc+.087*upper0+.121*point0)*(.32+1.13*ti+.81*grainA);
   col+=mix(moon,silver,.43)*(.111*sense+.163*underlight+.141*corner+.087*upper)*(1.26+.33*cell+.163*fire)*(.19+.47*eyesky+.35*(1.-uOpen));
   col+=mix(moon,silver,.277)*(.22*exitSide+.173*scatter1+.13*light+.29*sq(ri))*facefield*(.41+clouds+.13*fire);
   col+=vec3(.27,1.13,.843)*(.051*edge+.19*ri+.137*scatter1+.193*disperse)*(.56+.72*cell)*warm0;
   col+=vec3(.147,1.03,.776)*(.031+.13*ri+.027*cheek+.04*gorge)*(.63+.84*veil)*speed0;
   // 星光沿睑裂与唇峰聚成窄弧。细散斑随皮肤的法线与内部涡流变亮。
   float archA=xy.x-.01815;
   float canthus=bell(archA,.011)*mask*smoothstep(.0067,.0103,xy.x);
   float lidUp=bell(xy.y-.92298-.137*archA+21.1*archA*archA,.00076)*canthus;
   float lidDown=bell(xy.y-.91747-.143*archA-23.1*archA*archA,.00076)*canthus;
   float glisten=lidUp+.94*lidDown+.43*underlight+.17*pad;
   float wet0=sat(.71*disperse+.262*seal+.57*lock0+.21*turned);
   float moth=mote(O/.001173+vec3(.021,.063,.097)+.11*turn,.241)*uDust;
   float crumb=mote(O/.00076+.43*warp+.067*turn,.219)*uDust;
   float flake0=.59*burn+.53*moth+.64*crumb+.24*grains;
   float trace0=bell(xy.y-.88176+.32*max(0.,xy.x-.0076)-.00039*bell(xy.x-.004,.00261),.00076)*bell(xy.x-.0026,.00914)*mask;
   float shadow0=bell(xy.y-.878,.0043)*bell(xy.x,.0117)*mask;
   float lowerRim=bell(xy.y-.8776+.076*xy.x,.0012)*bell(xy.x,.0074)*mask;
   float hill=bell(xy.y-.89,.0039)*bell(xy.x-.006,.0054)*mask;
   float temple=bell(xy.x-.029,.0061)*bell(xy.y-.941,.0413)*mask;
   float vapor=cloud(O*vec3(19.6,10.11,21.67)+vec3(.03,-.044,.017)*uT+.046*warp);
   float curl1=smoothstep(.39,.62,.39*veil+.54*vapor+.136*cell);
   vec3 jade0=mix(vec3(.032,.931,.418),vec3(.097,.814,.73),sat(.84*uShock+.79*uWarm));
   float eyelids=sat(.61*pad+.68*sense+.51*underlight+.267*cheek0+.32*corner);
   col*=1.-.33*eyelids*uOpen-.087*jaw0-.17*shadow0;
   col*=.826+.141*curl1+.143*vapor-.187*sat(.67*pit+.36*hill+.49*valley);
   col+=mix(vec3(.009,.093,.079),vec3(.057,.219,.128),vapor)*(.041+.399*hill+.163*lowerRim+.13*cheek+.09*chin+.134*glabella+.194*temple)*(.41+.84*wet0);
   col+=jade0*(.033+.167*grainA+.047*clouds)*(.27*scatter0+.164*cheek+.21*temple+.218*lowerRim)*(.19+.91*curl1);
   col+=mix(jade0,silver,.136+.49*curl1)*(1.07*noseArc+.87*underArc+.82*point0+.63*upper0+1.13*trace0+.51*ala+.29*corner+.77*lidUp+.32*lidDown)*(.009+1.43*flake0)*(.39+wet0+.21*bowed);
   col+=mix(jade0,silver,.22+.471*uOpen)*(.062+.409*flake0+.19*grains+.1*curl1)*glisten*(.48+.67*uOpen)*(.43+.732*lock0+.731*seal+.32*uWarm);
   col+=mix(jade0,silver,.38)*(.67*hill+.392*mouth+.28*jaw0+.226*cheek+.219*upper+.64*temple)*(.03+.371*flake0)*(.63+.52*wet0);
   float skullLight=sat(.72*exitSide+.58*temple+.33*scatter1+.27*edge+.48*sq(ri));
   col+=vec3(.321,1.031,.901)*skullLight*(.067+.31*cell+.57*fire+.117*through)*sat(.63*seal+.83*lock0+.47*warm0);
   col*=1.-.081*lock0*mask;
   float inkGate=sat(.39*seal+.53*lock0+.58*warm0+.24*dawn+.34*bowed);
   float depth0=sat(.64*well+.33*pit+.36*shadow0+.47*chin+.38*browbone+.33*valley);
   vec3 shade0=mix(vec3(.003,.013,.021),vec3(.011,.036,.026),sat(.34+vapor-.41*depth0));
   float amber=smoothstep(.45,.91,uWarm);
   col=mix(col,shade0,(.28+.36*depth0+.14*amber)*inkGate);
   col*=mix(vec3(1.),vec3(.693,.893,1.124),amber);
   col+=mix(jade0,silver,.39)*(.09*upper0+.11*noseArc+.052*ala+.104*trace0+.167*underArc+.155*lidDown+.11*corner)*(.18+.62*curl1+.96*flake0);
   col+=mix(jade0,silver,.24)*(flake0+.27*grains)*(.068+.37*gleam0+.041*cheek+.13*hill+.22*temple)*(1.21-.57*amber);
   col+=vec3(.57,.964,.78)*(.043*trace0+.047*rimLip+.061*upper+.057*ala)*(.27+.43*cell+.32*ti);
   float trough=bell(xy.y-.925-.0061*sat((xy.x-.009)/.019),.0023)*bell(xy.x-.019,.014)*mask;
   float middle=bell(xy.x-.02,.0107)*bell(xy.y-.905,.011)*mask;
   float k0=sat(lock0+.87*seal+.65*dawn);
   float root0=bell(xy.x-.003,.009)*bell(xy.y-.905,.022)*mask;
   col*=1.-.53*trough-.266*middle-.22*root0;
   col+=vec3(.018,.347,.132)*sat(.31*temple+.112*cheek+.136*corner+.151*upper+.19*lowerRim)*(.14+.37*vapor+.21*curl1)*k0;
   col+=mix(vec3(.163,.944,.537),silver,.311)*k0*(.341*pad+.42*corner+.37*temple+.13*middle+.13*upper+.523*lidDown)*(.071+.486*flake0+.246*grains);
   col+=mix(vec3(.173,.78,.74),silver,.271)*amber*(.033+.24*flake0)*(.14+cheek+.69*temple+.17*chin+1.1*underArc+.39*jaw0);
   col=mix(col,neckLight,collar);
   a=.999-.091*collar-(.092-.064*amber)*sq(smoothstep(.37,1.,exitSide))-.009*scatter0;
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
   float maskGold=sat(.37+.79*metal+.13*br);
   col*=mix(vec3(1.),vec3(.88,.838,.51),maskGold);
   col+=vec3(.344,.272,.046)*maskGold*(.21+.64*light+.26*grains);
   col*=1.-.206*sat(uWarm+.287*bell(uNow-16.,2.7));
  }
  if(part==24||part==26){
   col*=mix(vec3(.569,.783,.536),vec3(.931,.741,.843),sat(.12+.43*br+.23*spec));
   col+=mix(vec3(.048,.913,.384),white,.28)*(.114*ri+.31*grains+.197*spec+.067*light);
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
  // 浪头沿袖腹透出，在面部和心口留下冷色剪影。
  float tide=smoothstep(18.192,18.711,uNow)*(1.-smoothstep(22.97,23.52,uNow));
  a=mix(a,(face||hair||eye||lip?.72:.61)*sat(.42+1.46*a),.41*tide);
  col*=1.-tide*.13;
  float away=smoothstep(42.61,44.31,uNow)*(1.-smoothstep(47.16,48.23,uNow));
  float awaken=smoothstep(17.8,18.13,uNow)*(1.-smoothstep(18.49,19.67,uNow));
  float trimGate=gold||uPart>69.5?1.:0.;
  col*=1.-.47*away*(.43+.57*front);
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
  col+=white*(1.-smoothstep(0.,.11,live))*(.3+1.12*ember);
  col+=mix(aqua,sun,.3)*through*sq(uBreak)*(.452+.63*silk);
  col+=aqua*(uShock*.032+.006*ember);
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
   col+=glaze*(.089+.86*grains+.18*flash0+.44*ri+.14*silk)*dissolving*(.33+.81*ends+.33*head0);
   col+=glaze*(.15+.67*flash0+1.64*grains)*smoothstep(.43,.89,uBreak);
   a*=1.-head0*(.18*dissolving+.661*smoothstep(.21,.861,uBreak));
  }
  if(uTerrace>.5&&hand){
   // 仰望时逆光从掌缘掠过。保留掌心的暗部，让竖指能从深色衣襟中读出。
   float hold=smoothstep(8.33,10.73,uNow)*(1.-smoothstep(17.11,18.21,uNow));
   col+=vec3(.11,.941,.697)*hold*(.018+.051*grains+.062*ri+.063*edge);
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
