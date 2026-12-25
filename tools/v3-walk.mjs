import {stepAt,stations,world,portal,shrine,crystal,sanctum} from '../v3/中轴.js'
import {destinations,toMeadow,toBridge} from '../v3/内景/门径.js'

import {hilltop,causeway,observatory} from '../v3/水系.js'
import {visits} from '../v3/水庭漫游.js'
import {berthEntry,spoke,dock,engine,deck as stoneDeck,sea} from '../v3/内景/地脉.js'
const {end:E,forest:F}=stations
function stroll(title,s,yaw,pitch,arm,seconds,options={}){
 const [x,y,z]=world(stepAt(s)),[u,,v]=world(stepAt(s+7))
 const heading=Math.atan2(u-x,v-z)
 const spawn=[x,z,heading*180/Math.PI+yaw,y,pitch,arm]
 return {title,entry:{room:'grove',spawn},heading,seconds,...options}
}
function heart(title,x,z,angle,pitch,arm,options={}){
 return {title,entry:{room:'heart',spawn:[x,z,angle,toBridge.spawn[3],pitch,arm]},...options}
}
function turn(title,from,to,arm,room='grove'){
 const [x,y,z]=world(from),deg=180/Math.PI
 const a=to[0]-from[0],b=to[2]-from[2]
 const pitch=Math.atan2(to[1]-from[1]-1.4,Math.hypot(a,b))*deg
 const spawn=[x,z,Math.atan2(a,b)*deg,y,Math.max(-12,-pitch),arm]
 return {title,entry:{room,spawn},up:Math.min(0,(12-pitch)/deg)}
}
const deck=crystal.y+sanctum.deck
const degree=180/Math.PI
const hill=([x,z,h])=>{
 const [u,v]=hilltop(x,z)
 return [u,observatory.base+h,v]
}
const under=([x,y,z])=>world([x,y+crystal.y,z])
const offset=(title,x,z,y,angle,pitch,extra={})=>({
 title,entry:{layer:'upper',spawn:[...hilltop(x,z),causeway*degree+angle,y,pitch,.46]},...extra
})
const frame=(project,eye,target,fov=50)=>({eye:project(eye),target:project(target),fov})
const shrineFrame=(from,to,fov)=>frame(p=>world(shrine(...p)),from,to,fov)
const indoor=(title,x,z,y,angle,pitch,extra={})=>({
 title,entry:{room:'heart',spawn:[x,z,angle,y,pitch,.61]},...extra
})
const solar=(r,h)=>under([-r*Math.sin(spoke),dock+h,-r*Math.cos(spoke)])
// The distances refer to the measured walk, not camera coordinates.
// The children use their normal gait, follow behaviour and ground survey.
export const tour=[
 {title:'南塔石桥',entry:destinations[0]},
 stroll('跟上园丁',F-30,0,-8,.568,1.38),
 stroll('白塔里的森林',F+16,6,-8,.47,1.42),
 turn('透过玻璃穹顶',shrine(14,0,76),shrine(50,97,36),.48),
 stroll('花间小径',E-16,20,-6.5,.58,2.1,{boy:true}),
 {title:'树根间的碑',entry:toMeadow,up:-.096},
 stroll('斜阳穿过林梢',E-24,9,-9,.51,1.67,{dusk:true}),
 {title:'回望南塔',entry:(()=>{
    const [x,y,z]=world(stepAt(E-12)),[u,,v]=world(stepAt(F+8))
    return {room:'grove',spawn:[x,z,Math.atan2(u-x,v-z)*180/Math.PI,y,3,.57]}
 })(),dusk:true,up:-.12,yaw:-.04},
 {title:'半球深处的石门',entry:toBridge},
 {title:'飞行石中枢',entry:destinations[1]},
 heart('黑石的铭文',-.07,3.815,156.5,-6.5,.462,{boy:true}),
 heart('根隙间的蓝光',-.2,2.84,161,-10,.514,{up:-.459}),
 turn('拱窗下的日光',portal(.5,0,20.78),portal(-3.36,1.98,25.4),.42),
 turn('林隙间的巨树',shrine(-3,0,90),shrine(-15,11,55),.63),
 turn('碑前的浅水',shrine(-3.08,0,63.07),shrine(.41,-.19,61.84),.417),
 turn('回望中枢石门',[.46,deck,99],[0,deck+3.24,109],.61,'heart'),
 {title:'花径上的小蜜蜂',entry:visits[1]},
 offset('踏着阳光上楼',1.286,.136,32.082,180,-4,{seconds:2.47,run:true,boy:true}),
 offset('窗台外的云海',1.286,2.275,32.148,0,4),
 offset('望云室的星轨仪',1.661,1.564,32.085,166,2,{
   bench:true,seconds:7.6,...frame(hill,[1.75,1.837,.215],[1.386,1.348,.147],64)
 }),
 // A continuously walking keeper can be at different points on the
 // path. Choose this lens relative to the real joints, wherever it is.
 {...stroll('园丁的回望',F-35,0,-4,.47,0),portrait:true},
 {title:'林下的旧守卫',entry:toMeadow,...shrineFrame([-4.66,.846,64.79],[-6.31,1.184,61.83],43)},
 {title:'苔痕与白花',entry:toMeadow,...shrineFrame([1.97,.965,67.43],[3.29,1.948,63.15],45)},
 {title:'守着碑的树',entry:toMeadow,...shrineFrame([0,3.95,82.95],[0,3.21,58],39)},
 {title:'穿过北港大门',entry:{...berthEntry,spawn:[0,-31.057,0,berthEntry.spawn[3],-5,.43]},
    ...frame(under,[.1,114.43,-316.15],[0,115.56,-295],60)},
 indoor('回廊中的浮城',0,-27.62,1.25,0,1,{eye:solar(287,3.7),target:solar(267.63,9.4),fov:61}),
 indoor('王家宝库',0,-24.41,1.25,0,1,frame(under,[0,115,-258],[0,127,-216],62)),
 indoor('金盏与宝石',1.65,-23.93,1.25,0,1,frame(under,[1.7,114,-266.3],[6,113.83,-264.8],54)),
 indoor('巨石机房',0,-1.09,sea(engine),0,1,frame(under,[0,47,-30],[0,63,12],66)),
 indoor('回旋石阶',4,15.1,sea((engine+stoneDeck)/2),180,1,{
    ...frame(under,[36.94,15.15,157.3],[38.64,15.82,144],56),seconds:.59,run:true
 }),
 indoor('底桥的轮门',0,18.67,sea(stoneDeck),180,0,{seconds:8.19,run:true,boy:true}),
 indoor('门后的飞行石',0,18.67,sea(stoneDeck),180,0,{seconds:13.65,run:true})
]

// Off-album inspection lenses. Keep the older, less flattering views
// of the sill and stairs as well as full-body and in-flight angles.
export const inspections=[
 {title:'塔顶双人正面',entry:visits[1],pairView:[.2,.336,.103,46]},
 {title:'塔顶双人背面',entry:visits[1],pairView:[-2.84,.356,.105,44],boy:true},
 {title:'鼓翼机侧翼',cruise:4.125,wing:[1.08,.742,.206,48]},
 {title:'鼓翼机后座',cruise:5.677,wing:[-2.54,.581,.263,53]},
 {...stroll('林下全身',F-35,0,-4,.47,0),keeper:[.571,5.51,2.59,1.74,47]},
 indoor('宝箱一侧',1.65,-23.93,1.25,0,1,frame(under,[7.74,115,-264.63],[5.19,113.79,-266],61)),
 indoor('回旋梯低机位',4,15.1,sea((engine+stoneDeck)/2),180,1,{
    ...frame(under,[37.15,12.6,157.3],[38.5,17,144],64),seconds:.53,run:true
 }),
 offset('望云室原机位',1.661,1.564,32.085,166,2,{
    bench:true,seconds:7.6,...frame(hill,[1.77,.875,.191],[1.356,1.841,.161],63)
 })
]

// Executed by Playwright in the offline viewer. Keep this function
// self-contained so no globals are needed by the published game.
export async function arrive({plate,width,height},studio=window.study){
 const travel=studio.scene.travel
 const {entry,boy=false,up=0,yaw=0,seconds=0,heading,dusk=false,run=false,bench=false}=plate
 if(plate.cruise){
    await studio.scene.outfit()
    const nav=studio.navigation()
    const n=Math.round(plate.cruise*60)
    for(let i=0;i<n;i++)nav.cruiseOnly(1/60)
    const {at,rotation}=nav.plane
    const [angle,d,h,fov]=plate.wing,deg=180/Math.PI
    const p=at.clone().set(Math.sin(angle)*d,h,Math.cos(angle)*d).applyQuaternion(rotation)
    const distance=p.length()
    const state=nav.frame({live:true,time:n/60,dt:1/60,sun:48,height},width,height)
    return studio.render(0,width,{...state,focus:at.toArray(),distance,span:distance*2*Math.tan(fov/(2*deg)),
       az:deg*Math.atan2(p.x,p.z),el:deg*Math.atan2(p.y,Math.hypot(p.x,p.z))})
 }
 const ship=entry.layer==='dock'
 await travel.teleportTo(entry,boy,2.5,ship)
 if(up||yaw)travel.orbit(yaw,up)
 if(bench&&!await travel.ride())throw Error('Seat unavailable on '+plate.title)
 const input=bench?{}:run?{y:1,run}:{heading,amount:1}
 for(let i=0;i<Math.round(seconds*30);i++)travel.step(1/30,input)
 const state={...travel.frame(1/60,48,dusk,true),height}
 if(ship)state.scaleStudy=true
 let {eye,target,fov}=plate
 if(plate.pairView){
    const [bearing,d,h,lens]=plate.pairView
    const p=travel.hero.at.clone().lerp(travel.friend.at,.5)
    const a=travel.hero.heading+bearing
    eye=[p.x+Math.sin(a)*d,p.y+h,p.z+Math.cos(a)*d]
    target=[p.x,p.y+.079,p.z]
    fov=lens
 }
 if(plate.portrait||plate.keeper){
    const base=travel.rooms.get('grove').guide.bones.root
    const [bearing,d,h,k,lens]=plate.keeper||[.33,2.21,2.39,2.63,46]
    const a=base.rotation.y+bearing,p=base.position
    const facing=(d,h)=>[(p.x+Math.sin(a)*d)/10,32.06+h/10,(p.z+Math.cos(a)*d)/10]
    eye=facing(d,h)
    target=facing(0,k)
    fov=lens
 }
 if(eye){
    const [x,y,z]=eye.map((v,j)=>v-target[j])
    const deg=180/Math.PI,d=Math.hypot(x,y,z)
    Object.assign(state,{focus:target,distance:d,span:d*2*Math.tan(fov/(2*deg)),
       az:deg*Math.atan2(x,z),el:deg*Math.atan2(y,Math.hypot(x,z))})
 }
 return studio.render(0,width,state)
}
