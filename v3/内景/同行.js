import * as T from 'three'
import {walker,wrap} from '../../v2/旅人/步法.js'
import {transport,moor,onDeck,watchPassing} from '../../v2/旅人/云渡.js'
import {joinSeat} from '../../v2/旅人/坐憩.js'
import {waterDepthAt} from '../../v2/旅人/掠水.js'
import {startGlide} from '../../v2/旅人/跃步.js'
import {station} from './向导.js'
import {shore,level} from '../水系.js'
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

// Both positions are sampled at the leader's tick. Steer the companion
// across the closing line before the two flight paths intersect. A change
// in course still uses the normal bank, air acceleration and wall sweep.
function passInAir(w,other,input,dt){
   const j=other.leap,k=w.leap
   const x=unitM*(other.at.x-w.at.x)+j.speedX*dt
   const z=unitM*(other.at.z-w.at.z)+j.speedZ*dt
   const vx=j.speedX-k.speedX,vz=j.speedZ-k.speedZ
   const speed=hypot(vx,vz)
   const time=-(x*vx+z*vz)/max(.01,speed*speed)
   const miss=(x*vz-z*vx)/max(.01,speed)
   if(time<=0||time>.76||speed<.7||abs(miss)>1.54||abs(w.at.y-other.at.y)>.198){
      j.passing=0
      return
   }
   const way=j.passing||Math.sign(miss)||1
   j.passing=way
   const drift=way*clamp((1.49-miss*way)/max(.087,time)+.61,.48,6.5)/speed
   const u=j.speedX+vz*drift,v=j.speedZ-vx*drift
   input.heading=atan2(u,v)
   input.amount=min(1,hypot(u,v)/8.71)
   input.run=true
}

// On open grass the second child walks alongside. On a narrow path,
// follow recent boot prints around the corner instead of cutting through
// a parapet or aiming at the opposite bank of a pool.
export function pair(wardrobe){
 let other=null,last=null,axis=0,waiting=false,side=1,stuck=0
 let pass=0,bank=0,narrow=0,probe=0,jump=null,tap=0,held=0,returns=0,overGap=false
 const pos=new T.Vector3(),trail=[],branch=new T.Vector3()
 let perched=false,search=0,turning=false,watching=false
 // For a steep fork the second clear spot may be ahead or behind the
 // leader. Aim at real bark on that same limb before the feet flare.
 function findBranch(w,y){
    const {nav,at}=w,b=other.at
    let best=Infinity
    for(const r of [.111,.081,.146]){
       for(let j=0;j<16;j++){
          const angle=j*Math.PI/8
          const x=at.x+r*sin(angle),z=at.z+r*cos(angle)
          const floor=nav.probe(x,z,y,.093,.1)
          if(!Number.isFinite(floor)||!nav.onWood())continue
          const cost=hypot(b.x-x,b.z-z)+abs(floor-y)*1.27+abs(.116-r)*.69
          if(cost>=best||nav.contact(x,floor,z,.037)||!nav.safe(x,z,floor,.014))continue
          if(b.y>floor+.064&&nav.probe(x,z,b.y,.004,b.y-floor+.01)>floor+.038)continue
          best=cost
          branch.set(x,floor,z)
       }
    }
    return best<Infinity
 }
 function position(w,r,lag,course=axis,clearance=.05){
    pos.copy(w.at)
    pos.x+=(cos(course)*r*side-sin(course)*lag)/unitM
    pos.z+=(-sin(course)*r*side-cos(course)*lag)/unitM
    pos.y=w.nav.probe(pos.x,pos.z,w.at.y,.073,.15)
    if(!Number.isFinite(pos.y)||w.nav.contact(pos.x,pos.y,pos.z,clearance))return false
    // A submerged landing is traversable, but is not a dry companion
    // slot. Try the other shoulder at spawn or fall in behind on a quay.
    if(w.nav.room||w.nav.berth)return true
    const wet=waterDepthAt(pos.x,pos.y,pos.z)
    return wet<=.001||wet<=.009+waterDepthAt(w.at.x,w.at.y,w.at.z)
 }
 // At a blind corner the next shoulder slot can fall inside the wall.
 // Step towards the open side before the returning runner reaches us.
 // Retain that side in world space through the player's half turn.
 let aside,alighting=false
 function makeRoom(w,input,gap){
    const a=w.at,b=other.at,x=sin(w.wish),z=cos(w.wish)
    const dx=(b.x-a.x)*unitM,dz=(b.z-a.z)*unitM
    const ahead=dx*x+dz*z,across=dx*z-dz*x
    if(!aside&&w.asked&&abs(across)<.86&&
       (ahead>.2&&ahead<2.35+.42*other.speed||w.speed<.21&&gap<1.9&&w.room<.16)){
       const d=across<0?-1:1
       for(const sign of [d,-d]){
          const pace=1.08-sign*across
          if(position(other,sign*side*pace,0,w.wish)){
             aside={x:sign*z,z:-sign*x}
             break
          }
          if(abs(across)>.53){
             aside={x:sign*z,z:-sign*x,wait:true}
             break
          }
       }
    }
    if(!aside)return
    const s=aside.x*dx+aside.z*dz
    if(s>1.02||gap>4.72||abs(aside.x*x+aside.z*z)>.72){aside=null;return}
    if(aside.wait){
       if(ahead<-.56||s<.49||w.speed<.2&&ahead>1.9){aside=null;return}
       input.heading=atan2(-dx,-dz)
       input.amount=.41
       input.pivot=input.about=true
       return
    }
    input.heading=atan2(aside.x,aside.z)
    input.amount=clamp(.946*(1.16-s),.33,.875)
    input.yielding=input.relative=input.about=true
    input.pivot=false
    input.run=gap>1.31||s<.58
 }
 function history(w){
    aside=null;alighting=false
    last=w;turning=perched=overGap=false;search=0;axis=w.heading;stuck=pass=bank=narrow=probe=tap=held=0
    returns=w.returns||0;jump=w.leap;watching=false
    waiting=true;trail.length=0
    trail.push(w.at.clone())
    w.paired=true
 }
 // At the water's lip, the stone is wide enough to pass in single
 // file but the usual shoulder slot puts a walker in tall flowers.
 function margin(w){
    const {x,y,z}=w.at
    if(w.nav.room||w.nav.berth||y<level-.003||y>level+.131)return 0
    const d=shore(x,z)
    // A bridge crossing the water is dry paving, not a thin bank.
    if(d<-.039||d>=.26)return 0
    const heading=w.wish??w.heading
    const turn=shore(x+.112*sin(heading),z+.112*cos(heading))
    return (1-T.MathUtils.smoothstep(d,.052,.26))*(1-T.MathUtils.smoothstep(abs(d-turn),.053,.104))
 }
 function reset(w,actor,mate){
    history(w)
    if(mate){
       pos.copy(mate)
       return settle(w,actor)
    }
    bank=margin(w)
    for(const [r,l] of [[1.39-.634*bank,.26+1.09*bank],[1.06,.62],[.24,1.48],[0,-1.36],[1.63,1.06],[.34,2.16]]){
       for(side of [1,-1])if(position(w,r,l))return set(w,actor)
    }
    // An immediate remount restores the original standing point, but
    // either shoulder can project over the edge of a curved engine pod.
    if(w.nav.berth){
       side=1
       for(const r of [1.45,1.94,.98])for(let i=0;i<16;i++){
          if(position(w,r,0,axis+i*Math.PI/8,.041)&&abs(pos.y-w.at.y)<.058&&
             w.nav.safe(pos.x,pos.z,pos.y,.041))return settle(w,actor)
       }
    }
    pos.copy(w.at);pos.x+=.124*cos(axis);pos.z-=.124*sin(axis)
    set(w,actor)
 }
 function settle(w,actor){
    alighting=true
    side=cos(axis)*(pos.x-w.at.x)-sin(axis)*(pos.z-w.at.z)<0?-1:1
    return set(w,actor)
 }
 function set(w,actor){
    other=walker(w.nav,actor,pos,axis,w.clock)
    moor(other)
    other.paired=true
    w.companion=other.at;other.companion=w.at
    w.companionSpeed=0;other.companionSpeed=w.speed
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
    other.ferry=w.ferry
    other.nav=w.nav
    transport(other,dy)
    if(!w.ferry.ride)moor(other)
 }
 function follow(w,dt,mate){
   if(!w){other=last=null;trail.length=0;return}
   const actor=wardrobe.cache.get(!w.boy)
   if(!actor)return
   if(w!==last||!other||returns!==(w.returns||0))reset(w,actor,mate)
   if(other.nav!==w.nav){
      other.nav=w.nav
      if(!w.ferry.ride)moor(other)
   }
   w.companionSpeed=other.speed;other.companionSpeed=w.speed
   if(!dt)return
   if(w.ferry.ride){
      // Feet belong to the moving planks. Each passenger turns in place
      // towards the passing wall, then the gate, without orbiting the other.
      const motion={heading:other.heading,amount:0,run:false}
      watchPassing(other,motion,other.boy?.12:.19)
      other.step(motion,dt)
      axis=w.heading;turning=false;waiting=true;narrow=0
      if(!overGap)trail.length=0
      overGap=true
      return
   }
   if((w.rest||other.rest)&&joinSeat(other,w.rest,dt)){
      if(!w.rest){axis=w.heading;waiting=false;probe=0}
      return
   }
   const a=w.at,b=other.at
   const gap=a.distanceTo(b)*unitM
   // A safe berth can be narrower than the usual shoulder spacing.
   // Keep the checked slot while settling, until the player steers.
   if(alighting){
      if(!w.asked&&(w.speed<.1||w.leap?.shore)&&gap<2.4&&(!w.leap||w.leap.sailing)){
         other.step({amount:0,heading:other.heading,glideLead:w.leap?.stage==='air'?w:null},dt)
         return
      }
      if(other.leap){other.leap.shore=null;other.leap.aligned=false}
      alighting=false
   }
   const sailing=w.leap?.sailing||other.leap?.sailing
   const airborne=w.leap?.stage==='air'||other.leap?.stage==='air'
   // Record only actual, traversed ground. Limit the history to the last
   // few metres, even after a long turn in place.
   // A jump leaves no walkable breadcrumb between branches. Forget
   // the take-off point as soon as the leader catches the far side.
   const left=w.leap?.stage==='air'
   if(overGap&&!left){trail.length=0;trail.push(a.clone())}
   else if(!w.leap&&a.distanceToSquared(trail.at(-1))>.0016){
      trail.push(a.clone())
      if(trail.length>24)trail.shift()
   }
   overGap=left
   if(w.leap&&w.leap!==jump&&!w.leap.stepOff&&!w.leap.sailing&&w.leap.stage==='load'){
      jump=w.leap
      // A hop in place is something to look at. There is no obstacle
      // for a waiting companion to clear. Resume the shared jump if
      // a direction arrives during take-off or the stone catches air.
      watching=!w.asked&&w.speed<.18&&other.speed<.45&&!other.leap&&
         w.riser<.14&&other.riser<.14&&abs(a.y-b.y)<.029&&gap<2.81
      if(watching){
         other.hopNotice=other.clock
         tap=held=0
      }else tap=clamp(gap/max(w.speed,5)*.45,.067,.188)
   }
   if(watching){
      if(w.leap!==jump||jump.stage==='land')watching=false
      else if(w.asked>.08||w.speed>.34||jump.sailing){
         watching=false
         tap=dt
      }
   }
   let pressed=false
   if(tap>0&&(tap-=dt)<=0){pressed=true;held=jump?.cut ? .08 : .34}
   if(held>0)held-=dt
   // On a quick about-face the old shoulder offset swings across the
   // leader. Turn on the spot together before chasing a new position.
   const stairs=w.riser>.21||other.riser>.27
   // A stair reversal has two separate landmarks: the leader's turn
   // and the partner's plant. While either is incomplete, face down
   // the new flight instead of chasing a shoulder around the old one.
   const turn=abs(wrap(w.heading-w.wish))
   const finishing=turning&&abs(wrap(other.heading-w.wish))>.47
   if(airborne||w.rest||w.ferry.ride||!w.asked||gap>2.85||turn<.35&&!finishing)turning=false
   else if(turn>1.91&&gap<2.27&&w.speed<2.56)turning=true
   const pan=dt*(turning?9.63:4.1)
   axis+=clamp(wrap((turning?w.wish:w.heading)-axis),-pan,pan)
   const run=w.speed>2.13,dx0=cos(axis),dz0=-sin(axis)
   const forward=(a.x-b.x)*(-dz0)+(a.z-b.z)*dx0
   const lateral=(b.x-a.x)*dx0+(b.z-a.z)*dz0
   if(side*lateral<-.032&&gap<2.45)side=-side
   const edge=onDeck(w)||w.rest
   const door=Math.abs(a.x+7)<.73&&Math.abs(a.z-15.84)<1.48&&Math.abs(a.y-32.06)<.33
   bank+=((edge||stairs||door||airborne?0:margin(w))-bank)*(1-exp(-dt*6.34))
   // When a walker doubles back along a wet edge, face them as they
   // pass. Don't steer towards a shoulder target sweeping across the
   // water or over the animal nests on the inside of the turn.
   if(bank>.55&&w.asked&&turn>2.01&&gap<3.66&&!pass){
      const sideGap=(b.x-a.x)*cos(w.wish)-(b.z-a.z)*sin(w.wish)
      const front=(b.x-a.x)*sin(w.wish)+(b.z-a.z)*cos(w.wish)
      if(abs(sideGap)>.033&&front>.049)pass=Math.sign(sideGap)
   }
   if(pass){
      const x=sin(w.wish),z=cos(w.wish)
      const lateral=pass*((b.x-a.x)*z-(b.z-a.z)*x)
      const behind=(a.x-b.x)*x+(a.z-b.z)*z
      const hurry=T.MathUtils.smoothstep(w.speed,1.57,4.77)
      if(bank>.37&&w.asked&&gap<3.95&&!w.leap&&!other.leap&&!pressed&&
         behind<.151-.169*hurry&&lateral>-.014){
         // Give a returning runner one extra half-step of room, but
         // only on clear stone. Turn to watch the leader coming by.
         const closing=pass*sin((w.course??w.heading)-w.wish)*max(w.hurry?2.64:0,w.speed)
         const wide=.049+clamp(.036*closing,0,.087)-lateral
         const drift=wide>.002&&behind<.014&&(lateral<.05||closing>.75)&&
               position(other,pass*side*.77,0,w.wish)
         const anticipation=.197*hurry
         const face=atan2(a.x-b.x+x*anticipation,a.z-b.z+z*anticipation)
         const move=w.wish+pass*Math.PI*.5
         other.step({heading:drift?move:face,relative:drift,pivot:!drift,about:true,amount:drift?clamp(.59+wide*15,.59,1):.49},dt)
         side=pass
         return
      }
      if(behind>0)side=pass
      pass=0;probe=0;narrow=0
   }
   const offset=edge?1.21:1.45-.702*bank,lag=edge?.14:.25+1.203*bank+.32*T.MathUtils.smoothstep(w.speed,.65,3.43)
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
   // Cut across the same opening before spreading out in free air.
   // A side-by-side target can sit back on the lip of a cross-beam.
   const clearLip=w.leap?.sailing&&w.leap.stage==='air'&&!other.leap?.sailing&&b.y>a.y+.023
   if(clearLip){
      pos.copy(a)
      const forward=.071/max(.024,hypot(a.x-b.x,a.z-b.z))
      pos.x+=(a.x-b.x)*forward
      pos.z+=(a.z-b.z)*forward
      waiting=false
   }else if(sailing||airborne||edge||stairs||door||narrow<=0){
      pos.copy(a)
      pos.x+=(dx0*offset*side+dz0*lag)/unitM
      pos.z+=(dz0*offset*side-dx0*lag)/unitM
      if(!airborne&&!stairs&&!door&&!position(w,offset,lag)&&!position(w,.91,.65))pos.copy(a)
   }else{
      // The motor already trails a sprinting target by over a metre.
      // Through a break in the grove, aim for a more recent footprint
      // so the pivot past the keeper doesn't cost another full stride.
      const desired=run?(w.nav.room==='grove'?.064:.173):.132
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
   const canopy=a.y>34.26&&!w.nav.room&&!w.nav.berth
   const approach=canopy&&w.speed<.59&&other.leap?.stage==='air'&&
      (!left||w.leap.sailing)
   if(!approach){perched=false;search=0}
   else if((search-=dt)<=0){
      search=.124
      const h=w.nav.probe(a.x,a.z,a.y,.015,.83)
      perched=Number.isFinite(h)&&w.nav.onWood()&&findBranch(w,h)
   }
   if(perched)pos.copy(branch)
   // On a shared jump aim the second landing into the aisle while
   // there is still room to brake clear of the stone window recesses.
   if(w.nav.room==='grove'&&other.leap&&!sailing&&!stairs){
      const wall=w.nav.contact(b.x,b.y,b.z,.191+.03*other.speed)
      if(wall){
         const toward=(b.x-pos.x)*wall.x+(b.z-pos.z)*wall.z
         if(toward>0){
            pos.x+=(toward+.199)*wall.x
            pos.z+=(toward+.199)*wall.z
         }
      }
   }
   const dx=pos.x-b.x,dz=pos.z-b.z,d=hypot(dx,dz)*unitM
   if(d>.7||gap<.67||w.speed>.26||perched)waiting=false
   if(!clearLip&&!perched&&d<.36&&w.speed<.12&&gap>.77)waiting=true
   // Do not abandon a foothold on a fork to seek a side-by-side
   // position over thin air. Wait until the leader starts moving.
   if(canopy&&!airborne&&gap<2.74&&gap>.61&&w.speed<.31)waiting=true
   const hurry=run||d>1.25||(other.hurry&&d>.52)
   const pace=min(hurry?7.064:stairs?1.65:1.48,w.speed+d*1.93,d*(hurry?5.3:3.46))
   const amount=waiting?0:clamp(pace/(hurry?stairs?3.47:other.boy?6.78:6.48:stairs?other.boy?1.627:1.566:other.boy?1.486:1.397),0,1)
   const hold=(stairs||!edge&&!narrow&&!door)&&!airborne&&w.asked&&gap<2.14&&abs(lateral)>.087-.043*bank&&
       abs(wrap(axis-w.wish))<.29&&forward<.006
   const pivot=turning||hold||waiting&&abs(wrap(axis-other.heading))>.32
   // On a shared stair the shoulder target can be a few centimetres
   // away at take-off. Aim along the flight while closing that small
   // lateral error, rather than pivoting towards the opposite handrail.
   // In a straight start the new shoulder mark can still be behind
   // our feet. Aim down the path and make up that small lateral error
   // over the next stride instead of taking a sideways step and undoing it.
   const parallel=!edge&&narrow<=0&&w.asked&&turn<.26&&abs(side*offset-lateral*unitM)<.295&&
      abs(wrap(other.heading-axis))<.52
   const nearby=(stairs||bank>.68&&narrow<=0||parallel)&&!airborne&&(w.speed>.24||parallel)&&gap>1&&forward>=0&&d<1.65
   const bearing=nearby?axis+atan2(side*offset-lateral*unitM,max(.56,forward*unitM-lag)):atan2(dx,dz)
   const input={amount:pivot?.43:amount,heading:turning?w.wish:waiting||hold?axis:bearing,pivot,about:turning,run:hurry,
      catchUp:hurry?1+clamp((pace-(stairs?3.45:other.boy?6.78:6.48))*.15,0,.16):1,
      pressed,jump:held>0,glideLead:w.leap?.sailing&&w.leap.stage==='air'?w:null}
   if(w.nav.room==='grove'&&!edge&&!stairs&&!door&&gap<4.83&&
      (!airborne||!other.leap&&!sailing&&abs(a.y-b.y)<.152)){
      makeRoom(w,input,gap)
      // A jump back into the same aisle needs one clear landing.
      // A delayed copy would meet the returning player in mid-air.
      if(aside&&w.leap&&!other.leap){
         tap=held=0
         input.pressed=input.jump=false
      }
   }else aside=null
   if(input.glideLead&&other.leap?.sailing&&other.leap.stage==='air')passInAir(w,other,input,dt)
   other.step(input,dt)
   // Recovery is reserved for different storeys, a missed landing or a
   // glider far outside the follow camera. Ordinary turns keep both rigs.
   stuck=gap>7.8&&(other.speed<.31||gap>18)&&!w.leap?stuck+dt:0
   if(stuck>1.52||!w.leap&&a.y-b.y>1.82)reset(w,actor)
 }
 return {follow,lead,lift,glide,get other(){return other}}
}
