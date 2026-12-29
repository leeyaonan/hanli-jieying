// Additional checks for the optional portrait. Keep the upstream smoke test
// for the complete player, audio, seeking, camera and default asset counts.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import puppeteer from 'puppeteer-core'

const site=new URL(process.argv[2]||'http://127.0.0.1:5173/')
assert(site.hostname==='127.0.0.1'&&site.protocol==='http:'&&site.pathname.endsWith('/'))
const executablePath=[process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser',
  'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(p=>p&&existsSync(p))
assert(executablePath,'Set CHROME_PATH to the local Chrome/Chromium binary')
const browser=await puppeteer.launch({
  executablePath,headless:true,defaultViewport:{width:1280,height:720},
  args:['--enable-gpu','--disable-background-networking','--disable-component-update','--disable-sync',
    '--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',...(process.platform==='darwin'?['--use-angle=metal']:[])],
})
const portrait=/\/hanli-head(?:-[\w-]+)?\.glb$/
const cast=['mupeiling','mupeiling_arms','crowd_m','crowd_w','faxiang','hanli-head']
const lab='src/sandbox/faxiang.html?frame=18855'
try{
  for(const variant of ['original','enhanced','groomed','broken',...(process.argv.includes('--player')?['player']:[])]){
    const page=await browser.newPage()
    page.setDefaultTimeout(60000)
    const errors=[],models=[]
    let corrupt=variant==='broken'
    page.on('pageerror',err=>errors.push(err.message))
    page.on('console',msg=>{
      if(msg.type()==='error'||(variant!=='broken'&&msg.text().includes('韩立头模未载入')))
        errors.push(msg.text())
    })
    await page.setRequestInterception(true)
    page.on('request',req=>{
      const url=req.url()
      if(/^(blob:|data:)/.test(url))return req.continue()
      if(!url.startsWith(site.href)){errors.push('Unexpected external request '+url);return req.abort()}
      const path=new URL(url).pathname
      if(path.endsWith('.glb')&&req.resourceType()!=='script'){
        models.push(path)
        if(corrupt&&portrait.test(path))return req.respond({
          status:200,contentType:'model/gltf-binary',body:'invalid glTF data for testing',
        })
      }
      return req.continue()
    })
    const player=variant==='player'
    const path=player?'?hanli=1&hair=1':lab+(variant==='groomed'?'&hair=1':'')+(variant==='original'?'':'&hanli=1')
    await page.goto(new URL(path,site).href,{waitUntil:'domcontentloaded'})
    await page.waitForSelector(player?'#enter':'#tune',{visible:true})
    const count=player?6:variant==='original'?1:2
    assert.equal(models.length,count)
    assert.equal(new Set(models).size,count)
    assert.equal(models.some(f=>portrait.test(f)),variant!=='original')
    if(player){
      for(const name of cast){
        const file=new RegExp('/'+name+'(?:-[\\w-]+)?\\.glb$')
        assert.equal(models.filter(p=>file.test(p)).length,1,'Missing or repeated actor: '+name)
      }
      assert.match(await page.$eval('#title .view',e=>e.textContent),/慕沛灵/)
      await page.click('#enter')
      await page.waitForFunction(()=>document.querySelector('#seek').valueAsNumber>0)
      assert.equal(await page.$eval('#seek',e=>Number(e.max)),300)
      assert.deepEqual(await page.$$eval('#choices button',els=>els.map(e=>e.textContent.slice(1))),
        ['慕沛灵','环绕','近景','远景','导演'])
      await page.keyboard.press('Space')
      await page.waitForSelector('#pause[title^="继续"]')
      for(const [time,view] of [[14,1],[35,5],[123.4,1],[211.4,5],[251,5],[294.7,1],[35,5]]){
        await page.keyboard.press(String(view))
        await page.$eval('#seek',(e,t)=>{
          e.value=t
          e.dispatchEvent(new Event('input'))
        },time)
        const clock=new Date(time*1000).toISOString().slice(14,19)
        await page.waitForFunction((label,n)=>document.querySelector('.elapsed').textContent===label&&
          document.querySelector('#choices [aria-pressed="true"]')?.getAttribute('aria-keyshortcuts')===String(n),{},clock,view)
      }
      await page.keyboard.press('Space')
      await page.waitForFunction(()=>document.querySelector('#seek').valueAsNumber>35.2)
    }else{
      const on=()=>page.$eval('#hanli',e=>!e.hidden&&e.getAttribute('aria-pressed')==='true')
      assert.equal(await on(),variant==='enhanced'||variant==='groomed')
      if(variant==='groomed'){
        const isStyled=()=>page.$eval('#hair',el=>!el.hidden&&el.getAttribute('aria-pressed')==='true')
        assert(await isStyled())
        await page.waitForSelector('#compare',{visible:true})
        await page.keyboard.press('c')
        await page.waitForSelector('#camera-view',{visible:true})
        await page.waitForSelector('#profile',{visible:true})
        for(const angle of ['l45','right','top','back','front']){
          await page.select('#camera-view',angle)
          assert.equal(await page.$eval('#camera-view',el=>el.value),angle)
        }
        await page.keyboard.press('l')
        await page.waitForSelector('#profile[aria-pressed="true"]')
        await page.keyboard.press('j')
        assert(!await isStyled())
        await page.click('#hair')
        assert(await isStyled())
        await page.keyboard.press('x')
        assert.equal(await on(),false)
        assert(await page.$eval('#hair',el=>el.hidden))
        await page.keyboard.press('x')
        assert(await isStyled())
        await page.keyboard.press('r')
        await page.waitForSelector('#profile[aria-pressed="false"]')
        assert.equal(await page.$eval('.ref-time',e=>e.textContent),'12:34.20')
      }else if(variant==='enhanced'){
        assert.equal(await page.$eval('#hair',e=>e.getAttribute('aria-pressed')),'false')
        await page.waitForSelector('#compare',{visible:true})
        await page.keyboard.press('c')
        await page.waitForSelector('#reference .choose-file',{visible:true})
        assert.equal(await page.$eval('#reference video',v=>v.hasAttribute('src')),false)
        assert(await page.$eval('#overlay',el=>el.hidden))
        assert.equal(await page.$('#reference canvas'),null)
        await page.waitForFunction(()=>document.querySelector('.ref-time').textContent==='12:34.20')
        await page.keyboard.down('Shift')
        await page.keyboard.press('ArrowRight')
        await page.keyboard.up('Shift')
        await page.waitForFunction(()=>document.querySelector('.ref-time').textContent==='12:34.24')
        await page.keyboard.press('c')
        await page.waitForSelector('#reference',{hidden:true})
        await page.keyboard.press('Space')
        await page.waitForFunction(()=>Number(document.querySelector('.rail input').value)>14.8)
        await page.keyboard.press('x')
        await page.waitForSelector('#play[aria-label="播放"]')
        assert.equal(await on(),false)
        const time=()=>page.$eval('.rail input',e=>e.value)
        const paused=await time()
        await page.click('#hanli')
        assert.equal(await on(),true)
        assert.equal(await time(),paused)
        for(const mode of ['无流纹','黑剪影','能量体']){
          await page.keyboard.press('v')
          await page.waitForFunction(name=>document.querySelector('#mode').textContent===name,{},mode)
        }
        await page.keyboard.press('ArrowRight')
        await page.waitForFunction(()=>document.querySelector('#id').textContent==='S128')
        await page.keyboard.press('g')
        await page.waitForSelector('#save',{visible:true})
      }else if(variant==='broken'){
        assert.equal(await page.$eval('#hanli',e=>e.textContent),'原版 · 重试新版')
        await page.keyboard.press('ArrowRight')
        await page.waitForFunction(()=>document.querySelector('#id').textContent==='S128')
        const frame=await page.$eval('.rail input',e=>e.value)
        assert.equal(models.length,count)
        models.length=0
        corrupt=false
        await Promise.all([page.waitForNavigation({waitUntil:'domcontentloaded'}),page.click('#hanli')])
        await page.waitForSelector('#tune',{visible:true})
        assert.equal(await on(),true)
        assert.equal(await page.$eval('.rail input',e=>e.value),frame)
      }
    }
    assert.equal(models.length,count,'No late model loads')
    assert.deepEqual(errors,[])
    console.log('OK ·',variant,'·',count,'GLB')
    await page.close()
  }
}finally{await browser.close()}
