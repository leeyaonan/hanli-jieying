// 静置毫米坐标用于形体分区，实时法线、视向和移动光源在头部空间求值。
// 皮下层与碎光以不同深度取样，睫毛、上睑、白睛和瞳仁由网格彼此遮挡。
export const jadeTools=`
uniform mat4 uHeadLocal;
float beat(float t,float a,float b,float c,float d){return smoothstep(a,b,t)*(1.-smoothstep(c,d,t));}
float spot(vec2 p,vec2 at,vec2 w){return exp(-norm2((p-at)/w));}
// 每个晶粒一个固定中心，亮灭来自经过它的气流。像素变大时按投影面积衰减。
float speck(vec3 p,float radius,float keep){
 vec3 h=hashV(floor(p)+vec3(17.,9.,3.));
 vec3 v=fract(p)-.5-.661*(h-.5);
 float size=radius*mix(.61,1.37,h.x);
 float footprint=max(length(dFdx(p)),length(dFdy(p)));
 float w=sq(size)+.117*sq(footprint);
 float star=exp(-dot(v,v)/w)*sq(size)/w;
 star*=smoothstep(1.-keep,1.-.37*keep,h.y)*(.57+2.64*sq(h.z));
 return mix(star,.0062*keep,smoothstep(.64,1.33,footprint));
}
`
export const spiritFace=`
  float tut=beat(uNow,13.23,14.11,17.15,17.94);
  float blueFlash=beat(uNow,17.98,18.16,18.41,19.23);
  float stillness=beat(uNow,22.89,23.53,24.39,25.16);
  float lockOn=beat(uNow,24.57,25.69,26.85,27.86);
  float angleTurn=beat(uNow,26.61,27.53,34.22,35.29);
  float litEyes=smoothstep(.025,.8,uOpen)*(.24+.76*uEye);
  float recoil=bell(uNow-18.204,.128);
  vec3 emerald=vec3(.019,.933,.59),ice=vec3(.48,1.15,.979);
  vec3 eyeHue=mix(vec3(.021,1.12,.61),vec3(.019,.896,1.83),sat(blueFlash+.76*angleTurn+.52*uWarm));
  if(eye||part==9||part==14||part==80){
   float blink=1.-uOpen;
   float lateral=abs(O.x)*1000.;
   float curl=smoothstep(10.,26.,lateral);
   float dist=length(vEye);
   float distant=smoothstep(.43,1.51,dist);
   float lashSalt=speck(O*1218.+vec3(.64,.41,.87),.229,.94)*uDust;
   if(part==80){
    vec3 h=browField(O);
    float tip=smoothstep(18.5,26.,lateral)*(1.-smoothstep(28.,32.6,lateral));
    float knot=bell(lateral-13.,6.2);
    float catchLight=.61+.37*ti+.26*br;
    // 睁眼瞬间眉弓压入阴影，眼睑比眉毫更亮。眉尾在逆光里渐隐。
    float power=(.29+.46*tut+.28*lockOn+.18*blink+.25*stillness)*catchLight;
    power*=1.-.72*blueFlash-.118*bell(uNow-18.062,.106);
    power*=1.-.42*uWarm;
    col=vec3(.0015,.017,.015)*(.39+.75*form)+mix(emerald,ice,.64)*power*(.19*h.x+.34*h.y+.43*h.x*tip+.067*curl+.19*lashSalt);
    col+=vec3(.59,1.11,.93)*power*(.76*h.x+.47*h.y)*(.12+.66*curl+.326*tip)*(.69+.67*ti);
    col*=1.-.17*knot;
    col+=vec3(.072,.66,.49)*(.131+.127*ti+.14*blink+.23*lashSalt)*(.26+.8*knot)*(1.-.93*blueFlash);
    col+=ice*(.076+.47*blink+.29*lockOn+.6*tut)*h.x*(.23+.47*h.y+.26*curl)*(1.-.82*blueFlash);
    col=mix(col,vec3(.013,.13,.101),.21*blueFlash);
    col+=ice*(.38*h.x+.13*h.y)*(.26+.77*curl)*(.21+.54*litEyes+.43*tut+.34*lockOn)*(1.-.79*blueFlash);
    float stardust=speck(O*773.+vec3(.613,.247,.341),.199,.791)*uDust;
    float terraceLook=bell(uNow-10.46,1.42);
    col*=1.-(.23+.314*knot+.093*tip)*sat(.86*tut+.91*lockOn+.37*terraceLook);
    col+=ice*(.48*stardust+.31*lashSalt)*(.32+.76*tut+.43*lockOn+.14*terraceLook)*(.63+.49*h.x);
    col*=(.71+.09*knot)*(.49+.36*h.x+.33*h.y);
    col+=mix(emerald,ice,.57)*(.041+.171*h.x+.092*h.y)*(.34+.37*curl+.31*knot)*(.59+.61*ti);
    col*=(.71+.188*h.z)*(.942+.132*knot);
    col+=ice*(.12+.48*stardust)*(.33+.7*h.x)*(.16+.83*curl);
    a=.996;
   }else if(part==9||part==14){
    // 不用眼球模拟合眼线。发光截面留在真实睫羽。
    float edge0=sat(.53*curl+.54*br+.25*form);
    float glint=bell(lateral-25.5,2.7)*(1.-smoothstep(25.,30.,lateral));
    float lit=(.29+1.57*blink+.21*litEyes+.56*tut+.59*blueFlash)*(.23+.87*edge0);
    lit*=.58+.9*sq(ti)+.34*glint+.79*lashSalt;
    col=vec3(.005,.046,.034)+mix(eyeHue,ice,.54+.33*blink)*lit;
    col+=ice*(.036+.68*lashSalt+.24*ri)*(.37+.53*blink+.58*tut+.64*blueFlash);
    col*=.73+1.03*blink+.77*distant+.26*lockOn+.41*tut+.34*litEyes;
    col+=mix(ice,emerald,.31)*blink*(.321+.67*tut)*(.286+.91*lashSalt+.21*glint);
    col*=.76+.22*blink;
    a=.991;
   }else{
    // 所有虹膜坐标均由眼球的静置点读出，转眼、俯视和半眨均由眼骨驱动。
    vec2 p=vec2(lateral-17.555,O.y*1000.-921.04);
    float d=length(p),r=d/3.56;
    float upper=smoothstep(-.51,2.33,p.y-.09*p.x);
    float aperture=smoothstep(.012,.44,uOpen);
    float cone=(.057+.414*litEyes+.641*recoil+.161*lockOn+.28*angleTurn+.51*uWarm)*aperture*(1.+2.07*distant);
    if(m==5||m==9){
     float tear=bell(p.y+2.91-.11*p.x,.51)*bell(p.x,7.9);
     col=vec3(.003,.028,.028)*(.68+.57*form);
     col+=eyeHue*(.073+.183*bell(d,4.8)+.36*tear+.089*ri)*(.31+.62*cone)*(1.-.64*upper);
     col+=ice*(.022+.36*lashSalt+.16*tear)*(.31+.66*uEye)*aperture;
     if(m==9)col*=.47;
     col+=eyeHue*(.73+.16*lashSalt)*aperture*(.048+.176*cone+.14*lockOn+.081*blueFlash);
     col+=ice*(.042+.34*lashSalt)*litEyes*(.53+.42*curl);
     col*=1.-(.28+.37*upper)*(.76*lockOn+.58*stillness+.196*blueFlash);
     col+=eyeHue*.117*aperture*stillness;
    }else{
     float spoke=pow(sat(.51+.29*sin(19.*atan(p.y,p.x)+4.*r)+.2*sin(37.*atan(p.y,p.x)+7.2*r)),3.);
     float circle=bell(r-.787,.181)+.35*bell(r-.932,.058);
     float moon=bell(length((p-vec2(.08,.65))*vec2(.966,1.)) - 2.89,.483)*(1.-smoothstep(-1.38,.67,p.y));
     float pupil=1.-smoothstep(.262,.584,r);
     float core=bell(d,1.17);
     float flare=spot(p,vec2(-.843,.31),vec2(.59,.46))+.41*spot(p,vec2(.763,-.876),vec2(.37,.28));
     float hot=sat(.29+litEyes+.84*blueFlash);
     col=vec3(.001,.027,.026)+eyeHue*(.093+.13*spoke+.317*circle+.23*moon)*aperture;
     col+=eyeHue*(.14+.79*circle+.41*spoke+.94*moon)*cone;
     col*=(1.-.84*upper)*(1.-.893*pupil)*(1.-.69*smoothstep(.863,1.04,r));
     col+=mix(eyeHue,ice,.76)*moon*(.16+.52*spoke+.483*cone);
     col*=.68+.123*recoil+.51*distant;
     col*=mix(vec3(1.),vec3(.073,.926,1.51),blueFlash);
     col+=eyeHue*core*recoil*.91;
     col+=vec3(1.24,2.17,1.91)*flare*hot*(.5+.84*cone);
     col+=vec3(.093,.371,.317)*aperture*bell(r-.56,.134)*(.66-.39*blueFlash);
     col+=eyeHue*cone*distant*.48;
     // 眼光主要集中在虹膜下沿和外眦，暗瞳仍连着上睑。
     col*=.58+.34*moon+.37*upper+.3*recoil;
     col+=mix(eyeHue,ice,.69)*sq(moon)*(.73+cone)*(.54+.49*spoke);
     col+=eyeHue*cone*(.29+.41*r)*(.44+.29*lockOn);
     col+=vec3(.052,1.11,.631)*aperture*(.067+.197*moon+.17*spoke+.127*circle)*sat(.91*lockOn+.514*stillness);
     col+=vec3(.33,.94,.61)*flare*(.47+cone);
     float shadeI=sat(.891*lockOn+.42*blueFlash+.531*stillness)*(1.-.68*distant);
     col*=1.-shadeI*(.387+.451*upper+.29*pupil);
     col+=mix(eyeHue,ice,.56)*shadeI*(.28*flare+.381*sq(moon))*(.54+.71*spoke);
     col+=vec3(.011,.761,.478)*aperture*(.11+.22*spoke+.16*moon)*sat(.83*stillness+.81*lockOn);
     col*=1.-.42*blueFlash*upper;
     col*=1.-.54*pupil*(1.-.71*blueFlash);
     col+=mix(ice,eyeHue,.29)*flare*(.57+.33*cone);
     // 留出上睑的遮挡，在虹膜下沿形成窄而有方向的辉光。两个眼球接同一侧光。
     float catchSun=spot(p,vec2(sign(O.x)*-1.18,.38),vec2(.47,.37));
     float halfMoon=bell(r-.677,.228)*(1.-smoothstep(-1.89,.25,p.y-.154*p.x));
     float look=sat(.24*aperture+.71*litEyes+.19*angleTurn+.19*lockOn);
     col+=mix(eyeHue,ice,.59)*halfMoon*(.53+.33*spoke)*look*(.79-.37*distant);
     col+=vec3(.877,1.78,1.213)*catchSun*(.42+.56*look)*aperture;
     col*=1.-.19*upper*(1.-.64*blueFlash)*(1.-.76*catchSun);
    }
    col=mix(col,mix(eyeHue,ice,.38)*(.112+.18*curl),1.-smoothstep(.003,.14,uOpen));
    a=1.;
   }
  }else if(lip){
   float recess=smoothstep(.031,.071,O.z);
   col=vec3(.002,.022,.023)+vec3(.014,.097,.076)*(.21+.29*recess+.24*br+.11*through);
   if(m==40||m==41)col+=vec3(.115,.242,.209)*(.16+.42*form+.19*ti+.40*fres);
   if(m==24)col+=vec3(.022,.42,.341)*(.064+.12*ri+.12*grains);
   a=1.;
  }else if(face){
   // v035。只用静置坐标定位五官。光从法相左上方及身后的光轮入射，转头时光源留在原处。
   vec3 nh=normalize(mat3(uHeadLocal)*N),vh=normalize(mat3(uHeadLocal)*V);
   vec2 xy=vec2(abs(O.x),O.y)*1000.;
   float x=xy.x,h=xy.y,z=O.z*1000.;
   float skin=smoothstep(33.,61.,z);
   float sideFace=abs(vh.x),sideSign=sign(O.x);
   float distanceMix=smoothstep(.51,1.71,length(vEye));
   float brow=spot(xy,vec2(17.,927.45),vec2(14.5,5.15))*skin;
   float socket=spot(xy,vec2(17.43,920.36),vec2(11.88,5.08))*skin;
   float canthus=spot(xy,vec2(26.1,921.),vec2(5.63,3.62))*skin;
   float browSlope=bell(h-924.24-.183*x,2.77)*bell(x-17.5,13.4)*skin;
   float root=spot(xy,vec2(4.5,920.),vec2(6.2,8.1))*skin;
   float wing=spot(xy,vec2(6.66,898.52),vec2(3.55,3.91))*skin;
   float tip=spot(xy,vec2(.0,899.71),vec2(5.16,5.05))*skin;
   float bridge=spot(xy,vec2(.0,908.7),vec2(4.1,15.13))*skin;
   float sideWall=bell(x-(4.35+.056*(915.-h)),2.85)*bell(h-907.3,14.)*skin;
   float mouth=spot(xy,vec2(.62,882.4),vec2(12.,4.31))*skin;
   float chin=spot(xy,vec2(0.,867.52),vec2(10.6,7.12))*skin;
   float valley=spot(xy,vec2(0.,874.75),vec2(7.5,2.68))*skin;
   float forehead=spot(xy,vec2(2.31,942.34),vec2(26.,17.73))*skin;
   float temple=spot(xy,vec2(32.74,919.35),vec2(7.64,17.3))*skin;
   float banked=1.-smoothstep(.19,.63,sideFace);
   // 内层慢流有轻微视差。漫透光跨过脸颊，只有窄小的五官凹处吸收较多的光。
   vec3 seed=O-.0089*vh*(.46+.54*front);
   vec3 grainVec=texture(uNoise,seed*1.92+vec3(.018,-.043,.031)*uT).gbr-.5;
   float stream=cloud(seed*vec3(4.3,2.92,4.83)+.152*grainVec+vec3(.032,-.057,.041)*uT);
   float strata=cloud(O*vec3(9.12,6.81,8.52)+.091*turn+vec3(-.041,.063,-.037)*uT);
   float veil=sat(.74*stream+.37*strata-.06);
   float trench=bell(stream-.535,.048)+.4*bell(strata-.418,.041);
   vec3 softKey=normalize(vec3(-.64+.18*sin(uT*.57),.71+.14*ti,.53));
   float keySide=smoothstep(-.31,1.,dot(N,softKey));
   float bounceSide=smoothstep(-.49,1.,dot(N,normalize(vec3(.76,-.17,.36))));
   float planeLight=.61*keySide+.18*bounceSide+.21*sat(.38+.76*N.y);
   float lamp=sat(.36+.65*uLamp+.28*blueFlash+.19*uShock);
   float edgeBack=sat(.46+.52*dot(N,L)+.28*side);
   float rim=side*side*(.34+.66*edgeBack);
   float jadeLight=max(blueFlash,.86*uShock);
   float tint=sat(.12+.23*veil+.15*sideFace+.10*angleTurn+.045*uWarm)*(1.-.7*jadeLight);
   vec3 cyan=mix(vec3(.028,.719,.457),vec3(.019,.666,.606),tint);
   vec3 silver=mix(vec3(.401,1.14,.849),vec3(.355,1.10,1.06),tint);
   vec3 shadow=mix(vec3(.005,.027,.024),vec3(.006,.043,.045),tint);
   float absorb=.31*forehead+.28*socket+.20*browSlope+.34*bridge+.24*root+.38*chin+.13*valley+.20*mouth;
   float lightThrough=(.033+.078*veil+.019*br+.021*lamp+.014*silk)*(.8+.26*ti);
   float energy=(lightThrough+.171*planeLight)*(.84+.16*smoothstep(.074,.574,y));
   energy*=1.-sat(absorb);
   col=shadow*(.74+.3*veil)+cyan*energy;
   // 从太阳穴向侧颊散射。下颌只接实际掠射光，去掉沿颏底绘制的弧线。
   float outer=smoothstep(18.,39.,x)*smoothstep(26.,54.,z);
   float facialEdge=smoothstep(4.,24.,x);
   float contour=smoothstep(22.,37.,x)*skin;
   float oblique=smoothstep(.18,.89,abs(nh.x));
   float cheek=outer*(.22+.78*oblique)*(.59+.41*smoothstep(858.,916.,h));
   float outline=sat(.57*outer+.64*oblique+.41*sideFace)*(.59+.41*smoothstep(855.,890.,h));
   float scatter=(.58+.42*lamp)*(.68+.54*veil+.15*trench);
   col+=mix(cyan,silver,.53)*cheek*(.096+.163*edgeBack+.137*keySide)*scatter;
   col+=silver*(.224*rim+.103*edge)*outline*scatter*mix(.43,1.,facialEdge);
   // 衣领回光只落在朝下的骨面。转向观众时光带变窄，颏中留一块沉静的墨绿。
   float underside=smoothstep(.08,.76,-nh.y)*smoothstep(32.,62.,z)*(1.-smoothstep(874.,890.,h));
   float grazing=sat(.37*fres+.94*rim+.71*edge);
   float reflection=(.037+.084*grazing+.023*oblique)*underside;
   float contourLight=(.028+.085*oblique)*grazing*smoothstep(27.,59.,z)*facialEdge;
   col+=mix(silver,cyan,.24)*(reflection+contourLight)*scatter;
   float diffusion=(.009+.026*trench+.034*br+.021*veil)*(.21+.76*oblique)*facialEdge;
   col+=mix(cyan,silver,.28)*diffusion*(.35+.65*skin)*(.58+.42*lamp);
   col+=silver*(.015+.037*trench+.022*veil)*(.15+.45*cheek+.29*temple)*(.27+.78*lamp);
   col+=silver*temple*(.034+.051*keySide+.04*trench)*lamp;
   col+=cyan*(.024*sideWall+.023*brow)*(.35+.73*keySide);
   // 额角和侧颊慢透光，眉心与鼻梁留出纵向暗面，避免鼻侧掠射光连成两条亮边。
   float marrow=smoothstep(.29,.72,.64*stream+.36*ti);
   float tintDepth=.36+.45*marrow+.23*veil;
   col+=mix(silver,cyan,.54)*(.03+.055*edgeBack)*tintDepth*(.35+.65*lamp)*outer;
   col+=silver*.027*tintDepth*(.22+.53*skin)*(.45+.51*stillness+.37*lockOn);
   // 鼻梁的明面偏一侧，翼沟与鼻底由几何深度分离。迎面不画两个对称的光圈。
   float bridgeEdge=bell(x-4.06-.055*(914.-h),1.47)*bell(h-908.7,14.2)*skin;
   float edgeWing=bell(x-8.87+.195*sq((h-899.4)*.59),.88)*bell(h-899.45,4.65)*skin;
   float backWing=bell(h-896.46-.215*(x-4.8),.84)*bell(x-6.2,3.11)*skin;
   float underN=spot(xy,vec2(4.53,896.44),vec2(2.88,1.81))*skin;
   float cut=bell(h-893.96,2.21)*bell(x,6.86)*skin;
   float noseShadow=sat(.77*tip+.224*bridge+.44*underN+.34*cut+.38*wing);
   col=mix(col,shadow*(.81+.67*stream)+cyan*(.017+.031*planeLight),noseShadow*.57);
   col*=1.-.42*underN*(1.-smoothstep(79.4,83.2,z))-.173*cut;
   float underWing=bell(h-(897.45-.203*sq(x-4.72)+.126*(z-80.)),.72)*bell(x-4.66,3.34)*skin;
   float nostril=smoothstep(78.3,82.4,z)*bell(h-898.2,3.61);
   col=mix(col,shadow+cyan*(.035+.065*ti+.044*keySide+.016*veil),banked*sat(.54*wing+.22*tip+.48*nostril));
   float noseLight=.28+.43*keySide+.22*bounceSide+.39*abs(nh.x)+.27*trench;
   col+=mix(silver,emerald,.39)*(.031*sideWall+.042*bridgeEdge)*(.36+.59*keySide)*(.53+.47*ti+.16*trench);
   col+=silver*(.012*wing+.104*edgeWing+.083*backWing+.072*wing*ri+.131*underWing)*noseLight*(.43+.38*veil+.31*trench+.48*grains);
   col+=cyan*tip*(.038+.057*keySide)*smoothstep(86.,87.5,z);
   // 闭目保持睑缘连续，开眼时留出瞳仁与上睑之间的阴影。
   float closed=1.-smoothstep(.11,.77,uOpen);
   float eyeLight=(.24+.58*uEye+.15*angleTurn+.13*blueFlash)*uOpen;
   col*=1.-.245*browSlope-.158*socket-.149*brow;
   col+=eyeHue*(.093*socket+.14*canthus+.04*temple)*(.24+.68*eyeLight+.2*blueFlash);
   col+=mix(eyeHue,ice,.47)*(.039*socket+.068*canthus)*closed*(.51+.61*ti);
   if(vFX.z<4.9){
    float band=smoothstep(8.,13.,x)*(1.-smoothstep(25.8,29.4,x));
    float strand=.71+.13*sin(x*2.3+h*1.07+sideSign*2.48+.63*uT)+.22*ti;
    float lid=bell(vFX.z,.367+.292*closed);
    float burn=(.54+.31*lockOn+.51*tut+.65*blueFlash+1.06*closed+.36*distanceMix)*(.46+.94*band);
    float grainLid=speck(O*1361.,.184,.78)*uDust;
    col+=mix(eyeHue,ice,.36+.29*closed)*(lid*strand+.52*grainLid*bell(vFX.z,1.25))*burn*mix(1.,.46,uOpen*vFX.w);
    col+=eyeHue*(.038+.073*band)*burn*bell(vFX.z,1.13);
   }
   // 开睑后眼下的反光落在眶缘，受虹膜色和实际眼裂开度控制，中心不糊白。
   float bead=bell(h-917.18-.111*(x-17.5),1.61)*bell(x-17.6,8.59)*skin;
   float waterGlow=sat(litEyes+.28*blueFlash+.24*lockOn)*smoothstep(.091,.43,uOpen);
   col+=mix(eyeHue,ice,.27)*waterGlow*(.131*bead+.031*socket+.037*canthus)*(.51+.54*veil+.32*trench);
   // 让真实唇形分开上下唇，收敛嘴角光线，保留唇珠、唇缝中段和唇下的转面。
   float philtrum=spot(xy,vec2(1.56,889.92),vec2(2.43,3.37))*skin;
   float bowLip=bell(h-885.19-.621*bell(x-3.49,2.12)+.204*x,1.48)*bell(x,8.37)*skin;
   float lowerLip=bell(h-880.37-.091*x,1.25)*bell(x,7.69)*skin;
   float seam=bell(h-882.53+.147*bell(x,2.91)+.51*smoothstep(4.,11.,x),.66)*bell(x,8.69)*skin;
   float lipPlane=sat(.34+.61*nh.y+.21*keySide);
   col*=1.-.16*philtrum-.14*valley-.12*mouth;
   col+=mix(cyan,silver,.59)*(.109*bowLip+.134*lowerLip)*(.39+.78*lipPlane);
   col+=silver*(.218*seam+.092*lowerLip*lipPlane)*(.46+.53*ti+.23*trench);
   // 微光贴着皮肤，少量更亮的晶粒沉在玉色内部。用同一缓流控制闪烁，避免逐帧换点。
   vec3 lattice=mat3(.739,-.654,.158,.562,.469,-.681,.371,.592,.717)*O;
   float pore=speck(lattice*832.+vec3(.61,.82,.47),.124,.57);
   float fleck=speck(lattice*491.+vec3(.115,.81,.349),.127,.29);
   float pearl=speck(seed*625.+vec3(.033,.62,.18),.129,.36);
   float gathering=sat(.74*tut+.59*lockOn+.48*angleTurn+.49*uWarm+.18*closed);
   float clearSkin=sat(.61*socket+.34*browSlope+.68*tip+.34*mouth+.29*bridge);
   float pickup=(.34+.54*gathering+.12*stillness+.055*jadeLight+.24*tut)
      *(.38+.46*cheek+.22*temple+.29*outline+.33*rim+.16*facialEdge)*(1.-.76*clearSkin);
   float glint=smoothstep(.26,.74,ti+.18*(strata-.5));
   float sparks=(.99*pore+.23*grains+(.39+1.14*glint)*fleck+.65*pearl)*pickup;
   float detailSpark=(.59*wing+.77*edgeWing+1.21*seam+.52*lowerLip+.29*bridgeEdge+.41*canthus);
   col+=silver*(sparks+(.96*pore+1.36*fleck)*detailSpark*(.38+.64*gathering))*uDust;
   col+=silver*(.038*edgeWing+.043*backWing+.047*seam+.027*bridgeEdge)*(.36+.64*gathering)*(.57+.68*veil+.34*trench);
   // 开目时浅翠从两侧向内透，眼光保留冰蓝。临台金光下眉眼仍有清晰的暗面。
   col+=blueFlash*(mix(emerald,silver,.43)*(.047+.043*cheek+.017*veil)*(1.-.72*forehead-.56*noseShadow)+.076*canthus*eyeHue);
   col*=1.-(.147+.166*absorb+.118*socket+.086*bridge)*uWarm*skin;
   col+=mix(emerald,silver,.49)*(.054*temple+.021*canthus+.037*cheek)*uWarm;
   col+=cyan*.028*uWarm*(.35+.65*marrow)*skin;
   float throat=1.-smoothstep(839.,863.,h);
   throat=max(throat,(1.-smoothstep(34.1,56.,z))*(1.-smoothstep(863.91,887.8,h)));
   float cord=bell(x-13.8-.205*(h-846.),4.81);
   float collar=bell(h-838.,26.);
   float shadowJaw=smoothstep(828.,856.,h)*(1.-smoothstep(864.,881.,h))*smoothstep(16.,47.,z);
   vec3 neckCol=cyan*(.046+.093*veil+.062*planeLight+.029*trench+.069*cord+.042*collar);
   neckCol+=mix(cyan,silver,.54)*(.071*rim+.067*edgeBack+.042*ti+.062*keySide+.097*pore*uDust);
   neckCol*=1.-.64*shadowJaw;
   col=mix(col,neckCol,throat);
   a=.997-.021*contour-.023*rim-.061*throat;
`

// 从母版顶点编号合并 UV 缝，找出真正的睑裂边界。距离随网格与表情插值。
// 只改本次运行的法相局部属性副本，留存原顶点号和材质号。
export function waterline(geometry){
 const {position:p,_fx:source}=geometry.attributes
 const fx=source.clone(),index=geometry.index.array
 const edges=new Map(),vertices=new Map()
 for(let i=0;i<p.count;i++)vertices.set(fx.getY(i),i)
 for(let i=0;i<index.length;i+=3){
  for(let k=0;k<3;k++){
   const a=fx.getY(index[i+k]),b=fx.getY(index[i+(k+1)%3])
   const key=Math.min(a,b)*65536+Math.max(a,b)
   if(edges.has(key))edges.delete(key)
   else edges.set(key,[a,b])
  }
 }
 const loops=[]
 for(const [a,b] of edges.values()){
  const i=vertices.get(a),j=vertices.get(b)
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  if(z<57||y<912||y>927||Math.abs(x)<7||Math.abs(x)>32)continue
  const dx=p.getX(j)*1000-x,dy=p.getY(j)*1000-y,dz=p.getZ(j)*1000-z
  const len=dx*dx+dy*dy+dz*dz
  if(len>1e-10)loops.push([x,y,z,dx,dy,dz,1/len])
 }
 if(loops.length<100)throw Error('睑缘数据缺失')
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)*1000,y=p.getY(i)*1000,z=p.getZ(i)*1000
  let best=25,up=0
  if(z>54&&y>909&&y<930&&Math.abs(x)<35){
   for(const [a,b,c,u,v,w,k] of loops){
    if(x*a<0)continue
    const s=x-a,t=y-b,r=z-c
    const f=Math.max(0,Math.min(1,k*(s*u+t*v+r*w)))
    const d=(s-f*u)**2+(t-f*v)**2+(r-f*w)**2
    if(d<best){best=d;up=+(b+f*v>920.37+.168*(Math.abs(a)-18))}
   }
  }
  fx.setZ(i,Math.sqrt(best));fx.setW(i,up)
 }
 geometry.setAttribute('_fx',fx)
}
