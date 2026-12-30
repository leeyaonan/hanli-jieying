import {graph} from '../sound/graph.js'
import {right,clamp,distance,ease} from './arena.js'
import voiceURL from '../../assets/audio/prologue/encounter.mp3?url'
import palmURL from '../../assets/audio/prologue/palm.mp3?url'
import cheerURL from '../../assets/audio/prologue/cheer.mp3?url'

// Reuse the project's one output device, but never start a film stem here.
// The envelope of each transient follows an actual contact, not a clip time.
export function prologueSound(audio,game,clock){
  // The demo renderer supplies the matching time on an OfflineAudioContext.
  const now=()=>clock?clock():ctx.currentTime
  const sample=url=>fetch(url).then(res=>res.ok?res.arrayBuffer():null).catch(()=>null)
  const voicesData=sample(cheerURL),palmData=sample(palmURL),dialogueData=sample(voiceURL)
  let recording,line
  let ctx,g,bus,wind,crowd,palm,shouts,open=false
  const voices=new Set()
  let call=0,take=0
  function prepare(){
    if(ctx||!audio.mix)return
    ctx=audio.mix.ctx
    g=graph(ctx)
    const limiter=ctx.createDynamicsCompressor()
    limiter.threshold.value=-12
    limiter.knee.value=8
    limiter.ratio.value=4
    limiter.attack.value=.002
    limiter.release.value=.16
    limiter.connect(ctx.destination)
    bus=g.level(limiter,0)
    wind=g.noise(bus,380,1.15,1)
    const decode=data=>data.then(buf=>buf&&ctx.decodeAudioData(buf)).catch(()=>null)
    decode(voicesData).then(decoded=>{crowd=decoded})
    decode(palmData).then(decoded=>{palm=decoded})
    decode(dialogueData).then(decoded=>{recording=decoded})
  }
  function track(node){
    voices.add(node)
    node.onended=()=>{voices.delete(node);node.disconnect()}
  }
  function stop(){
    for(const node of voices)node.stop()
    voices.clear()
    shouts=line=null
    call=take=0
  }
  function enable(on){
    prepare()
    open=on
    if(!ctx)return
    if(!on)stop()
    g.param(bus.gain,on&&!audio.muted?.8:0,now(),.018)
  }
  function finish(){
    enable(false)
    if(!ctx)return
    wind.node.stop()
    bus.disconnect()
  }
  // A cue belongs to game time. Pause or losing focus releases the node,
  // and resuming seeks to the same syllable. No repeat on a mute toggle.
  function dialogue(departing){
    if(!open||!recording)return
    const cue=departing?null:game.speech,t=now()
    if(line?.cue===cue)return
    if(line){
      const {amp,src}=line
      amp.gain.setTargetAtTime(0,t,.008)
      src.stop(t+.035)
      line=null
    }
    if(!cue)return
    const elapsed=Math.max(0,game.elapsed-cue.start)
    if(elapsed>=cue.duration)return
    const src=ctx.createBufferSource()
    src.buffer=recording
    const out=g.pan(bus)
    if(cue.key==='call'){
      const side=Math.sin(game.lane.yaw-game.lane.from)>=0?-1:1
      const pan=side*.49*(1-ease(.2,1.52,elapsed))
      out.pan.setValueAtTime(pan,t)
      out.pan.linearRampToValueAtTime(0,t+Math.max(0,1.49-elapsed))
    }
    const amp=g.level(out,0)
    amp.gain.setTargetAtTime(cue.mu ? 1.09 : cue.key==='boast'?1.04:.97,t,.004)
    src.connect(amp)
    src.start(t,cue.offset+elapsed,cue.duration-elapsed)
    line={cue,amp,src}
    track(src)
  }
  function update(departing=0){
    prepare()
    if(!ctx)return
    const t=now()
    dialogue(departing)
    const fade=1-ease(.237,.813,departing)
    g.param(bus.gain,open&&!audio.muted?.8*fade:0,t,.016)
    g.band(wind,256+47*Math.sin(game.elapsed*.73),.065+.024*Math.sin(game.elapsed*1.42),t,.15)
  }
  function burst(out,hz,end,level,attack,duration,delay=0,quality=.83,sine=false){
    const t=now()+delay
    const amp=g.level(out,0)
    const s=sine?ctx.createOscillator():ctx.createBufferSource()
    let freq
    if(sine){s.connect(amp);freq=s.frequency}
    else{
      const f=g.filter(amp,'bandpass',hz,quality)
      freq=f.frequency
      s.buffer=g.bed()
      s.connect(f)
    }
    freq.setValueAtTime(hz,t)
    freq.exponentialRampToValueAtTime(end,t+duration*.83)
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(level,t+attack)
    amp.gain.exponentialRampToValueAtTime(.00001,t+duration)
    if(sine)s.start(t)
    else s.start(t,Math.random()*5.5)
    s.stop(t+duration+.003)
    track(s)
  }
  // Leave the first slap and landing at full weight. Fade the cheer
  // before her first syllable, keep both speakers clear during a chain.
  const answering=()=>game.hits>0&&game.elapsed>=game.replyAt-.32&&game.elapsed<game.routeAt
  function cheer(e){
    if(!crowd||shouts)return
    const src=ctx.createBufferSource()
    src.buffer=crowd
    src.playbackRate.value=.947+Math.random()*.086
    const t=now(),amp=g.level(bus,0)
    const volume=(game.hits>0&&game.elapsed<game.routeAt ? .16 : .345)*e.power
    src.connect(amp)
    amp.gain.setValueAtTime(0,t)
    amp.gain.linearRampToValueAtTime(volume,t+.113)
    amp.gain.setValueAtTime(volume,t+.95)
    amp.gain.linearRampToValueAtTime(0,t+2.16)
    // Pick different, separated accents inside the same group reaction.
    const offset=[0,1.43,.64,1.77][call++%4]+Math.random()*.15
    src.start(t,Math.min(offset,Math.max(0,crowd.duration-2.3)))
    src.stop(t+2.18)
    track(src)
    shouts={src,amp,t}
  }
  // Six 600 ms slots. Two palm transients, two body hits, a harder
  // landing and a soft sweep. Rate and onset vary independently.
  function play(target,index,gain,rate,delay=0,offset=0){
    if(!palm)return
    const t=now()+delay,node=ctx.createBufferSource()
    node.buffer=palm
    node.playbackRate.value=rate
    node.connect(g.level(target,gain))
    node.start(t,index*.6+offset,.599-offset)
    track(node)
  }
  function event(e){
    if(!open||audio.muted||!ctx)return
    if(shouts&&now()-shouts.t>2.18)shouts=null
    const delta=e.at.clone().sub(game.m.p)
    const pan=clamp(delta.dot(right(game.aim))/Math.max(2,delta.length()),-.86,.86)
    const out=g.pan(bus,e.type==='wind'?.49:pan)
    const depth=1/(1+.062*distance(e.at,game.m.p))
    const underVoice=answering()
    const gain=g.level(out,depth*(underVoice ? (e.type==='hit' ? .64 : .46) : 1))
    const body=(hz,to,vol,dur,delay=0)=>burst(gain,hz,to,vol,.003,dur,delay,1,true)
    const air=(...params)=>burst(gain,...params)
    const clap=(delay,vol)=>{
      air(1760,980,.23*vol,.002,.09,delay,.66)
      air(3780,2720,.17*vol,.001,.048,delay+.004)
      air(950,490,.18*vol,.002,.075,delay+.011)
    }
    const variation=.937+.12*Math.random()
    switch(e.type){
      case 'wind':{
        const w=e.power
        // One close pass of silk with a falling pitch as the hand goes
        // overhead. Filter the hiss so it cannot mask the actual slap.
        const cloth=g.filter(gain,'lowpass',1620+582*w,.66)
        play(cloth,5,.129+.101*w,(1.88+.52*w)*variation)
        air(361,872,.225+.119*w,.072,.242,0,.74)
        air(624,123,.273+.148*w,.055,.318,.047,.73)
        break
      }
      case 'swing':
        out.pan.setValueAtTime(.47,now())
        out.pan.linearRampToValueAtTime(-.38,now()+.158)
        play(g.filter(gain,'lowpass',3900),5,.141+.092*e.power,3.32*variation)
        air(395*variation,2220,.149,.047,.137)
        air(1387,283,.213,.062,.186,0,.65)
        break
      case 'plant':
      case 'step':{
        const k=e.visitor?.77:e.type==='plant'?1.24:1
        air(810,157,.21*k,.005,.134)
        air(2961,1630,.079*k,.005,.089,.01)
        body(142,83,.052*k,.087)
        break
      }
      case 'hit':{
        const w=e.power,i=take++%2
        const rate=(1.065-.211*w)*variation
        play(gain,i,.94+.136*w,rate)
        play(gain,2+i,.113+.47*w,.96-.18*w,.007)
        play(g.pan(bus,-.42),1-i,(underVoice ? .045 : .074)+.072*w,rate*.943,.076)
        if(!palm){
          air(3822*variation,1473,.71,.001,.118)
          air(1092,552,.49,.004,.127,.008)
        }
        body(252-61*w,74-33*w,.118+.139*w,.142+.143*w,.005)
        if(w>.46){
          air(1610,291,.313*w,.019,.389,.062)
          body(97,35,.18*w,.368,.058)
          play(g.pan(bus,.46),i,.074*w,.76,.149)
        }
        break
      }
      case 'ground':{
        const k=.33+.56*e.power
        play(gain,4,.58*k,.82,0,.111)
        play(gain,3,.31*k,.801,.061)
        air(1984,474,.22*k,.002,.128)
        body(153,38,.281*k,.36,.029)
        air(587,161,.492*k,.007,.29,.035)
        break
      }
      case 'full':
        air(1312,4690,.173,.009,.187,0,3.2)
        body(138,68,.094,.18)
        break
      case 'cheer':
        clap(.01,.49);clap(.113,.33);clap(.227,.44);clap(.291,.29)
        cheer(e)
        break
    }
  }
  return {event,enable,update,stop,finish,get ready(){return !!crowd&&!!palm&&!!recording}}
}
