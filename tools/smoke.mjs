// Run against a dev or production site served on loopback, including subpaths.
import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const site = new URL(process.argv[2] || 'http://127.0.0.1:5173/')
const retry = process.argv.includes('--retry')
const originalFlask = process.argv.includes('--original-flask')
const originalFaxiang = process.argv.includes('--original-faxiang')
const expected = originalFlask ? 4 : 5
assert.ok(site.protocol==='http:' && site.hostname==='127.0.0.1' && site.pathname.endsWith('/'),
  'Use a local address ending in /')
const executablePath = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
].find(p=>p && existsSync(p))
assert.ok(executablePath,'Set CHROME_PATH to a local Chrome/Chromium executable')
const profile = await mkdtemp(join(tmpdir(),'hanli-test-'))
let browser
try {
  browser = await puppeteer.launch({
    executablePath, headless:true, userDataDir:profile,
    defaultViewport:{width:1280,height:720},
    args:['--disable-background-networking','--disable-component-update','--disable-sync',
      '--enable-gpu','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      ...(process.platform==='darwin'?['--use-angle=metal']:[])],
  })
  const page = await browser.newPage()
  page.setDefaultTimeout(60000)
  const errors = [], models = [], effects = []
  let interrupted = false, trailInterrupted = false
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{
    if ((interrupted||trailInterrupted) && m.text().includes('net::ERR_CONNECTION_RESET')) return
    if (m.type()==='error') errors.push(m.text())
  })
  page.on('response',r=>{
    if (r.status()>=400) errors.push(r.status()+' '+r.url())
    const path = new URL(r.url()).pathname
    // In dev, Vite also serves a tiny JS URL module at *.glb?import&url.
    if (r.request().resourceType()!=='script' && /\/(state|trails)(?:-[\w-]+)?\.(json|bin)$/.test(path)) effects.push(path)
    if (path.endsWith('.glb') && r.request().resourceType()!=='script') models.push(path)
  })
  await page.setRequestInterception(true)
  page.on('request',req=>{
    const url = req.url()
    if (retry && !interrupted && url.startsWith(site.href) && req.resourceType()!=='script'
        && /\/mu_v004(?:-[\w-]+)?\.glb$/.test(new URL(url).pathname)) {
      interrupted = true
      return req.abort('connectionreset')
    }
    if (retry && !trailInterrupted && url.startsWith(site.href) && req.resourceType()!=='script'
        && /\/trails(?:-[\w-]+)?\.bin$/.test(new URL(url).pathname)) {
      trailInterrupted = true
      return req.abort('connectionreset')
    }
    if (url.startsWith(site.href) || /^(blob:|data:)/.test(url)) return req.continue()
    errors.push('Unexpected request '+url)
    return req.abort()
  })
  const film=new URL('?t=14',site)
  if(originalFlask)film.searchParams.set('flask','original')
  if(originalFaxiang)film.searchParams.set('faxiang','original')
  await page.goto(film.href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#enter',{visible:true})
  assert.equal(interrupted,retry,'Expected the simulated model interruption before entry')
  assert.equal(trailInterrupted,retry&&!originalFaxiang)
  if (interrupted) console.log('OK · retry after interrupted transfers')
  assert.equal(models.some(path=>path.includes('/faxiang_v034')),!originalFaxiang)
  assert.equal(models.some(path=>/\/faxiang(?:-[\w-]+)?\.glb$/.test(path)),originalFaxiang)
  assert.equal(effects.length,originalFaxiang?0:2)
  assert.equal(new Set(effects).size,effects.length)
  console.log('OK ·',originalFaxiang?'original':'v034','apparition and',effects.length,'support files')
  assert.equal(models.length,expected,'Expect one fetch per GLB before entry')
  assert.equal(new Set(models).size,expected,'Each requested model should be available')
  assert.equal(models.some(path=>/\/jade_flask(?:-[\w-]+)?\.glb$/.test(path)),!originalFlask,'Default jade flask')
  assert.ok(!models.some(path=>path.includes('/feng_v005')),'No prologue model on time links')
  await page.click('#enter')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>14.1)
  await page.keyboard.press('b')
  await page.waitForSelector('#music[aria-pressed="false"]')
  await page.keyboard.press('b')
  await page.waitForSelector('#music[aria-pressed="true"]')
  for(const [key,id] of [['m','mute'],['t','cc']]){
    const state=()=>page.$eval('#'+id,e=>e.getAttribute('aria-pressed'))
    const original=await state()
    for(const expected of [String(original!=='true'),original]){
      await page.keyboard.press(key)
      await page.waitForFunction((id,value)=>document.getElementById(id).getAttribute('aria-pressed')===value,{},id,expected)
    }
  }
  const detail=()=>page.$eval('#quality',e=>e.dataset.detail)
  const initial=await detail(),levels=new Set()
  for(let i=0;i<3;i++){
    const last=await detail()
    await page.keyboard.press('q')
    await page.waitForFunction(v=>document.querySelector('#quality').dataset.detail!==v,{},last)
    levels.add(await detail())
  }
  assert.equal(levels.size,3)
  assert.equal(await detail(),initial)
  console.log('OK · mute, captions, three quality levels and restore')
  await page.keyboard.press('Space')
  await page.waitForSelector('#pause[title^="继续"]')
  // Exercise a real drag from the opening to 03:30, then seek both ways.
  await page.waitForFunction(()=>!document.pointerLockElement)
  const rail = await page.$eval('#seek',el=>el.getBoundingClientRect().toJSON())
  const y = rail.top + rail.height/2
  await page.mouse.move(rail.left + rail.width*.047,y)
  await page.mouse.down()
  await page.mouse.move(rail.left + rail.width*.7,y,{steps:5})
  await page.mouse.up()
  await page.waitForFunction(()=>Math.abs(document.querySelector('#seek').valueAsNumber-210)<1)
  for (const t of [14,102,123,158,183,211,224,248,294.7,298]) {
    await page.$eval('#seek',(input,s)=>{
      input.value=s
      input.dispatchEvent(new Event('input'))
    },t)
    await page.waitForFunction(s=>document.querySelector('.elapsed').textContent===s,
      {},new Date(t*1000).toISOString().slice(14,19))
  }
  await page.$eval('#seek',input=>{input.value=208.45647;input.dispatchEvent(new Event('input'))})
  await page.waitForFunction(()=>document.querySelector('.elapsed').textContent==='03:28')
  for(const view of [5,1,2,3,4,5]){
    await page.keyboard.press(String(view))
    await page.waitForFunction(n=>Number(document.querySelector('main').dataset.view)===n,{},view)
  }
  await page.waitForFunction(()=>document.querySelector('#camera-select').textContent.includes('导演'))
  assert.equal(models.length,expected,'No model fetches during playback or scrubbing')
  console.log('OK ·',expected,'GLBs before entry, play, music, pause, drag to 03:30, seek, camera')
  models.length = 0
  await page.goto(new URL('src/sandbox/faxiang.html',site).href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#tune',{visible:true})
  await page.keyboard.press('g')
  await page.waitForSelector('#save',{visible:true})
  await page.keyboard.press('v')
  await page.waitForFunction(()=>document.querySelector('#mode').textContent==='无流纹')
  assert.equal(models.length,1,'Lab only needs one model')
  assert.match(models[0],/\/faxiang(?:-[\w-]+)?\.glb$/)
  assert.equal(effects.length,originalFaxiang?0:2,'No extra v034 requests while seeking or inspecting the original lab')
  assert.deepEqual(errors,[])
  console.log('OK · material lab, no remote assets or page errors')
} finally {
  const child=browser?.process()
  await browser?.close()
  child?.stdout?.destroy()
  child?.stderr?.destroy()
  await rm(profile,{recursive:true,force:true,maxRetries:3})
}
