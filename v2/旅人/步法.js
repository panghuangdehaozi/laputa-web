import {stairAt} from '../../v3/内景/地脉.js'
import {waterDepthAt,waterLevelAt,rippleSlots} from './掠水.js'
import {afloat} from '../../v3/浮水.js'
import {prepareLeap,airborne,leaveLedge,travelSpeed} from './跃步.js'
import {footing,matchTread} from './梯距.js'
import {noticeVisitor} from '../凝望.js'
import {T,V,unit,both,smooth,clamp,lerp,maxRise} from './pattern.js'
import {ahead,across,groundRadius,rollSole} from './shoes.js'
import {euler} from './pose.js'
import {perform,attention,balance} from './神态.js'
const {abs,sin,cos,min,max,hypot,atan2,PI,sqrt,exp}=Math
export const wrap=a=>atan2(sin(a),cos(a))
export const follow=(a,b,h,dt)=>b+(a-b)*exp(-h*dt)
const towards=(a,b,d)=>a+clamp(b-a,-d,d)
const M=10
function height(nav,x,z,plane,range=.054){
   const y=nav.land(x,z,plane,range,range+.018)
   return isFinite(y)?y:plane
}
// A narrow joint is not a change of grade if the sole is supported
// 18 mm to either side. Missing ground must never count as support.
function spansJoint(nav,x,z,dx,dz,y){
   const fore=nav.probe(x+.0018*dx,z+.0018*dz,y,.004,.004)
   const aft=nav.probe(x-.0018*dx,z-.0018*dz,y,.004,.004)
   return abs(fore-y)<.00035&&abs(aft-y)<.00035
}
// The nominal step is measured at the ankle with the sole flat. On steep
// flights slide the intended mark a few centimetres to find a whole tread.
// Once weight is on that foot, the mark is immutable until the next toe-off.
function foothold(w,point,yaw,rough){
   const nav=w.nav
   const dx=sin(yaw),dz=cos(yaw)
   let loss=Infinity,mark=point.clone(),pitch=0,roll=0
   const shift=!rough?[0]:w.riser>.295?[0,-.00067,.00067,-.00135,.00135,-.0023,.0023,.004,-.004,.008,-.008,.012,-.012,.016,-.016]:[0,.004,-.004,.008,-.008,.012,-.012,.016,-.016]
   for(let d of shift){
      const x=point.x+dx*d,z=point.z+dz*d
      const y=nav.land(x,z,point.y,.042,.056)
      if(!Number.isFinite(y))continue
      const length=w.boy?.01742:.01385
      let front=height(nav,x+length*dx,z+length*dz,y),back=height(nav,x-.00655*dx,z-.00655*dz,y)
      const middle=height(nav,x+.0031*dx,z+.0031*dz,y)
      if(abs(middle-y)<.00035){
         if(front<y-.0009&&abs(back-y)<.00035&&spansJoint(nav,x+length*dx,z+length*dz,dx,dz,y))front=y
         else if(back<y-.0009&&abs(front-y)<.00035&&spansJoint(nav,x-.00655*dx,z-.00655*dz,dx,dz,y))back=y
      }
      const peak=max(front,back,middle,y),low=min(front,back,y,middle)
      let penalty=abs(d)*.614+(peak-low)+.49*abs(y-middle)+.307*abs(y-point.y)
      if(penalty>=loss)continue
      loss=penalty
      const theta=clamp(-atan2(front-back,length+.00655),-.39,.377)
      // Both boots can span the same ramp. Classify a long boot by how
      // closely the ground follows a line between heel and toe.
      const rise=(front-back)/(length+.00655)
      const ramp=w.riser<.17&&peak-low<.0141&&
         max(abs(y-back-rise*.00655),abs(middle-back-rise*.00965))<.00121
      pitch=peak-low<.009||ramp?theta:0
      const l=height(nav,x+.0037*dz,z-.0037*dx,y)
      const r=height(nav,x-.0037*dz,z+.0037*dx,y)
      roll=abs(l-r)<.0035?clamp(atan2(l-r,.0074),-.261,.261):0
      // Check the outside edge too before banking the whole boot.
      if(roll&&peak-low<.0004&&abs(max(l,r)-y)<.00035&&min(l,r)<y-.0009){
         const side=l<r ? .0037 : -.0037
         const u=x+side*dz,v=z-side*dx
         if(spansJoint(nav,u,v,dx,dz,y))roll=0
      }
      const slope=max(y,middle+.0031*sin(pitch),front+length*sin(pitch),back-.00655*sin(pitch))
      mark.set(x,slope,z)
      if(loss<.0031)break
   }
   if(w.riser>.357&&loss<Infinity){
      // The worn hollow along the middle of a stone is deeper than its
      // two shoulders. Sample the ball as well as the extreme toe.
      const base=mark.y
      pitch=clamp(pitch,-.039,.039)
      roll=clamp(roll,-.063,.063)
      for(let z of [-.0037,.0015,.0091,w.boy?.0114:.0099])for(let side of [-.0024,0,.0024]){
         const h=nav.probe(mark.x+z*dx+side*dz,mark.z+z*dz-side*dx,base,.0034,.0037)
         if(isFinite(h))mark.y=max(mark.y,h+z*sin(pitch)-side*sin(roll))
      }
   }
   return {mark,yaw,pitch,roll}
}
const restWidth=boy=>boy?.083:.066
function reachable(w,step){
   const q=step.mark,p=w.at
   const d=hypot(q.x-p.x,q.z-p.z)
   // Limit the change of level at the hip, never accumulate separate
   // riser allowances from toe, heel and the previous guessed height.
   // Over a known flight the swing predicts a second tread a fraction
   // of a second before the root clears the first one.
   const stepHeight=w.flight&&w.speed>.474&&w.riser>.292?.0452+.013*smooth(1.8,3.2,w.speed):maxRise+.0004
   return abs(q.y-p.y)<stepHeight+max(0,d-.025)*(w.riser>.26?.74:.495)
}
function stableStep(w,step){
   if(reachable(w,step))return true
   // A thin joint exposes the subfloor to the root for one or two ticks.
   // The swinging foot has already selected its lodgement. Compare it with
   // the floor across the stride before dropping it to a different level.
   const d=step.mark.y-w.at.y,h=w.level-w.at.y
   return d*h>0&&abs(d)-min(.009,abs(h))<=maxRise+.0004
}
function settleFoot(w,step){
   if(reachable(w,step))return step
   // A pole, buttress or the terrace under a broken lip can share the
   // same x,z. Test another complete sole closer to the planted hip.
   const {nav,at:p}=w,a=step.yaw
   const x=sin(a),z=cos(a),toe=w.boy?.01742:.01385
   const d=(step.mark.x-p.x)*cos(w.heading)-(step.mark.z-p.z)*sin(w.heading)
   const side=(d>0?1:-1)*restWidth(w.boy)/10
   const safe=p.clone().addScaledVector(across(w.heading),side)
   safe.addScaledVector(ahead(a),-.0052)
   let best=Infinity,result
   const support=(x,z)=>nav.land(x,z,p.y,maxRise+.0004,maxRise+.0004)
   for(let i=0;i<=6;i++){
      const q=step.mark.clone().lerp(safe,i/6)
      const y=support(q.x,q.z),front=support(q.x+toe*x,q.z+toe*z),
         rear=support(q.x-.00655*x,q.z-.00655*z)
      if(!isFinite(front+y+rear))continue
      const gap=max(y,front,rear)-min(y,front,rear)
      const peak=max(y,front,rear),penalty=abs(peak-p.y)*.64+gap+i*.00081
      if(penalty>=best)continue
      best=penalty
      const pitch=gap<.0085?clamp(-atan2(front-rear,toe+.00655),-.361,.363):0
      q.y=max(y,front+toe*sin(pitch),rear-.00655*sin(pitch))
      result={mark:q,yaw:a,pitch,roll:0}
      if(penalty<.0027)break
   }
   if(result)return result
   const h=support(safe.x,safe.z)
   safe.y=Number.isFinite(h)?h:p.y
   return {mark:safe,yaw:a,pitch:0,roll:0}
}
function resetFeet(w){
   w.feet=both.map((s,j)=>{
      const pt=w.at.clone().addScaledVector(across(w.heading),s*restWidth(w.boy)/M)
        .addScaledVector(ahead(w.heading),s*(w.boy?.0036:-.0027))
      const contact=settleFoot(w,foothold(w,pt,w.heading+s*(w.boy?.208:.121),true))
      return {s,...contact,rock:0,lift:0,age:1,strike:0,air:null}
   })
}
export function walker(nav,actor,at,heading,time=0,w={}){
 Object.assign(w,{nav,actor,boy:actor.m.boy,at:at.clone(),heading,clock:time,phase:0,
    running:0,strength:0,cycle:0,period:.36,speed:0,rate:0,turn:0,guide:0,effort:0,excite:0,
    slope:0,grade:0,ramp:0,riser:0,brake:0,level:at.y,distance:0,lean:0,twist:0,aim:0,pendulum:0,look:0,up:0,
    bias:0,flow:0,peer:0,recover:0,fatigue:0,active:false,idle:0,side:1,track:0,trail:0,measure:0,
    inWater:nav.room?0:immersion(at),waterEvents:waterQueue(),wakeX:at.x,wakeZ:at.z,
    wetness:0,soak:.38,drying:0,swim:0,stroke:0,paddle:0,glideStroke:0,
    pace:0,drag:0,settle:0,order:0,hat:0,touch:0,locked:0,levelSpeed:0,
    passage:0,token:0,interlude:0,passPhase:0,appeal:0,sidle:0,stride:0,follow:0,echo:0,drive:0,sweep:0,breath:0,bob:0,jolt:0,stone:0,leftGround:false})
 resetFeet(w)
 balance(w,goal,0)
 w.waveHello=()=>{
    if(w.leap||w.rest||w.ferry?.ride)return
    w.wave=true;w.keepsake=w.horizon=false
    w.settle=1;w.hat=w.release=0;w.greeted=w.clock;w.idle=max(w.idle,.1)
    if(w.greeting){
       const v=w.greeting
       // A turn takes time. Don't rewind a nod or a hand already
       // reaching towards a visitor who has just finished their pivot.
       if(!v.seen||v.beat>3.51)v.beat=0
       v.seen=true
    }
 }
 w.pose=()=>perform(w)
 w.change=p=>{
    if(p===w.actor)return
    w.actor=p;w.boy=p.m.boy;w.settle=0;w.peer=0;w.recover=0;w.fish=null;w.hat=0;w.wave=false;w.horizon=false;w.lastHorizon=-23;w.keepsake=false;w.idle=0;w.greeted=-30
    w.passage=w.token=w.interlude=w.passPhase=w.appeal=w.sidle=0
    if(!w.active&&!w.leap)resetFeet(w)
    balance(w,goal,0);perform(w)
 }
 w.step=(input,dt)=>advance(w,input,dt)
 w.returnTo=(nav,point,yaw)=>{
    // Keep the same public hero object (also held by the map, audio and
    // character switch). Replant both feet and clear all flight impulses.
    const {actor,clock,distance,touch,heldJump,dusk}=w
    const returns=(w.returns||0)+1
    for(const key of Object.keys(w))delete w[key]
    walker(nav,actor,point,yaw,clock,w)
    Object.assign(w,{distance,touch,heldJump,dusk,returns,stone:1})
 }
 perform(w)
 return w
}

// Slow the rotation of the hips while the loaded shoe is still on the
// ground. Release the trailing foot before it can cross the planted leg.
// The locomotion heading is unwrapped. An ankle which passes the back of
// a half-turn must keep travelling along its own continuous arc.
function supportTurn(w,desired,dt){
   const sign=desired<0?-1:1
   let rate=1
   w.transfer=0
   if(abs(desired)<.000001)return 0
   // A gentle curve or the guide on the stairs changes the tangent,
   // without asking for a pivot. Preserve normal step timing there.
   const tracking=smooth(.418,1.171,w.speed)*(1.-smooth(.295,.621,abs(w.guide)))
   const strength=smooth(.065,1.281,abs(desired)/dt)*(1.-.969*tracking)
   const a=w.heading
   const u=sin(a),v=cos(a)
   for(let f of w.feet){
      if(f.air&&f.air.progress>.327)continue
      const release=f.air?smooth(.032,.289,f.air.progress):0
      const strain=(a-f.yaw)*sign
      const dx=(f.mark.x-w.at.x)*M,dz=(f.mark.z-w.at.z)*M
      const forward=(dx*u+dz*v)*sign*f.s
      const lateral=(dx*v-dz*u)*f.s
      const pressure=smooth(.435,1.01,strain)
      const inside=smooth(.011,.085,forward)*(1.-smooth(.032,.105,lateral))
      const urgent=max(pressure,inside)*strength*(1.-release)
      w.transfer=max(w.transfer,urgent)
      rate=min(rate,1.-(.986-.57*w.hairpin)*urgent)
   }
   return desired*rate
}
function motor(w,input,dt){
   const {nav,at,boy}=w
   const desire=input.amount||0,dir=desire?wrap(input.heading-w.heading):0
   const inputRate=desire&&w.asked?wrap(input.heading-w.wish)/dt:0
   w.wish=desire?input.heading:w.heading
   w.steer=abs(inputRate)>5.78?0:follow(w.steer||0,inputRate,25,dt)
   // Camera input steers the path straight away. The shoes and the
   // upper body still pivot over a planted leg. A scripted walk or
   // companion can keep its ordinary turn radius through a doorway.
   const manual=input.relative&&!input.pivot
   const acrossBody=manual&&desire?smooth(.068,.26,abs(dir)):0
   const course=acrossBody?w.heading+dir*acrossBody:
      manual&&!desire&&w.speed>.04?w.course??w.heading:w.heading
   const forward=ahead(course),x=at.x,z=at.z
   const sample=.073
   const high=nav.land(x+forward.x*sample,z+forward.z*sample,at.y,.063,.081)
   const low=nav.land(x-forward.x*sample*.471,z-forward.z*sample*.471,at.y,.046,.057)
   const inclination=((Number.isFinite(high)?high:at.y)-(Number.isFinite(low)?low:at.y))/(1.471*sample)
   w.slope=follow(w.slope,clamp(inclination,-.825,.825),12,dt)
   // Look over the short intermediate landings before unloading the thigh.
   // The front probe alone would momentarily report zero slope in each
   // landing, leading to an acceleration immediately before a descent.
   const near=clamp(inclination,-.695,.695)
   const predict=w.speed>.21||desire>.11
   const fore=predict?.162+.012*w.speed:.104
   const back=fore*.571
   const peek=(l,fallback,range)=>{
      const y=nav.land(x+forward.x*l,z+forward.z*l,at.y,range,range+.01)
      return isFinite(y)?y:at.y+fallback*l
   }
   const rise=peek(fore,near,fore*.734+.023)-peek(-back,near,back*.734+.022)
   const broad=clamp(rise/(fore+back),-.616,.616)
   const stairs=smooth(.13,.346,abs(broad))
   const gradient=lerp(near,broad,stairs*.72)
   w.grade=follow(w.grade,smooth(.09,.423,max(abs(gradient),abs(broad)*1.19,abs(w.slope)*.836)),14.96,dt)
   w.ramp=follow(w.ramp,broad,12.7,dt)
   const stairsHere=w.flight=nav.room==='heart'?stairAt(at,course):footing(at,course)
   const grip=stairsHere?.weight||0
   const wide=stairsHere?.b.wide
   w.riser=follow(w.riser,wide?.45*grip:grip,19,dt)
   const grade=max(w.grade,w.riser*.911)
   const fast=smooth(1.51,3.48,w.speed)
   const rush=travelSpeed(boy,input.run)*(input.catchUp||1)
   const reverse=smooth(1.02,2.18,abs(dir))
   // A quick reversal loads the near leg first. Avoid turning a sprint
   // sideways in one frame, or forcing a minimum turning circle at rest.
   const limit=(7.24-3.81*fast)*(1.-.41*reverse*smooth(.47,2.4,w.speed))
   // A seated half-turn is a planned transfer of weight. Keep manual
   // reversals responsive, but let this pivot span several foot plants.
   const sitting=(w.rest?.stage===1||w.visit||w.ferry?.ride)&&input.pivot
   const pivotRate=manual||input.about?smooth(.39,1.74,abs(dir)):0
   w.hairpin=(manual||input.about)&&desire?w.riser*smooth(.43,1.27,abs(dir)):0
   const cap=sitting?min(limit,boy?3.51:3.29,Math.sqrt(18.4*abs(dir))):lerp(limit,8.92,pivotRate)
   const requested=clamp(dir*13,-cap,cap)
   // The follower first looks towards the turn. Let the supporting shoe
   // finish taking the load before following with the shoulders and hips.
   const react=input.about&&input.pivot?w.riser*smooth(.89,1.93,abs(dir)):0
   w.rate=follow(w.rate,requested,sitting?9.45:21.8-16.13*react,dt)
   const turn=supportTurn(w,desire&&w.rate*dir>0?Math.sign(dir)*min(abs(dir),abs(w.rate*dt)):0,dt)
   w.heading+=turn
   w.turn=follow(w.turn,turn/dt,13,dt)
   w.guide=follow(w.guide,clamp(dir,-1,1),18.7,dt)
   w.glance=follow(w.glance||0,w.guide,19.4,dt)
   w.hurry=!!input.run&&desire>.12
   const incline=clamp((.082+(wide?-stairsHere.grade:max(-w.slope,-gradient)))/.451)
   // Set pace in metres per second, independently of tread pitch.
   // A running stride clears two ordinary risers. A short landing
   // carries its momentum on into the next flight.
   const steep=smooth(.48,.84,abs(stairsHere?.grade??broad))
   // On deep steps the slope probe alternates between a flat slab
   // and its edge. Carry speed over both, without pinning the ankle.
   const stride=wide?(boy?4.72:4.53):(boy?3.58:3.41)-.51*steep
   const tread=input.run?stride+.18*incline:(boy?1.627:1.566)-.129*steep
   const interval=input.run?(boy?.199:.207)+.014*steep:(boy?.311:.321)
   const carry=lerp(1,input.catchUp||1,.64)
   let target=lerp(rush,tread*carry,max(grip,grade))*desire*(1.-.974*reverse)
   // Read the distance to a solid obstacle before the next stride.
   // The brake is based on available space, so holding a key at a wall
   // also leaves both feet planted. Keep stairs on the normal tread solver.
   const bank=smooth(1.278,2.673,abs(w.turn))
   if(input.run)target*=1.-.329*bank*(1.-.794*grip)
   target*=lerp(1,input.run?.72:.80,w.inWater)
   if(w.swim>0)target=lerp(target,min(target,(input.run?2.31:1.18)*desire),w.swim)
   // Load the outside foot before accelerating in the new direction.
   // Preserve small corrections on curves, lose forward speed on a U-turn.
   if(manual&&desire){
      const brake=smooth(.497,1.667,abs(dir))
      // A yielding companion can make a lateral support step while
      // still looking at the oncoming runner.
      const walk=desire*(input.yielding?2.31:input.run?.792:.557)
      target=lerp(target,walk,brake)
      if(brake)w.speed=lerp(w.speed,min(w.speed,walk),brake)
   }
   // Brake before the partner's planted turn, while the body is
   // still facing the old tread. Residual sprint speed through a full
   // half-circle would carry the supporting foot into the other lane.
   if(input.about&&abs(dir)>2.14)w.speed=min(1.49,w.speed)
   if(input.pivot)target=0
   target*=1.-.447*w.transfer*(1.-.652*grip)
   let skim
   w.room=Infinity
   if(grip<.11&&grade<.433&&(target>.02||w.speed>.05)&&nav.contact){
      const probe=.077+.043*fast+.069*smooth(3.65,6.55,w.speed)
      const touch=nav.contact(x,at.y,z,probe,true)
      if(touch){
         const toward=-sin(course)*touch.x-cos(course)*touch.z
         if(toward>.38){
            const room=max(0,probe-touch.depth-.054)
            // Against a round post or a keeper, carry the tangent past
            // the shoulder. Stop when aiming at the centre. Do not slide
            // an idle player or override a companion's path.
            const post=touch.wall==='keeper'||touch.wall?.startsWith('post')
            const pass=post&&manual&&desire?1.-smooth(.879,.971,toward):0
            const bend=pass*(1.-smooth(.003,.076,room))
            if(bend){
               const a=sin(course)+bend*toward*touch.x
               const b=cos(course)+bend*toward*touch.z
               skim=atan2(a,b)
               target*=hypot(a,b)
            }
            const slow=smooth(.367,.816,toward)*(1.-pass)
            if(slow>.68)w.room=room/toward
            const bound=min(sqrt((21.8+13.*smooth(3.34,6.28,w.speed))*room*M),13.3*room*M)
            const crawl=room<.0021?0:bound
            target=lerp(target,min(target,crawl),slow)
            if(slow>=.562&&room<.0021)target=0
         }
      }
   }
   const before=w.speed
   // Brake on the leading heel instead of stopping the root between
   // two moving shoes and then taking two steps in place to square up.
   if(!desire&&w.asked&&before>.16){
      let support=-1
      for(let f of w.feet){
         if(f.air&&f.air.progress<.581)continue
         const spot=f.air?.target?.mark||f.mark
         const lead=(spot.x-at.x)*sin(w.heading)+(spot.z-at.z)*cos(w.heading)
         support=max(support,lead*M)
      }
      const ordinary=before*before/(2*7.94)
      const extra=clamp(support-.101-ordinary,0,.101)*(1.-grade)
      w.finish=clamp(before*before/(2*(ordinary+extra)),4.958,7.94)
   }
   w.asked=desire
   const release=desire?7.94:lerp(w.finish||7.94,7.94,grade)
   const push=(target>before?(input.run?15.46-4.17*smooth(4.72,6.78,before):5.63):
      (before>1.66?13.94+9.72*smooth(2.42,5.39,before):release))
   const intended=towards(before,target,push*dt)
   const speed=.5*(intended+before)
   const travel=w.course=skim??(acrossBody||manual&&!desire?course:w.heading)
   const length=nav.move(at,sin(travel)*speed*dt/M,cos(travel)*speed*dt/M,w)*M
   const measured=length/dt
   w.speed=measured<.931*speed?min(intended,measured):intended
   w.distance+=length
   w.pace=follow(w.pace,measured,24,dt)
   const acceleration=clamp((w.speed-before)/dt,-14.,10)
   w.effort=follow(w.effort,acceleration,13.4,dt)
   w.drag=follow(w.drag,clamp(-w.effort*.096),11.2,dt)
   w.brake=follow(w.brake,clamp(-acceleration*.112),acceleration<0?21:8,dt)
   w.aim=follow(w.aim,wrap(atan2(at.x-x,at.z-z)-w.heading)*smooth(.091,.74,measured)*(1.-pivotRate),16,dt)
   const spring=smooth(1.33-.29*grade,3.26-.861*grade,w.pace)
   w.running=follow(w.running,max(spring,grip*.699*smooth(.77,1.596,w.pace))*(input.run||w.speed>1.67?1:0),13.3,dt)
   w.strength=follow(w.strength,clamp(w.pace/1.15),12.9,dt)
   w.excite=follow(w.excite,clamp(w.pace*.28),w.pace>1.1?5.56:2.38,dt)
   w.fatigue=follow(w.fatigue,w.running,.67,dt)
   w.lean=follow(w.lean,clamp(.079*w.effort,-.73,.72),9.74,dt)
   w.flow=follow(w.flow,clamp(w.turn*.22,-1,1),6.4,dt)
   // Follow the centre of a contact patch, not the gap between two slabs.
   const radius=.023+.028*smooth(.042,2.4,w.speed)
   const dx=forward.x*radius,dz=forward.z*radius
   // Integrate the ground over the stride. Crossing a grout line must
   // not move the entire spine or the camera down into the joint.
   const g=at.y
   let guide=.22*g
   for(const s of both){
      guide+=.116*height(nav,at.x+s*dx,at.z+s*dz,g,.049)
      guide+=.159*height(nav,at.x+s*dx*.643,at.z+s*dz*.643,g,.039)
      guide+=.115*height(nav,at.x+s*dx*.283,at.z+s*dz*.283,g,.028)
   }
   const rate=21.8+w.running*6
   const gradeAhead=lerp(w.slope,w.ramp,.72*w.riser)
   const goal=guide+gradeAhead*w.speed*.00742
   w.levelSpeed+=((goal-w.level)*rate*rate-1.86*rate*w.levelSpeed)*dt
   w.level+=w.levelSpeed*dt
   const walk=w.boy?.352:.367
   // Run faster by lengthening the suspended stride. Keep the old frequency
   // through a corner and let a staircase decide its own rhythm.
   const sprint=smooth(3.09,6.34,w.pace)*(1.-grade)
   const run=lerp(w.boy?.263:.259,w.boy?.225:.222,sprint)
   // A few related steps form a phrase. The walking lines do not drift, as
   // cadence changes the reach and timing of the loose foot, never a planted one.
   const beat=w.clock+(boy?1.467:0.)
   const passage=.574*sin(1.518*beat+.27*sin(2.81*beat))+.31*sin(3.05*beat-.74)+.116*sin(6.17*beat+.121)
   w.cadence=1.+(.039-.015*w.running)*passage*(1.-.58*grip)
   const pivot=clamp(abs(w.turn)*.19)*(1.-smooth(.42,2.,w.speed))
   let period=lerp(walk+.107*(1.-smooth(.11,1.28,w.pace)),run,w.running)
   period*=w.cadence*(1.-grade*(.142+.133*w.running))
   // Shorten the walk on a tight curve before a loaded foot turns
   // too far under the pelvis. Keep the tread rhythm on stairs.
   const curveBeat=smooth(1.007,2.606,abs(w.turn))*(1.-smooth(.312,.67,abs(w.guide)))
   period*=1.-.129*curveBeat*(1.-w.running)
   period=lerp(period,interval*w.cadence,grip*smooth(.514,.978,desire))
   // Repeated deep flights can resonate with a free stride at 1.5
   // treads per step. Share paired risers between the two legs. Use
   // distance along the real arc so inside and outside runners differ.
   const ascent=stairsHere?.along!=null&&stairsHere.dir>.86&&w.hurry&&w.speed>2.69
   if(ascent)period=clamp(2*M*stairsHere.pitch/(w.speed*stairsHere.dir),.174,.234)
   period=lerp(period,.195,max(pivot,w.transfer,.924*abs(w.guide)*(1.-smooth(1.11,2.93,w.speed))))
   if(!desire&&w.speed<.42)period=.271
   w.period=follow(w.period,period,13.7,dt)
   const active=w.pace>.081||w.speed>.121||abs(w.turn)>.385||abs(dir)>.2
   if(!active&&w.idle===0&&w.active)w.pauseCount=(w.pauseCount||0)+1
   w.idle=active?0:w.idle+dt
   return {active,grade,pivot,request:desire,acceleration:target>w.speed?min((target-w.speed)*5.21,push):max((target-w.speed)*7.84,-push)}
}
function launch(w,f,gather=false){
   const r=w.running,step=clamp(w.pace/1.2),grade=w.grade
   // During acceleration the interval between toe-offs can shorten before
   // the hanging foot is ready to land. Its arc has its own clock.
   const turning=max(w.transfer,smooth(.367,.953,abs(w.guide))*(1-smooth(1.11,3.143,w.speed)),smooth(1.67,6.28,abs(w.turn))*(1-smooth(.26,1.42,w.speed)))
   const running=clamp(r+.67*Number(w.hurry)*smooth(.8,2.68,w.speed))
   const sprint=smooth(3.11,6.44,max(w.speed,w.hurry?min(5.32,w.speed+.97):0))*(1.-grade)
   let duration=lerp(w.boy?.295:.305,lerp(w.boy?.382:.377,w.boy?.362:.358,sprint),running)*lerp(1,w.cadence,.71)
   const first=w.order===0||w.clock-w.lastKick>1.5
   if(first)duration=lerp(duration,w.boy?.266:.272,1.-running)
   if(w.hurry&&step<.52)duration=.267
   duration*=1-.187*grade
   // The upper foot should already be carrying weight when the
   // opposite heel passes the nosing. Leave the descent clock alone.
   const upFlight=smooth(.116,.363,w.slope)
   duration=lerp(duration,w.hurry?.284+.022*upFlight:.294+.063*upFlight,w.riser)
   if(first&&w.leap?.stage==='land'&&!w.leap.sailing){
      // The trailing boot is already in flight when the lead foot
      // catches a running jump. Complete the remaining swing, not a
      // second full stride with both feet off the ground.
      duration=lerp(duration,w.boy?.211:.218,w.leap.through||0)
      duration=lerp(duration,.198,w.leap.stairs*running)
   }
   duration=lerp(duration,.196-.046*w.hairpin,turning)
   if(gather){duration=clamp(.171+.196*f.mark.distanceTo(w.at)*M,.175,.272);f.gathered=true}
   f.air={from:f.mark.clone(),fromYaw:f.yaw,base:f.pitch,fromRoll:f.roll,
     toe:f.rock,run:r,step,grade,duration,start:w.phase,progress:0,
     gather,target:null,side:f.s,first,quality:1+.048*sin(2.697*w.clock-3.145*f.s)+.032*sin(1.443*w.clock+2.633*f.s)}
   f.age=0;w.order++;w.lastKick=w.clock
}
// On a continuous bank the final heel should come down near the
// contour through the supporting foot. A stair needs a whole tread,
// but a slope lets us shorten a braking step instead of kneeling on it.
function contour(w,step,s,at,other){
   const dir=ahead(w.heading),side=across(w.heading)
   const centre=at.clone().addScaledVector(side,s*restWidth(w.boy)/M)
   const stance=other.mark
   const relaxed=abs((stance.x-at.x)*dir.x+(stance.z-at.z)*dir.z)<.0123
   const weight=relaxed?.77:.21
   let best=Infinity,pick=step
   function rate(c){
      const p=c.mark
      const dx=p.x-at.x,dz=p.z-at.z
      const reach=abs(dx*dir.x+dz*dir.z)
      const bias=abs((p.x-centre.x)*side.x+(p.z-centre.z)*side.z)
      const loss=weight*abs(p.y-stance.y)+(1.-weight)*abs(p.y-at.y)+
         1.5*max(0,reach-.0067)+.171*reach+.124*bias
      if(loss<best){pick=c;best=loss}
   }
   rate(step)
   for(const d of [0,.0036,-.0036,.0066,-.0066]){
      const q=centre.clone().addScaledVector(dir,d)
      const c=foothold(w,q,step.yaw,false)
      const h=w.nav.probe(c.mark.x,c.mark.z,c.mark.y,.0022,.0046)
      if(!Number.isFinite(h)||abs(c.mark.y-at.y)>.0092||abs(h-c.mark.y)>.0018)continue
      rate(c)
   }
   return pick
}
function bank(w,f,g){
   return w.riser<.31&&max(abs(f.pitch),abs(g.pitch),abs(f.roll),abs(g.roll))>.112
}
function nominate(w,f,motion,u){
   const {s}=f,{at,speed,period,heading,running}=w
   const air=f.air
   const time=air.duration*(1-u)
   // Put the first returning foot under the turning pelvis. The old
   // forward stride could still target two steps up while the player's
   // centre of mass was already going down.
   if(w.hairpin>.43&&!air.gather){
      const dir=heading+clamp(wrap(w.course-heading),-.957,.957)
      const q=at.clone().addScaledVector(ahead(w.course),.1*speed*(time+.046))
         .addScaledVector(across(dir),s*.0105)
      // On a reversal the inside toe can still be on the upper riser.
      // Choose its next pivot on this tread, closer to the descending
      // hip, rather than swivelling on a second stair above the hip.
      const down=smooth(.13,.39,-(w.flight?.grade||0))
      if(down)q.addScaledVector(ahead(w.course),down*.0097)
      air.target=settleFoot(w,foothold(w,q,dir,true))
      air.last=u
      return
   }
   const accel=motion.acceleration,stop=accel<0?min(time,max(0,-speed/accel)):time
   const touchdown=max(.0,speed+accel*stop)
   const edge=max(w.grade,smooth(.074,.419,abs(w.slope)))
   const lead=min(.237-.031*running+.064*smooth(3.62,6.62,touchdown),.454*touchdown*max(.091,2*period-air.duration))*
        (1-edge*lerp(.198,.407,smooth(.086,-.35,w.slope))-.162*w.riser*smooth(.117,.359,w.slope)*(1.-running))
   const d=min((speed+.5*accel*stop)*stop+lead,(w.room+.015)*M)
   const amount=air.gather?0:clamp(touchdown*1.069)
   const aiming=clamp(w.turn*.094+w.guide*.392,-.55,.55)
   const followCurve=(1.-smooth(.291,.714,abs(w.guide)))*smooth(.617,1.285,w.speed)
   // Forecast a sustained curve, but never aim the foot past a newly
   // requested straight heading. The turn of a held Q/E key and a single
   // switch from W to A give different destinations for the same ankle.
   const heelTime=time+.181-.094*running
   const reachTime=time+lead/max(.831,speed)
   const arc=wrap(w.wish-heading)
   const bound=(angle,duration)=>{
      const edge=arc+w.steer*duration
      return clamp(angle,min(0,edge),max(0,edge))
   }
   const advance=bound(lerp(aiming,clamp(w.turn*heelTime,-.76,.76),followCurve),heelTime)
   const yaw=heading+advance
   const travel=heading+bound(lerp(advance*.674,w.turn*.5*reachTime,followCurve),.5*reachTime)+clamp(w.aim,-.863,.863)*.632
   const forward=ahead(travel)
   const stride=lerp(restWidth(w.boy),w.boy?.059:.049,amount)-.009*running+
      .022*min(1,abs(w.guide)+.315*abs(w.twist))+.005*w.riser
   const dest=at.clone().addScaledVector(forward,d/M)
      .addScaledVector(across(yaw),s*stride/M)
      .addScaledVector(ahead(yaw),lerp(s*(w.boy?.0033:-.0021),-.001+.001*running,amount))
   if(air.gather){
      const stance=w.feet[s>0?0:1]
      const aheadOfHip=(stance.mark.x-at.x)*sin(heading)+(stance.mark.z-at.z)*cos(heading)
      const stagger=-.0027*Math.tanh(aheadOfHip*136.)*(1.-w.riser)
      dest.x=at.x+cos(heading)*s*stride/M+sin(heading)*stagger
      dest.z=at.z-sin(heading)*s*stride/M+cos(heading)*stagger
   }
   dest.y=w.level+(dest.x-at.x)*forward.x*w.slope+(dest.z-at.z)*forward.z*w.slope
   const orientation=yaw+s*lerp(w.boy?.19:.135,.039-.028*running,amount)
   const rough=motion.grade>.031||u>.317
   if(!air.gather)matchTread(w,dest,orientation)
   let picked=foothold(w,dest,orientation,rough)
   // A traveller resting on stairs can share the support tread. Plant
   // alongside the loaded foot only when that step is within easy reach.
   if(air.gather&&w.riser>.49&&w.speed<.67){
      const other=w.feet[s>0?0:1]
      const d=(other.mark.x-at.x)*forward.x+(other.mark.z-at.z)*forward.z
      if(!other.air&&abs(d)<.0164){
         const side=across(heading)
         const q=at.clone().addScaledVector(forward,d).addScaledVector(side,s*stride/M)
         q.y=other.mark.y
         const pair=foothold(w,q,orientation,true)
         if(abs(pair.mark.y-other.mark.y)<.004)picked=pair
      }
   }
   // If two adjoining treads lie equally close to the predicted landing,
   // prefer the one ahead of the projected hip. Commit while the sole is
   // still high enough to clear the nosing, not just before it touches.
   if(!air.gather&&w.riser>.42&&speed>.57){
      const projected=(speed+.5*accel*stop)*stop
      const step=p=>((p.x-at.x)*forward.x+(p.z-at.z)*forward.z)*M-projected
      const prog=step(picked.mark)
      if(prog<-.041){
          const q=at.clone().addScaledVector(forward,(projected+.175)/M)
              .addScaledVector(across(yaw),s*stride/M)
          q.y=w.level+(q.x-at.x)*forward.x*w.slope+(q.z-at.z)*forward.z*w.slope
          matchTread(w,q,orientation)
          const test=foothold(w,q,orientation,true)
          if(step(test.mark)>prog+.031&&step(test.mark)<.289)picked=test
      }
   }
   const opposite=w.feet[s>0?0:1]
   // Under light pressure ease back to a single step. At running
   // speed retain the farther landing selected by the moving ankle.
   // Once a tread is selected, don't exchange it for the neighbouring step
   // in the last few frames just because the projected toe crossed a joint.
   const support=opposite.air?.target?.mark||opposite.mark
   if(w.riser>.468&&w.flight&&abs(picked.mark.y-support.y)>.024&&speed>.372&&speed<1.16){
      const {pitch}=w.flight
      const pull=clamp(pitch,.024,.044)
      const q=picked.mark.clone().addScaledVector(forward,-pull)
      q.y=support.y+Math.sign(picked.mark.y-support.y)*w.flight.b.rise
      matchTread(w,q,orientation)
      const next=foothold(w,q,orientation,true)
      const lag=((next.mark.x-at.x)*forward.x+(next.mark.z-at.z)*forward.z)*M-(speed+.5*accel*stop)*stop
      if(lag>-.126&&abs(next.mark.y-support.y)<.024)picked=next
   }else if(w.riser<.586&&edge>.239&&u>.27&&speed<1.276&&running<.231&&!opposite.air&&abs(picked.mark.y-opposite.mark.y)>.024){
      for(let j=1;j<=4;j++){
         if(j*.047>d-.071*time)break
         const q=dest.clone().addScaledVector(forward,-j*.0047)
         const test=foothold(w,q,orientation,true)
         if(abs(test.mark.y-opposite.mark.y)<.024){
            picked.mark=test.mark;picked.roll=test.roll;picked.pitch=test.pitch;break
         }
      }
   }
   picked=settleFoot(w,picked)
   const stance=w.feet[s>0?0:1]
   if(air.gather&&speed<.586&&!stance.air&&bank(w,picked,stance)){
      picked=contour(w,picked,s,at,stance)
   }
   if(!air.target||u<.18)air.target=picked
   else{
      const b=air.target,a=clamp((u-air.last)*lerp(20,9,smooth(.29,.89,u)))
      b.mark.lerp(picked.mark,a)
      b.yaw+=(picked.yaw-b.yaw)*a
      b.pitch=lerp(b.pitch,picked.pitch,a);b.roll=lerp(b.roll,picked.roll,a)
   }
   air.last=u
}
// If the key is released before the ankles pass, finish the swing beside
// the loaded shoe. A curb can sit just beyond the predicted resting hip.
// In that case the already selected higher tread would require a second,
// backwards step immediately after touchdown.
function stopOnTread(w,f,a,t){
   const other=w.feet[f.s>0?0:1]
   if(a.gather||!a.target||abs(w.guide)>.195)return
   // A sprint can already be aiming two treads down when the key is
   // released. Recompute the braking reach even in double suspension.
   // Otherwise the ankle stops at the lip, still targeting the floor
   // below, and drops a full step the moment the heel rolls flat.
   if(t<.78&&w.flight&&w.riser>.58&&w.ramp<-.08){
      const dir=ahead(w.heading)
      const dt=min((1.-t)*a.duration,w.speed/12)
      const distance=dt*(w.speed-6*dt)
      const aheadOfStop=mark=>mark.clone().sub(w.at).dot(dir)*M-distance
      if(aheadOfStop(a.target.mark)>.267){
         const q=w.at.clone().addScaledVector(dir,(distance+.066)/M)
             .addScaledVector(across(w.heading),f.s*restWidth(w.boy)/M)
         q.y=w.level+(distance+.066)*w.slope/M
         matchTread(w,q,a.target.yaw)
         const step=foothold(w,q,a.target.yaw,true)
         if(aheadOfStop(step.mark)>-.124&&step.mark.y>a.target.mark.y+.013&&stableStep(w,step)){
            a.target=step;a.seated=true
            a.braking={from:a.curve?.mark.clone()??step.mark.clone(),since:t}
            return
         }
      }
   }
   if(t>.56||other.air||w.speed>2.24)return
   const support=other.mark
   const hill=bank(w,a.target,other)
   if(!hill&&(w.speed>1.78||abs(support.y-w.at.y)>.006||abs(a.target.mark.y-support.y)<.009))return
   const dir=ahead(w.heading),right=across(w.heading)
   const brake=lerp(w.finish||7.94,7.94,w.grade)
   // Run braking is stronger until the legs slow to walking pace.
   const slow=hill?min(1.66,w.speed):w.speed
   const travel=(w.speed**2-slow**2)/(2*13.94)+slow**2/(2*brake)
   const rest=w.at.clone().addScaledVector(dir,travel/M)
   const lag=(rest.x-support.x)*dir.x+(rest.z-support.z)*dir.z
   if(abs(lag)>(hill?.0306:.0178))return
   const aim=rest.clone().addScaledVector(right,f.s*restWidth(w.boy)/M)
   aim.y=hill?w.at.y+travel*w.slope/M:support.y
   let step=foothold(w,aim,w.heading+f.s*(w.boy?.19:.135),!hill)
   if(hill){
      rest.y=aim.y
      step=contour(w,step,f.s,rest,other)
      if(t>.51||a.target.mark.distanceTo(step.mark)>.034||a.target.mark.distanceTo(rest)<.0116)return
   }else if(abs(step.mark.y-support.y)>.004)return
   if(!stableStep(w,step))return
   a.target=step;a.seated=true
   a.braking={from:a.curve?.mark.clone()??step.mark.clone(),since:t}
}
function swing(w,f,motion,dt){
   const a=f.air
   if(w.hairpin>.54&&a.progress<.711&&!a.redirect){
      a.seated=false;a.redirect=true;a.braking=null
      a.duration=min(a.duration,.156)
   }
   const accelerate=1.+.448*w.transfer*smooth(.262,.572,a.progress)
   const t=a.progress=clamp(a.progress+dt*accelerate/a.duration),s=f.s
   // A step on a riser may be chosen early. Retarget it in the air
   // when the traveller accelerates, brakes or turns before touchdown.
   // Contact remains immutable from heel strike to the next toe-off.
   if(!motion.request&&!a.braking)stopOnTread(w,f,a,t)
   if(a.seated&&t<.646-.231*w.riser&&(!a.braking||motion.request)){
      const x=a.target.mark.x-w.at.x,z=a.target.mark.z-w.at.z
      const prediction=w.speed*(1.-t)*a.duration*.1
      const lateral=abs(x*cos(w.heading)-z*sin(w.heading))
      const ahead=x*sin(w.heading)+z*cos(w.heading)-prediction
      const reach=lerp(.019,.029,w.running)
      if(!a.gather&&(ahead<-.0096||ahead>reach+.009||lateral>.021)){
         a.seated=false;a.braking=null
         a.last=t-.027
      }
   }
   if(!a.seated)nominate(w,f,motion,t)
   const hazard=max(w.grade,smooth(.04,.317,abs(w.slope)))+.81*smooth(.005,.011,abs(w.at.y-a.target.mark.y))
   if(t>=lerp(.739,.32,clamp(hazard*1.51))&&!a.seated){
      a.seated=true
      a.target=settleFoot(w,foothold(w,a.target.mark,a.target.yaw,true))
   }else if(a.seated&&!stableStep(w,a.target))a.target=settleFoot(w,a.target)
   // Avoid popping across a tread when a run is released into a walk.
   // Ease the free ankle over the remaining arc, converging to the exact
   // selected stone with zero residual at touchdown.
   const desired=a.target
   if(!a.curve||t<.109){
      a.curve={...desired,mark:desired.mark.clone()}
   }else{
      const path=a.curve
      const dtWeight=1-exp(-dt*(23.61+10.*w.running))
      const gain=lerp(dtWeight,1,smooth(.679,.961,t))
      if(a.braking){
         const {from,since}=a.braking,u=clamp((t-since)/(1.-since))
         path.mark.lerpVectors(from,desired.mark,smooth(-.066,.678,u))
         path.mark.y=lerp(from.y,desired.mark.y,smooth(-.12,.984,u))
      }else path.mark.lerp(desired.mark,gain)
      path.yaw+=(desired.yaw-path.yaw)*gain
      path.pitch=lerp(path.pitch,desired.pitch,gain)
      path.roll=lerp(path.roll,desired.roll,gain)
   }
   const {mark,yaw,pitch,roll}=a.curve
   const rise=(mark.y-a.from.y)*M
   const climbing=smooth(.044,.161,rise),descending=smooth(.062,.22,-rise)
   const runningFlight=lerp(a.run,w.running,.603*t)
   const riserGrip=1.-.789*smooth(.324,.918,runningFlight)*(1.-w.riser)
   // A longer boot coming off a low stair must turn upward before
   // its toe crosses the next riser. Let the knee lead that stride.
   const tuck=w.boy?.063*smooth(.169,.354,rise)*(1.-.53*runningFlight)*riserGrip:0
   // Clear the stone with the knee first. The boot should already be
   // slowing horizontally when its sole settles onto the next tread.
   const ascent=climbing*w.riser*(a.gather||a.first?0:1)
   // On long uphill strides the rear foot crosses *several* risers.
   // Hold it behind the hip until the next edge clears, then set it
   // down as the body reaches the higher tread. Moving it to full height
   // too early pins the knee against the chest through half the swing.
   const bound=ascent*smooth(.39,.688,rise)
   const brake=(.073*ascent-.111*bound)*smooth(.205,.931,t)
   const k0=smooth(.154*climbing*riserGrip+tuck,1.-.138*descending*riserGrip,t+brake),shock=sin(PI*t)**2
   // A little less speed through toe release, then fold and sweep through
   // the line of support. Separate the first step and turn-in-place.
   const followThrough=a.first||a.gather?0:smooth(.31,1.27,w.pace)*(1.-w.grade)
   const k=k0+shock*followThrough*lerp(-.041+.036*smooth(.17,.55,t),-.059+.044*smooth(.38,.671,t),runningFlight)
   const running=lerp(a.run,w.running,.624*t)
   const step=lerp(a.step,w.strength,t)
   f.mark.copy(a.from).lerp(mark,k)
   // Bring the toe above the next nosing before it moves across the riser.
   // On descent let the toe reach out, then accept the weight on the heel.
   const shortDrop=descending*(1.-smooth(.236,.373,-rise))
   const sink=descending*w.riser*smooth(.56,1.48,w.speed)
   const dropStart=.111+.091*descending+shortDrop*(a.gather?.318:.174)-.154*sink
   // Lead with the toe over a drop. The sole probe below still follows
   // the lip until the rear of the shoe has physically cleared it.
   const reachDown=.116*sink*smooth(.094,.414,t)*(1-smooth(.493,.867,t))
   f.mark.y=lerp(a.from.y,mark.y,rise>0?smooth(.006,.917-.142*climbing-.56*tuck+.166*bound,t):smooth(dropStart,.998-.071*sink,t+reachDown))
   const rough=clamp(.72*a.grade+.561*w.riser+.665*climbing+.433*descending)
   // The sole rocks through late support. Keep clearance small as the
   // ankles pass and let the heel reach ahead only once the thigh slows.
   const climb=climbing*max(w.riser,w.grade)
   const down=descending*max(w.riser,w.grade)
   const riseOff=(a.gather?.012:a.first?.024:lerp(.024,.032,step)+(.071+.028*smooth(3.68,6.59,w.pace))*running*(1-.92*climb))*a.quality
   const arc=lerp(1.-.109*sin(PI*t)+.264*cos(2*PI*t),1.+.58*sin(2*PI*t),running)
   const height=riseOff*arc+.034*abs(rise)+(.043-.017*running-.017*climb)*rough
   const stepHeight=lerp(height,.023+.008*running,down)
   const sprint=running*smooth(3.19,6.29,w.pace)*followThrough*(1.-rough)
   // At full speed the heel rises as soon as weight leaves the toe.
   // Keep the shin folded until the knee passes the standing leg.
   const recoil=smooth(0,.195,t)*(1.-smooth(.225,.513,t))
   const unfold=smooth(.414,.696,t)*(1.-smooth(.702,.989,t))
   // Clear the first and the last exposed edge earlier. On the descent
   // unfold the knee into the drop, without first pulling the heel up.
   const edge=1-smooth(.224,.328,rise)
   const tipUp=(.049+.034*edge)*smooth(.0,.329,t)*(1.-smooth(.279,.635,t))
   // A short vertical set-down follows toe clearance. It has no effect
   // on the landing mark, the stride frequency or the length of a step.
   const clear=ascent*(.025+.009*running-.016*bound)*smooth(.527,.759,t)*(1.-smooth(.782,.994,t))
   f.lift=clear+shock*(stepHeight+.014*w.inWater+.013*climb*smooth(.403,.738,rise))+tipUp*climbing+sprint*(.073*recoil+.049*unfold)
   // The heel is still descending as the shin swings out. Leave
   // clearance until the last part of the arc, before the heel plants.
   const reachHeel=followThrough*(1-running)*(1-rough)*smooth(.63,.894,t)*(1-smooth(.894,1,t))
   f.lift+=.0063*reachHeel
   const travel=ahead(w.heading),side=across(w.heading)
   f.mark.addScaledVector(side,s*shock*(.00053+.00019*(1.-step)+.00042*running))
   // A foot leaving the ground folds behind the thigh. Keep a live arc
   // on a tight bend; never pull a free ankle sideways past the other shin.
   let d=(f.mark.x-w.at.x)*travel.x+(f.mark.z-w.at.z)*travel.z
   const sx=((f.mark.x-w.at.x)*side.x+(f.mark.z-w.at.z)*side.z)*s
   const reach=.0401+.0006*w.running+.0046*smooth(3.18,6.47,w.pace)+.0062*climbing
      -.0064*sprint*(1.-smooth(.057,.248,t))
   // The fastest swing is the first stride across a curb. Soften the
   // horizontal reach in advance and release it at heel strike.
   const softness=.0046+.0099*runningFlight*sin(PI*t)**2+.0068*sprint*(1.-smooth(.05,.174,t))
   const ease=(z,l)=>z<=l-softness?z:l-softness+softness*Math.tanh((z-l+softness)/softness)
   // On the first drop past a landing, let the heel reach its chosen
   // tread. Holding it under the knee can strand it on the upper lip.
   const extend=down*smooth(.35,.729,t)*(w.boy?.0057:.0014)
   // A shorter thigh can't hold the shoe out at full horizontal reach
   // while lifting it two risers. Let the shin unfold on the way down.
   const load=ascent*running*smooth(.203,.492,rise)*smooth(.292,.654,t)*(1.-smooth(.831,1.,t))
   const front=.0303+extend-.0065*w.running-(w.boy?.0031:.0079)*load+.0056*smooth(3.62,6.59,w.pace)-.0117*sprint*unfold*(1.-smooth(.603,.882,t))
   f.mark.addScaledVector(travel,(d>0?ease(d,front):-ease(-d,reach))-d)
   // Unload the heel before turning the shoe. Brake its angular motion
   // along the end of a short pivot so the toe plants without a snap.
   const toeTurn=smooth(.63,2.437,abs(w.turn))*(1.-smooth(.32,.72,abs(w.guide)))
   const targetYaw=lerp(a.fromYaw,yaw,lerp(k,smooth(-.039,.914,t),toeTurn))
   const cap=15.07*dt*(1.-.878*smooth(.744,1,t))
   f.yaw=towards(f.yaw,targetYaw,cap)
   const bend=max(w.transfer,smooth(.72,3.14,abs(w.turn)))
   const inside=-s*sin(f.yaw-w.heading)
   const stepOut=(w.boy?.0112:.00935)*max(0,inside-.059)
   const other=w.feet[s>0?0:1]
   const crossing=max(0,s*sin(other.yaw-w.heading)-.064)
   const danger=1.-smooth(.006,.021,abs(d-((other.mark.x-w.at.x)*travel.x+(other.mark.z-w.at.z)*travel.z)))
   const room=max(smooth(.052,.62,bend),smooth(.084,.282,max(inside,crossing)))
   const stance=-s*((other.mark.x-w.at.x)*side.x+(other.mark.z-w.at.z)*side.z)
   const narrow=clamp(.0041-stance,0,.0028)*smooth(.081,.296,inside)*danger
   const width=(w.boy?.00368:.00311)+.0011*danger+.0022*room+narrow+
       (stepOut+(w.boy?.00985:.00684)*crossing)*room
   // Without this small outward sweep on a hairpin the returning boot
   // grazes the support toe, even with the ankle centres well separated.
   const margin=.00098
   const spread=max(width-sx,0)+max(0,margin-abs(sx-width))**2/(4*margin)
   // A chord between successive footprints cuts the inside of a bend.
   // Bring the airborne shoe back to the hip line as the torso turns,
   // keeping the endpoints and the support footprint entirely fixed.
   const turnLoad=max(smooth(.062,.422,abs(w.turn)),smooth(.009,.013,sx))
   const curve=turnLoad*smooth(.012,.34,t)
   const standard=(w.boy?.0064:.0055)+.0021*room+.0013*w.riser+.0017*smooth(.586,.978,t)
   const excess=max(0,sx-standard)
   const guided=max(width,sx-excess+.00182*Math.tanh(excess/.00182))
   f.mark.addScaledVector(side,s*(spread*smooth(.001,.274,t)+curve*min(0,guided-sx)))
   if(a.redirect){
      // Ease off the lateral clearance arc *before* the new heel bears
      // weight. Applying the sweep at contact can move it off its step.
      const settle=smooth(.32,.925,t)*w.riser
      f.mark.x=lerp(f.mark.x,mark.x,settle)
      f.mark.z=lerp(f.mark.z,mark.z,settle)
   }
   f.pitch=lerp(a.base,pitch,k)
   f.roll=lerp(a.fromRoll,roll,k)+.022*s*shock
   const toe=a.gather?.195:lerp(.286+.431*step+.48*running,.247+.187*step,smooth(.288,.183,a.duration))
   let heel=lerp(.086+.157*step,.087,running)*(1.-.49*motion.grade)
   heel=lerp(heel,-.278,smooth(.06,.403,-w.slope))
   if(a.gather)heel=.041
   else if(a.first)heel*=.73
   const release=max(a.toe,a.first?.134:a.gather?.089:toe*(1.-.29*climb-.412*down))
   // The rear boot can leave a landing almost flat. A fast pop onto
   // its toe would throw the knee forward in one frame. Allow time
   // to roll before the heel reaches the top of its arc.
   const level=smooth(.398,.602,release)*(1.-smooth(.035,.183,a.toe))*(1.-rough)*(1.-running)*(1.-smooth(.40,.65,t))
   const flat=a.gather?1.-rough:max(level,smooth(.123,.686,release-a.toe)*(1.-sprint))
   const high=lerp(.194,.269,running)+(.071+.044*(1-running)*(1-rough))*flat+(a.gather?0:.052*level)
   f.rock=lerp(a.toe,release,smooth(-.056+.056*flat,high,t))-(release+heel)*smooth(high,.807+.052*running,t)
   // Keep the heel turning across release. On a level stride the
   // tangent is still moving as the forefoot leaves the stone.
   if(!w.boy&&!a.gather&&!a.first&&t<.16){
      const roll=smooth(.48,.69,a.toe)*(1.-smooth(.81,.958,a.toe))*(1.-rough)*(1.-running)
      f.rock+=2.06*t*(1.-smooth(.004,.16,t))*roll
   }
   if(t>=1){
      f.air=null;f.rock=-heel;f.strike=-heel;f.age=0;f.lift=0
      w.jolt=min(1,w.jolt+.28*step+.13*running)
      impact(w,f,0,a.gather)
   }
}
function immersion(p){
   return clamp(waterDepthAt(p.x,p.y,p.z)/.045,0,1)
}
const wetThreshold=.08
// Physics may advance several times per draw. Keep the newest
// impacts and recycle their records as soon as the renderer reads them.
function waterQueue(){
   const slots=Array.from({length:rippleSlots},()=>({x:0,y:0,z:0,strength:0,landing:0}))
   let head=0
   return {
      length:0,
      push(p,y,strength,landing){
         const e=slots[head]
         e.x=p.x;e.y=y;e.z=p.z;e.strength=strength;e.landing=landing
         head=(head+1)%rippleSlots
         this.length=min(rippleSlots,this.length+1)
      },
      shift(){
         if(this.length)return slots[(head+rippleSlots-this.length--)%rippleSlots]
      }
   }
}
function impact(w,f,landing=0,gather=false){
   if(w.swim>.5&&!landing)return
   w.touch++
   const hit=w.nav.probe(f.mark.x,f.mark.z,f.mark.y,.014,.024)
   const stone=isFinite(hit)&&w.nav.surface?w.nav.surface():''
   w.inWater=w.nav.room?0:immersion(w.at)
   const footDepth=w.nav.room?0:immersion(f.mark)
   const wet=max(w.inWater,footDepth)>wetThreshold
   if(wet){
      const splash=footDepth>wetThreshold?f.mark:w.at
      w.waterEvents.push(splash,waterLevelAt(splash.x,splash.y,splash.z),landing?.93+.46*landing:.42+.28*w.running,landing)
   }
   const kind=wet?'water':/hoistCart|teak/.test(stone)?'board':/lawn|leaves|grout|loam|bush/.test(stone)?'turf':
     /bronze|patina|ropeIron|pipe|moorRail|oldGold|inlay|harbour/.test(stone)?'brass':w.nav.berth?'quay':'flagstone'
   w.impact={t:w.clock,speed:landing?max(w.pace,1.4):w.pace,landing,gather,side:f.s,kind}
}
function ground(w,f,dt){
   f.age+=dt
   const t=w.heading
   const dist=(sin(t)*(w.at.x-f.mark.x)+cos(t)*(w.at.z-f.mark.z))*M
   const load=clamp(.244*w.pace+.026*w.effort)
   const fast=w.running*smooth(3.757,6.339,w.pace)*(1.-w.grade)
   const elbow=lerp(.386,.355,w.running)-.023*fast
   const incline=smooth(.058,.471,w.slope)
   const carrying=w.riser*incline*smooth(.66,1.53,w.pace)
   const extend=smooth(.175-.079*incline-.103*w.running-.064*fast+.035*carrying,elbow-.055*incline,dist)*(.793+.112*w.running+.163*incline-.183*carrying)
   // Let a long, level stride finish rolling over the toe as the pelvis
   // passes the planted mark. Keep the sole tangent to the same stone.
   // At walking speed a short first stance ends before the usual
   // toe roll has started. Raise the heel gradually with acceleration.
   const push=w.order===1 ? .18*smooth(.073,.193,dist)*(1.-smooth(.68,1.05,w.pace))*(1.-smooth(.04,.28,w.brake)) : 0
   // Carry the roll beyond the end of the ankle's first extension.
   // Slowing it there lets the hip pull the knee straight for one
   // frame immediately before the rear toe lifts.
   const roll=(.218*smooth(.329,.437,dist)+(w.boy?0:.087*smooth(.37,.438,dist))+push)*w.strength*(1-w.running)*(1-w.riser)*
      (1-smooth(.041,.269,abs(w.slope)))
   const toe=f.strike*(1-smooth(0,.105-.043*w.running,f.age))+(extend*(.897+.103*load)+roll)*
      (1.-.419*smooth(.119,.472,-w.ramp))*
      (1.-smooth(.012,.264,w.idle))
   f.rock+=clamp(toe-f.rock,-12.6*dt,13.77*dt)
   f.lift=0
}
function kick(w,motion,dt){
   // A joint in the paving can force a safe foothold away from the
   // nominal stance. Once placed, accept that foot until the next move.
   if(motion.request)for(const f of w.feet)f.gathered=false
   if(!w.active&&motion.active){
      w.active=true;w.phase=0;w.order=0
      const a=w.heading,trailing=w.feet.map(f=>sin(a)*f.mark.x+cos(a)*f.mark.z)
      const turn=w.guide+w.flow
      w.side=abs(turn)>.08?Math.sign(turn):trailing[1]>trailing[0]?-1:1
      launch(w,w.feet[w.side>0?1:0])
   }
   if(w.active){
      const rest=clamp(w.order-1-w.phase,-.33,.75)
      w.phase+=dt/w.period+dt*max(0,rest)*8
   }
   for(let f of w.feet){
      if(f.air)swing(w,f,motion,dt)
      else ground(w,f,dt)
   }
   if(w.active){
      const side=w.side*(w.order%2?-1:1)
      const f=w.feet[side>0?1:0]
      const d=((w.at.x-f.mark.x)*sin(w.heading)+(w.at.z-f.mark.z)*cos(w.heading))*M
      const urgent=abs(w.heading-f.yaw)>.624&&abs(w.guide)>.3
      const opposite=w.feet[side>0?0:1]
      const lag=((w.at.x-opposite.mark.x)*sin(w.heading)+(w.at.z-opposite.mark.z)*cos(w.heading))*M
      const shift=w.riser<.65&&!opposite.air&&lag+w.speed*.152>.371
      const stretch=lerp(.396,.347,w.running)-.103*smooth(.142,.455,w.slope)
      const early=shift||urgent||w.transfer>.536||d>stretch
      const away=w.clock-w.lastKick
      // Permit the trailing leg to start recovery before its knee locks,
      // especially on the first stride after a long jump.
      // After touchdown on a rising flight, recover the loaded heel
      // before the next two risers pull the supporting knee straight.
      const catchStep=w.order===1&&w.leap?.stage==='land'&&!w.leap.sailing?w.leap.stairs:0
      const trailingLimit=.414-.102*w.running*smooth(3.97,6.432,w.pace)*(1.-w.grade)-.192*catchStep*w.running
      const due=w.hairpin>.23?!opposite.air||opposite.air.progress>.957:
         away>=w.period-.0041||early&&away>.125||d>trailingLimit&&away>.049
      const decelerating=!motion.request&&w.speed<.695&&abs(w.guide)<.201
      if(motion.active&&due&&!f.air&&(f.age>.044||d>.276)&&(!decelerating||d>.19))launch(w,f,decelerating)
      else if(!motion.active&&w.clock-w.lastKick>.175){
         const best=w.feet.map(g=>{
            const point=w.at.clone().addScaledVector(across(w.heading),g.s*restWidth(w.boy)/M)
            const d=hypot(g.mark.x-point.x,g.mark.z-point.z)*M
            const depth=((g.mark.x-w.at.x)*sin(w.heading)+(g.mark.z-w.at.z)*cos(w.heading))*M
            const other=w.feet[g.s>0?0:1]
            const placed=abs(other.mark.y-g.mark.y)<.004&&abs((other.mark.x-g.mark.x)*sin(w.heading)+(other.mark.z-g.mark.z)*cos(w.heading))<.014
            const rise=abs(other.mark.y-g.mark.y)
            // If weight has already arrived on the next step, let the
            // traveller rest in a staggered stance instead of shuffling.
            const hill=bank(w,g,other)
            const split=!hill&&rise>.008&&rise<.023&&!other.air&&
               abs((g.mark.x-other.mark.x)*sin(w.heading)+(g.mark.z-other.mark.z)*cos(w.heading))<.044
            const allowance=hill?lerp(.129,.068,smooth(.002,.006,rise)):split?(depth>0?.286:.227):lerp(depth>0?.183:.158,placed?.184:.092,w.grade)
            return [g,g.air||g.gathered?0:max(d/allowance,abs(wrap(g.yaw-w.heading))/.574)]
         }).sort((a,b)=>b[1]-a[1])[0]
         if(best[1]>1&&!w.feet.some(g=>g.air))launch(w,best[0],true)
         else if(!w.feet.some(g=>g.air))w.active=false
      }
   }
   w.jolt*=exp(-dt*15)
   const direction=ahead(w.heading)
   const [left,right]=w.feet
   const d=(right.mark.x-left.mark.x)*direction.x+(right.mark.z-left.mark.z)*direction.z
   const raw=clamp(d*M/(.578+.279*w.running),-1,1)
   w.stride=follow(w.stride,raw,33.,dt)
   w.follow=follow(w.follow,w.stride,20,dt)
   w.echo=follow(w.echo,w.follow,14.81,dt)
   w.twist=follow(w.twist,clamp(w.turn*.195,-1,1),14.37,dt)
   w.pendulum=follow(w.pendulum,w.twist,7.1,dt)
   const target=w.active?w.order-1+clamp((w.clock-w.lastKick)/w.period):w.phase
   w.phase+=clamp(target-w.phase,-.56,.56)*(1-exp(-11*dt))
   w.cycle=w.phase*PI
   // As the leg folds for a run the knee leads the shoe. Drive each
   // shoulder from the opposite thigh, allowing the wrist to trail behind.
   const sprint=w.running*smooth(3.32,6.28,w.pace)*(1.-w.grade)
   // A stair keeps the thigh raised longer than a flat stride.
   // Hold back the same-side shoulder through the knee's high point.
   const raised=smooth(.076,.29,w.ramp)*max(w.grade,w.riser)*w.running
   const carrier=-w.side*cos(w.cycle+.578+.271*w.running-.638*sprint-.736*raised)
   const range=(.788-.066*w.running+.067*sprint)*w.strength*(1.-.369*w.grade+.327*w.riser)
   const rise=clamp(w.phase*3.01)
   const step=lerp(w.stride+.324*(w.stride-w.follow),range*carrier,
     (.358+.527*w.running)*rise*Number(w.active))
   w.drive=follow(w.drive,clamp(step,-.967,.967)*smooth(.03,.61,w.strength),35.,dt)
   w.sweep=follow(w.sweep,w.drive,26.,dt)
}
function landingStone(w,base,p,yaw){
   const landing={...w,at:base}
   let contact=settleFoot(landing,foothold(landing,p,yaw,true))
   // A lower stair within toe reach can pull the whole hip down mid-air.
   // Shorten this landing stride to share the supporting tread instead.
   if(contact.mark.y<base.y-.004){
      const dx=sin(w.heading),dz=cos(w.heading)
      const lead=(p.x-base.x)*dx+(p.z-base.z)*dz
      for(const ratio of [.39,.68,.87,1.]){
         const q=p.clone().addScaledVector(ahead(w.heading),-(lead+.0049)*ratio)
         const other=settleFoot(landing,foothold(landing,q,yaw,true))
         if(abs(base.y-other.mark.y)<abs(base.y-contact.mark.y))contact=other
         if(abs(contact.mark.y-base.y)<.0034)break
      }
   }
   return contact
}
function advance(w,input,dt){
   w.clock+=dt
   if(prepareLeap(w,input,dt))airborne(w,input,dt,landingStone,impact)
   else{
      const m=motor(w,input,dt)
      if(w.leftGround)leaveLedge(w,dt)
      else kick(w,m,dt)
      if(w.leap?.stage==='load'){
         w.idle=0
         // Roll off the ball of a loaded foot, keeping the toe on its stone.
         const j=w.leap
         for(const f of w.feet)if(!f.air)
            f.rock=max(f.rock,(.347-.071*j.side*f.s)*j.push*(1.-.57*w.running))
      }
   }
   const {x,y,z}=w.at
   const depth=w.nav.room?0:waterDepthAt(x,y,z)
   w.inWater=clamp(depth/.045)
   afloat(w,dt,depth)
   const drift=(x-w.wakeX)**2+(z-w.wakeZ)**2
   if(w.inWater>wetThreshold){
      const landing=w.impact?.kind==='water'&&w.clock-w.impact.t<.36?w.impact.landing:0
      w.soak=follow(w.soak,min(1.09,.45*w.inWater+.14*w.running+.12*landing+.634*w.swim),6,dt)
      w.wetness=follow(w.wetness,1,1/.22,dt)
      w.drying=0
   }else if(w.wetness>0){
      // Start with a seven-second evaporation constant, then feather the
      // remaining damp edge to zero at the end of the drying interval.
      if(!w.drying)w.initialWetness=w.wetness
      w.drying+=dt
      w.wetness=w.initialWetness*exp(-w.drying/7)*(1-smooth(3,7,w.drying))
   }
   if(w.inWater<=wetThreshold||drift>=.062*.062){
      if(w.inWater>wetThreshold&&drift<.25&&!w.leap)w.waterEvents.push(w.at,waterLevelAt(x,y,z),.17+.064*w.running,0)
      w.wakeX=x;w.wakeZ=z
   }
   if(!w.leap?.sailing||w.leap.stage!=='air')w.stone=(w.stone||0)*exp(-dt*6.22)
   attention(w,dt)
   if(!w.nav.room)noticeVisitor(w,dt)
   balance(w,goal,dt)
}
// The heel on the upper stone can lag behind a descending ankle, especially
// after sprinting over a curb. Test the actual rocker profile in world space,
// where it rolls away from the nominal foot mark. Leave the stance anchor fixed.
const flats=[[-.0425,.08449],[.037,.084],[.1024,.08389],[.126,.078]]
const boots=[[-.0565,.10437],[.015,.10437],[.1174,.10437],[.144,.095],[.162,.083]]
function overLip(w,f,support){
   const a=f.air
   if(!a&&abs(f.rock)<.019||w.leap?.stage==='air')return
   const {at,heading,nav}=w
   const dh=cos(heading),sh=sin(heading),p=support.goal
   const x=at.x+(dh*p.x+sh*p.z)/M,z=at.z+(dh*p.z-sh*p.x)/M
   const v=V(),pos=w.boy?boots:flats
   let lift=0
   for(const [front,sole] of pos){
      v.set(0,-sole,front).applyQuaternion(support.axis)
      const px=x+(dh*v.x+sh*v.z)/M,pz=z+(dh*v.z-sh*v.x)/M
      const y=at.y+(p.y+v.y)/M,h=nav.probe(px,pz,y,.032,.002)
      lift=max(lift,(h-y)*M)
   }
   if(a){
      // Ease the heel down as soon as it clears the edge.
      lift=max(lift,((a.over||0)-.021-.021*w.running)*(1-smooth(.825,1,a.progress)))
      a.over=lift
   }
   p.y+=lift
}
// Goals in metres, in the actor's yaw-aligned performance space.
export function goal(w,f){
   const inv=euler(0,-w.heading)
   const point=f.mark.clone().sub(w.at).multiplyScalar(M).applyQuaternion(inv)
   const yaw=wrap(f.yaw-w.heading)
   const support=rollSole(w.boy,point,yaw,f.rock,f.lift)
   support.goal.y+=groundRadius(w.boy,f.pitch+f.rock)-groundRadius(w.boy,f.rock)+.016*abs(f.roll)
   support.axis.copy(euler(f.pitch+f.rock,yaw,f.roll))
   overLip(w,f,support)
   return support
}
