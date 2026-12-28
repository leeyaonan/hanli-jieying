import * as T from 'three'
import front from '../shaders/valleyFront.glsl?raw'
import plume from '../shaders/plume.glsl?raw'
import {C, rng, tau} from './math.js'

// Draw botanical coverage from a recursive branch system. The alpha-tested
// canopy silhouettes are shared by all mountains and contain no source pixels.
function groveAtlas(){
  const edge=512,canvas=document.createElement('canvas')
  canvas.width=canvas.height=edge*2
  const g=canvas.getContext('2d'),r=rng(1623)
  for(let tile=0;tile<4;tile++){
    g.save()
    g.translate((tile%2)*edge,(tile>>1)*edge)
    const leaning=[.17,-.24,.03,.105][tile]
    const bush=tile===3
    const wood=(x,y,x1,y1,w)=>{
      g.strokeStyle='#584630'
      g.beginPath();g.moveTo(x,y)
      g.quadraticCurveTo((x+x1)/2+r()*w*1.7,(y+y1)/2+w*1.2,x1,y1)
      g.lineWidth=w;g.lineCap='round';g.stroke()
    }
    const cluster=(x,y,w,h)=>{
      const n=20+Math.floor(w*.41)
      for (let i=0;i<n;i++) {
        const u=r()*2-1,v=(r()*2-1)*Math.sqrt(1-u*u)
        const x0=x+u*w,y0=y+v*h+Math.abs(u)*w*.095
        const l=(.49-.29*v+.17*u)*(.65+.4*r())
        const b=(.8+r()*.7)*w*.116
        const shade=122*l+27
        g.fillStyle='rgb('+Math.round(shade*.62)+','+Math.round(shade*.93)+','+Math.round(shade*.55)+')'
        g.beginPath()
        g.ellipse(x0,y0,b*1.64,b,0,0,tau);g.fill()
        g.strokeStyle=g.fillStyle;g.lineWidth=1.9
        g.beginPath()
        for(let k=0;k<13;k++){
          const q=r()*tau
          g.moveTo(x0+Math.sin(q)*b*.9,y0+Math.cos(q)*b*.61)
          g.lineTo(x0+Math.sin(q)*b*(1+r()*1.9),y0+Math.cos(q)*b*(1+r()))
        }
        g.stroke()
      }
    }
    if(tile===0){
      // The bent pines on the near ridge have visible trunk gaps. Scatter
      // smaller fans along the outer branch tips, keeping the gaps open.
      const trunk=[[239,519],[234,422],[245,363],[281,301],[264,225],[280,165],[329,99],[335,53]]
      for(let k=1;k<trunk.length;k++)wood(...trunk[k-1],...trunk[k],24-2.55*k)
      const arms=[
        [1,-1,139,35,10],[2,1,160,65,10],[3,-1,163,44,9],[4,1,126,53,8],
        [5,-1,169,53,7],[5,1,161,46,5],[6,-1,101,25,6],[6,1,80,28,5],[7,-1,50,4,4]
      ]
      for(const [k,dir,len,dy,w] of arms){
        const [x,y]=trunk[k],x1=x+dir*len*.46
        wood(x,y,x1,y+6,w)
        wood(x1,y+6,x+dir*len,y-dy,w*.57)
        for(let j=0;j<4;j++){
          const v=.35+.25*j
          const tx=x1+dir*len*(.64*v-.084),ty=y-dy*(.71+.54*r())-r()*11
          wood(x1+dir*len*.23*v,y-.39*dy*v,tx,ty,3.1)
          cluster(tx,ty,20+29*r(),7+13*r())
        }
      }
      cluster(324,47,57,23)
      g.restore()
      continue
    }
    let x=257-leaning*127,y=510
    const count=bush?9:13
    for(let i=0;i<count;i++){
      const h=i/count
      const nx=x+(r()-.5)*26+leaning*38, ny=y-439/count
      wood(x,y,nx,ny,17*(1-h)+1.4)
      if(i>=2||bush){
        for(let side=0;side<2;side++){
          if(!bush && i<count-2 && r()<.23) continue
          const length=(.76+r()*.44)*(139*(1-h*.62))*(tile===2?.72:1)
          const dx=(side?1:-1)*length
          const tx=nx+dx,ty=ny-(bush?.47:.16+r()*.52)*length
          const mx=nx+dx*.71,my=ny+(r()-.5)*29
          wood(nx,ny,mx,my,6.8*(1-h)+2)
          wood(mx,my,tx,ty,3.9*(1-h)+1.4)
          const b=(.72+r()*.68)*(1-h*.43)
          cluster(tx,ty,50*b,21*b)
          cluster(mx,my-22,37*b,16*b)
          if(h>.42||bush)cluster(nx,ny-16,54*b,17*b)
        }
      }
      x=nx;y=ny
    }
    cluster(x,y-9,42,23)
    g.restore()
  }
  const atlas=new T.CanvasTexture(canvas)
  atlas.colorSpace=T.SRGBColorSpace
  atlas.anisotropy=4
  return atlas
}
export function forest(scene,s,places){
  const atlas=groveAtlas()
  const geo=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(1,1)
  geo.index=quad.index
  geo.setAttribute('position',quad.getAttribute('position'))
  geo.setAttribute('uv',quad.getAttribute('uv'))
  const roots=new Float32Array(places.length*4),tints=new Float32Array(places.length*4)
  let n=0
  for(const {x,y,z,h,variant,tint,stretch,sign} of places){
    roots.set([x,y,z,h],n*4)
    tints.set([variant,tint,stretch,sign],n*4)
    n++
  }
  geo.setAttribute('iRoot',new T.InstancedBufferAttribute(roots,4))
  geo.setAttribute('iType',new T.InstancedBufferAttribute(tints,4))
  geo.instanceCount=n
  const mat=new T.ShaderMaterial({
    uniforms:{...s,atlas:{value:atlas}},
    side:T.DoubleSide,
    vertexShader:front+`
      uniform float uClock,uWind;
      attribute vec4 iRoot, iType;
      varying vec2 vUv;
      varying vec3 vTint, vRoot;
      varying float vDist,vCatch;
      void main() {
        vec3 off=cameraPosition-iRoot.xyz;
        float dist=length(off);
        vec3 d=off/max(1.,dist);
        vec3 right=normalize(vec3(d.z,0.,-d.x)+.00001);
        vec3 up=mix(vec3(0.,1.,0.),cross(d,right),smoothstep(.36,1.,abs(d.y))*.89);
        float breeze=sin(iRoot.x*.047+iRoot.z*.013+uClock*1.27)*.012*uWind;
        vec3 w=iRoot.xyz+iRoot.w*(right*(position.x*iType.z+breeze*uv.y*uv.y)+up*(uv.y-.037));
        vec2 corner=vec2(mod(iType.x,2.),1.-floor(iType.x*.5));
        vUv=(corner+vec2(mix(1.-uv.x,uv.x,step(0.,iType.w)),uv.y)*.998+.001)*.5;
        vTint=vec3(iType.y,uv.y,clamp(iRoot.w/34.,0.,1.));
        vDist=dist;vRoot=iRoot.xyz;
        // Favour the edge of the crown that faces the source.
        float facing=dot(right.xz,-iRoot.xz)/max(1.,length(iRoot.xz));
        vCatch=frontLight(iRoot.xyz)*(.14+.86*uv.y)*(.83+.89*position.x*facing);
        gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
      }`,
    fragmentShader:plume+`
      uniform sampler2D atlas;
      uniform float uWeather,uAirAerial,uPointGlow,uSummitLight;
      uniform vec3 uValleyFire,uAirHaze,uFlashColor;
      uniform vec4 uCometLight;
      varying vec2 vUv; varying vec3 vTint,vRoot; varying float vDist,vCatch;
      void main(){
        vec4 tex=texture2D(atlas,vUv);
        if(tex.a<.35)discard;
        vec3 day=tex.rgb*vec3(.754,.78,.40)*(.36+vTint.y*1.14);
        vec3 dark=tex.rgb*vec3(.095,.136,.156)+vec3(.0014,.0031,.0043);
        vec3 col=mix(day,dark,uWeather)*vTint.x;
        float mist=1.-exp(- .000231*max(vDist-495.,0.)*uAirAerial);
        col=mix(col,mix(vec3(.073,.146,.165),uAirHaze*.244,uWeather),mist*mist);
        col+=uFlashColor*uPointGlow*exp(-.00178*length(vRoot.xz))*(.008+.081*tex.g);
        if(uCometLight.w>.001){
          float bounce=uCometLight.w*(1.-smoothstep(23.,225.,distance(uCometLight.xyz,vRoot)));
          col+=bounce*bounce*vec3(.49,.287,.072)*tex.g*(.127+.67*vTint.y)*vTint.x;
        }
        if(uSummitLight>.001) {
          float screen=1.-smoothstep(48.,241.,distance(vRoot,vec3(357.,351.,677.)));
          float arc=smoothstep(307.,407.,vRoot.x-1.14*(vRoot.z-699.));
          col+=vec3(.043,.714,.142)*uSummitLight*screen*tex.g*(.101+.93*arc)*vTint.y;
        }
        if(uPlume.x>.001){
          float sheen=tex.g*(.037+.637*vTint.y*vTint.y)*vTint.x;
          col+=sheen*flameBounce(vRoot);
        }
        if(uValleyFire.y+uValleyFire.z>.001){
          float axial=length(vRoot.xz);
          float wave=uValleyFire.y*exp(-.0036*abs(axial-uValleyFire.x));
          float glow=uValleyFire.z*exp(-axial*.0014);
          col+=(glow*.39+wave*.24)*mix(vec3(.043,1.,.513),uFlashColor,.39)*tex.g*(.7+.6*vTint.y);
          float needles=tex.g*(1.21+2.5*tex.g)*(.17+1.29*vTint.y);
          col+=mix(vec3(.049,1.19,.582),vec3(.45,1.61,.49),smoothstep(.039,.223,tex.g))*vCatch*needles;
        }
        gl_FragColor=vec4(col,1.);
      }`
  })
  const m=new T.Mesh(geo,mat)
  m.frustumCulled=false
  m.name='松海'
  scene.add(m)
  return m
}
