'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const sharp=require('sharp')
const serve=require('./serve.cjs')
const launch=()=>chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})

const pixels=async buffer=>sharp(buffer).resize(96,54,{fit:'fill'}).removeAlpha().raw().toBuffer()
function difference(first,second){
 let sum=0
 for(let i=0;i<first.length;i++)sum+=Math.abs(first[i]-second[i])
 return sum/first.length
}
test('Photography, a paused tour and a shared landscape leave the playable trip intact',async()=>{
 const {readCode}=await import('../v3/镜头/构图.js')
 const {journey,duration}=await import('../v3/镜头/游程.js')
 const http=await serve.forTest()
 let browser
 try{
    const origin='http://127.0.0.1:'+http.address().port
    browser=await launch()
    const page=await browser.newPage({viewport:{width:1280,height:720},deviceScaleFactor:1,acceptDownloads:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error'||/GL_INVALID|context lost/i.test(m.text()))errors.push(m.text().slice(0,280))})
    page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    // Exercise both branches without touching the system clipboard.
    await page.addInitScript(()=>{
       Object.defineProperty(navigator,'canShare',{configurable:true,value:()=>false})
       Object.defineProperty(navigator,'clipboard',{configurable:true,value:{
          async writeText(s){if(window.refusing)throw Error('Blocked');window.clip=s}
       }})
    })
    const key=s=>page.keyboard.press(s)
    const click=id=>page.locator('#'+id).click()
    const tab=id=>page.locator('[aria-controls="vf-'+id+'"]').click()
    const visible=id=>page.locator('#'+id).isVisible()
    const wait=id=>page.locator('#'+id).waitFor({timeout:45000})
    const open=async url=>{
       await page.goto(url,{timeout:90000})
       await page.waitForFunction(()=>!document.querySelector('#go').hidden||!document.querySelector('#failure').hidden,null,{timeout:150000})
       assert.equal(await visible('failure'),false)
       await click('go')
       await page.waitForFunction(()=>!document.body.classList.contains('boot')&&document.body.dataset.camera==='walk',null,{timeout:60000})
    }
    const shot=()=>page.screenshot().then(pixels)
    const time=()=>page.locator('#vf-progress').evaluate(e=>Number(e.value))
    const seek=async t=>page.locator('#vf-progress').evaluate((el,t)=>{
       el.value=t
       el.dispatchEvent(new Event('input',{bubbles:true}))
    },t)
    const jump=async i=>{
       await click('vf-places')
       await page.locator('#vf-route-list button').nth(i).click()
       await page.waitForFunction(title=>document.querySelector('#vf-places strong').textContent===title,journey[i].name)
       await page.waitForFunction(()=>!document.querySelector('#vf-cut').getAnimations().length)
    }
    await open(origin+'/?from=local-only')
    await page.evaluate(()=>{
       const tick=voyage.tick
       voyage.tick=(dt,t,walking,cam,nav,w,sky,exposure)=>{
          tick(dt,t,walking,cam,nav,w,sky,exposure)
          if(walking){
             window.home={at:w.at.toArray(),eye:cam.position.toArray(),t,rain:sky.rain}
          }
       }
    })
    await page.waitForFunction(()=>window.home)
    await key('v')
    await wait('finder')
    const before=await page.evaluate(()=>home)
    assert.equal(await visible('hud'),false)
    // Opening the finder can overlap an animated discovery or a rescue.
    // Keep both layers out of the view even while their timers are live.
    const overlays=await page.evaluate(()=>['discovery','rescueVeil'].map(id=>{
       const el=document.getElementById(id)
       const hidden=el.hidden
       el.hidden=false
       const display=getComputedStyle(el).display
       el.hidden=hidden
       return display
    }))
    assert.deepEqual(overlays,['none','none'])
    await key('g');await key('m')
    assert.equal(await visible('atlas'),false)
    await tab('aids')
    await click('vf-lines')
    assert.ok(await visible('vf-grid'))
    await click('vf-people')
    await tab('skies')
    await page.locator('[data-sky="dusk"]').click()
    await tab('ratios')
    await page.locator('[data-size="9:16"]').click()
    const matte=await page.locator('#vf-matte').boundingBox()
    assert.ok(Math.abs(matte.width/matte.height-9/16)<.002)
    await tab('lens')
    await page.mouse.move(600,210)
    await page.mouse.wheel(0,-190)
    await page.waitForFunction(()=>+document.querySelector('#vf-zoom').value>0)
    await click('vf-reset')
    assert.equal(await page.locator('#vf-zoom').inputValue(),'0')
    await key('Escape')
    assert.equal(await visible('vf-settings'),false)
    await key('i')
    assert.ok(await page.locator('#finder').evaluate(el=>el.classList.contains('vf-clear')))
    await page.mouse.click(580,194)
    assert.equal(await page.locator('#finder').evaluate(el=>el.classList.contains('vf-clear')),false)
    await key('o')
    await page.waitForFunction(()=>document.querySelector('#vf-progress').value>.2)
    await key('Space')
    const t=await time()
    await page.waitForTimeout(230)
    assert.equal(await time(),t)
    await key('ArrowRight')
    assert.equal(await time(),journey[1].start)
    await key('ArrowLeft')
    assert.equal(await time(),0)
    // A shared camera can render a room the player has never unlocked.
    const destination=journey.findIndex(s=>s.name==='飞行石的光')
    await jump(journey.findIndex(s=>s.room==='water'))
    await jump(journey.findIndex(s=>s.room==='grove'))
    await jump(destination)
    await seek(journey[destination].start+3.25)
    await click('vf-instant')
    assert.equal(await visible('vf-flight'),false)
    await key('i')
    await page.waitForFunction(()=>document.querySelector('#vf-feedback').hidden&&document.querySelector('#finder').classList.contains('vf-clear'))
    const inView=await shot()
    await key('i')
    assert.equal(await page.locator('#finder').evaluate(el=>el.classList.contains('vf-clear')),false)
    await click('vf-shutter')
    await wait('vf-print')
    const [download]=await Promise.all([page.waitForEvent('download'),click('vf-download')])
    const file=await download.path(),info=await sharp(file).metadata()
    assert.deepEqual([info.format,info.width,info.height],['png',3840,2160])
    const result=await pixels(file)
    const delta=difference(inView,result)
    assert.ok(delta<11,'framing or overlays changed in the PNG ('+delta+')')
    assert.ok(Math.max(...result)-Math.min(...result)>100,'empty image')
    assert.equal(await page.locator('#vf-send-image span').textContent(),'保存分享图')
    const [portable]=await Promise.all([page.waitForEvent('download'),click('vf-send-image')])
    const jpg=await portable.path(),small=await sharp(jpg).metadata()
    assert.deepEqual([small.format,small.width,small.height],['jpeg',2048,1152])
    assert.ok(difference(result,await pixels(jpg))<5)
    await click('vf-copy')
    const link=await page.evaluate(()=>window.clip)
    assert.ok(link.startsWith(origin+'/#view=LP1.'))
    assert.ok(!link.includes('local-only'))
    assert.equal(readCode(link)?.room,'heart')
    await page.evaluate(()=>window.refusing=true)
    await click('vf-copy')
    await wait('vf-manual')
    assert.equal(await page.locator('#vf-manual').inputValue(),link)
    await key('Escape')
    assert.ok(await visible('finder'))
    await tab('aids')
    await click('vf-enter')
    await page.locator('#vf-address').fill('LP1.1~1~9999')
    await key('Enter')
    assert.ok(await visible('vf-import'))
    await page.locator('#vf-address').fill(link.split('#view=')[1])
    await key('Enter')
    assert.equal(await visible('vf-settings'),false)
    assert.deepEqual(await page.evaluate(()=>home),before)
    await key('o')
    await seek(duration)
    assert.equal(await page.locator('#vf-playback').getAttribute('aria-label'),'重播')
    await click('vf-playback')
    assert.ok(await time()<3)
    await key('Escape')
    await page.waitForFunction(t=>home.t>t,before.t)
    const back=await page.evaluate(()=>home)
    assert.deepEqual(back.at,before.at)
    assert.ok(Math.hypot(...back.eye.map((n,i)=>n-before.eye[i]))<.03)
    assert.equal(back.rain,0)
    assert.ok(await visible('hud'))
    await key('g')
    await page.waitForFunction(()=>document.body.dataset.camera==='pilot')
    await click('photo')
    await wait('finder')
    assert.equal(await page.locator('#vf-people').isDisabled(),false)
    const [flight]=await Promise.all([page.waitForEvent('download'),key('k')])
    assert.ok(/\.png$/.test(flight.suggestedFilename()))
    const airborne=await flight.path(),size=await sharp(airborne).metadata()
    assert.deepEqual([size.width,size.height],[3840,2160])
    assert.equal(await visible('vf-print'),false)
    assert.ok((await pixels(airborne)).some(v=>v>126))
    await key('o')
    await wait('vf-flight')
    await click('vf-exit')
    assert.equal(await page.locator('body').getAttribute('data-camera'),'pilot')
    // Leaving the full-city view to take off uses the pad-only shadow
    // refresh. This is a different path from boarding next to the tower.
    await key('r')
    await page.waitForFunction(()=>document.body.dataset.camera==='orbit')
    await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))))
    await key('g')
    await page.waitForFunction(()=>document.body.dataset.camera==='pilot')
    await page.waitForTimeout(650)
    assert.ok(await visible('guide')&&!await visible('failure'))
    await key('v')
    await wait('finder')
    await key('Escape')
    assert.ok(await visible('hud'))
    assert.equal(await page.locator('body').getAttribute('data-camera'),'pilot')
    await page.setViewportSize({width:412,height:879})
    await open(link)
    await wait('finder')
    await page.waitForFunction(()=>document.querySelector('#vf-people').disabled&&
       document.querySelector('#vf-matte').offsetHeight<250)
    assert.equal(await page.locator('#vf-shutter').isDisabled(),false)
    assert.equal(await page.locator('#vf-tools').evaluate(el=>el.inert),false)
    await key('i')
    await page.waitForTimeout(590)
    const box=await page.locator('#vf-matte').boundingBox()
    assert.ok(Math.abs(box.width/box.height-16/9)<.01)
    const remote=await pixels(await page.screenshot({clip:box}))
    const restored=difference(result,remote)
    assert.ok(restored<14,'portrait receiver did not see the landscape ('+restored+')')
    await key('Escape');await key('Escape')
    assert.equal(await visible('finder'),false)
    assert.equal(await page.evaluate(()=>location.hash),'')
    assert.equal(await page.evaluate(()=>document.querySelector('#model').getContext('webgl2').getError()),0)
    console.log('photo and shared view mean RGB deltas',delta.toFixed(2),restored.toFixed(2))
    assert.deepEqual(errors,[])
 }finally{
    await browser?.close()
    http.closeAllConnections()
    http.close()
 }
})

// Emulate the share sheet. A cancellation should leave it available.
// A platform rejection should offer the very same JPEG for download.
test('Touch photographers can frame with two fingers and save a photo if sharing fails',async()=>{
 const http=await serve.forTest()
 let browser
 try{
    browser=await launch()
    const page=await browser.newPage({viewport:{width:320,height:568},deviceScaleFactor:1.5,isMobile:true,hasTouch:true,acceptDownloads:true})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(()=>{
       let canceled=false
       Object.defineProperties(navigator,{
          deviceMemory:{configurable:true,value:2},
          canShare:{configurable:true,value:options=>options.files[0].type==='image/jpeg'},
          share:{configurable:true,value:async options=>{
             window.attachment=options.files[0].size
             if(!canceled){canceled=true;throw new DOMException('User cancelled','AbortError')}
             throw new DOMException('Not supported','NotAllowedError')
          }}
       })
    })
    const tap=id=>page.locator('#'+id).tap()
    await page.goto('http://127.0.0.1:'+http.address().port,{timeout:90000})
    await page.locator('#go').waitFor({timeout:150000})
    await tap('go')
    await page.waitForFunction(()=>!document.body.classList.contains('boot')&&document.body.dataset.camera==='walk')
    await tap('photo')
    await page.locator('#finder[open]').waitFor()
    const session=await page.context().newCDPSession(page)
    const touch=(type,points)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:points.map((x,id)=>({x,y:261,id}))})
    await touch('touchStart',[127,193])
    await touch('touchMove',[79,241])
    await touch('touchEnd',[])
    await session.detach()
    assert.ok(+await page.locator('#vf-zoom').inputValue()>50)
    await page.locator('[aria-controls="vf-ratios"]').tap()
    await page.locator('[data-size="9:16"]').tap()
    await tap('vf-shutter')
    await page.locator('#vf-print').waitFor({timeout:45000})
    assert.match(await page.textContent('#vf-pixels'),/1080 × 1920/)
    const label=()=>page.textContent('#vf-send-image span')
    assert.equal(await label(),'分享图片')
    await tap('vf-send-image')
    assert.equal(await label(),'分享图片')
    await tap('vf-send-image')
    assert.equal(await label(),'保存分享图')
    const [download]=await Promise.all([page.waitForEvent('download'),tap('vf-send-image')])
    const meta=await sharp(require('node:fs').readFileSync(await download.path())).metadata()
    assert.deepEqual([meta.format,meta.width,meta.height,meta.size],['jpeg',1080,1920,await page.evaluate(()=>window.attachment)])
    for(const viewport of [{width:320,height:568},{width:667,height:375}]){
       await page.setViewportSize(viewport)
       for(const id of ['vf-back','vf-download','vf-copy','vf-send-image']){
          const box=await page.locator('#'+id).boundingBox()
          assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,id)
       }
    }
    await tap('vf-back')
    await tap('vf-exit')
    assert.equal(await page.isVisible('#hud'),true)
    assert.deepEqual(errors,[])
 }finally{
    await browser?.close()
    http.closeAllConnections()
    http.close()
 }
})
