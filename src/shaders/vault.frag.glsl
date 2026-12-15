uniform float uClock,uDomeRise,uDomeLift,uDome,uAfterCap,uAfterLift;
varying vec3 vWorld,vNormalWorld,vFlow;
varying vec2 vVault;
void main(){
  float t=uClock-178.51;
  vec3 eye=cameraPosition-vWorld;
  float dist=length(eye);
  vec3 view=eye/max(.1,dist);
  float mu=dot(normalize(vNormalWorld),view);
  float rim=pow(1.-sat(abs(mu)),2.114);
  float k=vVault.y;
  vec3 p=vFlow;
  p.y+=.04*sin(3.*p.x+.7*t)*k;
  float c=p.y;
  vec3 warp=vec3(.29*t,-.581*t,.081*t);
  vec3 q=p*vec3(4.13,2.717,4.13)+warp;
  vec3 a=vec3(f3(q),noise3(q*.7+3.),noise3(q*.874+17.))-.5;
  vec3 d=p*vec3(6.79,3.13,6.79)+.167*warp;
  d+=a*.91;
  float field=f3(d);
  float spiral=f3(d*3.273+.964*a+1.19*field-warp);
  float ripple=f3(d*9.91+.751*field+1.36*spiral);
  float fine=ns(d*34.14+spiral*1.591+.7*warp);
  float h=.53*field+.286*spiral+.161*ripple+.104*fine;
  float aurora=sd(.62*field+.331*spiral+.041*fine-.594,.037);
  float gold=sd(field-.42+.047*spiral+.027*ripple,.013);
  float streak=sd(spiral-.421+ripple*.11,.016);
  float sparks=pow(sat(1.4*fine-.317),12.);
  float mist=smoothstep(.13,.933,h);
  float top=smoothstep(.27,.973,c);
  float last=smoothstep(.048,.514,vVault.x);
  vec3 base=mix(vec3(.004,.091,.064),vec3(.014,.612,.327),mist*mist);
  base+=vec3(.017,.486,.341)*aurora*(.143+.794*ripple);
  base+=vec3(.211,.647,.513)*top*top*(.32+.812*h);
  base+=vec3(.413,.761,.913)*(.071+.76*top)*rim;
  base+=vec3(.488,.817,.859)*top*rim*rim;
  base+=vec3(1.417,1.232,.071)*(.341*gold+.063*streak+sparks*.13)*(.081+.953*mist*mist);
  base*=.563+.694*smoothstep(.352,.729,h);
  float opacity=(.316+.146*mist+.229*top+.116*rim);
  float fray=smoothstep(-.71,.784,c+.217*field);
  float peel=mix(1.,(.113+.918*fray)*(.281+.741*h),k);
  float low=smoothstep(13.,163.,vWorld.y);
  float weight=low*peel*smoothstep(9.,221.,dist)*mix(.143,1.,smoothstep(-.157,.126,mu));
  #ifdef SHEAR
    weight*=uAfterCap*.817;
    base*=vec3(.493,1.174,.989);
    base+=vec3(.114,.919,.491)*aurora*mist;
    base+=vec3(.051,.731,.347)*(.14+mist*mist*1.347)*smoothstep(183.512,183.707,uClock);
    base+=vec3(.069,.317,.152)*(.74*h+1.36*streak);
  #else
    weight*=uDome;
  #endif
  weight*=mix(1.,last,k);
  float lift=smoothstep(182.843,183.193,uClock)*(1.-smoothstep(183.374,183.719,uClock));
  base+=vec3(.081,.567,.347)*lift*(.414+1.4*mist);
  base*=mix(vec3(.291,.546,.419),vec3(.746,.819,.742),lift);
  base+=vec3(.009,.127,.064)*ripple*rim;
  float lowShell=smoothstep(178.23,179.51,uClock)*(1.-smoothstep(182.56,183.11,uClock));
  float sweep=sd(spiral-.41+.127*sin(field*9.),.021);
  base=mix(base,base*vec3(.494,.657,.594)*(.599+.667*ripple)
    +vec3(.013,.142,.036)*aurora+vec3(.577,.661,.071)*sweep*sparks,lowShell);
  float crown=smoothstep(.664,.924,vVault.x);
  float dusk=smoothstep(182.083,182.86,uClock)*(1.-smoothstep(183.13,183.317,uClock));
  base+=vec3(.116,.31,.217)*crown*dusk;
  // Once the ceiling starts to lift its sides detach first.
  float loose=1.-k*(1.-smoothstep(.421,.917,vVault.x))*(.941-.471*ripple);
  float ribs=pow(sat(.34+.821*ripple+.296*field-.195*fine),3.);
  weight*=loose;
  base*=mix(1.,.516+.393*h+.451*aurora,k);
  base+=vec3(.117,1.02,.635)*ribs*rim*k;
  gl_FragColor=vec4(base,min(.934,opacity))*weight;
}
