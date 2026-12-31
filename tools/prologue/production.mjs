// No development APIs. Drive the packaged build as a normal visitor.
import {check} from './browser.mjs'
import assert from 'node:assert/strict'

await check(async({page,shot})=>{
  const press=k=>page.keyboard.press(k)
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
  const visible=(selector)=>page.$eval(selector,o=>!!o.getClientRects().length)
  assert.equal(await page.evaluate(()=>!!window.__session),false)
  await shot('title')
  await page.click('#enter')
  await page.keyboard.down('KeyW')
  await page.waitForSelector('#plaza',{visible:true})
  assert.equal(await visible('#hud'),false)
  await page.evaluate(()=>{
    window.measurements=[]
    function sample(t){window.measurements.push(t);requestAnimationFrame(sample)}
    requestAnimationFrame(sample)
  })
  await page.waitForFunction(()=>document.querySelector('.p-speech').innerText.includes('全宗封山'))
  await shot('thought')
  assert.equal(await visible('.p-tutorial'),false)
  await page.waitForFunction(()=>document.querySelector('.p-speech').innerText.includes('正想着'))
  assert.equal(await visible('.p-tutorial'),false)
  await page.waitForSelector('.p-tutorial',{visible:true,timeout:15000})
  await page.keyboard.up('KeyW')
  assert.match(await page.$eval('.p-speech',el=>el.innerText),/三枚灵丹/)
  await shot('together')
  await page.mouse.down()
  await page.mouse.up()
  await wait(362)
  await page.mouse.down()
  await page.mouse.up()
  await wait(439)
  await page.mouse.down()
  await page.mouse.up()
  await wait(681)
  await shot('after-slaps')
  await page.mouse.down({button:'right'})
  await page.waitForSelector('.p-halo.full',{visible:true})
  await shot('charged')
  await page.mouse.up({button:'right'})
  await page.waitForSelector('.p-halo',{hidden:true})
  await wait(877)
  await shot('landing')
  console.log('rAF',await page.evaluate(()=>{
    const a=window.measurements,b=a.slice(1).map((n,i)=>n-a[i]).sort((i,j)=>i-j)
    return {frames:a.length,meanFps:Math.round(1000*b.length/(a.at(-1)-a[0])),median:b[b.length>>1],p95:b[Math.floor(b.length*.95)]}
  }))
  await page.waitForFunction(()=>document.querySelector('.p-speech').innerText.includes('师妹族中'))
  assert.equal(await visible('.p-route'),false)
  await page.mouse.down();await page.mouse.up()
  await page.waitForFunction(()=>document.querySelector('.p-speech').innerText.includes('修炼资源'))
  await shot('threat')
  await page.waitForSelector('.p-route',{visible:true,timeout:13000})
  await press('KeyV')
  await press('KeyE')
  await wait(200)
  assert.equal(await visible('#plaza'),true)
  // Inspect all four cues in the frame that crosses the seal. Separate
  // protocol round trips can move the avatar past the opposite edge.
  await page.keyboard.down('KeyS')
  const arrival=await page.waitForFunction(()=>{
    const guide=document.querySelector('.p-guide.near')
    if(!guide)return false
    return {
      exit:!!document.querySelector('.p-exit').getClientRects().length,
      route:!!document.querySelector('.p-route').getClientRects().length,
      opacity:getComputedStyle(document.querySelector('.p-notice')).opacity,
      caption:guide.querySelector('small').innerText,
    }
  },{timeout:6000})
  await page.keyboard.up('KeyS')
  assert.deepEqual(await arrival.jsonValue(),{exit:true,route:false,opacity:'0',caption:'已到达'})
  await shot('departure')
  await press('KeyE')
  await page.waitForSelector('#hud',{visible:true,timeout:6000})
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>1.96)
  await press('Digit2')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>4.62)
  await shot('flight')
  assert.equal(await visible('#plaza'),false)
  // The encounter must stay closed after a seek back through the departure.
  await press('Space')
  await page.waitForSelector('#pause[title^="继续"]')
  for(const t of [123.4,208.45647,248.66167,274.48,1.25,9,1.25]){
    if(t===208.45647)await press('Digit1')
    if(t===248.66167)await press('Digit5')
    await page.$eval('#seek',(el,t)=>{el.value=t;el.dispatchEvent(new Event('input'))},t)
    await page.waitForFunction(s=>document.querySelector('.elapsed').textContent===s,{},new Date(t*1000).toISOString().slice(14,19))
    assert.equal(await visible('#plaza'),false)
    if(t===208.45647)await shot('terrace')
    if(t===248.66167)await shot('director')
  }
  await press('Digit2')
  await shot('rewind')
  await press('KeyR')
  await page.waitForFunction(()=>{const t=document.querySelector('#seek').valueAsNumber;return t>.2&&t<1})
  assert.equal(await visible('#plaza'),false)
  assert.equal(await visible('#hud'),true)
  const glbs=await page.evaluate(()=>performance.getEntriesByType('resource').filter(r=>r.name.endsWith('.glb')).map(r=>r.name))
  assert.equal(new Set(glbs).size,6)
  assert.equal(glbs.length,6)
  assert.equal(glbs.filter(url=>url.includes('/faxiang_v029-')).length,1)
  assert.ok(glbs.every(url=>!url.includes('/faxiang-')))
  console.log('OK · packaged entry, six GLB requests, actions, exit, flight, rewind, restart')
},{url:'http://127.0.0.1:4173/',width:1440,height:810})
