import {stands} from './四季庭.js'
import {waterway} from './水渠.js'
import {behindSteps,laneUnder} from './阶街.js'
import {freeLot} from './地块.js'
import {cypress} from './庭树.js'
import * as T from 'three'
import {v,polar,D,PI,TAU,rng,lerp,sin,cos,max,min} from './造型.js'
import {towers,pillars,ponds,inGarden,onRoad} from './庭院.js'
import {doorstep} from './植被.js'

const abs=Math.abs
const delta=(a,b)=>abs(Math.atan2(sin(a-b),cos(a-b)))
export function atEdge(r,a){
 return r>46&&(delta(a,-45*D)<.153||delta(a,67*D)<.087)
}
export function details(W,scrub){
 const R=rng(36225),{put,box,group,oval,sweep,beam,tint,lathe,cyl,arc,raw}=W
 group('gardenWork','古庭院 · 草木与落石')
 // Hedged walks avoid the paving, the observatory and the future doors.
 tint('bush')
 for(const [x,z,w,n] of [[-18,10,2.3,4],[-23,-4,2.6,7],[13.1,6.9,1.7,4],[-21.7,13.1,2.1,9],[-8.6,-24.7,1.4,4],[-15,8.5,2.2,7],[-5.7,16.63,1.29,4],[1.27,17.81,1.15,4],[6.9,12.04,1.16,5],[27.6,9.86,2.7,5],[5.7,-22.4,2.2,7],[15.73,-14,1.2,5],[-10.12,15.68,1.59,4],[-5.84,29.9,3.21,7],[-23,-11.39,2.5,6],[12.67,27.61,2.11,6],[-10.46,10.06,1.45,6],[22.6,1.21,2.3,5]]){
   for(let k=0;k<n;k++){
     const q=x+R(-w,w),u=z+R(-.76*w,.76*w),l=R(.14,.504)
     if(!inGarden(q,u,.08)||onRoad(q,u,.91)||doorstep(v(q,32.41,u),l+.32))continue
     oval(v(q,32.03+.291*l,u),l,l*R(.69,1.02),l*.88,k*1.5,1)
   }
 }
 // Festoons of native evergreens form a few groups rather than a hedge everywhere.
 for(const [x,z,height] of [[-13.88,14.68,3.75],[-19,10.3,3.02],[8.79,14.161,2.12],[8.18,14.89,1.63],[10.7,-23.65,3.17],[11.02,-24.2,1.93],[-13.9,-22.02,2.72],[23.42,3.36,3.39],[24.1,3.9,2.67],[-21.5,-6.22,2.77],[-21.5,-12.3,3.42],[21.05,-18.71,3.56],[-15.87,23.8,3.02],[-14.87,24.39,3.56]]){
    if(doorstep(v(x,33,z),.94))continue
    cypress(W,x,z,height);R(-.08,.1)
 }
 // Scattered masonry at the feet of the broken columns, then a few flat stones at the spring.
 tint('chalk')
 for(let [x,z,H] of pillars){
   const count=H<2?11:6
   for(let j=0;j<count;j++){
     const L=R(.1,.442),a=R(0,TAU)
     const p=polar(R(1.12,2.46),a,32+.1*L,x,z)
     if(!inGarden(p.x,p.z,.035)||onRoad(p.x,p.z,.72))continue
     const q=new T.Quaternion().setFromEuler(new T.Euler(R(-.48,.51),a,R(-.55,.55),'YXZ'))
     const w=L*R(1.27,2.11)
     if(stands.some(([,u,v,h])=>Math.hypot(p.x-u,p.z-v)<h*.29+w*.56))continue
     box(p,w,.71*L,.85*L,q)
   }
 }
 group('landscape','廊院与壁脚的自生草木')
 tint('bush')
 // Walkable ledges only. The two scars and the docking slot are deliberately bare.
 for(let [r,h,sections] of [[43.2,12.51,[[-3.14,-2.73],[-2.13,-1.02],[-.33,.3],[.87,1.54],[1.97,2.25],[2.67,3.14]]],
   [36.2,23.51,[[-1.02,.055],[.323,.788],[1.11,1.36],[1.97,2.435],[-3.25,-2.76],[-2.47,-1.94]]]]){
   for(let [a,b] of sections){
     const n=Math.floor((b-a)*r*.55)
     for(let j=0;j<n;j++){
       const t=R(a,b),q=R(-.49,.41)
       if(atEdge(r,t))continue
       const big=(j%8===0)
       const w=R(.26,.621),H=big?w*1.23:w*.729
       const p=polar(r+q,t,h+H*.34)
       if(doorstep(p,w+1.06)||waterway(p,w*1.216)||!freeLot(p,w*1.213)||behindSteps(r+q,t,h,w*1.064)||laneUnder(r+q,t,h,w*1.073))continue
       scrub.push({p:polar(r+q,t,h+.029),w:w*1.087,h:H*1.529,a:t,tall:big})
       oval(polar(r+q,t,h+.038),w*.879,H*.47,w*.713,t,1)
     }
   }
 }
 // Copper skirts in the old stone quay. All rings sit outside the main opening.
 group('portDetail','港门 · 铜环与门槛')
 tint('bronze')
 for(let s of [-1,1]){
   for(let q of [7.05,13.91]){
     const a=PI+s*q/48.3,p=polar(q<10?50.02:49.68,a,3.19)
     box(p,1.044,1.39,.24,a)
     for(let u of [-1,1])for(let h of [-1,1]){
        const pt=polar(q<10?50.157:49.809,a+.0077*u,3.19+.49*h)
        oval(pt,.084,.084,.078,a,0)
     }
     put(new T.TorusGeometry(.475,.071,6,23),polar(q<10?50.348:50.061,a,2.95),a)
     beam(polar(49.37,a,3.398),polar(q<10?50.48:50.194,a,3.398),.15,.15,10)
   }
 }
 // Thin brass bands accent the vertical ribs under the apron.
 for(let j=-15;j<=15;j++){
    let a=j*10*D
    if(j===-4){
       box(polar(36.032,a,-.51),.123,.084,10.241,a)
       box(polar(41.072,a,-.518),.491,.137,.406,a)
       box(polar(32.9,a,-.53),.49,.128,.415,a)
       continue
    }
    if(j%3!==0)box(polar(38.12,a,-.51),.123,.084,14.43,a)
    for(let r of [32.9,42.3])box(polar(r,a,-.53),.49,.128,.415,a)
 }
}
