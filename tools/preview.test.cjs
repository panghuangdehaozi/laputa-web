'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const serve=require('./serve.cjs')

const fine=(w,h,scale)=>({viewport:{width:w,height:h},deviceScaleFactor:scale})
async function inspect(profile,check){
  const http=serve()
  await new Promise(resolve=>http.listen(0,'127.0.0.1',resolve))
  let browser
  try{
    browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?
      {executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
    const p=await browser.newPage(profile),issues=[]
    const origin='http://127.0.0.1:'+http.address().port
    p.on('pageerror',e=>issues.push(e.message))
    p.on('console',m=>{if(m.type()==='error'||m.text().includes('建模线程已切换到兼容模式'))issues.push(m.text().slice(0,500))})
    p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
    p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))issues.push('external request')})
    await p.addInitScript(()=>{
      window.samples=[]
      document.addEventListener('DOMContentLoaded',()=>{
        const c=document.getElementById('model')
        new MutationObserver(()=>window.samples.push([c.width,c.height]))
          .observe(c,{attributeFilter:['width','height']})
      })
    })
    await p.goto(origin+'/?capture=1',{timeout:90000})
    await p.waitForFunction(()=>!document.getElementById('go').hidden||!document.getElementById('failure').hidden,null,{timeout:120000})
    assert.equal(await p.locator('#failure').isHidden(),true,issues.join('\n'))
    assert.equal(await p.evaluate(()=>typeof window.study),'undefined')
    assert.equal(await p.locator('[role=progressbar]').getAttribute('aria-valuenow'),'100')
    await p.keyboard.press('g')
    assert.equal(await p.locator('body').getAttribute('data-camera'),'orbit')
    await p.locator('#go').click()
    await p.waitForFunction(()=>!document.body.classList.contains('boot'))
    const mode=expected=>p.waitForFunction(s=>document.body.dataset.camera===s,expected,{timeout:30000})
    const size=await p.evaluate(()=>{const c=document.getElementById('model');return [c.width,c.height]})
    if(profile.viewport.width===1920)assert.deepEqual(size,[1920,1080])
    if(profile.deviceScaleFactor>1)assert.ok(size[0]>profile.viewport.width)
    await p.evaluate(()=>window.samples.length=0)
    await check(p,mode)
    const {changes,glError,lost}=await p.evaluate(()=>{
      const gl=document.getElementById('model').getContext('webgl2')
      return {changes:window.samples,glError:gl.getError(),lost:gl.isContextLost()}
    })
    assert.deepEqual(changes,[],'Moving or changing modes must never resize the render buffer')
    assert.equal(glError,0)
    assert.equal(lost,false)
    assert.deepEqual(issues,[])
    console.log('Stable drawing buffer',size.join(' × '))
  }finally{
    if(browser)await browser.close()
    http.closeAllConnections()
    http.close()
  }
}
async function keyboard(p,mode){
  const key=k=>p.keyboard.press(k),press=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k)
  const wait=ms=>p.waitForTimeout(ms)
  const drag=async(button='left')=>{
    await p.mouse.move(650,455);await p.mouse.down({button})
    await p.mouse.move(379,411,{steps:12});await p.mouse.up({button})
  }
  const sound=()=>p.locator('#audio').getAttribute('aria-pressed')
  const playing=()=>p.locator('#wind').getAttribute('aria-pressed')
  assert.equal(await sound(),'true')
  await key('m');assert.equal(await sound(),'false');await key('m')
  await classicHUD(p)
  await key('h');assert.equal(await p.locator('#help').isVisible(),true)
  assert.equal(await p.locator('#guide').getAttribute('aria-expanded'),'true')
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),false)
  await key('g');await mode('orbit');await key('h')
  await drag();await p.mouse.wheel(0,-185)
  await press('w');await mode('free');await wait(223);await up('w')
  await key('r');await mode('orbit')
  await key('Space');assert.equal(await playing(),'true')
  await key('g');await mode('pilot');await wait(521);await classicHUD(p)
  await drag('right');await drag()
  await press('w');await press('Shift');await wait(351);await up('Shift');await up('w')
  await press('e');await wait(287);await up('e')
  await key('g');await mode('free')
  await key('p');await mode('walk')
  await classicHUD(p)
  await key('h')
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),true)
  await key('Escape');await classicHUD(p)
  await key('l');assert.ok(await p.locator('#atlas').isVisible())
  await key('Escape')
  await press('w');await press('Shift');await wait(504)
  await press('Space');await wait(321);await up('Space')
  assert.equal(await playing(),'true')
  await up('w');await up('Shift');await wait(645)
  await key('c')
  await p.waitForFunction(()=>document.getElementById('playerName').textContent==='巴鲁')
  await key('Space');await wait(504);assert.equal(await playing(),'true')
  await key('g');await mode('pilot');await wait(491);await key('p');await mode('walk')
  await key('p');await mode('pilot')
  await key('r');await mode('orbit')
}
async function classicHUD(p,phone=false){
  await p.locator('#hud').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
  const buttons=await p.locator('button:visible').evaluateAll(rows=>rows.map(e=>e.id))
  assert.deepEqual(buttons,['guide','audio'])
  const layout=await p.evaluate(()=>{
    return ['guide','audio'].map(id=>{
       const {x,y,width,height}=document.getElementById(id).getBoundingClientRect()
       return [x,y,width,height]
    })
  })
  const [tip,mute]=layout
  assert.deepEqual(tip.slice(0,2),[18,18])
  assert.equal(tip[3],36)
  assert.deepEqual(mute,[tip[0]+tip[2]+8,18,36,36])
  assert.equal(await p.locator('#guide .touch').isVisible(),phone)
  assert.equal(await p.locator('#guide').getAttribute('aria-expanded'),'false')
}
async function phone(p,mode){
  await classicHUD(p,true)
  await p.locator('#guide').tap()
  assert.equal(await p.locator('#help .touch').isVisible(),true)
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),false)
  await p.locator('#close').tap()
  await mode('orbit')
  const client=await p.context().newCDPSession(p)
  const drag=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  await drag('touchStart',[{x:81,y:388}])
  await drag('touchMove',[{x:225,y:411}])
  await drag('touchEnd',[])
  await drag('touchStart',[{x:136,y:334},{x:218,y:367}])
  await drag('touchMove',[{x:117,y:319},{x:245,y:382}])
  await drag('touchEnd',[])
  await client.detach()
  await p.locator('#audio').tap()
  assert.equal(await p.locator('#audio').getAttribute('aria-pressed'),'false')
  await mode('orbit')
  await classicHUD(p,true)
}
test('Desktop at native resolution',()=>inspect(fine(1920,1080,1),keyboard))
test('Desktop with display scaling',()=>inspect(fine(1366,768,1.5),keyboard))
test('Portrait viewing, pinch and the original controls',()=>inspect({...fine(390,844,3),isMobile:true,hasTouch:true},phone))
