// A small pentatonic score for installations without recorded music.
// Envelopes are evaluated on the edit clock. A seek never queues old notes.
import {graph} from './graph.js'
import {smooth} from '../scene/math.js'

const pitches = [-12, -5, 0, 2, 4, 7, 9, 12, 14, 16, 19]
const phrases = [
  [0,7,9,14,12,9,7,4, 2,7,4,0,7,9,4,2],
  [-5,2,4,9,7,4,0,2, -5,4,2,0,2,7,4,2],
  [0,4,9,12,14,9,12,16, 7,9,14,19,16,12,9,7],
  [12,9,7,4,9,7,4,2, 4,7,2,0,7,4,2,0],
]
const hz = key => 146.8324 * Math.pow(2, key / 12)

export function strings(ctx, target) {
  const {pan, tone, param} = graph(ctx)
  const voices = pitches.map((key, i) => {
    const bus = pan(target, .38 * Math.sin(i * 2.7))
    return [tone(bus, hz(key)), tone(bus, hz(key) * 2.003)]
  })
  const levels = new Float32Array(pitches.length)
  function pause() {
    for (const pair of voices) for (const v of pair) param(v.amp, 0, ctx.currentTime, .018)
  }
  function follow(t) {
    levels.fill(0)
    const weight = smooth(55,72,t) - smooth(251,273,t)
    const glow = smooth(141,167,t) - smooth(235,268,t)
    const fade = smooth(0,5,t) * (1-smooth(294,299.9,t))
    const beat = t / 1.875
    for (let n = Math.max(0, Math.floor(beat)-4); n <= beat; n++) {
      const age = (beat-n)*1.875
      const key = phrases[n<32 ? 0 : n<80 ? 1 : n<144 ? 2 : 3][n%16]
      const attack = smooth(0,.018,age)
      const ring = Math.exp(-age*1.16) + .14*Math.exp(-age*.43)
      levels[pitches.indexOf(key)] += .061*attack*ring*(n%4===0 ? 1 : .73)
      if (n%4===0) levels[n%16===8 ? 1 : 0] += .065*Math.sin(Math.PI*Math.min(1,age/7.5))**2
    }
    for (let i=0; i<voices.length; i++) {
      const [body, harmonic] = voices[i]
      const level = levels[i]*fade*(.86 + .22*weight + .28*glow)
      param(body.amp, level, ctx.currentTime, .022)
      param(harmonic.amp, level*(.16+.11*glow), ctx.currentTime, .013)
    }
    return true
  }
  return {follow, pause, failed:false}
}
