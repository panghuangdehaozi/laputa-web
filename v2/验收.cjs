const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const {chrome,scenes,pageURL}=require('./出图.cjs')
const {get,nodeFile,src,out}=require('./构建.cjs')
const sharp=get('sharp')
const {views,order}=nodeFile('机位.js')
const file=out('拉普达_V2_整城外观.glb')
const proof=process.env.LAPUTA_TEST_OUT
function pageGuard(page,issues){
 page.on('pageerror',e=>issues.push(e.message))
 page.on('console',m=>{if(m.type()==='error')issues.push(m.text().slice(0,270))})
 page.on('request',r=>{if(/^https?:/.test(r.url()))issues.push('Network access '+r.url().slice(0,117))})
}
async function files(){
 const html=fs.readFileSync(out('00_拉普达外观.html'),'utf8')
 assert(!html.includes('/*ENTRY*/')&&!html.includes('/*STYLE*/'))
 assert.equal(order.length,62);assert.equal(new Set(order).size,62)
 assert.equal(scenes.length,64)
 const pixels=await Promise.all(scenes.map(async v=>{
   const img=sharp(out(v.file))
   const {width,height}=await img.metadata()
   assert(width===3840&&height===2160,v.title)
   const buf=await img.resize(40,23).removeAlpha().raw().toBuffer()
   assert(Math.max(...buf)-Math.min(...buf)>46,v.title)
   return buf.toString('base64')
 }))
 assert.equal(new Set(pixels).size,scenes.length)
 for(const name of ['环城八景','城与云','花园与港口','旧街与水道','庭院拾景','升降台与街巷','泉池与断桥']){
   const info=await sharp(out('预览_'+name+'.jpg')).metadata()
   assert(info.width>3000&&info.height>1000,name)
   assert(await require('./画页检查.cjs')(sharp,out('预览_'+name+'.jpg')),'Unpainted sheet '+name)
 }
 console.log('64 distinct 4K stills, 7 overview sheets, 62 camera IDs')
}
async function binary(browser,issues){
 const bytes=new Uint8Array(fs.readFileSync(file))
 const {info,issues:result}=await require('./工具/gltf-validator').validateBytes(bytes,{maxIssues:512})
 assert.equal(result.numErrors,0,'glTF errors');assert.equal(result.numWarnings,0,'glTF warnings')
 const doc=await browser.newPage()
 pageGuard(doc,issues)
 await doc.setContent('<input type=file><canvas id=test></canvas>')
 await doc.setInputFiles('input',file)
 const js=get('esbuild').buildSync({entryPoints:[src('导入检查.js')],nodePaths:[src('node_modules'),src('../../.studio/node_modules')],write:false,bundle:true,format:'iife',platform:'browser'}).outputFiles[0].text
 await doc.addScriptTag({content:js})
 const v=await doc.evaluate(()=>importGLB())
 assert.equal(v.err,0,'WebGL errors');assert.equal(v.faces,info.totalTriangleCount)
 assert.equal(v.towerCount,22);assert(v.pivotsOK)
 assert.equal(v.entries.length,16);assert.equal(new Set(v.entries.map(e=>e.id)).size,16)
 console.log('Wall / island with vegetation / full volume with falling water (m)',v.wall,v.size,v.all)
 assert(Math.abs(v.wall[0]-1000)<12&&Math.abs(v.wall[2]-1000)<12)
 assert(v.all[2]>v.size[2]&&v.all[2]<1040&&v.rock[0]<1020)
 assert(v.outfall[1]>575&&v.outfall[1]<580)
 // Verify the wall and the projecting trees independently, including the
 // tree which overhangs the broken parapet by just under 50 metres.
 assert(v.lip>545&&v.lip<553&&v.stem< -501&&v.stem> -521)
 assert(Math.abs(v.all[0]-v.size[0])<.01&&v.size[0]<1074)
 assert(Math.abs(v.rock[0]-1000)<20&&Math.abs(v.size[2]-1000)<20&&Math.abs(v.height-917)<15)
 const buf=Buffer.from(bytes.buffer,bytes.byteOffset,bytes.byteLength)
 const gltf=JSON.parse(buf.toString('utf8',20,20+buf.readUInt32LE(12)))
 assert(gltf.images.length>=10&&gltf.images.every(t=>t.bufferView!=null))
 assert.equal(v.textures,gltf.textures.length)
 assert(!v.names.includes('people')&&!v.names.includes('hull'))
 assert(v.entries.every(e=>e.id.startsWith('Entry_')&&e.at.every(Number.isFinite)&&e.w>0))
 if(proof)fs.writeFileSync(path.join(proof,'import.jpg'),Buffer.from(v.image,'base64'))
 await doc.close()
 console.log('Independent GLB import',v.faces,'triangles',v.meshes,'meshes',v.names.length,'materials',v.textures,'textures',v.entries.length,'entries. Validator 0 errors, 0 warnings.')
 return v.faces
}
module.exports={binary,files,pageGuard}

async function cameras(browser,issues,count){
 const p=await browser.newPage()
 pageGuard(p,issues)
 await p.goto(pageURL+'?capture=1')
 await p.waitForFunction(()=>window.study||window.failed,undefined,{timeout:60000})
 const summary=await p.evaluate(()=>({error:window.failed,count:window.study?.info.reduce((a,b)=>a+b.faces,0)}))
 assert(!summary.error,summary.error)
 assert.equal(summary.count,count)
 async function sample(buf){
   return await sharp(buf).resize(45,25,{fit:'fill'}).raw().toBuffer()
 }
 let maxDifference=0
 for(let view of scenes){
    const bytes=await p.evaluate(({i,dusk})=>study.render(i,1056,{height:594,dusk}),view)
    const a=await sample(Buffer.from(bytes,'base64')),b=await sample(out(view.file))
    let sum=0
    for(let j=0;j<a.length;j++)sum+=Math.abs(a[j]-b[j])
    const diff=sum/a.length
    if(diff>11)throw Error('Mismatch '+view.file+' '+diff.toFixed(3))
    maxDifference=Math.max(maxDifference,diff)
 }
 const e=await p.evaluate(()=>document.querySelector('canvas').getContext('webgl2').getError())
 assert.equal(e,0)
 await p.close()
 console.log('64 stills vs live cameras. Maximum mean channel difference',maxDifference.toFixed(2))
}
async function album(browser,issues){
 const p=await browser.newPage({viewport:{width:1296,height:800}})
 pageGuard(p,issues)
 await p.goto(pathToFileURL(out('00_外观图录.html')).href)
 assert.equal(await p.locator('.card').count(),64)
 await p.locator('.card').first().click()
 for(const view of scenes){
    const v=await p.evaluate(async()=>{
       const img=document.querySelector('#big')
       await img.decode()
       const href=new URL(document.querySelector('#enter').href)
       return {width:img.naturalWidth,src:img.getAttribute('src'),i:+href.searchParams.get('view'),sun:href.searchParams.get('light')==='dusk'}
    })
    assert.equal(v.width,3840);assert.equal(v.src,view.file)
    assert.equal(v.i,view.i);assert.equal(v.sun,view.dusk)
    const walk=new URL(await p.locator('#onFoot').evaluate(a=>a.href))
    assert.equal(walk.searchParams.get('view'),String(view.i))
    assert.equal(walk.searchParams.get('light')==='dusk',view.dusk)
    assert.equal(walk.searchParams.get('walk'),'1')
    await p.keyboard.press('ArrowRight')
 }
 await p.keyboard.press('Escape')
 assert.equal(await p.locator('dialog[open]').count(),0)
 await p.close()
 console.log('Album: all originals decode, links match camera and light')
}
// Ordinary desktop and touch entry open on the meadow, just like Pages.
// Orbit and album navigation are explicit choices after entry.
async function entry(browser,issues,mobile){
 const viewport=mobile?{width:390,height:844}:{width:1920,height:1080}
 const p=await browser.newPage({viewport,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile})
 p.setDefaultTimeout(90000)
 pageGuard(p,issues)
 await p.context().setOffline(true)
 const mode=x=>p.waitForFunction(want=>document.body.dataset.camera===want,x,{timeout:30000})
 const key=k=>p.keyboard.press(k)
 const snap=async name=>{
    if(!proof)return
    const el=name==='ready'?'#go':name==='guide'?'#help':null
    if(el)await p.locator(el).evaluate(node=>Promise.all(node.getAnimations().map(anim=>anim.finished)))
    await p.screenshot({type:'jpeg',quality:96,path:path.join(proof,(mobile?'phone-':'home-')+name+'.jpg')})
 }
 await p.goto(pageURL)
 await p.waitForFunction(()=>!document.getElementById('go').hidden||!document.getElementById('failure').hidden)
 assert(await p.locator('#failure').isHidden())
 assert.equal(await p.getAttribute('[role=progressbar]','aria-valuenow'),'100')
 assert(await p.evaluate(()=>document.getElementById('art').naturalWidth>600))
 await snap('ready')
 await p.locator('#go').click()
 await mode('walk')
 await p.waitForFunction(()=>!document.body.classList.contains('boot')&&!document.getElementById('hud').hidden)
 await p.waitForFunction(()=>document.getElementById('minimap').getContext('2d').getImageData(0,0,110,110).data.some(x=>x))
 const controls=async(game=true)=>{
    const ids=['guide','audio','quality','weather','photo']
    if(game)ids.push('map','helm','minimap')
    for(const id of ids){
       const box=await p.locator('#'+id).boundingBox()
       assert(box&&box.x>=0&&box.y>=0&&box.x+box.width<=viewport.width+1&&box.y+box.height<=viewport.height+1,id+' outside viewport')
    }
    const a=await p.locator('#guide').boundingBox(),b=await p.locator('#audio').boundingBox()
    assert(a.x+a.width<=b.x&&Math.abs(a.y-b.y)<1,'Guide and sound overlap')
    assert.equal(await p.locator('#guide .touch').isVisible(),mobile)
    assert.equal(await p.locator('#guide').getAttribute('aria-expanded'),'false')
    if(game)assert.equal((await p.locator('#minimap').boundingBox()).width,mobile?110:164)
 }
 const dimensions=()=>p.locator('#model').evaluate(c=>[c.width,c.height])
 const size=await dimensions()
 assert(size[0]>=viewport.width&&size[1]>=viewport.height)
 await controls()
 await p.waitForTimeout(475)
 await snap('walk')
 if(!mobile){
    await key('p');await mode('orbit')
    await controls(false);await p.waitForTimeout(420);await snap('orbit')
    await key('g');await mode('pilot');await controls()
    await p.waitForTimeout(457);await snap('pilot')
    await key('p');await mode('walk')
    await p.waitForTimeout(407);await snap('leap')
    await p.waitForFunction(()=>!document.getElementById('helm').hidden)
    await controls()
    await key('h');await p.locator('#help .walkingGuide').waitFor()
    await snap('guide')
    await key('h');await key('c')
    await p.waitForFunction(()=>document.getElementById('playerName').textContent==='巴鲁')
    await key('p');await mode('pilot')
    await key('g');await mode('walk')
    await key('r');await mode('walk')
    await p.locator('#return').click();await mode('orbit')
    await p.keyboard.down('w');await mode('free');await p.keyboard.up('w')
    await key('r');await mode('orbit')
 }else{
    await p.locator('#guide').tap()
    await p.locator('#help .touch').waitFor()
    await snap('guide')
    await p.locator('#close').tap()
    await p.locator('#helm').tap();await mode('pilot')
    await p.waitForTimeout(380);await snap('pilot')
    await p.locator('#helm').tap();await mode('walk')
    await p.locator('#return').tap();await mode('orbit')
    await p.waitForTimeout(430);await snap('orbit')
 }
 await controls(false)
 // Only a deliberate adaptive-resolution setting can resize this buffer.
 if(await p.locator('#drs').getAttribute('aria-checked')!=='true')assert.deepEqual(await dimensions(),size)
 assert.deepEqual(await p.locator('#model').evaluate(c=>{const gl=c.getContext('webgl2');return [gl.getError(),gl.isContextLost()]}),[0,false])
 await p.close()
 console.log('Offline start, meadow, flight, orbit and HUD OK',size)
}

async function screen(browser,issues,dim,mobile){
 const config={viewport:dim,deviceScaleFactor:1,isMobile:mobile,hasTouch:mobile}
 const p=await browser.newPage(config)
 p.setDefaultTimeout(45000)
 pageGuard(p,issues)
 await p.context().setOffline(true)
 const tap=async id=>{if(mobile)await p.locator('#'+id).tap();else await p.locator('#'+id).click()}
 const label=async()=>p.locator('#caption').textContent()
 const pageSample=async id=>{
    if(!proof)return
    await p.waitForTimeout(410)
    await p.screenshot({type:'jpeg',quality:96,path:path.join(proof,'D'+id+'.jpg')})
 }
 await p.goto(pageURL+'?inspect=1')
 await p.waitForFunction(()=>!document.body.classList.contains('boot'))
 assert.equal(await p.locator('#warn').isVisible(),false)
 assert.equal(await label(),views[9].title)
 assert.equal(await p.locator('.plates img').count(),64)
 assert(await p.evaluate(async()=>{
    const imgs=[...document.querySelectorAll('.plates img')]
    await Promise.all(imgs.map(i=>i.decode()))
    return imgs.every(i=>i.src.startsWith('data:')&&i.naturalWidth>=360)
 }))
 const testBounds=async()=>p.evaluate(()=>{
    const selectors=['#home','#photo','#help','#hide','#layers','#prev','#next','#book','#plain','#sun','#dusk']
    const boxes=selectors.map(k=>[k,document.querySelector(k).getBoundingClientRect()]).filter(([,r])=>r.width&&r.height)
    const failures=[]
    for(const [id,a] of boxes){
       if(a.left<-.1||a.top<-.1||a.right>innerWidth+.1||a.bottom>innerHeight+.1)failures.push(id)
       for(const [other,b] of boxes)if(id<other&&a.left<b.right-.5&&a.right>b.left+.5&&a.top<b.bottom-.5&&a.bottom>b.top+.5)failures.push([id,other])
    }
    return failures
 })
 assert.deepEqual(await testBounds(),[])
 await pageSample(mobile?5:2)
 await tap('next');assert.equal(await label(),views[16].title)
 await tap('prev');assert.equal(await label(),views[9].title)
 await tap('dusk');assert.equal(await p.getAttribute('#dusk','aria-pressed'),'true')
 assert.equal(await p.textContent('#viewIndex'),'63 / 64')
 assert.equal(await p.textContent('#section'),'黄昏 · 入暮')
 await tap('next')
 assert.equal(await p.textContent('#viewIndex'),'64 / 64')
 assert.equal(await p.textContent('#section'),'黄昏 · 晚照')
 await tap('prev')
 await tap('plain');assert.equal(await p.getAttribute('#plain','aria-pressed'),'true')
 await tap('sun');await tap('layers');await tap('crown')
 assert.equal(await p.getAttribute('#crown','aria-checked'),'false')
 await tap('visit');assert.equal(await label(),views[28].title)
 assert.equal(await p.getAttribute('#scale','aria-checked'),'true')
 if(!mobile)await pageSample(7)
 await tap('ref');assert.equal(await p.getAttribute('#scale','aria-checked'),'false')
 await tap('next');assert.equal(await p.getAttribute('#scale','aria-checked'),'false')
 assert.equal(await label(),'沿岸石台')
 await tap('prev');assert.equal(await p.getAttribute('#scale','aria-checked'),'false')
 await tap('ref');await tap('next');assert.equal(await p.getAttribute('#scale','aria-checked'),'true')
 assert.equal(await label(),views[29].title)
 await tap('book')
 if(!mobile)await pageSample(3)
 const tabs=p.locator('#categories button')
 assert.equal(await tabs.count(),10)
 for(const title of await tabs.allTextContents())assert(title.length>=2&&!title.includes('undefined'))
 await tabs.last().click()
 await p.locator('[data-evening="16"]').click()
 assert.equal(await p.textContent('#viewIndex'),'64 / 64')
 assert.equal(await p.textContent('#section'),'黄昏 · 晚照')
 await tap('book')
 assert.equal(await p.locator('#contents [aria-current=true]').getAttribute('data-serial'),'64')
 await tabs.first().click()
 await p.locator('[data-index="9"]').click()
 assert.equal(await p.textContent('#viewIndex'),'01 / 64')
 assert.equal(await p.getAttribute('#sun','aria-pressed'),'true')
 await tap('book')
 await tabs.nth(8).click()
 assert(await p.locator('[data-index="61"]').isVisible())
 await tabs.nth(2).click()
 await p.locator('[data-index="22"]').click()
 assert.equal(await label(),views[22].title)
 if(mobile)await pageSample(6)
 await tap('help');assert.equal(await p.isVisible('#guide'),true)
 await tap('closeGuide');await tap('home')
 if(mobile){
    const cd=await p.context().newCDPSession(p)
    const move=(type,d=0)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:type==='touchEnd'?[]:[{id:1,x:138-d,y:335-d},{id:2,x:233+d,y:434+d}]})
    await move('touchStart');await move('touchMove',32);await move('touchEnd')
    assert.equal(await p.textContent('#section'),'自由视角')
    await tap('home')
    for(let [width,height] of [[320,633],[360,798],[430,932],[768,1024],[844,390]]){
       await p.setViewportSize({width,height})
       const b=await testBounds();assert.deepEqual(b,[],width+' x '+height+JSON.stringify(b))
    }
 }else{
    await p.mouse.move(580,384);await p.mouse.down()
    await p.mouse.move(858,406,{steps:5});await p.mouse.up()
    await p.mouse.wheel(0,-202)
    assert.equal(await p.textContent('#section'),'自由视角')
    await p.keyboard.press('0')
    assert.equal(await p.textContent('#section'),'云上海岛')
    await tap('hide')
    assert(await p.evaluate(()=>document.body.classList.contains('hidden')))
    await p.mouse.click(312,319)
    assert(!await p.evaluate(()=>document.body.classList.contains('hidden')))
    const [shot]=await Promise.all([p.waitForEvent('download'),tap('photo')])
    const png=await sharp(await shot.path()).metadata()
    assert(png.width>=3000&&png.height>1500)
    await shot.delete()
    await p.goto(pageURL+'?view=3&light=dusk')
    await p.waitForFunction(()=>!document.body.classList.contains('boot'))
    assert.equal(await label(),views[3].title)
    await pageSample(4)
    assert.equal(await p.getAttribute('#dusk','aria-pressed'),'true')
 }
 await p.waitForTimeout(470)
 const state=await p.evaluate(()=>[window.failed,document.querySelector('#warn').hidden,document.querySelector('canvas').getContext('webgl2').getError()])
 assert(!state[0]&&state[1]&&state[2]===0,'Viewer errors '+state.join(','))
 await p.close()
 console.log('Offline viewer OK',mobile?'portrait, tablet, landscape and two-finger zoom':'mouse, wheel, keyboard, screenshot, deep links')
}

async function withoutGL(browser,issues){
 const p=await browser.newPage({viewport:{width:980,height:740}})
 pageGuard(p,issues)
 await p.addInitScript(()=>{
   const original=HTMLCanvasElement.prototype.getContext
   HTMLCanvasElement.prototype.getContext=function(name,...args){
     if(name==='webgl2'||name==='webgl')return null
     return original.call(this,name,...args)
   }
 })
 await p.goto(pageURL,{waitUntil:'load'})
 await p.waitForSelector('#failure',{state:'visible',timeout:20000})
 assert((await p.textContent('#failure')).includes('WebGL'))
 await p.goto(pageURL+'?inspect=1',{waitUntil:'load'})
 await p.waitForSelector('#warn',{state:'visible',timeout:20000})
 const width=await p.evaluate(async()=>{
   const img=document.querySelector('#fallback')
   await img.decode();return img.naturalWidth
 })
 assert.equal(width,3840)
 await p.locator('#next').click()
 assert.equal(await p.textContent('#caption'),views[16].title)
 await p.goto(pageURL+'?view=16&light=dusk',{waitUntil:'load'})
 await p.waitForSelector('#warn',{state:'visible',timeout:20000})
 for(const [key,name] of [['','64_晚照.jpg'],['prev','63_入暮.jpg'],['next','64_晚照.jpg']]){
    if(key)await p.locator('#'+key).click()
    const still=await p.evaluate(async()=>{const o=document.querySelector('#fallback');await o.decode();return [o.getAttribute('src'),o.naturalWidth]})
    assert.deepEqual(still,['01_整城/'+name,3840])
 }
 await p.goto(pageURL+'?view=28',{waitUntil:'load'})
 await p.waitForSelector('#warn',{state:'visible',timeout:20000})
 assert(!await p.isVisible('#ref'))
 assert(!(await p.textContent('#note')).includes('关闭参照'))
 await p.locator('#help').click()
 assert(!(await p.textContent('#modeGuide')).includes('图层'))
 assert.deepEqual(await p.locator('#gestureGuide dt:visible').allTextContents(),['切换视角','操作指南','隐藏界面','音乐','全屏'])
 assert(!(await p.isVisible('#walkGuide'))&&!(await p.isVisible('#flightGuide')))
 await p.keyboard.press('h')
 assert(!(await p.isVisible('#guide')))
 await p.keyboard.press('n')
 await p.waitForFunction(()=>document.querySelector('#notice').textContent.includes('琴'))
 await p.keyboard.press('n')
 await p.keyboard.press('i')
 assert(await p.locator('body').evaluate(node=>node.classList.contains('hidden')))
 await p.locator('#fallback').click({position:{x:266,y:188}})
 assert(!(await p.locator('body').evaluate(node=>node.classList.contains('hidden'))))
 await p.close()
 console.log('No WebGL: stills, help and navigation OK')
}
function passengerCheck(){
 const {comparison,peopleCount}=nodeFile('尺度.js')
 const port=comparison(),mesh=port.children.find(m=>m.userData.source==='figures')
 const p=mesh.geometry.attributes.position.array
 const ink=port.footholds.image.data
 const first=p.slice(),dots=ink.slice()
 let walk=0,wait=0,feeting=0
 assert.equal(peopleCount,216)
 port.tide(.87)
 for(let i=0;i<p.length;i+=3){
    const d=Math.hypot(p[i]-first[i],p[i+1]-first[i+1],p[i+2]-first[i+2])
    if(d>.066)walk++
    else if(d<.012)wait++
    if(Math.abs(p[i+1]-1.252)<.0001||Math.abs(p[i+1]-1.262)<.0001)feeting++
 }
 assert(walk>p.length*.12&&wait>p.length*.108&&feeting>1240)
 assert.notDeepEqual(ink,dots)
 port.tide(0)
 assert.deepEqual(first,p)
 assert.deepEqual(dots,ink)
 // An off-centre view should upload only the groups on its side.
 // Rotate the camera at a frozen time and restore the entire batch.
 const geometry=mesh.geometry,all=geometry.index.array.slice()
 const left={intersectsSphere:s=>s.center.x<-5.71}
 port.tide(.31,null,null,left)
 let n=geometry.drawRange.count
 assert(n>0&&n<all.length)
 for(let i=0;i<n;i+=19)assert(p[3*geometry.index.array[i]]<-5.42)
 port.tide(.31,null,null,{intersectsSphere:()=>false})
 assert.equal(geometry.drawRange.count,0)
 port.tide(0)
 assert.equal(geometry.drawRange.count,all.length)
 assert.deepEqual(all,geometry.index.array)
 assert.deepEqual(first,p)
 assert.deepEqual(dots,ink)
 const {streams,passage,travelled}=nodeFile('登岸.js')
 const queue=streams()
 assert.equal(queue.length,112)
 const pose=queue.map(()=>({})),prev=queue.map(()=>({}))
 let closest=1
 for(let j=0;j<=3880;j++){
    for(let k=0;k<queue.length;k++){
       const a=queue[k],q=pose[k],last=prev[k],t=j/20
       passage(a,travelled(a,t),q)
       if(j>0)assert(Math.hypot(q.x-last.x,q.z-last.z)<.0124)
       if(q.z< -33.19)assert(Math.abs(q.x-Math.round(q.x/6.53)*6.53)<.433)
       for(let i=0;i<k;i++){
          const peer=pose[i]
          let d=(peer.x-q.x)**2+(peer.z-q.z)**2
          closest=Math.min(closest,d)
       }
       last.x=q.x;last.z=q.z
    }
 }
 assert(closest>.117**2)
 console.log('Passengers on both routes: clearance, ground contact, moving shadows and time reset OK')
}
async function run(){
 const b=await chrome(),issues=[]
 try{
   const args=process.argv.slice(2)
   const check=k=>!args.length||args.includes(k)
   if(check('passengers'))passengerCheck()
   if(check('files'))await files()
   if(check('album'))await album(b,issues)
   if(check('home'))await entry(b,issues,false)
   if(check('phone'))await entry(b,issues,true)
   if(check('desktop'))await screen(b,issues,{width:1440,height:837},false)
   if(check('mobile'))await screen(b,issues,{width:390,height:844},true)
   if(check('fallback'))await withoutGL(b,issues)
   if(check('glb')||check('views')){
     const n=await binary(b,issues)
     if(check('views'))await cameras(b,issues,n)
   }
   assert.deepEqual(issues,[],'Runtime errors: '+issues.join(' / ').slice(0,620))
   console.log('No runtime errors or network requests')
 }finally{
   await b.close()
 }
}
if(require.main===module)run().catch(e=>{console.error(e);process.exitCode=1})
