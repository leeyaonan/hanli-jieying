uniform float uClock,uOrbitAngle,uUnravel,uSkySea,uTails,uHerald,uFirstGlint,uGoldLoop,uSweepIn;
varying vec3 vField;
varying float vFog;
mat2 roll(float a) {
  float c=cos(a),s=sin(a);
  return mat2(c,s,-s,c);
}
void main(){
  vec2 p=vField.xz;
  float r=length(p);
  if(r>2.997)discard;
  float e=1.-smoothstep(1.36,2.971,r);
  float t=uClock-140.;
  float turn=uOrbitAngle-3.14159;
  float wisp=.181*uUnravel+.114*uTails;
  vec2 orbit=roll(-turn)*p;
  float swing=2.61*exp(-1.87*r);
  vec2 spin=roll(-swing-wisp*(r-.5))*orbit;
  vec2 u=spin*3.+.034+t*.107;
  vec2 whorl=n3(u*1.02+t*.277).xy-.5;
  vec2 crinkle=n3(u*3.617-whorl*.731+t*.451).xy-.5;
  vec2 curl=u+.66*whorl+.317*crinkle;
  curl+=.116*(n3(curl*12.733+t*.127).xy-.5);
  float n=f2(curl*1.146+whorl);
  float fine=f2(turn*curl*4.+n*1.49);
  float arm=sd(fine-.566,.018)+.316*sd(n-.494,.05);
  float s=sd(r-.963+.18*(n-.5),.471);
  float g=pow(sat(n+.471*fine-.147),2.);
  float fire=sd(n+.1*fine-.627,.027)*(1.29-fine);
  vec2 hues=normalize(spin+whorl*.113+crinkle*.077+.001);
  vec4 q=max(vec4(0.),vec4(hues.y,-hues.x,-hues.y,hues.x)+.094);
  q/=max(.1,dot(q,vec4(1.)));
  vec3 shade=q.x*vec3(.004,.287,.114)+q.y*vec3(.005,.072,.437)+
    q.z*vec3(.529,.038,.014)+q.w*vec3(.509,.184,.027);
  vec3 gift=mix(vec3(.138,.002,.49),vec3(.008,.26,.45),q.y+.13*hues.y);
  vec3 color=mix(shade,gift,.543*uUnravel+.368*uHerald);
  vec3 glow=color*(.157+.931*arm+.806*g+.367*fire);
  float part=.18+.717*s+.169*fire;
  float cloud=(.081+g*g*.94)*(part*uUnravel+.847*(1.-uTails*.83));
  vec3 stars=vec3(.008,.031,.053)*(.361+n+.131*fine);
  float flecks=pow(sn(spin*611.+t*.21),22.);
  stars+=vec3(.542,.72,.861)*flecks*(.116+.196*g);
  float clear=smoothstep(.159,.721,uTails);
  vec3 base=stars+glow*cloud*mix(1.27,.229,clear);
  base+=uHerald*(.284+arm+1.934*fire)*(vec3(.136,.0001,.447)+.181*gift)*(.581+.637*s);
  base*=mix(vec3(1.),vec3(.386,.313,.524),uHerald);
  float gap=sd(r,.426);
  vec3 flash=vec3(1.76,.937,.12)*uFirstGlint;
  float converge=max(.0,uSweepIn);
  float span=atan(p.x+.000001,p.y)+turn+2.77*r;
  float branch=sin(2.*span+.41*whorl.x+.31*crinkle.g+.11*t);
  float silk=sd(branch,.234)+.761*sd(branch+.283,.137);
  float wake=smoothstep(.031,.267,r)*(1.-smoothstep(.443,1.036,r));
  float amber=.457+.53*sin(4.*span+.14*t);
  vec3 steam=vec3(.021,.069,.163)*(.11+.79*g+.103*arm);
  float strength=.11+.863*silk*silk+.496*fire*fire;
  strength*=.318+arm*1.23+.79*g+.426*fire;
  base=mix(base,steam,converge*.633);
  base+=flash*(gap*(.097+.296*fire+.676*arm)+.59*sd(r,.116))*mix(1.,gap,converge);
  base+=converge*vec3(1.671,.579,.018)*strength*wake*(.187+.971*amber)*gap;
  base+=converge*vec3(1.74,.91,.061)*sd(r,.168)*(.33+.612*fire);
  float rail=sd(r-1.686,.002)+sd(r-1.587,.0027)+sd(r-1.74,.0041);
  base+=vec3(.424,.559,.596)*uGoldLoop*(rail*(.351+.981*n)+.182*sd(r-1.69,.083));
  float cover=min(.994,(uSkySea+.247*clear)*e*vFog);
  // Only the distant annulus survives the merge. Reduce premultiplied
  // opacity too or the plane leaves a dark chord in the golden seed.
  float clearOut=1.-smoothstep(157.485,157.91,uClock);
  float hole=smoothstep(.17,.57,r);
  cover*=mix(hole,1.,clearOut)*clearOut;
  gl_FragColor=vec4(base*cover,cover);
}
