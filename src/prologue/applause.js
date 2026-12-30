import {distance,heading,ease,angle,clamp} from './arena.js'

// Each onlooker stays in their original departure slot. Reactions have
// independent clocks so an impact across the court can't animate the rest.
const hearing=7.85,limit=4
export function applause(game,people,cheer){
  const active=new Map()
  let pending=null,last=-9
  function reset(){
    active.clear()
    pending=null
    last=-9
  }
  function event(e){
    const landing=e.type==='ground'
    if(e.type!=='hit'&&!landing)return
    const t=game.elapsed,spot=e.at||game.f.p
    const local=people.filter(o=>distance(o,spot)<=hearing)
      .sort((a,b)=>distance(a,spot)-distance(b,spot)).slice(0,limit)
    if(!local.length)return
    for(let i=0;i<local.length;i++){
      const o=local[i]
      let state=active.get(o)
      if(!state||t>state.until-.21){
        state={begin:t+.062+i*.057+o.q*.044,accent:-9,look:heading(o,spot)}
        active.set(o,state)
      }
      state.until=t+(landing?2.13:1.89)
      state.look+=angle(heading(o,spot)-state.look)*.63
      if(landing)state.accent=t
    }
    if(!pending&&t-last>2.3){
      const at=game.f.p.clone().set(0,1.57,0)
      for(const o of local){at.x+=o.x/local.length;at.z+=o.z/local.length}
      pending={at,time:t,power:.22+.062*local.length}
    }
  }
  function update(){
    for(const [o,s] of active)if(s.until+.37<game.elapsed)active.delete(o)
    if(!pending)return
    if(game.elapsed-pending.time<.34)return
    last=game.elapsed
    cheer({type:'cheer',at:pending.at,power:pending.power})
    pending=null
  }
  function spectator(o,yaw){
    const s=active.get(o)
    if(!s)return yaw
    const t=game.elapsed,u=t-s.begin
    const k=ease(0,.194,u)*(1-ease(s.until-.48,s.until,t))
    const gaze=ease(-.048,.26,u)*(1-ease(s.until-.29,s.until+.36,t))
    if(k>.001){
      const gap=.5+.5*Math.cos(2*Math.PI*(u-.074)*(.32*o.a+3.03+o.q*.79))
      const boom=1-ease(0,.51,t-s.accent),i=o.i
      o.knees.setXYZW(i,0,-k,gap,t)
      o.pose.setXYZW(i,k*(.044*gap-.079*boom),k*(.091+.048*boom),.089*Math.sin(u*3)*k,.036*k*Math.cos(u*4+o.b))
    }
    return yaw+clamp(angle(s.look-yaw),-1.23,1.23)*gaze
  }
  return {spectator,event,reset,update}
}
