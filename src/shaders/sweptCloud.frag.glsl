uniform sampler2D uBankAtlas,uSalt;
varying vec2 vUv,vTile;
varying vec4 vRoll;
varying vec4 vLight;
void main(){
  vec2 xy=vUv-.5;
  float phase=vRoll.x,seed=vRoll.y;
  float d=dot(xy,xy);
  if(d>=.245)discard;
  vec2 flow=texture2D(uSalt,(xy*5.3+vec2(49.*seed,.34*phase))/256.).rg-.5;
  flow+=.36*(texture2D(uSalt,(xy*16.3+vec2(.27*phase,71.*seed))/256.).rg-.5);
  vec2 curl=vec2(-xy.y,xy.x)*(.7-2.36*d)*(.61+.69*seed);
  vec2 p=xy+curl*sin(phase)+flow*(.052+.038*vRoll.w);
  vec4 sampleCloud=texture2D(uBankAtlas,(vTile+clamp(.5+p,.006,.994))*.25);
  float alpha=sampleCloud.a*vRoll.z*(1.-smoothstep(.11,.245,d));
  if(alpha<.0035)discard;
  float light=sampleCloud.r,top=sampleCloud.b;
  float rim=sampleCloud.g*(.32+.68*top);
  float reflected=vRoll.w*(.55+.59*vLight.y)*(.31+1.13*rim);
  vec3 shade=mix(vec3(.014,.021,.027),vec3(.32,.349,.34),light*light);
  shade+=vec3(.062,.54,.38)*reflected*(.34+top)*(1.-.51*vLight.x);
  shade+=vec3(.168,.182,.177)*rim*rim;
  float gleam=vLight.z*(vRoll.w+.76*vLight.w)*(.13+.67*rim+.26*top);
  shade+=vec3(.048,.57,.361)*gleam;
  gl_FragColor=vec4(shade,min(.89,alpha));
}
