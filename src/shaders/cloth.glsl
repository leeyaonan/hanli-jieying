// Only the captured outer sleeve, hem and loose hair are wind-sensitive.
// Inputs and outputs are model-local, +Y up, +Z towards the terrace.
vec3 windOverCloth(vec3 p, vec3 rest,vec3 garment,vec3 relief,vec3 weave,float t) {
  float fly=smoothstep(16.41,21.42,t)*(1.-smoothstep(32.81,37.63,t));
  float wake=smoothstep(23.,28.21,t)*(1.-smoothstep(32.28,37.71,t));
  float loose=relief.y*(1.-smoothstep(-.31,-.225,rest.z));
  float tip=1.-smoothstep(-.31,1.557,rest.y);
  float tail=(1.-smoothstep(-.377,-.103,rest.z))*(1.-max(max(relief.z,relief.y),max(garment.g,garment.b)));
  float trail=tail*(1.-smoothstep(-.47,1.022,rest.y));
  float bend=(.69+.32*sin(5.*rest.x+t*.83-4.1*tip));
  // Slightly different phases follow the existing separated strands.
  p.x+=loose*tip*tip*(.259*sin(.88*t+rest.x*6.8-tip*5.1)-.263*wake);
  p.y+=loose*tip*.10*sin(1.4*t-4.*tip+rest.x*7.);
  p.z-=loose*tip*(.091+.195*fly)*bend;
  float pull=trail*(.119+.86*wake+.29*fly);
  p.z-=pull*(1.295+.59*bend);
  p.x+=pull*(1.2*rest.x-.821*wake+.271*sin(7.8*tip-t*1.06));
  p.y+=pull*(.147+.18*sin(t*.98+rest.x*15.-6.*tip));
  float sleeve=smoothstep(.45,1.46,abs(rest.x))*relief.z;
  float wrapped=smoothstep(11.45,14.85,t)*(1.-smoothstep(17.54,20.94,t));
  // Let the existing outer sleeve trail under the flexed forearm. Avoid a
  // cloth edge protruding through the elbow as the hands separate.
  float bias=smoothstep(.59,1.025,abs(rest.x))*relief.z;
  p.z-=bias*wrapped*(rest.x<0.?.27:.17);
  p.y-=bias*wrapped*(rest.x<0.?.119:.096);
  float bottom=1.-smoothstep(.62,1.163,rest.y);
  float drag=fly*sleeve*bottom;
  p.z-=drag*(.305+.322*tip+.22*sin(3.7*rest.x+.954*t));
  p.y+=drag*(.072+.095*cos(5.6*rest.x-t*.83));
  return p;
}
