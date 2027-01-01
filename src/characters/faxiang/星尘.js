import {mist,dissolve} from './灵体.js'
// 历时纹理第 0 行为类别，第 1 行为静置空间，之后为姿态空间。每行拆成两段。
// 四通道 16 位无符号整数。位置以 1/30 mm 存放，法向为 8+8 位八面体投影。
export const rail=`
const float DISSOLVE_PEAK=${dissolve.peak};
const float DISSOLVE_START=${dissolve.start};
const float DISSOLVE_SPAN=${(dissolve.end-dissolve.start).toFixed(4)};
uniform highp usampler2D uPath,uTakePath;
uniform highp sampler2D uFrames;
uvec4 source4(int id,int frame){
 int n=textureSize(uPath,0).x;
 return texelFetch(uPath,ivec2(id%n,frame*2+id/n),0);
}
vec3 unpackPos(uvec4 a){return (vec3(a.xyz)-32768.)/30000.;}
vec3 unpackNormal(uvec4 a){
 vec2 q=vec2(a.w%256u,a.w/256u)/127.5-1.;
 vec3 n=vec3(q,1.-abs(q.x)-abs(q.y));
 if(n.z<0.)n.xy=(1.-abs(n.yx))*sign(n.xy+1.e-7);
 return normalize(n);
}
float gust(float t){
  float f=clamp(t*25.,0.,1347.);
  int i=int(f);
  return mix(texelFetch(uFrames,ivec2(i,0),0).y,texelFetch(uFrames,ivec2(min(i+1,1347),0),0).y,fract(f))*uWind;
 }
float row(float t){
 float f=clamp(t*25.,.0,1347.);
 int i=int(f);
 return mix(texelFetch(uFrames,ivec2(i,0),0).x,texelFetch(uFrames,ivec2(min(1347,i+1),0),0).x,fract(f));
}
uvec4 take4(int index){
 int w=textureSize(uTakePath,0).x;
 return texelFetch(uTakePath,ivec2(index%w,index/w),0);
}
vec3 peg(int id,float t,out vec3 n){
 // 由当前动作和粒子实际脱离的时刻查表。允许头部、双臂在同一帧独立运动。
 if(uTerrace>.5){
  float fid=clamp(t*25.,0.,1347.);
  vec2 clip=texelFetch(uFrames,ivec2(min(1346,int(fid)),0),0).zw;
  if(clip.y>.5){
   int code=int(clip.y)/8192,stride=int(clip.y)%8192;
   int col=int(texelFetch(uTakePath,ivec2(id/4,code),0)[id%4])-1;
   if(col>=0){
    int index=int(clip.x)+col;
    uvec4 a=take4(index),b=take4(index+stride);
    float fraction=fid-float(min(1346,int(fid)));
    n=normalize(mix(unpackNormal(a),unpackNormal(b),fraction));
    return mix(unpackPos(a),unpackPos(b),fraction);
   }
  }
 }
 float j=row(t);
 uvec4 a=source4(id,int(j)+2);
 uvec4 b=source4(id,min(int(j)+3,textureSize(uPath,0).y/2-1));
 n=normalize(mix(unpackNormal(a),unpackNormal(b),fract(j)));
 return mix(unpackPos(a),unpackPos(b),fract(j));
}
float shed(vec3 p,vec3 r){
 // border-uBreak 变号的时刻。反求同一条 smoothstep，不累发。
 float s=clamp(border(p,r)/DISSOLVE_PEAK,0.,1.);
 return DISSOLVE_START+DISSOLVE_SPAN*(.5-sin(asin(1.-2.*s)/3.));
}`
const dustV=mist+rail+`
uniform float uH,uEcho;
uniform vec3 uFocus;
attribute vec4 grain;
varying vec3 tone;
varying float star;
varying vec2 flare;
void main(){
 int id=int(position.x);
 int cls=int(source4(id,0).x);
 float type=position.y;
 vec3 O=unpackPos(source4(id,1));
 bool face=cls==0,hair=cls==1,gem=cls==2,gold=cls==3,cloth=cls==4,hand=cls==5;
 bool far=type>1.5;
 bool skin=type<.5;
 float q=grain.x,c=grain.y,w=grain.z,d=grain.w;
 float lengthtime=.41+.87*c;
 float phase=fract(q+uT/lengthtime);
 float span=lengthtime*phase;
 float reach=face?.13:(gold||hand?1.3:.82);
 float sep=uNow<DISSOLVE_START?50.:shed(O,O);
 float escaped=max(0.,uNow-sep);
 float burst=smoothstep(.0,.35,escaped);
 float lag=span*(skin?.013:far?.56:.154)*reach;
 float clock=max(0.,min(uNow-lag,sep));
 vec3 n,oldn;
 vec3 start=peg(id,clock,n);
 vec3 prev=peg(id,clock-.056,oldn);
 vec3 vel=clamp((start-prev)/.056,vec3(-1.1),vec3(1.1));
 vec3 p=start;
 vec3 V=normalize(uViewer-start);
 float front=dot(V,n);
 float rim=1.-abs(front);
 float press=(.18+.78*uGust)*uWind;
 float angle=position.z;
 vec3 seed=vec3(cos(angle),sin(angle),cos(angle*3.))*w;
 vec3 tint=textureLod(uNoise,O*vec3(4.6,2.3,3.9)+vec3(.071,-.13,.052)*uT,0.).rgb;
 float pool=sat(.84*tint.x+.46*tint.y-.25);
 vec3 wind=vec3(-.19+.086*sin(uT*1.5),.12,-.98)*press;
 vec3 ray=normalize(n*.7+seed*.4+vec3(.03,.26,-.05));
 vec3 f=vec3(.066,.59,-.24);
 float variance=skin?.0008:(far?.104:.029);
 float span2=phase*phase;
 float dist=variance*(.3+1.1*d)*reach;
 vec3 cloud=textureLod(uNoise,start*2.69+vec3(.17*uT,.042,-.21*uT),0.).rgb-.5;
 float turn=span*2.2+position.z*.06;
 vec3 spin=cross(ray,wind)*sin(turn*3.24);
 vec3 travel=(ray*.63+cloud*.93+spin*.41)*phase+(wind+f)*span2;
 vec3 randomize=(seed*.31+n*.137)*(skin?.0012:far?.023:.0043);
 vec3 pos=p+n*(.00046+dist*.011)+randomize+travel*dist+vel*lag*(1.-.45*phase);
 // 穿光后的离体运动在发射时采样，沿出口法线、原运动和外气方向继续。
 vec3 dir=normalize(vec3(p.x,p.y-.568,p.z)*1.45+n*.17+vec3(.002,.197,.007)+seed*.141);
 pos+=escaped*(vel*.37+dir*(.339+1.44*c)+vec3(.0,.074,0.)+cloud*.32);
 pos+=escaped*escaped*(.18*dir+.09*wind);
 float life=skin?.56+.44*sq(sin(3.14159*phase)):sq(sin(3.14159*phase));
 life=mix(life,.76+.24*d,burst);
 float norm=face?1.:hair?.97:gem?.89:gold?.91:hand?.7:.61;
 float z=length(uViewer-uFocus);
 float group=face?.36+.87*rim:hair?.44+.65*rim:gem?.67:gold?.96:hand?.65:cloth?.48:.49;
 float power=(.042+.53*sq(pool)+1.16*pow(pool,5.))*group*norm;
 float close=1.-smoothstep(.89,1.69,z);
 float erupt=uShock+.65*uEcho;
 float air=smoothstep(.93,1.79,z);
 float warm=uWarm;
 float spark=pow(d,7.);
 float small=skin?.77:far?.84:1.;
 float unit=face?.000596:hair?.00093:gem?.00152:gold?.00173:hand?.00148:cloth?.00173:.00163;
 float size=unit*small*(.67+.67*w+.82*spark)*(.9+.57*erupt+.69*burst);
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 float meters=-mv.z/max(.001,length(modelMatrix[0].xyz));
 float pixels=.5*uH*projectionMatrix[1][1]/max(.03,meters);
 float px=pixels*size;
 float scale=clamp(px,2.92,.026*uH);
 gl_PointSize=scale;
 gl_Position=projectionMatrix*mv;
 float strength=smoothstep(.08,.2,meters)*min(1.,sq(px/scale))*power;
 float joined=smoothstep(-.09,.13,density(p,O)+uBreak);
 float appear=smoothstep(-.15,.04,uBirth+.59*O.y-.52);
 float fall=1.-smoothstep(.48+.34*w,1.9+.83*c,escaped);
 strength*=mix(joined,1.,burst)*appear*fall;
 strength*=skin?smoothstep(-.06,.136,front):face?smoothstep(.0,.39,front):.96;
 float calm=face?1.-.89*(1.-smoothstep(.0035,.018,abs(O.x))):.99;
 strength*=calm*(.37+1.45*spark+1.92*sq(spark));
 strength*=.74+1.13*uPower+.75*erupt+2.73*burst;
 strength*=1.+.5*rim+(hair?.89:0.);
 if(far)strength*=.52+.42*sq(pool);
 if(gold)strength*=.863+1.54*smoothstep(.43,.78,tint.y);
 if(hand)strength*=(.243+1.14*smoothstep(16.5,18.1,uNow))*(1.-.181*bell(uNow-29.11,.846));
 if(face)strength*=.344+.174*sq(spark);
 if(cloth)strength*=.69+.48*pool+.61*sq(press);
 if(gold||hand||cloth)strength*=.93+.43*air;
 vec3 cyan=vec3(.08,.97,.65),teal=vec3(.04,.98,.6),hot=vec3(1.,.599,.19);
 vec3 base=face?cyan:gold?vec3(.034,.304,1.):hair?vec3(.19,1.,.69):hand?teal:cyan;
 if(!face&&!hair)base=mix(base,hot,smoothstep(.699,.853,q+.21*(tint.z-.5)+.089*warm-(gold?.126:0.)));
 if(gold)base=mix(base,vec3(.12,.144,1.),smoothstep(.43,.89,w)*.63);
 tone=mix(base,vec3(1.),(.05+.31*sq(d))*tint.z);
 star=spark*sq(spark)*smoothstep(3.4,8.,px);
 flare=vec2(uSpirit*life*strength,far?.28:.17);
 if(strength<.0006)gl_Position=vec4(2.,2.,2.,1.);
}`
const dustF=`
varying vec3 tone;
varying float star;
varying vec2 flare;
void main(){
 vec2 u=(gl_PointCoord-.5)*2.;
 float k=dot(u,u);
 float core=exp(-10.9*k)+flare.y*exp(-3.6*k);
 float glow=exp(-14.*(abs(u.x)+abs(u.y)))*star;
 float ray=star*exp(-3.1*k)*(exp(-15.*abs(u.x))+.77*exp(-21.*abs(u.y)));
 gl_FragColor=vec4(tone*min(5.,flare.x)*(core+glow+.149*ray)*(1.-smoothstep(.49,.96,k)),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
export function luminousDust({T,config,trail,make,common,random}){
 const {n,row,terrace:{width,height,tracks}}=config.trail
 const bytes=8*n*(2+row.length)
 if(trail.byteLength!==bytes+8*width*height)throw Error('流迹数据不完整')
 const buffer=new Uint16Array(trail,0,bytes/2)
 const alt=new T.DataTexture(new Uint16Array(trail,bytes),width,height,T.RGBAIntegerFormat,T.UnsignedShortType)
 alt.needsUpdate=true
 common.uTakePath={value:alt}
 const map=new T.DataTexture(buffer,n/2,2*(2+row.length),T.RGBAIntegerFormat,T.UnsignedShortType)
 const frames=new Float32Array(1348*4)
 let slot=0
 for(let f=0;f<1348;f++){
  while(f>row[slot+1])slot++
  frames[f*4+1]=config.wind[f];frames[f*4]=slot+(f-row[slot])/(row[slot+1]-row[slot])
 }
 if(config.trail.terrace.layout!=='lookup31')throw Error('需要 v031 双轨取源表')
 for(const {first,last,offset,code,count} of tracks){
  if(code>=config.trail.terrace.lookupRows||offset+count*(last-first+1)>width*height)throw Error('双轨流迹越界')
  for(let f=first;f<last;f++){
   frames[f*4+2]=offset+(f-first)*count
   frames[f*4+3]=code*8192+count
  }
 }
 const clock=new T.DataTexture(frames,1348,1,T.RGBAFormat,T.FloatType)
 map.needsUpdate=clock.needsUpdate=true
 common.uPath={value:map};common.uFrames={value:clock}
 const g=new T.BufferGeometry(),rnd=random(125136),pos=[],seed=[]
 for(let id=0;id<n;id++){
  const zone=buffer[id*4]
  const count=[8,10,14,21,10,12,7,5][zone]
  for(let i=0;i<count;i++){
   let type=i<2?0:i>.73*count?2:1
   pos.push(id,type,rnd()*6.2832);seed.push(rnd(),rnd(),rnd(),rnd())
  }
 }
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('grain',new T.Float32BufferAttribute(seed,4))
 const dots=make(g,dustV,dustF,45,true);dots.name='三时星尘 · 近表、逸出、远散'
 dots.onBeforeRender=renderer=>{common.uH.value=renderer.getRenderTarget()?.height||renderer.domElement.height}
 return {update(a,o){dots.visible=o.dust&&a.birth>-.43},dispose(){map.dispose();alt.dispose();clock.dispose()}}
}
