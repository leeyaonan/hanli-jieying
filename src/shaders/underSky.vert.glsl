varying vec3 vP;
varying vec2 vSt;
uniform float uClock;
void main(){
  float a=uv.x*6.283185;
  float y=uv.y;
  float t=uClock-192.;
  float w=sn(vec2(5.46*sin(a)+2.94*y,8.31*cos(a)+.318*t));
  float angle=sn(vec2(2.918*cos(a)+.035*t,2.918*sin(a)));
  float r=(66.+1413.*y)*(.721+.31*w+.293*angle);
  float h=116.+1446.*y*(.629+.761*angle)+(.5-w)*167.;
  vP=vec3(sin(a)*r,h,cos(a)*r);
  vSt=uv;
  gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.);
}
