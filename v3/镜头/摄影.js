import {clamp,compose,fit,opticalZoom,readCode,roomForView,takeView} from './构图.js'
import {duration,journey,roomsAhead,stationAt,viewAt} from './游程.js'
import {darkroom,develop} from './相纸.js'
import {tripod} from './操镜.js'
import {programs,settle,uploadCity} from '../../v2/预热.js'
import {controls,el} from './展台.js'
import {viewport} from '../../v2/屏幕.js'

const aspect=()=>clamp(viewport.width/Math.max(1,viewport.height),.12,8)
const copy=p=>({...p,focus:p.focus.slice(),climate:{...p.climate}})

// Only this controller owns the canvas while the modal is open. The normal
// clock, route, pilot and traveller controllers stay exactly where they were.
export function createFinder({model,stage,reduce,source,begin,resume,audio,notice}){
 const dialog=document.getElementById('finder'),rooms=model.travel.rooms
 const matte=el('matte'),cut=el('cut'),feedback=el('feedback')
 let warming=null
 let original=null,plate=null,anchor=null,actors=false,frame=null,title=''
 let width=1,height=1,box=null,span=1
 let time=0,index=0,touring=false,playing=false,visited=false
 let loading=false,printing=false,step=0,job=0,raf=0,then=0,dirty=false
 let quietTimer=0,feedbackTimer=0,transition=null,tabbing=false
 const roomEye={at:model.camera.position.clone()}
 const prints=darkroom(tell,()=>{
    tell('')
    el('top').inert=el('dock').inert=false
    el(touring?'share':'shutter').focus({preventScroll:true})
    wake()
 })
 const ui=controls(dialog,{exit,clean,tour,freeze,load,weather,toggle,next,seek,snap,
    aspect:crop,zoom:setZoom,reset,subjects(){
       actors=!actors;change()
       return actors
    }
 })
 const lens=tripod(el('field'),{
    photo:()=>!touring&&editable()?plate:null,
    pan:()=>ui.panning,height:()=>box.height,change,reset,touch,
    zoom:factor=>setZoom(factor*span/plate.height)
 })
 function editable(){
    return dialog.open&&!printing&&!loading&&!prints.active
 }
 function tell(text,ms=2200){
    clearTimeout(feedbackTimer)
    feedback.textContent=text
    feedback.hidden=!text
    if(ms&&text)feedbackTimer=setTimeout(()=>{feedback.hidden=true},ms)
 }
 function wake(event){
    if(event?.type==='pointerdown')tabbing=false
    if(event?.type==='keydown')tabbing=event.key==='Tab'
    dialog.classList.remove('vf-quiet')
    clearTimeout(quietTimer)
    if(touring&&playing)quietTimer=setTimeout(()=>{
       if(playing&&editable()&&!ui.open&&!tabbing)dialog.classList.add('vf-quiet')
    },4200)
 }
 function clean(){
    if(!editable())return
    ui.fold()
    const on=dialog.classList.toggle('vf-clear')
    if(on)tell('轻点画面或按 I 恢复界面',1350)
    else tell('')
 }
 function touch(){
    if(!editable())return true
    if(dialog.classList.contains('vf-clear')){clean();return true}
    if(ui.fold())return true
    wake()
    return false
 }
 function scale(){
    box=fit(viewport.width,viewport.height,plate.ratio)
    Object.assign(matte.style,{width:box.width+'px',height:box.height+'px',left:box.x+'px',top:box.y+'px'})
    const q=model.getQuality()
    const d=Math.min(window.devicePixelRatio||1,q.maxDpr,Math.sqrt(q.pixelBudget/(box.width*box.height)))
    width=Math.max(2,Math.round(box.width*d))
    height=Math.max(2,Math.round(box.height*d))
 }
 function render(dt=0){
    frame=compose(plate)
    frame.scaleStudy=true
    frame.reduceMotion=reduce.matches
    if(actors){
       for(const key of ['plane','traveller','pilot','airborne','freeFlight','rush','shipY'])frame[key]=original[key]
    }else if(plate.room==='grove'||plate.room==='heart'){
       roomEye.nav=rooms.get(plate.room).nav
       frame.observer=roomEye
    }
    model.draw(frame,width,height,false)
    if(dt&&touring)audio(dt,plate)
    dirty=false
 }
 function queue(){
    if(!raf&&!document.hidden&&editable())raf=requestAnimationFrame(loop)
 }
 function change(){dirty=true;queue()}
 function loop(now){
    raf=0
    if(!editable()||document.hidden)return
    const dt=then?clamp((now-then)/1000,0,.12):0
    then=now
    if(touring&&playing){
       // Discover locations for the already-linked canal and underwater
       // passes during the first panorama instead of the first dive.
       if(warming?.length)settle(warming)
       const t=Math.min(duration,time+dt)
       const spot=stationAt(t)
       if(spot.index!==index){seek(t,false,true,true);return}
       time=t
       if(t===duration){playing=false;wake()}
       plate=viewAt(index,spot.seconds,aspect(),reduce.matches)
       ui.progress(t,index,playing)
       if(!reduce.matches)render(dt)
       if(playing)queue()
       return
    }
    if(lens.step(dt)){
       dirty=true
       queue()
    }
    if(dirty)render()
    if(!raf)then=0
 }
 function cancelCut(){
    transition?.cancel()
    transition=null
 }
 function dissolve(){
    cancelCut()
    if(reduce.matches||!frame)return
    if(!model.replay())render()
    const k=Math.min(1,1620/Math.max(stage.width,stage.height))
    cut.width=Math.round(stage.width*k)
    cut.height=Math.round(stage.height*k)
    cut.getContext('2d',{alpha:false}).drawImage(stage,0,0,cut.width,cut.height)
    transition=cut.animate([{opacity:1},{opacity:0}],{duration:580,easing:'ease-in-out'})
 }
 function stop(){
    cancelAnimationFrame(raf);raf=then=0
    lens.clear()
    playing=false
 }
 // Keep the exit and itinerary available if a slow destination is
 // superseded. Do not let the user take a picture of the previous room.
 let playOnArrival=false
 function opening(value){
    if(value===loading)return
    loading=value
    dialog.classList.toggle('vf-opening',value)
    el('field').setAttribute('aria-busy',String(value))
    el('tools').inert=value
    for(const name of ['photo','share','shutter','instant','clean','playback'])el(name).disabled=value
 }
 const heating=new Map()
 let branchesBound=false
 function prepareRoom(id,ahead=false){
    if(heating.has(id))return heating.get(id)
    const active=()=>dialog.open&&heating.get(id)===task
    const task=rooms.prepare(id).then(async room=>{
       await rooms.primeView(id,active)
       // The grove has a canopy, trailing roots and four large rigs.
       // Bind their buffers between views of the submerged city. A cold
       // direct jump already does this work on the first actual draw.
       if(ahead&&id==='grove'&&!branchesBound&&active()){
          branchesBound=await uploadCity(model.gl,room.hall,active)
          if(branchesBound&&active())rooms.primeShade()
       }
    }).catch(error=>{
       if(active())heating.delete(id)
       throw error
    })
    heating.set(id,task)
    return task
 }
 function show(p,display){
    const n=++step
    const id=roomForView(p)
    if(!id||rooms.primed(id)){
       if(loading)tell('')
       opening(false)
       display();return
    }
    opening(true)
    tell('正在打开这处风景…',0)
    prepareRoom(id).then(()=>{
       if(n!==step||!dialog.open)return
       opening(false);tell('')
       display()
    },()=>{
       if(n!==step||!dialog.open)return
       opening(false)
       tell('暂时无法打开这里，可选择其他地点')
       if(touring)ui.progress(time,index,false)
    })
 }
 function freeze(){
    if(!touring||!editable())return
    photograph(plate,title)
 }
 function photograph(p,label,keep=false){
    stop();cancelCut()
    touring=false;actors=keep
    plate=copy(p);anchor=copy(p);span=p.height;title=label
    ui.mode(false,actors)
    scale();wake();render()
 }
 function crop(value){
    const ratio=value||anchor.ratio
    // A new aperture cuts either the top and bottom or the two sides.
    // Keep zoom independent of aspect and preserve the original centre.
    const zoom=span/plate.height
    span=anchor.height*Math.min(1,anchor.ratio/ratio)
    plate.ratio=ratio
    plate.shiftX=anchor.shiftX*anchor.height*anchor.ratio/(span*ratio)
    plate.shiftY=anchor.shiftY*anchor.height/span
    scale()
    setZoom(zoom)
 }
 function setZoom(value){
    opticalZoom(plate,clamp(value,.5,4)*plate.height/span)
    ui.syncZoom(span/plate.height)
    change()
 }
 function reset(){
    const climate=plate.climate,ratio=plate.ratio
    plate=copy(anchor);plate.climate=climate
    span=anchor.height
    crop(ratio)
 }
 function weather(value){
    plate.climate=value||{...anchor.climate}
    change()
 }
 function seek(t,scrub=false,run=loading?playOnArrival:playing,autocut=false){
    if(!dialog.open||printing||prints.active)return
    const spot=stationAt(t)
    const start=!touring,switching=start||index!==spot.index
    const clock=autocut?then:0
    stop()
    playOnArrival=run
    if(!autocut)ui.fold()
    let target=viewAt(spot.index,spot.seconds,aspect(),reduce.matches)
    show(target,()=>{
       if(switching&&!scrub&&plate?.ratio===target.ratio)dissolve()
       else cancelCut()
       time=clamp(t,0,duration);index=spot.index
       if(aspect()!==target.ratio)target=viewAt(index,spot.seconds,aspect(),reduce.matches)
       plate=target;title=journey[index].name
       touring=visited=true;actors=false;playing=run&&time<duration
       if(start)ui.mode(true)
       ui.progress(time,index,playing)
       scale();render()
       if(!autocut||!playing)wake()
       // A normal cut should not repeat its first frame. Seeking by hand
       // and waiting for a room both restart on a fresh clock.
       if(clock&&performance.now()-clock<120)then=clock
       if(playing)queue()
       for(const id of roomsAhead(index))prepareRoom(id,true).catch(()=>{})
    })
 }
 function next(delta){
    seek(journey[clamp(index+delta,0,journey.length-1)].start)
 }
 function toggle(){
    if(time>=duration)return seek(0,false,true)
    playing=!playing
    ui.progress(time,index,playing)
    then=0;wake()
    if(playing)queue()
 }
 function tour(){
    if(touring||printing||prints.active)return
    tell('')
    if(!warming){model.primeLamps();warming=programs(model.gl)}
    seek(visited&&time<duration?time:0,false,true)
 }
 async function snap(quick){
    if(!editable()||!plate)return
    const serial=++job
    stop();ui.fold();cancelCut()
    if(touring)ui.progress(time,index,false)
    dialog.classList.remove('vf-quiet','vf-clear')
    const shot=copy(plate)
    printing=true
    el('dock').inert=true
    try{
       if(dirty)render()
       tell('正在冲洗照片…',0)
       let result
       try{result=develop(model,stage,frame,shot.ratio,!quick)}
       finally{render()}
       const photo=await result
       if(serial!==job||!dialog.open)return
       tell('')
       prints.show(photo,shot,title,quick)
       el('top').inert=prints.active
    }catch(e){
       if(serial===job&&dialog.open)tell(e.message==='取景超出范围'?'这个取景超出可分享的范围':'生成照片失败，请尝试其他画幅')
    }finally{
       if(serial===job){
          printing=false
          el('dock').inert=prints.active
          if(!prints.active)wake()
       }
    }
 }
 function load(value){
    const p=readCode(value)
    if(!p){tell('无法识别，请检查取景码是否完整');return false}
    if(printing)return false
    if(prints.active)prints.close()
    stop()
    show(p,()=>{
       dialog.classList.remove('vf-clear')
       photograph(p,'远方来信')
    })
    return true
 }
 function restore(){
    if(!location.hash.startsWith('#view='))return
    const p=readCode(location.hash)
    if(!p){notice('取景码无效，已保留当前视角');return}
    if(dialog.open)load(location.hash)
    else enter('photo',p)
 }
 function enter(mode,p){
    if(dialog.open)return
    const current=source()
    if(!current)return
    original=current.scene
    const initial=takeView(model.camera,{...original,berthTime:model.arrival?.elapsed},aspect())
    visited=touring=playing=printing=loading=false;index=time=0
    ui.start()
    document.body.classList.add('inFinder')
    dialog.showModal()
    begin()
    const subjects=!!(original.traveller||original.pilot||original.airborne&&!original.freeFlight)
    if(mode==='tour'){
       // Carry the current view into the opening panorama, just as when
       // changing to the tour from an already open photo.
       plate=initial;frame=original;actors=subjects
       scale();tour()
    }else{
       photograph(initial,current.title,subjects)
       if(p)show(p,()=>photograph(p,'远方来信'))
    }
 }
 function exit(){
    if(!dialog.open)return
    step++;job++
    opening(false)
    tabbing=false
    stop();cancelCut()
    clearTimeout(quietTimer);tell('')
    ui.fold();prints.clear()
    heating.clear()
    if(warming?.length)warming=null
    const lastShot=touring&&plate?.ratio===aspect()?frame:null
    frame=plate=anchor=original=null
    cut.width=cut.height=1
    el('top').inert=el('dock').inert=false
    dialog.classList.remove('touring','vf-quiet','vf-clear','panning')
    dialog.close()
    document.body.classList.remove('inFinder')
    if(location.hash.startsWith('#view=')){
       try{history.replaceState(history.state,'',location.pathname+location.search)}catch{}
    }
    resume(lastShot)
 }
 function escape(){
    if(prints.active)prints.close()
    else if(dialog.classList.contains('vf-clear'))clean()
    else if(!ui.fold(true))exit()
 }
 function key(e){
    e.stopPropagation()
    if(e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return
    const k=e.key.toLowerCase()
    if(k==='escape'){
       e.preventDefault()
       if(!e.repeat)escape()
       return
    }
    if(!editable()||e.target===el('address'))return
    if(k==='tab'&&dialog.classList.contains('vf-clear'))clean()
    if(dialog.classList.contains('vf-clear')&&k==='enter'){e.preventDefault();clean();return}
    if(e.target.type==='range'&&/^(arrow|home|end|page)/.test(k))return
    if(!touring&&lens.downKey(e)){e.preventDefault();return}
    const action=k==='i'?clean:k==='v'?freeze:k==='o'?tour:k==='k'?()=>snap(true):
       !touring?null:k===' '?toggle:k==='arrowleft'?()=>next(-1):k==='arrowright'?()=>next(1):null
    if(action){e.preventDefault();if(!e.repeat)action()}
 }
 // A hidden transport button or an inert panel may leave focus on the
 // document for a frame. The modal still owns shortcuts in that interval.
 window.addEventListener('keydown',event=>{
    if(!dialog.open)return
    wake(event);key(event)
 },true)
 dialog.addEventListener('cancel',e=>{e.preventDefault();escape()})
 for(const type of ['pointermove','pointerdown','focusin'])dialog.addEventListener(type,wake)
 window.addEventListener('hashchange',restore)
 window.addEventListener('resize',()=>{
    if(!dialog.open||!plate)return
    cancelCut()
    if(touring)plate=viewAt(index,stationAt(time).seconds,aspect(),reduce.matches)
    scale();render()
 })
 document.addEventListener('visibilitychange',()=>{
    if(!dialog.open)return
    lens.clear()
    cancelAnimationFrame(raf);raf=then=0
    if(!document.hidden){change();wake()}
 })
 return {enter,exit,restore,get active(){return dialog.open}}
}
