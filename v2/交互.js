import {compass} from './旅人/小图.js'
import {skies,almanac} from '../v3/四时.js'
import {waterSide,district,gaze,onShore,steerGaze} from '../v3/水庭漫游.js'
import {actionAt,calls,roomTitle,toBridge,toMeadow} from '../v3/内景/门径.js'
import {site} from './园丁.js'
import {atPad} from './停机坪.js'
import {chime} from './旧渡.js'
import {createFinder} from '../v3/镜头/摄影.js'
import {edgeLimit,readCode,roomForView} from '../v3/镜头/构图.js'
import {createDRS} from './画质.js'
import {navigation} from './航行/领航.js'
import {fromLift} from './云梯.js'
import {riverAngle} from './旧渡.js'
import {prospect} from './西台.js'
import {overSpan} from './水渠.js'
import {listening} from './旅人/耳畔.js'
import {atlas} from './旅人/旅图.js'
import {motionInput} from './旅人/行走.js'
import {arrival,framing} from './取景.js'
import {uploadCity} from './预热.js'
import {views,order,sections,evenings} from './机位.js'

const web=typeof PAGES!=='undefined'&&PAGES?window.voyage:null
const season=web?almanac():null
const $=id=>document.getElementById(id)
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n))
const drs=createDRS()
let measuredQuality,finder,lastView
const mobile=()=>window.matchMedia('(pointer:coarse)').matches
const lighting=['sun','dusk','plain']
const icon=(button,key)=>button.querySelector('use').setAttribute('href','#i-'+key)
const stage=$('model')
let model,index=9,state,light='sun',ticket=0
let free=false,softNotice=0,noticeFrame=0,backup=false
let down,hasMoved=false,scalePreference=null
const dockCameras=[12,18,19,27,28,29,45,60]
const evening=Object.fromEntries(evenings.map(v=>[v.i,v.file]))
const gesture=new Map()
const gallery=$('gallery'),guide=$(web?'help':'guide'),panel=$('panel'),updates=$('updates')
const step=()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)))


let nav=null,fitted=false,shimmer=0,orientTime=0
const inSky=()=>nav&&nav.mode!=='orbit'
function resetMotion(){controls.reset();nav?.reset();gesture.clear()}
function showHelm(pilot){
 const helm=$('helm'),label=pilot?'下机漫游':'接管鼓翼机'
 const keys=web&&pilot?'G 或 P':'G'
 helm.title=label+'  '+keys
 helm.setAttribute('aria-label',label+'，按 '+keys)
 helm.setAttribute('aria-pressed',String(pilot))
 if(!web)return
 // Keep both exits in one place, including after a camera switch.
 $('helmLabel').textContent=pilot?'下机漫游':'驾驶小蜜蜂'
 helm.querySelector('kbd').textContent=keys
 helm.setAttribute('aria-keyshortcuts',pilot?'G P':'G')
}
function showMode(){
 const pilot=nav?.mode==='pilot'
 showHelm(pilot)
 document.body.dataset.camera=hiking?'walk':nav?.mode||'orbit'
 hush()
 $('compass').hidden=!(hiking||pilot)
 if(!pilot&&!hiking)unlock()
 if(web){
    $('return').hidden=!(hiking||inSky())
    $('walk').hidden=hiking||pilot
    if(!hiking){
       $('wandering').hidden=!pilot
       controls.activate(pilot,pilot)
    }
    $('jump').querySelector('span').textContent=pilot?'上升':'跳跃'
    $('dash').querySelector('span').textContent=pilot?'加速':'跑步'
    $('jump').setAttribute('aria-label',pilot?'按住上升':'跳跃，长按跳高')
    $('dash').setAttribute('aria-label',pilot?'切换加速':'切换走路和跑步')
 }
 if(!inSky()||hiking)return
 $('viewIndex').textContent=pilot?'G':'W A S D'
 $('section').textContent=pilot?'巴鲁 · 希达':'自由视角'
 $('caption').textContent=pilot?'双人鼓翼机':'云上漫游'
 $('note').textContent=pilot?'左键转向　右键环顾　按 G 或 P 下机漫游':'Q 下降　E 上升　Shift 加速　R 回到全景'
 stage.setAttribute('aria-label',$('caption').textContent+'。'+$('note').textContent)
 if(!web)document.title=$('caption').textContent+' · 拉普达'
}
function dissolve(duration=254,lastShot=null){
 if(reduce.matches)return
 // Presentation discards the canvas. A live outdoor frame can be
 // reconstructed from its retained colour, depth and lighting targets.
 if(!model.replay()){
    if(lastShot)model.draw(lastShot,stage.width,stage.height,false)
    else draw(0)
 }
 const screen=$('dissolve')
 screen.getAnimations().forEach(a=>a.cancel())
 clearTimeout(shimmer)
 screen.width=stage.width;screen.height=stage.height
 screen.getContext('2d').drawImage(stage,0,0)
 screen.hidden=false
 screen.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-in-out',fill:'both'})
 shimmer=setTimeout(()=>{screen.hidden=true;screen.width=screen.height=1},duration+176)
}
// The first flight needs both steering and altitude cues. Once the player
// has used both on the keyboard, keep later take-offs brief. A touch
// flight still receives its own instructions on a hybrid device.
let flownLevel=false,flownVertical=false
function takeControl(){
 if(!nav||backup||headingOut)return
 if(!hiking&&nav.mode==='pilot')return join()
 if(!fitted){notice('鼓翼机正在准备，请稍后再试');return}
 const walker=hiking&&model.travel.hero
 const boarding=walker?!walker.leap&&!walker.rest&&atPad(walker.at,.304):!inSky()&&(index===36||index===37)
 dissolve()
 resetMotion()
 if(nav.take(reduce.matches,boarding,model.camera,walker||null)===false)return notice('这里太窄，挪到旁边的空地再起飞')
 if(hiking)leave()
 layers(false)
 $('hint').classList.remove('active')
 stage.focus({preventScroll:true})
 showMode();winds(true)
 if(!boarding){
    if(web){
       const touch=matchMedia('(pointer:coarse)').matches
       if(!touch&&flownLevel&&flownVertical)notice('双人同乘',1600,true)
       else{
          if(touch)notice('双人同乘 · 摇杆移动　拖动转向　按住升降',3600,true)
          else{
             const keys=document.createElement('span')
             keys.className='deckKeys'
             keys.textContent=' Q 降 E 升 Shift 加速'
             notice(['双人同乘 · WASD 移动',keys,'\n鼠标左键拖动转向　右键拖动环顾'],3600,true)
          }
       }
    }else notice('已接管鼓翼机　·　按 G 或 P 下机漫游')
 }
}
function moveInAir(e){
 if(!nav||hiking||headingOut||backup)return false
 const before=nav.mode
 if(!nav.key(e,state,innerWidth,innerHeight))return false
 if(web&&before==='pilot'&&nav.mode==='pilot'&&(!flownLevel||!flownVertical)){
    // Match the physical movement keys accepted by the navigator,
    // even on a layout whose printed letters differ.
    if(/^Key[WASD]$/.test(e.code))flownLevel=true
    if(e.code==='KeyQ'||e.code==='KeyE')flownVertical=true
 }
 if(before!==nav.mode){
    layers(false);$('hint').classList.remove('active');showMode()
 }
 if(!running)winds(true)
 return true
}
function shiftInAir(dt){
 if(!nav)return
 nav.advance(dt,web&&nav.mode==='pilot'?controls.flight:null)
 if(!inSky()&&mobile()&&index===9&&!reduce.matches&&!gesture.size&&elapsed-orientTime>3){
    state.az+=dt*2.69*clamp((elapsed-orientTime-3)*.5,0,1)
 }
}

// Keep the album camera, light, layers and free framing intact while roaming.
let onFoot=false,hiking=false,headingOut=false,boy=false,changeToken=0,party=0,oldWind=false
const identity=b=>b?'巴鲁':'希达'
let framingChanged=false,fromCraft=false
const controls=motionInput({resume(){if(!running)winds(true)},swap,ride,center:recenter})
const map=atlas(()=>model.book,travelTo,canTravel,p=>{
 if(p.id==='grove'||p.room==='heart')model.travel.rooms.approach(p.id)
 if(p.id==='dock'||p.id==='vault')model.travel.rooms.approach('heart')
})
let minimap,showFPS=false,ambient=true,score=true,restSince=0,quiet=false
let nextBanner=0
const banners=[]
const craftHero={at:null,nav:{berth:false},heading:0,distance:0,dockScale:!!web}
function currentHero(){
 if(hiking)return model.travel.hero
 const {at,rotation:q}=nav.plane
 craftHero.at=at;craftHero.nav.berth=at.y<10;craftHero.nav.room=nav.room
 craftHero.heading=Math.atan2(2*(q.x*q.z+q.w*q.y),1-2*(q.x*q.x+q.y*q.y))
 return craftHero
}
function openMap(center=false){
 if(!model||backup||headingOut||map.dialog.open)return
 unlock();resetMotion();closeCards()
 const hero=currentHero()
 map.show({hero,ground:hero.nav},hiking?identity(boy):'小蜜蜂',hiking?lastPlace:'天空',center)
}
function cloudReturn(){
 if(!reduce.matches){
    dissolve()
    $('rescueVeil').animate([{opacity:0},{opacity:.94,offset:.42},{opacity:0}],{duration:450,easing:'ease-in-out'})
 }
 ears.cue('rescue')
 notice('微风将你送回了安全石台')
}
function canTravel(p){
 return p.fastTravel&&(p.vista||p.id==='meadow'||model.book.seen.has(p.id)||p.id==='dock'&&!!model.arrival)
}
async function travelTo(p){
 if(headingOut||!canTravel(p))return
 resetMotion()
 await join(arrival(p,innerWidth,innerHeight))
}
function wakeHUD(){
 restSince=0
 if(quiet){quiet=false;document.body.classList.remove('quiet')}
}
function findStone(radius,quiet=false){
 const p=model.book.touch(model.travel.hero,radius,quiet)
 if(!p)return false
 ears.cue('resonate')
 return true
}
function explore(){
 const w=currentHero(),now=performance.now()
 if(w.nav.room)return
 const discovery=model.book.discover(w.at)
 if(discovery)banners.push(discovery)
 if(hiking){
    findStone(.11)
    if(w.rest?.wait>0&&!w.rest.rising){
       restSince||=now
       if(!quiet&&now-restSince>3000){quiet=true;document.body.classList.add('quiet')}
    }else wakeHUD()
 }
 if(now>=nextBanner&&!quiet&&!isClean()&&!map.dialog.open&&(!web||guide.hidden)){
    const p=banners.shift()||model.book.claimMilestone()
    if(!p)return
    const el=$('discovery'),duration=p.milestone?4200:1840
    nextBanner=now+duration+100;el.hidden=false
    el.dataset.medal=p.milestone||''
    el.querySelector('strong').textContent=p.milestone?p.name:'发现 · '+p.name
    // A location title may coincide with T at the keeper or the bell.
    // Leave space for the gesture, and keep the longer text on the map.
    el.querySelector('span').textContent=p.milestone?p.subtitle:''
    el.animate([{opacity:0},{opacity:1,offset:.16},{opacity:1,offset:.83},{opacity:0}],duration).onfinish=()=>el.hidden=true
    ears.cue(p.milestone?'milestone':'discover')
 }
}
// Passengers can line up above the leader's cap. Anchor the lozenge at
// the feet and size its arc to the projected figure during the cue.
let leadMark,leadPoint
function clearLead(){
 if(leadMark){leadMark.remove();leadMark=leadPoint=null}
}
function trackLead(){
 const hero=model.travel.hero
 if(!hiking||!hero||isClean()||!guide.hidden||map.dialog.open)return clearLead()
 const p=leadPoint.copy(hero.at).project(model.camera)
 const {x,y,z}=p
 leadMark.hidden=!(Math.abs(x)<.92&&Math.abs(y)<.89&&Math.abs(z)<1)
 if(!leadMark.hidden){
    p.copy(hero.at);p.y+=.135
    p.project(model.camera)
    leadMark.style.width=Math.max(36,Math.min(78,Math.abs(p.y-y)*innerHeight*.29))+'px'
    leadMark.style.left=(50+50*x)+'%'
    leadMark.style.top=(50-50*y)+'%'
 }
}
function readout(){
 if(leadMark)trackLead()
 if(showFPS){
    const value=Math.round(drs.fps)+' FPS'
    if($('fps').textContent!==value)$('fps').textContent=value
 }
 if($('compass').hidden||isClean())return
 const hero=currentHero()
 minimap(hero,model.camera,!hiking,map.trail)
 const layer=hero.nav.room==='heart'?(hero.at.y>.91?'北港内城':hero.at.y>=-5.7?'半球一层':'半球二层'):hero.nav.room==='grove'?'上层圣域':
   hero.nav.berth||hero.at.y<10?'北港下城':hero.at.y<25?'中城街巷':'上层庭院'
 const location=(hiking?lastPlace:'小蜜蜂')+' · '+layer
 const service=model.arrival
 // A rider can hold up a moving bridge. Describe the current state
 // without a countdown, and keep swap and boarding messages independent.
 const waiting=web&&hiking&&hero.nav.berth&&service?.started&&service.dz<0
 const label=waiting?layer+(service.bridge.visible?' · 等待接桥':' · 等待靠泊'):location
 const place=$('location')
 if(place.textContent!==label)place.textContent=label
 if(place.title!==location)place.title=location
}
const ears=listening()
function hush(){
 if(!ears.active)return
 const silent=web?(!ambient||!web.sound?.playing||!guide.hidden||(!hiking&&nav?.mode!=='pilot')):!hiking
 ears.pause(finder?.active||silent||!running||document.hidden||gallery.open||guide.open||map.dialog.open,!hiking)
}
function speaker(){
 const active=web?ambient:ears.active
 const action=(active?'关闭':'开启')+'环境声'
 $('listen').title=action+'  B'
 $('listen').setAttribute('aria-label',action)
 $('listen').setAttribute('aria-pressed',String(active))
 if(!web)icon($('listen'),active?'hear':'mute')
}
let lastPlace='',lastCall=''
const actionLabels={...calls,stone:'共鸣',wave:'挥手',bell:'敲钟',water:'望向水下',surface:'回到岸边',swimmer:'返回水面'}
function interaction(w){
 if(w.leap||w.visit)return ''
 if(w.nav.room)return actionAt(w)
 if(w.gaze)return w.swim>.5?'swimmer':'surface'
 if(model.book.nearby(w.at))return 'stone'
 if(waterSide(w.at))return 'water'
 const {x,y,z}=w.at
 if(Math.abs(y-32.05)<.2&&Math.hypot(x-site.x,z-site.z)<.79)return 'wave'
 if(Math.abs(y-12.544)<.13&&Math.hypot(x-chime.x,z-chime.z)<.25)return 'bell'
 return ''
}
function area(){
 const {x,y,z}=model.travel.hero.at,r=Math.hypot(x,z)
 const a=Math.atan2(x,z),deg=a*180/Math.PI
 let name='塔前石径'
 const shuttle=model.travel.hero.ferry
 const [offset,along]=fromLift(x,z)
 const near=along> -2.8&&along<.76&&Math.abs(offset)<.864
 const button=$('ride')
 const bench=model.travel.seat,rest=model.travel.hero.rest
 const active=!!(shuttle.wait||shuttle.ride||rest?.rising||model.travel.hero.leap)
 const call=bench?(rest?.rising?'起身中':rest?(rest.stage<2?'取消落座':'起身'):'坐下歇歇'):shuttle.wait?'稍等片刻':shuttle.ride?(shuttle.ride<0?'正在下行':'正在上行'):
    model.travel.aboard?(shuttle.height>10?'乘云梯下港':'升至西街'):(actionLabels[interaction(model.travel.hero)]||'')
 if(lastCall!==call){
    lastCall=call
    button.hidden=!call
    button.disabled=active
    button.classList.toggle('down',!bench&&(shuttle.ride<0||!shuttle.ride&&shuttle.height>10))
    button.querySelector('path').setAttribute('d',bench?'M3 13h18M6 13v7M18 13v7M5 5h14v5H5zM8 10v3M16 10v3':'m5 12 7-7 7 7M5 18l7-7 7 7')
    $('rideLabel').textContent=call
    button.setAttribute('aria-label',call+(active?'':'，按 T'))
 }
 if(model.travel.hero.leap?.glide>.08)name='云间滑翔'
 else if(bench)name=bench.title
 else if(near)name='西门云梯'
 else if(r>43.5&&deg> -88&&deg< -75)name=y>10?'西街':'西门外廊'
 else if(y<3&&(r>35.87&&r<36.93&&deg> -146&&deg< -78||Math.abs(offset)<.624&&along> -14.38&&along< -3.61))name='引灯道'
 else if(y<6||y<10&&model.travel.hero.nav.berth)name=z<-29.4?'北港泊岸':'下城拱廊'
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
 else if(atPad(model.travel.hero.at))name='鼓翼机坪'
 else if(Math.hypot(x-8.47,z-18.06)<1.20)name='园丁的庭院'
 else if(Math.hypot(x-8.949,z-19.62)<1.08)name='树下草甸'
 else if(Math.abs(x-20.2)<3.047&&Math.abs(z+14)<4.182)name='照星池'
 else if(x>10.6&&z>10.72||x>16.47&&z<5.26)name='莲池小径'
 else if(x< -13.6)name='西庭垂根'
 else if(z< -2.05)name='林下花园'
 name=roomTitle(model.travel.hero)||district(model.travel.hero.at)||name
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
async function join(destination=null,departing=false){
 if(!model||backup||headingOut||hiking&&!destination)return
 if(!hiking)oldWind=running
 const run=++party
 headingOut=true;nav?.reset()
 if(web)$('notice').style.opacity=0
 $('hint').classList.remove('active')
 const pilot=nav?.mode==='pilot'
 const ready=destination||pilot||model.travel.ready(boy,index)
 if(!departing){
    if(ready||web)dissolve()
    else settingOut()
 }
 $('walk').disabled=true
 $('walk').querySelector('span').textContent='准备中…'
 layers(false)
 if(!ready)await step()
 if(party!==run)return
 try{
    const camera=inSky()?nav.status():null
    const opening=()=>web&&destination?.id==='dock'&&model.arrival&&!model.arrival.started&&!reduce.matches?
       model.arrival.wideUntil:0
    const actor=destination?await model.travel.teleportTo(destination,boy,elapsed,state.scaleStudy,opening):await model.travel.enter(boy,index,elapsed,null,state.scaleStudy,camera)
    if(run!==party||backup||!actor)return
    // Touch-only devices defer the airframe until the first walk.
    if(!fitted)model.outfit().then(()=>{fitted=true;request()}).catch(()=>{})
    fromCraft=pilot&&!destination
    if(destination){
       nav.panorama();framingChanged=true;wakeHUD()
       // A quick map trip can finish before the last place name has
       // faded. Keep journal rewards but never show the old place here.
       banners.length=0
       const banner=$('discovery')
       if(!banner.dataset.medal||banner.hidden){
          for(const a of banner.getAnimations())a.cancel()
          banner.hidden=true
          nextBanner=0
       }
       const service=model.arrival
       if(service)service.watching=destination.id==='dock'&&!service.started&&!reduce.matches
       $('rescueVeil').animate([{opacity:.72},{opacity:0}],450)
    }else if(pilot||camera?.diving){
       nav.releaseToCruise()
       clearArrival()
    }
    headingOut=false;hiking=true;showMode()
    $('wandering').hidden=false
    document.body.classList.add('walking')
    // The opening still owns focus until the mist clears.
    if(!departing)toggleClean(false)
    controls.activate(true)
    stage.focus({preventScroll:true})
    gesture.clear()
    map.begin(actor);inform()
    if(departing){
       // Let the two travellers settle while the mist parts. Keep all
       // input, discovery sounds and journal awards behind the curtain.
       framingChanged=true;draw()
       if(!reduce.matches)winds(true)
    }else{
       winds(true)
       if(fromCraft&&actor.leap?.sailing)ears.cue('glide')
       if(web&&fromCraft&&model.travel.friend)notice('双人已下机　·　'+identity(boy)+'带路',1900,true)
       explore()
    }
    if(!ready&&!web)arrive(run)
 }catch(e){
    if(run!==party)return
    console.error(e)
    leave()
    notice('没能找到落脚点，换一个景点再试')
 }
}
function leave(){
 if(!hiking&&!headingOut)return
 if(model?.arrival)model.arrival.watching=false
 party++;changeToken++;clearArrival()
 $('walk').disabled=false
 $('walk').querySelector('span').textContent='入城漫游'
 $('swap').disabled=false
 headingOut=false
 unlock();wakeHUD();map.finish();model?.travel.exit();if(!web)ears.close();speaker()
 if(!hiking)return
 clearLead()
 hiking=false;framingChanged=false;fromCraft=false
 hush()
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
    if(web){
       notice('已切换到'+identity(boy),1600,true)
       if(!isClean()&&guide.hidden&&!map.dialog.open){
          leadPoint=model.travel.hero.at.clone()
          leadMark=document.createElement('i')
          leadMark.id='leadMark'
          leadMark.hidden=true
          leadMark.setAttribute('aria-hidden','true')
          $('wandering').append(leadMark)
       }
    }
    if(!running)request()
 }catch{notice('暂时无法换人，请稍后重试')}
 finally{if(id===changeToken)$('swap').disabled=false}
}
async function ride(){
 if(!hiking||backup||model.travel.hero.ferry.ride)return
 if(!model.travel.aboard&&!model.travel.seat){
    const w=model.travel.hero
    if(w.leap)return
    // Let the gesture, chime or light carry the reply. Pressing T
    // out of reach is a no-op, including on touch and gamepads.
    const action=interaction(w)
    if(action==='descend'||action==='ascend'){
       resetMotion()
       return join(arrival(action==='descend'?toBridge:toMeadow,innerWidth,innerHeight))
    }
    if(action==='console'){
       model.travel.rooms.touch(reduce.matches)
       if(!running)winds(true)
       return
    }
    if(action==='stone')findStone(.22,true)
    else if(action==='water'||action==='surface'||action==='swimmer'){
       if(!running)winds(true)
       gaze(w,reduce.matches,dissolve)
    }
    else if(action==='wave'||action==='bell'){
       if(!running)winds(true)
       model.travel.respond(action,!reduce.matches,()=>ears.cue('bell'))
    }
    return
 }
 const run=party
 if(!running)winds(true)
 try{
    await model.travel.ride(!reduce.matches)
    if(run!==party||!hiking)return
    area()
    stage.focus({preventScroll:true})
 }catch(error){if(run===party)console.warn('云梯暂时无法出发',error)}
}
function recenter(){
 if(!hiking){select(index);return}
 model.travel.center()
 if(!running){framingChanged=true;request()}
}
function orbitWhileWalking(dx,dy){
 const v=Math.min(.0083,3.72/Math.min(innerWidth,innerHeight))
 if(!steerGaze(model.travel.hero,-dx*v,dy*v))model.travel.orbit(-dx*v,dy*v)
 if(!running){framingChanged=true;request()}
}

function webGuide(show,keys=false){
 const open=show??guide.hidden
 guide.hidden=!open
 $('guide').setAttribute('aria-expanded',String(open))
 if(open){
    unlock();closeCards();resetMotion()
    guide.classList.toggle('keys',keys)
    guide.scrollTop=0
    $('notice').style.opacity=0
 }
}
function help(){
 if(web)webGuide(undefined,true)
 else $('help').click()
}
function notice(label,delay=2200,action=false){
 clearLead()
 if(web&&(!guide.hidden||action&&isClean()))return
 const o=$('notice')
 if(Array.isArray(label))o.replaceChildren(...label)
 else o.textContent=label
 o.hidden=false
 clearTimeout(softNotice)
 if(web){
    cancelAnimationFrame(noticeFrame)
    o.classList.toggle('action',action)
    o.style.transition=action?'none':''
    o.style.opacity=1
    const hold=()=>{softNotice=setTimeout(()=>{
       clearLead()
       o.style.transition=''
       o.style.opacity=0
    },delay)}
    // A long first paint must not consume the instruction before the
    // controls appear. Only the latest notice owns the dismissal timer.
    if(action)noticeFrame=requestAnimationFrame(()=>{noticeFrame=requestAnimationFrame(hold)})
    else hold()
 }else softNotice=setTimeout(()=>o.hidden=true,delay)
}
function layers(on){
 panel.hidden=!on
 $('layers').setAttribute('aria-expanded',String(on))
}
function toggleClean(next){
 if(next)clearLead()
 document.body.classList.toggle('hidden',next)
 if(web)$('hud').inert=next
 document.querySelector('.hud').inert=next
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
 if(backup||!running||!model||document.hidden||finder?.active)return
 if(web&&document.body.classList.contains('boot')){
    if(hiking&&document.body.classList.contains('leaving')){
       const dt=then?clamp((now-then)*.001,0,.1):0
       then=now
       if(dt){elapsed+=dt;model.travel.step(dt);draw(dt)}
       if(!backup)raf=requestAnimationFrame(tick)
    }
    return
 }
 if(!headingOut&&!ticket&&!gallery.open&&!guide.open&&!map.dialog.open&&!updates?.open&&!$('photo').disabled){
    const step=then?now-then:0
    if(!then||step>0){
       const quality=model.getQuality()
       if(quality!==measuredQuality){drs.reset();measuredQuality=quality}
       if(step>0&&step<120)drs.update(step,quality.drs)
       dt=Math.min(hiking?.125:.072,step*.001)
       elapsed+=dt
       const opening=web&&hiking&&model.arrival?.dz<0&&model.travel.hero.nav.berth
       const beforeBridge=opening&&!model.arrival.bridge.visible
       model.arrival?.advance(dt,model.camera.position,hiking?model.travel.hero:null,
         !hiking&&nav.mode==='pilot'?nav.plane.at:null,hiking?model.travel.friend:null)
       if(opening&&model.arrival.dz===0)notice('北港栈桥已接通',1900,true)
       else if(beforeBridge&&model.arrival.bridge.visible)notice('栈桥正在搭接　·　可在岸上走动',4000,true)
       if(!hiking&&nav.mode==='pilot'&&model.arrival?.started)model.travel.preparePort()
       if(hiking)nav.cruiseOnly(dt)
       else shiftInAir(dt)
       if(hiking){
          const input=controls.poll(model.travel,dt,web&&!guide.hidden),service=model.arrival
          if(model.travel.hero.gaze&&(input||model.travel.hero.leap)){
             dissolve()
             model.travel.hero.gaze=null
          }
          if(service?.watching&&(input||service.elapsed>=service.wideUntil)){
             if(!input)dissolve()
             service.watching=false
          }
          ears.advance(model.travel,season?.value);map.record(model.travel.hero);area()
       }
       if(hiking||nav.mode==='pilot')explore()
       then=now
       draw(dt,null)
       if(web&&!backup)web.tick(dt,elapsed,hiking,model.camera,nav,model.travel.hero,season.value,model.exposure)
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
function pixels(size){
 const W=Math.max(2,innerWidth),H=Math.max(2,innerHeight)
 const quality=model.getQuality()
 const drsScale=quality===measuredQuality&&quality.drs?drs.scale:1
 const ratio=size||Math.min(window.devicePixelRatio||1,quality.maxDpr,Math.sqrt(quality.pixelBudget*drsScale/(W*H)))
 return [Math.max(2,Math.round(W*ratio)),Math.max(2,Math.round(H*ratio))]
}
function draw(dTime=0,size=null){
 if(!model||backup||!state||finder?.active)return
 const [w,h]=pixels(size)
 const climate=season?.advance(dTime,reduce.matches)
 try{
   if(hiking){
     const view=onShore(model.travel.frame(dTime,state.sun??47,light==='dusk',framingChanged))
     if(model.arrival?.watching)Object.assign(view,model.arrival.view(w,h))
     framingChanged=false
     lastView={...view,climate,skyTime:elapsed,reduceMotion:reduce.matches,plane:nav.plane,live:!size,time:view.traveller.clock,plain:light==='plain'}
   }else{
     const view=nav&&(fitted||inSky())?nav.frame(state,w,h):state
     lastView={...view,climate,reduceMotion:reduce.matches,dt:dTime,time:elapsed,live:running&&!size}
   }
   model.draw(lastView,w,h,false)
   if(!size&&minimap)readout()
 }catch(e){
   console.error(e)
   failover()
 }
}
function request(){
 if(!model||backup||ticket||finder?.active)return
 // During navigation the normal frame loop draws the latest camera pose.
 // A second pending frame would starve input and freeze the water on drag.
 if(running&&raf&&!headingOut&&!gallery.open&&!guide.open&&!map.dialog.open&&!updates?.open)return
 ticket=requestAnimationFrame(()=>{ticket=0;draw()})
}
function fill(number,text){
 if(web){web.growth(number,text);return}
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
 backup=true;finder?.exit();leave();nav=null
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
 for(const b of $('contents').querySelectorAll('button[data-serial]'))b.setAttribute('aria-current',String(b.dataset.serial===(sunset||v).serial))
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
 if(web)state.scaleStudy=true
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
 if(hiking){
    if(!steerGaze(model.travel.hero,0,0,f))model.travel.lens(f)
    if(!running){framingChanged=true;request()}
    return
 }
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
 stage.addEventListener('touchmove',e=>e.preventDefault(),{passive:false})
 stage.addEventListener('pointerdown',e=>{
   if(e.button>2)return
    if(model?.arrival)model.arrival.watching=false
   if(web&&!guide.hidden)webGuide(false)
   layers(false);$('hint').classList.remove('active')
   if(document.pointerLockElement===stage)return
   stage.setPointerCapture(e.pointerId)
   orientTime=elapsed
   if(inSky()&&e.button===0)nav.releaseLook()
   gesture.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey,right:e.button===2})
   if(gesture.size===1){down={x:e.clientX,y:e.clientY};hasMoved=false}
   else hasMoved=true
 })
 stage.addEventListener('pointermove',e=>{
   if(document.pointerLockElement===stage){
      if(hiking)orbitWhileWalking(e.movementX,e.movementY)
      else if(nav.mode==='pilot')nav.turn(e.movementX,e.movementY,!!(e.buttons&2))
      return
   }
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
    if(model?.arrival)model.arrival.watching=false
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
 const album=[...sections,['黄昏',evenings.map(v=>v.i)]]
 if(!web)for(const [j,[label,ids]] of album.entries()){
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
       const dusk=j===sections.length,plate=dusk?evenings.find(v=>v.i===i):views[i]
       b.type='button';b.dataset.serial=plate.serial
       if(dusk)b.dataset.evening=i
       else b.dataset.index=i
       const image=document.createElement('img')
       const art=BOOK[dusk?'dusk'+i:i]
       if(art)image.src=art
       image.alt=''
       const nm=document.createElement('span'),num=document.createElement('small')
       num.textContent=plate.serial
       nm.append(num,plate.title)
       b.append(image,nm);group.appendChild(b)
       b.onclick=()=>{
          gallery.close()
          if(dusk)light='dusk'
          else if(light==='dusk'&&evening[i])light='sun'
          select(i)
       }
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
    $('guide').onclick=e=>webGuide(undefined,e.pointerType==='mouse'||e.detail===0)
    $('close').onclick=()=>webGuide(false)
    return
 }
 outside(gallery);outside(guide)
 $('book').onclick=()=>{
   layers(false);resetMotion();gallery.showModal()
   const part=light==='dusk'&&evening[index]?sections.length:views[index].part
   scrollTo(part)
   requestAnimationFrame(()=>{
     const current=groups.querySelector('[aria-current=true]')
     current?.scrollIntoView({block:'nearest',inline:'nearest'})
     cat.children[part]?.scrollIntoView({block:'nearest',inline:'nearest'})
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
 const max=edgeLimit(model.gl.capabilities.maxTextureSize,navigator)
 const ratio=Math.min(3840/Math.max(W,H),Math.sqrt(8700000/(W*H)),max/Math.max(W,H))
 const copy=document.createElement('canvas')
 // Use a separate canvas so that the downloaded file contains only the scene.
 try{
   copy.width=Math.max(2,Math.round(W*ratio));copy.height=Math.max(2,Math.round(H*ratio))
   const ctx=copy.getContext('2d')
   draw(0,ratio)
   ctx.drawImage(stage,0,0)
   const title='拉普达_'+(hiking?identity(boy)+'_'+lastPlace:views[index].title)+'_'+(web?$('weather').textContent:$(light).title)+'.png'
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
 if(web){score=!score;web.sound.setMusic(score);$('music').setAttribute('aria-pressed',String(score));return}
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
async function enableEars(){
 try{if(!ears.active)await ears.toggle()}
 catch{notice('当前浏览器没有可用的声音输出')}
 ambient=ears.active;speaker();hush()
}
let locked=false,unlockTime=-Infinity
function unlock(){
 if(document.pointerLockElement===stage)document.exitPointerLock()
}
async function lock(){
 if(document.pointerLockElement)return unlock()
 try{await stage.requestPointerLock()}
 catch{notice('当前浏览器未允许锁定鼠标，仍可拖动环顾')}
}
function syncQuality(){
 const q=model.getQuality()
 for(const b of $('presets').children)b.setAttribute('aria-pressed',String(q.preset===b.dataset.preset))
 $('drs').setAttribute('aria-checked',String(q.drs))
 $('fpsToggle').setAttribute('aria-checked',String(showFPS))
 $('fps').hidden=!showFPS
}
function closeCards(){
 const closed=$('qualityPanel').hidden&&(!web||$('soundPanel').hidden)
 $('qualityPanel').hidden=true;$('quality').setAttribute('aria-expanded','false')
 if(web){$('soundPanel').hidden=true;$('mixButton').setAttribute('aria-expanded','false')}
 return closed
}
function setupHud(){
 function card(id,panel){
    $(id).onclick=()=>{
       const show=$(panel).hidden
       closeCards()
       if(web)webGuide(false)
       $(panel).hidden=!show
       $(id).setAttribute('aria-expanded',String(show))
    }
 }
 card('quality','qualityPanel')
 for(const b of $('presets').children)b.onclick=()=>{model.setQuality(b.dataset.preset);syncQuality();request()}
 $('drs').onclick=()=>{model.setQuality({drs:!model.getQuality().drs});syncQuality();request()}
 $('fpsToggle').onclick=()=>{showFPS=!showFPS;syncQuality();request()}
 $('lock').onclick=lock
 document.addEventListener('pointerlockchange',()=>{
    gesture.clear()
    const next=document.pointerLockElement===stage
    if(locked&&!next)unlockTime=performance.now()
    locked=next
    $('lock').setAttribute('aria-pressed',String(locked))
 })
 document.addEventListener('pointerdown',e=>{
    wakeHUD()
    if(!e.target.closest('#hud,#instruments'))closeCards()
 })
 document.addEventListener('pointermove',wakeHUD)
 document.addEventListener('keydown',wakeHUD)
 if(!web)return
 $('hud').append($('quality'),$('qualityPanel'),$('photo'))
 $('instruments').hidden=true
 $('soundPanel').append($('listen'))
 $('listen').innerHTML='环境声 <kbd>B</kbd>'
 $('music').onclick=music
 // The master button's click handler belongs to the orchestra. Observe
 // the resulting state so registration order cannot invert the footstep mix.
 new MutationObserver(()=>{
    hush()
    if(web.sound.playing&&ambient&&!ears.active)enableEars()
 }).observe($('audio'),{attributes:true,attributeFilter:['aria-pressed']})
 card('mixButton','soundPanel')
 const weather=$('weather')
 let position=0
 function markSky(){
    const [key,label]=skies[position]
    icon(weather,key)
    weather.querySelector('span').textContent=label
    weather.title=(key==='flow'?'昼夜与天气自动流转':label)+'，点击切换到'+skies[(position+1)%skies.length][1]
    weather.setAttribute('aria-label',weather.title)
 }
 markSky()
 weather.onclick=()=>{
    position=(position+1)%skies.length
    const [key]=skies[position]
    season.choose(key)
    if(!running||reduce.matches)season.advance(0,true)
    markSky()
    changeLight(key==='dusk'?'dusk':'sun')
 }
 const bar=$('returnBar')
 document.querySelector('.hud').append(bar)
 $('helm').insertAdjacentHTML('beforeend','<span id="helmLabel">驾驶小蜜蜂</span><kbd>G</kbd>')
 $('swap').innerHTML='<svg class="icon"><use href="#i-change"/></svg>换人 <span id="other" hidden></span><kbd>C</kbd>'
 const atlas=$('map')
 atlas.querySelector('span').textContent='旅图'
 atlas.title='打开旅图，选择目的地  M'
 atlas.setAttribute('aria-label',atlas.title)
 $('return').querySelector('span').textContent='全景'
 $('return').title='回到全景'
 // Use the same name as the guide, including after a map trip or landing.
 const operator=$('playerName')
 operator.title='当前操控'
 for(const [id,key] of [['helm','G'],['swap','C'],['map','M']])$(id).setAttribute('aria-keyshortcuts',key)
 const crew=document.createElement('span')
 crew.id='flightPair'
 crew.textContent='巴鲁 · 希达'
 crew.title='巴鲁驾驶，希达同乘'
 bar.append(operator,crew,$('helm'),$('swap'),$('map'),$('return'),$('walk'))
 speaker()
}
function keys(){
 setupHud()
 $('map').onclick=()=>openMap()
 $('cancelEntry').onclick=leave
 $('helm').onclick=takeControl
 $('walk').onclick=()=>join()
 $('walk').onpointerenter=$('walk').onfocus=readyShoes
 $('return').onclick=web?()=>select(9):leave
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
 if(web){
    $('photo').title='摄影与自动游览 · V'
    $('photo').setAttribute('aria-label',$('photo').title)
    $('photo').setAttribute('aria-haspopup','dialog')
    $('photo').setAttribute('aria-controls','finder')
    $('photo').onclick=()=>finder?.enter('photo')
 }else $('photo').onclick=save
 $('listen').onclick=async()=>{
    if(web){
       ambient=!ambient
       web.sound.setAmbience(ambient)
       if(ambient&&!ears.active)await enableEars()
       speaker();hush();return
    }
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
 for(let d of [gallery,guide,map.dialog])observeAudio.observe(d,{attributes:true,attributeFilter:['open','hidden']})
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
   if(finder?.active||e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||document.body.classList.contains('boot'))return
   const k=e.key.toLowerCase()
   if(k==='escape'&&(document.pointerLockElement||performance.now()-unlockTime<250)){
      unlock();unlockTime=-Infinity
      return
   }
   if(map.dialog.open||updates?.open)return
    if(web&&!guide.hidden){
      if(k==='h'&&!e.repeat||k==='escape')webGuide(false)
      if(k==='n'&&!e.repeat)music()
      return
    }
    if(gallery.open||guide.open){
      if(k==='v'&&gallery.open&&!e.repeat)gallery.close()
      if(k==='h'&&guide.open&&!e.repeat)guide.close()
      return
    }
   if(k==='escape'){
      if(!closeCards())return
      if(!panel.hidden)layers(false)
      else if(isClean())toggleClean(false)
      else if(hiking||headingOut)leave()
      return
   }
   if(k==='tab'&&(hiking||nav.mode==='pilot')){if(!e.repeat)lock()}
   else if(k==='k'&&!e.repeat)save()
   else if(web&&(k==='v'||k==='o')&&!e.repeat)finder?.enter(k==='o'?'tour':'photo')
   else if(k==='n'&&!e.repeat)music()
   else if(k==='g'&&!backup&&!e.repeat)takeControl()
   else if(k==='p'&&!backup&&!e.repeat){
      if(hiking&&nav.enterStreet(model.travel.hero.gaze?.sample,innerWidth,innerHeight))leave()
      else if(hiking&&fromCraft)takeControl()
      else if(hiking||headingOut)leave()
      else join()
   }
   else if(k==='m'&&!e.repeat)openMap()
   else if((hiking||web)&&k==='b'&&!e.repeat)$('listen').click()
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
 if(!fitted||!web&&(!running||mobile()||(navigator.deviceMemory??8)<6||navigator.hardwareConcurrency<6))return
 fill(97,'铺开近景')
 await step()
 if(backup)return
 const w=192,h=Math.max(84,Math.min(256,Math.round(w*innerHeight/innerWidth)))
 const rehearsal=navigation(model.air())
 rehearsal.take(reduce.matches)
 const frame=rehearsal.frame(state,w,h)
 if(web){
    // Allocate the presentation buffer once. The two rehearsal views
    // only need a small viewport while the city is being uploaded.
    model.gl.setSize(...pixels(),false)
    await uploadCity(model.gl,model.object)
 }
 model.draw({...frame,live:true,time:0,rehearsal:!!web},w,h)
 await step()
 if(backup)return
 fill(98,'准备漫游')
 const route=model.travel
 try{
    await route.enter(boy,index,0,null,state.scaleStudy)
    const start=route.frame(0,state.sun??47,light==='dusk',true)
    model.draw({...start,live:true,time:0,rehearsal:!!web},w,h)
    // Prime the same flight-clearance tile used by the first summon.
    // The real lookup still tests the live pose and all nearby obstacles.
    if(web){
       const {x,y,z}=route.hero.at
       model.air().primeLaunch(x,y,z)
    }
 }finally{route.exit()}
 await step()
}
export async function reveal(studio){
 model=studio
 model.travel.onRescue=cloudReturn
 minimap=compass(model.book,()=>openMap(true),request,map.dials)
 syncQuality()
 if(web){
    web.getQuality=model.getQuality
    web.setQuality=cfg=>{const q=model.setQuality(cfg);syncQuality();request();return q}
    web.frameStats=()=>({fps:drs.fps,emaMs:drs.emaMs,scale:drs.scale})
 }
 nav=navigation(model.air(),model.travel.rooms)
 // Only a valid postcard needs an interior on arrival. Let its worker
 // assemble the scenery while the flight and foot cameras are warming up.
 if(web&&location.hash.startsWith('#view=')){
    const room=roomForView(readCode(location.hash))
    if(room)model.travel.rooms.approach(room)
 }
 if(web||!mobile()||matchMedia('(any-pointer:fine)').matches){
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
 // Scene preparation may run ahead of the soundtrack and cover decode.
 // Keep the departure gate closed until both are usable.
 if(web)await web.assets
 fill(100,'云海就绪')
 await step()
 if(web){
    let landing
    const panels=document.querySelectorAll('#hud,.hud,#instruments,#compass')
    // The two warm-up views are already rendered and the final progress
    // state gets a paint in ready(). Enable departure without a timer hold.
    await new Promise(resolve=>web.ready(()=>{
       web.sound.start()
       if(web.sound.playing)enableEars()
       // Paint the instruments behind the mist without exposing them to
       // keyboard, pointer or assistive input before the travellers arrive.
       for(const panel of panels)panel.inert=true
       $('hud').hidden=false
       landing=join(null,true)
    },resolve,0))
    await landing
    if(backup)return
    for(const panel of panels)panel.inert=false
 }
 attachMotion()
 document.body.classList.remove('boot')
 if(web){
    nextBanner=performance.now()+1400
    const observer={mode:'orbit',speed:0,plane:{at:nav.plane.at,parked:true}}
    finder=createFinder({
       model,stage,reduce,notice,
       source(){
          if(backup||headingOut||!lastView||map.dialog.open||updates?.open||!guide.hidden)return null
          const title=nav.mode==='pilot'?'云上飞行':lastView.diving?'沉城水庭':nav.mode==='free'?'云间漫游':'云海全景'
          return {scene:lastView,title:hiking&&lastPlace?lastPlace:title}
       },
       begin(){
          unlock();resetMotion();closeCards();wakeHUD();hush()
          cancelAnimationFrame(raf);cancelAnimationFrame(ticket);raf=ticket=0
       },
       audio(dt,p){
          observer.diving=p.room==='water'
          web.tick(dt,p.time,false,model.camera,observer,null,p.climate,model.exposure)
       },
       resume(lastShot){
          if(backup)return
          if(lastShot)dissolve(340,lastShot)
          resetMotion();wakeHUD();then=0
          draw();winds(running)
          stage.focus({preventScroll:true})
       }
    })
    winds(true)
    if(hiking){
       const touch=matchMedia('(pointer:coarse)').matches
       notice(touch?'摇杆行走　拖动环顾':'WASD 行走　Shift 跑步　拖动环顾　空格跳跃',4800,true)
    }
    finder.restore()
    return
 }
 winds(running)
 if(onFoot){onFoot=false;await join();return}
 if(!mobile()&&(navigator.deviceMemory??8)>=6)setTimeout(readyShoes,1276)
 if(!web&&!mobile()&&innerWidth>1080&&index===9&&document.body.dataset.camera==='orbit'){
   $('hint').classList.add('active')
   setTimeout(()=>$('hint').classList.remove('active'),4200)
 }
}
export {failover,step,fill,map}
