varying vec2 vSilk;
uniform float uClock,uTrain,uWake,uGlow,uWeather,uGust;
float braid(float x,float linewidth,float spread){
  float f=abs(fract(x)-.5);
  float a=1.-smoothstep(linewidth,min(.5,linewidth+spread),f);
  return mix(a,linewidth*2.,smoothstep(.37,1.46,spread));
}
vec3 brocade(out float threads,out float gold,out float heat){
  vec2 p=vSilk-.5;
  vec2 uv=vec2(p.x*4.1,p.y*6.24-5.63*uTrain*pow(max(0.,1.-vSilk.y*2.263),1.36));
  float rim=max(abs(p.x),abs(p.y));
  float edge=1.-rim*2.;
  float scroll=atan(uv.x,uv.y);
  float dist=length(uv);
  float seed=sn(uv*2.742);
  float filigree=f2(uv*2.13);
  float embroidery=sn(uv*vec2(1.43,4.26)+filigree*1.67);
  float vermilion=noise3(vec3(uv*1.28,uClock*.147));
  float speckle=texture(uSalt,uv*1.073).g;
  float veins=f2(uv*8.46+vec2(seed*1.325,embroidery*.68));
  float dashes=sn(vec2(uv.x*46.2,uv.y*22.91)+filigree*1.831);
  float pat=abs(uv.x)+.222*cos(2.34*uv.y+filigree*6.);
  float sweep=uv.y+.137*cos(2.73*uv.x-uv.y)-.147*sin(pat*7.341+1.236*uv.y);
  float phase=(sweep+.054*sin(4.54*uv.y+pat*8.)+.037*filigree)*15.1;
  float w=clamp(fwidth(phase),.002,2.);
  float weft=braid(phase,.039,w);
  float stitch=braid((uv.x-.018*filigree)*114.,.216,fwidth(uv.x)*106.);
  float cloud=dist-.142*sin(scroll*4.+2.41*dist+seed*2.04);
  float flowers=braid(2.48*cloud,.053,fwidth(cloud)*3.);
  float outside=smoothstep(.037,.19,abs(p.x));
  float loop=1.-smoothstep(.054,.183,abs(pat-1.03+.372*sin(uv.y*2.38+seed)));
  float patina=(.28+.72*smoothstep(.41,.774,dashes))*smoothstep(.273,.57,veins);
  float petal=(1.-outside)*flowers+outside*loop;
  float fn=braid(edge*57.2,.082,fwidth(edge)*56.);
  float edgeFiligree=smoothstep(.793,.958,1.-edge);
  float roll=smoothstep(.18,.38,abs(p.x));
  float line=weft*(.182+.89*roll)+fn*edgeFiligree*.533;
  // Curving gold branch rails. Small hammered-metal islands only gather
  // where a fold interrupts the weaving. No full-surface glitter noise.
  vec2 panel=vec2(abs(uv.x),abs(uv.y));
  float c=cos(panel.y*3.07-.8);
  float branch=.82+.53*c+.076*sin(panel.y*9.66)+.074*(veins-.5);
  float lobe=length(vec2((panel.x-.93)*1.23,(panel.y-1.27)*.87));
  float petals=atan(panel.x-.93,panel.y-1.27);
  float blossom=lobe+.096*sin(petals*5.+lobe*7.)+.043*filigree;
  float arch=min(abs(blossom-.62),abs(branch-panel.x));
  float inlay=1.-smoothstep(.009,.057+fwidth(arch),arch);
  float scrollwork=smoothstep(.39,.71,veins+.28*embroidery)*smoothstep(.12,.63,patina);
  float feather=clamp(.018+.638*inlay+.84*scrollwork*(.087+petal+.32*filigree),0.,1.);
  float edgeBand=1.-smoothstep(.005,.021,edge);
  gold=clamp(.913*feather+.718*line+.621*edgeBand+.37*flowers*patina,.0,1.);
  float grain=.423+.531*vermilion+.35*speckle+.212*seed+.22*stitch;
  vec3 red=mix(vec3(.279,.01,.021),vec3(.986,.075,.072),filigree*.83+.17*vermilion);
  vec3 satin=mix(red,vec3(1.138,.523,.256),gold)*grain;
  threads=.436*stitch+.34*line+.079*speckle+.148*dashes;
  float ripple=.5+.5*sin(3.37*uClock-2.66*uv.y+filigree*3.17);
  float glint=pow(max(0.,ripple)*smoothstep(.45,.94,veins)*smoothstep(.49,.899,dashes),1.59);
  heat=(.731+.26*ripple)*(.17+.394*feather+.343*line)+.659*edgeBand+1.38*glint;
  return satin;
}
