import {groom} from './拢鬓.js'
// 以母版贴发球面的真实半径为基线。沿顶分缝向后收，发际微短，头顶有长、短两层弧。
// 头部刚性区直接乘母版 Head 矩阵。风只影响脱出拱面的细梢，不在屏幕上写线。
import {profile} from './冠径.js'
import {mist,combed} from './灵体.js'
const vert=mist+`
uniform mat4 uSkull;
uniform float uH,uLamp;
attribute vec3 slant;
attribute vec4 lock;
attribute vec3 seed;
varying vec2 uvS;
varying vec4 beam;
varying vec3 pole;
varying vec3 litLock;
void main(){
 float u=lock.x;

 vec3 p=(uSkull*vec4(position,1.)).xyz;
 vec3 tangent=normalize(mat3(uSkull)*slant);
 vec3 radial=normalize(mat3(uSkull)*((position-vec3(0.,.917,.012))*vec3(1.45,.92,1.)));
 float arch=pow(max(.0,sin(3.14159*u)),1.6);
 float sway=sin(uT*(1.87+.31*seed.x)+u*6.3+seed.z*7.1);
 float wisp=arch*abs(lock.w)*uGust*uWind;
 p+=wisp*(.0017*radial*sway+vec3(-.00052,.00091,-.0028));
 vec3 dir=normalize(uViewer-p),ax=cross(dir,tangent);
 float len=length(ax);
 vec3 wing=ax/max(.01,len);
 float side=lock.y;
 vec4 v=modelViewMatrix*vec4(p,1.);
 float z=-v.z/length(modelMatrix[0].xyz);
 float px=z/(projectionMatrix[1][1]*max(120.,uH));
 float size=lock.z*(.007+.769*pow(max(0.,sin(3.14159*u)),.61));
 float r=max(px*1.77,size);
 vec3 pos=p+side*r*wing;
 uvS=vec2(u,side);
 float solar=1.-smoothstep(.013,.156,length(uSource-p));
 float scatter=1.-abs(dot(dir,radial));
 litLock=vec3(step(lock.w,0.),seed.x,smoothstep(.16,.83,abs(dot(dir,normalize(mat3(uSkull)*vec3(1.,0.,0.))))));
 vec3 emerald=vec3(.006,.254,.169),white=vec3(.657,1.,.91);
 float q=seed.x;
 float crest=.19+.79*sq(sat(.73+.54*dot(radial,normalize(vec3(.1,.7,.4)))));
 float hilite=.52+.48*sin(9.31*u+seed.z*6.31+sway*.11);
 vec3 col=mix(emerald,white,sat(.131+sq(q)*.82+.126*scatter+.211*hilite));
 col*=.253+.671*crest*sq(q)+.148*hilite+.219*scatter+.284*solar;
 col*=mix(vec3(.89,1.,1.),vec3(.468,.853,.601),uWarm);
 float hold=smoothstep(12.31,14.11,uNow)*(1.-smoothstep(17.3,18.16,uNow));
 col+=vec3(.32,1.,.82)*(.29+seed.y)*sq(scatter)*.47*uLamp;
 float back=smoothstep(.085,.21,abs(dir.x));
 float solarWind=smoothstep(.044,.116,abs(dir.z-.99));
 float root=smoothstep(.934,.977,position.y)*(1.-smoothstep(.021,.075,position.z));
 col*=mix(1.28,.634,sat(root+.52*back))*mix(.74,.61,hold);
 col+=vec3(.114,1.,.781)*pow(crest,2.71)*sq(hilite)*(.147+.69*q)*(.28+.63*hold);
 col=mix(vec3(.002,.036,.024)*(.56+.68*crest),col,smoothstep(.19,.69,q));
 float power=smoothstep(.056,.27,z)*smoothstep(.03,.61,len)*min(1.,size/r);
 float joined=smoothstep(.012,.119,density(p,position))*(1.-smoothstep(.291,.646,uBreak));
 float peak=bell(position.y-.963,.034)*smoothstep(.031,.074,position.z);
 float group=smoothstep(.014,.039,abs(position.x));
 vec3 jade=vec3(.001,.19,.113);
 float tangle=textureLod(uNoise,position*5.3+vec3(.16,.11,.37),0.).g;
 col=mix(col,jade*.23,.42*peak*sat(1.27-q*1.16-.51*hilite));
 col*=mix(1.,.62+.56*tangle,.32+.68*peak);
 float life=1.-.32*group*peak*pow(q,1.49);
 float flare0=bell(position.y-.964,.022)*smoothstep(.019,.071,position.z);
 col+=vec3(.187,1.,.677)*(.12+.72*sq(q)+.21*hilite)*(.21+1.06*flare0)*(.22+.32*tangle+.61*hold);
 col+=vec3(.917,1.31,1.097)*(.03+.91*sq(q)*crest)*(.054+.291*flare0+.46*hold);
 col*=1.-.27*uWarm*(.23+.53*back);
 float tinge=.61+.46*smoothstep(.27,.69,tangle);
 col*=1.-.406*hold*peak-.14*peak-.12*group*peak;
 col*=.58+.31*tinge+.11*hilite;
 col+=vec3(.14,.87,.61)*(.38*sq(q)+.14*hilite)*tinge*(.29+.67*solar);
 col*=mix(1.,.13+.72*smoothstep(.17,.611,q),.83*peak);
 col*=.37+.63*smoothstep(.037,.297,u);
 float bow0=smoothstep(3.52,5.41,uNow)*(1.-smoothstep(10.87,13.61,uNow));
 float wave=sin(427.*position.x+107.*position.z+.391*seed.x);
 vec3 aurora=mix(vec3(.003,.064,.051),vec3(.641,1.36,1.092),smoothstep(.16,.72,q-.23*wave));
 col=mix(col,aurora*(.174+.126*hilite+.473*sq(q)+.373*scatter),bow0);
 power*=1.-.261*bow0;
 beam=vec4(col,power*joined*(.69+.26*seed.y)*life);
 pole=position;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,1.);
}`
const frag=mist+combed+`
varying vec2 uvS;
varying vec4 beam;
varying vec3 pole;
varying vec3 litLock;
void main(){
 float u=uvS.x;
 float a=noise3(pole*13.+vec3(.08,-.05,.043)*uT);
 float b=texture(uNoise,pole*28.61).g;
 float weight=beam.a*(1.-smoothstep(.31,.983,abs(uvS.y)))*smoothstep(.0,.037,u)*(1.-smoothstep(.76,1.,u));
 float glint=pow(texture(uNoise,pole*19.1+vec3(.12,-.024,.059)*uT).a,12.);
 float turn=smoothstep(.023,.057,abs(pole.x))*(1.-smoothstep(.939,.962,pole.y));
 float light=clamp(dot(beam.rgb,vec3(.13,.59,.18)),.0,1.17);
 vec3 col=silkgate(pole,.43,turn,glint*uDust)*(.49+.58*light+.41*sq(b));
 col=mix(col,beam.rgb*(.43+.44*b),.31)*(1.-.41*uWarm);
 col+=vec3(.43,1.,.83)*pow(a,15.)*(.42+.61*light)*uDust;
 weight*=.46+.231*light;
 col*=uSpirit;
 if(litLock.x>.5){
  float shade=litLock.y;
  float phase=2.56*cos(13.47*shade+.46)+.61;
  float spec=pow(sat(.5+.5*cos(7.81*u+.91*phase+.63*shade)),3.);
  float streak=pow(smoothstep(.22,.86,shade),1.81);
  float root=smoothstep(.006,.26,u);
  float edge=bell(u-.34,.231);
  float body=texture(uNoise,pole*.81+vec3(0.,.008*uT,.112)).b;
  float hot=pow(texture(uNoise,pole*21.7+vec3(.011,-.027,.019)*uT).g,11.);
  float newDay=1.-smoothstep(11.7,13.4,uNow);
  vec3 dark=vec3(.00053,.0168,.0127);
  vec3 green=vec3(.017,.573,.286);
  vec3 light=vec3(.399,1.176,.91);
  vec3 gleam=mix(green,light,sat(.131+.57*shade+.331*spec-.19*uWarm));
  vec3 paint=dark+gleam*(.14+.316*body+.31*spec+.21*edge)*(.04+.94*streak)*(.21+.83*root);
  paint+=light*(.113+.82*spec+.211*body)*sq(streak)*(.13+.39*root+.22*edge+.267*newDay);
  paint+=vec3(1.,1.47,1.223)*(hot+.81*glint)*(.09+.48*shade)*uDust;
  // 丝脊顺光被照亮，星屑在绺间闪烁。前端不压出一条规整分线。
  float headOn=1.-litLock.z;
  float lift=texture(uNoise,pole*vec3(7.311,8.16,7.71)+uT*vec3(.027,-.093,.033)).a;
  float cloud=texture(uNoise,pole*vec3(11.16,9.1,11.8)).g;
  float spark=pow(texture(uNoise,pole*42.16).g,9.);
  float knot=smoothstep(.913,.96,pole.y);
  paint*=1.-.14*uWarm-.27*headOn*knot;
  paint+=mix(green,light,.61)*(.16+.081*shade+.417*sq(lift)+.17*sq(cloud))*headOn*(.29+.66*root)*(.7+.3*knot);
  paint+=vec3(.977,1.381,1.161)*(.96*spark+.69*hot+.92*glint)*(.27+.79*headOn)*uDust;
  paint+=vec3(.067,.441,.196)*(.077+.841*newDay+.266*litLock.z)*(.14+.61*streak);
  paint*=.71+.24*lift+.33*cloud;
  // 额前弧面承接移动的逆光。同束根部深，外层略亮，发丝中段随抬首略过高光。
  float frontRise=smoothstep(.029,.079,pole.z)*smoothstep(.921,.956,pole.y);
  float strandLight=pow(sat(.451+.53*sin(7.17*u+4.71*shade+.45*uT+1.73*lift)),5.);
  float ink=smoothstep(.18,.83,shade-.078*cloud+.062*cos(8.41*u+phase));
  paint*=1.-frontRise*(.247+.532*(1.-ink)+.125*uWarm);
  paint+=light*frontRise*(.084+.451*strandLight+.097*hot)*pow(ink,2.81)*(.86-.19*uWarm);
  col=paint*uSpirit;
  weight=min(.953,weight*(2.13+.85*litLock.z+.761*streak+.33*(1.-ink))*(.71+.67*cloud));
 }
 // 俯身时，收向发簪的实发分出错开的亮脊。由低头过渡到正视后回到常规受光。
 if(uTerrace>.5&&uNow<10.19){
  float lift=smoothstep(3.17,4.41,uNow)*(1.-smoothstep(7.51,10.19,uNow));
  float tide=lift*smoothstep(.907,.966,pole.y);
  float spin=atan(pole.y-.917,pole.z-.012);
  float bend=spin+1.21*atan(pole.x,pole.y-.879);
  float sweep=853.*pole.x+1.61*bend+1.63*sin(226.*pole.x+1.3*bend)+1.17*litLock.y;
  float comb=.481*sin(sweep)+.34*cos(1.77*sweep+spin)+.29*sin(.31*sweep+.31*spin);
  float divide=smoothstep(-.64,.91,comb+.81*(litLock.y-.5)+.16*(a-.5));
  col*=1.-tide*(.674-.568*divide);
  col+=vec3(.123,.697,.48)*tide*divide*(.074+.52*glint*uDust);
  weight*=1.-.091*tide;
 }
 gl_FragColor=vec4(col,weight);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function value(x,y) {
 const {a,b,r}=profile
 const to=(d,[u,v],n)=>Math.min(n-1.00001,Math.max(0,(d-u)*(n-1)/(v-u)))
 const t=to(x,a,r.length),s=to(y,b,r[0].length)
 const i=t|0,j=s|0,A=t-i,B=s-j
 const g=k=>r[k][j]+B*(r[k][j+1]-r[k][j])
 return ((1-A)*g(i)+A*g(i+1))*.0001
}
export function crown({T,common,make,random}){
 const rng=random(18897),geom=new T.BufferGeometry()
 const pos=[],d0=[],arc=[],indexes=[],grain=[]
 const sat=v=>Math.max(0,Math.min(1,v))
 const segments=43
 for(let side of [-1,1])for(let lock=0;lock<57;lock++){
  const along=(lock+.25*rng())/57
  const az=.721*along+.49*along**3
  const rc=1.-sat((along-.65)/.34)
  const loft=.00071+.00177*rng()**2
  const open=.063+.151*rng()
  const shade=rng()
  const root=.444+.118*Math.sin(Math.PI*along)-.437*along**4
  const end=2.11+.611*rng()
  const wave=rng()*Math.PI*2
  for(let i=0;i<8;i++){
   const lift=(i===0?.0017+.0038*rng():.0012*rng())+loft
   const start=root-.065*rng()-.063*rc
   const beta0=az+.020*(rng()-.5)
   const stop=start+(end-start)*(i===1?.44+.43*rng():.91+.09*rng())
   const width=.000137+.00032*rng()**2
   const seed=[sat(.71*shade+.4*rng()),rng(),wave]
   const Q=[]
   for(let j=0;j<=segments;j++){
    const t=j/segments,theta=start+(stop-start)*t
    const push=Math.sin(Math.PI*t)
    const sweep=(.52+.48*Math.sin(3.3*t+.9))*Math.pow(push,.47)
    const x=beta0+(open+.043*Math.sin(t*4.1))*sweep*(.49+.61*rc)+.062*Math.sin(5.86*t+wave)*push
    const a=theta+.029*Math.cos(5.1*t+wave)*push
    const b=side*(x*(1.-.43*t*t)+.013*Math.sin(t*12+seed[2])*push)
    const swell=lift*Math.pow(Math.max(0.,Math.sin(Math.PI*Math.pow(t,.69))),1.42)
    const k=value(a,b)+(swell-.00111+.00055*Math.sin(t*14.1+wave)+.0031*rc*Math.exp(-((t-.133)**2)/.0118))/.073
    const u=Math.cos(b)*k
    Q.push([.052*Math.sin(b)*k,.917+.080*u*Math.sin(a),.012+.073*u*Math.cos(a)])
   }
   const offset=pos.length/3
   for(let j=0;j<=segments;j++){
    const a=Q[Math.max(0,j-1)],b=Q[Math.min(segments,j+1)]
    for(const s of [-1,1]){
     pos.push(...Q[j]);d0.push(b[0]-a[0],b[1]-a[1],b[2]-a[2])
     arc.push(j/segments,s,width,lift*120);grain.push(...seed)
    }
    const u=offset+2*j
    if(j>0)indexes.push(u-2,u-1,u,u,u-1,u+1)
   }
  }
 }
 // 在刚性头区补齐两道发际，一道由前额挑起，一道连住发簪和后髻。
 // 03 在 y=912–946 mm、z=-63.43 至 -38.94 mm，02 的端点在其上方。二者均为 Head 满权。
 // 以实际贴发面的球径为界，把侧束压回发壳附近。前端鬓丝可离开壳面。
 function settle(v,loose,loft){
  const dx=v.x/52,dy=(v.y-917)/80,dz=(v.z-12)/73
  const rho=Math.hypot(dx,dy,dz)
  const R=value(Math.atan2(dy,dz),Math.asin(dx/rho))+loft/73
  if(R>=rho)return v
  const k=(1-loose)*R/rho+loose
  v.x*=k;v.y=917+(v.y-917)*k;v.z=12+(v.z-12)*k
  return v
 }
 const draw=(Q,width,shade,wind)=>{
  const start=pos.length/3,seed=[shade,rng(),rng()*6.283]
  for(let j=0;j<=segments;j++){
   const l=Q[Math.max(0,j-1)],r=Q[Math.min(segments,j+1)]
   for(const k of [-1,1]){
    pos.push(...Q[j]);d0.push(r[0]-l[0],r[1]-l[1],r[2]-l[2])
    arc.push(j/segments,k,width,wind);grain.push(...seed)
   }
   const m=start+2*j
   if(j)indexes.push(m-2,m-1,m,m,m-1,m+1)
  }
 }
 for(const side of [-1,1]){
  // 从真实发际向后贴头梳。靠中的两束比外侧高，末段掩入发壳。
  // 在中缝补一层斜拢的小发绺。根端贴住额心，反折处自然形成一高一低两瓣。
  for(let j=0;j<204;j++){
   const h=rng(),salt=rng(),v=rng(),tone=rng(),b=(j+rng())/204
   const A=side*(.69+9.7*b+1.43*(v-.53))
   const top=991.+3.7*h+2.7*Math.sin(3.41*b+.3*side)-3.*b
   const blade=side*(9.1+b*7.83+1.8*h)
   const line=new T.CatmullRomCurve3([
    [A*.57,945.8+4.3*b,77+1.32*h],[A*.89,955.+1.8*h,81.+2.7*v],
    [A*1.12+1.7*side,966.+2.3*h,81.-1.6*b+2.4*v],[.7*A+.46*blade,980+2.8*v,72.+2.3*h],
    [.43*A+.89*blade,top-2.9,58+4.1*h],[.68*A+.56*blade,top,40.+8.9*v],
    [.71*A-.151*blade,top-.44,21.7+7.4*v],[.16*A-.47*blade,top-4.8,-.91-3.8*v],
    [A*.51,979.73,-23.2]
   ].map(p=>new T.Vector3(...p)))
   const Q=[]
   for(let k=0;k<=segments;k++){
    const u=k/segments, t=u*(.84+.16*h),p=line.getPoint(t)
    const w=Math.sin(u*3.14159)
    p.x+=w*(2.78*Math.cos(7.23*t+salt*6.28)+1.24*Math.sin(12.11*t+h*6.28))
    p.z+=w*(1.41*Math.sin(5.42*t+salt*5.2)+.647*Math.cos(24.87*t+5.*h))
    p.y+=w*(2.11*Math.sin(9.67*t+h*6.1)+2.1*salt)
    settle(p,.39,1.23+1.97*h)
    Q.push(p.multiplyScalar(.001).toArray())
   }
   draw(Q,.000121+.00026*v,.151+.841*tone,.171)
  }
  for(let j=0;j<158;j++){
   const t=(j+rng())/158, turn=rng(),h=.000079+.000219*rng()
   const x0=.0321*t-.00211*(1.-t), y0=.9447+.00491*Math.sin(Math.PI*t)-.0025*t+.0039*rng()
   const Q=[],rise=.0041*turn+.0027*Math.sin(23*t+side*.84)-.0182*t**1.49
   const arc=new T.CatmullRomCurve3([
    [x0,y0,.0769-.011*t*t],[x0+.0009+.0016*turn,.955+.26*rise,.0811-.0137*t*t],
    [x0+.0041+.0031*turn,.9663+.65*rise,.0811-.0163*t*t],[x0+.0081+.0011*turn,.9795+rise,.0721-.022*t*t],
    [x0+.006,.9863+rise,.055-.023*t*t],[x0+.009,.9871+rise,.031-.019*t*t],
    [x0+.006,.963,.013]
   ].map(([x,y,z])=>new T.Vector3(side*x,y,z)))
   for(let k=0;k<=segments;k++){
    const u=k/segments,p=arc.getPoint(u)
    p.x+=side*.0027*Math.sin(6.84*u+turn*2.4+side*.71+.26*Math.sin(44*t))*Math.sin(3.14159*u)
    p.z+=.00331*(.31+turn)*Math.sin(3.14159*u)
    Q.push(p.toArray())
   }
   draw(Q,h*(1.+.23*Math.sin(45*t)),.16+.763*rng()+.061*Math.cos(t*42.1),.099)
  }
  // 外鬓在眉尾前垂落，几股亮丝另从太阳穴沿耳顶并向簪根。
  const sweeps=[
   [43,3.31,1.04,[[1,949,75],[5,962,81],[16,972,78],[27,968,72],[36,954,67],[41,935,59],[42,913,54],[41,894,49],[41,872,48]]],
   [41,2.16,1.07,[[13,960,74],[23,970,73],[34,962,72],[40,952,65],[44,938,50],[45,912,43],[43,896,41]]],
   [9,1.02,.59,[[3,947,78],[9,960,84],[16,966,82],[23,958,77],[29,944,78],[31,925,73],[33,908,64]]],
   [54,2.9,1.3,[[22,965,68],[31,978,63],[38,978,53],[43,974,34],[44.5,970,11],[40,967,-10],[34,959,-27],[26,952,-41],[9,942,-50]]],
   [68,3.9,1.47,[[31,953,54],[40,961,49],[46,964,38],[49,963,20],[49,961,5],[45,958,-15],[36,954,-31],[24,950,-42],[7,939,-50]]],
   [63,3.5,1.62,[[36,935,47],[43,950,48],[47,953,36],[50,954,18],[50,951,3],[46,951,-12],[36,949,-31],[26,945,-42],[9,941,-49]]],
   [49,2.9,1.03,[[38,932,35],[46,940,37],[49,944,28],[50,945,12],[48,946,-6],[41,944,-22],[24,944,-42],[12,938,-47]]],
   [33,2.3,.81,[[26,961,49],[34,982,39],[35,985,23],[33,984,2],[26,978,-24],[17,964,-38],[7,944,-49]]]
  ]
  for(const [ix,[n,spread,radius,points]] of sweeps.entries()){
   const guide=new T.CatmullRomCurve3(points.map(([x,y,z])=>new T.Vector3(x*side,y,z)))
   for(let j=0;j<n;j++){
    const Q=[],off=(j+rng())/n-.5,phase=rng()*6.28,deep=rng()-.5
    const displace=spread*(.49+1.3*rng())
    const free=ix<3
    const root=(free?.037:.129)*rng()
    const length=free?(side>0?.768:.859)+.124*rng():.94+.06*rng()
    for(let k=0;k<=segments;k++){
     const t=k/segments,u=root+(length-root)*t
     const v=guide.getPoint(u),sweep=Math.sin(3.14159*t)
     const b=displace*(off*1.4+.17*Math.cos(t*7.1+phase))
     v.x+=side*(free?b+.7*Math.sin(8*t+phase):displace*deep)*sweep
     v.y+=(free?3.7*deep+side*2.24:b*1.91+.39*Math.sin(12*t+phase))*sweep
     v.z+=(free?displace*deep*1.41:1.1*Math.cos(8*t+phase))*sweep
     if(v.y>930)settle(v,free?.13:.038,.31+.89*Math.sin(t*3.14159)+.81*deep+.23*Math.cos(11*t+phase))
     Q.push(v.multiplyScalar(.001).toArray())
    }
    const lit=(free?.374:.48)+.28*Math.cos(12*off+ix*.4)+.42*deep
    draw(Q,radius*(.000149+.00045*rng()**1.8),Math.max(.02,Math.min(1.,.27*rng()+lit*.79)),free?.62:.105)
   }
  }
  // 鬓束细分。发际细梢向后攀起，外缘顺颞侧下垂。两边分缝有少许错位。
  for(let j=0;j<91;j++){
   const q=(j+rng())/91,n=rng(),b=rng(),luck=rng(),A=n-.5
   const root=1.5+q*14
   const top=970+2.3*Math.sin(4.73*q+.79*side)-4.7*q+3.8*A
   const guide=new T.CatmullRomCurve3([
    [root,946+5.3*q+1.1*side,77-3.9*q],[root+3.7,959+2.6*A,81.2-4.*q],
    [16+8*q,top,78-7*q],[27+4*q,top-1-2.1*q,74-7*q],
    [36+2.1*q,960-3.2*q,71-7*q],[39.8+2.7*q,942,65.5-4*q],
    [41.6+2.3*q,921,58.4-6.1*q],[40.1+4.5*q,895,54-11.2*q],[41+2*q,855+24*n,51-4*q]
   ].map(([x,y,z])=>new T.Vector3(side*x,y,z)))
   const Q=[],freq=4.4+b*6.1,stop=.714+luck*.277
   for(let k=0;k<=segments;k++){
    const t=k/segments,p=guide.getPoint(t*stop),wave=Math.sin(t*3.14159)
    p.x+=side*wave*(1.87*A+.93*Math.sin(freq*t+n*5.73))
    p.z+=1.37*A+wave*(4.16*b+.49*Math.sin(freq*1.27*t+luck*7.))
    p.y+=1.11*wave*Math.cos(t*9.87+4.21*b)
    if(p.y>940)settle(p,.38,1.31+2.47*n)
    Q.push(p.multiplyScalar(.001).toArray())
   }
   draw(Q,.000142+.000341*luck,luck<.19?.11:.431+.526*b,.27)
  }
  for(let j=0;j<71;j++){
   const q=(j+rng())/71, rad=(q-.5)*.007, spread=rng(), light=rng()
   const guide=new T.CatmullRomCurve3([
    [.006,.940,-.048],[.0082,.9434,-.058],[.010,.937,-.069],[.011,.926,-.077],
    [.0114,.916,-.078],[.011,.911,-.071],[.009,.914,-.062],[.008,.922,-.054]
   ].map(([x,y,z])=>new T.Vector3(x*side,y,z)))
   const Q=[]
   for(let k=0;k<=segments;k++){
    const s=k/segments, p=guide.getPoint(s),w=Math.sin(Math.PI*s)
    p.y+=rad*Math.cos(4.27*s)+w*(spread-.5)*.0011
    p.x+=side*w*(spread-.5)*.005
    p.z-=w*(1.17*rad+.00071*Math.sin(7.54*s+spread))
    Q.push(p.toArray())
   }
   draw(Q,.00027+.00047*spread,light<.68?.036+.19*rng():.45+.51*rng(),.201)
  }
 }
 groom(T,draw,segments,rng,settle)
 for(const [key,a,n] of [['position',pos,3],['slant',d0,3],['lock',arc,4],['seed',grain,3]])geom.setAttribute(key,new T.Float32BufferAttribute(a,n))
 geom.setIndex(indexes)
 const hair=make(geom,vert,frag,42)
 hair.material.blending=T.NormalBlending;hair.name='发冠 · 拢发与微弧'
 hair.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
 return (a,o)=>{hair.visible=a.birth>-.392&&a.breakup<1.31&&!o.original}
}
