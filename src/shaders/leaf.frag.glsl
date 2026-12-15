varying vec2 vTexel;
uniform sampler2D uInk;
uniform vec2 uPage;
uniform float uAge,uAlpha,uExit,uFinal,uUnfold;
float coverage(vec2 p){
  return texture2D(uInk,p/uPage).g;
}
void main(){
  vec2 p=vTexel;
  float body=coverage(p);
  vec2 n=vec2(1.12,1.4);
  float top=coverage(p-n),foot=coverage(p+n);
  float edge=foot-top;
  float haze=coverage(p-vec2(0.,3.6))+coverage(p+vec2(2.,.6))+
             coverage(p-vec2(2.2,.1))+coverage(p+vec2(0.,2.));
  float around=clamp(haze*.16+.19*top+.13*foot,0.,1.);
  vec2 uv=p/uPage;
  float visible=uAlpha*(1.-uExit);
  float spark=0.;
  if(uFinal>.5){
    float t=uUnfold-unwrite(p);
    spark=smoothstep(-.27,-.04,t)*(1.-smoothstep(0.,.08,t));
    visible*=1.-smoothstep(-.052,.113,t);
  }
  // Ivory at the sharp edges, warm gold in the covered strokes. The
  // reflection travels across both lines on a much slower beat than the fade.
  float glint=uv.x+.137*uv.y-uAge*.41+.056*sin(p.y*.103+p.x*.027);
  float gleam=exp(-glint*glint*32.);
  vec3 gold=mix(vec3(1.,.963,.831),vec3(.995,.784,.461),uv.y*.89);
  gold+=vec3(.097,.179,.237)*(.54*gleam+spark);
  gold+=vec3(.07,.119,.132)*edge;
  float ink=clamp(1.06*body,0.,1.);
  float shadow=.55*around*(1.-ink);
  float a=ink+shadow;
  vec3 color=gold*ink+vec3(.071,.083,.067)*shadow;
  gl_FragColor=vec4(color/max(.0001,a),visible*a);
}
