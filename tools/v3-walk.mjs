import {stepAt,stations,world} from '../v3/中轴.js'
import {destinations,toMeadow,toBridge} from '../v3/内景/门径.js'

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
// The distances refer to the measured walk, not camera coordinates.
// The children use their normal gait, follow behaviour and ground survey.
export const tour=[
 {title:'南塔石桥',entry:destinations[0]},
 stroll('跟上园丁',F-30,0,-4,.44,1.38),
 stroll('白塔里的森林',F+16,6,-8,.47,1.42),
 stroll('透过玻璃穹顶',E-21,0,-12,.56,0,{yaw:-.77,up:-.87}),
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
 heart('根隙间的蓝光',-.2,2.84,161,-10,.514,{up:-.4})
]

// Executed by Playwright in the offline viewer. Keep this function
// self-contained so no globals are needed by the published game.
export async function arrive({plate,width,height},studio=window.study){
 const travel=studio.scene.travel
 const {entry,boy=false,up=0,yaw=0,seconds=0,heading,dusk=false}=plate
 await travel.teleportTo(entry,boy,2.5)
 if(up||yaw)travel.orbit(yaw,up)
 for(let i=0;i<Math.round(seconds*30);i++)travel.step(1/30,{heading,amount:1})
 return studio.render(0,width,{...travel.frame(1/60,48,dusk,true),height})
}
