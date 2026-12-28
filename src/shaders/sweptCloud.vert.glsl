attribute vec4 aParcel;
varying vec2 vUv,vTile;
varying vec4 vRoll;
varying vec4 vLight;
void main(){
  vec2 home=aParcel.xy;
  float seed=aParcel.z,scale=aParcel.w;
  vec2 normal=normalize(home),side=vec2(-normal.y,normal.x);
  // Follow the displacement of a cloud parcel as the wave overtakes it.
  // The initially still bank accelerates, turns up and curls back down.
  float w=uValleyFront.y;
  float x=frontDistance(home)/w;
  float roll=smoothstep(-2.6,1.12,-x);
  float live=smoothstep(-4.5,-1.33,x)*(1.-smoothstep(2.18,5.46,x));
  float weight=live*uValleyFront.z*uWakeGain;
  if(weight<=.001){
    gl_Position=vec4(0.,0.,2.,1.);
    vUv=vTile=vec2(0.);vRoll=vLight=vec4(0.);
    return;
  }
  vec3 rock=valleySlope(home);
  vec2 slope=rock.yz;
  float bank=smoothstep(-197.,91.,rock.x-uValleyFront.w);
  float phase=4.86*roll+1.47*seed;
  // Over a shoulder the flow sheds a finer, higher trail. Break the
  // broad bank into uneven groups, with the lowest gaps between ridges.
  float group=.5+.27*sin(dot(home,vec2(.008,.011)))+.23*sin(dot(home,vec2(.012,-.005)));
  float vapour=smoothstep(.18,.73,bank+.65*group-.45*scale);
  float tail=smoothstep(-3.7,-1.4,x)*(1.-smoothstep(-.83,.93,x));
  float compress=1.-smoothstep(.07,2.31,abs(x-.22));
  float push=roll*(1.76+.49*scale-.87*vapour)+.33*sin(phase);
  float shear=-dot(slope,side)*bank+.43*cos(phase);
  vec2 pos=home+w*(normal*push+side*shear*roll);
  float up=compress*(.36+2.16*seed*seed+1.23*bank)+.54*roll*sin(phase-1.77);
  float y=uValleyFront.w-159.+w*up+98.*scale;
  y+=vapour*(37.+w*(.89+.88*seed)*tail)+35.*(group-.5);
  vec3 center=vec3(pos.x,y,pos.y);
  vec3 view=cameraPosition-center;
  float distanceToEye=length(view);
  vec3 eye=view/max(.1,distanceToEye);
  float nearBank=dot(eye.xz,normal);
  float size=(153.+318.*scale)*(.91+.21*compress);
  size*=1.-.32*vapour;
  float tall=size*(.46+.27*seed+.12*compress+.22*abs(eye.y)+.43*vapour*tail);
  vec2 p=position.xy*vec2(size,tall);
  vec4 at=viewMatrix*vec4(center,1.);
  at.xy+=p;
  gl_Position=projectionMatrix*at;
  float coverage=smoothstep(.52,1.27,distanceToEye/size);
  coverage*=.45+.55*smoothstep(-.77,.21,nearBank);
  // Grazing views cross more parcels. Limit the optical depth per roll.
  coverage*=.216+.656*smoothstep(.19,.64,abs(eye.y));
  coverage*=(1.-.51*bank)*(.51+.91*group-.42*vapour);
  float density=weight*coverage*(.54+.34*seed+.22*compress);
  // Even the most opaque texel of this roll fails the alpha test.
  if(density<.0035)gl_Position=vec4(0.,0.,2.,1.);
  float tile=floor(16.*seed);
  vTile=vec2(mod(tile,4.),floor(tile*.25));
  vUv=.5+position.xy;
  vRoll=vec4(phase,seed,density,compress);
  vLight=vec4(clamp(.5+.5*nearBank,0.,1.),roll,vapour,tail);
}
