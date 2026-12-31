import {mist} from './灵体.js'
import {rail} from './星尘.js'
// 贴肩衣气的受力由胸、肩头和风压轨给出。短弧受发肩驱动，长弧保留旧时刻的惯性。
// 使用三维曲面，卷边可从两侧观看。轮廓以透光率、体内折痕、厚薄和离体涡流控制。
const common=mist+rail+`
uniform mat4 uChest,uSkull;
uniform vec3 uFocus;
uniform float uEcho,uWell;
varying vec3 P,Q;
varying vec3 sheet;
varying vec2 tex;
varying float strength;
`
const form=common+`
float wave(float a,float t){
 return sin(a+.31*sin(a*1.61+.21*t))+.39*sin(a*2.4-.44*t);
}
void main(){
 float k=position.z;float signX=sign(k);float h=abs(k)-1.;
 float m=position.x,n=position.y;
 float t=uT;
 float m0=m*m*(3.-2.*m);
 float angle=position.x*12.-uT*3.14+h*2.7+signX*.23;
 float lag=m*(.94+.49*h);
 float w=gust(uNow-lag);
 float gustP=.71*w+.29*gust(uNow-.26-.68*lag);
 float push=smoothstep(26.77,29.06,uNow)*(1.-smoothstep(31.6,33.75,uNow));
 float swell=smoothstep(9.68,11.3,uNow)*(1.-smoothstep(12.7,14.63,uNow));
 float speed=(.38+.88*gustP+.23*uShock+.23*swell+.141*push);
 float roll=wave(angle+.91*n+.6*sin(2.7*n+.91*t),t);
 float fold=wave(n*(13.+4.*h)+1.7*m-.67*t+1.01*sin(angle*.6),t);
 float wrinkle=wave(n*36.1+3.87*m+.45*t+.38*roll,t);
 float through=sin(m*4.61+signX*.63)*n*n;
 vec3 join=(uChest*vec4(.074*signX,.79,-.057,1.)).xyz;
 vec3 low=(uChest*vec4(.052*signX,.661,-.069,1.)).xyz;
 float width=.097+.149*m+.071*speed*m;
 float lower=m*(.84-.069*push-.11*swell-.069*gustP);
 float inward=.076*h+.089*fold+.042*wrinkle;
 float billows=(.011+.021*m)*roll*m;
 float flight=.166*m+(.27+.12*push+.11*swell)*speed*pow(m,1.33);
 float flare=.36+.71*gustP+.24*push;
 vec3 full=join+(low-join)*smoothstep(0.,.25,m);
 full+=vec3(signX*(.16*m*flare+.084*roll*m+.41*width*n)+width*.28*n-.19*m*push,
      -lower+billows+(.056+.04*h)*n*m+.023*fold*m+.009*wrinkle*m,
      -flight+.51*width*n*signX+(.006+.021*m)*fold+.006*m*wrinkle);
 full+=vec3(.014*fold*m,-.012*roll*m,-.041*roll*m);
 // 外气脱开的位置随着衣幅末端逐渐上移。多束不同长度，顶部收在云肩下。
 float line=n*.64+.66*fold+.32*roll;
 float x=signX*(.061+(.13+.18*(h-1.))*m);
 vec3 trail=join+vec3(x*m+width*.68*n-.38*push*m+.13*m*sin(angle*.63),
   (-.72+.043*n-.13*h+.195*push)*m+.058*roll*m+.041*fold*m,
   -(.37+.093*h+.44*gustP+.49*push+.26*swell)*m-.084*line-.021);
 P=h<.6?full:mix(full,trail,smoothstep(.0,.4,m));
 P+=vec3(.024*n,.023*line,-.041*fold)*m*h;
 // 软弧根部避开前襟。所有补充层均依附原服装。
 vec3 edge=vec3(signX*(.028+.073*(.5+.5*n)),.751,-.065);
 vec3 root=(uChest*vec4(edge,1.)).xyz;
 P=mix(root,P,smoothstep(.0,.107,m));
 P+=vec3(.19*signX,.66,-.31)*m*uBreak;
 Q=vec3(signX*(.06+.079*n+.111*m),.776-.72*m,-.071-.037*n);
 tex=position.xy;
 sheet=vec3(h,signX,roll);
 strength=(.42+.29*speed+.21*push+.14*uShock)*(.43+.57*smoothstep(.18,.67,uBirth))*(1.-smoothstep(.08,.83,uBreak));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const frag=common+`
float sh(float x,float a){
 float u=a+min(.04,.57*fwidth(x));
 return bell(x,u)*sqrt(a/u);
}
void main(){
 float u=tex.x,v=tex.y,h=sheet.x;
 float border=smoothstep(.016,.109,u)*(1.-smoothstep(.689,1.,u));
 border*=smoothstep(.0,.24,1.-abs(v));
 vec3 V=normalize(uViewer-P);
 // 接近平视薄绸时导数可能退化，法线与视线点积也可能略超 1。
 vec3 area=cross(dFdx(P),dFdy(P));
 vec3 N=area*inversesqrt(max(dot(area,area),1.e-23));
 float grazing=pow(sat(1.-abs(dot(N,V))),1.8);
 float t=uT*.31;
 vec3 q=vec3(v*.381,u*.64+.086*v,h*.9+.53*sheet.y);
 vec3 warp=texture(uNoise,q*.387+vec3(.0,-.21,.03)*t).gbr-.5;
 vec3 key=q+vec3(.041,-.21,.028)*t+warp*.219;
 vec3 spun=texture(uNoise,key).rgb-.5;
 float a=cloud(key*1.82+spun*.11);
 float b=cloud(key*.96+spun*.078+vec3(.17,0.,.05)*t);
 float c=cloud(P*2.39+spun*.25+vec3(.31,.03,.32)*t);
 float noise=.52*b+.31*a+.17*c;
 float fold=a*.58+.42*b+.19*(c-.5);
 float cells=sh(fold-.52,.021)+.73*sh(fold-.43,.011)*a;
 float streak=sh(b-.44,.013)+.45*sh(c-.53,.021);
 float sil=sh(v+.58+.043*sin(u*7.32-t*1.43)+.024*sheet.z,.012);
 float fil=sh(v-.56+.049*sin(u*6.72-t*2.01)+.043*sheet.z,.007);
 float weave=smoothstep(.49,.89,noise+.061*sheet.z);
 float light=(.24+.76*b)*(.51+.91*c);
 float ridge=pow(sat(.31+.59*b+.13*sheet.z),3.);
 vec3 green=mix(vec3(.001,.166,.108),vec3(.006,.156,.326),uWarm);
 vec3 mint=vec3(.13,.98,.66);
 vec3 clear=vec3(.61,1.,.82);
 vec3 gold=vec3(1.,.69,.27);
 vec3 color=green*(.153+.84*ridge+.45*weave);
 color+=mint*(.085+.124*weave+.18*ridge+.16*grazing)*light;
 color+=clear*(.102*cells+.057*streak+.15*grazing)*light;
 color+=mix(mint,gold,.21+.6*uWarm)*(.41*sil+.23*fil+.087*streak)*(.34+light)*a;
 color*=mix(1.,.48,smoothstep(.53,1.,h));
 float visibility=border*strength*(1.-smoothstep(.69,.9,h)*.25);
 float gust=1.-smoothstep(.73+.142*c,1.,u);
 float body=.77+.26*sheet.z+.22*sat(b-.5);
 float sheetAlpha=visibility*(.35+.58*noise+.28*grazing)*body*gust;
 float optics=(1.1+.74*weave)*(.83+.32*sheet.z)*(.54+.61*min(1.,uPower))*uSpirit*uField;
 gl_FragColor=vec4(color*optics*max(0.,sheetAlpha)*.23*smoothstep(.18,.46,length(uViewer-P)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
// 靠体的一幅以吸收与散射合成。单一连续织面从云肩下的承力线起，位移的积分方向由风压和尾幅的迟滞给定。
const mantle=common+`
varying vec3 vNormal;
vec3 drape(float u,float v,out vec3 driver,out float force){
 vec3 P;
 float t=uT;
 float t0=max(0.,uNow-.041-1.041*u);
 float push=smoothstep(26.35,29.16,t0)*(1.-smoothstep(31.59,33.55,t0));
 float high=smoothstep(9.74,11.,uNow)*(1.-smoothstep(12.96,15.81,uNow));
 float w=gust(t0)*.66+gust(t0+.37*u)*.34;
 float air=smoothstep(.1,.95,w);
 float hold=.37+.61*w+.38*push+.14*uShock;
 float phase=9.77*u-t*2.78+1.71*v;
 float swell=sin(phase+.37*sin(phase*.55+v))+sin(phase*1.751-.34*phase+v*1.59)*.37;
 float fold=sin(13.27*v-1.12*u+.27*swell+.38*sin(t*2.+v));
 float wrinkle=sin(28.*v+1.51*sin(4.1*v+3.*u)-.51*phase);
 float flutter=.016*swell*hold+.041*fold+.009*wrinkle;
 vec3 origin=vec3(.095*v,.767-.033*v*v,-.067+.028*v*v);
 vec3 root=(uChest*vec4(origin,1.)).xyz;
 float loose=pow(u,1.17);
 float edge=abs(v);
 float width=.184+.189*hold;
 float lengthwise=.827-.041*high-.134*push+.102*v;
 float k=1.43*u+.66*loose;
 float widen=width*(.67*u+.33*loose);
 float castLength=(.15+.238*push+.237*w+.127*high)*loose+(.106+.09*w)*u;
 float gather=(1.-smoothstep(.24,.8,u))*(.28+.69*push);
 float relief=.33*fold+.12*wrinkle-.11*v*v+.31*swell;
 P=root;
 P.x+=widen*v-(.041+.161*push)*loose+.029*sin(phase*.71)*loose+.007*fold*u+.045*(1.-exp(-6.*u));
 P.y+=(-lengthwise+flutter*.46)*u+.018*loose*swell+.021*w*fold*loose;
 P.z-=castLength+.017*relief*smoothstep(.0,.218,u)+.042*relief*u+.023*swell*loose;
 P.z+=.059*u*edge*edge-.044*u*v;
 P.x+=.027*loose*sin(3.34*u-t*.84+v)*hold;
 P+=uBreak*vec3(.18*v,.39,-.25)*u;
 driver=vec3(fold,wrinkle,swell);
 force=(.48+.53*air+.14*push+.39*uShock)*smoothstep(.02,.37,uBirth)*(1.-smoothstep(.28,.85,uBreak));
 return P;
}
void main(){
 float u=position.x,v=position.y;
 tex=vec2(u,v);
 P=drape(u,v,sheet,strength);
 Q=vec3((.08+.09*u)*v,.742-u*.687,-.071+.026*v*v-.11*u);
 vec3 tmp;float force;
 vec3 U=drape(u+.0016,v,tmp,force)-drape(max(0.,u-.0016),v,tmp,force);
 vec3 V=drape(u,v+.007,tmp,force)-drape(u,v-.007,tmp,force);
 vNormal=normalize(cross(U,V));
 gl_Position=projectionMatrix*modelViewMatrix*vec4(P,1.);
}`
const mantleF=common+`
varying vec3 vNormal;
float pulseLine(float v,float x){
 float w=clamp(fwidth(v)*.63,.0001,.1);
 return bell(v,x+w)*sqrt(x/(x+w));
}
void main(){
 vec3 N=normalize(vNormal);
 vec3 V=normalize(uViewer-P);
 float side=pow(sat(1.-abs(dot(V,N))),1.6);
 float u=tex.x,v=tex.y,t=uT;
 float rim=abs(v);
 vec3 flow=vec3(v*.489,u*.971-.062*t,.096+.011*t);
 flow+=.016*sheet;
 vec3 a=texture(uNoise,flow*.566+vec3(0.,-.056*t,.103)).rgb-.5;
 vec3 b=texture(uNoise,flow*1.147+a*.273).gbr-.5;
 float c=cloud(flow*.93+a*.326+b*.059);
 float m=cloud(flow*vec3(2.94,1.73,1.)+a*.196+b*.52);
 float l=cloud(P*.717+vec3(.091,-.053,.119)*t+a*.077);
 float stripe=cloud(P*vec3(2.17,.87,2.46)+vec3(-.026,.035,.051)*t+b*.171);
 float wave=.42*c+.38*m+.2*l;
 float fold=wave-.522;
 float thread=pulseLine(fold,.013);
 float broad=pulseLine(fold,.047);
 float alt=pulseLine(stripe-.46,.0085);
 float weft=sin(579.*v+7.*u+38.*c+21.*l)*.5+.5;
 float rail=abs(v)-.863+.036*c;
 float hem=pulseLine(rail,.0053)+.45*pulseLine(rail-.031,.013);
 float air=smoothstep(.17,.84,c);
 float flux=sat(.42*air+.37*stripe+.29*side+.22*sheet.x);
 float dusk=smoothstep(.1,.92,abs(sheet.x+.18*sheet.y));
 float bridge=.48+.69*l+.26*sheet.x;
 vec3 cyan=vec3(.014,.735,.523),mint=vec3(.35,1.,.77),gold=vec3(1.,.69,.273);
 vec3 base=mix(vec3(.001,.021,.024),vec3(.004,.127,.119),flux);
 vec3 color=base*(.42+.65*bridge)*(.39+.74*dusk)*(1.-.27*uWarm);
 color+=cyan*(.031+.062*weft+.01*uShock)*(.36+.91*flux)*(.39+.89*dusk);
 color+=mint*(.444*thread+.083*broad+.162*alt)*(.29+.46*side+.28*air)*bridge;
 color+=mix(mint,gold,.23)*(.203*hem+.091*side+.096*pow(side,4.))*(.39+.91*m);
 color+=cyan*(.052*sheet.x+.025*sheet.y)*c+mint*.072*pow(dusk,5.)*flux;
 color+=mint*(.117*pulseLine(sheet.x+.21*c-.891,.035)+.091*pulseLine(sheet.x-.97,.026))*(.1+.82*c);
 float vWind=smoothstep(26.76,28.61,uNow)*(1.-smoothstep(31.92,33.47,uNow));
 color*=1.-.48*vWind*(1.-.61*thread-.12*side)*(.68+.46*dusk);
 color+=vec3(.33,1.,.711)*vWind*(.443*thread+.161*alt+.081*hem)*(.33+.91*air)*(.26+.82*dusk);
 float en=smoothstep(.0,.124,u)*(1.-smoothstep(.24+.42*stripe,.96,u));
 en*=1.-smoothstep(.561+.179*wave,.99,rim);
 en*=smoothstep(.09,.36,length(uViewer-P));
 float alpha=sat(en*(.61+.18*side+.147*flux+.016*weft))*strength;
 gl_FragColor=vec4(max(vec3(.001),color)*(.78+.26*uShock)*uSpirit*uField,min(.951,alpha*uField));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function sheet(T,rows,cols,layers){
 const p=[],ix=[]
 for(const z of layers){
  const start=p.length/3
  for(let i=0;i<=rows;i++)for(let j=0;j<=cols;j++){
   p.push(i/rows,j*2/cols-1,z)
   if(i>0&&j>0){
    const a=start+i*(cols+1)+j
    ix.push(a-cols-2,a-cols-1,a-1,a-1,a-cols-1,a)
   }
  }
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
 geometry.setIndex(ix);return geometry
}
export function backSilk({T,common,make}){
 common.uChest={value:new T.Matrix4()};common.uSkull={value:new T.Matrix4()}
 const long=make(sheet(T,89,27,[-1,1]),form,frag,43)
 const veil=make(sheet(T,138,152,[0]),mantle,mantleF,42)
 veil.name='云肩下 · 吸收与散射'
 veil.material.blending=T.NormalBlending
 long.name='背幅 · 受风的肩后长气'
 return function(a,o,pose){
  common.uChest.value.copy(pose.chest)
  common.uSkull.value.copy(pose.skull)
  long.visible=o.atmosphere&&a.birth>.16&&a.breakup<.84
  veil.visible=o.atmosphere&&a.birth>.02&&a.breakup<.85
 }
}
