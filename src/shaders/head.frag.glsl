varying vec3 vCornea;
varying float vSkyHeight;
varying vec3 vN,vV,vP,vBind;
varying vec2 vST;
uniform sampler2D uSheet;
// The GLB embeds the supplied turnaround. glTF uses a top-left UV origin.
vec4 sampleSheet(vec2 st){return texture2D(uSheet,vec2(st.x,1.-st.y));}
uniform float uPart,uBlack,uVis,uGold,uBreak,uFxTime,uBlink,uJaw,uPatterns,uBrowLight,uFaceShade,uSkinOpacity;
uniform float uEyeLight,uHairLight,uFaceDust,uHairContrast;
uniform vec3 uFlesh,uHair,uEye,uGilt;
uniform float uGiltLight;
float satH(float q){return clamp(q,0.,1.);}
float bumpH(float x,float u,float w){float v=(x-u)/w;return exp(-v*v);}
float hashH(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}
float noiseH(vec3 p){
  vec3 i=floor(p),q=fract(p);q=q*q*(3.-2.*q);
  vec2 a=vec2(mix(hashH(i),hashH(i+vec3(1.,0.,0.)),q.x),
    mix(hashH(i+vec3(0.,1.,0.)),hashH(i+vec3(1.,1.,0.)),q.x));
  i.z+=1.;
  vec2 b=vec2(mix(hashH(i),hashH(i+vec3(1.,0.,0.)),q.x),
    mix(hashH(i+vec3(0.,1.,0.)),hashH(i+vec3(1.,1.,0.)),q.x));
  return mix(mix(a.x,a.y,q.y),mix(b.x,b.y,q.y),q.z);
}
vec3 art(vec2 px){return sampleSheet(vec2(px.x/1942.,1.-px.y/809.)).rgb;}
void main(){
  vec3 N=normalize(vN),V=normalize(vV);
  if(dot(N,V)<0.)N=-N;
  int part=int(uPart+.1);
  float x=vBind.x,y=vBind.y,z=vBind.z,w=abs(x),t=uFxTime;
  float rim=pow(1.-satH(dot(N,V)),2.2);
  vec3 L=normalize(vec3(.36,.61,.73)),K=normalize(vec3(-.42,.73,.39));
  float wrap=satH(.36+.64*dot(L,N)), key=satH(dot(K,N));
  float spec=pow(satH(dot(normalize(L+V),N)),32.);
  float glint=pow(satH(dot(normalize(K+V),N)),55.);
  float pore=noiseH(vBind*1.75);
  float dust=noiseH(vBind*.51+vec3(.0,-.21,.0)*t);
  float seed=noiseH(vBind*.08);
  float grain=pow(dust,8.)*(.56+1.04*pore);
  float fleck=grain*.71+.007*pore;
  // Preserve only the rare bright crystals on the skin. Eye sockets and
  // the lips need the broad lights more than fine high-frequency noise.
  float crystal=pow(dust,17.0)*(.49+.95*pore);
  vec3 frost=vec3(.76,1.,.92);
  vec3 jade=vec3(.18,1.,.77);
  vec3 flow=uFlesh*(.345+.57*wrap+.29*key)+vec3(.006,.016,.019);
  flow+=jade*(.093*rim+.057*spec+.018*key+.047*glint+.026*seed);
  flow+=jade*(.88*fleck+.37*crystal)*uFaceDust;
  float alpha=1.;
  if(part==0){
    vec3 front=sampleSheet(vST).rgb;
    float temple=smoothstep(86.,111.,w);
    float frontMask=(1.-temple)*smoothstep(38.,135.,z);
    float fold=smoothstep(259.,295.,y);
    float brow=bumpH(y,205.+12.2*smoothstep(18.,75.,w),7.2)*smoothstep(8.,25.,w)*(1.-smoothstep(84.,106.,w));
    float lift=1.-smoothstep(.013,.129,front.r);
    float eye=bumpH(y,186.,14.5)*bumpH(w,55.,29.);
    float lip=bumpH(y,64.,11.)*bumpH(w,0.,34.);
    float cheek=bumpH(y,142.,36.)*bumpH(w,72.,30.);
    float hairline=286.5+12.3*smoothstep(0.,39.,abs(x-9.))-18.*smoothstep(52.,96.,w);
    float roots=smoothstep(hairline-8.,hairline+11.,y+3.2*seed+2.7*(pore-.5))
      *smoothstep(108.,162.,z);
    float depth=mix(1.,clamp(.296+front.r*2.71,.29,1.44),frontMask);
    flow*=depth*uFaceShade;
    flow+=jade*(.096*rim+.023*cheek+.012*brow+.291*crystal)*uPatterns;
    float browThread=pow(.5+.5*cos(y*4.6-.86*w+2.6*seed),4.);
    float glimmer=1.-.85*smoothstep(17.93,18.12,t)*(1.-smoothstep(19.12,21.83,t));
    flow+=frost*(.073+1.42*grain+.094*seed+.12*browThread)*brow*brow*lift*uBrowLight*glimmer;
    float bridge=bumpH(y,155.,49.)*bumpH(w,7.5,8.4);
    float apex=bumpH(y,122.,8.8)*bumpH(w,5.6,10.);
    flow+=jade*(.026*bridge+.047*apex+.017*cheek)*(.52+.51*wrap);
    // The lip edge and anterior nostrils form a second, darker lobe.
    flow*=1.-.41*bumpH(y,105.,4.2)*bumpH(w,19.,8.);
    flow*=1.-.51*bumpH(y,65.,3.1)*bumpH(w,0.,38.);
    flow+=jade*(.024+.043*key+.143*grain)*lip*bumpH(y,57.,5.9);
    float stripe=bumpH(w,20.5,11.)*bumpH(y,112.,7.5);
    flow+=jade*(.025+.37*fleck)*stripe;
    flow*=1.-.46*eye;
    flow*=1.03-.32*fold;
    flow=mix(flow,uHair*(.131+.36*seed+.12*pore),roots*.62);
    flow+=jade*(.085*spec+.016*key+.041*glint+.043*fleck)*smoothstep(91.,155.,z);
    float globalLight=.83+.21*smoothstep(-82.,87.,x);
    flow=flow*globalLight+vec3(.001,.005,.005);
    // Particles collect on the wet eyelid margins, the alae and lip
    // ridges. Their emission follows the deformed surface during a cry.
    float faceF=smoothstep(85.,159.,z);
    float q=(w-55.65)/26.55;
    float aperture=pow(max(0.,1.-q*q),.77);
    float mid=186.59+2.57*q-.44*q*q;
    float upper=mid+mix(-5.73,5.94,uBlink)*aperture;
    float lower=mid+mix(-5.73,-9.68,uBlink)*aperture;
    float margin=(bumpH(vP.y,upper,2.3)+bumpH(vP.y,lower,2.15))*
      (1.-smoothstep(.852,1.14,abs(q)))*faceF;
    float bright=bumpH(y,178.81,9.4)*bumpH(w,54.3,35.1);
    float nose=bumpH(w,23.25-abs(y-112.)*.354,4.23)*bumpH(y,111.8,6.9)
      +.926*bumpH(y,103.1-.28*w,3.11)*bumpH(w,4.8,5.82);
    float mouth=bumpH(y,61.4,3.16)*bumpH(w,0.,27.2)+
      .36*bumpH(y,69.+.63*sin(w*.21),3.)*bumpH(w,14.,27.);
    float glow=smoothstep(11.64,13.89,t)*(1.-smoothstep(30.83,33.56,t));
    float edgeLight=.47+.53*smoothstep(.33,.88,seed);
    float scatterLid=(.18+.38*dust+.91*grain+.87*crystal+.19*(1.-uBlink));
    flow+=frost*margin*scatterLid*(.46+.63*edgeLight)*(.35+1.11*noiseH(vBind*.234));
    flow+=frost*((.035+.53*grain+.33*fleck)*bright*faceF);
    flow+=jade*(.063+.157*grain)*bright*faceF;
    flow+=frost*(.088+.044*glow+.51*grain+.47*crystal)*mouth*faceF;
    flow+=frost*(.058+.103*seed+.73*grain)*nose*faceF;
    flow+=jade*(.137+.53*grain+.27*crystal)*rim;
    flow+=jade*faceF*(.006+.013*seed+.183*fleck);
    flow+=jade*.035*mouth*faceF*(.28+.78*glow);
    flow+=jade*(.044+.026*edgeLight)*(bumpH(w,93.,14.)*bumpH(y,136.,130.)+
        bumpH(y,21.,11.)*bumpH(w,25.,42.));

    // Retain the reference skin's broad planes beneath the emissive surface.
    {
      float tone=mix(.53,satH(dot(front,vec3(.86,2.91,.43))),frontMask);
      float spread=.018+.124*tone+.019*wrap+.019*rim;
      vec3 pearl=vec3(.213,.973,.801)*spread+vec3(.007,.004,.003)*cheek;
      flow=(min(flow,vec3(2.4))*.773+pearl)*(1.-.15*rim*smoothstep(19.,47.,y));
      // Under the backlight it is the two sides of the brow and bridge
      // that catch the light. Keep the narrow centre in transmission.
      float bluePulse=smoothstep(17.96,18.21,t)*(1.-smoothstep(18.63,20.64,t));
      float rise=smoothstep(19.3,25.5,t);
      float central=bumpH(w,0.,38.+.165*max(0.,y-184.))*bumpH(y,264.,63.);
      float recess=bumpH(w,0.,11.1)*bumpH(y,144.,44.);
      float ridge=bumpH(w,16.+.11*(146.-y),9.1)*bumpH(y,132.,37.);
      float fall=smoothstep(29.,81.,w)*bumpH(y,142.,39.);
      float crest=bumpH(y,203.+13.45*smoothstep(18.,75.,w)+.88*seed,3.11);
      float roll=smoothstep(65.,102.,w)*bumpH(y,156.,108.);
      float pauseLight=bumpH(y,51.,52.)*bumpH(w,0.,51.);
      float shade=(.781-.302*rise-.02*bluePulse)*central+(.327+.262*bluePulse)*recess;
      shade+=.137*fall*(1.-.97*bluePulse);
      shade+=rise*.43*bumpH(y,32.,25.)*bumpH(w,0.,46.);
      vec3 halo=vec3(.26,.953,.79);
      vec3 lit=flow*(1.-shade);
      lit+=vec3(.019,.0,.014)*central*(.56+.48*bluePulse+.44*rise);
      lit+=vec3(.010,.0,.006)*recess;
      lit+=halo*(.042*roll+(.111-.064*rise)*pauseLight);
      lit+=halo*(.047+.031*bluePulse)*ridge+frost*.043*nose;
      lit+=frost*(.041+.236*bluePulse)*crest*brow*(.37+.64*lift)
        *(.38+.61*seed+.91*browThread+4.1*grain);
      lit+=frost*(.04+.037*bluePulse)*mouth;
      // A travelling reflection follows both lid rims, fading away at the
      // tear duct. Displace the light, never the iris or the lid geometry.
      float tip=bumpH(q,.742,.49);
      float fire=.44+.58*dust+1.34*grain+.32*seed;
      float under=bumpH(vP.y,lower-4.62,6.92)*bumpH(q,.19,.872);
      float edgeGlow=bumpH(vP.y,mid+2.,10.7)*tip;
      float wave=bumpH(vP.y,mid+5.4+8.67*q,4.84)*bumpH(q,.88,.674);
      lit+=vec3(.32,.98,.94)*fire*(under*(.019+(.156+.122*rise)*uBlink)+edgeGlow*(.206+.071*bluePulse));
      lit+=vec3(.46,.96,1.)*wave*(.031+.183*bluePulse+.112*rise)*fire;
      lit+=frost*(.055+.33*(1.-uBlink))*margin*fire;
      lit+=halo*brow*(.047*bluePulse+.011)*(.45+.66*lift);
      flow=mix(flow,lit,faceF*(1.-.59*uGold));

      float jaw=(1.-smoothstep(0.,48.,vP.y))*smoothstep(26.,136.,z);
      float sideLight=smoothstep(61.,112.,w)*bumpH(y,148.,136.);
      float underNose=bumpH(y,108.,12.)*bumpH(w,0.,17.);
      float openFlash=bumpH(t,18.20,.41);
      float glitter=1.-.94*smoothstep(17.68,18.08,t)*(1.-smoothstep(18.76,23.4,t));
      float flecks=(.031*grain+.46*crystal*crystal)*uPatterns*glitter*uFaceDust*11.2;
      // Follow the underside of the mandible, not a horizontal colour cut.
      float jawFall=1.-smoothstep(7.,57.,vP.y-.0046*x*x);
      float underside=jawFall*(1.-smoothstep(96.,169.,vP.z+.005*x*x));
      flow+=jade*(.28*sideLight+.082*jaw+.128*rim);
      flow*=1.-.38*underside;
      flow+=frost*.052*jawFall*bumpH(vP.z,152.-.012*x*x,18.);
      flow*=1.-.33*underNose;
      flow+=frost*(.092*mouth+.056*nose+.056*brow*openFlash);
      flow+=jade*.27*rim*(.43+.57*seed);
      flow+=frost*flecks*(.50+.42*faceF+.31*sideLight);
      flow+=vec3(.27,.91,1.)*openFlash*bumpH(y,187.,11.)*bumpH(w,54.,36.)*.24;
    }
    alpha=uSkinOpacity;
  }else if(part==1){
    float sinew=bumpH(w,52.+y*.265,11.5)*bumpH(y,-34.,110.);
    float throat=bumpH(w,0.,13.)*bumpH(y,-69.,17.);

    // The throat receives light under the chin and fades into the robe.
    float front=smoothstep(-33.,58.,z);
    float taper=1.-smoothstep(36.,116.,w);
    float line=bumpH(w,54.+.15*y,8.6);
    float pulse=.08+.11*bumpH(t,18.35,1.21);
    float wash=front*(.043+.051*taper+.093*line+.046*sinew+.018*throat);
    flow*=.62+.18*wrap+.12*sinew;
    flow+=jade*(wash+rim*.12+.032*fleck)+frost*.032*grain;
    flow+=vec3(.13,.85,.78)*front*pulse*bumpH(y,-12.,61.);
    flow*=1.-.34*smoothstep(-39.,37.,y-.0034*x*x);
    float edge=smoothstep(-87.,-23.,y-abs(x)*.29);
    flow=mix(vec3(.012,.105,.093)+jade*(.017*seed+.027*fleck),flow,edge);
    alpha=mix(.20,.96,smoothstep(-90.,-32.,y-.23*w));
  }else if(part==2){
    float q=(w-55.65)/26.55;
    float edge=satH(1.-q*q);
    flow=vec3(.007,.112,.104)+frost*(.041+.091*spec+1.38*grain+.116*(1.-edge));
    flow+=jade*.192*bumpH(t,18.255,.318);
    flow+=vec3(.29,.974,.952)*(.076+.224*smoothstep(.04,.96,q))*(.69+.57*dust)*(1.-.52*uGold);
  }else if(part==3){
    vec2 p=vec2(x-55.65*sign(x),y-188.68)/vec2(11.22,10.91);
    float r=length(p), ang=atan(p.y,p.x);
    float amber=.65+.19*sin(ang*66.+r*5.3)+.05*sin(ang*214.-r*6.8)+.096*sin(ang*15.);
    float band=smoothstep(.32,.48,r)*(1.-smoothstep(.69,.998,r));
    float q=(w-55.65)/26.55;
    float k=pow(max(0.,1.-q*q),.77);
    float mid=186.59+2.57*q-.44*q*q;
    float opening=uBlink;
    float lid=mid+mix(-5.73,5.94,opening)*k;
    float width=clamp(fwidth(r),.011,.135);
    float fibre=sin(39.*ang+5.62*r)*sin(61.*ang-2.4*r)*(.42+.58*pore);
    float stroma=.71+.39*amber+.27*fibre;
    vec3 reflected=reflect(-V,normalize(vCornea));
    vec2 sky=vec2(atan(reflected.x,reflected.z),asin(clamp(reflected.y,-1.,1.)));
    // Let the broad diffuser follow a fraction of the head elevation.
    // Keep the reflected window below the upper eyelid on a mild down-tilt.
    sky.y-=clamp(.73*(vSkyHeight-.046),-.21,.084);
    // A high softbox and narrow windows on either side. The three virtual
    // panels live in camera space. The corneal normals move with the head.
    vec2 e=sky-vec2(.201,.157),side=vec2(abs(sky.x)-1.217,sky.y-.168);
    float edgeAA=.017+.36*width;
    float led=1.-smoothstep(.022,.052+edgeAA,length(e*vec2(.47,1.26)));
    float second=1.-smoothstep(.006,.023+edgeAA,length(e-vec2(.083,-.023)));
    float panel=bumpH(length(e*vec2(3.36,6.51)),0.,1.);
    float windows=1.-smoothstep(.014,.047+edgeAA,length(side*vec2(.73,1.37)));
    panel+=.73*bumpH(length(side*vec2(3.1,8.32)),0.,1.);
    float light=(.154*panel+.75*led+.38*second+.96*windows)*smoothstep(.0,1.22,lid-y);
    float spark=bumpH(length(p-vec2(.31,.226)),0.,.138)+.26*bumpH(length(p-vec2(-.42,.16)),0.,.064);
    float flash=1.-smoothstep(18.9,20.,t);
    flow=mix(vec3(.021,.841,.72),vec3(.023,.283,1.22),flash)*(.37+.665*band+.29*amber)+frost*(1.66*spark+.112*bumpH(r,.23,.19));
    flow+=vec3(.03,.146,.38)*flash*bumpH(r,.18,.28);
    flow+=vec3(.01,.097,.28)*bumpH(r,.68,.118);
    flow*=uEyeLight;
    // Keep the change from blue to green. The corneal spark remains white.
    vec3 core=mix(mix(vec3(.005,.427,.308),.48*uEye,.26),uEye*vec3(.55,.57,.54),flash);
    vec3 arcEye=core*(.529+.579*band+.224*amber);
    arcEye*=.915+.081*stroma;
    arcEye+=frost*(.28*spark+.09*light);
    arcEye+=vec3(.21,.71,.82)*.031*bumpH(r,.22,.19);
    arcEye+=vec3(.003,.035,.115)*flash*bumpH(r,.63,.18);
    flow=mix(flow,arcEye*uEyeLight,(1.-.54*uGold));
  }else if(part==4||part==5){

    float width=vST.y;
    flow=frost*((part==4?.426:.259)+.76*dust+4.36*grain);
    if(width>1.05){
      alpha=(part==4?.77:.71)*(1.-.48*smoothstep(1.34,2.11,width));
      flow*=.27;
    }
  }else if(part==6||part==7||part==15){
    float open=vST.y;
    float arch=abs(vST.x*2.-1.);
    float cavity=.145+.855*(1.-smoothstep(.13,.986,arch));
    if(part==6){
      // The thin lining is still visible between the lips at rest.
      flow=mix(vec3(.012,.136,.106),vec3(.001,.025,.023),smoothstep(.01,.48,uJaw))*(.89+.18*seed);
    }else if(part==15){
      flow=vec3(.008,.059,.052)*cavity*(.65+.31*wrap);
    }else{
      float seam=1.-smoothstep(.015,.109,abs(fract(arch*3.7+.5)-.5));
      bool bottom=y<61.;
      float shadow=bottom?(.24+.22*open):(.69-.67*smoothstep(.0,.677,open));
      float enamel=cavity*shadow*(1.-.22*seam)*(.74+.241*wrap+.126*spec);
      flow=vec3(.006,.043,.036)+vec3(.056,.452,.355)*enamel;
    }
  }else if(part>=8&&part<=10){
    float lane=vST.x+.0031*sin(vST.y*9.8+vST.x*5.1);
    float width=part==8?720.:142.;
    float q=lane*width;
    float damp=1.-smoothstep(.28,2.8,fwidth(q));
    float thread=(.16*sin(q)+.18*sin(q*2.41)+.129*cos(q*3.7+1.6))*damp;
    float tone=.56+.24*sin(q*.117)+.097*cos(q*.031)+thread;
    float star=pow(.5+.5*cos(15.*vST.y+2.18*sin(lane*5.1)),4.);
    float brush=.53*star+.23*seed+.52*glint+.42*rim;
    // No side or rear reprojection over the ornament or the ears.
    // Pigment comes from the fringe and a clean strip of the swept cap.
    vec3 roots=art(vec2(367.+.94*x,501.-y));
    vec3 band=art(vec2(980.+z*.506,140.+.24*(283.-y)));
    // Above the part, the bright horizontal strip in the profile is
    // photographed light. Choose pigment below it for the curved crown.
    vec3 under=art(vec2(957.+.331*z+8.*sin(2.4*lane),148.+.102*(343.-y)));
    band=mix(band,min(under,vec3(.027,.024,.026)),smoothstep(263.,355.,y));
    vec3 rear=art(vec2(1651.-.525*x,127.+.257*(237.-y)));
    float faceOn=smoothstep(51.,161.,z)*smoothstep(284.,317.,y)
      *(1.-smoothstep(391.,451.,y))*(1.-smoothstep(92.,119.,w));
    vec3 fiber=mix(mix(band,rear,1.-smoothstep(-165.,-64.,z)),roots,faceOn);
    fiber=min(fiber,vec3(.091,.081,.076));
    float highlights=dot(fiber,vec3(.292,.601,.107));
    float lock=part==8?.0:1.;
    float brushed=.58+.24*sin(q*.268)+.17*sin(q*.147+.285);

    if(part==10)alpha=.38+.47*smoothstep(99.,222.,y);
    if(part==9&&vST.x>16.5&&vST.x<20.){
      alpha*=1.-smoothstep(.345,.89,vST.y);
    }
    if(part==10&&vST.x>6.91&&vST.x<10.){
      if(vST.x<7.99)alpha=.56+.34*smoothstep(277.,312.,y);
      else alpha=(.42+.31*brushed)*(1.-smoothstep(.46,.99,vST.y));
    }
    if(part==10&&vST.x>10.&&vST.x<38.){
      float strong=smoothstep(12.15,12.82,vST.x);
      float along=1.-smoothstep(.46,1.,vST.y);
      float density=.179+.092*strong+.202*along;
      alpha=density*(1.-smoothstep(.71,1.03,vST.y))*(.78+.22*brushed);
      if(vST.x>=19.9){
        float crosswise=fract(vST.x+.033)*1.136-.534;
        float feather=1.-smoothstep(.064,.496,abs(crosswise));
        float ribbon=.78+.24*noiseH(vec3(vST.x*43.,1.6*vST.y,9.7));
        float d=.366+.123*smoothstep(20.8,24.,vST.x);
        alpha=(d+.22*along)*feather*ribbon*(1.-smoothstep(.4,1.,vST.y));
      }
      if(vST.x>=31.9){
        alpha=(.44+.24*brushed)*(1.-smoothstep(.16,1.,vST.y));
      }
    }
    if(vST.x>37.9){
      float s=(vST.x-38.)/.875;
      if(part==9){
        alpha=smoothstep(-.01,.28,s)*(1.-smoothstep(.62,.99,s))*
          smoothstep(.024,.241,vST.y)*(1.-smoothstep(.83,1.,vST.y));
      }else alpha=.62+.21*brushed;
    }
    float shine=smoothstep(132.,309.,y)*smoothstep(86.,167.,z);
    float brushTone=(.24+.58*key+.71*rim+tone*(.36+.551*brush)+.124*dust+.51*grain);
    float groove=.70+.23*cos(.083*q+.62*vST.y)+.171*cos(.243*q+.91*vST.y);
    float contrast=groove*(.772+.253*seed);
    float vroot=bumpH(y,303.,42.)*smoothstep(79.,188.,z);
    contrast*=mix(1.,.39+.82*tone+.59*highlights,vroot);
    float crown=step(7.5,uPart)*(1.-step(8.5,uPart));
    flow=uHair*uHairLight*brushTone*(.69+1.91*highlights+.193*seed+.209*shine);
    flow*=mix(1.,contrast,.83);
    flow+=frost*(.027+.35*grain+.137*glint+.13*rim)*groove;
    flow*=.786+.122*seed+.118*sin(q*.157+.84*vST.y);
    flow+=jade*shine*(.029+.115*seed+.143*dust);
    flow*=1.-.22*vroot*(1.-lock);
    flow*=1.-(.58*crown+.24*(1.-crown))*smoothstep(.01,.77,uGold);
    flow*=mix(.59,1.12,uHairContrast*.74)*(1.-.482*uGold);
    if(part==10)flow+=frost*(.033+.162*tone);
  }else if(part==20){
    float fibre=hashH(vec3(floor(vST.x*165.),sign(x),3.86));
    float root=smoothstep(.0,.35,vST.y);
    float tip=smoothstep(.73,1.,vST.y);
    alpha=(.62+.32*fibre)*(.83+.17*root-.47*tip);
    flow=(frost*(.088+.22*fibre+.115*seed)+jade*(.153+.39*grain))*uBrowLight;

    alpha*=.41;
  }else if(part==11){
    float helix=smoothstep(124.,143.,w);
    float fold=smoothstep(.01,.16,sampleSheet(vST).r);
    flow=flow*.96+jade*(.071+.084*fold+.127*rim+.101*helix);
    flow+=frost*(.067*helix*wrap+.39*grain);
  }else{
    vec3 albedo=part==12?vec3(.75,.473,.15):part==13?vec3(.007,.095,.114):vec3(.309,.008,.018);
    vec3 color=albedo*(.18+.59*wrap+.24*key)+vec3(.68,.52,.42)*(spec+1.36*glint)+vec3(.12,.093,.06)*rim;
    if(part==12)color*=mix(vec3(1.),uGilt,.42)*uGiltLight;
    flow=mix(uHair*.114,color,.87)+.073*rim*jade;
  }
  float ev=1.-smoothstep(.18,.85,uBreak+.42*(seed-.5));
  if(ev*uVis<.003||alpha<.002)discard;
  gl_FragColor=uBlack>.5?vec4(0.,0.,0.,1.):vec4(max(flow,vec3(0.)),alpha*ev*uVis);
}
