// Run against a dev or production site served on loopback, including subpaths.
import puppeteer from 'puppeteer-core'
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const site = new URL(process.argv[2] || 'http://127.0.0.1:5173/')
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
  const errors = [], models = new Set()
  page.on('pageerror',err=>errors.push(err.message))
  page.on('console',m=>{ if (m.type()==='error') errors.push(m.text()) })
  page.on('response',r=>{
    if (r.status()>=400) errors.push(r.status()+' '+r.url())
    const path = new URL(r.url()).pathname
    if (path.endsWith('.glb')) models.add(path)
  })
  await page.setRequestInterception(true)
  page.on('request',req=>{
    const url = req.url()
    if (url.startsWith(site.href) || /^(blob:|data:)/.test(url)) return req.continue()
    errors.push('Unexpected request '+url)
    return req.abort()
  })
  await page.goto(new URL('?t=14',site).href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#enter',{visible:true})
  await page.click('#enter')
  await page.waitForFunction(()=>Number(document.querySelector('#seek').value)>14.1)
  await page.keyboard.press('b')
  await page.waitForSelector('#music[aria-pressed="false"]')
  await page.keyboard.press('b')
  await page.waitForSelector('#music[aria-pressed="true"]')
  await page.keyboard.press('Space')
  await page.waitForSelector('#pause[title^="继续"]')
  for (const t of [102,123,158,183,211,224,248,294.7,298]) {
    await page.$eval('#seek',(input,s)=>{
      input.value=s
      input.dispatchEvent(new Event('input'))
    },t)
    await page.waitForFunction(s=>document.querySelector('.elapsed').textContent===s,
      {},new Date(t*1000).toISOString().slice(14,19))
  }
  await page.keyboard.press('5')
  await page.waitForFunction(()=>document.querySelector('#camera-select').textContent.includes('导演'))
  assert.equal(models.size,5,'All five models must load on the main page')
  console.log('OK · entry, play, music, pause, seek, camera, 5 GLBs')
  await page.goto(new URL('src/sandbox/faxiang.html',site).href,{waitUntil:'domcontentloaded'})
  await page.waitForSelector('#tune',{visible:true})
  await page.keyboard.press('g')
  await page.waitForSelector('#save',{visible:true})
  await page.keyboard.press('v')
  await page.waitForFunction(()=>document.querySelector('#mode').textContent==='无流纹')
  assert.deepEqual(errors,[])
  console.log('OK · material lab, no remote assets or page errors')
} finally {
  await browser?.close()
  await rm(profile,{recursive:true,force:true,maxRetries:3})
}
