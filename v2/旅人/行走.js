// Camera-space input for the same walk cycle. A light push on a stick
// shortens the step. Drag on the scene with the other thumb to look around.
const $=id=>document.getElementById(id)
const clamp=(v,l=0,h=1)=>Math.min(h,Math.max(l,v))
const keyboard=new Set(['KeyW','KeyS','KeyA','KeyD','ShiftLeft','ShiftRight','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyQ','KeyE'])
export function motionInput(actions){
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
    id=null;axisX=axisY=0;prev=0
    thumb.style.transform=''
    stick.classList.remove('steer')
 }
 function down(e){
    if(!active)return false
    const k=e.code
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
    const x=(e.clientX-frame.left-frame.width/2)/r
    const y=(e.clientY-frame.top-frame.height/2)/r
    const m=Math.hypot(x,y),speed=clamp((m-.123)/.858)
    const u=x/(m||1),v=y/(m||1)
    axisX=u*speed;axisY=-v*speed
    thumb.style.transform='translate('+u*r*Math.min(1,m)+'px,'+v*r*Math.min(1,m)+'px)'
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
 dash.onclick=()=>{enable(!sprinting);actions.resume()}
 window.addEventListener('keyup',e=>held.delete(e.code))
 window.addEventListener('blur',reset)
 document.addEventListener('visibilitychange',reset)
 const curve=v=>Math.sign(v)*clamp((Math.abs(v)-.153)/.814)
 function poll(R,dt){
    let x=axisX+on('KeyD','ArrowRight')-on('KeyA','ArrowLeft')
    let y=axisY+on('KeyW','ArrowUp')-on('KeyS','ArrowDown')
    let rotate=on('KeyQ')-on('KeyE'),run=sprinting||!!on('ShiftLeft','ShiftRight')
    // A connected standard pad may take over without a mode switch.
    if(navigator.getGamepads)try{
       const pad=Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.mapping==='standard')
       if(pad){
          const key=i=>!!pad.buttons[i]?.pressed
          x+=curve(pad.axes[0]||0);y-=curve(pad.axes[1]||0)
          run||=key(0)||key(7)
          const buttons=Number(key(2))+2*Number(key(11))+4*Number(key(3))
          if(buttons&1&&!(prev&1))actions.swap()
          if(buttons&2&&!(prev&2))actions.center()
          if(buttons&4&&!(prev&4))actions.ride?.()
          prev=buttons
          R.orbit(-2.77*dt*curve(pad.axes[2]||0),1.74*dt*curve(pad.axes[3]||0))
       }
    }catch{}
    R.step(dt,{x,y,rotate,run})
 }
 return {poll,down,reset,activate(v){active=v;reset();enable(false)}}
}
