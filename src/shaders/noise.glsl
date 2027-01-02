uniform highp sampler3D uVolume;
uniform sampler2D uSalt;
float sat(float x){return clamp(x,0.,1.);}
float hash(float x) {x=fract(x*.1031);x*=x+33.33;x*=x+x;return fract(x);}
float hash2(vec2 p) {
  vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);
}
float sd(float n,float width) {return exp(-abs(n)/max(width,1.e-4));}
float ns(vec3 v) {return texture(uVolume,(v+.5)/128.).r;}
float noise3(vec3 v) {
  vec3 b=floor(v),f=fract(v);
  return texture(uVolume,(b+f*f*(3.-2.*f)+.5)/128.).r;
}
float sn(vec2 p) {
  vec2 q=fract(p);
  return textureLod(uSalt,(floor(p)+q*q*(3.-2.*q)+.5)/256.,0.).r;
}
vec3 n3(vec2 p) {
  vec2 q=fract(p);
  return textureLod(uSalt,(floor(p)+q*q*(3.-2.*q)+.5)/256.,0.).rgb;
}
const mat2 turn=mat2(.832,-.555,.555,.832);
float f2(vec2 v,vec4 band) {
  float a=.505*sn(v);v=turn*v*2.03+17.9;
  a+=.252*mix(.5,sn(v),band.x);v=turn*v*2.06+8.7;
  a+=.131*mix(.5,sn(v),band.y);v=turn*v*2.09+5.1;
  a+=.071*mix(.5,sn(v),band.z);v=turn*v*2.11+6.5;
  return a+.041*mix(.5,sn(v),band.w);
}
float f2(vec2 v) {return f2(v,vec4(1.));}
float f3(vec3 v) {
  return .534*noise3(v)+.267*noise3(v.yzx*2.07+6.15)
      +.133*noise3(v.zxy*4.46+28.2)+.066*ns(v*9.18);
}
float ribbon(float w,float s){return pow(max(0.,1.-abs(w)*s),2.);}
vec3 spectral(float x){
  return .54+.46*cos(6.283185*(x+vec3(0.,.6667,.3333)));
}
