import * as T from 'three'
import {U,V,pulse,bell,rad,tau} from '../scene/math.js'
import {craft,patina} from '../scene/court/build.js'
import {edit} from '../timeline/score.js'
import pattern from '../data/flask.json'
import {loadTexture} from '../scene/loading.js'
import contactURL from '../../assets/models/jade-contact.png?inline'

export const loadContact=()=>loadTexture(contactURL,'酒葫芦')

// The lip, basket and pinched waist in #9499 / #9608. Wrist space, metres.
// Measure contact on the same profile as the mesh, also from the palm side.
export function flask(wrist,s,contact,prop) {
  contact.flipY=false
  contact.wrapS=T.RepeatWrapping
  contact.needsUpdate=true
  const touching=U(0)
  const group=new T.Group()
  group.position.fromArray(pattern.center)
  group.rotation.set(...pattern.rotation.map(rad))
  group.name='青玉葫芦'
  wrist.add(group)
  const glow=U(0)
  if(prop)attachJade(group,prop,contact,touching,glow)
  else buildFlask(group,s,contact,touching,glow)
  const [start,arrive,leave,end]=edit.arms.flask
  function update(t){
    const scale=pulse(start,arrive,leave,end,t)
    group.visible=scale>.003
    group.scale.setScalar(scale)
    touching.value=scale**5
    glow.value=bell(leave+.22,.139,t)*.372+bell(arrive-.131,.137,t)*.193
  }
  return {group,update}
}

function buildFlask(group,s,contact,touching,glow){
  const jade=craft(group,'玉身'),gold=craft(group,'鎏金镶边')
  jade.radial(0,0,0,pattern.jade,0x3f937e,72)
  // Inner wall and dark recess remain behind the bevel during inversion.
  gold.radial(0,0,0,[[.011,.083],[.014,.084],[.0126,.088],[.012,.091],[.0135,.093],
    [.0135,.095],[.0128,.0958],[.0087,.0958],[.0081,.0947],[.0081,.09]],0xc29853)
  jade.radial(0,0,0,[[.0081,.09],[.0077,.086],[.006,.071],[0,.069]],0x102925)
  gold.radial(0,0,0,[[0,-.1438],[.03,-.1439],[.038,-.142],[.042,-.144],[.045,-.144],
    [.048,-.142],[.05,-.137],[.051,-.131],[.052,-.128]],0xa88244,72)
  const waist=[[.034,-.019],[.036,-.018],[.036,-.014],[.0355,-.012],[.034,-.0115],
               [.034,.0119],[.0355,.0121],[.036,.0155],[.034,.0175]]
  gold.radial(0,0,0,waist,0xc29748)
  jade.radial(0,0,0,[[.0345,-.012],[.03465,-.011],[.03465,.011],[.0345,.012]],0x183472)
  for(let i=0;i<16;i++){
    const a=i*tau/16,x=Math.sin(a),z=Math.cos(a)
    gold.link(V(.0338*x,-.018,.0338*z),V(.0364*x,-.032,.0364*z),.00147,0xb9874c,9)
  }
  // The original base has a dark, scalloped edge. Fit its lip to the curve.
  gold.sheet(120,5,(u,v)=>{
    const a=tau*u
    const y=-.139+(.013+.00291*Math.sin(8*a)+.00122*Math.cos(16*a))*v
    const r=Math.max(.0468,.048+(.054-.048)*v+(y+.126)*v*.893)+.0019*Math.sin(Math.PI*v)
    return [r*Math.sin(a),y,r*Math.cos(a)]
  },0x674729)
  const enamel=patina(s,.113,.264),leaf=patina(s,.759,.316)
  for(const mat of [enamel,leaf]) {
    const stone=mat===enamel
    const make=mat.onBeforeCompile
    mat.onBeforeCompile=sh=>{
      make(sh)
      Object.assign(sh.uniforms,{uEnamel:glow,uContact:U(contact),uTouch:touching})
      sh.fragmentShader='uniform sampler2D uContact; uniform float uTouch,uEnamel;\n'+sh.fragmentShader
        .replace('#include <roughnessmap_fragment>',`
          float angle=atan(vLoc.x,vLoc.z);
          vec2 chart=vec2(.5+angle*.159154943,(vLoc.y+.144)/.24);
          // The fit is fixed relative to the right wrist. Fade the measured
          // contact as the bottle appears, leaving its neck and spout clear.
          float contact=uTouch*texture2D(uContact,chart).r;
          float vein=f3(vLoc*57.2+glaze);
          float lobe=1.-step(-.034,vLoc.y);
          float boundary=sin(angle*6.+1.23*vein)*.0066+sin(angle*18.)*.0018;
          float band=abs(vLoc.y+.097+boundary);
          float band2=abs(vLoc.y-.059+boundary*.79);
          float fine=sn(vec2(angle*5.2,vLoc.y*162.)+vein);
          float gilt=mix(.011-band2,.017+vein*.002-band,lobe)+.0031*(fine-.5);
          float trim=smoothstep(-.00047,.0002,gilt);
          float wire=1.-smoothstep(.00038,.00144,abs(gilt));
          float bloom=smoothstep(.5,.56,vein+fine*.181);
          float surface=smoothstep(.0181,.023,length(vLoc.xz));
          float well=1.-smoothstep(.0085,.010,length(vLoc.xz));
          float emboss=0.;
          ${stone?`
            float ribbon=1.-smoothstep(.013,.015,abs(vLoc.y));
            float mote=f3(3.2*vLoc*57.2+glaze*.39);
            float bodyLight=smoothstep(.1,.73,vein+.28*mote);
            vec3 body=diffuseColor.rgb*(.72+bodyLight*.577+fine*.13);
            float inlay=1.-smoothstep(.00017,.00047,abs(gilt-.0021));
            float crest=cos(12.*angle+1.73*sin(6.*angle+vLoc.y*316.));
            float lace=smoothstep(.68,.859,crest)*smoothstep(.0012,.006,gilt);
            vec3 fill=mix(vec3(.317,.235,.138),vec3(.726,.442,.147),bloom);
            body=mix(body,fill,trim*(.79+.128*mote));
            body=mix(body,vec3(.975,.685,.286),max(wire,lace*.73));
            float edgeWire=1.-smoothstep(.00011,.00042,abs(gilt+.00166));
            body=mix(body,vec3(.156,.076,.021),inlay*.73);
            body=mix(body,vec3(.863,.501,.144),edgeWire*.78);
            body+=vec3(.056,.109,.094)*smoothstep(.69,.87,mote)*(1.-trim);
            diffuseColor.rgb=mix(diffuseColor.rgb,body,surface*(1.-ribbon));
            emboss=surface*(wire+.56*trim+.21*lace);
          `:`
            diffuseColor.rgb*=.566+.516*vein+.19*fine;
          `}
          #include <roughnessmap_fragment>
          roughnessFactor=clamp(roughnessFactor+.046*vein-.054*emboss,.207,.793);`)
        .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
          metalnessFactor=mix(metalnessFactor,.829,clamp(emboss,.0,1.));`)
        .replace('#include <opaque_fragment>',`
          outgoingLight+=uEnamel*vec3(2.83,1.45,.317)*(.35+fine*1.4)+.038*diffuseColor.rgb;
          ${stone?`
            float gleam=smoothstep(.37,.78,re.y);
            outgoingLight+=diffuseColor.rgb*vec3(.31,.611,.52)*(.3+.59*edge)*gleam;
            outgoingLight+=vec3(.172,.207,.213)*gleam*(.174+.186*edge)*surface;
            outgoingLight*=1.-.944*well*smoothstep(.066,.072,vLoc.y);
          `:''}
          outgoingLight*=1.-contact*vec3(.611,.717,.739);
          #include <opaque_fragment>`)
    }
    mat.customProgramCacheKey=()=>stone?'gourd.jade':'gourd.gold'
  }
  jade.bake(enamel);gold.bake(leaf)
}

// The GLB is authored in wrist-local metres, with all part transforms baked.
// Keep its PBR textures. Add a soft sky reflection because the moving sky is
// a screen pass, and apply the same grip shadow and reveal as the original.
function attachJade(group,{root,meshes},contact,touching,glow){
  const finishes=new Map()
  for(const mesh of meshes){
    const source=mesh.material
    if(!finishes.has(source)){
      const mat=source.clone()
      mat.customProgramCacheKey=()=> 'gourd.inlay'
      mat.onBeforeCompile=sh=>{
        Object.assign(sh.uniforms,{uContact:U(contact),uTouch:touching,uEnamel:glow})
        sh.vertexShader='varying vec3 vJade;\n'+sh.vertexShader
          .replace('#include <begin_vertex>','#include <begin_vertex>\n vJade=position;')
        sh.fragmentShader='varying vec3 vJade; uniform sampler2D uContact; uniform float uTouch,uEnamel;\n'+sh.fragmentShader
          .replace('#include <opaque_fragment>',`
            vec2 gripUV=vec2(.5+atan(vJade.x,vJade.z)*.159154943,(vJade.y+.144)/.24);
            float contact=uTouch*texture2D(uContact,gripUV).r;
            vec3 eye=normalize(vViewPosition);
            vec3 ray=reflect(-eye,normal)*mat3(viewMatrix);
            float facing=clamp(abs(dot(normal,eye)),0.,1.);
            float rim=pow(1.-facing,4.);
            vec3 sky=mix(vec3(.18,.14,.10),vec3(.79,.89,1.),smoothstep(-.22,.42,ray.y));
            sky+=vec3(.95,.85,.68)*pow(max(dot(ray,normalize(vec3(-.42,.68,.6))),0.),18.);
            vec3 tint=mix(vec3(.047),diffuseColor.rgb,metalnessFactor);
            outgoingLight+=mix(tint,vec3(1.),rim*.55)*sky*(1.-roughnessFactor*.72);
            outgoingLight+=uEnamel*vec3(2.83,1.45,.317);
            outgoingLight*=1.-contact*vec3(.611,.717,.739);
            #include <opaque_fragment>`)
      }
      finishes.set(source,mat)
    }
    mesh.material=finishes.get(source)
    mesh.castShadow=mesh.receiveShadow=true
  }
  group.add(root)
}
