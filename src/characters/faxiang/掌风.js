import {mist} from './灵体.js'
import {rail} from './星尘.js'
// 掌根、袖底和游丝全部使用母版的实际三角轨迹。由一个真实的旧位置随风离开，
// 逆拖时取源时刻一起倒推。粒子朝向沿手掌和袖口形成的轴，在掠掌中走螺旋。
const v=mist+rail+`
uniform float uH;
uniform vec2 uHemFold;
attribute vec4 launch;
attribute vec3 thread;
varying vec2 across;
varying vec3 hue;
varying float amount;
varying float glow;
float bellWindow(float f,vec4 k){
 return smoothstep(k.x,k.y,f)*(1.-smoothstep(k.z,k.w,f));
}
void main(){
 float f=18487.+25.*uNow;
 float held=bellWindow(f,vec4(18786.,18858.,18919.,18932.));
 float snap=bellWindow(f,vec4(18925.8,18930.7,18936.,18943.));
 float shedding=bellWindow(f,vec4(18928.5,18931.,18933.8,18939.));
 float pass=bellWindow(f,vec4(19153.,19191.,19217.,19245.));
 float curve=bellWindow(f,vec4(19214.,19234.,19269.,19297.));
 int i=int(position.z),j=int(thread.x);
 float y=position.y,u=position.x;
 float r=launch.x,a=launch.y,z=launch.z,k=launch.w;
 float side=thread.y;
 float m=side>.1?1.:.14;
 float spin=thread.z;
 float tick=uT*(.994+1.51*r);
 float life=fract(a+tick);
 float sparkle=sq(sin(3.141593*life));
 float hist=.006+.061*pass+.11*snap+.108*curve;
 float age=hist*(.018+.98*life);
 #ifdef DUST
 float time=age;
 #else
 float time=age*.32+u*hist*(.27+.69*r);
 #endif
 vec3 A,B,C;
 vec3 p=peg(i,uNow-time,A),s=peg(j,uNow-time*.81,B);
 vec3 then=peg(i,uNow-time-.041,C);
 vec3 velo=p-then;
 float hand=smoothstep(.49,.514,unpackPos(source4(i,1)).y);
 vec3 dir=normalize(p-s+vec3(.007*side,.002,.0));
 vec3 ortho=normalize(cross(dir,vec3(.118,.944,.19)));
 vec3 bitan=normalize(cross(ortho,dir));
 float turn=spin*6.283+side*(.75+3.13*z)*(uT*.61+time*4.12);
 float center=sin(4.1*u+turn*.7+6.*k);
 float rad=(.006+.028*r+.023*life+.008*center)*(.33+.34*pass+.18*curve+.38*snap);
 float back=min(.96,hand*.13+life*.41+.69*sq(z));
 float follow=clamp(back+u*(.11+.46*pass+.46*curve+.21*snap),.001,1.);
 vec3 X=mix(p,s,follow);
 X+=A*(.003+.016*k+.016*sin(4.1*life+turn));
 float rush=(.41+.88*uWind*gust(uNow))*(.68+.59*z);
 X+=(cos(turn)*ortho+sin(turn)*bitan)*rad*rush;
 X+=vec3(.04*side,.24,-.36)*(time+.029*life)*rush;
 X+=velo*(.1+.47*k)*(.68*shedding+.33*pass);
 float blue=smoothstep(.26,.77,k);
 vec3 azure=mix(vec3(.041,.481,1.06),vec3(.112,1.,.763),blue);
 vec3 amber=mix(vec3(1.,.383,.054),vec3(1.,.862,.438),z);
 hue=mix(azure,amber,smoothstep(.477,.932,r-.18*pass+.23*held-.43*shedding));
 hue=mix(hue,vec3(.46,.758,1.12),shedding*(.35+.53*blue));
 float far=length(X-uViewer);
 float near=smoothstep(.036,.231,far);
 float scale=(.19*held+.46*snap+.23*shedding+pass*(.217+.58*m)+.19*m*curve);
 amount=uSpirit*scale*near*sparkle*(1.11-.38*held);
 float pixel=2.*far/(uH*projectionMatrix[1][1]);
 #ifdef DUST
 float width=.00045+.00097*pow(r,4.);
 width*=.66+.62*k+.53*sparkle;
 float dia=2.*width/pixel;
 gl_PointSize=clamp(dia,1.27,11.);
 amount*=uDust*(.22+.71*sq(k)+.52*pow(z,4.))*min(1.,sq(dia/1.55));
 #else
 float soft=smoothstep(.77,.99,k);
 vec3 tangent=normalize(s-p-velo*(1.+1.17*shedding)+.012*bitan);
 vec3 line=normalize(cross(tangent,normalize(uViewer-X))+.001*ortho);
 float width=mix(.00045+.00427*pow(z,3.),.024+.026*r,soft);
 // 抖开右袖时，贴近袖腹的几根流丝从掌侧掠向肘侧。两端从袖面的真实轨迹取，按速度滞后。
 float turnGold=bellWindow(f,vec4(18925.26,18926.89,18928.18,18929.89));
 if(side<0.&&spin<.061){
   vec3 nr,nl;
   float drag=.005+.025*smoothstep(18927.,18928.41,f);
   vec3 inner=peg(int(uHemFold.x),uNow-drag,nr);
   vec3 outer=peg(int(uHemFold.y),uNow-drag-.002*u,nl);
   vec3 ridge=normalize(outer-inner);
   vec3 lift=vec3(-.005+.004*spin,-.019-.009*r,.009+.003*z);
   X=mix(inner,outer,u)+ridge*(.013*(u-.58)+.005*a)+lift;
   X+=mix(nr,nl,u)*(.00067+.0018*r)+.005*sin(u*3.14159)*vec3(.13,-1.,.14);
   line=normalize(cross(ridge,normalize(uViewer-X))+.003*bitan);
   width=mix(.00039,.00269,smoothstep(.57,.94,a));
   hue=mix(vec3(1.16,.37,.054),vec3(1.47,1.21,.317),r);
   amount=uSpirit*near*turnGold*(1.83+6.43*k);
 }
 width*=.46+.73*sin(3.14159*u);
 amount*=uField*mix(.169,.092,soft)*min(1.,width/pixel)*(1.+.67*pass);
 amount*=1.-.36*held-.16*shedding;
 X+=line*max(width,pixel*.71)*y;
 #endif
 glow=k;
 across=position.xy;
 gl_Position=projectionMatrix*modelViewMatrix*vec4(X,1.);
}
`
const frag=`
varying float amount;
varying float glow;
varying vec2 across;
varying vec3 hue;
void main(){
 #ifdef DUST
 vec2 r=(gl_PointCoord-.5)*2.;
 float g=dot(r,r);
 float power=exp(-5.81*g)+.16*exp(-2.6*g);
 #else
 float lamp=sin(3.141593*across.x);
 float power=exp(-4.1*across.y*across.y)*lamp*lamp;
 #endif
 gl_FragColor=vec4(hue*amount*power,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}
`
export function tide({T,make,common,trail,config,random}){
 const {n}=config.trail, raw=new Uint16Array(trail), rnd=random(1921308)
 // 固定索引上的两角。以静置位置和件号识别，容许重烘的取源行序改变。
 function fold(x,y,z){
  let best=Infinity,hit=-1
  for(let i=0;i<n;i++)if(raw[4*i+1]===66){
   const u=(i+n)*4
   const e=(raw[u]-32768-30*x)**2+(raw[u+1]-32768-30*y)**2+(raw[u+2]-32768-30*z)**2
   if(e<best){best=e;hit=i}
  }
  if(hit<0||best>225)throw Error('右袖腹取源与母版不符')
  return hit
 }
 common.uHemFold={value:new T.Vector2(fold(-192.6,447.1,-51.033),fold(-175.633,518.5,-51.867))}
 const jets=[]
 for(const side of [-1,1]){
  const hand=[],hem=[]
  for(let id=0;id<n;id++){
   const part=raw[id*4+1],height=(raw[(id+n)*4+1]-32768)/30000
   if(part===(side<0?62:64))hand.push(id)
   if(part===(side<0?66:68)&&height<.59)hem.push(id)
  }
  if(hand.length<1||hem.length<1)throw Error('掌根及袖底取源不足')
  for(const dust of [true,false]){
   const p=[],a=[],t=[],indices=[],seg=dust?0:7
   const lines=dust?4120:217
   for(let q=0;q<lines;q++){
    const hi=hand[Math.floor(rnd()*hand.length)],bi=hem[Math.floor(rnd()*hem.length)]
    const c=[rnd(),rnd(),rnd(),rnd()],e=[bi,side,rnd()]
    const off=p.length/3
    for(let j=0;j<=seg;j++){
     for(const h of dust?[0]:[-1,1]){
      p.push(dust?0:j/seg,h,hi);a.push(...c);t.push(...e)
     }
     if(j>0){
      const k=off+2*j
      indices.push(k-2,k-1,k,k,k-1,k+1)
     }
    }
   }
   const g=new T.BufferGeometry()
   for(const [attr,arr,h]of [['position',p,3],['launch',a,4],['thread',t,3]])g.setAttribute(attr,new T.Float32BufferAttribute(arr,h))
   if(!dust)g.setIndex(indices)
   const pre=dust?'#define DUST\n':''
   const m=make(g,pre+v,pre+frag,46,dust)
   m.name=(side<0?'右':'左')+(dust?'掌风 · 碎星':'掌风 · 袖底流迹')
   if(dust)m.onBeforeRender=r=>{common.uH.value=r.getRenderTarget()?.height||r.domElement.height}
   jets.push([m,dust])
  }
 }
 return function(a,options,t){
  const f=18487.+25*t
  for(const [m,dust] of jets)m.visible=(dust?options.dust:options.atmosphere)&&
     ((f>18786&&f<18947)||(f>19153&&f<19297))
 }
}
