import {forecast} from '../四时.js'

const D=Math.PI/180
const rooms=['sky','water','grove','heart']
const weather=['hour','night','cloud','rain','wet','arc']
const tag='#view=',prefix='LP1.'
export const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
const within=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b
const wrap=a=>a-360*Math.floor((a+180)/360)

// A view is independent of the travellers, the viewport, and the simulation.
// Height is the vertical field at the focal plane in world units. In a
// portrait chase both actor framing offsets are already in the projection.
export function takeView(camera,scene,ratio){
 const p=camera.projectionMatrix.elements
 const distance=camera.isPerspectiveCamera?scene.distance:0
 const focus=camera.position.clone()
 if(distance)focus.addScaledVector(camera.getWorldDirection(focus.clone()),distance)
 else{
    focus.fromArray(scene.focus)
    const v=focus.clone()
    focus.addScaledVector(v.set(1,0,0).applyQuaternion(camera.quaternion),(camera.left+camera.right)/2)
    focus.addScaledVector(v.set(0,1,0).applyQuaternion(camera.quaternion),(camera.top+camera.bottom)/2)
 }
 const time=scene.time??0
 const room=(scene.traveller||scene.pilot)?.nav?.room
 return {
    focus:focus.toArray(),distance,height:2*(distance||1)/p[5],ratio,
    az:wrap(scene.az),el:scene.el,shiftX:distance?p[8]:0,shiftY:distance?p[9]:0,
    time,skyTime:scene.skyTime??time,sun:scene.sun??48,climate:{...(scene.climate||forecast('sun'))},
    berthTime:scene.berthTime??0,denTime:-1,hero:!!scene.hero,room:room|| (scene.diving?'water':'sky')
 }
}
// The arcade is visible through the north gate even if the lens has
// not yet crossed the threshold. An ordinary panorama needs neither room.
export function roomForView(p){
 if(!p)return null
 if(p.room==='heart'||p.room==='grove')return p.room
 return p.room==='sky'&&p.distance&&p.focus[2]<-21&&Math.abs(p.focus[0])<8?'heart':null
}
export function compose(p){
 return {
    i:-1,focus:p.focus,az:p.az,el:p.el,span:p.height*Math.min(p.ratio,1),distance:p.distance,
    berthTime:p.berthTime,denTime:p.denTime,
    optics:[p.shiftX,p.shiftY],moveX:0,moveY:0,hero:p.hero,diving:p.room==='water',
    time:p.time,skyTime:p.skyTime,sun:p.sun,climate:{...p.climate},plain:false,dt:0,live:true
 }
}

export function turn(p,h,v){
 p.az=wrap(p.az+h)
 p.el=clamp(p.el+v,-89.45,89.45)
}
// Camera plane translation and ground-relative dolly. No mutable references
// are shared with the scene when moving the tripod.
export function translate(p,right,up,forward){
 const a=p.az*D,b=p.el*D
 const z=forward+up*Math.sin(b)
 const [x,y,w]=p.focus
 p.focus=[
   clamp(x+right*Math.cos(a)-z*Math.sin(a),-224,224),
   clamp(y+up*Math.cos(b),-114,190),
   clamp(w-right*Math.sin(a)-z*Math.cos(a),-224,224)
 ]
}
export function opticalZoom(p,factor){
 if(!(factor>0))return
 p.height=p.distance?clamp(p.height/factor,p.distance*.105,p.distance*4.85):clamp(p.height/factor,1.2,355)
}
export function fit(w,h,ratio){
 const width=Math.max(1,Math.min(w,Math.round(h*ratio)))
 const height=Math.max(1,Math.min(h,Math.round(w/ratio)))
 return {width,height,x:Math.round((w-width)/2),y:Math.round((h-height)/2)}
}
// The full frame, multisample targets and the encoder coexist briefly.
// Leave memory for the scene on small phones even with a large GL limit.
export function edgeLimit(glMax,device){
 const ram=device.deviceMemory
 if(ram>0&&ram<=2)return Math.min(glMax,1920)
 const appleTouch=device.maxTouchPoints>1&&/iPhone|iPad|iPod|MacIntel/.test(device.platform||'')
 return (ram>0&&ram<=4)||appleTouch?Math.min(glMax,2560):glMax
}
export function exportSize(ratio,limit){
 const max=Math.min(3840,limit)
 const h=Math.min(max,max/ratio,Math.sqrt(8700000/ratio))
 const width=Math.max(2,Math.round(h*ratio))
 return [width,Math.max(2,Math.min(Math.round(h),Math.floor(8700000/width)))]
}

// A fixed-length list of decimal fields with a version, no arbitrary state.
// Leave the original query (including local tooling switches) out of links.
function valid(p){
 return rooms.includes(p.room)&&Array.isArray(p.focus)&&p.focus.length===3&&
   p.focus.every(n=>within(n,-260,260))&&within(p.az,-180,180)&&within(p.el,-90,90)&&
   within(p.ratio,.12,8)&&within(p.distance,0,480)&&within(p.height,.00001,980)&&
   (p.distance===0?p.height>=.08:p.distance>=.004&&within(p.height/p.distance,.02,20))&&
   within(p.shiftX,-2,2)&&within(p.shiftY,-2,2)&&within(p.sun,-360,360)&&
   within(p.berthTime??0,0,31536000)&&within(p.denTime??-1,-1,10)&&
   within(p.time,0,31536000)&&within(p.skyTime,0,31536000)&&
   weather.every(k=>within(p.climate?.[k],0,1))
}
export function codeFor(p){
 if(!valid(p))throw Error('取景超出范围')
 const values=[rooms.indexOf(p.room),+!!p.hero,...p.focus,p.az,p.el,p.distance,p.height,p.ratio,p.shiftX,p.shiftY,
   p.sun,p.time,p.skyTime,p.berthTime??0,p.denTime??-1,...weather.map(k=>p.climate[k])]
 return prefix+values.map(n=>Number(n.toFixed(6))).join('~')
}
export function extractCode(input){
 if(typeof input!=='string'||input.length>2048)return ''
 const s=input.trim()
 if(s.startsWith(prefix))return s
 if(s.startsWith(tag))return s.slice(tag.length)
 if(!/^https?:\/\//i.test(s))return ''
 try{const hash=new URL(s).hash;return hash.startsWith(tag)?hash.slice(tag.length):''}catch{return ''}
}
export function readCode(input){
 const text=extractCode(input)
 if(!text.startsWith(prefix)||text.length>402)return null
 const fields=text.slice(prefix.length).split('~')
 if(fields.length!==17+weather.length||fields.some(f=>!(/^-?\d{1,8}(?:\.\d{1,6})?$/.test(f))))return null
 const [room,hero,x,y,z,az,el,distance,height,ratio,shiftX,shiftY,sun,time,skyTime,berthTime,denTime,...sky]=fields.map(Number)
 if(!Number.isInteger(room)||(hero!==0&&hero!==1))return null
 const p={room:rooms[room],hero:!!hero,focus:[x,y,z],az,el,distance,height,ratio,shiftX,shiftY,sun,time,skyTime,berthTime,denTime,
   climate:Object.fromEntries(weather.map((key,i)=>[key,sky[i]]))}
 return valid(p)?p:null
}
export function linkFor(p,source){
 const url=new URL(source),code=codeFor(p)
 return /^https?:$/.test(url.protocol)?url.origin+url.pathname+tag+code:code
}
