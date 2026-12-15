import {clamp,bell,smooth,pulse} from '../scene/math.js'

// The microphone follows her ears throughout the cut. The XZ projection
// of her right vector is (cos(yaw), -sin(yaw)).
export function lateral(p,x,z,diffusion=0){
  const dx=x-p.p.x,dz=z-p.p.z,yaw=p.earYaw
  return (dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(.1,Math.hypot(dx,dz,diffusion))
}

export function air(g,bus){
  const {noise,tone,band,pan,param,filter}=g
  const moving=pan(bus)
  const cloth=noise(moving,330,1.12)
  const high=noise(moving,1420,3.114)
  const foot=noise(moving,239,1.4,1)
  const jade=tone(moving,1524),ping=tone(moving,2783)
  const sweep=noise(moving,340,1.7,1)
  const banks=[-1,1].map(sign=>{
    const side=pan(bus,sign*.81)
    const rumble=noise(filter(side,'highpass',39),193,.817,1)
    const mid=noise(side,612,1.136,1)
    const air=noise(side,2283,.883)
    const edge=noise(side,813,9.9)
    return (p,turbulence,slide,at)=>{
      const {t,speed}=p
      const eddy=1.+.117*Math.sin(t*3.113+sign*2.074)+.086*Math.sin(1.77*t+1.703*sign)+.044*Math.cos(10.78*t+sign)
      const rush=clamp(eddy*(.71*turbulence+.446*speed),0,1.57)
      const lean=1.+sign*.353*slide
      const strength=(.11+rush)*lean
      band(rumble,119+161*rush,.049*strength,at,.122)
      band(mid,497+436*rush+59*sign,.062*strength,at,.071)
      band(air,1370+891*rush,.049*strength*rush+.0042*eddy,at,.067)
      band(edge,647+349*rush+57*sign,.071*strength*smooth(.22,.99,rush),at,.153)
    }
  })
  return (p,at)=>{
    const {t,speed,bank,energy:e,fx}=p
    const side=Math.sin(p.earYaw-p.heading)
    const slide=clamp(-bank*2.36-.66*side+.373*Math.sin(t*.748),-1,1)
    const gust=.73*speed+.212*Math.max(0,p.airflow-1.)+.084+.41*e.crest+.23*e.airWave+.263*fx.burst+.131*fx.gold
    for(const lane of banks)lane(p,gust,slide,at)
    // Short folded-fabric sounds, sole on stone and the small vessel's
    // inharmonic pair. A footfall follows displacement, even during WASD.
    const pressure=p.senses.pressure
    const contact=Math.abs(Math.sin(p.stride))
    const heel=p.foot*Math.exp(-22*contact*contact)
    const toe=p.foot*Math.exp(-28*(contact-.41)**2)
    const turn=pulse(2.041,2.793,2.952,3.571,t)+bell(3.825,.184,t)
    const hand=e.jade+.54*e.finger+.46*bell(25.24,.356,t)+bell(149.913,.423,t)
    const texture=1.+.184*Math.sin(47.31*t)+.116*Math.cos(21.41*t+.5)
    const flutter=.117*gust*texture+.78*e.crest+turn+.87*hand+.67*toe+pressure*.156
    param(moving.pan,clamp(.289+.191*slide-.43*p.foot*Math.cos(p.stride)+.24*turn,-.9,.9),at,.067)
    band(foot,141+103*heel,.126*heel+.02*toe,at,.016)
    band(cloth,301+411*flutter,.12*flutter,at,.029)
    band(high,950+2077*flutter,.049*flutter,at,.022)
    band(sweep,342+167*turn+411*e.leading,.046*(turn+e.leading+hand),at,.069)
    band(jade,1564-41*e.jade,e.jade*.036,at,.014)
    band(ping,2692+14*e.jade,e.jade*e.jade*.019,at,.012)
  }
}
