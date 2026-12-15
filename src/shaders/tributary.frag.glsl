uniform float uClock;
varying vec3 vP,vTint;
uniform sampler2D uBillows;
uniform vec2 uCss;
uniform float uJourney;
varying float vEnergy,vDistance;
void main(){
  // Accumulate only the part of the vapour on this side of each
  // luminous strand. Depth testing still clips it against the mountains.
  float air=1.;
  if(uJourney>.002){
    vec4 fog=texture2D(uBillows,gl_FragCoord.xy/uCss);
    float km=fog.z/max(.0001,fog.g);
    float cover=smoothstep(max(.013,km*.47),km*1.89+.124,vDistance);
    #ifdef ONE
      air-=.21*cover*fog.g*uJourney;
    #else
      air-=.57*cover*fog.g*uJourney;
    #endif
  }
  float t=uClock-186.;
  float s=vP.x,w=vP.y;
  #if defined(ONE) || defined(DART)
    float end=smoothstep(.0,.033,s)*(1.-smoothstep(.17,.997,s));
    float thin=sd(w,.177);
    float center=exp(-s*9.);
    float n=sn(vec2(s*6.57-t*2.14,w*7.31+vP.z*33.));
    float energy=end*(.262+1.174*center)*(.59+.617*n)*(1.-w*w);
    energy*=thin+.24*sd(w,.573);
    #ifdef ONE
      energy*=.671+.769*sd(s-.096,.081);
      energy*=1.-smoothstep(.614,.811,s);
    #endif
    #ifdef DART
      float peak=sd(w,.336)*sd(s-.087,.061);
      energy=(energy*.89+.239*peak)*smoothstep(.0,.094,s);
    #endif
    gl_FragColor=vec4(vTint,energy*vEnergy*air);
  #else
    vec2 uv=vec2(s*4.9+.537*t,vP.z*473.+.431*w);
    float broad=sn(uv);
    float pattern=sn(uv*vec2(4.521,16.37)+.876*broad);
    float wispy=.276+.371*broad+.39*pattern+.697*sd(pattern-.56,.047);
    float a=sd(w+.774*(broad-.5),.336)*(1.-w*w);
    a*=smoothstep(.013,.127,s)*(1.-smoothstep(.377,.976,s));
    a*=mix(.79,1.37,smoothstep(.136,.38,s));
    float shift=sin(7.*s+.963*t+29.*vP.z)*.5+.5;
    gl_FragColor=vec4(vTint,air*a*vEnergy*wispy*(.286+.814*shift));
  #endif
}
