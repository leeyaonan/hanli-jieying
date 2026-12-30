import puppeteer from 'puppeteer-core'
import {existsSync} from 'node:fs'
import {mkdir} from 'node:fs/promises'
import {join} from 'node:path'
import assert from 'node:assert/strict'

export async function check(run,{url='http://127.0.0.1:5173/?test',width=1152,height=648}={}){
  const site=new URL(process.env.TEST_URL||url)
  assert.ok(site.protocol==='http:'&&site.hostname==='127.0.0.1')
  const executablePath=[
    process.env.CHROME_PATH,'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome','/usr/bin/chromium',
  ].find(p=>p&&existsSync(p))
  const dir=process.argv[2]||'qa-output'
  await mkdir(dir,{recursive:true})
  const browser=await puppeteer.launch({
    headless:true,executablePath,defaultViewport:{width,height},
    args:['--disable-background-networking','--disable-component-update','--disable-sync',
      '--enable-gpu','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1',
      ...(process.platform==='darwin'?['--use-angle=metal']:[])],
  })
  try{
    const page=await browser.newPage()
    page.setDefaultTimeout(90000)
    const errors=[]
    page.on('console',msg=>{
      if(['warning','error'].includes(msg.type()))console.log(msg.text().slice(0,1000))
      if(msg.type()==='error')errors.push(msg.text().slice(0,320))
    })
    page.on('pageerror',err=>{console.error(err.stack?.slice(0,760));errors.push(err.message)})
    const shot=async name=>page.screenshot({path:join(dir,name+'.jpg'),quality:94,type:'jpeg'})
    const start=Date.now()
    await page.goto(site.href,{waitUntil:'domcontentloaded'})
    await page.waitForFunction(()=>document.querySelector('#loading').hidden||document.querySelector('#loading').dataset.error)
    if(await page.$('#loading[data-error]'))throw Error(await page.$eval('#loading',b=>b.innerText))
    console.log('Ready in '+(Date.now()-start)+' ms')
    await run({page,shot,dir})
    assert.deepEqual(errors,[])
  }finally{
    const child=browser.process()
    await browser.close()
    // A Chrome helper can keep the test runner's output pipes open on macOS
    // even after Chrome has exited. Release only this launch's local streams.
    child?.stdout?.destroy()
    child?.stderr?.destroy()
  }
}
