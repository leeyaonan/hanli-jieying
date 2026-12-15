import * as T from 'three'

// A height atlas drawn from the repeating raised curls of the inner
// drum (#16772) and the square fret on the lip (#16896). The paint is
// only a scalar relief field. Lighting/erosion are evaluated in the scene.
function drum(context){
  const c=context
  const marks=[
    ['M -14 18 H 27 Q 45 18 45 33 V 100 Q 45 117 64 117 H 121 Q 138 117 138 97 V 67 Q 138 48 119 48 H 94 Q 72 48 72 68 Q 72 89 93 89 H 108 V 75',15],
    ['M 62 23 H 130 Q 164 23 164 65 V 107 Q 164 146 130 146 H 49 Q 17 146 17 115 V 64 H -9',13],
    ['M 6 178 H 131 Q 193 178 193 118 V 67 Q 193 17 239 17 H 288',18],
    ['M -8 215 H 108 Q 223 215 223 118 V 84 Q 223 49 258 49 H 285 Q 313 49 313 81 V 126 Q 313 152 286 152 Q 256 152 256 127 V 99 Q 256 82 271 82 H 281 V 116',16],
    ['M -5 240 H 115 Q 166 240 197 220 L 226 201 Q 242 189 262 189 H 286 Q 345 189 345 134 V 31 Q 345 16 361 16 H 375',14],
    ['M 384 55 H 374 V 159 Q 374 217 294 217 H 274 Q 249 217 249 240',14],
    ['M 28 247 L 47 207 M 75 246 L 100 206 M 131 246 L 150 203',9],
    ['M 384 81 H 369 M 384 120 H 369 M 384 162 H 368 M 384 230 H 327 L 309 247',9],
  ]
  for(let flip=0;flip<2;flip++){
    c.save()
    if(flip){c.translate(768,0);c.scale(-1,1)}
    c.lineJoin='round';c.lineCap='round'
    for(const [d,w] of marks){
      c.lineWidth=w
      c.stroke(new Path2D(d))
    }
    c.restore()
  }
}
function fret(c){
  for(let x=0;x<768;x+=128) {
    c.save();c.translate(x,0)
    c.lineJoin='miter';c.lineCap='square'
    c.lineWidth=13
    c.stroke(new Path2D('M -4 18 H 108 V 99 H 43 V 54 H 77 V 70 M 20 48 V 120 H 144'))
    c.restore()
  }
}
// Red is the deep relief, green the shallow fret.
export function carveMap(){
  const cv=document.createElement('canvas'),w=1536,h=512
  cv.width=w;cv.height=h
  const c=cv.getContext('2d')
  c.fillStyle='black';c.fillRect(0,0,w,h)
  c.globalCompositeOperation='lighter'
  for(const [draw,y,channel] of [[drum,2,0],[fret,3.72,1]]){
    const mask=document.createElement('canvas')
    mask.width=w+96;mask.height=h
    const p=mask.getContext('2d')
    p.strokeStyle=channel?'#0f0':'#f00'
    p.translate(48,0);p.scale(2,y)
    for(let x=-1;x<2;x++){
      p.save()
      p.translate(x*768,0);draw(p);p.restore()
    }
    for(const [blur,shade] of [[9,73],[3.4,138],[0,44]]){
      c.save()
      c.filter='blur('+blur+'px)'
      c.globalAlpha=shade/255
      c.drawImage(mask,-48,0)
      c.restore()
    }
  }
  const map=new T.CanvasTexture(cv)
  map.wrapS=T.RepeatWrapping
  map.anisotropy=8
  return map
}
