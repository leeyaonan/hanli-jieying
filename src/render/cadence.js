// Rendering budget for sustained load. Never change the transport, lenses,
// sample clock, selected detail ceiling or UI resolution. Adapt sample counts
// and internal render sizes only after a series of slow callbacks.
const steps=[1,.872,.743,.621,.534,.45,.382]
export function cadence(stage,enabled){
  let level=0,applied=1
  let count=0,millis=0,late=0,stable=0,settle=0,trialAge=Infinity,backoff=0
  function clearWindow(){count=0;millis=0;late=0}
  function paint(factor){
    if(factor===applied)return
    applied=factor
    stage.scale(factor)
    settle=6
    clearWindow()
  }
  function reset(){
    level=backoff=stable=0
    trialAge=Infinity;settle=6
    clearWindow()
    paint(1)
  }
  function hold(){
    stable=0
    settle=4
    clearWindow()
  }
  function frame(dt,still=false){
    if(!enabled)return
    if(still){
      // Scrubbing and paused viewing always get the full requested detail.
      hold();paint(1)
      return
    }
    if(applied!==steps[level])paint(steps[level])
    if(settle>0){settle--;return}
    if(!(dt>0&&dt<.098)){hold();return}
    trialAge+=dt
    count++
    const ms=Math.min(50,dt*1000)
    millis+=ms
    if(ms>=20.2)late++
    if(count<14&&!(count>=7&&late>=5))return
    const mean=millis/count
    // A run of delayed callbacks is common during contention. Step down
    // decisively in that case, gently near the 60 Hz boundary.
    const slow=mean>18.05&&late>=2
    if(slow){
      const drop=mean>=29?4:mean>=22.1?2:1
      if(trialAge<2.4)backoff=Math.min(3,backoff+1)
      trialAge=Infinity
      level=Math.min(steps.length-1,level+drop)
      stable=0
    }else if(mean<17.85&&late<2){
      stable+=millis*.001
      // Recover in single steps. If an upward step immediately hurts
      // pacing, lengthen the next observation window to avoid oscillation.
      if(level&&stable>=(backoff?5*2**backoff:4.3)){
        level--;stable=0;trialAge=0
      }
      if(trialAge>=2.55&&trialAge<Infinity){backoff=0;trialAge=Infinity}
    }else stable=Math.max(0,stable-millis*.002)
    clearWindow()
    paint(steps[level])
  }
  return {frame,reset,hold,get factor(){return applied}}
}
