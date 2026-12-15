uniform vec4 uGlobes[4];
varying vec3 vWorld;
float globeFade(){
  float coverage=1.;
  for(int i=0;i<4;i++){
    vec4 orb=uGlobes[i];
    float r=max(.02,orb.w);
    float d=distance(vWorld,orb.xyz)/r;
    float k=smoothstep(4.6,9.71,distance(cameraPosition,orb.xyz)/r);
    coverage*=smoothstep(.993,2.71,d)*(.263+.737*k);
  }
  return coverage;
}
