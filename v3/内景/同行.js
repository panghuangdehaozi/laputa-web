import * as T from 'three'
import {walker,wrap} from '../../v2/旅人/步法.js'
import {transport,moor,onDeck} from '../../v2/旅人/云渡.js'
import {joinSeat} from '../../v2/旅人/坐憩.js'
import {startGlide} from '../../v2/旅人/跃步.js'
import {station} from './向导.js'
import {stepAt,stations,unitM,shrine,memorial} from '../中轴.js'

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

// On open grass the second child walks alongside. On a narrow path,
// follow recent boot prints around the corner instead of cutting through
// a parapet or aiming at the opposite bank of a pool.
export function pair(wardrobe){
 let other=null,last=null,axis=0,waiting=false,side=1,stuck=0
 let narrow=0,probe=0,jump=null,tap=0,held=0,returns=0
 const pos=new T.Vector3(),trail=[]
 function position(w,r,lag){
    pos.copy(w.at)
    pos.x+=(cos(axis)*r*side-sin(axis)*lag)/unitM
    pos.z+=(-sin(axis)*r*side-cos(axis)*lag)/unitM
    pos.y=w.nav.probe(pos.x,pos.z,w.at.y,.073,.15)
    return Number.isFinite(pos.y)&&!w.nav.contact(pos.x,pos.y,pos.z,.05)
 }
 function history(w){
    last=w;axis=w.heading;stuck=narrow=probe=tap=held=0
    returns=w.returns||0;jump=w.leap
    waiting=true;trail.length=0
    trail.push(w.at.clone())
    w.paired=true
 }
 function reset(w,actor){
    history(w)
    for(const [r,l] of [[1.39,.26],[1.06,.62],[.24,1.48],[0,-1.36],[1.63,1.06],[.34,2.16]]){
       for(side of [1,-1])if(position(w,r,l))return set(w,actor)
    }
    pos.copy(w.at);pos.x+=.124*cos(axis);pos.z-=.124*sin(axis)
    set(w,actor)
 }
 function set(w,actor){
    other=walker(w.nav,actor,pos,axis,w.clock)
    moor(other)
    other.paired=true
    w.companion=other.at;other.companion=w.at
 }
 function glide(w,velocity){
    if(!other)return
    if(Math.abs(other.at.y-w.at.y)>.15){
       pos.copy(w.at);pos.x+=.146*cos(axis);pos.z-=.146*sin(axis)
       set(w,other.actor)
    }
    startGlide(other,velocity)
 }
 function lead(w){
    const next=other
    other=w
    history(next)
    const d=other.at.clone().sub(next.at)
    side=cos(axis)*d.x-sin(axis)*d.z<0?-1:1
    other.visit=null
    waiting=true;probe=.3
    return next
 }
 function lift(w,dy){
    // Both sets of sole contacts ride the same moving floor.
    if(!other)return
    if(w.ferry.ride&&!onDeck(other)&&other.ferry!==w.ferry)reset(w,other.actor)
    other.ferry=w.ferry
    other.nav=w.nav
    transport(other,dy)
    if(!w.ferry.ride)moor(other)
 }
 function follow(w,dt){
   if(!w){other=last=null;trail.length=0;return}
   const actor=wardrobe.cache.get(!w.boy)
   if(!actor)return
   if(w!==last||!other||returns!==(w.returns||0))reset(w,actor)
   if(other.nav!==w.nav){
      other.nav=w.nav
      if(!w.ferry.ride)moor(other)
   }
   if(!dt)return
   if((w.rest||other.rest)&&joinSeat(other,w.rest,dt)){
      if(!w.rest){axis=w.heading;waiting=false;probe=0}
      return
   }
   const a=w.at,b=other.at
   const gap=a.distanceTo(b)*unitM
   const sailing=w.leap?.sailing||other.leap?.sailing
   const airborne=w.leap?.stage==='air'||other.leap?.stage==='air'
   // Record only actual, traversed ground. Limit the history to the last
   // few metres, even after a long turn in place.
   if(w.ferry.ride){trail.length=0;trail.push(a.clone())}
   else if(!w.leap&&a.distanceToSquared(trail.at(-1))>.0016){
      trail.push(a.clone())
      if(trail.length>24)trail.shift()
   }
   if(w.leap&&w.leap!==jump&&!w.leap.stepOff&&!w.leap.sailing&&w.leap.stage==='load'){
      jump=w.leap;tap=clamp(gap/max(w.speed,5)*.45,.067,.188)
   }
   let pressed=false
   if(tap>0&&(tap-=dt)<=0){pressed=true;held=jump?.cut ? .08 : .34}
   if(held>0)held-=dt
   axis+=clamp(wrap(w.heading-axis),-dt*4.1,dt*4.1)
   const run=w.speed>2.13,dx0=cos(axis),dz0=-sin(axis)
   const forward=(a.x-b.x)*(-dz0)+(a.z-b.z)*dx0
   const lateral=(b.x-a.x)*dx0+(b.z-a.z)*dz0
   if(side*lateral<-.032&&gap<2.45)side=-side
   const stairs=w.riser>.21||other.riser>.27
   const edge=onDeck(w)||w.ferry.ride||w.rest
   const door=Math.abs(a.x+7)<.73&&Math.abs(a.z-15.84)<1.48&&Math.abs(a.y-32.06)<.33
   const offset=edge?1.21:1.45,lag=edge?.14:run?.57:.25
   if((probe-=dt)<=0&&!airborne&&!stairs&&!door){
      probe=.084
      const hit=!position(w,offset,lag)
      if(hit||w.speed>1&&other.speed<.14&&gap>2.11)narrow=.72
      else if(!edge){
        // Look one step ahead while speed still allows a change of file.
        if(!position(w,offset,-1.42))narrow=.52
      }
   }
   narrow=max(0,narrow-dt)
   if(sailing||airborne||edge||stairs||door||narrow<=0){
      pos.copy(a)
      pos.x+=(dx0*offset*side+dz0*lag)/unitM
      pos.z+=(dz0*offset*side-dx0*lag)/unitM
      if(!airborne&&!stairs&&!door&&!position(w,offset,lag)&&!position(w,.91,.65))pos.copy(a)
   }else{
      const desired=run?.173:.132
      let i=trail.length-1
      while(i>0&&trail[i].distanceToSquared(a)<desired*desired)i--
      let k=i
      if(gap>2.1)for(let j=i-1;j>=0;j--){
         if(trail[j].distanceToSquared(b)<trail[k].distanceToSquared(b))k=j
      }
      pos.copy(trail[min(i,k+5)])
      if(forward<.092&&gap<1.34&&abs(lateral)<.077&&!position(w,1.09,.18)){
         pos.copy(a);pos.x+=dz0*.128;pos.z-=dx0*.128
      }
   }
   const dx=pos.x-b.x,dz=pos.z-b.z,d=hypot(dx,dz)*unitM
   if(d>.7||gap<.67||w.speed>.26)waiting=false
   if(d<.36&&w.speed<.12&&gap>.77)waiting=true
   const hurry=run||d>1.25||(other.hurry&&d>.52)
   const pace=min(hurry?7.064:stairs?1.65:1.48,w.speed+d*1.93,d*(hurry?5.3:3.46))
   const amount=waiting?0:clamp(pace/(hurry?stairs?3.47:other.boy?6.78:6.48:stairs?other.boy?1.627:1.566:other.boy?1.486:1.397),0,1)
   const pivot=waiting&&abs(wrap(axis-other.heading))>.32
   const input={amount:pivot?.43:amount,heading:waiting?axis:atan2(dx,dz),pivot,run:hurry,
      catchUp:hurry?1+clamp((pace-(stairs?3.45:other.boy?6.78:6.48))*.15,0,.16):1,
      pressed,jump:held>0}
   other.step(input,dt)
   // Recovery is reserved for different storeys, a missed landing or a
   // glider far outside the follow camera. Ordinary turns keep both rigs.
   stuck=gap>7.8&&(other.speed<.31||gap>18)&&!w.leap?stuck+dt:0
   if(stuck>1.52||!w.leap&&a.y-b.y>1.82)reset(w,actor)
 }
 return {follow,lead,lift,glide,get other(){return other}}
}
