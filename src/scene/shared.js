import * as T from 'three'
import { U,V,rng,groupUniforms,updateUniforms } from './math.js'
export const HERO_UNIT=552, HIGH_WATER=264, TERRACE=207, TERRACE_Z=1248
// The original camera rails were surveyed with a model-space unit of 420 m.
export const RAIL_SCALE=HERO_UNIT/420
// [x, z, height, width] for the summit reached at maximum orbit radius.
export const NEAR_PEAK=[645,2036,653,113]
export const HALL=V(0,TERRACE,TERRACE_Z)
export const SUMMIT=V(0,HIGH_WATER,0)

export function textures() {
  const r=rng(631470)
  const size=128
  const bytes=new Uint8Array(size*size*size)
  for(let i=0;i<bytes.length;i++) bytes[i]=r()*256
  const field=new T.Data3DTexture(bytes,size,size,size)
  field.format=T.RedFormat
  field.wrapR=field.wrapT=field.wrapS=T.RepeatWrapping
  field.minFilter=field.magFilter=T.LinearFilter
  field.needsUpdate=true
  const salts=new Uint8Array(256*256*4)
  for(let i=0;i<salts.length;i++) salts[i]=r()*256
  const salt=new T.DataTexture(salts,256,256,T.RGBAFormat)
  salt.wrapS=salt.wrapT=T.RepeatWrapping
  salt.minFilter=T.LinearMipMapLinearFilter
  salt.magFilter=T.LinearFilter
  salt.generateMipmaps=true
  salt.needsUpdate=true
  return {uVolume:U(field),uSalt:U(salt)}
}
export function shared(params) {
  return {
    ...textures(),...groupUniforms(params.atmosphere,'uAir'),
    uValleyFront:U(new T.Vector4(0,1,0,0)),uRimGain:U(1),uRimWidth:U(1.25),
    uWakeGain:U(1),uCliffGain:U(1.28),
    uShaftGain:U(1),uForkGain:U(1),uBranchPower:U(.218),uAscentPhase:U(0),uCrownShade:U(0),
    uCometLight:U(new T.Vector4(0,0,0,0)),uSummitLight:U(0),uGorge:U(0),uJourney:U(0),uUmbra:U(0),uSkyReach:U(0),uVault:U(new T.Vector2()),uClock:U(0),uFlowTime:U(0),uWeather:U(1),uGroundLight:U(.18),uPointGlow:U(0),
    uRift:U(0), uVis:U(0), uGold:U(0),uBreak:U(0),uWind:U(1),uWaves:U(0),
    uHero:U(SUMMIT.clone()),uFocus:U(SUMMIT.clone()),uSunVec:U(V(-.218,.203,-1).normalize()),
    uGlobes:U(Array.from({length:4},()=>new T.Vector4())),uValleyFire:U(V()),uPlume:U(V()),uFlashColor:U(new T.Color(0x81fbeb)),uPressure:U(0),uFxTime:U(0),
    uCss:U(new T.Vector2(1280,720)),uHigh:U(1),uDay:U(0),uSize:U(HERO_UNIT),
  }
}
export function syncShared(s,params) { updateUniforms(params.atmosphere,s,'uAir') }
export function makeBackdrop(material,order=-1000) {
  const o=new T.Mesh(new T.PlaneGeometry(2,2),material)
  o.frustumCulled=false
  o.renderOrder=order
  return o
}
