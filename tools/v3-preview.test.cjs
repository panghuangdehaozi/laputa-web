'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
const serve=require('./serve.cjs')
const sharp=require('sharp')

const folder=process.env.LAPUTA_V3_SHOTS
async function gallery(mobile){
 const origin=await serve.forTest()
 let browser
 try{
    browser=await chromium.launch({headless:true,...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
    const p=await browser.newPage({viewport:mobile?{width:412,height:879}:{width:1536,height:864},
       hasTouch:mobile,isMobile:mobile,deviceScaleFactor:mobile?1.5:1})
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    p.on('console',e=>{if(e.type()==='error'||/GL_INVALID|建模线程已切换到兼容模式/.test(e.text()))errors.push(e.text().slice(0,580))})
    p.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
    await p.addInitScript(preset=>localStorage.setItem('laputa_v2_quality_v1',JSON.stringify({preset,drs:false})),mobile?'medium':'high')
    const save=async(label,verify=false)=>{
       if(!folder&&!verify)return
       const jpg=await p.screenshot({type:'jpeg',quality:94})
       if(folder){
          fs.mkdirSync(folder,{recursive:true})
          fs.writeFileSync(join(folder,(mobile?'phone-':'web-')+label+'.jpg'),jpg)
       }
       if(verify){
          const frame=await sharp(jpg).resize(96,64).removeAlpha().raw().toBuffer()
          const sum=[0,0,0]
          for(let j=0;j<frame.length;j++)sum[j%3]+=frame[j]/(frame.length/3)
          assert(sum[1]>14&&sum[2]>sum[0]+13,'Missing blue-green water '+sum.map(Math.round))
          return sum
       }
    }
    const click=async id=>mobile?p.locator(id).tap():p.locator(id).click()
    const wait=ms=>p.waitForTimeout(ms)
    const goTo=async id=>{
       if(mobile)await click('#compass')
       else await p.keyboard.press('m')
       await p.locator('#atlas').waitFor()
       const stop='[data-landmark="'+id+'"]'
       // Tapping the compass opens a zoomed map centred on the walker.
       // Switch to its overview before heading to a remote tower.
       if(mobile&&await p.locator(stop).isHidden())await click('#chartHome')
       await p.locator(stop).waitFor()
       if(id==='cistern')await save('map')
       await click(stop)
       await click('#travelTo')
       await p.locator('#atlas').waitFor({state:'hidden'})
       await p.waitForFunction(id=>document.querySelector('#neighbourhood').textContent===(id==='cistern'?'沉城水庭':'临云塔'),id)
       await wait(1470)
    }
    const t=Date.now()
    await p.goto('http://127.0.0.1:'+origin.address().port,{timeout:90000})
    await p.waitForFunction(()=>!document.getElementById('go').hidden||!document.getElementById('failure').hidden,null,{timeout:120000})
    assert.deepEqual(errors,[])
    assert(await p.locator('#failure').isHidden())
    console.log(mobile?'Touch':'Desktop','ready in',((Date.now()-t)/1000).toFixed(2),'s')
    await click('#go')
    await p.waitForFunction(()=>!document.body.classList.contains('boot')&&document.body.dataset.camera==='walk',null,{timeout:60000})
    await p.evaluate(()=>{
       const tick=voyage.tick
       window.lensSamples=[]
       voyage.tick=(dt,t,walking,camera,nav,w,climate,exposure)=>{
          tick(dt,t,walking,camera,nav,w,climate,exposure)
          window.weatherFrame=climate
          window.freeLens=!walking&&nav.diving
          if(walking)window.lastView={at:w.at.toArray(),height:camera.position.y,gaze:!!w.gaze,
             boy:w.boy,swim:w.swim,stroke:w.stroke,manual:!!w.gaze?.manual,time:w.clock-(w.gaze?.start??w.clock)}
          lensSamples.push([performance.now(),camera.position.y])
       }
    })
    await wait(850)
    await save('start')
    await goTo('cistern')
    assert.equal(await p.locator('#rideLabel').textContent(),'望向水下')
    assert.equal(await p.locator('#ride kbd').isVisible(),!mobile,'keyboard hint on the wrong input device')
    const actionBox=async()=>mobile?p.locator('#ride').boundingBox():null
    const dock=await actionBox()
    if(mobile){
       const jump=await p.locator('#jump').boundingBox()
       assert(dock.height>=44&&dock.x>p.viewportSize().width*.6&&dock.y+dock.height<=jump.y-8,
          'portrait action covers the centre or overlaps the jump button')
    }
    await save('shore')
    const toggle=()=>mobile?click('#ride'):p.keyboard.press('t')
    const pose=async(t,label,verify=false)=>{
       await p.waitForFunction(t=>window.lastView?.time>t,t,{timeout:55000})
       await save(label,verify)
    }
    await toggle()
    await pose(1.46,'across')
    await pose(6.5,'fish',true)
    assert.equal(await p.locator('#ride kbd').isVisible(),!mobile,'return prompt changed input method')
    if(mobile)assert.deepEqual(await actionBox(),dock,'underwater return moved away from the active thumb')
    const here=await p.evaluate(()=>lastView)
    assert(here.gaze&&here.height<32&&here.at[1]>32)
    if(mobile)await pose(8.62,'arch',true)
    else{
       await pose(9.36,'arch',true)
       await pose(14.68,'up',true)
       const high=await p.evaluate(()=>lastView.height)
       await p.keyboard.down('e')
       await p.waitForFunction(y=>lastView.manual&&lastView.height>y+.63,high)
       await p.keyboard.up('e')
       await wait(187)
       const held=await p.evaluate(()=>lastView.height)
       await p.mouse.move(740,420)
       await p.mouse.down()
       await p.mouse.move(990,382,{steps:8})
       await p.mouse.up()
       await wait(419)
       assert(Math.abs(await p.evaluate(()=>lastView.height)-held)<.101)
       const day=await save('manual',true)
       const choose=async(label,ready)=>{
          await click('#weather')
          assert.equal((await p.locator('#weather span').textContent()).trim(),label)
          await p.waitForFunction(ready)
       }
       await choose('黄昏',()=>window.weatherFrame?.hour>.999&&weatherFrame.night<.001)
       const evening=await save('dusk',true)
       assert(evening[1]<.88*day[1],'Changing the hour should dim the sunken city')
       await choose('星夜',()=>weatherFrame.night>.999)
       const moon=await save('night',true)
       assert(moon[1]<.8*day[1],'Moonlight should reach the drowned city')
       await choose('阵雨',()=>weatherFrame.rain>.999)
       const shower=await save('rain',true)
       assert(shower[1]<.94*day[1]&&shower[1]>moon[1],'Cloud cover must soften the surface light')
       await choose('雨霁',()=>weatherFrame.arc>.999)
       await choose('晴日',()=>Object.values(weatherFrame).every(v=>v<.00002))
       const again=await save('sun',true)
       assert(Math.abs(again[1]-day[1])<.1*day[1])
       assert(Math.abs(await p.evaluate(()=>lastView.height)-held)<.101)
    }
    if(mobile)await toggle()
    else{
       const at=await p.evaluate(()=>lastView.height)
       await p.keyboard.press('p')
       await p.waitForFunction(()=>window.freeLens&&document.body.dataset.camera==='free')
       assert(Math.abs(await p.evaluate(()=>lensSamples.at(-1)[1])-at)<.015)
       await p.keyboard.down('q')
       await p.waitForFunction(y=>lensSamples.at(-1)[1]<y-.58,at)
       await p.keyboard.up('q')
       await save('free',true)
       await p.keyboard.press('p')
       await p.waitForFunction(()=>!window.freeLens&&document.body.dataset.camera==='walk')
    }
    await p.waitForFunction(()=>!lastView.gaze&&lastView.height>32.08)
    if(!mobile){
       await p.keyboard.down('Shift')
       await p.keyboard.down('w')
       await p.waitForFunction(()=>lastView.swim>.96&&lastView.at[2]<27.73)
       await save('stroke',true)
       await p.keyboard.up('w')
       await p.keyboard.up('Shift')
       await wait(542)
       const paused=await p.evaluate(()=>lastView)
       await wait(486)
       assert(Math.abs(paused.stroke-await p.evaluate(()=>lastView.stroke))>.06)
       await save('float',true)
       await p.keyboard.press('c')
       await p.waitForFunction(b=>lastView.boy!==b,paused.boy)
       assert((await p.evaluate(()=>lastView.swim))>.9)
       await toggle()
       await pose(2.1,'return')
       await p.keyboard.down('s')
       await p.waitForFunction(()=>!lastView.gaze)
       await p.keyboard.up('s')
    }
    await goTo('outpost')
    await save('bridge')
    assert((await p.evaluate(()=>lastView.at[1]))>32.31)
    if(!mobile){
       await p.keyboard.down('w')
       await wait(1260)
       await p.keyboard.up('w')
       await save('toward')
       await p.keyboard.press('g')
       await p.waitForFunction(()=>document.body.dataset.camera==='pilot')
       await wait(1776)
       await save('flight')
    }
    console.log(await p.evaluate(()=>{
       const frames=lensSamples.filter(([,y])=>y<31.7)
       const times=frames.slice(1).map(([t],i)=>t-frames[i][0]).sort((a,b)=>a-b)
       return {underwater:times.length,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)]}
    }))
    assert.equal(await p.evaluate(()=>document.querySelector('#model').getContext('webgl2').getError()),0)
    assert.deepEqual(errors,[])
 }finally{
    await browser?.close()
    origin.closeAllConnections()
    origin.close()
 }
}
test('Map, underwater view and bridge on desktop',()=>gallery(false))
test('Touch devices can inspect the submerged city and return to the bank',()=>gallery(true))
