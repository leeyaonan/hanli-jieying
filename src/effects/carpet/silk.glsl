// vSilk 由后向前增加。贴图从迎风的前缘向尾部增加，单位为米。
varying float vMetres; varying vec2 vSilk;
varying vec3 vAcross,vPatch;
uniform sampler2D uBase,uDetail,uParams,uLoom,uThread;
uniform vec4 uLeftSole,uRightSole;
uniform float uClock,uTrain,uGlow,uGust,uWeather,uWake,uFooting,uSilk,uGold,uLight,uEmit,uReflect;
float soleShade(vec2 p,vec4 sole) {
    vec2 h=sole.zw-sole.xy;
    float t=clamp(dot(p-sole.xy,h)/max(.0001,dot(h,h)),0.,1.);
    vec2 v=p-sole.xy-t*h;
    return exp(-dot(v,v)*337.);
}
struct Warp {
    vec3 base;
    vec3 region;
    vec3 control;
    vec3 relief;
    vec2 meters;
    float fine;
    float grain;
    float sheen;
    float glint;
};
Warp readSilk(){
    Warp a;
    a.meters=vec2(3.15*vSilk.x,vMetres);
    vec2 uv=a.meters/vec2(3.15,10.66);
    // Use the larger projected sample for specular filtering; the maps have aniso+mips.
    float dia=max(length(dFdx(a.meters)),length(dFdy(a.meters)));
    float weave=1.-smoothstep(.0019,.006,dia);
    a.fine=1.-smoothstep(.005,.035,dia);
    a.region=texture2D(uDetail,uv).rgb;
    a.control=texture2D(uParams,uv).rgb;
    vec3 loom=texture2D(uLoom,a.meters/vec2(.48,.55)).rgb-.5;
    a.grain=weave*loom.b;
    vec3 pattern=texture2D(uBase,uv).rgb;
    float gilt=a.region.g;
    vec3 gold=mix(vec3(.27,.047,.017),vec3(.94,.408,.119),a.region.b);
    float rim=min(1.-vSilk.y,vSilk.y);
    float hem=1.-smoothstep(.0003,.0018,rim);
    vec2 soie=a.meters+vec2(.035,.05)*sin(a.meters.yx*13.);
    float moire=f2(soie*vec2(6.3,2.9));
    float fleck=texture(uSalt,soie*vec2(.071,.026)).b;
    a.sheen=smoothstep(.21,.81,.74*moire+.26*fleck);
    float grainLight=clamp(.5+.94*(moire-.5)+.31*(fleck-.5),0.,1.);
    vec3 dye=mix(vec3(.64,.35,.42),vec3(1.,.75,.79),grainLight);
    pattern*=mix(dye,vec3(.99,.85,.83),a.region.r*.68)*(.78+.49*moire+.12*(fleck-.5));
    a.base=mix(pattern,gold,gilt)*(1.+.295*a.grain);
    a.base=mix(a.base,vec3(.81,.153,.116),.44*hem);
    vec3 emboss=texture2D(uThread,uv).xyz*2.-1.;
    vec2 dx=emboss.xy*(.34+.66*a.fine)+loom.xy*.19*weave+vec2(moire-.5,fleck-.5)*.084*a.fine;
    dx+=gilt*(vec2(fleck,moire)-.5)*.59*a.fine;
    a.relief=normalize(vec3(dx,max(.26,emboss.z)));
    // Anchored, softly filtered local satin facets. Never use time to locate stitches.
    a.glint=texture(uSalt,a.meters*vec2(.235,.171)).g;
    return a;
}
