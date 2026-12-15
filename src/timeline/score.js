import edit from '../data/timeline.json'
import recording from '../data/recording.json'
import config from '../data/config.json'
import dialogue from '../data/dialogue.json'
import {clamp,lerp,smooth} from '../scene/math.js'

function requireValue(ok,key){
  if(!ok)throw Error('时间线数据无效 · '+key)
}
// Player seconds are editable. Source cue seconds stay on the contiguous
// 25 Hz assembly, so a timing change retimes picture, motion and text together.
export function compile(data){
  const {fps}=data
  const stages=data.stages.map((s,i)=>({...s,index:i,start:Infinity,end:0}))
  let cursor=0,frame=0,phase=0,audio=0
  const byKey=new Map()
  const shots=data.shots.map((shot,index)=>{
    const stage=stages.find(s=>s.id===shot.stage)
    const {from,to,duration,key}=shot
    requireValue(stage&&stage.rate>0&&stage.index>=phase&&stage.index<=phase+1,key)
    requireValue(Number.isFinite(duration)&&duration>0&&from===frame&&to>from&&!byKey.has(key),key)
    phase=stage.index
    const start=cursor
    cursor=Math.round((cursor+duration/stage.rate)*1e8)/1e8
    stage.start=Math.min(start,stage.start);stage.end=cursor
    stage.duration=stage.end-stage.start
    frame=to
    // The extended cut was scored with complete musical phrases. Its
    // master seconds stay fixed even if an editor later changes a shot.
    const soundIn=audio
    audio=Math.round((audio+(recording[key]??(to-from)/fps))*1e8)/1e8
    const cut={...shot,index,stage,start,end:cursor,cueIn:from/fps,cueOut:to/fps,soundIn,soundOut:audio}
    byKey.set(key,cut)
    return cut
  })
  requireValue(stages.every(s=>Number.isFinite(s.start)),'stages')
  const lookup=(t,offset)=>shots[Math.max(0,shots.findLastIndex(s=>s[offset]<=t+1e-8))]
  const frameAt=seconds=>Math.floor(seconds*fps+1e-7)
  function at(t){
    const time=clamp(t,0,cursor)
    const shot=lookup(time,'start')
    const u=clamp((time-shot.start)/(shot.end-shot.start),0,1)
    const cue=lerp(shot.cueIn,shot.cueOut,u)
    const editFrame=clamp(frameAt(cue),shot.from,shot.to-1)
    const original=shot.source===null?null:shot.source+editFrame-shot.from
    return {time,cue,sound:lerp(shot.soundIn,shot.soundOut,u),stage:shot.stage,shot,u,editFrame,original}
  }
  function toPlayhead(seconds){
    const shot=lookup(seconds,'cueIn')
    const k=clamp((seconds-shot.cueIn)/(shot.cueOut-shot.cueIn),0,1)
    return lerp(shot.start,shot.end,k)
  }
  const toRecording=seconds=>at(toPlayhead(seconds)).sound
  const marks=data.marks.map(([key,label])=>{
    requireValue(byKey.has(key),key)
    return {key,label,time:byKey.get(key).start}
  })
  return {at,toPlayhead,toRecording,duration:cursor,stages,marks,shots,byKey,fps}
}
export const score=compile(edit)
export {config,edit}
export function approved(lines,settings){
  return lines.filter(a=>{
    if(a.keep!=='保留'||!a.text||a.text.includes('待核对'))return false
    const thought=a.type==='心声'&&a.speaker==='慕沛灵'
    if(a.source==='补写')return !!settings.showWrittenThoughts&&thought
    if(a.source!=='原片')return false
    return thought||a.type==='台词'&&['韩立','慕沛灵','现场修士'].includes(a.speaker)
  }).sort((a,b)=>a.start-b.start)
}
export const lines=approved(dialogue,config)
export function sayingAt(t){
  return lines.find(a=>t>=a.start-1e-8&&t<a.end-1e-8)
}
export function talking(t,line) {
  if(line?.speaker!=='慕沛灵'||line.type!=='台词')return 0
  const length=line.end-line.start,dt=t-line.start
  const phase=dt*Math.PI*line.text.length/length
  const lip=Math.sin(phase+.143*Math.sin(phase*1.52))
  return (2.+4.21*lip*lip)*smooth(0,.057,dt)*smooth(length,length-.136,dt)
}
