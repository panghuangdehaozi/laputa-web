import {forecast} from '../四时.js'
import {clamp,roomForView} from './构图.js'

const D=Math.PI/180
const mix=(a,b,t)=>a+(b-a)*t
const between=(a,b,t)=>a.map((x,i)=>mix(x,b[i],t))
function follow(u){
 // Lead the short hop off the step, then settle a moment after landing.
 const t=clamp((u-.547)/.205,0,1)
 return .085*u+.915*t*t*(3-2*t)
}

// The eye and the subject each have a rail. These are actual city coordinates,
// including the two rooms and the submerged street. No player teleport is used.
function rail(name,seconds,room,from,to,aim,end,fov,sky='sun',sun=48,at=4.2){
 return {name,seconds,room,sky,sun,at,frame(u,portrait){
    const drift=this.den?follow(u):u
    const eye=between(from,to,u),focus=between(aim,end,drift)
    // A short tracking move follows the ground beside the stone. Swinging
    // only the head of the tripod would whip the horizon across the shot.
    if(this.den)for(const i of [0,2])eye[i]+=(end[i]-aim[i])*(drift-u)*.68
    const [x,y,z]=eye.map((n,i)=>n-focus[i])
    const distance=Math.hypot(x,y,z)
    const height=2*distance*Math.tan(mix(fov[0],fov[1],u)*D/2)
    return {focus,az:Math.atan2(x,z)/D,el:Math.atan2(y,Math.hypot(x,z))/D,
       height:height*mix(1,fov[2],portrait),distance}
 }}
}
function orbit(name,seconds,az,pitch,span,sky='sun',sun=95){
 return {name,seconds,sky,sun,room:'sky',at:10.7,frame(u,portrait,ratio){
    const height=mix(...span,u)*Math.max(1,1.086/ratio)
    const turn=mix(...az,u)
    const night=sky==='night'?portrait:0
    return {focus:[0,16.451,0],az:mix(turn,mix(8,19,u),night),
       el:mix(...pitch,u)-3*night,height,distance:0}
 }}
}

export const journey=[
 orbit('云海初见',10,[17,47],[-14,-7],[112,101]),
 rail('树荫下的白塔',7,'sky',[-41,50,62],[-28.5,48,56],[-1,33,8.7],[.6,36,7],[45,42,1.52],'sun',57),
 {...rail('雨后的小客',7,'sky',[-32.297,32.614,37.58],[-32.375,32.617,37.466],
     [-32.008,32.571,37.717],[-32.052,32.55,37.525],[45,41,1.69],'arc',91,1.01),den:true},
 rail('长街树影',7,'sky',[41.83,12.77,-16.35],[41.36,12.74,-17.89],[40.7,13.03,-20.6],[40.4,13.16,-21.6],[60,56,1.45],'sun',53),
 rail('水庭倒影',9,'sky',[1.202,32.376,28.114],[.29,32.34,28.18],[-.92,32.043,24.66],[-.13,32.019,24.48],[60,55,1.43],'arc',54,6.4),
 rail('鱼过旧街',8,'water',[.57,28.58,26.39],[.13,28.46,26.45],[.03,27.85,24.32],[-.22,27.14,23.8],[57,63,1.46],'sun',54,8.2),
 rail('水底天光',7,'water',[-.31,18.3,25.46],[.29,21.54,25.62],[-1.1,29.99,23.96],[-.96,30.18,24.07],[67,58,1.36]),
 rail('南塔回廊',7,'grove',[-7.14,32.289,14.31],[-7.22,32.249,12.29],[-6.97,32.406,11.398],[-7.13,32.47,9.97],[56,62,1.26]),
 rail('林中穹顶',9,'grove',[-6.91,32.34,9.489],[-4.56,32.38,8.576],[-1.55,33.54,1.92],[-.5,36.27,1.3],[67,72,1.47]),
 rail('碑前的花',9,'grove',[-2.34,32.41,8.35],[-1.49,32.315,7.46],[-1.44,32.55,5.63],[-1.23,32.53,5.68],[42,44,1.58]),
 {...rail('云下归航',8,'sky',[-18.5,-21.1,-72.5],[-5.3,-21.1,-65.5],[0,-12.38,-37.8],[0,1.31,-37.8],[36,38,1.37],'sun',56),berth:1.6,wide:39.7},
 {...rail('北港候船',8,'sky',[-.41,1.773,-29.34],[.25,1.63,-31.05],[.62,1.79,-33.73],[.07,1.872,-33.76],[61,58,1.47],'sun',56),berth:9.6},
 rail('金色回廊',9,'heart',[0,1.514,-26.36],[.14,1.552,-24.08],[0,2.43,-21.5],[-.16,2.29,-20.5],[65,61,1.61]),
 rail('掌中浮城',7,'heart',[-.085,1.432,-21.52],[-.315,1.425,-21.65],[-.588,1.50,-20.99],[-.588,1.487,-20.99],[45,44,1.65]),
 rail('巨石机房',8,'heart',[-.22,-5.35,-3.06],[.42,-5.245,-2.28],[0,-3.67,1.24],[.47,-3.29,.85],[65,61,1.58]),
 rail('飞行石的光',10,'heart',[-.12,-11.71,5.4],[-.36,-11.62,3.12],[0,-10.72,.1],[.05,-10.26,.26],[61,57,1.57]),
 orbit('背向落日',9,[-157,-129],[14,6],[104,108],'dusk',274),
 orbit('月升',11,[28,43],[-12.6,-15.4],[99,117],'night')
]
let total=0
for(const station of journey){
 station.start=total
 total+=station.seconds
}
export const duration=total

// Reserve two shots of lead time. The harbour and the ship fly-by are
// exterior shots, but already see into the illuminated northern arcade.
export function roomsAhead(index){
 const rooms=new Set()
 for(let i=index+1;i<=index+2&&i<journey.length;i++){
    const id=roomForView(viewAt(i,0,16/9))
    if(id)rooms.add(id)
 }
 return rooms
}
export function stationAt(t){
 const value=clamp(t,0,duration)
 let index=0
 while(index<journey.length-1&&journey[index+1].start<=value)index++
 return {index,seconds:value-journey[index].start}
}

export function viewAt(index,seconds,ratio,reduced=false){
 const shot=journey[index],time=reduced?shot.seconds*.5:clamp(seconds,0,shot.seconds)
 const k=time/shot.seconds,u=.31*k+.69*k*k*(3-2*k)
 const narrow=clamp((1.48-ratio)/1.02,0,1)
 const pose=shot.frame(u,narrow,ratio)
 // Leave room for the projecting bow, then centre the hull as it docks.
 // Keep the horizontal field wide enough for both tail fins on narrow screens.
 const shiftX=shot.wide ? .055*(1-u)*narrow : 0
 if(shot.wide)pose.height=Math.max(pose.height,shot.wide/ratio)
 return {...pose,ratio,shiftX,shiftY:0,room:shot.room,sun:shot.sun,hero:pose.distance===0,
    berthTime:(shot.berth??35)+time,denTime:shot.den?time+shot.at:-1,
    time:time+shot.at,skyTime:time+shot.at,climate:forecast(shot.sky)}
}
