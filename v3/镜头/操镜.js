import {clamp,translate,turn} from './构图.js'
import {viewport} from '../../v2/屏幕.js'

const direction=new Set(['KeyW','KeyS','KeyA','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'])

// Apply only the distance since the last pointer event. Adding or losing a
// finger re-anchors the gesture without changing the camera.
export function tripod(field,desk){
 const fingers=new Map(),keys=new Set()
 let moving=false
 function clear(){
    for(const id of fingers.keys())if(field.hasPointerCapture(id))field.releasePointerCapture(id)
    fingers.clear();keys.clear()
 }
 function hands(){
    const [a,b]=fingers.values()
    if(!b)return {...a,d:0}
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}
 }
 function down(e){
    if(desk.touch()||!desk.photo()||fingers.size>=2)return
    if(fingers.size===0)moving=e.button!==0||e.shiftKey||desk.pan()
    field.setPointerCapture(e.pointerId)
    fingers.set(e.pointerId,viewport.point(e))
 }
 function move(e){
    const point=fingers.get(e.pointerId)
    if(!point)return
    const a=hands()
    Object.assign(point,viewport.point(e))
    const b=hands(),dx=b.x-a.x,dy=b.y-a.y
    const p=desk.photo()
    if(!p)return
    if(moving||fingers.size>1){
       const unit=p.height/desk.height()
       translate(p,-dx*unit,dy*unit,0)
       if(a.d>8&&b.d>8)desk.zoom(b.d/a.d)
    }else turn(p,-dx*.22,dy*.18)
    desk.change()
 }
 field.addEventListener('pointerdown',down)
 field.addEventListener('pointermove',move)
 for(const type of ['pointerup','pointercancel','lostpointercapture']){
    field.addEventListener(type,e=>fingers.delete(e.pointerId))
 }
 field.addEventListener('contextmenu',e=>e.preventDefault())
 field.addEventListener('wheel',e=>{
    if(!desk.photo())return
    e.preventDefault()
    const pixels=e.deltaY*(e.deltaMode===1?18:e.deltaMode===2?viewport.height:1)
    desk.zoom(Math.exp(-clamp(pixels,-200,200)*.0018))
 },{passive:false})
 field.addEventListener('dblclick',()=>{if(desk.photo())desk.reset()})
 function downKey(e){
    if(!direction.has(e.code)||!desk.photo())return false
    keys.add(e.code);desk.change()
    return true
 }
 window.addEventListener('keyup',e=>keys.delete(e.code))
 window.addEventListener('blur',clear)
 function step(dt){
    const p=desk.photo()
    if(!p||!keys.size)return false
    const on=name=>Number(keys.has(name))
    const x=on('KeyD')-on('KeyA'),y=on('KeyE')-on('KeyQ'),z=on('KeyW')-on('KeyS')
    const u=on('ArrowLeft')-on('ArrowRight'),v=on('ArrowDown')-on('ArrowUp')
    if(!x&&!y&&!z&&!u&&!v)return false
    const speed=dt*(on('ShiftLeft')||on('ShiftRight')?2.4:.62)
    const f=clamp(p.height,.24,36)*speed/Math.max(1,Math.hypot(x,y,z))
    if(x||y||z)translate(p,x*f,y*f,z*f)
    if(u||v)turn(p,u*speed*66,v*speed*53)
    return true
 }
 return {clear,downKey,step}
}
