uniform float uSkySpan,uAxis,uSpire,uCrown,uGoldShaft;
varying vec3 vWhere;
varying vec2 vCoord;
varying float vFront;
void main(){
  vec2 side=normalize(vec2(cameraPosition.z,-cameraPosition.x)+.0001);
  // Let the front travel beyond the high cloud deck. Preserve the pitch
  // of the lower eddies in world space as the shaft lengthens.
  float span=1.+3.35*uSkySpan;
  // Above the visible crown, carry a thinner afterglow into the high
  // vault. The first row and the horizon keep their original coordinates.
  float altitude=uv.y*span+12.4*max(0.,uv.y-.5)*uSkySpan;
  // Only the foot of the plume pulses with the green orb. Keep the
  // high end inside the far clip even at twice the normal spire height.
  float climb=altitude*min(1.,uSpire)+min(1.36,altitude)*max(0.,uSpire-1.);
  float y=48.+climb*1648.;
  float width=(216.+76.*uCrown+41.*uGoldShaft)*(1.+.19*altitude);
  vec2 xz=side*position.x*width*2.;
  vec3 at=vec3(xz.x,y,xz.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
  vWhere=at;
  vCoord=vec2(2.*position.x,altitude);
  vFront=uv.y;
}
