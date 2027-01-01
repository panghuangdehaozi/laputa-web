'use strict'
const test=require('node:test')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const serve=require('./serve.cjs')

const fine=(w,h,scale)=>({viewport:{width:w,height:h},deviceScaleFactor:scale})
const launch=()=>chromium.launch({headless:true,args:['--mute-audio'],...(process.env.CHROME_PATH?
  {executablePath:process.env.CHROME_PATH}:{channel:'chrome'})})
async function inspect(profile,check){
  const http=await serve.forTest()
  let browser
  try{
    browser=await launch()
    const p=await browser.newPage(profile),issues=[]
    const origin='http://127.0.0.1:'+http.address().port
    p.on('pageerror',e=>issues.push(e.message))
    p.on('console',m=>{
      if(m.type()==='error'||/建模线程已切换到兼容模式|warning X3595/.test(m.text()))issues.push(m.text().slice(0,500))
    })
    p.on('response',r=>{if(r.status()>=400)issues.push(r.status()+' '+r.url())})
    p.on('request',r=>{if(/^https?:/.test(r.url())&&!r.url().startsWith(origin+'/'))issues.push('external request')})
    await p.addInitScript(preset=>{
      // The walkers share a separate render group in the two interiors.
      // Look up their owning Three.js scene regardless of group depth.
      window.sceneOf=w=>{
        let node=w.actor.root
        while(node&&!node.isScene)node=node.parent
        if(!node)throw Error('The walker is detached from the scene')
        return node
      }
      // Isolate the fixed-buffer motion regression from adaptive resolution.
      localStorage.setItem('laputa_v2_quality_v1',JSON.stringify({preset,drs:false}))
      window.targets={Framebuffer:0,Renderbuffer:0}
      const proto=WebGL2RenderingContext.prototype
      // Enforce the order, not a GPU-dependent time limit. A late variant
      // of the large city shader used to stall the first visible frame.
      const NativeWorker=window.Worker,source=proto.shaderSource
      const paint={ready:false,early:[],late:[]}
      window.Worker=class extends NativeWorker{
        constructor(...args){
          super(...args)
          this.addEventListener('message',({data})=>{
            if(data?.walk&&data.pieces)paint.ready=true
          })
        }
      }
      proto.shaderSource=function(shader,text){
        const name=text.match(/#define PAINT_(\w+)/)?.[1]
        if(name&&!paint.ready&&paint.covered===undefined){
          paint.covered=getComputedStyle(document.getElementById('model')).visibility==='hidden'
        }
        if(name)(paint.ready?paint.late:paint.early).push(name)
        return source.call(this,shader,text)
      }
      window.bootPaint=()=>{
        proto.shaderSource=source
        window.Worker=NativeWorker
        return paint
      }
      for(const type in targets)for(const op of ['create','delete']){
        const original=proto[op+type]
        proto[op+type]=function(...args){
           targets[type]+=op==='create'?1:-1
           return original.apply(this,args)
        }
      }
      window.samples=[]
      document.addEventListener('DOMContentLoaded',()=>{
        const c=document.getElementById('model')
        new MutationObserver(()=>window.samples.push([c.width,c.height]))
          .observe(c,{attributeFilter:['width','height']})
      })
    },profile.isMobile?'medium':'high')
    if(profile.isMobile){
      const {landmarks,crystals}=await import('../v2/旅人/见闻.js')
      // An old, completed journal has no award history yet.
      await p.addInitScript(data=>localStorage.setItem('laputa_v2_journal_v1',JSON.stringify(data)),
        {seen:landmarks.map(p=>p.id),lit:crystals.map(p=>p.id)})
    }
    // Keep one real input pending while the visitor reads the journal.
    // No timing assumptions about the machine's city builders are needed.
    let releaseMusic
    if(profile.isMobile){
      const hold=new Promise(resolve=>{releaseMusic=resolve})
      await p.route('**/*.mp3',async route=>{await hold;await route.continue()})
    }
    await p.goto(origin+'/?capture=1',{timeout:90000})
    if(profile.isMobile){
      try{
        assert.ok(await p.isVisible('#coverSource'))
        await p.locator('#coverUpdates').tap()
        await p.locator('#updates').waitFor()
        assert.ok(await p.isVisible('#updatesSource'))
        assert.ok(await p.isHidden('#updatesGo'))
        assert.ok(await p.evaluate(()=>document.querySelector('#updatesPercent').textContent===document.querySelector('#number').textContent))
        assert.ok(await p.locator('#updates .entries').evaluate(el=>el.clientWidth>=el.scrollWidth&&el.clientHeight>0))
        const past=p.locator('#updates details').last()
        await past.locator('summary').tap()
        assert.ok(await past.locator('dl').isVisible())
      }finally{releaseMusic()}
    }
    await p.waitForFunction(()=>!document.getElementById('go').hidden||!document.getElementById('failure').hidden,null,{timeout:120000})
    assert.equal(await p.locator('#failure').isHidden(),true,issues.join('\n'))
    assert.equal(await p.evaluate(()=>typeof window.study),'undefined')
    assert.equal(await p.locator('[role=progressbar]').getAttribute('aria-valuenow'),'100')
    const paint=await p.evaluate(()=>bootPaint())
    assert.ok(paint.ready&&paint.early.includes('WATER')&&paint.early.includes('AIRFRAME'),JSON.stringify(paint))
    assert.deepEqual(paint.late,[],'New paint shader compiled after the city arrived')
    assert.ok(paint.covered,'Do not composite the empty WebGL canvas during initial shader links')
    assert.equal(await p.locator('#model').isVisible(),true,'Canvas must be visible before departure')
    await p.keyboard.press('g')
    assert.equal(await p.locator('body').getAttribute('data-camera'),'orbit')
    await p.evaluate(()=>{
      window.opening={flashes:0,frames:0,earlyInput:false}
      // A static tower behind the parting mist delays all live work
      // until controls are enabled. Count distinct painted frames only.
      const gl=document.getElementById('model').getContext('webgl2')
      const clear=gl.clear
      let painted=false
      gl.clear=function(...args){
        painted=true
        return clear.apply(this,args)
      }
      function count(){
        if(opening.clear){delete gl.clear;return}
        if(painted&&opening.walk&&document.body.classList.contains('leaving')){
          opening.frames++
          if(document.querySelector('#hud:not([inert]),#compass:not([inert])'))opening.earlyInput=true
        }
        painted=false
        requestAnimationFrame(count)
      }
      requestAnimationFrame(count)
      const observer=new MutationObserver(()=>{
        if(!document.getElementById('dissolve').hidden)opening.flashes++
        if(document.body.dataset.camera==='walk'&&!opening.walk)opening.walk=performance.now()
        if(!document.body.classList.contains('boot')&&!opening.clear)opening.clear=performance.now()
        if(!document.getElementById('discovery').hidden){
          opening.scroll=performance.now()
          observer.disconnect()
        }
      })
      for(const el of [document.body,document.getElementById('dissolve'),document.getElementById('discovery')])
        observer.observe(el,{attributes:true})
    })
    if(profile.isMobile){
      assert.ok(await p.isVisible('#updates details:last-child dl'),'readiness changed the active entry')
      await p.locator('#updatesGo').tap()
    }else await p.locator('#go').click()
    await p.waitForFunction(()=>!document.body.classList.contains('boot'))
    assert.ok(await p.isHidden('#coverSource')&&await p.isHidden('#coverUpdates')&&await p.isHidden('#updates'))
    const mode=expected=>p.waitForFunction(s=>document.body.dataset.camera===s,expected,{timeout:30000})
    await mode('walk')
    await p.waitForFunction(()=>opening.scroll)
    const start=await p.evaluate(()=>window.opening)
    console.log('Meadow precedes clear by',Math.round(start.clear-start.walk),'ms, scroll delay',Math.round(start.scroll-start.clear),'ms')
    assert.ok(start.walk<start.clear&&start.scroll-start.clear>=1350&&!start.flashes,JSON.stringify(start))
    assert.ok(start.frames>1,'The scene froze during departure '+JSON.stringify(start))
    assert.equal(start.earlyInput,false)
    assert.equal(await p.locator('body :is(#hud,.hud,#compass,#instruments)[inert]').count(),0)
    await p.waitForFunction(()=>document.querySelector('#minimap').getContext('2d').getImageData(0,0,110,110).data.some(x=>x))
    const size=await p.evaluate(()=>{const c=document.getElementById('model');return [c.width,c.height]})
    if(profile.viewport.width===1920)assert.deepEqual(size,[1920,1080])
    if(profile.deviceScaleFactor>1)assert.ok(size[0]>profile.viewport.width)
    await p.evaluate(()=>window.samples.length=0)
    await check(p,mode)
    assert.deepEqual(await p.evaluate(()=>window.samples),[],'Motion resized a fixed buffer')
    if(profile.viewport.width===1920)await qualityCycle(p)
    const {glError,lost}=await p.evaluate(()=>{
      const gl=document.getElementById('model').getContext('webgl2')
      return {glError:gl.getError(),lost:gl.isContextLost()}
    })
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
async function qualityCycle(p){
  // Exercise an actual water draw in every preset, including low without
  // a mirror. Keep the player in the star pool for the screenshot check.
  await p.evaluate(()=>{
    const tick=voyage.tick
    window.waterDraws={}
    voyage.tick=(...args)=>{
      tick(...args)
      const [,,walking,,,w]=args
      if(!walking)return
      voyage.tick=tick
      const ferry=w.ferry
      w.returnTo(w.nav,w.at.clone().set(20.2,32.042,-14),w.heading)
      w.ferry=ferry
      const gl=document.getElementById('model').getContext('webgl2'),pixel=new Uint8Array(4)
      const suns=sceneOf(w).children.filter(o=>o.isDirectionalLight)
      window.firstFrames={}
      document.getElementById('presets').addEventListener('click',e=>{
        const start=performance.now(),name=e.target.dataset.preset
        delete waterDraws[name]
        // The page calls tick immediately after drawing the frame. Read a
        // pixel before presentation to include any deferred driver work.
        voyage.tick=(...frame)=>{
          voyage.tick=tick
          const submitted=performance.now()-start
          gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
          firstFrames[name]={submitted,complete:performance.now()-start,water:waterDraws[name],
            maps:suns.filter(o=>o.castShadow).map(o=>o.shadow.map?.width)}
          tick(...frame)
        }
      },true)
      sceneOf(w).traverse(mesh=>{
        if(mesh.userData.surface!=='pool')return
        const draw=mesh.onAfterRender
        mesh.onAfterRender=function(...args){
          draw.apply(this,args)
          const name=voyage.getQuality().preset
          if(w.inWater>.7&&!waterDraws[name]){
            const program=gl.getParameter(gl.CURRENT_PROGRAM)
            const uniform=key=>gl.getUniform(program,gl.getUniformLocation(program,key))
            waterDraws[name]=[uniform('uUnderwaterOn'),Math.round(1/uniform('uFluidWindow')[3])]
          }
        }
      })
    }
  })
  await p.keyboard.press('p')
  await p.waitForFunction(()=>waterDraws.high,null,{timeout:30000})
  const preserved=await p.evaluate(()=>document.getElementById('model').getContext('webgl2').getContextAttributes().preserveDrawingBuffer)
  assert.equal(preserved,false)
  await p.locator('#quality').click()
  for(const preset of ['low','medium','high','ultra']){
    await p.locator('[data-preset='+preset+']').click()
    assert.equal(await p.evaluate(()=>voyage.getQuality().preset),preset)
    assert.equal(await p.locator('[data-preset='+preset+']').getAttribute('aria-pressed'),'true')
    await p.waitForFunction(name=>firstFrames[name],preset)
    const frame=await p.evaluate(name=>firstFrames[name],preset)
    console.log(preset,'first frame (ms): submitted',frame.submitted.toFixed(1),'read back',frame.complete.toFixed(1))
    assert.deepEqual(frame.water,({low:[0,128],medium:[1,192],high:[1,256],ultra:[1,256]})[preset])
    assert.deepEqual(frame.maps,({low:[1024,4],medium:[2048,1024],high:[2048,1536],ultra:[4096,2048]})[preset])
    assert.ok(frame.complete<2000,preset+' stalled during the first frame')
    assert.equal(await p.evaluate(()=>document.querySelector('#model').getContext('webgl2').getError()),0)
  }
  await p.locator('#fpsToggle').click()
  await p.waitForFunction(()=>document.getElementById('fps').textContent.includes('FPS'))
  const drs=await p.evaluate(()=>voyage.getQuality().drs)
  await p.locator('#drs').click()
  assert.equal(await p.evaluate(()=>voyage.getQuality().drs),!drs)
  await p.locator('#quality').click()
  const cycle=()=>p.evaluate(async()=>{
    const canvas=document.getElementById('model'),gl=canvas.getContext('webgl2')
    const frames=[]
    for(const preset of ['low','medium','high','ultra','low']){
      voyage.setQuality({preset,drs:false})
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))
      frames.push([voyage.getQuality().preset,canvas.width,canvas.height,gl.getError()])
    }
    return {frames,targets:{...targets}}
  })
  const first=await cycle()
  assert.deepEqual(first.frames,[['low',1280,720,0],['medium',1717,966,0],['high',1920,1080,0],['ultra',1920,1080,0],['low',1280,720,0]])
  assert.deepEqual(await cycle(),first,'Repeated quality changes leaked GPU targets')
  assert.deepEqual(await p.evaluate(()=>Object.keys(waterDraws).sort()),['high','low','medium','ultra'])
  const download=p.waitForEvent('download')
  await p.keyboard.press('k')
  const image=require('sharp')(await (await download).path())
  const {channels}=await image.stats()
  assert.ok(channels.slice(0,3).every(c=>c.mean>10&&c.stdev>1),'Screenshot is empty')
  console.log('Repeated low targets',first.targets)
  await checkCanal(p)
  await checkSlantedDepth(p)
  await checkDivingPool(p)
}
// Low omits the full-screen depth copy while viewing the water from
// land, but a swimmer needs a silhouette over the old submerged street.
async function checkDivingPool(p){
  const evidence=await p.evaluate(async()=>{
    voyage.setQuality({preset:'low',drs:false})
    const frame=()=>new Promise(resolve=>{
       const tick=voyage.tick
       voyage.tick=(...args)=>{voyage.tick=tick;tick(...args);resolve(args[5])}
    })
    const w=await frame(),ferry=w.ferry,original=[]
    const gl=document.getElementById('model').getContext('webgl2')
    w.returnTo(w.nav,w.at.clone().set(-5.13,31.971,16.995),Math.PI)
    w.ferry=ferry
    let water
    sceneOf(w).traverse(m=>{
       if(m.userData.surface!=='tarn')return
       const draw=m.onAfterRender
       original.push([m,draw])
       m.onAfterRender=function(...args){
          draw.apply(this,args)
          if(w.swim<.96)return
          const program=gl.getParameter(gl.CURRENT_PROGRAM)
          const uniform=k=>gl.getUniform(program,gl.getUniformLocation(program,k))
          water=[uniform('uUnderwaterOn'),uniform('uChannel')]
       }
    })
    for(let i=0;i<90&&!water;i++)await frame()
    for(const [m,draw] of original)m.onAfterRender=draw
    return water
  })
  assert.ok(evidence&&evidence[0]===1&&evidence[1]>.94,'Lost swimmer or channel in low quality '+JSON.stringify(evidence))
}
async function checkCanal(p){
  const results=await p.evaluate(async()=>{
    const frame=()=>new Promise(resolve=>{
      const tick=voyage.tick
      voyage.tick=(...args)=>{voyage.tick=tick;tick(...args);resolve(args[5])}
    })
    const w=await frame(),ferry=w.ferry,a=9.858*Math.PI/180,r=32.5073125
    w.returnTo(w.nav,w.at.clone().set(r*Math.sin(a),32.369,r*Math.cos(a)),w.heading)
    w.ferry=ferry
    const gl=document.getElementById('model').getContext('webgl2'),rows=[]
    const mesh=sceneOf(w).children.flatMap(o=>o.children).find(o=>o.userData.surface==='canal')
    const draw=mesh.onAfterRender
    let water
    mesh.onAfterRender=function(...args){
      draw.apply(this,args)
      const program=gl.getParameter(gl.CURRENT_PROGRAM)
      const uniform=k=>gl.getUniform(program,gl.getUniformLocation(program,k))
      water=[uniform('uUnderwaterOn'),Math.round(1/uniform('uFluidWindow')[3]),uniform('uFluidWindow')[2]]
    }
    for(const preset of ['low','medium','high','ultra']){
      voyage.setQuality({preset,drs:false})
      await frame()
      water=null
      await frame()
      const pixels=new Uint8Array(96*32*4)
      gl.readPixels(Math.floor(.38*gl.drawingBufferWidth),Math.floor(.26*gl.drawingBufferHeight),96,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let dark=0
      for(let i=0;i<pixels.length;i+=4)if(pixels[i]+pixels[i+1]+pixels[i+2]<15)dark++
      rows.push({preset,water,dark,error:gl.getError()})
    }
    mesh.onAfterRender=draw
    return rows
  })
  for(const {preset,water,dark,error} of results){
    assert.equal(error,0)
    assert.ok(dark<32,'Black canal in '+preset)
    assert.ok(water&&Math.abs(water[2]-32.403)<.001,'Wrong channel level '+JSON.stringify(water))
    assert.deepEqual(water.slice(0,2),({low:[0,128],medium:[1,192],high:[1,256],ultra:[1,256]})[preset])
  }
}
// Render an untextured inclined plane through the real scene depth, AO
// and composite passes. A small step at 90% is a positive control for AO.
async function checkSlantedDepth(p){
  const measurements=await p.evaluate(async()=>{
    const frame=()=>new Promise(resolve=>{
      const tick=voyage.tick
      voyage.tick=(...args)=>{voyage.tick=tick;tick(...args);resolve(sceneOf(args[5]))}
    })
    const scene=await frame(),mesh=scene.getObjectByName('飞行石流光').clone(false)
    const gl=document.getElementById('model').getContext('webgl2')
    const g=new mesh.geometry.constructor(),Attr=mesh.geometry.attributes.position.constructor
    g.setAttribute('position',new Attr(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3))
    mesh.geometry=g
    // Opaque magenta bars ABOVE the water must survive unchanged, and
    // must never be sampled as part of the refracted bed between bars.
    mesh.material=new mesh.material.constructor({
      depthWrite:true,depthFunc:1,
      vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:`void main(){
        if(mod(gl_FragCoord.x,24.)>=6.)discard;
        gl_FragDepth=.45;gl_FragColor=vec4(1.,0.,1.,1.);
      }`
    })
    mesh.layers.set(0);mesh.renderOrder=999;mesh.visible=true;scene.add(mesh)
    for(const preset of ['high','medium']){
      voyage.setQuality({preset,drs:false})
      await frame()
      const pixels=new Uint8Array(480*96*4)
      gl.readPixels(384,175,480,96,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
      let bars=0,leaks=0
      for(let i=0;i<pixels.length;i+=4){
        const x=i/4%24,green=pixels[i+1]
        if(pixels[i]>green+58&&pixels[i+2]>green+58){
          if(x<6)bars++
          else leaks++
        }
      }
      if(bars<10000||leaks)throw Error(preset+' foreground / spill '+[bars,leaks])
    }
    mesh.material.dispose()
    mesh.material=new mesh.material.constructor({
      transparent:true,depthWrite:true,depthFunc:1, // THREE.AlwaysDepth
      uniforms:{axis:{value:[1,0]}},
      vertexShader:'varying vec2 q;void main(){q=position.xy*.5+.5;gl_Position=vec4(position,1.);}',
      fragmentShader:`varying vec2 q;uniform vec2 axis;
        void main(){float d=dot(q,axis);
          gl_FragDepth=.90+.091*d-.012*step(.9,d);
          gl_FragColor=vec4(.72,.64,.51,1.);}`
    })
    mesh.layers.set(1) // Draw after the water too, so only the test slope contributes.
    const rows=[]
    for(const preset of ['medium','high','ultra']){
      voyage.setQuality({preset,drs:false,groveSteps:0})
      for(const wall of [true,false]){
        mesh.material.uniforms.axis.value=wall?[1,0]:[0,1]
        await frame()
        const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight,n=wall?w:h
        const pixels=new Uint8Array(w*h*4),avg=new Float64Array(n)
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
        for(let y=0;y<h;y++)for(let x=0;x<w;x++){
          const i=(y*w+x)*4
          avg[wall?x:y]+=(.2126*pixels[i]+.7152*pixels[i+1]+.0722*pixels[i+2])/(wall?h:w)
        }
        let dip=0
        for(let i=12;i<n*.84;i++){
          const pair=(avg[i]+avg[i+1])*.5
          dip=Math.max(dip,(avg[i-3]+avg[i+4])*.5-pair)
        }
        const contact=avg[Math.floor(n*.95)]-Math.min(...avg.slice(Math.floor(n*.86),Math.floor(n*.94)))
        rows.push({preset,w,h,axis:wall?'wall':'floor',dip,contact})
      }
    }
    scene.remove(mesh);g.dispose();mesh.material.dispose()
    return rows
  })
  for(const {preset,w,h,axis,dip,contact} of measurements){
    console.log(preset,w,h,axis,'2px dip',dip.toFixed(2),'contact',contact.toFixed(2))
    assert.ok(dip<.5&&contact>5,'Unexpected SSAO contrast on '+preset+' '+axis)
  }
}
// The gesture target, chart labels, path and card share the same screen.
async function checkTrip(p,name){
  const overlaps=await p.evaluate(async(name)=>{
    const chart=document.getElementById('chart'),ctx=chart.getContext('2d')
    const labels=[],draw=ctx.fillText
    const card=document.getElementById('trip')
    // Only instrument the full map during the card's own repaint.
    ctx.fillText=function(text,x,y,...args){
       if(this.textAlign==='center'&&this.textBaseline==='middle'&&/[\u3400-\u9fff]/.test(text)){
          const l=this.measureText(text).width*.5,h=parseFloat(this.font.match(/([0-9.]+)px/)[1])*.5
          const base=chart.getBoundingClientRect()
          const u=x+base.left,v=y+base.top
          labels.push({text,left:u-l,right:u+l,top:v-h,bottom:v+h})
       }
       return draw.call(this,text,x,y,...args)
    }
    try{
       document.querySelector('[data-landmark="'+name+'"]').click()
       await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
    }finally{delete ctx.fillText}
    const box=card.getBoundingClientRect(),fail=[]
    const overlap=(a,b)=>a.right>b.left&&a.left<b.right&&a.top<b.bottom&&a.bottom>b.top
    const pins=[...document.querySelectorAll('#mapMarks button:not([hidden]),#mapTools')]
    if(!box.height||!labels.length)fail.push('missing stop or label')
    const open=pins.filter(el=>el.getAttribute('aria-expanded')==='true')
    if(open.length!==1||open[0].dataset.landmark!==name||open[0].getAttribute('aria-controls')!=='trip')fail.push('map selection')
    if(document.activeElement.id!=='travelTo')fail.push('no keyboard focus')
    const title=document.getElementById('tripName').textContent
    if(!document.activeElement.getAttribute('aria-label')?.includes(title))fail.push('unnamed action')
    for(const el of pins){
       const rect=el.getBoundingClientRect()
       if(overlap(box,rect)&&(el.dataset.landmark===name||el.id==='mapTools'))fail.push('card covers '+name)
       for(const l of labels)if(overlap(l,rect))fail.push('hidden label '+l.text)
    }
    return fail
  },name)
  assert.deepEqual(overlaps,[])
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
  assert.equal(await p.textContent('#neighbourhood'),'临云塔')
  await key('m');await p.locator('#atlas').waitFor()
  assert.equal(await p.getAttribute('#music','aria-pressed'),'true')
  await key('m');assert.ok(await p.locator('#atlas').isHidden())
  await key('n');assert.equal(await p.getAttribute('#music','aria-pressed'),'false');await key('n')
  await key('b');assert.equal(await p.getAttribute('#listen','aria-pressed'),'false');await key('b')
  await p.locator('#audio').click();assert.equal(await sound(),'false');await p.locator('#audio').click()
  await key('i')
  assert.ok(await p.locator('#compass').isHidden())
  assert.ok(await p.locator('.hud').evaluate(el=>el.inert))
  await p.waitForFunction(()=>{
    const n=document.getElementById('notice')
    return n.offsetWidth>0&&Number(getComputedStyle(n).opacity)>.5&&n.textContent.includes('按 I 恢复界面')
  })
  await key('i')
  assert.equal(await p.locator('.hud').evaluate(el=>el.inert),false)
  const sky=p.locator('#weather')
  assert.equal((await sky.textContent()).trim(),'流转')
  for(const label of ['黄昏','星夜','阵雨','雨霁','晴日','流转']){
    await sky.click()
    assert.equal((await sky.textContent()).trim(),label)
    assert.ok((await sky.getAttribute('aria-label')).includes('点击切换到'))
    await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
  }
  const pause=()=>p.evaluate(()=>document.getElementById('wind').click())
  await pause()
  assert.equal(await playing(),'false')
  assert.equal(await p.textContent('#map span'),'旅图')
  assert.equal(await p.textContent('#mapZoom'),'看全城')
  assert.equal(await p.getAttribute('#mapZoom','aria-label'),'看全城，缩小地图比例')
  for(const control of ['#mapZoom','#north i']){
    const before=await p.locator('#minimap').evaluate(c=>c.toDataURL())
    await p.locator(control).click()
    await p.waitForFunction(old=>document.getElementById('minimap').toDataURL()!==old,before)
  }
  await pause()
  assert.equal(await p.textContent('#mapZoom'),'看附近')
  assert.equal(await p.getAttribute('#mapZoom','aria-label'),'看附近，放大地图比例')
  assert.equal(await p.getAttribute('#north','aria-pressed'),'true')
  await key('Tab')
  await p.waitForFunction(()=>document.pointerLockElement===document.querySelector('#model'))
  await p.mouse.move(410,290)
  // Reproduce browsers that report lock loss just before the Escape key.
  await p.evaluate(()=>new Promise(resolve=>{
    document.addEventListener('pointerlockchange',()=>{
      window.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}))
      resolve()
    },{once:true})
    document.exitPointerLock()
  }))
  assert.equal(await p.getAttribute('body','data-camera'),'walk')
  await p.locator('#minimap').click()
  await p.locator('#atlas').waitFor()
  assert.match(await p.textContent('#progressText'),/已寻访 [12] \/ 20.*共鸣 0 \/ 10/)
  await checkTrip(p,'meadow')
  await p.locator('#closeTrip').click()
  assert.ok(await p.locator('[data-landmark=meadow]:focus[aria-expanded=false]').count())
  await p.locator('[data-landmark=meadow]').click()
  await p.locator('#travelTo').click()
  await p.waitForFunction(()=>!document.getElementById('atlas').open&&document.body.dataset.camera==='walk')
  await gameHUD(p)
  await key('h');assert.equal(await p.locator('#help').isVisible(),true)
  assert.equal(await p.locator('#guide').getAttribute('aria-expanded'),'true')
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),true)
  assert.match(await p.innerText('#help'),/轻点小跳，长按跳高/)
  await p.locator('#guideUpdates').click()
  await p.locator('#updates').waitFor()
  assert.ok(await p.isHidden('#updatesBoarding'))
  for(const k of ['m','g','p','h'])await key(k)
  assert.equal(await p.getAttribute('body','data-camera'),'walk')
  assert.ok(await p.isHidden('#atlas')&&await p.isVisible('#updates'))
  await key('Escape')
  await p.locator('#updates').waitFor({state:'hidden'})
  assert.ok(await p.isVisible('#help'),'Escape also dismissed the guide')
  await key('g');await mode('walk');await key('h')
  await key('p');await mode('orbit')
  await drag();await p.mouse.wheel(0,-185)
  await press('w');await mode('free');await wait(223);await up('w')
  await key('r');await mode('orbit')
  await key('Space');assert.equal(await playing(),'true')
  await key('g');await mode('pilot');await wait(521);await gameHUD(p)
  await key('Tab')
  await p.waitForFunction(()=>document.pointerLockElement===document.querySelector('#model'))
  const [before,steer,look]=await p.evaluate(()=>new Promise(resolve=>{
    const tick=voyage.tick
    voyage.tick=(...args)=>{
      voyage.tick=tick
      tick(...args)
      const nav=args[4],stage=document.getElementById('model')
      const move=buttons=>{
        stage.dispatchEvent(new PointerEvent('pointermove',{buttons,movementX:25,movementY:6}))
        return nav.status()
      }
      resolve([nav.status(),move(0),move(2)])
    }
  }))
  assert.ok(!steer.looking&&steer.yaw!==before.yaw&&steer.pitch!==before.pitch)
  assert.ok(look.looking&&look.yaw===steer.yaw&&look.pitch===steer.pitch)
  await key('Tab')
  await p.waitForFunction(()=>document.pointerLockElement===null)
  await drag('right');await drag()
  await press('w');await press('Shift');await wait(351)
  const boost=await p.evaluate(()=>new Promise(resolve=>{
    const tick=voyage.tick
    voyage.tick=(...args)=>{
      voyage.tick=tick;tick(...args)
      const gl=document.getElementById('model').getContext('webgl2')
      const program=gl.getParameter(gl.CURRENT_PROGRAM)
      resolve([args[4].status().rush,gl.getUniform(program,gl.getUniformLocation(program,'uRush')),gl.getError()])
    }
  }))
  assert.ok(boost[0]>.1&&Math.abs(boost[0]-boost[1])<1e-5&&boost[2]===0,JSON.stringify(boost))
  await up('Shift');await up('w')
  await press('e');await wait(287);await up('e')
  const disembark=async button=>{
    await p.evaluate(()=>{
      const tick=voyage.tick
      window.departure=null
      voyage.tick=(...args)=>{
        tick(...args)
        const [,,walking,,nav,w]=args
        if(!walking)return
        const plane=nav.plane
        const vehicle=sceneOf(w).children.find(group=>group.children[0]?.userData.source==='airframe')
        window.departure={
          sailing:w.leap?.sailing,stone:w.stone,plane:vehicle?.visible&&vehicle.position.equals(plane.at),
          walking:w.actor.root.visible&&w.actor.root.position.equals(w.poseAt||w.at),
          standingRig:w.actor.uniforms.padSeat.value.w===0,arrival:document.getElementById('arrival').hidden
        }
        voyage.tick=tick
      }
    })
    await key(button);await mode('walk')
    await p.waitForFunction(()=>window.departure)
    const start=await p.evaluate(()=>window.departure)
    assert.ok(start.sailing&&start.stone>.5&&start.plane&&start.walking&&start.standingRig&&start.arrival,JSON.stringify(start))
  }
  await disembark('g')
  await gameHUD(p)
  await key('h')
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),true)
  await key('Escape');await gameHUD(p)
  await key('m');assert.ok(await p.locator('#atlas').isVisible())
  await key('Escape')
  await press('w');await press('Shift');await wait(504)
  await press('Space');await wait(321);await up('Space')
  assert.equal(await playing(),'true')
  await up('w');await up('Shift');await wait(645)
  await key('c')
  await p.waitForFunction(()=>document.getElementById('playerName').textContent==='巴鲁')
  assert.ok(await p.locator('#returnBar #playerName').isVisible())
  await key('Space');await wait(504);assert.equal(await playing(),'true')
  await key('g');await mode('pilot');await wait(491);await disembark('p')
  await key('p');await mode('pilot')
  if(p.viewportSize().width===1366){
    // The north port must be reachable without first editing the journal
    // or flying to a hidden inspection view.
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.laputa_v2_journal_v1).seen.includes('dock')),false)
    await key('m')
    if(await p.textContent('#mapLayer')==='北港')await p.locator('#mapLayer').click()
    await p.locator('[data-landmark=dock]').click()
    await p.locator('#travelTo').click()
    await mode('walk')
    await p.waitForFunction(()=>document.querySelector('#location').textContent.includes('北港下城'))
    const port=await p.evaluate(()=>new Promise(resolve=>{
      const tick=voyage.tick
      voyage.tick=(...args)=>{
        voyage.tick=tick;tick(...args)
        const w=args[5],ship=sceneOf(w).children.find(o=>o.arrival)
        window.atPort={w,ship}
        resolve([w.dockScale,ship?.arrival.watching,ship?.arrival.dy<0,
          ship?.children.some(m=>m.userData.source==='gangways'&&m.visible),
          document.querySelector('#discovery strong').textContent])
      }
    }))
    assert.deepEqual(port,[true,true,true,false,'发现 · 北港泊岸'])
    await press('w')
    await p.waitForFunction(()=>!atPort.ship.arrival.watching,null,{timeout:2500})
    await up('w')
    await p.evaluate(()=>atPort.ship.arrival.advance(132,atPort.w.at))
    await p.waitForFunction(()=>{
      const {ship,w}=atPort
      const people=ship.children.find(o=>o.userData.source==='figures')
      return people.visible&&people.geometry.drawRange.count>0&&
        [-6.53,0,6.53].every(x=>Math.abs(w.nav.probe(x,-34.11,1.26)-1.252)<.001)
    })
    // Fly out over the gangway, then disembark with sideways momentum.
    // Observing a floor ray from shore alone cannot catch an unsafe exit.
    await p.evaluate(()=>{
      const tick=voyage.tick
      voyage.tick=(...args)=>{
         tick(...args)
         const [,,walking,,nav,w]=args
         atPort.nav=nav
         if(!walking)atPort.flying=true
         if(atPort.flying&&walking){atPort.landed=w;voyage.tick=tick}
      }
    })
    await key('g');await mode('pilot')
    await p.waitForFunction(()=>atPort.flying&&atPort.nav.status().pos[1]>1.58)
    await p.waitForFunction(()=>atPort.nav.status().speed<.01)
    await press('w')
    await p.waitForFunction(()=>atPort.nav.status().pos[2]<-33.68)
    await up('w')
    await p.waitForFunction(()=>atPort.nav.status().speed<.01)
    await press('a')
    await p.waitForFunction(()=>atPort.nav.status().pos[0]<-.261)
    await key('g');await up('a');await mode('walk')
    await p.waitForFunction(()=>atPort.landed&&!atPort.landed.leap||atPort.landed?.at.y<1.22)
    const feet=await p.evaluate(()=>{
       const {nav,at,companion}=atPort.landed
       return [at,companion].map(({x,y,z})=>{
          const floor=nav.probe(x,z,y,.016,.038)
          return {x,y,z,floor,surface:nav.surface()}
       })
    })
    for(const f of feet){
       assert.ok(Math.abs(f.y-f.floor)<.015&&f.surface?.startsWith('gangways_'),JSON.stringify(feet))
    }
    assert.equal(await p.evaluate(()=>JSON.parse(localStorage.laputa_v2_journal_v1).seen.includes('dock')),true)
    await key('m');await p.locator('#mapLayer').click()
    await p.locator('[data-landmark=meadow]').click();await p.locator('#travelTo').click()
    await p.waitForFunction(()=>document.querySelector('#location').textContent.includes('上层庭院'))
    await p.waitForFunction(()=>!atPort.ship.children.find(o=>o.userData.source==='figures').visible)
    await p.locator('#return').click()
  }else await key('r')
  await mode('orbit')
}
async function gameHUD(p,phone=false){
  for(const id of ['guide','audio','quality','weather','photo','map','helm','minimap']){
    assert.ok(await p.locator('#'+id).isVisible(),id)
  }
  const walking=await p.evaluate(()=>document.body.classList.contains('walking'))
  assert.equal(await p.locator('#returnBar #playerName').isVisible(),walking)
  const pilot=await p.evaluate(()=>document.body.dataset.camera==='pilot')
  assert.equal(await p.locator('#returnBar #flightPair').isVisible(),pilot)
  if(pilot)assert.match(await p.textContent('#flightPair'),/巴鲁.*希达/)
  assert.equal(await p.textContent('#helm kbd'),pilot?'G 或 P':'G')
  assert.equal(await p.locator('#helm').getAttribute('aria-pressed'),String(pilot))
  for(const [id,key] of [['map','M'],['helm',pilot?'G P':'G'],['swap','C']]){
    assert.equal(await p.locator('#'+id).getAttribute('aria-keyshortcuts'),key)
  }
  const size=await p.locator('#minimap').boundingBox()
  assert.equal(size.width,phone?110:164)
  assert.equal(await p.locator('#guide .touch').isVisible(),phone)
  assert.equal(await p.locator('#guide').getAttribute('aria-expanded'),'false')
}
async function phone(p,mode){
  await gameHUD(p,true)
  assert.equal(await p.textContent('#discovery strong'),'拉普达旅记 · 圆满')
  await p.waitForFunction(()=>document.querySelector('#discovery').dataset.medal==='stones')
  assert.equal(await p.textContent('#discovery strong'),'飞行石共鸣 · 圆满')
  assert.deepEqual(await p.evaluate(()=>JSON.parse(localStorage.getItem('laputa_v2_journal_v1')).milestones),['views','stones'])
  await p.locator('#map').tap()
  await checkTrip(p,'keeper')
  await p.locator('#closeTrip').tap()
  assert.ok(await p.locator('[data-landmark=keeper]:focus[aria-expanded=false]').count())
  assert.equal(await p.textContent('#progressText b'),'✦ 旅记圆满')
  assert.ok(await p.locator('#progressText b').isVisible())
  await p.locator('#closeMap').tap()
  const boxes=[]
  for(const id of ['hud','returnBar','stick','jump','dash','minimap','location']){
    const box=await p.locator('#'+id).boundingBox()
    assert.ok(box&&box.x>=0&&box.y>=0&&box.x+box.width<=390&&box.y+box.height<=844,id)
    for(const b of boxes)assert.ok(box.x>=b.x+b.width||b.x>=box.x+box.width||
       box.y>=b.y+b.height||b.y>=box.y+box.height,id+' overlaps '+b.id)
    boxes.push({...box,id})
  }
  await p.locator('#guide').tap()
  assert.equal(await p.locator('#help .touch').isVisible(),true)
  assert.equal(await p.locator('#help .walkingGuide').isVisible(),false)
  assert.ok(await p.locator('#help').evaluate(el=>el.offsetTop+el.offsetHeight<innerHeight*.4))
  await p.locator('#guideUpdates').tap()
  assert.ok(await p.isVisible('#updates'))
  assert.ok(await p.isHidden('#updatesBoarding'))
  await p.locator('#closeUpdates').tap()
  assert.ok(await p.isHidden('#updates'))
  await p.locator('#close').tap()
  await mode('walk')
  const client=await p.context().newCDPSession(p)
  const drag=(type,touchPoints)=>client.send('Input.dispatchTouchEvent',{type,touchPoints})
  await drag('touchStart',[{x:81,y:388}])
  await drag('touchMove',[{x:225,y:411}])
  await drag('touchEnd',[])
  await drag('touchStart',[{x:136,y:334},{x:218,y:367}])
  await drag('touchMove',[{x:117,y:319},{x:245,y:382}])
  await drag('touchEnd',[])
  await p.locator('#helm').tap()
  await mode('pilot')
  assert.match(await p.textContent('#jump'),/上升/)
  const stick=await p.locator('#stick').boundingBox()
  const x=stick.x+stick.width/2,y=stick.y+stick.height/2
  await drag('touchStart',[{x,y}])
  await drag('touchMove',[{x,y:y-42}])
  assert.ok(await p.locator('#stick.steer').isVisible())
  // Hold the stick through a flight frame and ease it back to neutral.
  await p.waitForFunction(()=>document.getElementById('thumb').style.transform.includes('-'))
  await drag('touchMove',[{x,y}])
  await p.waitForFunction(()=>document.getElementById('thumb').style.transform==='translate(0px, 0px)')
  // Flick past the rim and tap immediately, before a native fling could settle.
  await drag('touchMove',[{x,y:y-84}])
  await drag('touchEnd',[])
  await p.waitForFunction(()=>!document.querySelector('#stick.steer'))
  await p.locator('#helm').tap()
  await mode('walk')
  assert.match(await p.textContent('#jump'),/跳跃/)
  await client.detach()
  await p.locator('#audio').tap()
  assert.equal(await p.locator('#audio').getAttribute('aria-pressed'),'false')
  await mode('walk')
  await gameHUD(p,true)
  const weather=p.locator('#weather')
  for(const label of ['黄昏','星夜','阵雨','雨霁','晴日','流转']){
     await weather.tap()
     assert.equal((await weather.textContent()).trim(),label)
     assert.ok(await weather.locator('use').getAttribute('href'))
  }
}
test('Desktop at native resolution',()=>inspect(fine(1920,1080,1),keyboard))
test('Desktop with display scaling',()=>inspect(fine(1366,768,1.5),keyboard))
test('Portrait viewing, pinch and the original controls',()=>inspect({...fine(390,844,3),isMobile:true,hasTouch:true},phone))

test('A transferred compass uses both grounds and repaints a detached layer locally',async()=>{
  const script=require('esbuild').buildSync({
    stdin:{resolveDir:require('node:path').resolve(__dirname,'..'),contents:`
      import {compass} from './v2/旅人/小图.js'
      import {plan} from './v2/旅人/旅图.js'
      window.grounds=()=>[false,true].map(port=>plan(port,false,512,new OffscreenCanvas(1,1)).transferToImageBitmap())
      window.track=bases=>compass({seen:new Set(),lit:new Set(),nearby:()=>false},()=>{},null,bases)
    `},bundle:true,write:false
  }).outputFiles[0].text
  const browser=await launch()
  try{
    const p=await browser.newPage(fine(720,405,1))
    await p.setContent('<button><canvas id="minimap" style="width:110px"></canvas></button><button id="north"></button><button id="mapZoom"></button>')
    await p.addScriptTag({content:script})
    const result=await p.evaluate(()=>{
      const bases=grounds(),local=track(bases),used=[]
      const ctx=document.querySelector('canvas').getContext('2d')
      const draw=ctx.drawImage
      ctx.drawImage=function(layer,...args){
        used.push([layer instanceof ImageBitmap,layer.width,layer===bases[1]])
        return draw.call(this,layer,...args)
      }
      const camera={matrixWorld:{elements:[0,0,0,0,0,0,0,0,.9,0,.4]},projectionMatrix:{elements:[1.4]}}
      const move=berth=>local({at:{x:2,y:berth?1.262:32,z:8},heading:2.2,nav:{berth}},camera,false,[])
      move(false);move(true)
      bases[0].close()
      move(false)
      bases[1].close()
      return used
    })
    assert.deepEqual(result,[[true,512,false],[true,512,true],[false,512,false]])
  }finally{await browser.close()}
})

test('The atlas paints once on open and still follows locate, resize and zoom',async()=>{
  const {readFileSync}=require('node:fs'),{resolve}=require('node:path')
  const root=resolve(__dirname,'..')
  const read=file=>readFileSync(resolve(root,'v2',file),'utf8')
  const dialog=read('界面.html').match(/<dialog id="atlas"[\s\S]*?<\/dialog>/)[0]
  const script=require('esbuild').buildSync({
    stdin:{resolveDir:root,contents:`
      import {atlas,printCity} from './v2/旅人/旅图.js'
      const book={seen:new Set(['meadow']),lit:new Set()}
      const hero={at:{x:8.949,y:32.043,z:19.62},nav:{berth:false},heading:3.221,distance:0,dockScale:true}
      const chart=atlas(()=>book,()=>{},p=>p.id==='meadow'||p.id==='dock')
      chart.begin(hero)
      window.preparePage=()=>{
         const page=printCity(chart.pageSize())
         chart.accept(page)
         return page.bitmap
      }
      window.openChart=center=>chart.show({hero},'希达','树下草甸',center)
    `},bundle:true,write:false
  }).outputFiles[0].text
  const browser=await launch()
  try{
    const p=await browser.newPage(fine(720,405,1))
    const errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.setContent('<!doctype html><style>'+read('观景.css')+'</style><body class="pages walking">'+dialog)
    await p.addScriptTag({content:script})
    const counts=await p.evaluate(async()=>{
      const el=document.getElementById('chart'),c=el.getContext('2d')
      const draw=c.drawImage
      let passes=0
      c.drawImage=function(...args){passes++;return draw.apply(this,args)}
      const settle=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(done))))
      const rows=[]
      for(const center of [false,true]){
        passes=0
        openChart(center)
        await settle()
        const first=passes,width=el.width
        document.getElementById('sheet').style.width=(el.clientWidth-37)+'px'
        await settle()
        const resized=passes
        document.getElementById('chartPlus').click()
        await settle()
        rows.push([first,resized,passes,el.width<width])
        document.getElementById('closeMap').click()
        await settle()
      }
      for(const stale of [false,true]){
        const bitmap=preparePage()
        if(document.getElementById('atlas').open)throw Error('Preparation stole focus')
        if(stale)document.getElementById('sheet').style.width='100%'
        let used=false
        c.drawImage=function(from,...args){
          used||=from===bitmap
          return draw.call(this,from,...args)
        }
        openChart(false)
        await settle()
        // After a resize discard stale pixels and close the handle on both paths.
        rows.push([used,bitmap.width,el.clientWidth>0])
        document.getElementById('closeMap').click()
        await settle()
      }
      return rows
    })
    assert.deepEqual(errors,[])
    assert.deepEqual(counts,[[1,2,3,true],[1,2,3,true],[true,0,true],[false,0,true]])
    // Chinese word boundaries are ambiguous here. 海里 also means nautical
    // mile, but the ship rises from 云海. Keep the noun on a single line.
    await p.evaluate(()=>{
      document.getElementById('sheet').style.width=''
      openChart(false)
    })
    await p.locator('#mapLayer').click()
    const dock=p.locator('[data-landmark=dock]')
    await dock.focus()
    await p.keyboard.press('Enter')
    const note=p.locator('#tripNote')
    assert.equal(await note.textContent(),'去码头等一艘从云海里升起的战舰。')
    for(const [width,height] of [[720,405],[390,844],[844,390]]){
      await p.setViewportSize({width,height})
      await note.waitFor()
      const lines=await note.evaluate(el=>{
        const text=document.createTreeWalker(el,NodeFilter.SHOW_TEXT)
        const range=document.createRange(),y=[]
        for(let n;n=text.nextNode();){
          for(let i=0;i<n.length;i++)if('云海'.includes(n.data[i])){
            range.setStart(n,i)
            range.setEnd(n,i+1)
            y.push(range.getBoundingClientRect().top)
          }
        }
        return y
      })
      assert.equal(lines.length,2)
      assert.equal(lines[0],lines[1],'云海 split at '+width+'×'+height)
    }
    assert.deepEqual(errors,[])
  }finally{await browser.close()}
})

test('Mobile recovery controls remain inside the viewport during a stalled launch',async()=>{
  const http=await serve.forTest()
  let browser
  try{
    browser=await launch()
    const p=await browser.newPage({...fine(390,664,3),isMobile:true,hasTouch:true,reducedMotion:'reduce'})
    // Exercise the production cover CSS independently of WebGL and the timer.
    await p.route('**/assets/*.js',route=>route.abort())
    await p.goto('http://127.0.0.1:'+http.address().port+'/')
    await p.evaluate(()=>{
      document.body.classList.add('mobile')
      document.getElementById('step').textContent='场景准备时间较长'
      document.getElementById('number').textContent='97%'
      document.getElementById('slowRetry').hidden=false
    })
    for(const [width,height] of [[390,664],[320,568],[412,839],[740,360],[844,390]]){
      await p.setViewportSize({width,height})
      const box=await p.locator('#slowRetry').boundingBox()
      assert.ok(box&&box.height>=32&&box.x>=0&&box.y>=0&&box.x+box.width<=width&&box.y+box.height<=height,
        JSON.stringify({width,height,box}))
    }
  }finally{
    if(browser)await browser.close()
    http.closeAllConnections()
    http.close()
  }
})

test('An early WebGL failure stops the builders and leaves a working retry button',async()=>{
  const http=await serve.forTest()
  let browser
  try{
    browser=await launch()
    const p=await browser.newPage(),errors=[]
    p.on('pageerror',e=>errors.push(e.message))
    await p.addInitScript(()=>{
      const context=HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:context.call(this,type,...args)
      }
      window.builders={started:0,active:0}
      window.Worker=class extends Worker{
        constructor(...args){super(...args);builders.started++;builders.active++}
        terminate(){builders.active--;super.terminate()}
      }
    })
    await p.goto('http://127.0.0.1:'+http.address().port+'/#updates')
    await p.locator('#updates[open]').waitFor()
    await p.locator('#failure').waitFor()
    assert.match(await p.textContent('#failure'),/WebGL 2/)
    assert.equal(await p.locator('#retry').isEnabled(),true)
    assert.equal(await p.locator('#go').isHidden(),true)
    assert.match(await p.innerText('#updatesStep'),/加载未完成/)
    assert.ok(await p.isHidden('#updatesGo'))
    await p.mouse.click(3,3)
    assert.ok(await p.isHidden('#updates')&&await p.isVisible('#retry'))
    assert.ok(await p.evaluate(()=>builders.started>0&&builders.active===0))
    assert.deepEqual(errors,[])
  }finally{
    if(browser)await browser.close()
    http.closeAllConnections()
    http.close()
  }
})
