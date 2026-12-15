// Two lobes of the same energy field as the jets. Both the granite
// and the foliage sample it in world space, even on the reverse angle.
uniform vec3 uPlume;
vec3 flameBounce(vec3 point) {
  vec3 ray=point-vec3(clamp(point.x,-588.,588.),uPlume.y,0.);
  float warmth=smoothstep(-324.,485.,point.x);
  vec3 tint=mix(vec3(1.,.339,.114),vec3(.228,.294,1.),warmth);
  tint=mix(tint,vec3(1.,.662,.26),uPlume.z);
  float incident=1./(1.+dot(ray,ray)*.00000254);
  return tint*uPlume.x*incident*smoothstep(48.,277.,point.y);
}
