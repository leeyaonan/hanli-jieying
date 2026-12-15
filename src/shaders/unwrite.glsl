// A single advancing front for the ink and its grains. p is a texel in
// the last calligraphy plate, measured from its top left.
float unwrite(vec2 p){
  vec2 uv=(p-vec2(99.,16.))/vec2(309.,264.);
  float arc=.082*sin(uv.y*9.+uv.x*4.4)+.043*sin(p.y*.133-p.x*.059);
  vec3 h=fract(floor(p).xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  float fleck=fract((h.x+h.y)*h.z);
  float finish=smoothstep(.385,.494,uv.x)*smoothstep(.45,.73,uv.y);
  return .075+.744*uv.x+.453*uv.y+.231*finish+arc+.134*(fleck-.5);
}
