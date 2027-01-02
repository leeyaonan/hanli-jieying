import {mist} from './灵体.js'
// 云隙。在光心后方取三条不同深度的光程，离轴越远越接近未受照的夜空。
// 云层在人物所在的空间内平流，停时可绕到背后检查层次和遮挡。
const entry=`
varying vec3 vRay;varying vec2 depthAB;varying float vz;
void main(){
 vRay=position;
 vec4 view=modelViewMatrix*vec4(position,1.);
 float k=length(modelMatrix[1].xyz);
 vz=-view.z/k;
 depthAB=vec2(-projectionMatrix[2][2],projectionMatrix[3][2]/k);
 gl_Position=projectionMatrix*view;
}`
const header=mist+`
uniform float uLamp,uWell,uHasSolid;
uniform vec3 uFocus;
uniform highp sampler2D uSolid;
varying vec3 vRay;varying vec2 depthAB;varying float vz;
`
const field=header+`
uniform vec2 uStride;
float fold(vec3 x){
 vec4 n=textureLod(uNoise,x,0.);
 return dot(n,vec4(.481,.302,.16,.057));
}
float tower(vec3 x,vec3 o){
 vec3 c=.098*(textureLod(uNoise,x*.62+o,0.).agr-.5);
 vec3 y=x+c;
 vec3 e=.085*(textureLod(uNoise,y*1.5-o*.4,0.).rbg-.5);
 float cl=fold(y+.1*o);
 float mist=fold(y*2.06-e+c-.3*o);
 float smoke=fold(y*5.04+e*1.25+.08*o);
 return cl*.57+mist*.28+smoke*.15;
}
void main(){
 vec3 eye=uViewer-uSource;
 vec3 path=vRay-eye;
 float len=length(path);
 vec3 D=path/len;
 float a=dot(-eye,D);
 vec3 M=eye+a*D;
 float w=uWarm;
 float r=length(M);
 float h=smoothstep(-.12,.185,a)*(1.-smoothstep(1.14,2.617,r));
 if(h<.001)discard;
 vec3 d=M/max(r,.0001);
 // 顶部是偏金的透射，侧下方是背光团云中极窄的一道轮廓光。
 float travel=clamp(.34+.39*r,.25,.93);
 vec3 u=M+D*travel;
 float y=M.y;
 vec3 wind=vec3(-.013,.007,.004)*uT;
 vec3 q=vec3(u.x,u.y*1.16,u.z)+vec3(.213,.626,.904);
 float f=tower(q*.96+wind*.56,wind*.27);
 float g=tower(q*1.38-.053*D+.24*M+vec3(.15,.09,.42)+wind*.41,-wind*.81);
 float k=tower((q+.293*D)*.629+wind*.21,wind*.4);
 float bent=y-.049+.237*(f-.49)+.184*(g-.5)+.151*(k-.536)+.061*u.x;
 float cleft=smoothstep(-.009,.113,bent);
 float inner=smoothstep(.46,.82,.73*k+.41*f+.12*g);
 float lead=smoothstep(.296,.599,f+.46*(g-.51)+.19*(k-.5));
 float cloudline=bell(bent-.082,.139+.051*f);
 vec3 ray=normalize(M+vec3(.014,.02,.007)+.031*D);
 float beams=fold(.602*ray+.087*u+.23*wind);
 float veil=fold(.39*u+vec3(.11,.22,.4)-wind);
 float sun=exp(-dot(M-vec3(0.,.129,0.),M-vec3(0.,.129,0.))/.115);
 float band=.134+.86*sq(sat(.14+g+.3*(k-.437)));
 float core=bell(r,.207+.08*uWell+.11*abs(D.x));
 float scatter=(.013+.251*lead+.41*inner+.37*cloudline*sq(f))*(.21+sq(band));
 float focus=.14+sat(1.-1.52*r)+.25*abs(D.x)+.35*sq(veil);
 vec3 low=mix(vec3(.0011,.004,.0045),vec3(.004,.019,.019),veil);
 vec3 top=mix(vec3(.24,.116,.031),vec3(1.17,.773,.313),smoothstep(.29,.61,g+.314*(f-.5)));
 vec3 cloud=top*(.018+scatter)*(.18+3.1*sun+1.41*core);
 vec3 light=vec3(1.24,.791,.322)*(.091+1.04*sq(beams)+.43*inner)*core;
 float slit=bell(bent-.089,.015+.044*inner)*(.15+.81*sq(g));
 vec3 edge=vec3(.76,.487,.21)*slit*(.29+.59*lead)*focus;
 float shade=1.-smoothstep(-.24,-.066,bent+.078*(k-.59));
 float lining=bell(bent+.105,.057)*smoothstep(.376,.62,g+.47*(f-.49))*(.31+1.21*lead);
 vec3 veilCol=mix(low,vec3(.053,.037,.022)*(.09+sq(g)),shade);
 float side=abs(D.x);
 float pocket=.028+.236*sq(sat(.97-1.74*r))+.032*side;
 vec3 col=veilCol+cleft*(cloud+light+edge)*pocket+vec3(.084,.059,.026)*lining*(.14+.72*r);
 col=mix(veilCol,col,.73+.27*lead);
 // 结印一刻金云被推开，临台前让一圈光晕先染上暖色。


 float high=smoothstep(-.466,-.247,y);
 col+=vec3(.002,.034,.034)*sat(.27+.83*veil)*(1.-cleft);
 col+=vec3(1.17,.594,.212)*(.034+.089*w)*bell(r,.147+.042*side)*(.21+.69*beams);
 col+=vec3(.112,.066,.017)*w*bell(r,.58)*(.12+.42*sq(lead)+.31*inner);
 col*=mix(vec3(1.),vec3(.052,.066,.072),w*(1.-.14*side));
 // 远处的日柱穿过云隙。视线从侧面穿过时，两重幔影间出现较宽的暖光。
 float farAngle=smoothstep(.14,.81,side);
 float overcast=smoothstep(-.25,.077,y+.32*(f-.45));
 float horizon=smoothstep(-.287,.19,bent);
 float shaft=bell(length(M.xz+vec2(.046,.073)),.31+.19*g);
 float topGlow=smoothstep(.6,1.68,length(eye))*farAngle;
 float track=smoothstep(7.6,10.65,uNow)*(1.-smoothstep(13.69,15.21,uNow));
 float godLight=sat(.62*track+.153*topGlow+.043*side);
 vec3 rayUV=u*vec3(.66,.036,.63)+wind*.12;
 vec4 flicker=textureGrad(uNoise,rayUV,dFdx(rayUV)/uStride.x,dFdy(rayUV)/uStride.y);
 float lightCast=sq(.414+.31*flicker.r+.47*flicker.g+.099*flicker.b);
 vec3 skylight=vec3(1.,.654,.256)*mix(.29,1.713,sq(g));
 col+=skylight*(.476*shaft*lightCast*(.043+.79*horizon)+.411*cleft*sq(lead)+.113*lining+.078*overcast)*godLight;
 // 背后上方留下日柱。其根部更宽，成形时照到云谷，展臂后掠过身侧。
 float wide=smoothstep(.63,1.71,length(eye));
 float highSun=sat(.97*track+.77*smoothstep(26.18,27.87,uNow)*(1.-smoothstep(32.83,34.74,uNow)));
 float valley=sat(highSun+smoothstep(41.86,43.4,uNow)*(1.-smoothstep(44.33,46.3,uNow)));
 float crownY=smoothstep(-.66,.09,y+.37*(g-.38));
 float dustShade=bell(M.y+.038,.067)*(.39+lead);
 float radial=length(M.xz-vec2(-.012,-.009));
 float shaft0=bell(radial,.168+.147*wide);
 float shaft1=bell(radial-.041,.047+.021*wide)*(.243+.64*k);
 float reed=.21+.28*sq(flicker.x)+1.13*sq(flicker.y)+.62*pow(flicker.a,4.);
 float reach0=.19+.57*overcast+.48*lining+.19*sq(beams);
 float breaks=smoothstep(.184,.796,.81*g+.52*lead+.19*inner-.13);
 vec3 daybreak=mix(vec3(.183,.119,.043),vec3(.946,.716,.283),.68*lead+.31*f);
 col+=daybreak*valley*(.27+.33*track)*(shaft0*(.73*reed+.18)*(.23+1.42*reach0)+.417*shaft1)*crownY*(.21+.84*breaks);
 col+=vec3(.266,.184,.061)*valley*bell(radial,.89)*(.33*lining+.163*crownY+.17*sq(dustShade))*wide;
 col+=vec3(.114,.084,.041)*valley*(.28+.91*lead)*overcast*sq(bell(r,.77));
 col+=vec3(.106,.227,.293)*valley*wide*shade*.27*sq(shaft0+.14);
 float closeup=1.-smoothstep(.68,1.77,length(eye));
 float far=smoothstep(1.3,2.42,length(eye));
 float reach=bell(r,.56+.64*side+.31*uWell+.65*far);
 float fill=sat(.061+reach*(.61+.53*closeup+.16*side)+.12*cleft);
 float alpha=(1.-.22*w-.109*side+.176*valley)*fill*max(high,valley*crownY)*(.76+.19*cleft+.094*closeup)*(1.-.82*uShock);
 alpha*=smoothstep(2.2,7.61,uNow)*(1.-smoothstep(43.11,46.916,uNow));

 // 让受光退到人物后面，保留宽暗边。细窄的竖光在周围山谷上方折回。
 float orbit=smoothstep(26.68,27.57,uNow)*(1.-smoothstep(32.82,33.54,uNow));
 float glance=smoothstep(32.8,33.16,uNow)*(1.-smoothstep(34.98,35.61,uNow));
 float center=bell(r,.26);
 float red=valley*(1.-track);
 float holdA=smoothstep(16.53,17.288,uNow)*(1.-smoothstep(17.81,18.046,uNow));
 col+=vec3(1.04,.69,.29)*holdA*(.17+.92*lead+.47*sq(f))*(.011+.037*overcast+.18*sun+.091*lining);
 col=mix(col,vec3(.002,.005,.009)+col*vec3(.268,.428,.512),.84*red);
 vec3 channel=vec3(.616,.371,.097)*(.173+.79*sq(flicker.g)+.491*pow(flicker.r,5.));
 float smallCore=bell(length(M.xz+vec2(-.009,.024)),.117);
 float drop=.053+.481*smoothstep(-.371,.171,y)+.19*sq(f);
 col+=channel*(.312+.48*track)*drop*smallCore*valley;
 col+=vec3(.001,.011,.014)*orbit*(.47+f)*horizon;
 col*=1.-.73*glance*(1.-.32*center);
 alpha=mix(alpha,max(alpha,(.83*glance+.57*orbit+.48*w)*(.76+.23*high)),.926);
 alpha*=1.-smoothstep(43.11,46.916,uNow);
 float glaze=smoothstep(17.76,18.038,uNow)*(1.-smoothstep(18.2,18.66,uNow));
 col=mix(col,vec3(.007,.021,.087)+vec3(.016,.092,.121)*f+.057*g*vec3(.349,.271,.834),glaze);
 alpha=mix(alpha,.91,glaze);
 // 日柱后部的暗云有更长的水平走向。
 float opening=smoothstep(4.42,8.68,uNow)*(1.-smoothstep(13.46,14.83,uNow));
 float arcY=y+.027*(f-.49);
 vec3 cloudFront=vec3(.117,.791,.587)*(.03+.167*lead+.23*sq(k))*(.41+.41*cleft);
 vec3 wav=textureLod(uNoise,u*vec3(.24,.46,.33)+wind*.451,0.).rgb-.5;
 vec3 strip=u*vec3(.366,.558,.357)+.363*wind+.093*wav+.051*(f-.48);
 float strata=fold(strip+vec3(.489,.16,.21)+.058*vec3(f,g,k));
 float gauze=fold(strip*vec3(1.046,1.781,1.047)+.091*strata+.073*wav);
 float veil0=smoothstep(.377,.67,.413*strata+.36*gauze+.216*f+.161*k-.039);
 float verge=bell(arcY-.03,.19+.173*f);
 float radial0=bell(radial,.106+.083*wide);
 float top0=smoothstep(-.67,.298,y+.29*(g-.52));
 float pillar=.49+.39*sq(k)+.73*sq(flicker.r);
 vec3 dusk=mix(vec3(.001,.004,.006),vec3(.013,.031,.039),sat(gauze+.26*lead));
 vec3 honey=vec3(.981,.626,.249)*(.026+.52*sq(veil0)+.49*sq(gauze)+.23*strata);
 vec3 dawn=dusk+honey*(.042+.42*top0*top0)*(.19+.26*sq(veil0)+.31*verge);
 dawn+=vec3(1.06,.694,.288)*(.47+.61*veil0)*radial0*pillar*(.036+.567*top0);
 dawn+=vec3(.061,.178,.227)*bell(y+.2,.33)*(.26+.52*sq(lead))*(.41+.47*verge);
 dawn+=vec3(.073,.327,.367)*(.38+.56*sq(strata))*(.13+.41*beams)*bell(r,.293);
 col=mix(col,dawn,opening*.89);
 alpha=mix(alpha,.93*sat(.716+.429*high),opening*.87);
 float recede=smoothstep(42.,43.38,uNow)*(1.-smoothstep(47.31,48.12,uNow));
 col=mix(col,dusk+vec3(.621,.394,.173)*(.14+.39*top0)*bell(radial,.293)*(.34+.51*strata),recede);
 alpha=mix(alpha,.674*sat(.619+.41*top0),recede);
 float seated=smoothstep(33.84,35.48,uNow)*(1.-smoothstep(41.86,43.51,uNow));
 float silk0=bell(M.x,.36+.41*abs(M.y))*top0;
 float crown0=bell(r,.342);
 alpha=mix(alpha,.843,clamp(seated*.69+.71*recede,0.,1.));
 col=mix(col,vec3(.003,.009,.011)+vec3(.227,.093,.036)*(.11*sq(lead)+.21*beams)*(.12+.46*crown0+.33*sq(k)),seated*.89);
 col+=vec3(.317,.184,.047)*recede*silk0*silk0*sq(veil0);
 // 形体出云时用薄暖柱跨过横云。绕到肩后，日柱分成两股，避免逆光团盖住发尾。
 float seatedLift=bell(radial,.124+.086*wide);
 float lineA=bell(M.x+.11*M.y-.036,.064);
 float lineB=bell(M.z-.113*M.y+.031,.034);
 float wall=(.2+.423*sq(flicker.x)+.64*sq(flicker.b)+.63*sq(flicker.g));
 float rayA=.24+1.27*smoothstep(-.207,.47,y);
 float sweep=smoothstep(4.1,6.92,uNow)*(1.-smoothstep(10.51,11.47,uNow));
 col*=1.-.486*opening-.136*sweep;
 col+=vec3(.061,.083,.023)*sweep*verge*sq(lead);
 col+=vec3(1.073,.802,.419)*sweep*(.061+.119*sq(flicker.y)+.174*sq(veil0))*smoothstep(-.04,.09,y);
 col+=vec3(.921,.621,.236)*track*rayA*(.062+.347*seatedLift*wall+.29*lineA*.63*shaft0+.296*lineB*shaft0)*(.436+.79*sq(veil0));
 col+=vec3(1.142,.762,.327)*orbit*(.41+.61*top0)*(.077+.34*seatedLift*wall+.176*lineA*shaft0)*(.237+.781*sq(veil0));
 col+=vec3(.917,.655,.312)*(.18+.38*sq(lead))*glance*(.11+.87*seatedLift);
 float close0=smoothstep(13.94,15.09,uNow)*(1.-smoothstep(16.87,17.66,uNow));
 float call0=smoothstep(23.27,24.18,uNow)*(1.-smoothstep(26.67,27.81,uNow));
 float edge0=smoothstep(.113,.396,r-.052*veil0);
 float edgeCloud=bell(y-.155,.066+.022*g)*(.07+.416*lead+.47*sq(veil0));
 col*=1.-.74*edge0*(close0+call0);
 float under0=smoothstep(.097,.239,r-.04*(veil0-.4))*(close0+call0);
 col=mix(col,vec3(.002,.013,.012)*(.24+lead+.31*sq(strata)),under0*.82);
 alpha=mix(alpha,.967,under0);
 col+=vec3(.079,.32,.367)*call0*bell(r,.11)*(.37+sq(veil0));
 col+=vec3(.013,.091,.087)*close0*bell(r,.143)*(.391+.67*sq(lead));
 col+=vec3(1.17,.66,.246)*(close0+.891*call0)*edgeCloud*(.476+.69*verge)*bell(radial,.191);
 float turning=smoothstep(32.08,33.27,uNow)*(1.-smoothstep(34.48,35.44,uNow));
 col*=mix(vec3(1.),vec3(.881,.747,.557),turning);
 col*=mix(vec3(1.),vec3(.883,.776,.847),sweep);
 col*=1.-.27*sat(call0+close0)-.34*opening*(1.-radial0);
 col+=vec3(1.,.617,.18)*(.13+.41*sq(veil0))*bell(y-.104,.084)*bell(radial,.14)*opening;
 gl_FragColor=vec4(col*uSpirit*vec3(1.,.891,.78),alpha*h*uField);
}`
// 山体、树梢等遮挡在原像素位置取值，不进入层云插值。
const sky=header+`
uniform highp sampler2D uRadiance;
uniform vec2 uView;
void main(){
 vec3 eye=uViewer-uSource;
 vec3 path=vRay-eye;
 float len=length(path);
 vec3 D=path/len;
 float a=dot(-eye,D);
 float r=length(eye+a*D);
 vec4 light=texture(uRadiance,gl_FragCoord.xy/uView);
 float alpha=light.a;
 float z0=a+clamp(.34+.39*r,.25,.93);
 float z=max(.001,z0*vz/len);
 if(uHasSolid>.5){
  float raw=texelFetch(uSolid,ivec2(gl_FragCoord.xy),0).r;
  float cut=depthAB.y/min(-1.e-8,(2.*raw-1.)-depthAB.x)*len/vz;
  alpha*=smoothstep(-.38,.31,cut-z0);
  z=max(.001,min(z0,.999*cut)*vz/len);
 }
 gl_FragDepth=.5+.5*(depthAB.x+depthAB.y/z);
 gl_FragColor=vec4(light.rgb,clamp(alpha,0.,.96));
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function cloudlight({T,lightField,make}){
 const dome=make(new T.SphereGeometry(3.0,44,27),entry,sky,26.6)
 dome.name='光后层云 · 透日'
 dome.material.side=T.BackSide
 dome.material.blending=T.NormalBlending
 // 导演远景里细小的云纹会直接落在像素上，保留逐像素取样。
 lightField(dome,field,u=>u.uTerrace.value?2:1)
 return function(a,opts,{source},t){
  dome.position.copy(source)
  dome.visible=opts.atmosphere&&t>2.2&&t<48.13
 }
}
