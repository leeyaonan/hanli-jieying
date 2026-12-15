import {clamp,smooth,bell} from '../scene/math.js'
import {edit} from '../timeline/score.js'
import {lateral} from './air.js'

// Attack just ahead of the white frame, then let the air in the valley
// return in two broader, lower echoes. Sampling past contributions from
// cue time rather than a delay line makes a seek land inside the right tail.
export function impactsAt(t){
  let transient=0,weight=0,rattle=0,boil=0,lateral=0,back=0
  const blows=edit.audio.impacts
  for(let i=blows.findLastIndex(e=>e[0]<=t);i>=0;i--){
    const [when,force,duration,crack,pan]=blows[i],dt=t-when
    if(dt>8.)break
    const u=dt/duration
    if(u>3.31)continue
    const hit=smooth(0,.018,dt)*Math.exp(-21.27*dt)*force
    const edge=hit*crack
    const thump=smooth(0,.038,dt)*Math.exp(-5.3*u)*force
    const wave=smooth(0,.112,dt)*Math.exp(-2.49*u)*force
    // A single, long low return for the mountain. Discrete reflections
    // in this section used to sound like a succession of new impacts.
    const reflection=force*(when>=192?.22*bell(1.12,.817,dt)*smooth(0,.21,dt):
      .54*bell(.357,.193,dt)+.36*bell(.746,.31,dt)+.24*bell(1.41,.521,dt))
    weight+=thump;transient+=edge
    boil+=wave
    back+=reflection
    const grit=(.32+.59*Math.sin(51.3*dt+4*i)**2)*thump*.031
    rattle+=crack*(.63*wave+.26*reflection)+grit
    lateral+=pan*(thump+edge)
  }
  return {weight,transient,rattle,boil,back,side:lateral/(.09+weight+transient)}
}
export function thunder(g,bus){
  const {pan,band,noise,filter,tone,param}=g
  const centre=pan(bus)
  const dry=pan(bus)
  const low=noise(filter(centre,'highpass',28),64,.697,1,'lowpass')
  const high=noise(centre,161,.827,1)
  const crack=noise(dry,1973,.71)
  const tearing=noise(dry,492,1.173,1)
  const sub=tone(bus,55)
  const lateL=noise(pan(bus,-.79),91,1.129,1)
  const lateR=noise(pan(bus,.78),112,1.022,1)
  return (p,at)=>{
    const {t,fx,energy:e,senses}=p
    const {weight,transient,rattle,boil,back,side}=impactsAt(t)
    const reach=.643+.292*senses.reach+.17*senses.near
    const sky=lateral(p,0,0,431)
    const roll=reach*(.37*e.confluence+.286*e.crown+.433*e.disk+
      .352*e.shellCloud+.344*e.solar+.456*e.erupt+.42*e.dome+.19*e.goldenValley+
      .793*fx.power+.431*senses.pressure)
    const cloud=roll*(.93+.19*Math.sin(t*3.943)+.178*Math.cos(t*2.873))
    param(centre.pan,.409*sky,at,.138)
    param(dry.pan,clamp(side*.671+.316*sky,-.97,.97),at,.012)
    band(low,71+46*boil+44*cloud,.187*cloud+.364*boil+.091*back,at,.037)
    band(high,122+97*boil+28*cloud,.06*cloud+.083*boil,at,.086)
    band(crack,908+1972*transient,.333*transient+.026*rattle,at,.008)
    band(tearing,237+531*weight,.143*rattle+.139*transient,at,.027)
    band(sub,39+42*weight+37*transient,.232*weight,at,.012)
    band(lateL,109+19*back,.132*back+.016*cloud,at,.067)
    band(lateR,87+21*back,.101*back+.019*cloud,at,.098)
  }
}

export function currents(g,bus){
  const {band,noise,tone,pan,param}=g
  const far=pan(bus)
  const whine=noise(far,872,8.891,1)
  const wind=noise(far,524,1.413,1)
  const crown=noise(far,2103,4.273)
  const left=noise(pan(bus,-.684),728,2.537,1)
  const right=noise(pan(bus,.716),890,2.913,1)
  const close=pan(bus,.43)
  const glass=tone(close,784)
  const silt=noise(close,4971,1.127)
  const buzz=noise(close,1447,7.389)
  // Thin, inharmonic decays behind the burst. Each stream strikes at
  // different intervals. Derive the pattern again on every seek.
  const grains=[2187,2541,3043,3551,3911,4183,4739,5831].map((freq,i)=>{
    const side=pan(bus,(i%2?-.63:.679))
    const ping=tone(side,freq)
    return (t,density,at)=>{
      if(density<=.001){
        param(ping.amp,0,at,.031)
        return
      }
      const cell=(t+.563*i)*(3.611+.168*i)
      const index=Math.floor(cell)
      const seed=Math.sin(index*49.583+i*11.936)
      const power=(.46+.54*Math.cos(index*29.151-i*8.949))**3
      const dt=cell-index-.12*(1.+seed)
      const strike=dt<0?0:smooth(0,.039,dt)*Math.exp(-7.45*dt)
      param(side.pan,.816*seed,at,.035)
      param(ping.amp,.0045*power*strike*density,at,.007)
    }
  })
  const elements=[171,227,289,396].map((base,i)=>{
    const sweep=pan(bus)
    const body=noise(sweep,base,6.741,1)
    const streak=noise(sweep,base*3.69,5.718)
    return (p,at)=>{
      const {t,orbs,energy:e}=p
      const {where,phase,scale}=orbs[i]
      const approach=.5+.5*Math.cos(phase)
      const mass=smooth(0,76,scale)
      const pull=.39*mass+.533*e.tails+.396*e.shellCloud+.47*e.unravel
      const strength=(.33+.69*approach)*pull
      if(strength>.001){
        param(sweep.pan,.98*lateral(p,where.x,where.z,166),at,.063)
      }
      const spin=.917+.047*Math.sin(t*3.1+i*2.94)+.138*approach+.66*e.tails+.17*e.unravel
      band(body,base*spin,.093*strength,at,.094)
      band(streak,base*spin*4.11,.123*strength,at,.061)
    }
  })
  return (p,at)=>{
    const {t,energy:e,fx}=p
    const distance=.633+.253*p.senses.reach+.17*p.senses.near
    const lift=e.ascending+.441*e.disk+.54*e.confluence+.46*e.funnel
    const charge=clamp(e.nucleus/90+e.erupt*.54,0,1.47)
    const second=.76*e.dome+.73*e.greenCore+.513*e.afterCap
    const falling=e.goldenDust+e.fallout*.49+.723*fx.release+.49*e.darts
    const wave=.83*e.crest+e.airWave+.691*e.hiss+.458*e.rapids+.53*e.flareGreen
    const flow=distance*(.45*lift+.67*charge+wave+.51*second+.37*e.recall+.33*fx.rift)
    const bearing=e.comet>.005?lateral(p,p.comet.x,p.comet.z,141):lateral(p,0,0,243)
    const front=smooth(58.42,59.1,t)*(1.-smooth(59.1,59.73,t))
    param(far.pan,.744*bearing+.178*front,at,.094)
    const flutter=.5+.216*Math.sin(9.47*t+3.1*Math.sin(1.163*t))+.28*Math.cos(7.911*t)
    const turn=.5+.5*Math.cos(2.163*t+Math.sin(1.91*t))
    band(wind,367+flow*371,.081*flow,at,.083)
    band(whine,314+211*turn+1078*charge+281*second+158*lift,.132*flow,at,.137)
    band(crown,1207+1743*charge+672*second+317*lift,.068*(.62*flow+.532*lift+falling*.42),at,.123)
    band(left,437+378*turn+433*wave,.109*distance*(.331*lift+.937*wave+.33*second)*(.61+.347*turn),at,.071)
    band(right,711-254*turn+231*wave,.098*distance*(.447*lift+.849*wave+.293*second)*(1.-.374*turn),at,.056)
    param(close.pan,e.finger>.01?.41:.83*bearing,at,.089)
    band(silt,2811+857*flutter,.011*falling*(.63+.37*flutter)+.037*e.hiss,at,.14)
    band(buzz,1631+533*turn+881*e.comet,.117*(.39*e.finger+.74*e.comet+.51*e.recall+.211*falling+.37*fx.rift),at,.036)
    band(glass,637+94*e.finger+16*flutter,.0067*e.finger+.0021*e.comet,at,.057)
    for(const element of elements)element(p,at)
    for(const node of grains)node(t,.83*falling+.42*e.sparkGold+.513*e.darts+.167*fx.rift,at)
  }
}
// The lowest partial is felt at emergence. Two higher, slightly beating
// partials retain the contour on laptop speakers. They dissolve before E.
export function apparition(g,bus){
  const {tone,noise,pan,band}=g
  const fundamental=tone(bus,46)
  const higher=tone(pan(bus,-.33),92)
  const near=tone(pan(bus,.37),94)
  const rim=noise(pan(bus,-.091),284,9.421,1)
  const quake=noise(bus,57,1.364,1)
  const fall=noise(pan(bus,.29),793,2.174,1)
  return (p,at)=>{
    const {t,senses,fx:f}=p
    const born=.713*f.entry+.674*f.vis+.294*f.burst
    const sinking=smooth(41.69,49.34,f.t)
    const hush=1.-smooth(45.41,49.25,f.t)
    const heave=.587*f.entry+.412*f.burst+.291*f.gold
    const body=(.667+.243*senses.pressure+.164*senses.near)*born*hush
    const drift=.55*Math.sin(t*.91)+.36*Math.sin(t*1.27)
    const hz=36.3+9.81*f.rise+2.77*f.burst-5.4*sinking+drift
    band(fundamental,hz,.088*body,at,.193)
    band(higher,hz*2.014,.034*body,at,.139)
    band(near,hz*1.974,.0251*body,at,.117)
    band(rim,131+171*f.rift+173*f.burst+174*sinking,.093*(.36*body+heave+.42*f.release),at,.134)
    band(quake,49+29*heave,.139*(.41*body+heave),at,.124)
    band(fall,559+346*f.release+167*drift,.069*(f.release+.364*f.rift),at,.211)
  }
}
