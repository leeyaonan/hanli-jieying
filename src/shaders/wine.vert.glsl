uniform float uAge,uFlight;
uniform vec4 uPour,uBead[3];
uniform vec3 uAxis,uAim;
varying vec3 vNormal,vSight,vTangent;
varying vec2 vFlow;
varying float vSize;
const float TAU=6.28318531;
const vec3 UP=vec3(0.,1.,0.);
void main(){
  float theta=position.x*TAU,s=position.y,k=position.z;
  vec4 from=k>1.5?uBead[int(k)-2]:vec4(0.,0.,0.,uFlight);
  float f=.5*9.81*from.w*from.w;
  vec3 v=uAim-from.xyz+f*UP;
  vec3 tangent=normalize(v);
  vec3 across=normalize(cross(tangent,UP));
  float u=s;
  float radius=.00356;
  float offset=0.,lengthwise=0.;
  if(k>0.){
    // A leading bead and the last drops, following the hand as it lifts.
    float birth=k<1.5?uPour.x+.002:uPour.w+.006+(k-2.)*.048;
    float center=(uAge-birth)/from.w;
    float a=3.14159265*s;
    float d=-cos(a);
    u=center;
    radius=(k<1.5?.0021:k<2.5?.00265:k<3.5?.0019:.00128);
    lengthwise=d*radius*(1.63-.45*center);
    radius*=sin(a)*(1.-.14*d);
    offset=(k<1.5?-.0021:.0028*sin(k*5.67))*sin(center*3.14159265);
    radius*=smoothstep(-.025,.06,center)*(1.-smoothstep(.96,1.,center));
    u=clamp(u,0.,1.);
  }
  vec3 gravity=v-2.*f*u*UP;
  vec3 along=normalize(gravity);
  vec3 normal=cross(along,across);
  float travel=uAge-u*uFlight;
  float phase=(travel-uPour.x)*TAU;
  float pressure=.926+.122*sin(4.38*phase)+.067*sin(8.14*phase+.7);
  float turn=theta+1.37*u+.09*sin(7.43*phase);
  float edge=1.;
  vec3 axis=uAxis-tangent;
  vec3 p=from.xyz+u*(v-f*u*UP);
  if(k<1.5)p+=length(v)*axis*u*exp(-u*12.);
  if(k<.5){
    // Gravity accelerates the lower jet, so its section contracts.
    float feed=smoothstep(uPour.x,uPour.y,travel)*(1.-smoothstep(uPour.z,uPour.w,travel));
    float first=smoothstep(uPour.x,uPour.x+.028,travel);
    float last=1.-smoothstep(uPour.w-.045,uPour.w,travel);
    float wave=u*33.-43.*uAge+1.17*cos(14.*u-29.*uAge+turn);
    float ripple=.09*sin(9.43*phase+2.*turn)+.062*sin(16.1*phase-3.*turn)+.13*cos(wave);
    float pocket=.37*pow(max(0.,sin(17.*phase+turn+3.4*u)),4.);
    ripple-=pocket*smoothstep(.02,.5,u);
    radius*=sqrt(length(v)/length(gravity))*(pressure+ripple);
    radius+=.00279*(1.-smoothstep(0.,.052,u));
    radius=min(radius,.00662);
    radius*=sqrt(feed)*first*last;
    radius*=1.-smoothstep(.984,1.,u);
    edge=.162*cos(10.8*phase+turn)-.12*cos(15.9*phase-2.*turn)+.088*sin(wave)+.062*cos(2.2*wave+turn);
    float sway=sin(3.14159265*u);
    p+=sway*(across*(.00136*sin(3.41*phase)+.00084*cos(17.*u-32.*uAge))
             +normal*(.00137*cos(5.6*phase)+.00061*sin(21.*u-37.*uAge)));
  }
  vec3 radial=cos(theta)*across+sin(theta)*normal;
  vec3 n=k>.5?normalize(radial*sin(s*3.14159265)-.73*along*cos(s*3.14159265))
             :normalize(radial+edge*along+.085*sin(2.*turn+phase*6.1)*normal);
  p+=radius*radial+across*offset+along*lengthwise;
  vec4 eye=modelViewMatrix*vec4(p,1.);
  vNormal=normalMatrix*n;
  vTangent=normalMatrix*along;
  vSight=-eye.xyz;
  vFlow=vec2(u,phase);
  vSize=radius;
  gl_Position=projectionMatrix*eye;
  // The chord to her lips passes the 53 mm near plane before leaving
  // the frame. Preserve its projection without reducing valley depth precision.
  gl_Position.z=max(gl_Position.z,-.9998*gl_Position.w);
}
