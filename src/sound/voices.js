import {rng,smooth} from '../scene/math.js'

// Procedural crowd texture, independent of the recorded dialogue.
// Excite three damped resonators with a glottal pulse
// and air. Random onset, breath, mouth opening and pitch keep the group
// from becoming one pitched instrument.
const sampleRate=16000
const circle=2*Math.PI
function cavity(bandwidth){
  const radius=Math.exp(-Math.PI*bandwidth/sampleRate)
  const drive=1.-radius,drag=radius*radius
  let a=0,b=0,f=0
  return {
    set(hz){f=2*radius*Math.cos(circle*hz/sampleRate)},
    tick(x){
      const v=drive*x+f*a-drag*b
      b=a;a=v
      return v
    },
  }
}
function murmur(out,random,start,length,open,bright,power){
  const base=(bright?168:98)*(.926+random()*.361)
  const throat=(bright?1.096:.947)*(.953+.104*random())
  const centre=random(),width=random()
  const [one,two,three]=[cavity(108),cavity(153),cavity(213)]
  const attack=(open?.086:.24)+random()*.122
  const duration=Math.floor(sampleRate*length),j0=Math.floor(start*sampleRate)
  const up=random()>.63,lead=random(),choked=random()>.5
  const peak=open?.32+.52*random():.11+.18*random()
  const low=(open?581:359)+(open?238:335)*centre
  const high=(open?1067:1210)+(open?554:913)*width
  const stress=.31+random()*.61,cut=.41+random()*.383
  const aspirated=random()>(open?.613:.73)
  let phase=random(),hz=0,air=0,shimmer=1,voice=0,thin=0,inlet=0,closing=0
  let lift=0,fade=0
  for(let j=0;j<duration;j++){
    if(!(j%32)){
      const u=j/duration
      const v=Math.sin(3.14159*(u*1.56+centre))
      lift=smooth(.009,attack,u)
      fade=1.-smooth(cut,.986,u)
      const pressure=lift*(1.-smooth(stress*.7,.975,u))
      const d=(up?u:1-u)
      // A clipped exclamation never sustains the pitch of its neighbour.
      const y=choked?1.-.71*Math.exp(-473*(u-.42)**2):1.
      const openMouth=lift*(.36+.73*fade)
      one.set((212+(low-212)*openMouth+52*v)*throat)
      two.set((840+(high-840)*openMouth+160*v)*throat)
      three.set((2637+326*width-173*v)*throat)
      hz=base*(.851+(open?.26:0)+.041*v+peak*(.631*pressure+.61*d))
      shimmer=.854+.241*random()
      voice=y*lift*(.51+.49*pressure)*fade*(aspirated?.571:1.)
      thin=smooth(0,.036,u)*(1.-smooth(.015,.26,u))*lead
      inlet=(1.-lift*.91)*(aspirated?.86:.46)+.133
      closing=aspirated?.21*fade:0
    }
    phase+=hz/sampleRate
    if(phase>=1)phase-=1
    const breath=2*random()-1
    const s=breath-air
    air=air*.801+.199*breath
    let fold=phase<.39?.73*Math.sin(Math.PI*phase/.39):
      phase<.536?-1.879*Math.sin(Math.PI*(phase-.39)/.146):0
    const drive=fold*shimmer*voice
    const excitation=drive+breath*(.186*voice+.37*thin+closing)+air*(inlet+.17*voice)
    const vowel=one.tick(excitation)+1.067*two.tick(excitation)+.681*three.tick(excitation)
    const aspiration=thin*(air*.269+s*(open?.043:.087))+air*inlet*.149
    const env=smooth(0,.041,j/duration)*fade
    out[(j+j0)%out.length]+=env*power*(vowel+aspiration+.036*drive)
  }
}
function knit(seed,seconds,open){
  const random=rng(seed)
  const out=new Float32Array(Math.floor(sampleRate*seconds))
  const n=open?10:8
  const spread=.26+random()*.51
  for(let row=0;row<n;row++){
    const bright=random()<.39
    const level=.29+random()**1.4*.803
    if(open){
      const t=random()*spread
      const length=.23+random()**1.4*.557
      murmur(out,random,t,length,true,bright,level)
      if(random()>.43) murmur(out,random,t+.397,.19+random()*.322,true,!bright,level*.714)
    }else{
      // Clusters of unrelated mouth sounds, separated by irregular gaps.
      for(let t=random()*1.04;t<seconds;t+=.27+.817*random()){
        const count=2+Math.floor(random()*5)
        for(let k=0;k<count;k++){
          const length=.073+random()**1.62*.236
          murmur(out,random,t,length,false,bright,level*(.317+random()*.74))
          t+=length*(.763+.359*random())
        }
      }
    }
  }
  let peak=0,sum=0
  for(const s of out){peak=Math.max(peak,Math.abs(s));sum+=s*s}
  const k=Math.min(.969/peak,.169/Math.sqrt(sum/out.length))
  for(let i=0;i<out.length;i++)out[i]*=k
  return out
}

let library
export function prepareVoices(){
  if(!library)library={
    talk:[knit(7371,8.83,false),knit(7394,9.16,false)],
    shout:[0,1,2,3,4,5].map(i=>knit(5198+i*54,1.72,true)),
  }
  return library
}
export function voices(ctx){
  function buffer(samples){
    const buf=ctx.createBuffer(1,samples.length,sampleRate)
    buf.copyToChannel(samples,0)
    return buf
  }
  const data=prepareVoices()
  return {talk:data.talk.map(buffer),shout:data.shout.map(buffer)}
}
