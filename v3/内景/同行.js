import * as T from 'three'
import {walker,wrap} from '../../v2/旅人/步法.js'
import {station} from './向导.js'
import {stepAt,stations,unitM,shrine,memorial,gate,groundM} from '../中轴.js'

const {sin,cos,hypot,min,max,atan2,abs,exp}=Math
const {clamp}=T.MathUtils

// Match the existing gentle turn assist on the outdoor stone walk. Only
// continue a straight approach from the bridge. A lateral key or a look
// away hands steering back to the visitor for the rest of this visit.
export function gardenBearing(w,look,dt){
 if(!w.onPath)return 0
 const {s,d}=station(w.at)
 const turn=T.MathUtils.smoothstep(s,stations.end-23,stations.end-9)
 if(d>3.7+turn*4){w.onPath=false;return 0}
 const toward=p=>atan2(p[0]-w.at.x*unitM,p[2]-w.at.z*unitM)
 const next=toward(stepAt(s+6.8))
 const angle=wrap(next+turn*wrap(toward(shrine(0,0,memorial.face))-next)-look)
 if(abs(angle)>1.32){w.onPath=false;return 0}
 return clamp(angle*(1-exp(-dt*2.85)),-dt*.92,dt*.92)
}

export function pair(wardrobe){
 let other=null,last=null,axis=0,waiting=false,lost=0,side=1
 const pos=new T.Vector3()
 function position(w,r,lag){
    pos.copy(w.at)
    pos.x+=(cos(axis)*r*side-sin(axis)*lag)/unitM
    pos.z+=(-sin(axis)*r*side-cos(axis)*lag)/unitM
    pos.y=w.nav.probe(pos.x,pos.z,w.at.y,.09,.33)
    return Number.isFinite(pos.y)&&!w.nav.contact(pos.x,pos.y,pos.z,.057)
 }
 function reset(w,actor){
   other=null;axis=w.heading;lost=0;waiting=true;last=w;side=1
   for(let i=0;i<6;i++){
     side=i%2?-1:1
     if(position(w,i<2?1.39:i<4?.85:.19,i<4?.26:1.46)){
       other=walker(w.nav,actor,pos,axis,w.clock)
       break
     }
   }
 }
 function follow(w,dt){
   const bridge=w&&!w.nav.room&&!w.nav.berth&&abs(w.at.y*unitM-groundM)<4.8
      &&abs(w.at.x*unitM-gate.x)<(other?9:4.6)&&w.at.z*unitM>gate.z-5.1&&w.at.z<(other?20.45:19.31)
   if(!bridge&&w?.nav.room!=='grove'){other=last=null;return}
   const actor=wardrobe.cache.get(!w.boy)
   if(!actor)return
   if(w!==last||!other)reset(w,actor)
   if(!other)return
   if(other.nav!==w.nav){
      other.nav=w.nav
      other.inWater=other.swim=0
   }
   if(other.actor!==actor)other.change(actor)
   if(!dt)return
   // Aim at the next piece of ground, not at a bobbing shoulder.
   axis+=clamp(wrap(w.heading-axis),-dt*3.2,dt*3.2)
   const run=w.speed>2.13
   const gap=w.at.distanceTo(other.at)*unitM
   if(!position(w,1.45,run?.57:.25)&&!position(w,.91,.72))pos.copy(w.at)
   const dx=pos.x-other.at.x,dz=pos.z-other.at.z,d=hypot(dx,dz)*unitM
   const sameSide=cos(axis)*dx-sin(axis)*dz
   if(gap<.76&&side*sameSide>0){side=-side;waiting=false}
   if(d>.41||gap<.66||w.speed>.26)waiting=false
   if(d<.213&&w.speed<.12&&gap>.8)waiting=true
   const hurry=run||d>1.12||(other.hurry&&d>.54)
   const pace=min(hurry?6.78:1.48,w.speed+d*1.91,d*(hurry?5.3:3.32))
   const amount=waiting?0:clamp(pace/(hurry?6.54:1.42),0,1)
   const pivot=waiting&&abs(wrap(w.heading-other.heading))>.29
   const input={amount:pivot?.43:amount,heading:waiting?axis:atan2(dx,dz),pivot,run:hurry}
   other.step(input,dt)
   lost=gap>9&&(other.speed<.66||gap>19)?lost+dt:0
   if(lost>1.65)reset(w,actor)
 }
 return {follow,get other(){return other}}
}
