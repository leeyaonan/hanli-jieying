// Local XZ prevents precision loss on the approach. Radius, angle, then
// azimuth-independent coordinates on the middle rectangular flagstones.
varying vec3 vDeck;
uniform sampler2D uCarve;
uniform float uCourt,uWeather,uClock,uPointGlow,uWaves,uRift;
uniform vec3 uFlashColor;
float bands(float c,float w,float a) {return 1.-smoothstep(max(0.,w-a),w+a,abs(c));}
float strip(float a,float b,float x,float aa){
  return smoothstep(a-aa,a+aa,x)*(1.-smoothstep(b-aa,b+aa,x));
}
vec3 slab(vec2 p,out float relief,out float stoneMetal,out float polish) {
  float d=length(p);
  float rad=atan(p.x,-p.y)*.159154943+.5;
  float aa=max(.0015,min(.082,fwidth(d)*.78));
  vec3 dust=n3(p*44.);
  float sand=texture(uSalt,p*.843).g;
  float moss=sn(p*.76);
  float rain=f2(p*.94+12.);
  float drag=sn(p*vec2(1.74,17.53)+rain*.776);
  float salts=sn(p*vec2(21.31,5.23)+rain*.76);
  float chips=sn(p*14.3);
  float fine=.49*salts+.26*drag+.25*sand;
  float material=.35*rain+.436*chips+.28*dust.b;
  float patio=step(.5,uCourt);
  float rim=mix(22.63,39.78,patio);
  float start=mix(8.684,13.93,patio);
  float end=mix(11.62,18.,patio);
  float edge0=mix(20.0,25.96,patio);
  float edge1=mix(21.96,29.10,patio);
  float f=strip(start,end,d,aa),g=strip(edge0,edge1,d,aa);
  float e=strip(edge0+.29,edge1-.18,d,aa);
  float d0=d-start,d1=d-edge0;
  float r=(d0-.29)/(end-start-.60);
  float s=(d1-.39)/(edge1-edge0-.73);
  float w0=mix(10.,16.,patio),w1=mix(68.,82.,patio);
  vec2 curl=vec2(rad*w0+.31,r),meander=vec2(rad*w1,s);
  vec2 warp=(dust.rg-.5)*.00064+(vec2(chips,rain)-.5)*.0047;
  vec2 reliefUV=mix(curl,meander,g);
  float dd=length(fwidth(p))*.76;
  float grad=dd*mix(.096,.284,g);
  vec2 carving=textureGrad(uCarve,reliefUV+warp,vec2(grad,0.),vec2(0.,grad*3.1)).rg;
  float raised=carving.r*strip(.0,1.,r,aa)*f+carving.g*strip(0.,1.,s,aa)*g;
  float lip=bands(d0-.109,.078,aa)+bands(d-end+.13,.112,aa)+bands(d1-.096,.063,aa)+bands(d-edge1+.13,.112,aa);
  float inlay=bands(d0-.238,.013,aa)+bands(d-end+.014,.014,aa)
       +bands(d1-.257,.021,aa)+bands(d-edge1+.25,.019,aa);
  float moat=clamp(f+g,0.,1.);
  float square=1.-moat;
  vec2 tile=p/vec2(1.34,1.81)+.15;
  tile.x+=floor(tile.y)*.5;
  float across=mix(77.,128.,patio);
  vec2 circ=vec2(rad*mix(mix(32.,48.,patio),across,g),d*.114);
  float drumSide=bands(d-rim+.28,.54,aa);
  tile=mix(tile,circ,clamp(moat+drumSide,0.,1.));
  vec2 width=mix(vec2(1.34,1.81),vec2(1.85,99.),clamp(moat+drumSide,0.,1.));
  float piece=hash2(floor(tile));
  vec2 joint=(.5-abs(fract(tile)-.5))*width;
  float clearance=min(joint.x,joint.y)+.0047*(fine-.5)+.016*(chips-.45);
  if(moat+drumSide>.61)clearance=joint.x+.004*(chips-.5);
  float line=smoothstep(.001-aa,.0082+aa,clearance);
  float bevel=smoothstep(.003-aa,.023+aa,clearance);
  float solder=1.-smoothstep(.0,.073,clearance);
  float vein=f2(p*1.63+rain*1.26);
  float crack=1.-smoothstep(.0003+aa*.16,.007+aa*.21,abs(vein-.49));
  crack*=smoothstep(.496,.696,material)*.63*(1.-smoothstep(.015,.079,aa));
  float holes=smoothstep(.71,.93,dust.y*.73+chips*.27)+.33*smoothstep(.673,.884,material);
  float erosion=.53*holes+crack;
  float wet=smoothstep(.27,.74,rain*.68+moss*.25+.18*drag);
  float bump=clamp(.0027/max(.0027,dd),0.,1.);
  relief=(.013*bevel+.0031*line-.0032*erosion+.00154*chips+.00034*dust.x+.00047*sand
       +.0033*rain+.00068*fine)*(.31+.69*bump)+(.036*raised+.017*lip-.016*moat)*(.57+.43*bump);
  float streak=sn(p*vec2(.98,5.12)+rain*.94);
  float tint=.45*rain+.33*vein+.12*fine+.25*piece;
  vec3 c=mix(vec3(.151,.157,.154),vec3(.414,.394,.359),tint);
  c=mix(c,c*vec3(1.16,.942,.717),moat*.58);
  c*=.51+.46*piece+.36*material;
  c*=.54+.46*line*(.76+.28*bevel);
  c*=1.+.09*solder*line+smoothstep(.68,.87,fine)*.42;
  c*=.703+.55*fine+.16*(dust.z-.5)+.27*(drag-.5)-erosion*.43;
  c*=1.-moat*(.55-.71*raised-.58*lip);
  c=mix(c,vec3(.438,.313,.161),inlay*(.54+.34*fine));
  float margin=abs(d-rim+.56);
  c*=.57+.43*smoothstep(.001,.061+aa,margin);
  float verdigris=smoothstep(.52,.703,wet*.18+rain*.42+.218*chips+.29*streak);
  c=mix(c,c*vec3(.437,.567,.364),verdigris*.52*(.26+moat+solder));
  c*=1.-.27*wet;
  c*=mix(vec3(1.04,1.,.944),vec3(.774,.793,.801),uWeather);
  stoneMetal=.033+.063*moat+.37*inlay+.16*raised;
  polish=clamp(.89-fine*.156-.316*wet+.09*erosion-.081*moat-.062*raised-.039*uWeather,.397,.93);
  return c;
}
vec3 byHeight(vec3 vPos,vec3 n,float height) {
  vec3 u=dFdx(vPos),v=dFdy(vPos);
  vec3 t=cross(v,n),b=cross(n,u);
  float det=dot(u,t);
  vec3 slope=sign(det)*(dFdx(height)*t+dFdy(height)*b);
  return normalize(n-clamp(slope/max(1.e-12,abs(det)),vec3(-.61),vec3(.61)));
}
