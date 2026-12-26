import {Vector3,CatmullRomCurve3,MathUtils} from 'three'
import {hilltop,level,basins,edge,causeway} from './水系.js'

const deg=Math.PI/180
// Open map stops, independent of the V2 journal achievements. A returning
// player's 20 discoveries, awards and 10 crystals keep their old meaning.
export const shoreSeat=[.73,28.46,179,32.119,22,.529]
export const visits=[
 {id:'cistern',name:'沉城水庭',x:.42,z:26.36,subtitle:'右前方有小兽在饮水。轻触「望向水下」，看鱼群游过旧街。',spawn:shoreSeat},
 {id:'outpost',name:'临云塔',x:hilltop()[0],z:hilltop()[1],subtitle:'鼓翼机旁有两盏星灯，沿灯间的石阶下去就是望云室。',spawn:[...hilltop(-.056,.397),180+causeway/deg,32.548,6.1,.574]}
].map(p=>({...p,layer:'upper',vista:true,fastTravel:true}))

export function waterSide({x,y,z}){
 const b=basins[0],d=.731
 return y>=31.957&&y<32.38&&z>b.z0-d&&z<b.z1+d&&x>b.x0-d&&x<b.x1+d&&edge(b,x,z)<d
}
export function district({x,y,z}){
 if(y<31.88)return ''
 if(waterSide({x,y,z}))return '沉城水庭'
 if(Math.hypot(x-visits[1].x,z-visits[1].z)<3.3){
    const depth=(x-visits[1].x)*Math.sin(causeway)+(z-visits[1].z)*Math.cos(causeway)
    return y<32.34&&depth>.32?'望云室':'临云塔'
 }
 if(Math.abs(x*Math.cos(causeway)-z*Math.sin(causeway))<.86&&
    x*Math.sin(causeway)+z*Math.cos(causeway)>33.269)return '绕根悬桥'
 return ''
}

// A look into the pool on foot. The same free camera street is accessible
// on touch devices without a keyboard. The traveller stays on the bank.
const paths=rows=>[0,3].map(index=>new CatmullRomCurve3(rows.map(row=>new Vector3(...row.slice(index,index+3))),false,'catmullrom',.397))
const [inward,tilt]=paths([
 [.63,33.015,28.047, 7,34,1.051],
 [.624,32.861,27.383, 8,53,1.15],
 [.512,31.825,26.857, 9,48,1.223],
 [.233,30.64,26.616, 8,31,1.207],
 [-.27,29.617,26.65, 4,22,1.119],
 [-.673,28.361,26.799, -2,12,1.127],
 [-.706,27.16,26.761, -5,3,1.196],
 [-.526,25.981,26.32, -9,-6,1.24],
 [-.152,24.74,25.779, -3,-18,1.296],
 [.144,23.318,25.36, 9,-38,1.315],
 [.152,21.98,25.207, 18,-59,1.318],
 [-.064,20.7,25.355, 22,-72,1.273],
 [-.175,20.054,25.453, 24,-77.5,1.21]
])
function above(view){
 const a=view.az*deg,b=view.el*deg,d=view.distance
 return {pos:new Vector3(...view.focus).add(new Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(d)),
    lens:new Vector3(view.az,view.el,view.span/d)}
}
const clamp=MathUtils.clamp
function interpolate(a,b,t){
 const u=MathUtils.smoothstep(t,0,1)
 const da=(b.lens.x-a.lens.x)*deg
 const x=a.lens.x+Math.atan2(Math.sin(da),Math.cos(da))*u/deg
 const lens=a.lens.clone().lerp(b.lens,u)
 lens.x=x
 return {pos:a.pos.clone().lerp(b.pos,u),lens}
}
export function gaze(w,still,blend){
 if(w.gaze){
    if(still||!w.gaze.sample)w.gaze=null
    else if(blend&&(w.gaze.sample.pos.y<level-2.3||w.gaze.manual||w.gaze.remote)){
       // From a hundred metres below the park, avoid a high-speed
       // reverse ride and a forced turn away from a manual view.
       blend(721)
       w.gaze=null
    }
    else if(!w.gaze.back)w.gaze.back={t:w.clock,start:w.gaze.sample}
 }else{
    // From the inlet or the far side of the street a straight line to
    // the descent would pass through a column or the flood parapet.
    const remote=!!w.at&&Math.hypot(w.at.x-shoreSeat[0],w.at.z-shoreSeat[1])>1.22
    if(remote&&!still)blend?.(683)
    w.gaze={start:w.clock-(remote?1.53:0),still,remote}
 }
}
// Hold the tour where the viewer takes over. The traveller's bearing
// on shore never changes, even after a full turn below the surface.
export function steerGaze(w,az=0,el=0,factor=1,depth=0){
 const q=w?.gaze
 if(!q)return false
 if(q.back||q.u===undefined)return true
 q.manual=true
 q.u=clamp(q.u+depth*.162,0,1)
 q.turn=(q.turn||0)+az/deg
 q.pitch=clamp((q.pitch||0)+el/deg,-85-tilt.getPoint(q.u).y,85-tilt.getPoint(q.u).y)
 q.scale=clamp((q.scale||1)*factor,.42,1.39)
 return true
}
export function onShore(view){
 const w=view.traveller,q=w?.gaze
 if(!q)return view
 const normal=above(view)
 q.origin??=normal
 const t=w.clock-q.start
 let shot
 const entry={pos:inward.getPoint(0),lens:tilt.getPoint(0)}
 if(q.back){
    const k=w.clock-q.back.t
    if(k>1.86){w.gaze=null;return view}
    const start=q.back.start
    const lift={pos:new Vector3(.21,level+.547,26.51),lens:new Vector3(5,51,1.14)}
    shot=k<1.024?interpolate(start,lift,k/1.024):interpolate(lift,normal,(k-1.024)/.836)
 }else if(t<1.53&&!q.still){
    shot=interpolate(q.origin,entry,t/1.53)
 }else{
    // Look down the street, then up through the silver shoals. Stay
    // under the vault until the visitor moves, pans or goes ashore.
    const progress=clamp((t-1.53)/17.53,0,1)
    const u=q.u=q.manual?q.u:q.still?.369:.5-.5*Math.cos(progress*Math.PI)
    shot={pos:inward.getPoint(u),lens:tilt.getPoint(u)}
    if(q.manual){
       shot.lens.x+=q.turn
       shot.lens.y=clamp(shot.lens.y+q.pitch,-85,85)
       shot.lens.z*=q.scale
    }
 }
 q.sample=shot
 const {pos,lens}=shot,a=lens.x*deg,b=lens.y*deg
 const focus=[pos.x-Math.sin(a)*Math.cos(b),pos.y-Math.sin(b),pos.z-Math.cos(a)*Math.cos(b)]
 return {...view,az:lens.x,el:lens.y,focus,distance:1,span:clamp(lens.z,.51,1.6),diving:true}
}
