uniform float uHerald,uClock,uWidth,uTurn,uOrbitHeight,uOrbitRadius,uElement;
uniform float uShellCloud,uUnravel,uTails,uSweepIn,uNucleus;
uniform vec3 uSource,uFire,uInk,uSpangle;
varying vec3 vStrand,vHue;
varying float vEnergy;
#ifdef GRAINS
uniform vec2 uCss;
#else
attribute vec4 aRand,aVary;
#endif
const float TAU=6.283185;
float time;
vec3 eddy(float s,vec4 g,vec4 l){
  float id=g.x*TAU;
  float clock=time*(.529+1.16*g.w);
  float start=g.w>.36?.451:.084;
  float core=mix(start,.88,g.y);
  float r=(core+(.327+g.z*g.z*(2.38+3.167*uUnravel))*s)*(1.-.47*smoothstep(.266,.86,uTails));
  float h=sin(id*2.+s*2.39+clock*.171)*.337+.961*(l.x-.5);
  float a=floor(id*.7958)*1.25663+uTurn*.193+time*.377+.27*(g.y-.5)-.534*s-1.817*r+.162*sin(id*13.+s*12.764-time*1.161);
  a+=.169*sin(id*21.+time*.213+r*.624);
  float size=.83+uUnravel*.23;
  vec3 q=vec3(sin(a)*r,h*size,cos(a)*r);
  vec2 wave=n3(vec2(17.31*l.w+time*.51,s*6.37+.79*time+g.z)).rg-.5;
  vec3 wind=vec3(wave.x,sin(s*6.91+id*2.+clock*.421)*.472,wave.y);
  float ripple=sn(vec2(4.71*id+.75*time,s*13.7+time))-.5;
  vec3 burst=n3(vec2(.483*id+time*.162,s*15.71+wave.y*1.379+.46*time))-.5;
  wind+=(1.-s)*(.11+.697*uUnravel+.47*uTails)*burst;
  q+=.307*wind+.121*ripple;
  q.y*=1.-.46*s;
  float swing=.686*uHerald;
  float slope=.783*uHerald;
  float h0=q.y*cos(swing)-q.z*sin(swing);
  q.z=q.y*sin(swing)+q.z*cos(swing);
  q.y=h0;
  q.xz=mat2(cos(slope),-sin(slope),sin(slope),cos(slope))*q.xz;
  q.y+=.184*wind.x+.11*ripple+.09*r*sin(a*3.+.21*time);
  return uSource+q*uWidth;
}

vec3 accrete(float s,vec4 g,vec4 l){
  vec3 axis=vec3(.0,uOrbitHeight,.0);
  float id=g.x*TAU;
  float life=sin(s*3.14159);
  float spiral=max(uSweepIn,.0);
  float angle=uTurn+s*uSweepIn*(.127+l.z*.571+(.861+1.471*spiral)*s*s);
  float r=uOrbitRadius*(1.-s)*(1.-.31*s+.491*spiral*s);
  vec3 core=axis+r*vec3(sin(angle),0.,cos(angle));
  vec3 root=uSource-axis-uOrbitRadius*vec3(sin(uTurn),0.,cos(uTurn));
  core+=root*(1.-s);
  vec2 wave=n3(vec2(g.w*141.+time*.63,6.41*s-1.71*time+g.z*7.)).rg-.5;
  float bend=sn(wave*2.+vec2(17.*s-time*.96,l.w*31.91))-.5;
  float coil=id+8.*s-time*1.38+wave.y*.37;
  float spread=(.37+g.z*.621)*(.831-.48*s+.217*life)*(1.-.48*spiral*s*s);
  vec3 q=vec3(sin(angle)*cos(coil),sin(coil),cos(angle)*cos(coil))*spread;
  q+=vec3(wave.x,.71*wave.y,bend)*(.297+.151*life);
  vec3 flow=vec3(wave.y,bend,wave.x);
  float variation=smoothstep(-.91,.63,uSweepIn);
  float individual=sin(1.81*uTurn+2.79*s-.47*time);
  q+=variation*life*(.51*flow+.214*individual);
  core+=uWidth*q;
  core.y+=uWidth*.49*sin(angle*3.+time*.876+id*.46)*life;
  return core;
}
void main(){
  time=uClock-136.;
  #ifdef GRAINS
    float s=fract(position.x*21.+time*(.221+.276*position.z));
    vec4 g=vec4(position.x,position.z,position.y,fract(position.x*91.2));
    vec4 l=vec4(position.z,position.y,position.x,fract(position.y*343.13));
    bool inward=position.y<uTails*.39;
    vec3 q=inward?accrete(s,g,l):eddy(s,g,l);
    vec3 scatter=fract(position*vec3(471.,337.,473.))-.5;
    q+=scatter*uWidth*(.327+.57*s+.174*uUnravel);
    vec4 eye=viewMatrix*vec4(q,1.);
    gl_Position=projectionMatrix*eye;
    float v=fract(position.y*1163.43);
    float size=uWidth*(.0013+.009*pow(v,4.));
    gl_PointSize=clamp(uCss.y*projectionMatrix[1][1]*size/max(.01,-eye.z),.971,6.6);
    float alpha=(.041+.183*v)*sin(s*3.14159);
    vHue=mix(uFire,uSpangle,.12+g.w*.81);
    if(inward){
      vHue=mix(vHue,vec3(2.37,1.12,.173),smoothstep(.493,.963,s)*sat(uSweepIn));
      alpha*=1.+sat(uSweepIn)*.47;
    }
    vStrand=vec3(position.y,v,g.w);
    float reach=-eye.z;
  #else
    float s=position.x,f=position.y;
    vec4 g=aRand,l=aVary;
    // A centred chord gives a stable normal through sharp turns. Compare
    // its projected length with the normal displacement of the midpoint.
    // Strips wider than this radius fold in two and double their light.
    float broad=step(.361,g.w);
    float ds=mix(.011,.016,broad);
    #ifdef INTO
      vec3 q=accrete(s,g,l);
      vec3 forward=accrete(s+ds,g,l);
      vec3 back=accrete(s-ds,g,l);
      float energy=1.011*uTails;
    #else
      vec3 q=eddy(s,g,l);
      vec3 forward=eddy(s+ds,g,l);
      vec3 back=eddy(s-ds,g,l);
      float energy=(1.122+.443*uUnravel)*(1.-.32*uTails);
    #endif
    vec3 ray=cameraPosition-q;
    vec3 chord=.5*(forward-back);
    vec3 normal=cross(chord,normalize(ray+.0001));
    float grazing=smoothstep(.154,.491,length(normal)/max(.0001,length(chord)));
    vec3 across=normalize(normal+.00001);
    float width=mix(.006+.026*l.y,.081+.374*l.y*l.y,broad)*uWidth;
    float reach=length(ray);
    float radius=dot(normal,normal)/(.00007*uWidth+abs(dot(forward+back-2.*q,across)));
    float lim=min(.241*reach,.0007*uWidth+.813*radius);
    float taper=lim*inversesqrt(max(.000001,lim*lim+width*width));
    q+=across*width*f*taper*(.064+.936*grazing);
    gl_Position=projectionMatrix*viewMatrix*vec4(q,1.);
    float alpha=energy*grazing*mix(.367,.196,broad);
    alpha*=.176+.931*smoothstep(.121,.626,taper);
    float early=(1.-smoothstep(138.48,139.3,uClock))*(1.-.76*(1.-smoothstep(5.,8.,reach/uWidth)));
    alpha*=mix(.792,.082,uHerald);
    if(uElement<.5)alpha*=mix(.43,1.,smoothstep(3.2,5.62,reach/uWidth))+.3*uUnravel;
    float grain=sin(2.12*time+g.x*31.+s*8.41);
    alpha*=.711+.286*grain;
    vStrand=vec3(s,f,g.w+l.w);
    vec3 low=mix(uInk,uFire,l.z);
    vHue=mix(low,uSpangle,step(l.w,.38)*g.y);
    #ifdef INTO
      float sweep=sat(uSweepIn);
      float inner=smoothstep(.42,.979,s);
      float add=mix(.231,1.,sweep);
      vHue=mix(vHue,vec3(2.632,1.316,.134),inner*(.14+.217*add));
      float distanceFromSeed=distance(q,vec3(.0,uOrbitHeight,.0));
      float crown=smoothstep(.63,1.56,distanceFromSeed/max(1.,uNucleus));
      alpha*=mix(1.,(.841+.037*s+.221*grain)*(.19+.81*crown),add);
    #else
      float gold=step(.414,l.x);
      vHue=mix(vHue,vec3(2.63,1.59,.452),gold*early*.87);
      alpha*=1.+early*(.592+.76*gold);
    #endif
  #endif
  if(uElement>1.5&&uElement<2.5)vHue=mix(vHue,vec3(.212,.011,1.18),min(.961,.98*uHerald));
  if(uElement<.5)vHue*=vec3(1.-.61*uHerald,1.-.413*uHerald,.952);
  if(uElement>1.5&&uElement<2.5)vHue*=mix(vec3(1.03,.581,.623),vec3(1.),uHerald);
  #ifdef GRAINS
    alpha*=1.-.643*uHerald;
  #endif
  float turning=smoothstep(147.72,151.43,uClock);
  if(uElement>1.5&&uElement<2.5)vHue*=mix(vec3(1.),vec3(1.132,1.82,.931),turning);
  if(uElement>2.5)vHue*=mix(vec3(1.),vec3(1.417,.627,.557),turning);
  if(uElement>.5&&uElement<1.5)vHue*=mix(vec3(1.),vec3(.651,1.318,1.391),turning);
  vEnergy=alpha*uShellCloud*smoothstep(.17,.817,reach/max(.1,uWidth));
}
