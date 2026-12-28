uniform highp sampler3D uField;
uniform float uClock, uFlowTime, uWeather, uHigh;
uniform vec3 uOrigin;
uniform mat3 uEyes;
uniform sampler2D uSolid;
uniform vec2 uShift,uScale,uNearFar;
varying vec2 vUv;
void main(){
  vec3 viewRay=vec3((vUv*2.-1.+uShift)*uScale,-1.);
  vec3 ray=normalize(uEyes*viewRay);
  float z=texture2D(uSolid,vUv).r;
  float hit=length(viewRay)*uNearFar.x*uNearFar.y/mix(uNearFar.y,uNearFar.x,z);
  // Only integrate in front of the first visible surface. For a nearby
  // hand or strand, compute the background for neighbouring high-res rays.
  float stopAt=hit<29.?4550.:min(4550.,hit);
  float ceiling=1.-smoothstep(.32,.83,ray.y)*smoothstep(334.,512.,uOrigin.y);
  if(ceiling<.001){gl_FragColor=vec4(0.,0.,0.,stopAt*.001);return;}
  vec2 wind=uFlowTime*vec2(2.36,-.83);
  vec3 stepRay=ray*vec3(.000681,.00128,.000681);
  vec3 uvw=(uOrigin+vec3(wind.x,0.,wind.y))*vec3(.000681,.00128,.000681);
  float hash=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  hash=mix(hash,.476+.334*(hash-.476),smoothstep(185.36,186.78,uClock));
  float t=11.+10.*hash;
  float alpha=0., lit=0., depth=0.;
  float dt=14.-uHigh*5.;
  // Both bounds are uniform for the whole march, including the lee.
  float inner=max(0.,uValleyFront.x-6.4*uValleyFront.y);
  float outer=uValleyFront.x+5.*uValleyFront.y;
  float quiet=.79*smoothstep(.0,.48,uValleyFront.z*uWakeGain);
  for(int i=0;i<46;i++){
    if(t>=stopAt)break;
    float ds=min(dt,stopAt-t);
    float at=t+ds*(.418+.164*hash);
    float h=uOrigin.y+at*ray.y;
    if((ray.y>0.&&h>562.)||(ray.y<0.&&h<4.))break;
    vec3 p=uvw+at*stepRay;
    // Sample the undisturbed field at the parcel's former position.
    // Stop distances and solid depth always remain in real coordinates.
    vec2 wake=vec2(0.);
    if(uValleyFront.z*uWakeGain>0.){
      vec3 world=uOrigin+at*ray;
      float r2=dot(world.xz,world.xz);
      if(r2>=inner*inner&&r2<=outer*outer){
        // Only the steep leading bank amplifies inter-ray jitter into
        // a visible grid. Pull these samples toward the step centre.
        // Keep the step count and depth termination identical.
        float offset=(sqrt(r2)-uValleyFront.x)/uValleyFront.y;
        float focus=1.-smoothstep(2.46,5.68,abs(offset+.71));
        float shift=quiet*focus*(.5-hash)*(10.+.164*ds);
        at=clamp(at+shift,t,t+ds);
        h=uOrigin.y+at*ray.y;
        world=uOrigin+at*ray;
        p=uvw+at*stepRay;
        wake=frontWake(world);
        // Backtrace through the rolling bank. The low side is pushed
        // out, the top curls back and a weaker eddy fills the hollow.
        vec2 radial=world.xz/max(1.,length(world.xz));
        float above=clamp((h-uValleyFront.w)/133.,-1.,1.);
        float tilt=dot(radial,vec2(.54,-.84));
        float lift=(98.+19.*tilt)*wake.x-51.*wake.y;
        float carry=(54.-52.*above)*wake.x+(21.+32.*above)*wake.y;
        float shear=tilt*(38.*wake.x-23.*wake.y);
        h-=lift;
        p.y-=lift*.00128;
        p.xz-=.000681*(radial*carry+vec2(-radial.y,radial.x)*shear);
      }
    }
    vec4 a=texture(uField,p);
    vec4 b=texture(uField,p.yzx*3.125+vec3(.063,uFlowTime*.00183,.072));
    float thin=smoothstep(288.,478.,h);
    float low=1.-smoothstep(33.,213.,h);
    float density=a.r+.234*(b.r-.49)+.065*(b.g-.5);
    float cushion=.084*exp(-abs(h-181.)*.017);
    float highBanks=smoothstep(8.,13.,uClock)*(1.-smoothstep(43.,53.,uClock));
    float amber=smoothstep(190.97,191.51,uClock)*(1.-smoothstep(192.25,192.714,uClock));
    float cut=.536-.039*amber+.213*thin+.295*low-cushion-.056*highBanks*smoothstep(121.,292.,h);
    cut+=.226*wake.y-(.127+.093*(a.g-.48))*wake.x;
    if(density>cut-.061){
      float cloud=smoothstep(-.061,.286,density-cut);
      float micro=texture(uField,p.zxy*10.51+vec3(uFlowTime*.00101)).r;
      cloud=smoothstep(.0,1.,max(0.,cloud+(micro-.5)*.314));
      float edge=(1.-smoothstep(426.,562.,h))*smoothstep(4.,119.,h);
      float thickness=cloud*(.014-.007*thin)*smoothstep(18.,144.,at);
      thickness*=edge*ceiling*smoothstep(-.061,.042,density-cut)*(1.-smoothstep(3320.,4550.,at));
      thickness*=1.+.49*wake.x-.68*wake.y;
      float extinction=1.-exp(-ds*thickness);
      float lightThrough=1.-smoothstep(-.027,.37,a.b+.225*(b.b-.5)-cut+.08);
      float overhead=smoothstep(103.,414.,h);
      float illumination=.098+.535*lightThrough+.358*overhead;
      illumination+=.121*(micro-.5)+.21*(.55-b.r);
      illumination+=wake.x*(.11+.41*lightThrough+.21*overhead)-.057*wake.y;
      float stagger=extinction*(1.-alpha);
      float km=at*.001;
      lit+=stagger*illumination;
      depth+=stagger*km;
      alpha+=stagger;
      if(alpha>.994)break;
    }
    t+=dt;
    dt=dt*(1.117-.036*uHigh)+.26;
  }
  gl_FragColor=vec4(lit,alpha,depth,stopAt*.001);
}
