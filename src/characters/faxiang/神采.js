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
   if(m==40||m==41)col+=vec3(.074,.141,.139)*(.23+.41*form+.37*ti);
   if(m==24)col+=vec3(.022,.42,.341)*(.064+.12*ri+.12*grains);
   a=1.;
  }else if(face){
   // 保留母版五官。以头部空间的骨面分配侧光，所有分区都随原网格、视线与实灯转动。
   vec3 nh=normalize(mat3(uHeadLocal)*N),vh=normalize(mat3(uHeadLocal)*V);
   vec3 lh=normalize(mat3(uHeadLocal)*L);
   vec2 xy=vec2(abs(O.x),O.y)*1000.;
   float x=xy.x,h=xy.y,z=O.z*1000.;
   float skin=smoothstep(33.,61.,z);
   float brow=spot(xy,vec2(17.,927.45),vec2(14.5,5.15))*skin;
   float socket=spot(xy,vec2(17.43,920.36),vec2(11.88,5.08))*skin;
   float canthus=spot(xy,vec2(26.1,921.),vec2(5.63,3.62))*skin;
   float browSlope=bell(h-924.24-.183*x,2.77)*bell(x-17.5,13.4)*skin;
   float root=spot(xy,vec2(4.5,920.),vec2(6.2,8.1))*skin;
   float malar=bell(h-902.65-.282*x,5.36)*bell(x-24.71,12.25)*skin;
   float lowerCheek=bell(h-883.32-.52*x,8.63)*bell(x-22.45,10.32)*skin;
   float wing=spot(xy,vec2(6.66,898.52),vec2(3.55,3.91))*skin;
   float tip=spot(xy,vec2(.0,899.71),vec2(5.16,5.05))*skin;
   float bridge=spot(xy,vec2(.0,908.7),vec2(4.1,15.13))*skin;
   float sideWall=bell(x-(4.35+.056*(915.-h)),2.58)*bell(h-907.3,13.4)*skin;
   float mouth=spot(xy,vec2(.62,882.4),vec2(13.29,4.31))*skin;
   float chin=spot(xy,vec2(0.,867.52),vec2(13.57,7.12))*skin;
   float valley=spot(xy,vec2(0.,874.75),vec2(9.34,2.44))*skin;
   float forehead=spot(xy,vec2(2.31,942.34),vec2(26.,17.73))*skin;
   float sideJaw=(1.-smoothstep(22.,35.,x))*smoothstep(1.,18.,x)*bell(h-862.23-.57*x,6.42)*smoothstep(22.,53.,z);
   // 明暗分界沿下颌骨由颏底抬向耳根。颈侧另接衣领反光，不把深色一直拖到领尖。
   float jawHeight=859.1+.032*sq(min(26.,x));
   float jawLine=bell(h-jawHeight,2.95)*smoothstep(31.,61.,z);
   float jawPlane=bell(h-jawHeight-2.9,5.2)*smoothstep(31.,64.,z);
   float contour=smoothstep(22.,37.,x)*skin;
   float sideFace=abs(vh.x);
   float distanceMix=smoothstep(.51,1.71,length(vEye));
   float sideSign=sign(O.x);
   // 受光边界由头骨法线与移动面光决定，另有穿过灵体的较慢一层。禁止随镜头重塑轮廓。
   vec3 seed=O-.0089*vh*(.46+.54*front);
   vec3 grainVec=texture(uNoise,seed*1.92+vec3(.018,-.043,.031)*uT).gbr-.5;
   float stream=cloud(seed*vec3(4.3,2.92,4.83)+.152*grainVec+vec3(.032,-.057,.041)*uT);
   float strata=cloud(O*vec3(9.12,6.81,8.52)+.091*turn+vec3(-.041,.063,-.037)*uT);
   float trench=bell(stream-.535,.038)+.4*bell(strata-.418,.031);
   float veil=sat(.14+.73*stream+.44*strata-.17);
   float keyMove=.196*sin(uT*.713)+.106*sin(uT*.356+.91);
   vec3 keyH=normalize(vec3(-.77+keyMove,.63+.09*ti,.43+.18*stream));
   vec3 bounceH=normalize(vec3(.77,-.19,.37));
   float keySide=smoothstep(.04,.76,dot(nh,keyH));
   float bounceSide=smoothstep(.13,.81,dot(nh,bounceH));
   float planeLight=sat(.18+.48*keySide+.24*bounceSide+.32*nh.y+.18*abs(nh.x));
   float edgeBack=sat(.32+.56*dot(nh,lh)+.26*side);
   float rim=pow(side,2.27)*(.39+.64*edgeBack);
   float edgeAngle=sat(.22+.41*sideFace+.62*contour+.68*sideJaw+.48*jawPlane+.34*malar);
   // 眼光只照亮眶缘。穿过额头、两颊和颈部的光仍取自玉色内层。
   float jadeLight=max(blueFlash,.86*uShock);
   float tint=sat(.14+.29*veil+.28*sideFace+.09*angleTurn+.13*uWarm)*(1.-.61*jadeLight);
   vec3 cyan=mix(vec3(.012,.693,.385),vec3(.009,.635,.617),tint);
   vec3 silver=mix(vec3(.319,1.091,.794),vec3(.319,1.06,1.23),tint);
   vec3 shadow=mix(vec3(.0028,.023,.023),vec3(.0042,.036,.047),tint);
   float fill=sat(.33+.44*veil+.17*ti+.12*planeLight);
   float dark=sat(.35*forehead+.46*socket+.28*browSlope+.19*lowerCheek+.51*bridge+.28*root+.32*chin+.34*valley+.32*mouth);
   float brightness=(.058+.147*planeLight+.083*veil+.037*br)*(.24+.71*fill);
   brightness*=1.-.66*dark;
   brightness*=.79+.22*smoothstep(.074,.574,y);
   col=shadow*(.77+.24*veil)+cyan*brightness;
   col*=1.-(.073+.076*(1.-keySide))*lowerCheek-.093*root-.071*forehead-.18*socket;
   col*=1.-(.127+.157*angleTurn)*(1.-keySide)*skin*bell(h-898.,28.2)*bell(x-20.,14.7);
   col+=cyan*(.016+.036*keySide+.014*trench)*malar;
   float faceDust=speck(O*764.+vec3(.04,.48,.29),.152,.71)*uDust;
   float banked=1.-smoothstep(.19,.63,sideFace);
   // 眉弓和颧弓各自有清晰端点，面颊保留较大暗面。两侧亮度随真实转头变化。
   float zygoma=bell(h-903.61-.206*x,3.42)*bell(x-26.1,10.9)*skin;
   float temple=spot(xy,vec2(32.74,919.35),vec2(6.12,14.27))*skin;
   float browTop=bell(h-927.16-.196*x,2.96)*bell(x-18.3,13.2)*skin;
   float facing=sat(.31+.57*keySide+.33*planeLight+.09*edgeBack);
   col+=cyan*(.073*malar+.119*temple+.05*browTop+.062*sideWall)*(.22+.86*facing)*(.45+.67*veil);
   col+=silver*(.021*zygoma+.043*temple+.032*sideJaw+.043*browTop)*(.37+.51*keySide+.32*trench);
   col+=mix(cyan,silver,.51)*(.29*rim+.177*edge+.106*edgeBack+.105*contour)*edgeAngle*(.43+.61*ti+.23*trench)*(1.-.517*jawPlane);
   col+=silver*jawPlane*(.011+.019*planeLight+.054*fres)*(.47+.61*stream);
   col+=silver*jawLine*(.02+.063*side+.101*ri)*(.43+.39*br+.47*trench+.52*faceDust);
   col+=cyan*chin*(.013+.027*planeLight+.021*trench);
   // 鼻梁的明面偏一侧，翼沟与鼻底由几何深度分离。迎面不画两个对称的光圈。
   float bridgeEdge=bell(x-4.06-.055*(914.-h),1.47)*bell(h-908.7,14.2)*skin;
   float edgeWing=bell(x-8.87+.195*sq((h-899.4)*.59),.88)*bell(h-899.45,4.65)*skin;
   float backWing=bell(h-896.46-.215*(x-4.8),.84)*bell(x-6.2,3.11)*skin;
   float underN=spot(xy,vec2(4.53,896.44),vec2(2.88,1.81))*skin;
   float cut=bell(h-893.96,2.21)*bell(x,6.86)*skin;
   float noseShadow=sat(.77*tip+.224*bridge+.44*underN+.34*cut+.38*wing);
   col=mix(col,shadow*(.81+.67*stream)+cyan*(.017+.031*planeLight),noseShadow*.75);
   col*=1.-.51*underN*(1.-smoothstep(79.4,83.2,z))-.173*cut;
   float underWing=bell(h-(897.45-.203*sq(x-4.72)+.126*(z-80.)),.72)*bell(x-4.66,3.34)*skin;
   float nostril=smoothstep(78.3,82.4,z)*bell(h-898.2,3.61);
   col=mix(col,shadow+cyan*(.027+.063*ti+.037*keySide),banked*sat(.54*wing+.22*tip+.48*nostril));
   float noseLight=.28+.43*keySide+.22*bounceSide+.39*abs(nh.x)+.27*trench;
   col+=mix(silver,emerald,.39)*(.071*sideWall+.047*bridgeEdge)*(.36+.59*keySide)*(.53+.47*ti+.16*trench);
   col+=silver*(.009*wing+.089*edgeWing+.069*backWing+.073*wing*ri+.105*underWing)*noseLight*(.43+.38*veil+.31*trench+.93*faceDust);
   col+=cyan*tip*(.038+.057*keySide)*smoothstep(86.,87.5,z);
   // 闭目保持睑缘连续，开眼时留出瞳仁与上睑之间的阴影。
   float closed=1.-smoothstep(.11,.77,uOpen);
   float eyeLight=(.24+.58*uEye+.15*angleTurn+.13*blueFlash)*uOpen;
   col*=1.-.32*browSlope-.23*socket-.19*brow;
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
   // 两唇高光分别聚于中线、唇下，嘴角向暗面收束。
   float philtrum=spot(xy,vec2(1.56,889.92),vec2(2.43,3.37))*skin;
   float bowLip=bell(h-885.19-.621*bell(x-3.49,2.12)+.204*x,1.48)*bell(x,9.73)*skin;
   float lowerLip=bell(h-880.37-.091*x,1.48)*bell(x,8.42)*skin;
   float down=smoothstep(.005,.304,vh.y)*banked;
   float lipSide=smoothstep(4.61,12.52,x);
   float seam=bell(h-882.53+.147*bell(x,2.91)+(.546+.213*banked+.69*down)*lipSide,.593)*bell(x,9.46)*skin;
   float lipEdge=spot(xy,vec2(10.64,882.14-.81*down),vec2(2.91,1.26))*skin;
   float cornerShade=spot(xy,vec2(11.33,883.45),vec2(4.11,1.75))*skin;
   float lipPlane=sat(.28+.73*nh.y+.24*keySide);
   col*=1.-.28*philtrum-.29*valley-.21*mouth-(.13+.33*down)*cornerShade;
   col+=mix(emerald,silver,.33)*(.067*bowLip+.054*lowerLip)*(.34+.76*lipPlane)*(.64+.59*keySide);
   col+=cyan*(.094*bowLip+.069*lowerLip+.021*lipEdge)*(.44+.79*lipPlane);
   col+=silver*(.286*seam+.047*bowLip+.082*lowerLip*lipPlane+.027*lipEdge)*(.34+.43*ti+.22*veil+.33*trench+.84*faceDust);
   // 星尘分两层，近表碎亮与深层慢光在转头时分离，眼鼻口附近控制密度。
   float crystal=speck(O*816.+vec3(.61,.82,.47),.116,.68);
   float moteH=speck(O*535.+grainVec*.105,.081,.42);
   float pearl=speck(seed*920.+vec3(.033,-.078,.046)*uT,.097,.51);
   float diffuseSpark=sat(.19+.41*contour+.49*rim+.25*temple+.21*malar+.21*chin+.26*brow+.51*seam+.32*wing+.35*jawLine);
   float haze=.18+.46*tut+.46*lockOn+.15*angleTurn+.173*uWarm+.29*stillness+.186*blueFlash;
   float pickup=(.19+.61*diffuseSpark+.34*trench+.21*veil)*(.29+.81*ti)*uDust;
   col+=silver*(1.27*crystal+.91*pearl+1.61*moteH+.48*grains)*pickup*(.36+haze);
   col+=mix(ice,emerald,.46)*(.021+.048*trench+.032*vein)*diffuseSpark*(.35+.53*veil);
   // 冰蓝反光收在外眦，颧面与下颌随原来的闪光节奏透出浅翠。
   vec3 transmitted=mix(emerald,silver,.36+.42*veil);
   float jadeBounce=.044*(1.-.74*forehead-.59*noseShadow)+.026*trench
                   +.058*malar+.021*lowerCheek+.074*jawPlane+.023*chin;
   col+=blueFlash*(transmitted*jadeBounce+.076*canthus*eyeHue);
   col+=silver*(.73*crystal+.37*moteH+.24*pearl)*(.42*seam+.51*wing+.43*sideJaw+.3*bridgeEdge+.43*lipEdge+.43*jawLine)*uDust;
   // 近镜下看见贴肤星屑的明暗变化，台前距离只留下少数可分辨的星点。
   float accents=sat(.63*tut+.47*stillness+.66*lockOn+.23*angleTurn+.26*uWarm+.17*closed);
   float emberSkin=speck(O*531.+vec3(.115,.81,.349),.135,.74)*uDust;
   float glimmerSkin=(.84*crystal+1.28*emberSkin+.73*pearl)*(.44+.61*veil+.63*trench);
   float feature=sat(.84*seam+.31*mouth+.41*wing+.71*edgeWing+.39*canthus+.52*temple+.38*jawPlane);
   col+=mix(emerald,ice,.73)*glimmerSkin*(.073+.674*accents)*(.21+.74*feature+.34*contour+.117*malar)*(1.-.51*distanceMix);
   col+=silver*(.043*edgeWing+.061*backWing+.053*seam+.094*lipEdge+.068*lowerLip+.062*jawLine+.033*bridgeEdge)*(.16+accents)*(.39+.63*veil+.91*emberSkin+.41*trench);
   // 领内保持较浅的通透青色，颏下只保留一条投影。颈根是独立的材质区。
   float throat=1.-smoothstep(839.,863.,h);
   throat=max(throat,(1.-smoothstep(34.1,56.,z))*(1.-smoothstep(863.91,887.8,h)));
   float fieldLight=sat(.18+.57*stream+.21*trench+.16*ti);
   // 半透明气层有强弱，暗面仍留中间调。额、颏和鼻翼不共用大面积镜面光。
   col+=mix(cyan,ice,.33)*(.006+.028*fieldLight+.012*silk+.052*faceDust)*(.54+.38*banked+.25*temple)*(1.-.59*socket-.46*browSlope);
   col+=mix(emerald,ice,.51)*(.016+.146*faceDust+.027*trench)*(.29+.41*lipEdge+.34*chin+.39*wing+.43*sideJaw+.33*malar+.38*socket);
   float cord=bell(x-13.8-.205*(h-846.),4.81);
   float collar=bell(h-838.,26.);
   float shadowJaw=smoothstep(838.,862.,h)*(1.-smoothstep(864.,881.,h))*smoothstep(16.,47.,z);
   vec3 neckCol=cyan*(.054+.113*veil+.056*planeLight+.029*trench+.069*cord+.042*collar);
   neckCol+=mix(cyan,silver,.54)*(.071*rim+.067*edgeBack+.042*ti+.062*keySide+.116*crystal*uDust);
   neckCol*=1.-.63*shadowJaw;
   col=mix(col,neckCol,throat);
   // 强逆光下依旧留住窄鼻梁与眼下的转面，低亮区逐层吃光，发亮的虹膜保持独立。
   col*=1.-(.087+.099*dark+.136*lowerCheek+.109*socket+.121*bridge)*uWarm*skin;
   col+=mix(emerald,silver,.43)*(.064*temple+.041*jawPlane+.036*canthus+.234*crystal*uDust)*(.37+.59*trench)*uWarm;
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
