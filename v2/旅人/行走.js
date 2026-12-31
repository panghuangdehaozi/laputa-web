// Camera-space input for the same walk cycle. A light push on a stick
// shortens the step. Drag on the scene with the other thumb to look around.
import {steerGaze} from '../../v3/水庭漫游.js'
import {viewport} from '../屏幕.js'
const $=id=>document.getElementById(id)
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const keyboard=new Set(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE'])
export function motionInput(actions){
 const leap=$('jump'),descend=$('descend')
 let pointer=null,lower=null,buttonJump=false,tap=false
 function push(){
    if(!active)return
    actions.resume()
    tap=true
 }
 const held=new Set(),stick=$('stick'),thumb=$('thumb'),dash=$('dash')
 let id=null,axisX=0,axisY=0,sprinting=false,active=false
 let prev=0
 const on=(a,b)=>held.has(a)||held.has(b)?1:0
 const enable=v=>{
    sprinting=v
    dash.setAttribute('aria-pressed',String(sprinting))
 }
 function reset(){
    held.clear()
    pointer=lower=null;buttonJump=tap=false
    leap.classList.remove('pressed')
    descend.classList.remove('pressed')
    id=null;axisX=axisY=0;prev=0
    thumb.style.transform=''
    stick.classList.remove('steer')
 }
 function down(e){
    if(!active)return false
    const k=e.code
    if(k==='Space'||e.key===' '){
       if(!e.repeat&&!held.has('Space'))push()
       held.add('Space')
       return true
    }
    if(keyboard.has(k)){
       if(!held.has(k)&&!k.startsWith('Shift'))actions.resume()
       held.add(k)
       return k!=='ShiftRight'&&k!=='ShiftLeft'
    }
    if(k==='KeyC'){if(!e.repeat)actions.swap();return true}
    if(k==='KeyR'||k==='Digit0'){if(!e.repeat)actions.center();return true}
    return false
 }
 function joystick(e){
    if(e.pointerId!==id)return
    const frame=stick.getBoundingClientRect(),r=frame.width*.342
    const point=viewport.point(e),corner=viewport.origin(frame)
    const x=(point.x-corner.x-frame.width/2)/r
    const y=(point.y-corner.y-frame.height/2)/r
    const m=Math.hypot(x,y),speed=clamp((m-.123)/.858)
    const u=x/(m||1),v=y/(m||1)
    axisX=u*speed;axisY=-v*speed
    thumb.style.transform='translate('+u*r*Math.min(1,m)+'px,'+v*r*Math.min(1,m)+'px)'
 }
 // Cancel native flings so Chromium won't consume the next HUD tap.
 for(const type of ['touchstart','touchmove']){
    stick.addEventListener?.(type,e=>e.preventDefault(),{passive:false})
 }
 stick.onpointerdown=e=>{
    if(id!==null||!active)return
    id=e.pointerId;stick.setPointerCapture(id)
    stick.classList.add('steer')
    joystick(e);actions.resume()
 }
 stick.onpointermove=joystick
 stick.onlostpointercapture=stick.onpointercancel=stick.onpointerup=e=>{
    if(e.pointerId!==id)return
    id=null;axisX=axisY=0;thumb.style.transform='';stick.classList.remove('steer')
 }
 stick.oncontextmenu=e=>e.preventDefault()
 leap.onpointerdown=e=>{
    if(pointer!==null||!active)return
    pointer=e.pointerId
    leap.setPointerCapture(pointer)
    leap.classList.add('pressed')
    push()
 }
 leap.onpointerup=leap.onpointercancel=leap.onlostpointercapture=e=>{
    if(e.pointerId!==pointer)return
    pointer=null
    leap.classList.remove('pressed')
 }
 leap.oncontextmenu=e=>e.preventDefault()
 leap.onclick=e=>{if(!e.detail&&e.pointerType!=='touch')push()}
 // Independent contacts allow the left thumb to keep steering. Like Q
 // and E, holding both vertical controls cancels until one is released.
 descend.onpointerdown=e=>{
    if(!active||descend.hidden||lower!==null)return
    lower=e.pointerId
    descend.setPointerCapture(lower)
    descend.classList.add('pressed')
    actions.resume()
 }
 descend.onpointerup=descend.onpointercancel=descend.onlostpointercapture=e=>{
    if(e.pointerId!==lower)return
    lower=null
    descend.classList.remove('pressed')
 }
 descend.oncontextmenu=e=>e.preventDefault()
 dash.onclick=()=>{enable(!sprinting);actions.resume()}
 window.addEventListener('keyup',e=>held.delete(e.key===' '?'Space':e.code))
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 const curve=v=>Math.sign(v)*clamp((Math.abs(v)-.153)/.814)
 function poll(R,dt,blockPad=false){
    let x=axisX+on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')
    let y=axisY+on('KeyW','ArrowUp')-on('KeyS','ArrowDown')
    let rotate=on('KeyQ')-on('KeyE'),run=sprinting||!!on('ShiftLeft','ShiftRight')
    let padHeld=false,looking=false
    // A connected standard pad may take over without a mode switch.
    let pad
    if(!blockPad&&navigator.getGamepads)try{
       pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')
    }catch{} // Gamepad access can be disabled by the embedding page.
    if(pad){
       const key=i=>!!pad.buttons[i]?.pressed
       x+=curve(pad.axes[0]||0);y-=curve(pad.axes[1]||0)
       run||=key(7)||key(10)
       padHeld=key(0)
       if(padHeld&&!buttonJump)push()
       const buttons=Number(key(2))+2*Number(key(11))+4*Number(key(3))
       if(buttons&1&&!(prev&1))actions.swap()
       if(buttons&2&&!(prev&2))actions.center()
       if(buttons&4&&!(prev&4))actions.ride?.()
       prev=buttons
       const pan=curve(pad.axes[2]||0),tilt=curve(pad.axes[3]||0)
       looking=!!(pan||tilt)
       if(looking&&steerGaze(R.hero,-2.77*dt*pan,1.74*dt*tilt))looking=false
       else R.orbit(-2.77*dt*pan,1.74*dt*tilt)
    }else prev=0
    if(rotate&&steerGaze(R.hero,0,0,1,rotate*dt))rotate=0
    buttonJump=padHeld
    const jump=held.has('Space')||pointer!==null||padHeld,active=!!(x||y||rotate||jump||tap||looking)
    R.step(dt,{x,y,rotate,run,jump,jumpTap:tap})
    tap=false
    return active
 }
 const flight={
    get x(){return axisX},get z(){return axisY},
    get climb(){return Number(pointer!==null)-Number(lower!==null)},get boost(){return sprinting}
 }
 return {poll,down,reset,flight,activate(v,flying=false){active=v;descend.hidden=!v||!flying;reset();enable(false)}}
}
