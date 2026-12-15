uniform float uClock,uIncandescence,uErupt,uSparkGold,uFoldAngle;
varying vec3 vP,vN,vEye;
mat2 rotate(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
float fracture(float h,float edge,float r){return sd(h-edge,max(.413*fwidth(h),r));}

// Four parcels that were orbiting the shaft are now folded through one
// another. Keep the slow inflow separate from the fast-moving bright seams.
void main(){
  float t=uClock-157.7;
  vec3 p=normalize(vP);
  float mu=sat(dot(normalize(vEye),normalize(vN)));
  float edge=pow(1.-mu,2.47);
  p.xy=rotate(-.157+.063*cos(.881*t))*p.xy;
  p.xz=rotate(uFoldAngle-.173*p.y+.136*sin(p.y*3.7+.536*t))*p.xz;
  float broad=f3(p*2.361+vec3(.1*t,.193*t,-.2*t));
  float band=2.*atan(p.x,p.z+.00001)+1.409*(broad-.51)+.143*p.y+.26*sin(3.61*p.z+.17*t+3.174*p.y);
  // Four broad longitudinal colour fields travel with the circulating
  // gas. The turning angle is sampled in the same time domain as the lens.
  vec3 r=vec3(1.171,.002,.007),g=vec3(.013,.371,.184);
  vec3 b=vec3(.087,.008,.371),a=vec3(1.147,.477,.003);
  vec2 axis=vec2(cos(band),sin(band));
  vec4 balance=max(vec4(axis.x,axis.y,-axis.x,-axis.y)+.169,vec4(0.));
  balance*=balance;
  balance/=max(.01,dot(balance,vec4(1.)));
  vec3 spectrum=balance.x*r+balance.y*b+balance.z*g+balance.w*a;
  float patches=f3(p*3.573+vec3(.19*t,.07*t,.119*t)+broad*2.171);
  vec3 mixed=mix(b,mix(r,g,smoothstep(.264,.893,patches)),smoothstep(.231,.593,p.x+.17*p.y+patches));
  spectrum=mix(spectrum,mixed,.011+.122*smoothstep(.417,.71,patches));
  spectrum=mix(spectrum,g,smoothstep(.421,.93,p.y+.263*broad)*.561);
  spectrum=mix(spectrum,a,smoothstep(.483,.796,-p.x*.07+.417*patches+.451*broad-.23*p.y)*.297);
  spectrum+=vec3(.019,.04,.057)*smoothstep(.116,.84,-axis.x+.211*axis.y);
  vec3 w=p*3.16;
  w.yz=rotate(.481*broad-.243)*w.yz;
  vec3 bulk=vec3(.163*t,-.132*t,-.359*t);
  vec3 n=w+bulk;
  n.xy=rotate(.37*n.z+.36*broad)*n.xy;
  vec3 curl=vec3(f3(n),noise3(n.yzx+.346*bulk+7.),noise3(n.zxy-.21*bulk-17.))-.5;
  vec3 d=w+curl*.746;
  d.xy=rotate(.134*sin(p.z*5.+t*.66)+.176*curl.y)*d.xy;
  float h=f3(d*1.398-bulk);
  float f=f3(d*3.917+vec3(1.214*h)+bulk*1.62);
  float v=f3(d*8.184+2.336*f-bulk);
  float salt=ns(d*26.1+2.*curl+3.*bulk);
  float x=.34*curl.r+.67*h+.146*f+.063*v+.012*salt;
  float y=h+.247*f+.079*v;
  float power=smoothstep(.327,.759,.57*h+.341*f+.198*v);
  float arc=fracture(x,.368,.009)+.539*fracture(y,.531,.007);
  float thread=fracture(y,.734,.029)+.313*fracture(f,.421,.016);
  float white=(1.78*arc+.493*thread)*(.09+1.491*v*v)*(.421+.741*salt);
  float light=sd(x-.372,.079)*(.187+.646*power);
  float hotSpot=pow(sat(2.673*(f-.397)),3.)*pow(salt,5.);
  vec3 gas=spectrum*(.171+1.43*power+.496*thread+.227*broad);
  gas+=vec3(.987,.674,.487)*(.043*light+white*.592+hotSpot*.547);
  float crack=fracture(y+.111*x,.746,.013);
  float flash=fracture(x+.064*f,.343,.016);
  gas+=vec3(1.23,1.348,2.771)*(.66*crack+.51*flash)*(.13+.671*power);
  float dust=pow(sat(salt*1.21-.221),4.);
  gas+=vec3(.174,.137,.269)*dust*(.38+1.41*light);
  gas+=vec3(.371,.181,.041)*light*power;
  gas*=vec3(1.004,1.08,.766)*(.793+.278*broad);
  vec3 gold=vec3(1.509,.767,.068)*(.53+.751*power+.238*light);
  gold+=vec3(1.936,1.267,.413)*(.364*arc+.172*white);
  float fire=max(uSparkGold,smoothstep(.234,.943,uIncandescence+.283*(h-.43)));
  float bloom=smoothstep(.783,1.,uIncandescence);
  gold=mix(gold,vec3(2.453,1.267,.157)*(.863+.255*power),bloom*.762);
  gold+=vec3(2.36,1.57,.72)*(.113*thread+.497*flash+.517*crack)*(.282+.671*power);
  vec3 col=mix(gas,gold,fire);
  col+=vec3(2.26,1.21,.366)*(.366*edge+.179*pow(1.-mu,1.68))*(.47+power);
  col+=vec3(.73,.813,1.78)*(1.-fire)*hotSpot;
  col*=mix(vec3(1.),vec3(.649,.668,.316),bloom);
  col*=1.-.196*bloom*edge;
  col+=uErupt*vec3(2.4,2.173,1.752)*(.436+light+.769*power);
  gl_FragColor=vec4(col*vec3(.909,.771,.843),1.);
}
