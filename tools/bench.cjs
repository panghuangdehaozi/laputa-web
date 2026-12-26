// Chrome timing probe for the shipped page. No screenshots, renderer
// callbacks or DevTools traces during the recorded part of the route.
const {chromium}=require('playwright-core')
const serve=require('./serve.cjs')
const mobile=process.argv.includes('--mobile')
const round=n=>Math.round(n*10)/10

function intervals(samples){
  const legs={全程:[]}
  for(let i=1;i<samples.length;i++){
    const [time,leg]=samples[i],dt=time-samples[i-1][0]
    legs.全程.push(dt)
    ;(legs[leg]??=[]).push(dt)
  }
  if(!legs.全程.length)throw Error('没有采集到画面')
  const rows={}
  for(const [name,times] of Object.entries(legs)){
    times.sort((a,b)=>a-b)
    const q=p=>round(times[Math.round(p*(times.length-1))])
    rows[name]={帧间隔数:times.length,'P50 ms':q(.5),'P95 ms':q(.95),'最慢 ms':q(1),'超过 50 ms':times.filter(t=>t>50).length}
  }
  console.table(rows)
}

async function journey(p){
  const mark=part=>p.evaluate(name=>{window.leg=name},part)
  const wait=ms=>p.waitForTimeout(ms)
  const key=p.keyboard
  const mode=view=>p.waitForFunction(v=>document.body.dataset.camera===v&&!document.body.classList.contains('boot'),view)
  await p.locator('#go').click()
  await mode('walk')
  await p.evaluate(()=>{
    const tick=voyage.tick
    window.samples=[]
    window.leg='启程'
    // One observation per completed world draw. Waiting only for a
    // browser animation callback also counts frames with no city update.
    voyage.tick=function(...args){
      samples.push([performance.now(),leg])
      return tick.apply(this,args)
    }
  })
  await wait(2100)
  if(!mobile){
    await mark('奔跑')
    await key.down('Shift');await key.down('w');await wait(3150)
    await mark('跳跃')
    await key.press('Space');await wait(2200)
    await key.up('w');await key.up('Shift');await wait(550)
  }
  await mark('接管')
  if(mobile)await p.locator('#helm').tap()
  else await key.press('g')
  await mode('pilot')
  await wait(3220)
  if(mobile){
    const client=await p.context().newCDPSession(p)
    const box=await p.locator('#stick').boundingBox()
    const x=box.x+box.width/2,y=box.y+box.height/2
    const drag=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
    await mark('巡航')
    await drag('touchStart',[{x,y}]);await drag('touchMove',[{x,y:y-42}]);await wait(6500)
    await mark('转弯')
    await drag('touchMove',[{x:x-38,y:y-34}]);await wait(1380)
    await drag('touchMove',[{x,y:y-42}]);await wait(1800)
    await drag('touchEnd',[])
  }else{
    await mark('巡航')
    await key.down('w');await wait(6500)
    await mark('转弯')
    await key.down('a');await wait(1380)
    await key.up('a');await wait(1800);await key.up('w')
  }
  await wait(1050)
  await mode('pilot')
  intervals(await p.evaluate(()=>samples))
}

async function run(){
  const server=await serve.forTest()
  let browser
  try{
    browser=await chromium.launch({channel:'chrome',headless:true,args:['--mute-audio']})
    const page=await browser.newPage(mobile
      ?{isMobile:true,hasTouch:true,viewport:{width:402,height:866},deviceScaleFactor:1.5}
      :{viewport:{width:1600,height:900}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    await page.addInitScript(phone=>{
      if(phone)Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>4})
      localStorage.setItem('laputa_v2_quality_v1',JSON.stringify({preset:phone?'medium':'high',drs:false}))
      window.longest=0
      new PerformanceObserver(list=>{
        for(const e of list.getEntries())if(!window.readyMs||e.startTime<readyMs)window.longest=Math.max(longest,e.duration)
      }).observe({type:'longtask',buffered:true})
      document.addEventListener('DOMContentLoaded',()=>{
        const go=document.getElementById('go')
        const obs=new MutationObserver(()=>{
          if(!go.hidden){window.readyMs=performance.now();obs.disconnect()}
        })
        obs.observe(go,{attributeFilter:['hidden']})
      })
    },mobile)
    console.log(mobile?'Chrome 模拟竖屏 402×866 中画质，4 逻辑核':'Chrome 桌面 1600×900 高画质','· DRS 关闭')
    for(const cold of [true,false]){
      if(cold)await page.goto('http://127.0.0.1:'+server.address().port)
      else await page.reload()
      await page.waitForFunction(()=>window.readyMs||!document.getElementById('failure').hidden,null,{timeout:180000})
      const [ms,task]=await page.evaluate(()=>[window.readyMs,longest])
      if(!ms)throw Error(await page.locator('#failure').innerText())
      console.log(cold?'首次加载':'同页刷新',round(ms),'ms，最长主线程任务',round(task),'ms')
      if(cold)await journey(page)
    }
    if(errors.length)throw Error(errors.join('\n'))
  }finally{
    await browser?.close()
    server.close()
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
