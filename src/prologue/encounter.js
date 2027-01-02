import {clamp,lerp} from './arena.js'
import {callAt,reveal,walkIn} from './approach.js'
import audio from '../../assets/audio/prologue/encounter.json' with {type:'json'}

// A thought never creates a voice, mouth movement or speaker plaque.
const thoughts=[
  {start:reveal,duration:4.5-reveal,text:'全宗封山……莫非是哪位长老要结婴了？'},
  {start:4.5,duration:callAt-5,text:'罢了，还是先回住处吧。'},
]
const lines={
  call:{name:'冯长老之子',text:'慕师妹，请留步！'},
  greet:{name:'冯公子',text:'我正想着去找你呢。'},
  gift:{name:'冯公子',text:'这三枚灵丹是父亲特地留给你的。'},
  father:{name:'冯公子',text:'此次出关，',split:.96,then:'他老人家可就是元婴修士了！'},
  boast:{name:'冯公子',text:'我又是他唯一的儿子，',split:1.925,then:'总不算辱没了你吧？'},
  refuse:{mu:true,name:'慕沛灵',text:'我一心修道，',split:1.41,then:'无意攀附于你，'},
  reply:{mu:true,name:'慕沛灵',text:'师兄还是莫要纠缠了。'},
  family:{name:'冯公子',text:'纵使师妹是这么想的，',split:1.476,then:'师妹族中可未必同意。'},
  warning:{name:'冯公子',text:'别到时被家族断掉修炼资源，',split:2.705,then:'可就不好了！'},
}
export const chainWindow=1.53

// Gaps are measured from the previous take's end, never from its MP3
// address. Keep breaths within a take intact. Only the bridge between
// speakers depends on when the player actually makes contact.
function sequence(beats){
  let end=0
  const cues=beats.map(([key,gap])=>{
    const at=end+gap
    end=at+audio[key].duration
    return {key,at,...lines[key],...audio[key]}
  })
  return {cues,end}
}
const opening=sequence([
  ['call',callAt],['greet',walkIn-audio.call.duration+.42],
  ['gift',.72],['father',1.2],['boast',.48],
])
const answer=sequence([
  ['refuse',0],['reply',.8],['family',1.2],['warning',.63],
])
// He reaches for the case before naming the pills. Leave it extended
// through the end of the line while he waits for her to accept it.
const liftAt=opening.cues.find(c=>c.key==='gift').at-.26
export const offerTiming={open:.66,withdraw:4.01,end:4.69}

export function encounter(game){
  let sequence=null,next=0,origin=0
  function quiet(){
    game.speech=null
    game.f.line=''
    game.m.mouth=game.f.mouth=game.f.speaking=0
  }
  function schedule(seq,time){
    quiet()
    game.thought=null
    game.f.offering=0
    sequence=seq
    next=0
    origin=time
  }
  function reset(){
    schedule(null,0)
    Object.assign(game,{askAt:0,replyAt:0,routeAt:0,chain:0,hitAt:-10})
  }
  function begin(){
    game.askAt=liftAt+offerTiming.open+.4
    schedule(opening,0)
  }
  function impact(launched){
    game.chain=game.elapsed-game.hitAt<chainWindow?game.chain+1:1
    game.hitAt=game.elapsed
    if(game.hits!==1)return
    game.replyAt=game.elapsed+(launched?1.8:1.5)
    schedule(answer,game.replyAt)
    game.routeAt=game.replyAt+answer.end
  }
  function tick(){
    const t=game.elapsed
    if(game.chain&&t-game.hitAt>=chainWindow)game.chain=0
    if(!sequence)return
    if(sequence===opening){
      game.thought=t<callAt?thoughts.find(c=>t>=c.start&&t<c.start+c.duration)||null:null
      const age=t-liftAt
      game.f.offering=age>0&&age<offerTiming.end?age:0
    }
    if(game.speech&&t>=game.speech.start+game.speech.duration)quiet()
    const upcoming=sequence.cues[next]
    if(upcoming&&t>=origin+upcoming.at){
      game.speech={...upcoming,start:origin+upcoming.at}
      next++
    }
    const cue=game.speech
    if(!cue)return
    const seconds=t-cue.start,x=seconds*30,i=Math.floor(x)
    const a=k=>cue.levels[k]||0
    const mouth=clamp((.75*lerp(a(i),a(i+1),x-i)+.25*a(i-1)-1.9)/13)
    if(cue.mu)game.m.mouth=mouth
    else{
      game.f.mouth=mouth
      game.f.line=cue.key
      game.f.speaking=seconds
    }
  }
  function needsHit(){
    return !game.arriving&&!game.hits&&game.elapsed>=game.askAt
  }
  function complete(){
    return game.hits>0&&game.routeAt>0&&game.elapsed>=game.routeAt
  }
  reset()
  return {reset,begin,impact,tick,needsHit,complete}
}
