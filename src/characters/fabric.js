import * as T from 'three'
import {U} from '../scene/math.js'
import nails from '../shaders/fingertips.glsl?raw'
import lids from '../shaders/lids.glsl?raw'
import {loadTexture} from '../scene/loading.js'
import patches from '../../assets/models/mu-expression.png?inline'
import noise from '../shaders/noise.glsl?raw'

export async function tailor(s){
  const pigment=await loadTexture(patches,'慕沛灵面部')
  pigment.flipY=false
  pigment.colorSpace=T.SRGBColorSpace
  pigment.anisotropy=4
  pigment.needsUpdate=true
  const expression=U(new T.Vector2()),eyeAim=U(new T.Vector2())
  const flaskSpace=U(new T.Matrix4()),held=U(0)
  const inside=U(0),shift=U(0),intent=U(0)
  const apply=(mesh,arm=false,holdsVial=false)=>{
    const m=mesh.material=mesh.material.clone()
    m.roughness=.81
    m.metalness=.025
    m.normalScale?.set(.71,.71)
    m.map.anisotropy=4
    mesh.castShadow=mesh.receiveShadow=true
    const z=mesh.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
    const g=mesh.geometry
    if(arm){
      for(const [key,n] of Object.entries({_tones:3,_digit:4,_shelter:2}))
        if(!g.hasAttribute(key))g.setAttribute(key,new T.BufferAttribute(new Float32Array(g.attributes.position.count*n),n))
    }else{
      if(!g.attributes._register){
        const pos=g.attributes.position
        const ref=new T.BufferAttribute(new Float32Array(pos.count*2),2)
        for(let i=0;i<pos.count;i++)ref.setXY(i,pos.getX(i),pos.getY(i))
        g.setAttribute('_register',ref)
      }
      if(!g.attributes._palette){
        const empty=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3)
        g.setAttribute('_palette',empty);g.setAttribute('_drape',empty)
      }
    }
    for(const mat of [m,z]){
      const depth=mat===z
      mat.onBeforeCompile=sh=>{
        Object.assign(sh.uniforms,s,{uInside:inside,uFlap:shift,uFlaskSpace:flaskSpace,uGripsVial:U(holdsVial?1:0),uHeld:held,uStoredPigment:U(pigment),uExpression:expression,uEyeAim:eyeAim,uConcern:intent})
        sh.vertexShader=(arm?'attribute vec3 _tones; attribute vec4 _digit; attribute vec2 _shelter; varying vec2 vShelter; varying vec4 vDigit; varying vec3 vGourd; uniform mat4 uFlaskSpace;\n':'attribute vec3 _palette,_drape; attribute vec2 _register;\n')+`
          varying vec3 vTailoring,vUnposed;
          uniform float uFlowTime,uFlap,uConcern;
          uniform vec2 uExpression;
        `+sh.vertexShader.replace('#include <begin_vertex>',`
          #include <begin_vertex>
          vTailoring=${arm?'_tones':'_palette'};
          vUnposed=position;
          ${arm?'vDigit=_digit;vShelter=_shelter;':''}
          ${arm?'':`
            vUnposed.xy=_register;
            float y=position.y;
            if(y>1.523 && position.z>.072) {
              vec2 chart=vec2(280.,300.)+(_register-vec2(0.,1.596))*vec2(3200.,-3200.);
              float rhs=step(chart.x,261.);
              float d=mix((chart.x-375.)/51.,(153.-chart.x)/51.,rhs);
              float arc=chart.y-10.2*rhs+7.9*d-15.*d*d;
              float brow=smoothstep(.0,.527,1.19-d*d)*smoothstep(.072,.085,position.z);
              float upper=smoothstep(215.,243.,arc)*(1.-smoothstep(249.,286.,arc));
              transformed.y-=.00224*uExpression.x*brow*upper;
              transformed.z+=.00043*uExpression.x*brow*upper;
              // Lift the inner end of the actual brow more than the outer,
              // especially in S102 and S134. Coordinates in the same chart.
              float lift=smoothstep(128.,201.,arc)*(1.-smoothstep(220.,253.,arc));
              float inward=smoothstep(-.23,.91,-d)*(1.-smoothstep(1.26,2.17,-d));
              float rim=lift*smoothstep(.062,.081,position.z);
              transformed.y+=.0056*uConcern*inward*rim;
              transformed.x-=.00096*sign(position.x)*uConcern*rim*inward;
            }
            vec3 d=_drape;
            float air=uFlap*(1.-smoothstep(.76,1.15,y));
            float manner=sin(position.x*16.+position.y*8.9+uFlowTime*2.91);
            float eddy=sin(position.x*23.-position.y*12.61-uFlowTime*4.37);
            float hem=smoothstep(.021,.31,y)*(1.-smoothstep(.61,.987,y))*d.x;
            transformed.x+=.026*hem*uFlap*eddy;
            transformed.z+=air*hem*(.012*manner-.023);
            transformed.z+=(.048*manner+.034*eddy)*air*d.y;
            transformed.x+=.071*eddy*air*d.y;
            transformed.y+=.038*d.y*air*manner;
          `}`)
        if(depth)return
        if(arm)sh.vertexShader=sh.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
          vGourd=((uFlaskSpace*modelMatrix)*vec4(transformed,1.)).xyz;`)
        sh.fragmentShader=noise+(arm?nails:lids)+`
          varying vec3 vTailoring,vUnposed;
          uniform float uInside,uDay,uWeather,uWind,uFlap,uPointGlow,uClock;
          uniform vec3 uFlashColor;
        `+sh.fragmentShader
          .replace('#include <clipping_planes_fragment>',`#include <clipping_planes_fragment>
            ${arm?'':`if(uInside>.5&&(vUnposed.y>1.473||vTailoring.g>.56))discard;`}`)
          .replace('#include <color_fragment>',`#include <color_fragment>
            vec3 base=${arm?'diffuseColor.rgb':'relax(diffuseColor.rgb,vUnposed)'};
            float skin=clamp(vTailoring.r,0.,1.);
            float hair=${arm?'0.':'vTailoring.g'};
            float temple=smoothstep(1.467,1.544,vUnposed.y)*smoothstep(.027,.067,vUnposed.z);
            float drape=0.;
            ${arm?'':`
              // S021. The gap exposed when this sleeve is raised used to
              // carry a jagged contact shadow from Studio's resting pose.
              float depth=abs(vUnposed.x);
              float cone=smoothstep(.087,.147,depth)*(1.-smoothstep(.167,.212,depth));
              cone*=smoothstep(1.068,1.153,vUnposed.y)*(1.-smoothstep(1.241,1.34,vUnposed.y));
              drape=cone*(1.-smoothstep(.048,.089,vUnposed.z));
              vec3 silk=vec3(.0088,.086,.079)*(.73+.33*ns(vUnposed*vec3(67.,26.,94.)));
              base=mix(base,silk+.183*min(base,vec3(.117)),min(1.,1.54*drape));
              float loose=smoothstep(1.06,1.17,vUnposed.y)*(1.-smoothstep(1.212,1.287,vUnposed.y));
              float darkFold=smoothstep(.155,.207,depth)*loose;
              base=mix(base,silk+.34*base,.713*darkFold);
              // This region belongs to the original hair above and behind
              // the shoulders. Keep the long highlights in its texture.
              float backHair=smoothstep(.084,.147,-vUnposed.z)*smoothstep(1.21,1.42,vUnposed.y);
              hair=clamp(max(hair,backHair),0.,1.);
              float sweep=abs(vUnposed.x)+.017*sin(vUnposed.y*33.+vUnposed.z*7.7);
              float topKnot=smoothstep(1.553,1.647,vUnposed.y);
              float bunch=vUnposed.y+.64*abs(vUnposed.x)+.043*cos(vUnposed.z*13.+vUnposed.y*22.);
              sweep=mix(sweep,bunch,topKnot);
              float line=sn(vec2(671.*sweep+193.*vUnposed.z,23.*vUnposed.y));
              float cluster=sn(vec2(214.*sweep+61.*vUnposed.z,14.3*vUnposed.y));
              base*=mix(vec3(1.),vec3(.427,.546,.72)*(.421+.593*line+.316*cluster),hair);
              float wisps=sn(vec2(1191.*sweep+271.*vUnposed.z,37.*vUnposed.y));
              base+=vec3(.036,.027,.024)*(.42+.58*topKnot)*pow(wisps,3.)*cluster*hair;
              base=complexion(base,vUnposed,skin*(1.-hair));
              base=mix(base,base*vec3(.736,.688,.716),lidFilm*.869);
            `}

            ${arm?`
              base=mix(base,handPigment(base,vUnposed),skin);
            `:''}
            float amber=smoothstep(.046,.22,base.r-base.b)*smoothstep(.163,.47,base.g)*(1.-skin);
            float skinLight=dot(base,vec3(.31,.561,.129));
            float suit=(1.-hair)*(1.-skin);
            float dye=smoothstep(.011,.103,base.g-base.r);
            float fine=ns(vUnposed*vec3(731.,338.,615.));
            float thread=noise3(vUnposed*vec3(247.,187.,391.));
            vec3 sea=mix(vec3(1.,.92,.87),vec3(.777,.858,.917),dye);
            vec3 peach=base*vec3(1.126,1.022,1.02);
            vec3 satin=base*sea*(.941+.087*fine+.052*thread);
            diffuseColor.rgb=mix(satin,peach,skin);
            diffuseColor.rgb=mix(diffuseColor.rgb,base*(.58+thread*.18),hair*.743);
            diffuseColor.rgb*=mix(vec3(1.),vec3(.886,.951,.969),uWeather);`)
          .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
            roughnessFactor=clamp(roughnessFactor+.017+.096*skin-.081*amber,.324,.934);
            ${arm?'roughnessFactor=mix(roughnessFactor,.575-.288*nail,skin);':`
              roughnessFactor=mix(roughnessFactor,.607,skin*.83);
              roughnessFactor=mix(roughnessFactor,.316,lidFilm*.837);
              roughnessFactor=mix(roughnessFactor,.563,hair*.693);`}`)
          .replace('#include <metalnessmap_fragment>',`#include <metalnessmap_fragment>
            metalnessFactor=mix(.021,.643,amber*(1.-.858*temple));`)
          .replace('#include <normal_fragment_maps>',`
            vec3 untexturedN=normal;
            #include <normal_fragment_maps>
            normal=normalize(mix(normal,untexturedN,${arm?'skin*(.726+.271*nail)':'max(temple*.64,drape*.603)'}));`)
          .replace('#include <opaque_fragment>',`
            vec3 eyeN=normalize(vViewPosition);
            float grazing=pow(1.-clamp(dot(eyeN,normal),.0,1.),3.84);
            float shine=smoothstep(.04,.53,skinLight);
            vec3 key=mix(vec3(.946,.724,.52),uFlashColor,.77*uWeather);
            vec3 worldN=normal*mat3(viewMatrix);
            float back=clamp(dot(worldN,normalize(vec3(.57,.71,-.17)))*.51+.49,0.,1.);
            float shade=1.-smoothstep(.11,.93,worldN.y);
            outgoingLight*=vec3(1.,.977,.962)*(1.-uDay*(.119+.149*shade));
            outgoingLight+=key*grazing*(1.-.846*temple)*(.083+.089*shine+.26*amber+.138*back+.213*hair*uDay)*(.62+uPointGlow);
            outgoingLight+=diffuseColor.rgb*(.079+.118*uWeather+.083*uPointGlow);
            outgoingLight+=skin*(.033+.051*uPointGlow)*sqrt(max(base,vec3(.0)))*vec3(.941,.579,.454);
            outgoingLight+=suit*vec3(.003,.009,.011)*(.71+.51*dye);
            ${arm?`
              outgoingLight=mix(outgoingLight,fingerLight(outgoingLight,normal,eyeN,worldN),skin);
              float guard=smoothstep(138.46,139.32,uClock)*(1.-smoothstep(150.3,151.3,uClock));
              float palm=1.-smoothstep(-.012,.011,vUnposed.z);
              float cloudShade=.49+.431*back+.054*thread+.017*fine;
              vec3 blood=mix(vec3(1.),vec3(1.03,.888,.867),palm*.91);
              outgoingLight*=mix(vec3(1.),blood*mix(vec3(1.),vec3(.628,.738,.803)*cloudShade,guard),skin);
              // Warm reflected light from the brocade below the fingertips.
              float uncover=smoothstep(146.37,147.82,uClock)*(1.-smoothstep(149.38,150.61,uClock));
              outgoingLight*=mix(vec3(1.),vec3(.581,.731,.632),uncover*skin);
              float upright=smoothstep(4.,6.,uClock)*(1.-smoothstep(56.8,58.3,uClock));
              float nearHem=smoothstep(37.61,38.59,uClock)*(1.-smoothstep(40.31,43.,uClock));
              float wrap=clamp(.46-.53*worldN.y,0.,1.);
              float reach=smoothstep(.165,.379,vUnposed.x);
              outgoingLight+=upright*wrap*vec3(.743,.111,.047)*(.09+.455*nearHem)*reach*(.157+skin);
            `:''}
            ${arm?'':`
              // Sky and apparition reflected in the damp surface. The
              // specular response moves with both gaze and viewpoint.
              if(lidFilm>.001){
                vec3 n=normalize(.336*untexturedN+vec3(.308*irisUv.x,-.331*irisUv.y+.036,.552));
                vec3 ray=reflect(-eyeN,n);
                vec3 sky=normalize(vec3(-.18,.244,.969));
                float small=pow(max(.0,dot(sky,ray)),317.);
                float diffuse=pow(max(.0,dot(sky,ray)),17.);
                float light=smoothstep(.15,.81,ray.y);
                vec3 glint=mix(vec3(.721,.89,.99),uFlashColor,.44*uWeather);
                // The broad sky and a second soft reflection from the
                // valley ride the curved iris independently of the eyelid.
                vec2 uv=irisUv+vec2(.238,.154)+.164*eyeN.xy;
                float pin=exp(-42.*dot(uv,uv));
                vec2 fleck=uv+vec2(.19,-.096);
                float twin=exp(-96.*dot(fleck,fleck));
                outgoingLight+=glint*lidFilm*((.31+uPointGlow*.119)*(small*1.641+diffuse*.093+light*.019)
                  +(.75+.32*uDay)*(.91*pin+.348*twin));
              }
              float faceLight=smoothstep(1.476,1.531,vUnposed.y)*(1.-smoothstep(1.622,1.671,vUnposed.y))*
                smoothstep(.036,.085,vUnposed.z)*skin*(1.-hair);
              vec3 tone=vec3(.949,.659,.592)*(.59+.41*back);
              float edgeShade=1.-smoothstep(.0,.91,max(.0,dot(eyeN,normal)));
              vec3 fillFace=sqrt(max(base,vec3(0.)))*tone*(.129+.087*edgeShade);
              outgoingLight=mix(outgoingLight,.839*outgoingLight+fillFace,faceLight);
              vec2 faceUV=vec2(vUnposed.x+.0042,vUnposed.y-1.596);
              vec2 underEye=(vec2(abs(faceUV.x),faceUV.y-.041*faceUV.x)-vec2(.034,-.002))/vec2(.018,.007);
              float eyeSoft=exp(-dot(underEye,underEye));
              outgoingLight+=faceLight*(1.-lidFilm)*eyeSoft*vec3(.041,.019,.017);
              float glimpse=smoothstep(140.7,146.,uClock)*(1.-smoothstep(150.1,152.,uClock));
              float lime=glimpse*smoothstep(1.36,1.51,vUnposed.y)*(.091+.71*(1.-hair));
              outgoingLight*=mix(vec3(1.),vec3(.625,.912,.869),lime);
              outgoingLight+=vec3(.013,.053,.039)*lime*skin*clamp(worldN.y,.0,1.);
            `}
            // Soft skylight and the reflection from the sunlit bank in
            // flight. The plait shines most along its length in backlight.
            float daySky=uDay*(1.-uWeather)*smoothstep(2.7,6.,uClock);
            float skyWrap=smoothstep(-.84,.86,worldN.y+.46*worldN.z);
            float litEdge=pow(1.-clamp(dot(normal,eyeN),0.,1.),1.86);
            float fibres=ns(vUnposed*vec3(492.,23.,475.));
            float band=pow(clamp(.53+.51*worldN.y+.183*worldN.x,.0,1.),4.);
            outgoingLight+=daySky*(.41+.59*skyWrap)*(
              suit*(diffuseColor.rgb*vec3(.168,.262,.263)+
                    dye*vec3(.006,.023,.022)+litEdge*vec3(.071,.125,.119))+
              hair*(.37+.957*fibres)*vec3(.91,.812,.832)*(.004+.029*band+.024*litEdge));
            // Cool skylight across the shaded side of the terrace and a
            // narrower warm lobe facing the four sources over the valley.
            float onLedge=smoothstep(120.,127.,uClock)*(1.-smoothstep(241.,245.,uClock));
            float east=dot(worldN,normalize(vec3(-.859,.46,-.241)));
            float fire=smoothstep(155.,161.,uClock)*(1.-smoothstep(167.,169.5,uClock));
            float echo=smoothstep(230.8,233.16,uClock)*(1.-smoothstep(235.67,238.,uClock));
            float side=smoothstep(-.192,.79,east);
            vec3 fill=mix(vec3(.638,.683,.759),vec3(1.19,1.144,1.119),side);
            fill*=mix(vec3(1.),vec3(1.053,.917,1.213),fire*side);
            fill*=mix(vec3(1.),vec3(.887,1.061,.854),echo);
            outgoingLight*=mix(vec3(1.),fill,onLedge);
            // The dark locks on the far side catch the same scattered
            // light as the robe. Keep individual highlights as it turns.
            outgoingLight+=onLedge*hair*(.139+.837*fine)*(.66+.71*side)*
                (vec3(.0091,.0069,.0098)+.0079*uFlashColor);
            outgoingLight+=onLedge*(.044+.091*fire+.052*echo)*side*grazing*mix(uFlashColor,vec3(.971,.761,.496),fire+echo);
            float rush=smoothstep(68.,73.,uClock)*(1.-smoothstep(82.,94.,uClock));
            outgoingLight+=rush*(.119*diffuseColor.rgb+vec3(.014,.209,.144)*grazing*(.34+.71*back))*(1.-.717*skin);
            #include <opaque_fragment>`)
      }
      mat.customProgramCacheKey=()=> 'mu.'+(arm?'arm':'robe')+(depth?'.depth':'.pbr')
    }
  }
  return {apply,intent,expression:expression.value,eyeAim:eyeAim.value,update(on,wind){
    inside.value=on?1:0;shift.value=wind
  },grasp(bottle){
    held.value=bottle.visible?bottle.scale.x:0
    if(bottle.visible)flaskSpace.value.copy(bottle.matrixWorld).invert()
  }}
}
