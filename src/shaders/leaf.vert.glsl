uniform vec2 uPage,uWindow,uAnchor;
uniform float uScale;
varying vec2 vTexel;
void main(){
  vTexel=vec2(uv.x,1.-uv.y)*uPage;
  vec2 at=(vTexel-uAnchor)*uScale*vec2(2.,-2.)/uWindow;
  gl_Position=vec4(at,0.,1.);
}
