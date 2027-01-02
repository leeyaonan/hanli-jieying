uniform highp sampler3D uField;
uniform float uClock, uFlowTime, uHigh;
uniform vec3 uOrigin;
uniform mat3 uEyes;
uniform sampler2D uSolid,uSalt;
uniform vec2 uShift,uScale,uNearFar;
uniform sampler2D uCloudHistory;
uniform mat4 uPrevClip;
uniform vec3 uPrevEye;
uniform float uCloudDelta;
varying vec2 vUv;
const vec2 windRate=vec2(2.36,-.83);

// Only blend premultiplied light, opacity and the first distance moment.
// Keep the current solid stop distance intact for the depth-aware upsample.
vec3 accumulate(vec3 cloud,float stop,vec3 ray){
  if(uCloudDelta<=0.||cloud.g<.005||uValleyFront.z>.3)return cloud;
  // Undo the field translation to find this parcel in the last frame.
  vec3 p=uOrigin+ray*(1000.*cloud.b/cloud.g);
  p.xz+=windRate*uCloudDelta;
  vec4 clip=uPrevClip*vec4(p,1.);
  if(clip.w<=0.)return cloud;
  vec2 uv=.5+.5*clip.xy/clip.w;
  if(any(greaterThan(abs(uv-.5),vec2(.5))))return cloud;
  float motion=length(uv-vUv);
  if(motion>.05)return cloud;
  vec4 old=textureLod(uCloudHistory,uv,0.);
  float km=length(p-uPrevEye)*.001;
  float depthError=abs(old.b/max(old.g,.001)-km)/(.025+.12*km);
  float solidError=abs(old.a-stop)/(.023+.07*stop);
  float change=max(max(depthError,solidError),abs(old.g-cloud.g)*8.);
  // Fast rolling fronts and disocclusions should follow the new sample.
  float keep=.64*(1.-smoothstep(.25,1.,change))*(1.-smoothstep(.008,.05,motion));
  keep*=1.-smoothstep(.01,.3,uValleyFront.z);
  float lightError=abs(old.r/max(old.g,.001)-cloud.r/cloud.g);
  return mix(cloud,old.rgb,keep*(1.-smoothstep(.018,.087,lightError)));
}

// High-pass the existing random tile. A small offset around each midpoint
// breaks up striations without projecting an ordered lattice onto the cloud.
float rayPhase(){
  vec2 uv=gl_FragCoord.xy/vec2(textureSize(uSalt,0));
  float jitter=textureLod(uSalt,uv,0.).r-textureLod(uSalt,uv,1.).r;
  return .5+jitter*.14;
}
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
  vec2 wind=uFlowTime*windRate;
  vec3 stepRay=ray*vec3(.000681,.00128,.000681);
  vec3 uvw=(uOrigin+vec3(wind.x,0.,wind.y))*vec3(.000681,.00128,.000681);
  float hash=rayPhase();
  hash=mix(hash,.476+.334*(hash-.476),smoothstep(185.36,186.78,uClock));
  float t=11.+10.*hash;
  float alpha=0., lit=0., depth=0.;
  float dt=14.-uHigh*5.;
  // Both bounds are uniform for the whole march, including the lee.
  float inner=max(0.,uValleyFront.x-6.4*uValleyFront.y);
  float outer=uValleyFront.x+5.*uValleyFront.y;
  float strength=uValleyFront.z*uWakeGain;
  float quiet=.91*smoothstep(0.,.48,strength);
  float w=uValleyFront.y;
  float stepLimit=max(19.0,w*(0.61+0.22*(1.-uHigh)));
  float refine=smoothstep(.18,.66,strength);
  // Allow for the full displaced slab. The crest can rise by at most
  // (98 + 19) * 1.24, the lee can fall by 51, per unit of strength.
  float top=562.+148.*strength, bottom=4.-51.*strength;
  float enter=ray.y<-.00001?(uOrigin.y-top)/(-ray.y):0.;
  // Entire segments above or below the cloud slab need no samples.
  float endY=uOrigin.y+ray.y*stopAt;
  if(min(uOrigin.y,endY)>=top||max(uOrigin.y,endY)<=bottom){
    gl_FragColor=vec4(0.,0.,0.,stopAt*.001);return;
  }
  float highBanks=smoothstep(8.,13.,uClock)*(1.-smoothstep(43.,53.,uClock));
  float amber=smoothstep(190.97,191.51,uClock)*(1.-smoothstep(192.25,192.714,uClock));
  float subEnd=t,stride=0.,remain=0.;
  const int maxSlices=5;
  // Keep the original 46 coarse intervals and their endpoints. Only a
  // long interval crossing the bank gets subdivided. The last partial
  // slice grows continuously, even as the front moves between steps.
  for(int i=0;i<46*maxSlices;i++){
    if(t>=stopAt)break;
    if(remain<=0.){
      float y=uOrigin.y+t*ray.y;
      if((ray.y>0.&&y>=top)||(ray.y<0.&&y<=bottom))break;
      float span=min(dt,stopAt-t);
      subEnd=t+span;
      dt=dt*(1.117-.036*uHigh)+.26;
      if(subEnd<=enter){t=subEnd;continue;}
      remain=span;
      stride=span;
      if(refine>0.&&span>stepLimit){
        vec2 centre=uOrigin.xz+(t+.5*span)*ray.xz;
        float gap=abs(length(centre)-uValleyFront.x-.28*w)-.5*span;
        float weight=refine*(1.-smoothstep(.85*w,2.18*w,gap));
        float count=mix(1.,min(span/stepLimit,float(maxSlices)),weight);
        stride=span/count;
      }
    }
    float base=t;
    float ds=min(stride,remain);
    float at=t+ds*(.418+.164*hash);
    float h=uOrigin.y+at*ray.y;
    remain-=ds;
    if(remain<=.0005){remain=0.;t=subEnd;}else{t+=ds;}
    vec3 p=uvw+at*stepRay;
    // Sample the undisturbed field at the parcel's former position.
    // Stop distances and solid depth always remain in real coordinates.
    vec2 wake=vec2(0.);
    if(strength>0.){
      vec3 world=uOrigin+at*ray;
      float r2=dot(world.xz,world.xz);
      if(r2>=inner*inner&&r2<=outer*outer){
        float offset=(sqrt(r2)-uValleyFront.x)/w;
        float focus=1.-smoothstep(2.46,5.68,abs(offset+.71));
        float shift=quiet*focus*(.5-hash)*(10.+.164*ds);
        at=clamp(at+shift,base,base+ds);
        h=uOrigin.y+at*ray.y;
        world=uOrigin+at*ray;
        p=uvw+at*stepRay;
        wake=frontWake(world);
        // Small rolls ride with the field, independent of the screen grid.
        if(wake.x>0.){
          vec4 gust=textureLod(uField,p.zxy*2.73+vec3(.041,uFlowTime*.0018,.271),0.);
          float shape=(gust.g-.5)*.83+(gust.r-.5)*.56;
          wake.x*=clamp(.91+1.12*shape,.51,1.24);
        }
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
    if(h>=562.||h<=4.)continue;
    vec4 a=textureLod(uField,p,0.);
    float thin=smoothstep(288.,478.,h);
    float low=1.-smoothstep(33.,213.,h);
    float cushion=.084*exp(-abs(h-181.)*.017);
    float cut=.536-.039*amber+.213*thin+.295*low-cushion-.056*highBanks*smoothstep(121.,292.,h);
    cut+=.226*wake.y-(.127+.093*(a.g-.48))*wake.x;
    // Max secondary density is .234*.51 + .065*.5 < .153.
    if(a.r<=cut-.214)continue;
    vec4 b=textureLod(uField,p.yzx*3.125+vec3(.063,uFlowTime*.00183,.072),0.);
    float density=a.r+.234*(b.r-.49)+.065*(b.g-.5);
    if(density>cut-.061){
      float cloud=smoothstep(-.061,.286,density-cut);
      float micro=textureLod(uField,p.zxy*10.51+vec3(uFlowTime*.00101),0.).r;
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
  }
  gl_FragColor=vec4(accumulate(vec3(lit,alpha,depth),stopAt*.001,ray),stopAt*.001);
}
