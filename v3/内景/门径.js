import {Vector3} from 'three'
import {harbourGate,wing,spiral,engine,sea} from './地脉.js'
import {gate,unitM,inPortal,southMouth,world,shrine,memorial,crystal,sanctum,deckWidth,route,corridor} from '../中轴.js'

const {min,max,PI}=Math
const deck=world([0,crystal.y+sanctum.deck,0])[1]
const [meadowX,meadowY,meadowZ]=world(shrine(0,0,memorial.stop))
const [headX,,headZ]=world(route[0])
const [stoneX,,stoneZ]=world(shrine(0,0,memorial.face))
const {x:slabX,z:slabZ}=sanctum.console
// Aim at the open paving just in front of the inscription on arrival.
// The bridge is narrower than the terrace, so keep well inside its rim.
export const consoleBearing=(x,z)=>180-Math.atan2((slabX-3.28)/unitM-x,z-(slabZ+4.6)/unitM)*180/PI
export function nearParty(w){
 if(w.paired||w.nav?.room)return 1
 if(!w.at)return 0
 const {x,y,z}=w.at
 const margin=max(Math.abs(x-headX)-.89,Math.abs(y-meadowY)-.47,z-headZ-.42,14.28-z)
 const t=min(1,max(0,1-margin/1.35))
 return t*t*(3-2*t)
}
export const destinations=[
 {id:'grove',name:'巨树庭园',x:gate.x/unitM,z:gate.z/unitM,subtitle:'走过南塔石桥。穿过拱廊，跟着园丁去树下。',spawn:[headX,headZ,178.83,meadowY,-6,.50]},
 {id:'heart',name:'飞行石中枢',x:0,z:0,room:'heart',subtitle:'沿石桥走近蓝光。右手边的黑石上，刻着古老的文字。',spawn:[-.106,5.08,179,deck,-11.8,.534]}
].map(p=>({...p,layer:'upper',vista:true,fastTravel:true}))
export const toMeadow={room:'grove',spawn:[meadowX,meadowZ,180+memorial.angle*180/PI,meadowY,-8,.54]}
export const toBridge={room:'heart',spawn:[0,sanctum.entrance/unitM,180,deck,-6,.518]}
export const calls={descend:'前往中枢',ascend:'返回庭园',console:'轻触黑石'}
export function actionAt(w){
 if(!w||w.leap||w.visit||!w.nav.room)return ''
 const {x,y,z}=w.at
 if(w.nav.room==='grove'){
   return Math.abs(y-meadowY)<.22&&Math.hypot(x-stoneX,z-stoneZ)<1.95?'descend':''
 }
 if(Math.abs(y-deck)>.19)return ''
 if(z>9.42&&z<10.5&&Math.abs(x)<.64)return 'ascend'
 return Math.hypot(x-slabX/unitM,z-slabZ/unitM)<.91?'console':''
}
export function roomTitle(w){
 const {x,y,z}=w.at
 if(w.nav.room==='heart')return wing(w.at)
 if(w.nav.room==='grove'){
   if(Math.hypot(x-stoneX,z-stoneZ)<2.41)return '巨树之下'
   const [u,d]=inPortal(x*unitM,z*unitM)
   return Math.abs(u)<7&&d<corridor?'南塔拱廊':'巨树庭园'
 }
 return Math.abs(x-headX)<.61&&z<19.45&&z>15.6&&Math.abs(y-meadowY)<.37?'南塔石桥':''
}

// Hysteresis keeps a step on the sill from flipping rooms twice. Never
// reset the skeleton or its phase when walking through the shared doorway.
export function threshold({x,y,z},room){
 if(harbourGate(x,y,z)){
    const r=Math.hypot(x,z)
    if(r>28.87&&r<30.31){
       if(!room&&r<29.59)return 'heart'
       if(room==='heart'&&r>29.76)return 'dock'
    }
 }
 if(room==='heart'||!southMouth(x,y,z))return
 const [u,d]=inPortal(x*unitM,z*unitM)
 if(Math.abs(u)>gate.width/2+.14)return
 if(!room&&d>.78)return 'grove'
 if(room==='grove'&&d<-.41)return 'outside'
}

// When a glider clears the edge, return to sound paving close to the
// departure point, facing down the bridge. Do not intersect the keel.
export function recovery(w){
 const nav=w.nav
 if(nav.room==='grove'){
    if(w.at.y>meadowY-.67)return
    return {chart:nav,spot:new Vector3(meadowX,nav.probe(meadowX,meadowZ,meadowY),meadowZ),heading:PI+memorial.angle}
 }
 if(w.at.y>deck-1.26)return
 // The winding stair crosses the final bridge in plan. Use the height
 // and side of the last planted foot to avoid skipping an entire tier.
 const p=w.lastFlight
 if(p){
    const upper=sea(engine),low=p.y<deck+.16&&Math.abs(p.x)<.64
    const a=Math.atan2(Math.abs(p.x),spiral.z/unitM-p.z),s=p.x<0?-1:1
    const r=spiral.r/unitM,t=min(1,max(0,(a-spiral.a)/(PI-spiral.a*2)))
    const h=low?deck:upper+(deck-upper)*t
    const x=low?0:s*r*Math.sin(a)
    const z=low?min(19.1,max(10.94,p.z)):(spiral.z/unitM-r*Math.cos(a))
    const y=nav.probe(x,z,h,.063,.078)
    if(Number.isFinite(y)&&nav.safe(x,z,y,.072)&&!nav.contact(x,y,z,.068)){
       const heading=low?PI:s*(PI*.5-a)+(w.outbound?PI:0)
       return {chart:nav,spot:new Vector3(x,y,z),heading}
    }
 }
 const z=max(2.5,min(9.89,w.leapStartZ??w.at.z))
 for(const dz of [0,.23,-.23,.46,-.46,1,-1]){
    const v=z+dz,limit=deckWidth(v*unitM)/unitM-.21
    for(const x of [max(-limit,min(limit,w.at.x)),0]){
       const h=nav.probe(x,v,deck,.05,.06)
       if(Number.isFinite(h)&&nav.safe(x,v,h,.077)&&!nav.contact(x,h,v,.09)){
          return {chart:nav,spot:new Vector3(x,h,v),heading:PI}
       }
    }
 }
 return {chart:nav,spot:new Vector3(0,deck,7.95),heading:PI}
}
