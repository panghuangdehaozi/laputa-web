'use strict'
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {join}=require('node:path')
const {pathToFileURL}=require('node:url')
const fs=require('node:fs')
const {chromium}=require('playwright-core')
const serve=require('./serve.cjs')
const sharp=require('sharp')
const folder=process.env.LAPUTA_V3_SHOTS
const offline=process.env.LAPUTA_TEST_OFFLINE

for(const mobile of [false,true])test((mobile?'Touch':'Desktop')+' walks together from the tower, through the grove and into the harbour treasury',async()=>{
 const origin=offline?null:await serve.forTest()
 let browser
 try{
   browser=await chromium.launch({headless:true,args:['--mute-audio'],...(process.env.CHROME_PATH?{executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
   const page=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:810},isMobile:mobile,hasTouch:mobile,deviceScaleFactor:mobile?1.5:1})
   const errors=[]
   await page.addInitScript(()=>{
      window.builds=[]
      window.Worker=class extends Worker{
         constructor(url,options){
            super(url,options)
            const mark={name:options?.name}
            window.builds.push(mark)
            if(mark.name?.startsWith('Interior:'))this.addEventListener('message',e=>{
               mark.delivered=!!e.data?.nav
               mark.error=e.data?.failure
            })
         }
      }
   })
   page.on('pageerror',e=>errors.push(e.message))
   if(offline)await page.route(/^https?:/,route=>{
      errors.push('Unexpected external request '+route.request().url())
      return route.abort()
   })
   page.on('console',e=>{if(e.type()==='error'||/GL_INVALID|内景转入兼容模式|建模线程已切换到兼容模式/.test(e.text()))errors.push(e.text().slice(-640))})
   page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
   await page.addInitScript(preset=>localStorage.setItem('laputa_v2_quality_v1',JSON.stringify({preset,drs:false})),mobile?'medium':'high')
   const tap=selector=>mobile?page.locator(selector).tap():page.locator(selector).click()
   const key=k=>page.keyboard.press(k)
   const act=()=>mobile?tap('#ride'):key('t')
   const label=(name,timeout=14000)=>page.waitForFunction(text=>document.getElementById('rideLabel').textContent===text,name,{timeout})
   const client=mobile&&await page.context().newCDPSession(page)
   const drag=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
   async function advance(goal,run=false){
      if(mobile){
         if(run)await tap('#dash')
         const stick=await page.locator('#stick').boundingBox()
         const x=stick.x+stick.width/2,y=stick.y+stick.height/2
         await drag('touchStart',[{x,y}])
         await drag('touchMove',[{x,y:y-stick.height*.62}])
      }else{
         if(run)await page.keyboard.down('Shift')
         await page.keyboard.down('w')
      }
      try{await goal()}
      catch(error){
         console.log('position',await page.evaluate(()=>window.inside),await page.locator('#rideLabel').textContent())
         throw error
      }finally{
         if(mobile){
            await drag('touchEnd',[])
            if(run)await tap('#dash')
         }
         else{
            await page.keyboard.up('w')
            if(run)await page.keyboard.up('Shift')
         }
      }
      await page.waitForTimeout(700)
   }
   const save=async (name,check=false)=>{
     if(!folder&&!check)return
     const jpg=await page.screenshot({type:'jpeg',quality:94})
     if(folder){
       fs.mkdirSync(folder,{recursive:true})
       fs.writeFileSync(join(folder,(mobile?'phone-':'web-')+name+'.jpg'),jpg)
     }
     if(!check)return
     const {data,info}=await sharp(jpg).resize(150,100).removeAlpha().raw().toBuffer({resolveWithObject:true})
     let cyan=0,green=0,shade=0,gold=0
     for(let y=12;y<77;y++)for(let x=22;x<128;x++){
       const i=info.channels*(y*150+x)
       const r=data[i],g=data[i+1],b=data[i+2]
       if(b>160&&b>r+61&&g>r+34)cyan++
       if(g>r*1.08&&g>b*1.11&&g>40)green++
       if(r>120&&r>g*1.1&&g>b*1.23&&g>78)gold++
       if(g<84)shade++
     }
     console.log(name,{cyan,green,shade,gold})
     if(name.startsWith('treasury'))assert.ok(gold>42&&shade>1150,'Missing lamps, gold or vaulted shadows')
     if(name==='heart')assert.ok(cyan>35&&shade>1420,'Missing crystal or shaded branches')
     if(name==='meadow')assert.ok(green>220,'Missing forest')
   }
   await page.goto(offline?pathToFileURL(offline).href:'http://127.0.0.1:'+origin.address().port,{timeout:90000})
   await page.waitForFunction(()=>!document.getElementById('go').hidden||!document.getElementById('failure').hidden,null,{timeout:120000})
   assert.deepEqual(errors,[])
   await tap('#go')
   await page.waitForFunction(()=>!document.body.classList.contains('boot')&&document.body.dataset.camera==='walk',null,{timeout:60000})
   await page.evaluate(()=>{
      const tick=voyage.tick
      voyage.tick=(dt,t,walking,cam,nav,w,...extra)=>{
        tick(dt,t,walking,cam,nav,w,...extra)
        window.weatherFrame=extra[0]
        if(!walking&&nav.mode==='pilot'){
           window.pickup??=nav.status()
           window.inside=null
        }
        if(walking)window.inside={room:w.nav.room,at:w.at.toArray(),boy:w.boy,height:cam.position.y,companion:w.companion?.toArray()}
      }
   })
   await page.waitForTimeout(700)
   assert.equal(await page.locator('#neighbourhood').textContent(),'临云塔')
   await save('arrival')
   const go=async (id,room,dock=false)=>{
      if(mobile)await tap('#compass')
      else await key('m')
      await page.locator('#atlas').waitFor()
      // A local flight in the half-sphere now lands on the lower map.
      const lower=await page.locator('#mapLayer').textContent()==='上城'
      if(lower!==dock)await tap('#mapLayer')
      const mark='[data-landmark="'+id+'"]'
      assert.equal(await page.locator(mark).count(),1,'Missing map destination '+id)
      if(await page.locator(mark).isHidden())await tap('#chartHome')
      await page.locator(mark).waitFor()
      if(id==='grove')await save('tree-map')
      await tap(mark)
      await tap('#travelTo')
      await page.locator('#atlas').waitFor({state:'hidden'})
      await page.waitForFunction(id=>document.getElementById('neighbourhood').textContent===id,room,{timeout:16000})
      await page.waitForTimeout(1530)
      assert.deepEqual(errors,[])
      const builders=await page.evaluate(()=>window.builds)
      if(id==='grove'||id==='heart')assert.ok(builders.some(m=>m.name==='Interior:'+id&&m.delivered),'missing background build '+id+' in '+JSON.stringify(builders))
   }
   await go('grove','南塔石桥')
   await save('south')
   await advance(async()=>{
      await page.waitForFunction(()=>window.inside?.room==='grove',null,{timeout:32000})
      await page.waitForFunction(()=>inside.at[2]<10.06,null,{timeout:35000})
   },true)
   await save('meadow',true)
   await advance(()=>label('前往中枢',54000),true)
   await save('shrine')
   await act()
   await label('返回庭园')
   await page.waitForFunction(()=>inside.room==='heart')
   await page.waitForTimeout(1450)
   await save('bridge')
   await act()
   await label('前往中枢')
   await page.waitForFunction(()=>inside.room==='grove')
   await page.waitForTimeout(1350)
   await save('return')
   await go('heart','飞行石中枢')
   await save('heart',true)
   assert.equal((await page.evaluate(()=>inside)).room,'heart')
   assert.doesNotMatch(await page.locator('#location').textContent(),/北港/)
   const detail=await page.locator('#minimap').evaluate(c=>{
      const bytes=c.getContext('2d').getImageData(c.width*.36,c.height*.21,c.width*.28,c.height*.58).data
      const tones=new Set()
      for(let i=0;i<bytes.length;i+=4)tones.add(bytes[i]>>3)
      return tones.size
   })
   assert.ok(detail>12,'Missing bridge plan inside shell')
   await advance(()=>label('轻触黑石',18000))
   const blue=async name=>{
      await save(name)
      const {channels}=await sharp(await page.screenshot()).resize(160,110).extract({left:45,top:18,width:70,height:43}).png().toBuffer().then(b=>sharp(b).stats())
      return channels[2].mean
   }
   const normal=await blue('console')
   await act()
   await page.waitForTimeout(1850)
   const low=await blue('hush')
   await act()
   await page.waitForTimeout(1850)
   const bright=await blue('bright')
   console.log('black stone',normal,low,bright)
   assert.ok(normal-low>8&&bright-low>8,'Black tablet should dim the light and wake it again')
   if(mobile)await tap('#swap')
   else await key('c')
   await page.waitForFunction(()=>inside.boy)
   const originAt=await page.evaluate(()=>inside.at)
   if(mobile)await tap('#helm')
   else await key('g')
   await page.waitForFunction(()=>document.body.dataset.camera==='pilot')
   await page.waitForTimeout(920)
   assert.ok(await page.locator('#ride').isHidden(),'left the black stone prompt on the airship')
   const pickup=await page.evaluate(()=>window.pickup)
   assert.equal(pickup.room,'heart')
   assert.ok(Math.hypot(pickup.pos[0]-originAt[0],pickup.pos[2]-originAt[2])<.34,'aircraft moved away from the visitors')
   assert.ok(pickup.pos[1]>=originAt[1]&&pickup.pos[1]<originAt[1]+.48&&pickup.gap>=0)
   await save('takeoff')
   if(mobile)await tap('#helm')
   else await key('p')
   await page.waitForFunction(()=>document.body.dataset.camera==='walk'&&window.inside?.room==='heart'&&!!inside.companion)
   const returned=await page.evaluate(()=>inside.at)
   assert.ok(Math.hypot(...returned.map((n,i)=>n-originAt[i]))<.82,'lost the party when leaving the aircraft')
   await go('cistern','沉城水庭')
   assert.equal((await page.evaluate(()=>inside)).room,undefined)
   assert.equal(await page.locator('#rideLabel').textContent(),'望向水下')
   await go('vault','北港泊岸',true)
   await page.waitForFunction(()=>!inside.room&&inside.at[2]<-31.8)
   await save('inside-port')
   await advance(()=>page.waitForFunction(()=>inside.room==='heart'&&inside.at[2]>-26.25,null,{timeout:47000}),true)
   await page.waitForFunction(()=>document.getElementById('neighbourhood').textContent==='王家宝库')
   await save('treasury',true)
   const {companion,at}=await page.evaluate(()=>inside)
   assert.ok(companion&&Math.hypot(...at.map((v,i)=>v-companion[i]))<.53,'Partner left behind outside the gate')
   assert.ok(companion[2]>-26.8&&Math.abs(companion[1]-at[1])<.06,'Partner on another floor')
   // The approach can end in any part of the automatic weather cycle.
   // Verify the lamps under the roof at both extremes of the sky wash.
   await tap('#weather') // dusk
   for(const [mode,label] of [['night','星夜'],['rain','阵雨']]){
      await tap('#weather')
      assert.equal((await page.locator('#weather span').textContent()).trim(),label)
      await page.waitForFunction(key=>window.weatherFrame?.[key]>.999,mode)
      await save('treasury-'+mode,true)
   }
   if(mobile)await tap('#compass')
   else await key('m')
   await page.locator('#atlas').waitFor()
   await save('vault-map')
   assert.equal(await page.locator('#mapTitle').textContent(),'宝库与巨石机房')
   assert.equal(await page.locator('[data-landmark="vault"]').count(),1)
   assert.deepEqual(errors,[])
 }finally{await browser?.close();origin?.close()}
})
