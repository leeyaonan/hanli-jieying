uniform float uClock,uTrain,uCloth,uWake,uGust,uWave,uWindScale,uEarly;
uniform vec2 uExtent;
uniform highp sampler2D uSpine;
float clothLength(float v){
  return (1.-v)*5.25+5.41*uTrain*pow(max(0.,1.-v*2.263),1.36);
}
vec4 spineAt(float s){
  float j=clamp(192.+64.*s,0.,767.99);
  int i=int(floor(j));
  return mix(texelFetch(uSpine,ivec2(i,0),0),texelFetch(uSpine,ivec2(i+1,0),0),fract(j));
}
vec3 carpetAt(vec2 uv){
  float x=(uv.x-.5)*uExtent.x,s=clothLength(uv.y)-2.305;
  vec4 spine=spineAt(s);
  float t=uClock,w=uWindScale;
  float dd=length(vec2(x,.736*s));
  float free=smoothstep(.342,1.49,dd);
  float flank=smoothstep(.78,1.57,abs(x));
  float lead=1.-smoothstep(-2.305,-.61,s);
  float rear=smoothstep(1.05,2.91,s);
  float phase=3.83*t-2.28*s+.25*sin(1.4*x+1.81*t);
  float slope=abs(spineAt(s+.025).y-spineAt(s-.025).y)*20.;
  float tension=1.-.26*smoothstep(.22,.96,slope);
  float wind=(.31+.69*w)*(.51+.45*uWake+.13*uGust);
  wind=min(wind,1.02+.26*max(0.,w-1.)+.068*min(1.,uGust));
  float turn=(.021+.108*lead+.055*rear)*sin(1.63*t-.82*s+2.22)+.034*sin(.69*phase);
  turn*=1.-uTrain*(.62*lead+.24);
  float crosswind=.043*sin(3.68*x-.87*s+2.41*t)+.019*sin(6.87*x-2.79*s+3.43*t);
  float corner=flank*(.088+.042*sin(.78*phase+1.25*x)+.022*cos(1.23*phase-1.96*x));
  float bias=(.035+.049*rear)*sin(.92*phase-.55*x+1.2)*sin(x*1.93);
  float ripple=(.29+.79*flank)*crosswind+corner+bias+x*turn;
  float scale=free*uWave*uCloth;
  float lateral=.019*flank*sin(phase+.48*x)*wind*scale;
  float y=scale*(-.146*x*rear*uEarly-.047*x*lead*uTrain+wind*ripple*tension*(1.-.29*uTrain)+.115*flank*smoothstep(.32,1.,lead)+.011*sin(8.*x+.63*phase));
  return spine.xyz+vec3(cos(spine.w)*(x+lateral),y,sin(spine.w)*(x+lateral));
}
