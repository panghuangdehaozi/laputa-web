import {navigation} from './航行/领航.js'
import {fromLift} from './云梯.js'
import {riverAngle} from './旧渡.js'
import {prospect} from './西台.js'
import {overSpan} from './水渠.js'
import {listening} from './旅人/耳畔.js'
import {atlas} from './旅人/旅图.js'
import {motionInput} from './旅人/行走.js'
import {framing} from './取景.js'
import {views,order,sections,evenings} from './机位.js'

const web=typeof PAGES!=='undefined'&&PAGES?window.voyage:null
const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const bright=()=>Math.min(2.2,window.devicePixelRatio||1)
const mobile=()=>window.matchMedia('(pointer:coarse)').matches
const lighting=['sun','dusk','plain']
const icon=(button,key)=>button.querySelector('use').setAttribute('href','#i-'+key)
const stage=$('model')
let model,index=9,state,light='sun',ticket=0
let free=false,softNotice=0,backup=false
let down,hasMoved=false,scalePreference=null
const dockCameras=[12,18,19,27,28,29,45,60]
const evening=Object.fromEntries(evenings.map(v=>[v.i,v.file]))
const gesture=new Map()
const gallery=$('gallery'),guide=$(web?'help':'guide'),panel=$('panel')
const step=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))


let nav=null,fitted=false,shimmer=0,orientTime=0
const inSky=()=>nav&&nav.mode!=='orbit'
function resetMotion(){controls.reset();nav?.reset();gesture.clear()}
function showMode(){
 const pilot=nav?.mode==='pilot'
 const label=pilot?'交回巡航':'接管鼓翼机'
 $('helm').title=label+'  G'
 $('helm').setAttribute('aria-label',label+'，按 G')
 $('helm').setAttribute('aria-pressed',String(pilot))
 document.body.dataset.camera=hiking?'walk':nav?.mode||'orbit'
 if(!inSky()||hiking)return
 $('viewIndex').textContent=pilot?'G':'W A S D'
 $('section').textContent=pilot?'巴鲁 · 希达':'自由视角'
 $('caption').textContent=pilot?'双人鼓翼机':'云上漫游'
 $('note').textContent=pilot?'左键转向　右键环顾　按 G 交回巡航':'Q 下降　E 上升　Shift 加速　R 回到全景'
 stage.setAttribute('aria-label',$('caption').textContent+'。'+$('note').textContent)
 if(!web)document.title=$('caption').textContent+' · 拉普达'
}
function dissolve(){
 if(reduce.matches)return
 const screen=$('dissolve')
 screen.getAnimations().forEach(a=>a.cancel())
 clearTimeout(shimmer)
 screen.width=stage.width;screen.height=stage.height
 screen.getContext('2d').drawImage(stage,0,0)
 screen.hidden=false
 screen.animate([{opacity:1},{opacity:0}],{duration:254,easing:'ease-in-out',fill:'both'})
 shimmer=setTimeout(()=>{screen.hidden=true;screen.width=screen.height=1},430)
}
function takeControl(){
 if(!nav||backup||headingOut)return
 const wasOnFoot=hiking
 if(hiking)leave()
 if(!fitted){notice('鼓翼机正在准备，请稍后再试');return}
 const handingBack=nav.mode==='pilot'&&!wasOnFoot
 if(!handingBack)dissolve()
 resetMotion()
 if(!wasOnFoot||nav.mode!=='pilot')nav.take(reduce.matches)
 layers(false)
 $('hint').classList.remove('active')
 stage.focus({preventScroll:true})
 showMode();winds(true)
 notice(handingBack?'已交回巡航，当前为自由视角':'已接管鼓翼机　·　按 G 交回巡航')
}
function moveInAir(e){
 if(!nav||hiking||headingOut||backup)return false
 const before=nav.mode
 if(!nav.key(e,state,innerWidth,innerHeight))return false
 if(before!==nav.mode){
    layers(false);$('hint').classList.remove('active');showMode()
 }
 if(!running)winds(true)
 return true
}
function shiftInAir(dt){
 if(!nav)return
 nav.advance(dt)
 if(!inSky()&&mobile()&&index===9&&!reduce.matches&&!gesture.size&&elapsed-orientTime>3){
    state.az+=dt*2.69*clamp((elapsed-orientTime-3)*.5,0,1)
 }
}

// Keep the album camera, light, layers and free framing intact while roaming.
let onFoot=false,hiking=false,headingOut=false,boy=false,changeToken=0,party=0,oldWind=false
const identity=b=>b?'巴鲁':'希达'
let framingChanged=false
const controls=motionInput({resume(){if(!running)winds(true)},swap,ride,center:recenter})
const map=atlas()
const ears=listening()
function hush(){
 if(ears.active)ears.pause(!hiking||!running||document.hidden||gallery.open||guide.open||map.dialog.open)
}
function speaker(){
 const active=ears.active
 const action=(active?'关闭':'开启')+'环境声'
 $('listen').title=action+'  B'
 $('listen').setAttribute('aria-label',action)
 $('listen').setAttribute('aria-pressed',String(active))
 icon($('listen'),active?'hear':'mute')
}
let lastPlace='',lastCall=''
function area(){
 const {x,y,z}=model.travel.hero.at,r=Math.hypot(x,z)
 const a=Math.atan2(x,z),deg=a*180/Math.PI
 let name='塔前石径'
 const shuttle=model.travel.hero.ferry
 const [offset,along]=fromLift(x,z)
 const near=along> -2.8&&along<.76&&Math.abs(offset)<.864
 const button=$('ride')
 const bench=model.travel.seat,rest=model.travel.hero.rest
 const active=!!(shuttle.wait||shuttle.ride||rest?.rising)
 const call=bench?(rest?.rising?'起身中':rest?(rest.stage<2?'取消落座':'起身'):'坐下歇歇'):shuttle.wait?'稍等片刻':shuttle.ride?(shuttle.ride<0?'正在下行':'正在上行'):
    model.travel.aboard?(shuttle.height>10?'下到港口':'升至西街'):''
 if(lastCall!==call){
    lastCall=call
    button.hidden=!call
    button.disabled=active
    button.classList.toggle('down',!bench&&(shuttle.ride<0||!shuttle.ride&&shuttle.height>10))
    button.querySelector('path').setAttribute('d',bench?'M3 13h18M6 13v7M18 13v7M5 5h14v5H5zM8 10v3M16 10v3':'m5 12 7-7 7 7M5 18l7-7 7 7')
    button.title=call+'  T'
    $('rideLabel').textContent=call
    button.setAttribute('aria-label',call+(active?'':'，按 T'))
 }
 if(model.travel.hero.leap?.glide>.08)name='云间滑翔'
 else if(bench)name=bench.title
 else if(near)name='西门云梯'
 else if(r>43.5&&deg> -88&&deg< -75)name=y>10?'西街':'西门外廊'
 else if(y<3&&(r>35.87&&r<36.93&&deg> -146&&deg< -78||Math.abs(offset)<.624&&along> -14.38&&along< -3.61))name='引灯道'
 else if(y<6)name=z<-29.4?'北港泊岸':'下城拱廊'
 else if(r>41.1&&y<14.9&&Math.abs(a-riverAngle(r))<.023)name='断桥旧渡'
 else if(y<14.96&&r>42.72&&r<44.08&&deg>=-54.18&&deg< -39.21)name='西南长阶'
 else if(r>43.2&&deg>50.54&&deg<57.41)name='钟楼小院'
 else if(r>42&&deg< -173.19)name='藏图廊'
 else if(r>41.6&&r<45.35&&deg>5.65&&deg<13.68)name='水磨坊'
 else if(y>23.45&&y<24.6&&deg>107.6&&deg<118.51)name='上城钟廊'
 else if(y<24.66&&overSpan({x,y,z},.037))name=z>30?'南水桥':z<0?'双泉桥':'西水桥'
 else if(y<13.16&&r>45.06&&deg>117.86&&deg<119.71)name=r>47.593?'看云台':'星门小巷'
  else if(y<13.16&&r>44.01&&deg> -5.99&&deg<5.91)name='南街风廊'
  else if(y<13.16)name='环城长街'
 else if(y<23.36)name='跨瀑长阶'
 else if(y<24.16)name='水渠回廊'
 else if(y<31.93)name='通天石阶'
 else if(Math.hypot(x-prospect.x,z-prospect.z)<prospect.r)name='观星台'
 else if(r<13.5)name='树下草甸'
 else if(r>29)name='高台远眺'
 else if(Math.hypot(x-17.96,z-10.93)<3.7)name='鼓翼机坪'
 else if(Math.hypot(x-8.47,z-18.06)<2.51)name='园丁的庭院'
 else if(Math.abs(x-20.2)<3.047&&Math.abs(z+14)<4.182)name='照星池'
 else if(x>10.6&&z>10.72||x>16.47&&z<5.26)name='莲池小径'
 else if(x< -13.6)name='西庭垂根'
 else if(z< -2.05)name='林下花园'
 if(name!==lastPlace){$('neighbourhood').textContent=name;lastPlace=name}
}
function inform(){
 const active=identity(boy),next=identity(!boy)
 $('playerName').textContent=active
 $('other').textContent='换成'+next
 $('swap').setAttribute('aria-label','换成'+next+'，按 C 切换')
 stage.setAttribute('aria-label',active+'在拉普达漫游。按 WASD 行走，按住 Shift 奔跑，按空格跳跃，拖动调整视角。')
 if(!web)document.title=active+' · 拉普达漫游'
 area()
}
let arrivalTimer=0
function clearArrival(){
 clearTimeout(arrivalTimer)
 $('arrival').hidden=true
 $('arrival').classList.remove('accept')
 $('memory').width=$('memory').height=1
}
function settingOut(){
 clearArrival()
 const canvas=$('memory')
 canvas.width=stage.width
 canvas.height=stage.height
 try{
    canvas.getContext('2d',{alpha:false}).drawImage(stage,0,0,canvas.width,canvas.height)
 }catch{return}
 $('arrivalName').textContent='与'+identity(boy)+'同行'
 $('arrivalPlace').textContent=views[index].title.split(' · ').at(-1)
 $('arrival').hidden=false
}
async function arrive(run){
 await step()
 if(run!==party||!hiking)return
 $('arrival').classList.add('accept')
 arrivalTimer=setTimeout(clearArrival,685)
}
function readyShoes(){
 if(!model||backup||hiking||headingOut||document.hidden)return
 // Tailoring is off-thread. Avoid speculation on a low-memory device.
 if(typeof Worker!=='undefined')model.travel.prepare(boy,index).catch(()=>{})
}
async function join(){
 if(!model||backup||headingOut||hiking)return
 const run=++party
 headingOut=true;nav?.reset()
 if(web)$('notice').style.opacity=0
 $('hint').classList.remove('active')
 const ready=model.travel.ready(boy,index)
 if(ready||web)dissolve()
 else settingOut()
 $('walk').disabled=true
 $('walk').querySelector('span').textContent='准备中…'
 layers(false)
 if(!ready)await step()
 if(party!==run)return
 try{
    const camera=inSky()?nav.status():null
    const actor=await model.travel.enter(boy,index,elapsed,null,state.scaleStudy,camera)
    if(run!==party||backup||!actor)return
    headingOut=false;hiking=true;showMode()
    $('wandering').hidden=false
    document.body.classList.add('walking')
    toggleClean(false)
    controls.activate(true)
    stage.focus({preventScroll:true})
    gesture.clear()
    oldWind=running
    map.begin(actor);inform();winds(true)
    if(!ready&&!web)arrive(run)
    // The second passenger can be tailored while the first is exploring.
    const travel=model.travel
    setTimeout(()=>{if(run===party&&!backup)travel.load(!actor.boy).catch(()=>{})},940)
 }catch(e){
    if(run!==party)return
    console.error(e)
    leave()
    notice('没能找到落脚点，换一个景点再试')
 }
}
function leave(){
 if(!hiking&&!headingOut)return
 party++;changeToken++;clearArrival()
 $('walk').disabled=false
 $('walk').querySelector('span').textContent='入城漫游'
 $('swap').disabled=false
 headingOut=false
 map.finish();model?.travel.exit();ears.close();speaker()
 if(!hiking)return
 hiking=false;framingChanged=false
 $('wandering').hidden=true
 controls.activate(false)
 document.body.classList.remove('walking')
 gesture.clear()
 if(!backup){update();winds(oldWind);request()}
}
async function swap(){
 if(!hiking||$('swap').disabled||backup)return
 const id=++changeToken
 $('swap').disabled=true
 try{
    const target=await model.travel.load(!boy)
    if(!hiking||id!==changeToken)return
    boy=!boy;model.travel.change(target)
    inform()
    if(!running)request()
 }catch{notice('暂时无法换人，请稍后重试')}
 finally{if(id===changeToken)$('swap').disabled=false}
}
async function ride(){
 if(!hiking||backup||model.travel.hero.ferry.ride)return
 if(!model.travel.aboard&&!model.travel.seat){
    const {greeting,at}=model.travel.hero
    if(greeting?.weight>.163||at.y>31.89&&Math.hypot(at.x-8.468,at.z-18.058)<.991)
       notice('面向园丁停下脚步，就会和他打招呼')
    else notice('走近长椅或登上西门云梯，再按 T')
    return
 }
 const run=party
 if(!running)winds(true)
 try{
    await model.travel.ride(!reduce.matches)
    if(run!==party||!hiking)return
    area()
    stage.focus({preventScroll:true})
 }catch{if(run===party)notice('云梯暂时无法出发，请稍后重试')}
}
function recenter(){
 if(!hiking){select(index);return}
 model.travel.center()
 if(!running){framingChanged=true;request()}
}
function orbitWhileWalking(dx,dy){
 const v=Math.min(.0083,3.72/Math.min(innerWidth,innerHeight))
 model.travel.orbit(-dx*v,dy*v)
 if(!running){framingChanged=true;request()}
}

function webGuide(show){
 const open=show??guide.hidden
 guide.hidden=!open
 $('guide').setAttribute('aria-expanded',String(open))
 if(open){
    resetMotion()
    guide.scrollTop=0
    $('notice').style.opacity=0
 }
}
function help(){
 if(web)webGuide()
 else $('help').click()
}
function notice(label,delay=2200){
 if(web&&!guide.hidden)return
 const o=$('notice')
 o.textContent=label;o.hidden=false
 clearTimeout(softNotice)
 if(web){
    o.style.opacity=1
    softNotice=setTimeout(()=>o.style.opacity=0,delay)
 }else softNotice=setTimeout(()=>o.hidden=true,delay)
}
function layers(on){
 panel.hidden=!on
 $('layers').setAttribute('aria-expanded',String(on))
}
function toggleClean(next){
 document.body.classList.toggle('hidden',next)
 if(web)$('hud').inert=next
 else document.querySelector('.hud').inert=next
 layers(false)
 if(next)notice('轻点画面或按 I 恢复界面',1600)
 else $('notice').hidden=true
}
function isClean(){return document.body.classList.contains('hidden')}

const reduce=matchMedia('(prefers-reduced-motion: reduce)')
let dt=0
let running=(!mobile()||!!web)&&!reduce.matches,elapsed=0,then=0,raf=0
function signal(){
 const button=$('wind')
 const title=hiking?(running?'暂停漫游':'继续漫游'):(running?'暂停风与水':'播放风与水')
 button.title=title
 button.setAttribute('aria-label',title)
 button.setAttribute('aria-pressed',String(running))
 icon(button,running?'pause':'play')
}
function tick(now){
 raf=0
 if(backup||!running||!model||document.hidden||web&&document.body.classList.contains('boot'))return
 if(!headingOut&&!ticket&&!gallery.open&&!guide.open&&!map.dialog.open&&!$('photo').disabled){
    const step=then?now-then:0
    if(!then||step>0){
       dt=Math.min(hiking?.125:.072,step*.001)
       elapsed+=dt
       if(!hiking)shiftInAir(dt)
       if(hiking){controls.poll(model.travel,dt,web&&!guide.hidden);ears.advance(model.travel);map.record(model.travel.hero);area()}
       then=now
       draw(dt,null)
       if(web)web.tick(dt,elapsed,hiking,model.camera,nav)
    }
 }else then=0
 if(!backup&&running)raf=requestAnimationFrame(tick)
}
function winds(enable){
 if(backup)return
 running=enable
 hush();signal()
 then=0
 if(raf)cancelAnimationFrame(raf)
 raf=0
 if(running&&model&&!document.hidden)raf=requestAnimationFrame(tick)
 else request()
}
function draw(dTime=0,size=null){
 if(!model||backup||!state)return
 const W=Math.max(2,innerWidth),H=Math.max(2,innerHeight)
 // Movement changes the camera, never the backing store or shader quality.
 // Budget in physical pixels, so a wide window keeps its horizontal detail.
 const ratio=size||Math.min(bright(),Math.sqrt((mobile()?1843200:3840000)/(W*H)))
 const w=Math.max(2,Math.round(W*ratio)),h=Math.max(2,Math.round(H*ratio))
 try{
   if(hiking){
     const view=model.travel.frame(dTime,state.sun??47,light==='dusk',framingChanged)
     framingChanged=false
     model.draw({...view,live:!size,time:view.traveller.clock,plain:light==='plain'},w,h,false)
   }else{
     const view=nav&&(fitted||inSky())?nav.frame(state,w,h):state
     model.draw({...view,time:elapsed,live:running&&!size},w,h,false)
   }
 }catch(e){
   console.error(e)
   failover()
 }
}
function request(){
 if(!model||backup||ticket)return
 // During navigation the normal frame loop draws the latest camera pose.
 // A second pending frame would starve input and freeze the water on drag.
 if(running&&raf&&!headingOut&&!gallery.open&&!guide.open&&!map.dialog.open)return
 ticket=requestAnimationFrame(()=>{ticket=0;draw()})
}
function fill(number,text){
 if(web){web.progress(54+45*number/100,text);return}
 $('percent').textContent=Math.round(number)+'%'
 $('step').textContent=text
 $('line').style.width=number+'%'
}
function fallbackImage(){
 const img=$('fallback')
 const sunset=light==='dusk'&&evening[index]
 const key=sunset?'dusk'+index:index
 img.onerror=()=>{img.onerror=null;if(BOOK[key])img.src=BOOK[key]}
 img.alt=(sunset?'黄昏 · ':'')+views[index].title
 img.src=sunset||views[index].file
}
function failover(){
 if(backup)return
 backup=true;leave();nav=null
 if(web){cancelAnimationFrame(raf);web.fail('三维画面未能启动，请检查浏览器的 WebGL 2 和硬件加速。');return}
 $('helm').hidden=true;$('flightGuide').hidden=true
 $('walk').hidden=true;$('walkGuide').hidden=true
 cancelAnimationFrame(raf);raf=0
 stage.hidden=true
 $('fallback').hidden=false
 state={...views[index]}
 free=false
 fallbackImage()
 update()
 $('warn').hidden=false
 const help=$('gestureGuide')
 for(let i=0;i<10;i++)help.children[i].hidden=true
 $('modeGuide').textContent='当前显示本地定帧。点城徽回到整城，或在视角图录中选择其他画面。'
 $('fallback').onclick=()=>{if(isClean())toggleClean(false)}
 for(let a of ['rail','photo','ref','wind'])$(a).hidden=true
 document.querySelector('.switch').hidden=true
 $('hint').hidden=true
 layers(false)
 document.body.classList.remove('boot')
}
function update(){
 const v=views[index]
 const f=stage,showScale=state.scaleStudy
 const angles=free?'方位 '+Math.round(((state.az%360)+360)%360)+'° · 俯仰 '+Math.round(state.el)+'°':''
 document.body.classList.toggle('quay-level',index===29||index===37)
 $('caption').textContent=!showScale&&v.scaleStudy?({27:'泊位入口',28:'空港仰视',29:'沿岸石台'}[index]||v.title):v.title
 const sunset=light==='dusk'&&evenings.find(o=>o.i===index)
 $('viewIndex').textContent=(sunset?sunset.serial:v.serial)+' / '+(order.length+evenings.length)
 $('section').textContent=free?'自由视角':sunset?'黄昏 · '+sunset.title:sections[v.part][0]
 $('note').textContent=free?angles:showScale===!!v.scaleStudy&&state.hideCrown===!!v.hideCrown?v.note:
   state.hideCrown?'暂时移开树冠与高枝，俯看庭院。':showScale?(state.shipY?'此处显示升入前的舰体参照。':'舰长按 312 米推演。尺标人群共 216 人。'):v.scaleStudy?'空港状态，舰体和临时栈桥已隐藏。':'树冠与高枝已恢复。'
 if(backup)$('note').textContent=({28:'泊位开口按 345 × 105 米预留，参照舰长 312 米。',22:'睡莲与白塔的倒影相映。',11:'移开树冠与高枝后的石路、双池和白塔。'})[index]||v.note
 f.setAttribute('aria-label',$('caption').textContent+'。'+$('note').textContent)
 if(!web)document.title=$('caption').textContent+' · 拉普达'
 $('ref').hidden=backup||(index!==11&&!dockCameras.includes(index)&&!state.scaleStudy&&!state.hideCrown)
 const tree=index===11||(state.hideCrown&&!dockCameras.includes(index))
 $('ref').dataset.control=tree?'crown':'scale'
 $('ref').textContent=tree?(state.hideCrown?'显示树冠':'移开树冠'):showScale?'隐藏参照':'显示舰体'
 $('ref').setAttribute('aria-pressed',String(tree?state.hideCrown:showScale))
 $('crown').setAttribute('aria-checked',String(!state.hideCrown))
 $('scale').setAttribute('aria-checked',String(showScale))
 for(const id of lighting)$(id).setAttribute('aria-pressed',String(light===id))
 for(const b of $('contents').querySelectorAll('button[data-index]'))b.setAttribute('aria-current',String(+b.dataset.index===index))
 document.body.classList.toggle('flat',state.plain)
 showMode()
}
function select(i,restore=false){
 leave();nav?.panorama();orientTime=elapsed
 $('notice').hidden=true
 free=false;layers(false)
 if(views[i])index=i
 const scene=views[index]
 const previous=state
 state={...scene,dusk:light==='dusk',plain:light==='plain'}
 if(!backup){
    // Respect a manual layer choice throughout a sequence of dock views.
    if(dockCameras.includes(index)&&scalePreference!==null)state.scaleStudy=scalePreference
    if(previous&&previous.i===index&&!restore){
      state.hideCrown=previous.hideCrown
      if(!dockCameras.includes(index))state.scaleStudy=previous.scaleStudy
    }
 }else fallbackImage()
 if(!web&&!restore&&location.protocol!=='file:'){
   const url=new URL(location.href);url.searchParams.set('view',index)
   try{history.replaceState(null,'',url)}catch{}
 }
 update()
 request()
}
function advance(n){
 select(order[(order.indexOf(index)+order.length+n)%order.length])
}
function toggle(id){
 if(backup)return
 if(id==='scale'){
   state.scaleStudy=!state.scaleStudy
   scalePreference=state.scaleStudy
   if(state.scaleStudy&&![10,12,17,18,19,27,28,29].includes(index))notice('舰体位于城北下方，可在图层里选择「前往泊位」')
 }
 else state.hideCrown=!state.hideCrown
 update();request()
}
function changeLight(id){
 light=id;state.dusk=id==='dusk';state.plain=id==='plain';update();if(hiking)inform();request()
}
function setZoom(f,x=innerWidth/2,y=innerHeight/2){
 const ref=state.distance
 const width=Math.max(2,innerWidth),height=Math.max(2,innerHeight)
 const old=state.span
 state.span=clamp(old*f,ref?ref*.19:1.48,ref?ref*2.16:202)
 if(!ref){
   const factor=(old-state.span)*framing(state,width,height)/Math.min(width,height)
   state.moveX+=factor*(x-width/2)
   state.moveY-=factor*(y-height/2)
 }
}
function adjust(){
 free=true
 state.moveX=clamp(state.moveX,-81,81)
 state.moveY=clamp(state.moveY,-81,81)
 $('hint').classList.remove('active')
 $('section').textContent='自由视角'
 $('note').textContent='方位 '+Math.round(((state.az%360)+360)%360)+'° · 俯仰 '+Math.round(state.el)+'°'
 request()
}
function zoomButton(f){
 if(hiking){model.travel.lens(f);if(!running){framingChanged=true;request()};return}
 if(inSky()){nav.wheel(f);if(!running)winds(true);return}
 setZoom(f);adjust()
}
function pan(dx,dy){
 const k=state.span*framing(state,innerWidth,innerHeight)/Math.max(1,Math.min(innerHeight,innerWidth))
 state.moveX-=dx*k
 state.moveY+=dy*k
}
function attachMotion(){
 const separation=()=>{
   if(gesture.size<2)return 1
   const [a,b]=gesture.values()
   return Math.max(2,Math.hypot(a.x-b.x,a.y-b.y))
 }
 stage.oncontextmenu=e=>e.preventDefault()
 stage.addEventListener('pointerdown',e=>{
   if(e.button>2)return
   if(web&&!guide.hidden)webGuide(false)
   layers(false);$('hint').classList.remove('active')
   stage.setPointerCapture(e.pointerId)
   orientTime=elapsed
   if(inSky()&&e.button===0)nav.releaseLook()
   gesture.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey,right:e.button===2})
   if(gesture.size===1){down={x:e.clientX,y:e.clientY};hasMoved=false}
   else hasMoved=true
 })
 stage.addEventListener('pointermove',e=>{
   const a=gesture.get(e.pointerId)
   if(!a)return
   const before=separation(),dx=e.clientX-a.x,dy=e.clientY-a.y
   if(Math.abs(down.x-e.clientX)+Math.abs(down.y-e.clientY)>4)hasMoved=true
   a.x=e.clientX;a.y=e.clientY
   if(!dx&&!dy)return
   if(hiking){
      if(gesture.size===2)zoomButton(before/separation())
      else orbitWhileWalking(dx,dy)
      return
   }
   orientTime=elapsed
   if(inSky()){
      if(gesture.size===2)zoomButton(before/separation())
      else nav.turn(dx,dy,a.right)
      if(!running)winds(true)
      return
   }
   if(gesture.size===2){
     const [p,q]=gesture.values()
     setZoom(before/separation(),(p.x+q.x)/2,(p.y+q.y)/2)
     pan(dx*.5,dy*.5)
   }else if(a.pan)pan(dx,dy)
   else{
     const rate=Math.min(.49,216/Math.min(innerWidth,innerHeight))*clamp(state.span/views[index].span,.17,1.15)
     state.az-=dx*rate;state.el=clamp(state.el+dy*rate,-90,90)
   }
   adjust()
 })
 function release(e){
   if(!gesture.delete(e.pointerId))return
   orientTime=elapsed
   if(!gesture.size){
      if(isClean()&&!hasMoved&&e.type==='pointerup')toggleClean(false)
   }
 }
 for(const key of ['pointerup','pointercancel','lostpointercapture'])stage.addEventListener(key,release)
 stage.addEventListener('dblclick',recenter)
 stage.addEventListener('wheel',e=>{
   if(e.ctrlKey&&e.deltaMode===1)return
   e.preventDefault()
   const factor=Math.exp(clamp(e.deltaY*(e.deltaMode?32:1)*.00105,-.48,.48))
   orientTime=elapsed
   if(hiking||inSky())return zoomButton(factor)
   setZoom(factor,e.clientX,e.clientY)
   adjust()
 },{passive:false})
}
function arrange(){
 const groups=$('contents'),cat=$('categories')
 function mark(i){
   for(const b of cat.children){
      const current=+b.value===i
      if(current&&b.getAttribute('aria-selected')!=='true'){
         const x=b.offsetLeft-cat.offsetLeft
         if(x<cat.scrollLeft+8||x+b.offsetWidth>cat.scrollLeft+cat.clientWidth-8)
             cat.scrollLeft=x-(cat.clientWidth-b.offsetWidth)*.5
      }
      b.setAttribute('aria-selected',String(current))
   }
 }
 function scrollTo(i){
   const block=groups.children[i]
   if(!block)return
   groups.scrollTop=block.offsetTop-groups.offsetTop-12
   mark(i)
 }
 if(!web)for(const [j,[label,ids]] of sections.entries()){
    const button=document.createElement('button')
    button.setAttribute('aria-label',label)
    const short=['云海','环城','巨树','花园','街巷','船坞','比例','云梯','泉池']
    const refresh=()=>{button.textContent=innerWidth<853?(short[j]||label):label}
    refresh()
    window.addEventListener('resize',refresh)
    button.value=j;button.type='button';button.onclick=()=>scrollTo(j)
    cat.appendChild(button)
    const part=document.createElement('section')
    const title=document.createElement('h3');title.textContent=label
    const group=document.createElement('div');group.className='plates'
    for(let i of ids){
       const b=document.createElement('button')
       b.type='button';b.dataset.index=i
       const image=document.createElement('img')
       if(BOOK[i])image.src=BOOK[i]
       image.alt=''
       const nm=document.createElement('span'),num=document.createElement('small')
       const dusk=evenings.find(o=>o.i===i)
       num.textContent=views[i].serial+(dusk?' / '+dusk.serial:'')
       if(dusk)b.title='黄昏视图 '+dusk.serial+' · '+dusk.title
       nm.append(num,views[i].title)
       b.append(image,nm);group.appendChild(b)
       b.onclick=()=>{gallery.close();select(i)}
    }
    part.append(title,group)
    groups.appendChild(part)
 }
 groups.onscroll=()=>{
   const y=groups.scrollTop+groups.offsetTop+48
   let j=0
   for(const el of groups.children)if(el.offsetTop<=y)j++
   const last=groups.scrollTop+groups.clientHeight>=groups.scrollHeight-3
   mark(last?groups.children.length-1:Math.max(0,j-1))
 }
 function outside(d){
   d.addEventListener('click',e=>{
     if(e.target!==d)return
     const p=d.getBoundingClientRect()
     if(e.clientX<p.left||e.clientX>p.right||e.clientY<p.top||e.clientY>p.bottom)d.close()
   })
 }
 outside(map.dialog)
 if(web){
    $('guide').onclick=()=>webGuide()
    $('close').onclick=()=>webGuide(false)
    return
 }
 outside(gallery);outside(guide)
 $('book').onclick=()=>{
   layers(false);resetMotion();gallery.showModal()
   scrollTo(views[index].part)
   requestAnimationFrame(()=>{
     const current=groups.querySelector('[aria-current=true]')
     current?.scrollIntoView({block:'nearest',inline:'nearest'})
     cat.children[views[index].part]?.scrollIntoView({block:'nearest',inline:'nearest'})
   })
 }
 $('closeBook').onclick=()=>gallery.close()
 $('help').onclick=()=>{layers(false);resetMotion();guide.showModal();guide.scrollTop=hiking?$('walkGuide').offsetTop-21:0}
 $('closeGuide').onclick=()=>guide.close()
}
function save(){
 if(backup||!model||$('photo').disabled)return
 $('photo').disabled=true
 const W=innerWidth,H=innerHeight
 const max=model.gl.capabilities.maxTextureSize
 const ratio=Math.min(3840/Math.max(W,H),Math.sqrt(8700000/(W*H)),max/Math.max(W,H))
 const copy=document.createElement('canvas')
 // Use a separate canvas so that the downloaded file contains only the scene.
 try{
   draw(0,ratio)
   copy.width=stage.width;copy.height=stage.height
   copy.getContext('2d').drawImage(stage,0,0)
   const title='拉普达_'+(hiking?identity(boy)+'_'+lastPlace:views[index].title)+'_'+$(light).title+'.png'
   copy.toBlob(file=>{
      if(!file){notice('浏览器无法生成图片');return}
      const a=document.createElement('a'),url=URL.createObjectURL(file)
      a.href=url;a.download=title;a.click()
      setTimeout(()=>URL.revokeObjectURL(url),30000)
      notice('已生成画面　'+copy.width+' × '+copy.height)
   },'image/png')
 }catch(e){notice('保存失败，请尝试缩小窗口后重试')}
 finally{$('photo').disabled=false;request()}
}
let theme
function music(){
 if(web){web.sound.toggle();return}
 if(typeof MUSIC==='undefined'||!MUSIC)return
 if(!theme){
    theme=new Audio(MUSIC)
    theme.volume=.44;theme.loop=true
    document.addEventListener('visibilitychange',()=>{
       if(document.hidden){theme.wasPlaying=!theme.paused;theme.pause()}
       else if(theme.wasPlaying)theme.play().catch(()=>{})
    })
 }
 if(theme.paused)theme.play().then(()=>notice('《伴随着你》 · 钢琴与弦乐改编')).catch(()=>notice('当前浏览器无法播放音乐'))
 else{theme.pause();notice('音乐已关闭')}
}
function keys(){
 $('map').onclick=()=>{
    if(!hiking||backup)return
    controls.reset();map.show(model.travel,identity(boy),lastPlace)
 }
 $('cancelEntry').onclick=leave
 $('helm').onclick=takeControl
 $('walk').onclick=join
 $('walk').onpointerenter=$('walk').onfocus=readyShoes
 $('return').onclick=leave
 $('swap').onclick=swap
 $('ride').onclick=ride
 $('prev').onclick=()=>advance(-1);$('next').onclick=()=>advance(1)
 $('home').onclick=()=>select(9);$('reset').onclick=recenter
 $('plus').onclick=()=>zoomButton(.783);$('minus').onclick=()=>zoomButton(1/.783)
 $('layers').onclick=()=>layers(panel.hidden)
 $('dismiss').onclick=()=>layers(false)
 $('ref').onclick=()=>toggle($('ref').dataset.control)
 $('crown').onclick=()=>toggle('crown')
 $('scale').onclick=()=>toggle('scale')
 $('visit').onclick=()=>{scalePreference=true;select(28)}
 $('hide').onclick=()=>toggleClean(true)
 $('retryModel').onclick=()=>{const url=new URL(location.href);url.searchParams.set('view',index);url.searchParams.set('light',light);if(url.href===location.href)location.reload();else location.replace(url.href)}
 $('photo').onclick=save
 $('listen').onclick=async()=>{
    if(!hiking||backup)return
    const before=ears.active
    try{
       const enabled=await ears.toggle()
       if(!enabled&&!before&&hiking)notice('当前浏览器没有可用的声音输出')
       else if(enabled&&!running)notice('继续漫游后可以听见环境声')
    }catch{notice('当前浏览器没有可用的声音输出')}
    speaker();hush()
 }
 const observeAudio=new MutationObserver(hush)
 for(let d of [gallery,guide,map.dialog])observeAudio.observe(d,{attributes:true,attributeFilter:['open']})
 window.addEventListener('pagehide',()=>{ears.close();speaker()})
 $('wind').onclick=()=>{resetMotion();winds(!running)}
 signal()
 window.addEventListener('blur',resetMotion)
 window.addEventListener('keyup',e=>nav?.up(e))
 document.addEventListener('visibilitychange',()=>{resetMotion();if(!backup)winds(running)})
 reduce.addEventListener('change',e=>{if(e.matches)winds(false)})
 for(let id of lighting)$(id).onclick=()=>changeLight(id)
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=async()=>{
    try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
    catch{notice('浏览器未允许全屏')}
 }
 document.addEventListener('fullscreenchange',()=>{
   const full=!!document.fullscreenElement
   const btn=$('full')
   icon(btn,full?'compact':'full')
   btn.title=full?'退出全屏  F':'进入全屏  F'
   btn.setAttribute('aria-label',btn.title);request()
 })
 window.addEventListener('keydown',e=>{
   if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||document.body.classList.contains('boot'))return
   const k=e.key.toLowerCase()
   if(map.dialog.open)return
    if(web&&!guide.hidden){
      if(k==='h'&&!e.repeat||k==='escape')webGuide(false)
      if(k==='m'&&!e.repeat)music()
      return
    }
    if(gallery.open||guide.open){
      if(k==='v'&&gallery.open&&!e.repeat)gallery.close()
      if(k==='h'&&guide.open&&!e.repeat)guide.close()
      return
    }
   if(k==='escape'){
      if(!panel.hidden)layers(false)
      else if(isClean())toggleClean(false)
      else if(hiking||headingOut)leave()
      return
   }
   if(k==='m'&&!e.repeat)music()
   else if(k==='g'&&!backup&&!e.repeat)takeControl()
   else if(k==='p'&&!backup&&!e.repeat){if(hiking||headingOut)leave();else join()}
   else if(hiking&&k==='l'&&!e.repeat)$('map').click()
   else if(hiking&&k==='b'&&!e.repeat)$('listen').click()
   else if(hiking&&k==='t'){if(!e.repeat)ride()}
   else if(hiking&&controls.down(e)){}
   else if(k==='r'&&!e.repeat)select(9)
   else if(moveInAir(e)){}
   else if(k===' '&&!backup){
      // Space is a jump input. Outside a walk it must never stop the scene.
      if(e.target.closest?.('button')&&e.target!==$('wind')&&e.target.matches(':focus-visible'))return
   }
   else if(!web&&k==='arrowleft')advance(-1)
   else if(!web&&k==='arrowright')advance(1)
   else if(!web&&k==='v')$('book').click()
   else if(k==='h'&&!e.repeat)help()
   else if(k==='i'&&!e.repeat)toggleClean(!isClean())
   else if(k==='f')$('full').click()
   else if(k==='0')recenter()
   else if(k==='home')select(9)
   else if(k==='?'||k==='/')help()
   else if((k==='+'||k==='=')&&!backup)zoomButton(.818)
   else if(k==='-'&&!backup)zoomButton(1/.818)
   else return
   e.preventDefault()
 })
 document.addEventListener('pointerdown',e=>{if(!panel.hidden&&!panel.contains(e.target)&&!$('layers').contains(e.target))layers(false)})
 window.addEventListener('resize',()=>request())
 stage.addEventListener('webglcontextlost',e=>{e.preventDefault();failover()})
}
export function start(p){
 arrange();keys()
 const i=Number(p.get('view'))
 const current=p.has('view')&&views[i]?i:9
 if(lighting.includes(p.get('light')))light=p.get('light')
 onFoot=['1','sheeta','pazu'].includes(p.get('walk'))
 boy=p.get('walk')==='pazu'
 select(current,true)
}
async function prepareModes(){
 // Run both close cameras behind the loading page on capable desktops.
 // Uploading near geometry on a key-down would stall the first turn.
 if(!fitted||!running||mobile()||(navigator.deviceMemory??8)<6||navigator.hardwareConcurrency<6)return
 fill(97,'铺开近景')
 await step()
 if(backup)return
 const w=192,h=Math.max(84,Math.min(256,Math.round(w*innerHeight/innerWidth)))
 const rehearsal=navigation(model.air())
 rehearsal.take(reduce.matches)
 const frame=rehearsal.frame(state,w,h)
 model.draw({...frame,live:true,time:0},w,h)
 await step()
 if(backup)return
 fill(98,'准备漫游')
 const route=model.travel
 try{
    await route.enter(boy,index,0,null,state.scaleStudy)
    const start=route.frame(0,state.sun??47,light==='dusk',true)
    model.draw({...start,live:true,time:0},w,h)
 }finally{route.exit()}
 await step()
}
export async function reveal(studio){
 model=studio
 nav=navigation(model.air())
 if(!mobile()||matchMedia('(any-pointer:fine)').matches){
    fill(96,'准备双人鼓翼机')
    try{await model.outfit();fitted=true}
    catch(e){if(web)throw e;console.warn('座舱装配失败',e)}
 }else{
    $('helm').hidden=true
    if(!web)$('flightGuide').hidden=true
 }
 try{await prepareModes()}
 catch(e){console.warn('近景将在进入时准备',e?.message||e)}
 draw()
 if(backup)return
 fill(100,'云海就绪')
 await step()
 if(web){
    await new Promise(resolve=>web.ready(web.sound.start,resolve))
    if(backup)return
 }
 attachMotion()
 document.body.classList.remove('boot')
 winds(running)
 if(onFoot){onFoot=false;await join();return}
 if(!mobile()&&(navigator.deviceMemory??8)>=6)setTimeout(readyShoes,1276)
 if(web&&!web.mobile)notice('拖动环顾　·　按 G 接管鼓翼机',4200)
 if(!web&&!mobile()&&innerWidth>1080&&index===9&&document.body.dataset.camera==='orbit'){
   $('hint').classList.add('active')
   setTimeout(()=>$('hint').classList.remove('active'),4200)
 }
}
export {failover,step,fill}
