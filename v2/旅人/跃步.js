// A jump has one push and one catch. Units are metres and seconds except
// for scene positions (ten metres per unit). The motor ticks at 120 Hz.
import {descend,floating} from './滑翔.js'
import {V,clamp,lerp,smooth} from './pattern.js'
import {ahead,across} from './shoes.js'

const {min,max,sin,cos,hypot,atan2,abs,exp}=Math
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)
const wrap=x=>atan2(sin(x),cos(x))
export function travelSpeed(boy,run){
   return run?(boy?6.78:6.48):(boy?1.486:1.397)
}

function gather(w){
   const running=clamp(w.pace/5.21)
   const side=-(w.jumpSide??(w.boy?-1:1))
   return {stage:'load',t:0,duration:lerp(.126,.072,running),side,takeSide:side,
      duck:0,lead:0,fall:0,tuck:0,pose:0,pressure:0,cut:false,velocity:0,
      push:0,bank:0,stretch:0,reach:0,loft:0,wing:0,brace:0,curl:0,loose:0,glide:0,open:0}
}

// Preserve the velocities of both ankles through the change from gait to
// flight. In particular a foot that has just pushed off must keep moving
// backwards relative to the pelvis, even if it is already in the air.
function ankles(w,last,dt){
   const forward=ahead(w.heading),side=across(w.heading)
   return w.feet.map((f,i)=>{
      const d=f.mark.clone().sub(w.at).multiplyScalar(10)
      const z=d.dot(forward),y=d.y+f.lift,old=last?.[i]
      const rate=(v,key,limit)=>old?clamp((v-old[key])/dt,-limit,limit):0
      return {x:d.dot(side),z,y,vz:rate(z,'z',7.5),vy:rate(y,'y',2.78),toe:rate(f.rock,'rock',13.13),
          yaw:wrap(f.yaw-w.heading),pitch:f.pitch,roll:f.roll,rock:f.rock}
   })
}

function release(w,j){
   j.base=w.at.clone()
   j.source=j.ankles
   j.stride=w.stride;j.drive=w.drive
   // Read the rising knee once. Keep that knee in front until the foot
   // plants. Cycling the legs here would look like a second kick.
   const [a,b]=j.source
   const bias=b.z-a.z+.044*(b.vz-a.vz)+.563*(b.y-a.y)+.395*w.running*w.drive
   if(abs(bias)>.053)j.side=Math.sign(bias)
   w.jumpSide=j.side
   j.support=j.takeSide
   j.landing=j.side;j.fromArm=j.lead;j.takePose=j.pose
   j.speedX=w.speed*sin(w.course??w.heading)
   j.speedZ=w.speed*cos(w.course??w.heading)
   j.launch=j.base.y
   j.velocity=(w.boy?4.57:4.46)+.205*w.running
   // Carry some of the ascent into the same take-off impulse. A runner
   // on a steep flight was meeting a higher step right at the apex.
   j.incline=w.flight?clamp(.64*w.ramp+.36*w.flight.grade,0,.56)*w.riser:0
   j.velocity+=min(1.57,j.incline*w.speed*.621)
   j.stairs=smooth(.091,.388,j.incline)
   j.stage='air';j.t=j.airTime=0
   w.idle=0
   for(let f of w.feet){f.air=null;f.gathered=false}
}

// A step off a ledge starts from the live gait without a crouch or an
// upward kick. If the player was already loading a jump, finish that push.
export function leaveLedge(w,dt){
   const loaded=w.leap?.stage==='load'
   const j=w.leap=loaded?w.leap:gather(w)
   j.ankles=ankles(w,j.ankles,dt)
   release(w,j)
   if(!loaded){
      j.stepOff=true
      j.velocity=0
      j.fromArm=.61*w.drive
   }
   w.leftGround=false
}

// Craft velocities are in scene units/s. The gait and glide use metres/s.
// Reuse the normal ankle capture and release so both legs have a valid source.
export function startGlide(w,{vx=0,vy=0,vz=0,shore,aligned=false}={}){
   const j=w.leap=gather(w)
   j.ankles=ankles(w,null,0)
   release(w,j)
   const scale=min(10,8.5/max(.000001,hypot(vx,vz)))
   j.speedX=vx*scale;j.speedZ=vz*scale
   j.velocity=clamp(vy*10,-2.6,.4)
   j.shore=shore;j.aligned=aligned
   j.launch=w.at.y+.5
   j.sailing=true;j.open=.42;j.glide=.85
   j.pose=j.takePose=1
   j.wing=j.loose=1
   w.speed=w.pace=hypot(j.speedX,j.speedZ)
   w.active=true;w.leftGround=false;w.stone=1
   floating(w,0)
   w.pose()
}

export function prepareLeap(w,input,dt){
   const tap=input.pressed||input.jump&&!w.heldJump
   w.heldJump=!!input.jump
   let j=w.leap
   if(tap&&j?.stepOff&&j.airTime<.081){
      // One short grace window for the last grounded stride.
      j.stepOff=false;j.airTime=0;j.cut=false
      j.velocity=(w.boy?4.57:4.46)+.205*w.running
      j.source=ankles(w,null,dt)
   }
   if(tap&&(!j||j.stage==='land'&&j.t>.151)&&!w.rest&&!w.ferry?.ride&&!w.ferry?.wait){
      w.leap=j=gather(w)
      w.idle=0
   }
   if(!j)return false
   j.t+=dt
   if(j.stage==='land'){
      // The ankle accepts the weight first. The hips settle, then the
      // shoulders and wrists drop through, before handing back to gait.
      const t=j.t,run=w.running
      const load=j.sailing?smooth(.61,2.42,j.open):0
      // A long step into a high tread carries through into the next
      // stride. Keep contact and control immediate while the upper body
      // finishes absorbing it, a little later for the lighter traveller.
      const stride=j.sailing||j.stepOff?0:run
      const settle=lerp(.362+.096*load,.238+.031*load,run)+stride*(w.boy?.119:.162)
      // A sprinter rolls past the forefoot in about a tenth of a
      // second. Absorb the impact during that contact, then give the
      // hips back to the recovering leg while the upper body catches up.
      const through=j.through||0
      const peak=lerp(lerp(.101+.023*load,.083+.016*load,run)+stride*(w.boy?.043:.058),
         w.boy?.031:.035,through)
      const q=clamp(t/peak)
      const sink=.38*smooth(0,peak,t)+.62*q*(2.-q),rise=smooth(peak,lerp(settle,.245,through),t)
      j.duck=(.226+(.774-.268*through)*sink)*(1.-rise)*j.pressure
      j.pose=1.-smooth(.02,lerp(settle,.279,through),t)
      j.fall=1.-smooth(.018,settle,t)
      j.brace=smooth(.007,peak+.018,t)
      j.takeSide=j.landing
      j.bank=j.catchBank*j.pose*(1.-.89*sink)
      j.lead=j.catchLead*(1.-smooth(0,.86*settle,t))
      j.loft=-.615*smooth(0,peak,t)*(1.-rise)
      j.tuck=j.reach=j.stretch=j.push=0
      if(t>settle)w.leap=null
      return false
   }
   w.idle=0
   if(j.stage==='load'){
      const u=j.t/j.duration
      // Gather on the supporting ankle. The upper body lags the hips
      // slightly and the arms are already coming through at toe-off.
      j.duck=smooth(0,.435,u)*(1.-.84*smooth(.548,1.,u))*(1.-.319*w.running)
      j.pose=smooth(0,.796,u)*(1.-.56*w.strength-.083*w.running)
      j.push=smooth(.434,1.,u)
      j.wing=smooth(.364,1.327,u)
      j.lead=.586*w.drive*w.running
      j.takeSide=j.side
      j.bank=j.side*.038*j.duck
      j.loft=-.395*j.push
      j.ankles=ankles(w,j.ankles,dt)
      if(u<1)return false
      release(w,j)
   }
   return true
}

// A wearer drifting without stick input can be carried just clear of a
// high wall. Apply this as a cross-current, not as a steering command:
// shoulders keep their heading, an intentional approach remains possible,
// and the normal collision sweep still decides whether there is room.
function windOffWall(w,j,amount,dt){
   let x=0,z=0
   const {at,nav}=w
   // Preserve the player's braking distance when aiming for a narrow
   // ledge. Only a fully idle descent can be caught by this current.
   j.idleWind=amount<.14?(j.idleWind||0)+dt:0
   if(j.glide>.34&&j.idleWind>.36&&hypot(j.speedX,j.speedZ)<.41&&at.y>1.41&&nav.contact&&
       nav.probe(at.x,at.z,at.y,.001,.378)===-Infinity){
      const r=.349,wall=nav.contact(at.x,at.y,at.z,r)
      if(wall&&wall.x**2+wall.z**2>.98){
         const gap=r-wall.depth
         const rate=.153*smooth(.0,.226,wall.depth)*smooth(.25,.87,j.glide)
         if(gap>.014){x=wall.x*rate;z=wall.z*rate}
      }
   }
   const gain=amount>.14||j.glide<.39?16:6.31
   j.windX=ease(j.windX||0,x,gain,dt)
   j.windZ=ease(j.windZ||0,z,gain,dt)
}

export function airborne(w,input,dt,plant,touch){
   const j=w.leap,{base,source}=j
   const desire=input.amount||0,angle=input.heading??w.heading
   // On stair take-off retain the approach speed. Accelerating to the
   // full level sprint in air overran the landing foot by two treads.
   const stair=!j.stepOff&&!j.sailing?j.stairs:0
   const m=desire*lerp(travelSpeed(w.boy,input.run)*(1.-.347*stair*Number(!!input.run)),input.run?8.71:5.66,j.glide)
   // Air control redirects momentum but cannot instantly reverse a sprint.
   // An unreached gangway runs along +Z. Ease out over the last
   // paving stone, surrendering the course on the first stick input.
   if(j.aligned&&(desire||input.pressed||input.jump)){j.aligned=false;j.shore=null}
   if(j.shore&&j.airTime>4.8)j.shore=null
   const left=j.shore?max(0,j.shore.z-w.at.z):0
   const approach=left?min(7.6,Math.sqrt(190*left),58*left):0
   const diffX=m*sin(angle)-j.speedX,diffZ=m*cos(angle)+approach-j.speedZ
   const change=min(1,dt*lerp(desire?7.72:6.34,desire?12.4:11.73,j.glide)/max(.001,hypot(diffX,diffZ)))
   j.speedX+=diffX*change;j.speedZ+=diffZ*change
   const direction=w.course=atan2(j.speedX,j.speedZ),v=hypot(j.speedX,j.speedZ)
   const turn=clamp(wrap(direction-w.heading),-3.29*dt,3.29*dt)*smooth(.075,.643,v)
   w.heading+=turn
   w.turn=ease(w.turn,turn/dt,12,dt)
   w.twist=ease(w.twist,clamp(w.turn*.17,-.8,.8),9.3,dt)
   w.guide=ease(w.guide,desire?clamp(wrap(angle-w.heading),-1,1):0,14,dt)
   w.glance=ease(w.glance||0,w.guide,12,dt)
   w.transfer=0;w.rate=0;w.steer=0;w.aim=0
   w.wish=angle;w.asked=desire;w.hurry=input.run&&desire>.12
   const end=w.at.clone()
   if(j.sailing&&!j.aligned)windOffWall(w,j,desire,dt)
   const dx=(.1*j.speedX+(j.windX||0))*dt,dz=(.1*j.speedZ+(j.windZ||0))*dt
   if(w.nav.drift)w.nav.drift(end,dx,dz)
   else w.nav.move(end,dx,dz)
   const x=end.x-w.at.x,z=end.z-w.at.z
   const speed=hypot(x,z)*10/dt
   // Cancel the blocked component of velocity against a wall. A missing
   // floor never absorbs momentum, either on takeoff or during the glide.
   if(speed<v*.985){j.speedX=x*10/dt;j.speedZ=z*10/dt}
   base.copy(end)
   w.speed=hypot(j.speedX,j.speedZ)
   w.distance+=w.speed*dt
   w.pace=ease(w.pace,w.speed,21,dt)
   w.strength=ease(w.strength,clamp(w.pace/1.15),11,dt)
   w.running=ease(w.running,smooth(1.48,3.37,w.pace),12,dt)
   w.lean=ease(w.lean,0,8,dt)
   w.brake=ease(w.brake,0,18,dt)
   w.jolt*=exp(-dt*15)
   w.active=true
   const {land,y,remaining,landing}=descend(w,input,dt)
   const age=j.airTime,run=w.running
   const travel=smooth(.149,1.67,w.pace)
   const up=smooth(0,.112,age),rise=smooth(.009,.163,age)
   const crest=smooth(2.82,-.94,j.velocity)
   const drop=smooth(.19,-3.91,j.velocity)
   const catchUp=1.-smooth(0,.159,remaining)
   // The shin swings through after the thigh, and the trailing heel
   // follows last. Keep one knee leading throughout the ballistic arc.
   // Stagger these curves so nothing holds a pose waiting for descent.
   const sweep=smooth(.112,.398,age)
   const gather=smooth(.032,.219,age)*(1.-smooth(.036,.928,drop))
   // The flat start of a flight still needs heel clearance over the
   // first lip. Use the upcoming grade only for the pose, never lift.
   const tuck=!j.stepOff&&!j.sailing?max(stair,smooth(.15,.35,w.flight?.grade||0)):0
   const bound=tuck*run*smooth(.064,.224,age)*(1.-smooth(.244,.489,age))
   // Lift the trailing sole into the silhouette once, while the front
   // boot unfolds. Never advance the planted foot or alter the arc.
   const fold=j.sailing||j.stepOff?0:run*smooth(.057,.247,age)*(1-smooth(.298,.507,age))
   const arc=smooth(.01,.183,age)
   const carry=age*(1.-smooth(0,.068,age))
   // The sternum opens before the hips fold. The chest turns towards
   // the leading arm, lingers over the high knee then winds down.
   j.duck=.16*(1.-up)*(1.-.319*run)+.226*catchUp
   j.push=1.-rise
   j.wing=smooth(.364,1.327,1.+age/j.duration)
   j.curl=smooth(.004,.179,age)
   j.loose=smooth(.12,.382,age)
   j.fall=drop
   j.tuck=gather*(1.-catchUp)
   j.reach=rise*(1.-catchUp)
   j.pose=lerp(j.takePose,1.,smooth(0,.132,age))
   j.stretch=smooth(0,.102,age)*(1.-crest)*(1.-catchUp)
   j.takeSide=lerp(j.support,j.side,up)
   j.bank=j.side*(.199*rise-.065*crest-.109*drop-.036*sweep*(1.-drop))
   j.lead=lerp(j.fromArm,j.side*(.405+.285*travel)*(1.-.493*drop),rise)
   j.loft=-.395*(1.-up)+.662*crest+.34*drop-1.012*catchUp
   if(j.stepOff){
      j.push=j.stretch=j.tuck=0
      j.duck=.226*catchUp
      j.curl*=.216
   }
   w.at.set(base.x,y,base.z)
   // Reference the take-off height instead of a changing ray hit. A
   // distant terrace appearing below must not pull the camera down to it.
   w.level=ease(w.level,y-.597*max(0,y-max(j.launch,base.y)),23,dt)
   w.levelSpeed=0
   const d=ahead(w.heading),side=across(w.heading)
   for(let [i,f] of w.feet.entries()){
      const s=f.s,lead=s===j.landing,o=source[i]
      const lateral=s*((w.boy?.074:.068)+(.009+.007*run)*gather)
      // The front knee leads, the lower leg unfolds once to seek ground.
      // Keep the other toe low on ascent and let its heel follow the hip.
      const front=.013+.036*travel+.026*run+(.044+.019*tuck)*gather+.036*drop
         +(.058+.061*run)*sweep*(1.-.43*drop)
      const rear=-.202-.139*travel-.086*run+.017*crest-.036*drop+.081*bound
         +(.039+.047*run)*smooth(.175,.419,age)
      const foreAir=lead?front:rear
      let high=lead?.071+.026*travel+.017*run+(.141+.038*tuck)*gather+.027*fold-.064*drop-.015*sweep:
         .017+.034*travel+.026*run+.078*bound+(.013+.057*smooth(.238,.348,age))*fold+(.166-.029*run)*smooth(.172-.034*stair,.417-.015*stair,age)-(.06-.017*run)*drop
      // On level ground the rear heel follows the knee later. Pull it
      // up early only to clear a rising flight, so the two boots stay
      // separated in the chase view through the crest of a long jump.
      if(!lead)high+=fold*(w.boy?lerp(-.026,.074,tuck):lerp(-.013,.011,tuck))
      if(j.stepOff)high*=.412
      const toe=clamp(o.z+carry*o.vz,min(-.462,o.z),max(.321,o.z))
      const foot=lerp(toe,j.stepOff?foreAir*.712:foreAir,arc)
      const raised=lerp(max(min(0.,o.y),o.y+carry*o.vy),high,smooth(0,lead?.146:.102,age))
      // Sweep the landing shoe back as it meets the paving. Match ground
      // speed at contact so the next stride starts with a planted foot.
      const back=lead?min(.092,w.speed*remaining*.87)*smooth(.151,.049,remaining):0
      const fore=lead?.041+.12*travel+.059*run+back:-.049-.128*travel-.145*run
      const target=lead&&landing?landing:base
      const goal=target.clone().addScaledVector(side,.1*lateral).addScaledVector(d,(fore-(landing?back:0))*.1)
      const yaw=w.heading+s*(.038+.057*(1.-travel))
      // Only the leading shoe takes the weight. Trying to settle the
      // airborne heel on that same higher tread threw it past the hip.
      const trailing=!lead&&travel>.55&&!j.sailing
      const contact=catchUp?trailing?{mark:goal,yaw,pitch:0,roll:0}:plant(w,target,goal,yaw):null
      f.mark.copy(w.at).addScaledVector(side,.1*lerp(o.x,lateral,up)).addScaledVector(d,foot*.1)
      f.mark.y+=raised*.1
      if(contact){
         // A tread just below the approach must not pull the airborne
         // pelvis down before the centre of mass has left the higher one.
         if(!land)contact.mark.y=max(contact.mark.y,base.y-.001)
         if(!lead&&w.speed>.184)contact.mark.y=max(contact.mark.y,
            base.y+(.006+.009*run)*smooth(.184,2.36,w.speed))
         if(lead&&landing){
            contact.mark.addScaledVector(d,-.1*(remaining*w.speed-back))
            contact.mark.y=max(contact.mark.y,w.at.y)
         }
         const offset=lead&&landing?0:max(0,w.at.y-base.y)
         f.mark.lerp(contact.mark,catchUp)
         f.mark.y+=(offset+back*.04)*catchUp
      }
      f.yaw=w.heading+lerp(lerp(o.yaw,s*(.034+.043*gather),up),wrap((contact?.yaw??yaw)-w.heading),catchUp)
      f.pitch=lerp(o.pitch*(1.-up),contact?.pitch||0,catchUp)
      f.roll=lerp(o.roll,.032*s*gather,up)+(contact?.roll||0)*catchUp
      const point=lead?.676-.157*crest-.313*sweep-.132*drop:.838+.239*run-.152*crest+.144*sweep
      f.rock=lerp(lerp(o.rock+o.toe*carry,point,up),lead?-.016:.562*travel,catchUp)
      f.lift=0;f.age=0;f.strike=f.rock
   }
   floating(w,dt)
   const stride=j.side*(.286+.486*travel)*(1.-.148*drop)*(1.-j.glide)
   w.stride=ease(w.stride,lerp(j.stride,stride,up),19.2,dt);w.follow=ease(w.follow,w.stride,13.,dt)
   w.drive=ease(w.drive,lerp(j.drive,stride,up),16.3,dt);w.sweep=ease(w.sweep,w.drive,13.2,dt)
   w.echo=ease(w.echo,w.follow,15,dt)
   if(land){
      w.at.copy(base);w.level=base.y;w.active=false
      const incoming=w.speed
      j.through=j.sailing||j.stepOff?0:smooth(3.46,6.01,incoming)*
         (1.-max(stair,w.riser,smooth(.051,.223,abs(w.slope)),smooth(.004,.014,abs(j.launch-base.y))))
      w.speed=lerp(incoming,min(incoming,2.79),stair)
      w.levelSpeed=.084*j.incline*w.speed*stair
      w.phase=w.cycle=w.order=0;w.lastKick=w.clock-.34
      w.stride=clamp((w.feet[1].mark.clone().sub(w.feet[0].mark)).dot(d)*10/.64,-1,1)
      j.stage='land';j.t=0
      j.catchBank=j.bank;j.catchLead=j.lead
      // The stone finishes braking before touchdown. After a long
      // suspension the knee still has to accept the full body weight.
      const load=j.sailing?smooth(.61,2.42,j.open):0
      const closing=!j.sailing&&!j.stepOff?min(2.57,j.incline*incoming):0
      j.pressure=clamp((closing-j.velocity)/4.48,.58+.264*load,1.093)
      j.duck=.226*j.pressure
      w.jolt=min(1,.611*j.pressure)
      touch(w,w.feet[j.landing===1?1:0],j.pressure)
   }
}

const vertical=V(0,1,0)
// Feel the masonry through the existing collision field. The short
// horizon gives the elbow time to yield without narrowing a flying lane.
function beside(w,j){
   if(!w.nav?.contact)return null
   const {x,y,z}=w.at,r=.097+.019*hypot(j.speedX,j.speedZ)
   const hit=w.nav.contact(x,y,z,r)
   if(!hit)return null
   const a=sin(w.heading),b=cos(w.heading)
   const side=a*hit.z-b*hit.x,front=-a*hit.x-b*hit.z
   const closing=max(0,-j.speedX*hit.x-j.speedZ*hit.z)
   return {side,front,gap:r-hit.depth,approach:closing*.018}
}

function guardArm(j,s,wall,arm,elbow,palm,dt){
   const key=s<0?'braceLeft':'braceRight'
   let fold=0,depth=0
   if(wall){
      const {front,gap}=wall,side=s*wall.side
      // Measure the current span before folding so that the relaxed hand
      // doesn't repeatedly leave and re-enter the proximity band.
      const finger=palm.localToWorld(V(0,-.115,0))
      const reach=(finger.x*wall.side+finger.z*front)*.1
      const margin=max(reach,.056*side+.012*abs(front))-gap
      const across=smooth(-.013,.047,max(reach,.056*side))
      fold=smooth(-.049,.002,margin+.78*wall.approach)*(.12+.88*across)
      depth=smooth(.006,.026,margin)
      j[key+'Dir']=ease(j[key+'Dir']??front,front,17,dt)
   }
   const old=j[key]||0
   const eased=ease(old,fold,fold>old?14:7.7,dt)
   const weight=j[key]=max(depth,min(old+dt*5.76,eased))
   const t=j.glide*weight
   if(t<.0001)return
   const ahead=j[key+'Dir']||0
   arm.rotation.z=lerp(arm.rotation.z,s*.112,t)
   arm.rotation.x=lerp(arm.rotation.x,.211+.294*ahead,t)
   arm.rotation.y=lerp(arm.rotation.y,.137*s,t)
   elbow.rotation.x=lerp(elbow.rotation.x,-.973+.142*ahead,t)
   elbow.rotation.z=lerp(elbow.rotation.z,-.158*s,t)
   palm.rotation.z=lerp(palm.rotation.z,-.38*s,t)
}

// Shoulder, elbow and wrist each describe a different part of the same
// arc. The arm opposite the rising knee reaches first. The other opens
// later and steadies the torso as the feet come underneath it.
export function leapArms(w,n){
 const j=w.leap
 if(!j)return
 const dt=clamp(w.clock-(j.sleeveTime??w.clock),0,.12)
 j.sleeveTime=w.clock
 const wall=j.glide?beside(w,j):null
 const weight=j.pose,run=w.running
 for(let s of [-1,1]){
    const arm=n['arm'+s],elbow=n['elbow'+s],palm=n['hand'+s]
    const bag=w.boy&&s>0
    const high=Number(s===-j.side),back=1.-high
    const air=j.curl,late=j.loose,drop=j.stage==='land'?1:j.fall,press=j.brace
    const wing=j.wing
    const openAir=(w.boy?.835:1.)*(1.-.239*run)
    // Through the last grounded frame the old stride still owns both
    // arms. Changing the lead leg at release must not pop either hand.
    const driveIn=j.stage==='load'?w.drive:j.drive
    const start=lerp(.401-.126*w.strength,.043+.127*run,wing)
       +s*driveIn*(.281+.557*run)
    const drive=high?-1.314-.081*run-.037*Number(!w.boy):-.49+1.353*run
    const catchArm=high?-.183-.417*run:.23+.559*run
    // The high wrist crests before the knee. Keep the elbow wide of
    // the cheek, then open the free hand to balance the landing.
    const cast=j.stepOff||j.sailing?0:run*air*j.reach
    const release=lerp(air,late,.117)
    let angle=lerp(start,drive,release)
    angle=lerp(angle,catchArm,(.468*late+.532*drop)*(1.-.82*cast))
    // Let the wrist overtake a bent elbow near the top of the arc.
    // The free hand sweeps behind the hip before opening for balance.
    const driveThrough=cast*(1.-(j.stairs||0))
    angle+=press*(.244-.153*high+.198*run)+cast*(.121*back-.562*high)+.144*high*driveThrough
    const spread=late*(1.-.268*press)
    const reach=j.stepOff||j.sailing?0:run*air*(1.-press)*(.72+.28*late)
    const open=.213+.104*Number(bag)+.085*j.duck+reach*(w.boy?-.061:.212)+
       cast*(.447-.148*high)-.177*back*driveThrough+(.484*back+.138*high)*air*openAir+(.378*back+.471*high)*spread*openAir
    const wind=lerp(.336+.693*run,.553+.583*run,wing)
    const turn=lerp(wind,.604+.433*high+.297*run-.268*back,air)
    const fold=lerp(turn,.263+.226*high+.595*run+.136*press,spread)-cast*(.273*high+.14*back)+reach*(w.boy?.211:-.145)+.391*high*driveThrough
    arm.position.y+=weight*(.021*air+.027*high*air-.026*drop-.011*j.duck)
    arm.position.z+=weight*(high-back)*(.023*air+.007*run-.015*drop)
    arm.rotation.x=lerp(arm.rotation.x,angle,weight)
    arm.rotation.z=lerp(arm.rotation.z,s*open,weight)
    arm.rotation.y=lerp(arm.rotation.y,s*(-.064+.083*high*air-.061*spread),weight)
    // Keep the elbow outside the silhouette when the chest turns across
    // the high knee. Turn in the ribs' frame before raising the forearm.
    // Swing the leading forearm across the outside of its own shoulder.
    // At the apex the rib cage turns toward that arm. Counter that turn
    // in azimuth so a chase view can still see the hand and the elbow.
    const vault=j.sailing||j.stepOff?0:run*(1.-.41*drop)
    const outward=high?.174+.358*run+.532*vault:-.054-.189*run-.122*vault
    arm.rotateOnWorldAxis(vertical,s*weight*air*outward*(1.-.51*drop))
    elbow.rotation.x=lerp(elbow.rotation.x,-fold,weight)
    elbow.rotation.z=lerp(elbow.rotation.z,s*(-.119+.209*high*air-.094*spread),weight)
    palm.rotation.x=lerp(palm.rotation.x,.121-.252*j.stretch+.173*late-.175*press,weight)
    palm.rotation.y+=s*weight*(.132*air-.194*press)
    palm.rotation.z+=s*weight*(.124*spread-.157*j.stretch+.096*back*late)
    if(j.glide){
       const g=j.glide,t=w.clock,pressure=s*w.twist
       const {airflow:flow,catchLift:lift,sway,peek,drift}=j
       const bend=s*j.side,inner=max(0,pressure),outer=max(0,-pressure)
       const lag=.087*sin(1.63*t-.54*s)+.046*cos(2.47*t-.713*s)
       // Palms open into the first gust. Let the inside arm fold in
       // a bank and the outer wrist reach, with a softer pose at rest.
       const spread=.99+.12*flow+.212*lift+.142*bend+.171*s*sway-.184*inner+.091*outer+.327*s*drift+.132*peek
       arm.position.y+=g*(.01+.014*lift-.018*pressure+.009*s*sway+.021*s*drift)
       arm.rotation.x=lerp(arm.rotation.x,.056+.392*flow-.162*bend-.371*pressure+.75*lag-.27*s*drift,g)
       arm.rotation.y=lerp(arm.rotation.y,s*(.183-.142*pressure+.074*sway+.146*lift),g)
       arm.rotation.z=lerp(arm.rotation.z,s*(spread+lag-.104*peek),g)
       elbow.rotation.x=lerp(elbow.rotation.x,-.518+.188*flow-.139*bend-.251*inner+.16*outer+lag-.29*max(0.,-s*drift),g)
       elbow.rotation.z=lerp(elbow.rotation.z,-s*(.095+.075*sin(t*2.05-.28*s)+.087*peek),g)
       palm.rotation.x=lerp(palm.rotation.x,.215+.193*flow+.147*lift+.24*s*drift-.092*sin(2.05*t-.73*s),g)
       palm.rotation.y=lerp(palm.rotation.y,s*(.31+.141*cos(t*1.87)+.129*outer),g)
       palm.rotation.z=lerp(palm.rotation.z,-s*(.194+.108*flow-.114*lag),g)
       guardArm(j,s,wall,arm,elbow,palm,dt)
    }
    // Follow the knee past the descending palm with a soft clearance band.
    const local=(node,y=0)=>n.hips.worldToLocal(node.localToWorld(V(0,y,0)))
    const knee=local(n['knee'+s]),hip=local(n['leg'+s])
    const a=local(palm,-.071),b=local(palm),c=local(elbow)
    const gap=(p,a,b)=>{
       const line=b.clone().sub(a)
       const t=clamp(p.clone().sub(a).dot(line)/max(.0001,line.lengthSq()))
       return p.distanceTo(line.multiplyScalar(t).add(a))
    }
    const near=min(gap(a,hip,knee),gap(b,hip,knee),gap(knee,b,c))
    const margin=(w.boy?.143:.168)-near
    const extra=weight*(margin<=-.03?0:margin>=.03?margin:(margin+.03)**2/.12)
    arm.rotation.z+=s*1.832*extra
    elbow.rotation.z+=s*1.171*extra
    // Open the fingers a little later than the elbow during the catch.
    const relax=lerp(j.pose*(.428*air+.397*j.fall)*(w.boy?.727:1.)*(1.-.86*high),1.,j.glide)
    for(let i=0;i<4;i++){
       const key='finger'+s+'_'+i
       n[key].rotation.x+=.088*relax*(i-1.5)
       n[key].rotation.z*=1.-.614*relax
       n[key+'b'].rotation.z*=1.-.727*relax
    }
 }
}
