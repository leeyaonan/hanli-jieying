import {strings} from './strings.js'
import ranges from '../data/speech.json'
import voice from '../data/voice.json'
import {clamp,smooth} from '../scene/math.js'

// Only bundle user-supplied masters of these four names. No remote fetch.
const masters=import.meta.glob('../../assets/audio/{dialogue,music,afterword,ascent}.ogg',
  {eager:true,query:'?url',import:'default'})
const master=name=>masters['../../assets/audio/'+name+'.ogg']

// Leave a short lead-in for the wind to recede. Include breaths and the
// gaps inside one phrase, independently of the subtitle visibility.
export function ambientLevel(cue){
  for(const [start,end,reduction] of ranges){
    if(cue<start-.32)break
    if(cue>end+.5)continue
    const amount=cue<start?smooth(start-.32,start,cue):smooth(end+.5,end,cue)
    return 1-reduction*amount
  }
  return 1
}

// A running context can sit at the first render quantum until the output
// device is ready. Check the clock before assuming sound is reaching it.
const warmup=.02
export const startingOutput=ctx=>ctx.currentTime<warmup

// All recordings share a pitch-preserving clock. The source audio
// starts only after the listener enters, with separate Web Audio gains.
export function dialogueTrack(ctx,target){
  return mediaTrack(ctx,target,master('dialogue'),voice.end+.1)
}

// Allow the last sung note to finish in full. The two performances
// overlap for 1.20 seconds and share the same B switch and gain.
export const returnIn=273.28
export function musicTrack(ctx,target){
  if(!master('music')&&!master('afterword'))return strings(ctx,target)
  const score=mediaTrack(ctx,target,master('music'),274.48)
  const tail=mediaTrack(ctx,target,master('afterword'),26.72,returnIn)
  return {
    follow(t,speed){
      const opening=score.follow(t,speed)
      const closing=tail.follow(t,speed)
      return opening||closing
    },
    pause(){score.pause();tail.pause()},
    get failed(){return score.failed&&tail.failed},
  }
}

// S110 in the 25 Hz edit. The local sound includes a lead-in so playback
// and pitch preservation settle before the first audible part of the lift.
export const ascentIn=181.5
export function ascentTrack(ctx,target){
  return mediaTrack(ctx,target,master('ascent'),4,ascentIn)
}

function mediaTrack(ctx,target,url,finish,offset=0){
  if(!url)return {follow:()=>false,pause(){},failed:true}
  const media=new Audio(url)
  media.preservesPitch=true
  ctx.createMediaElementSource(media).connect(target)
  let failed=false,settleAt=0
  function pause(){
    if(!media.paused)media.pause()
  }
  function follow(time,speed){
    const cue=time-offset
    if(cue<0||failed||media.error||cue>=finish){
      pause()
      return false
    }
    const rate=clamp(speed,.25,4)
    if(Math.abs(media.playbackRate-rate)>1e-5)media.playbackRate=rate
    if(media.paused){
      if(cue||media.currentTime)media.currentTime=cue
      // Correct cold-start drift during the opening fade as soon as the
      // device clock moves. Later jumps keep the full stretch settling time.
      settleAt=startingOutput(ctx)?warmup:ctx.currentTime+.3
      media.play().catch(error=>{
        // Scrubbing or pressing pause can interrupt an in-flight play().
        if(error.name!=='AbortError')failed=true
      })
    }else if(!media.seeking&&media.readyState>=2&&ctx.currentTime>=settleAt){
      // Browsers buffer about 25 ms of source audio for time stretching,
      // even at 0.25x. Do not mistake that fixed delay for a render stall.
      if(Math.abs(media.currentTime-cue)>Math.max(.072,.06*rate)){
        media.currentTime=cue
        settleAt=ctx.currentTime+.3
      }
    }
    return media.readyState>=2
  }
  return {follow,pause,get failed(){return failed||!!media.error}}
}
