uniform float uClock;
varying vec4 vBand;
varying vec3 vHue;
void main(){
  if(vBand.w<=.00001){gl_FragColor=vec4(0.);return;}
  float t=vBand.x, w=vBand.y;
  float e=t*4.13-uClock*.893;
  vec2 a=vec2(e,41.3*vBand.z+w*.653);
  float flare=sn(a);
  vec2 b=vec2(e*2.781,4.913*w+563.*vBand.z+.743*flare);
  float band=sn(b)+.321*sn(b*3.13+flare);
  float wave=sn(vec2(e*6.3,37.*w+317.*vBand.z+.824*band));
  float k=w+.562*(flare-.5)+.174*(band-.6);
  float body=.17+1.31*pow(sat(.691*flare+.42*band),2.73);
  float stripe=.68*sd(k,.351)+.313*sd(k-.147,.06);
  float alpha=body*stripe*(.183+band*.74+.293*wave)*(1.-smoothstep(.612,.993,abs(w)));
  gl_FragColor=vec4(vHue,alpha*vBand.w);
}
