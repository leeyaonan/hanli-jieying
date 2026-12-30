vec3 E=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
vec3 L=directionalLights[0].direction;
vec3 H=normalize(L+E);
float cN=max(0.,dot(normal,L)),faceV=clamp(dot(normal,E),0.,1.);
float shadow=getShadowMask();
float side=1.-faceV;
float satin=exp(-7.8*pow(abs(dot(H,X)),2.)-49.*pow(abs(dot(H,B)),2.));
float luster=pow(side,2.22);
vec3 beam=directionalLights[0].color*.31*shadow;
float metal=cloth.region.g;
float track=cloth.region.r;
float spark=cloth.region.b;
float steep=max(0.,dot(-L,normal));
float shard=smoothstep(.25,.83,.52*cloth.glint+.48*cloth.sheen);
float fleckLight=.072+1.11*shard*shard;
float selvedge=clamp(1.65*metal,0.,1.);
vec3 direct=totalDiffuse+totalSpecular*mix(.53,.68*fleckLight*uReflect*min(1.6,uGold),selvedge);
vec3 outgoing=direct;
outgoing+=uSilk*(1.-metal)*(
  vec3(1.,.37,.35)*beam*(.29*satin*(.09+.91*cN)*(.044+1.37*cloth.sheen*cloth.sheen)+.116*luster)
  +vec3(.133,.039,.045)*luster*(1.-.63*uWeather)
  +vec3(.29,.063,.049)*steep*beam);
// Transmission is a diffuse lobe. Keep the back face opaque even when folded.
if(!gl_FrontFacing)outgoing*=.64+.36*cN;
outgoing+=vec3(.047,.01,.012)*cloth.base*(.32+.68*steep);
// Broad copper reflection and small sun-facing regions on the oval profiles.
float nv=max(0.,dot(normal,H));
float glint=pow(nv,31.+73.*cloth.fine);
float facet=pow(max(0.,dot(normalize(normal+(cloth.glint-.5)*X*.92),H)),62.);
vec3 goldR=mix(vec3(1.,.373,.125),vec3(1.,.803,.509),spark);
outgoing+=uGold*uReflect*metal*(
  goldR*beam*fleckLight*((glint*.96+3.68*facet*cloth.fine)*(.22+1.2*spark)+.34*luster*cN)
  +vec3(.073,.021,.009)*(.28+1.22*spark));
float fragment=cloth.glint*.59+cloth.sheen*.41;
float tilt=smoothstep(.71,.99,nv+.17*(fragment-.5));
outgoing+=beam*uReflect*uGold*vec3(1.,.59,.32)*spark*metal*(.085+tilt*.81)*(.036+pow(fragment,3.)*2.46)*fleckLight;
outgoing+=uSilk*beam*vec3(.236,.182,.163)*track*(1.-metal)*(.26+cloth.sheen*1.42)*(.33+.69*tilt);
// Low-frequency highlights follow the cylinder-like threads. Only the
// reflected half vector moves. The fibre bundles are stationary in metres.
vec2 q=cloth.meters;
float driftAngle=.86*sin(4.2*q.x-1.74*q.y)+.3*sin(7.56*q.y+.96*q.x);
float floss=sn(q*vec2(15.7,4.86)+vec2(driftAngle,.27*driftAngle));
float edgeLight=smoothstep(.0,1.,.5+.5*dot(B,H));
float flash=smoothstep(.655,.99,floss+.16*(cloth.sheen-.5))*smoothstep(.775,.998,nv+.073*(floss-.68));
outgoing+=beam*uSilk*vec3(1.,.62,.45)*flash*(.17+.71*cloth.sheen)*(.46+.54*cloth.fine)*(.46+.42*edgeLight);
outgoing+=beam*uGold*uReflect*vec3(1.,.403,.097)*spark*metal*(.07+.43*tilt);
float wake=.43+.23*uWake+.22*uGust+.97*uGlow;
float veil=.5+.5*sin(4.1*cloth.meters.y-2.4*uClock+sin(cloth.meters.x*7.));
outgoing+=uEmit*vec3(1.,.104,.146)*cloth.control.b*wake*.31*(1.-.52*uWeather);
float drift=sn(vec2(cloth.meters.x*4.3,cloth.meters.y*1.8-uClock*1.21));
float ribbonPulse=pow(max(.0,veil*.61+drift*.39),5.);
outgoing+=uLight*vec3(1.,.247,.41)*wake*cloth.control.b*ribbonPulse*2.04;
outgoing+=uLight*vec3(1.73,.83,.36)*wake*pow(fragment,5.)*spark*veil*3.;
float boot=max(soleShade(vPatch.xz,uRightSole),soleShade(vPatch.xz,uLeftSole));
float closeIn=exp(-dot(vPatch.xz,vPatch.xz)*7.);
outgoing*=1.-uFooting*(.24*closeIn+.57*boot);
outgoingLight=outgoing;
