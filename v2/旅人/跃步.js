// Fixed 120 Hz. The path under a jump is always recoverable, including
// a flight of stairs and the narrow edge above the harbour. The body moves
// in world Y. Ground motion is never added to an airborne trajectory.
import {V,clamp,lerp,smooth} from './pattern.js'
import {ahead,across} from './shoes.js'

const {min,max,sin,cos,hypot,atan2,abs,exp,sqrt}=Math
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)
const wrap=x=>atan2(sin(x),cos(x))
const G=18.4
// The ground motor and air steering share one speed scale in metres per second.
export function travelSpeed(boy,run){
   return run?(boy?6.78:6.48):(boy?1.486:1.397)
}

export function prepareLeap(w,input,dt){
   const tap=input.pressed||input.jump&&!w.heldJump
   w.heldJump=!!input.jump
   let j=w.leap
   if(tap&&(!j||j.stage==='land'&&j.t>.151)&&!w.rest&&!w.ferry?.ride&&!w.ferry?.wait){
      // Start the push on the current support foot, without squaring up.
      const running=clamp(w.pace/5.21)
      const duration=lerp(.149,.087,running)
      const last=w.jumpSide??(w.boy?-1:1)
      w.leap=j={stage:'load',t:0,duration,duck:0,swing:0,spread:0,reach:0,fall:0,
         tuck:0,side:-last,pose:0,pressure:0,cut:false,velocity:0,
         push:0,bank:0,stretch:0,lead:0,switchFeet:false,loft:0}
      w.idle=0
   }
   if(!j)return false
   j.t+=dt
   if(j.stage==='land'){
      // Force arrives at the foot, then the hip and finally the shoulders.
      // A running touchdown flows straight into the next footfall.
      const t=j.t,run=w.running
      const settle=lerp(.352,.193,run)
      const peak=lerp(.095,.061,run)
      const q=clamp(t/peak)
      const sink=.49*smooth(.0,peak,t)+.51*q*(2.-q),rise=smooth(peak,settle,t)
      j.duck=(.27+.73*sink)*(1.-rise)*j.pressure
      j.pose=1.-smooth(.032,settle,t)
      j.swing=lerp(j.catchAngle,.454,smooth(.0,peak+.041,t))
      j.spread=lerp(j.catchSpread,.118,smooth(.014,settle,t))
      j.fall=1.-smooth(.023,settle,t)
      j.takeSide=j.landing
      j.bank=j.landing*.069*j.pose*(1.-.59*sink)
      j.lead=j.catchLead*(1.-smooth(.0,.8*settle,t))
      j.loft=-.628*smooth(.012,peak,t)*(1.-rise)
      j.tuck=0;j.reach=0;j.stretch=0;j.push=0
      if(t>settle)w.leap=null
      return false
   }
   w.idle=0
   if(j.stage==='load'){
      const u=j.t/j.duration
      // Knees lead the counter-movement. Elbows go back a beat later
      // and are still travelling as the toes release.
      j.duck=smooth(0,.516,u)*(1.-.761*smooth(.516,1.,u))*(1.-.49*w.running)
      j.pose=smooth(0,.779,u)*(1.-.68*w.running)
      j.swing=.781-.553*smooth(.369,1.,u)
      j.push=smooth(.55,1.,u)
      j.spread=.084+.063*j.duck
      j.lead=.582*w.drive*w.running
      j.support=j.takeSide=j.side
      j.bank=j.side*.036*j.duck
      j.loft=-.422*j.push
      // Retain the incoming ankle velocity. A planted heel is moving
      // backwards relative to the body while the other is already rising.
      const previous=j.ankles
      j.ankles=w.feet.map((f,i)=>{
         const d=f.mark.clone().sub(w.at).multiplyScalar(10)
         const z=d.dot(ahead(w.heading)),y=d.y+f.lift,old=previous?.[i]
         const rate=(v,key,max)=>old?clamp((v-old[key])/dt,-max,max):0
         return {x:d.dot(across(w.heading)),z,y,
            vz:rate(z,'z',7.5),vy:rate(y,'y',2.78),toe:rate(f.rock,'rock',13.13),
            yaw:wrap(f.yaw-w.heading),pitch:f.pitch,roll:f.roll,rock:f.rock}
      })
      if(u<1)return false
      j.base=w.at.clone()
      j.source=j.ankles
      j.stride=w.stride;j.drive=w.drive
      // Preserve the leg that is already rising. At rest use a small
      // asymmetry instead of launching with the knees spread.
      const [a,b]=j.source
      const bias=b.z-a.z+.71*(b.y-a.y)+.639*w.running*w.drive
      j.side=abs(bias)>.044?Math.sign(bias):j.side
      w.jumpSide=j.side
      j.landing=j.side;j.takePace=w.speed;j.fromArm=j.lead
      j.speedX=w.speed*sin(w.heading)
      j.speedZ=w.speed*cos(w.heading)
      j.launch=j.base.y
      j.velocity=(w.boy?4.59:4.49)+.133*w.running
      j.stage='air';j.t=0
      j.airTime=0
      w.idle=0
      for(let f of w.feet){f.air=null;f.gathered=false}
   }
   return true
}

export function airborne(w,input,dt,plant,touch){
   const j=w.leap,{base,source}=j
   const desire=input.amount||0,angle=input.heading??w.heading
   const m=desire*travelSpeed(w.boy,input.run)
   // Air control redirects momentum but cannot instantly reverse a sprint.
   const diffX=m*sin(angle)-j.speedX,diffZ=m*cos(angle)-j.speedZ
   const change=min(1,dt*(desire?7.72:6.34)/max(.001,hypot(diffX,diffZ)))
   j.speedX+=diffX*change;j.speedZ+=diffZ*change
   const direction=atan2(j.speedX,j.speedZ),v=hypot(j.speedX,j.speedZ)
   const turn=clamp(wrap(direction-w.heading),-3.29*dt,3.29*dt)*smooth(.075,.643,v)
   w.heading+=turn
   w.turn=ease(w.turn,turn/dt,12,dt)
   w.twist=ease(w.twist,clamp(w.turn*.17,-.8,.8),9.3,dt)
   w.guide=ease(w.guide,desire?clamp(wrap(angle-w.heading),-1,1):0,14,dt)
   w.glance=ease(w.glance||0,w.guide,12,dt)
   w.transfer=0;w.rate=0;w.steer=0;w.aim=0
   w.wish=angle;w.asked=desire;w.hurry=input.run&&desire>.12
   const end=base.clone()
   w.nav.move(end,j.speedX*.1*dt,j.speedZ*.1*dt)
   // A rising foot cannot have landed on the next step yet. Once the
   // sole is high enough, resume the same horizontal impulse.
   const underStep=j.velocity>0&&end.y>w.at.y+.1*max(0,j.velocity-.5*G*dt)*dt
   if(underStep)end.copy(base)
   const x=end.x-base.x,z=end.z-base.z
   const speed=hypot(x,z)*10/dt
   // Sweep the head separately, so a lintel limits the apex without
   // forcing the soles through the wall. Never steer into an overhang.
   if(!w.nav.contact?.(end.x,max(end.y,w.at.y),end.z,.029)){
      base.copy(end)
      if(!underStep&&speed<v*.91){j.speedX=x*10/dt;j.speedZ=z*10/dt}
   }else{j.speedX=0;j.speedZ=0}
   w.speed=hypot(j.speedX,j.speedZ)
   w.distance+=w.speed*dt
   w.pace=ease(w.pace,w.speed,21,dt)
   w.strength=ease(w.strength,clamp(w.pace/1.15),11,dt)
   w.running=ease(w.running,smooth(1.48,3.37,w.pace),12,dt)
   w.lean=ease(w.lean,0,8,dt)
   w.brake=ease(w.brake,0,18,dt)
   w.jolt*=exp(-dt*15)
   w.active=true
   // A brief press lifts the toes. Holding through extension gives a
   // longer arc without hovering at the apex or repeating on touchdown.
   if(!w.heldJump&&!j.cut){
      if(j.velocity>0)j.velocity*=.725+.275*smooth(.0,.168,j.airTime)
      j.cut=true
   }
   const g=j.airTime<.153&&w.heldJump&&!j.cut?10.37:G
   let y=w.at.y+.1*(j.velocity-.5*g*dt)*dt
   j.velocity-=g*dt
   if(j.velocity>0&&w.nav.contact?.(base.x,y,base.z,.028)){
      y=w.at.y;j.velocity=0;j.cut=true
   }
   j.airTime+=dt
   const height=max(0,y-base.y)*10
   const down=j.velocity<0
   const remaining=down?(sqrt(j.velocity*j.velocity+2*G*height)+j.velocity)/G:1
   // The arc is ballistic. Phase the body from actual vertical speed and
   // time to contact, so the catch is earlier on ascending steps.
   const recovery=1.-smooth(.0,.151,remaining)
   const age=j.airTime
   const up=smooth(0,.119,age),rise=smooth(.018,.191,age)
   const land=down&&height<=.00001
   const footTravel=smooth(.09,1.53,w.pace),run=w.running
   const lift=smooth(.0,.166,age)
   const crest=smooth(2.49,-1.26,j.velocity)
   const drop=smooth(.34,-4.13,j.velocity)
   const fold=smooth(.049,.228,age)*(1.-smooth(.185,1.,drop))
   const reach=smooth(.135,.372,age)
   const finish=1.-recovery
   const blend=smooth(.0,.138,age)
   const carry=age*(1.-smooth(.0,.061,age))
   // One long bounding stride during a held running jump. A short tap
   // lands on the original lead foot. Pick the landing leg only once.
   if(!j.chosen&&age>=.129){
      j.chosen=true
      j.switchFeet=j.takePace>2.42&&j.velocity>2.24
      if(j.switchFeet)j.landing=-j.side
   }
   const pass=j.switchFeet?smooth(.193,.502,age):0
   const arc=sin(Math.PI*pass)
   const scissor=1.-2.*pass
   const arms=j.switchFeet?1.-2.*smooth(.203,.501,age):1.
   j.counter=j.switchFeet?1.-2.*smooth(.263,.54,age):1.
   j.fall=drop
   j.duck=.239*(1.-up)*(1.-.49*run)+.27*recovery
   j.push=1.-rise
   j.swing=.228-1.126*lift+.303*crest+.674*drop
   j.spread=.096+.152*rise+.434*reach-.324*recovery
   j.tuck=fold*finish
   j.reach=rise*finish
   j.pose=1.-.68*run*(1.-smooth(0,.098,age))
   j.stretch=rise*(1.-.64*crest)*finish
   j.takeSide=lerp(j.support,j.side*scissor,up)
   j.bank=j.side*(.113*rise+.037*crest-.057*recovery)*scissor
   j.lead=lerp(j.fromArm,j.side*arms*(.313+.352*footTravel),rise)
   j.loft=-.48*(1.-up)+.68*crest+.374*drop-1.034*recovery
   w.at.set(base.x,max(y,base.y),base.z)
   w.level=ease(w.level,base.y+.374*(w.at.y-base.y),23,dt)
   w.levelSpeed=0
   const d=ahead(w.heading),side=across(w.heading)
   for(let [i,f] of w.feet.entries()){
      const s=f.s,start=s===j.side,lead=s===j.landing,o=source[i]
      // The trailing heel follows a longer arc than the lead ankle. At
      // crossover the new knee is already rising while the opposite foot
      // sweeps back. Keep an open silhouette from directly behind as well.
      const passLift=arc*run*finish
      const footPass=start?1.-pass:pass
      const sideBeat=start?-1.:1.
      const swing=clamp(footPass+(start?.073:-.132)*passLift)
      const lateral=s*((w.boy?.076:.068)+(.009+.009*run)*arc+.009*fold)
      const rear=-.101-.197*footTravel-.124*run+.081*crest+.031*arc-.128*drop
      const front=.036+.076*footTravel+.022*run+.117*fold+.097*drop+.073*run*drop
      const extend=lerp(rear,front,swing)
      const rearY=.044+.071*run+.094*crest+.041*arc-.057*drop
      const frontY=.079+.041*footTravel+.166*fold+.029*run+.052*arc-.08*drop
      const Y=lerp(rearY,frontY,swing)+sideBeat*.097*passLift
      const toe=clamp(o.z+carry*o.vz,min(-.462,o.z),max(.321,o.z))
      const foot=lerp(toe,extend,smooth(0,.168,age))
      const raised=lerp(max(min(0.,o.y),o.y+carry*o.vy),Y,blend)
      // Sweep the landing foot back as it meets the stone. At contact
      // the shoe has already lost most of its forward velocity.
      const swingBack=lead?min(.093,w.speed*remaining*.84)*smooth(.147,.047,remaining):0
      const fore=lead?.037+.129*footTravel+.069*run+swingBack:-.047-.121*footTravel-.143*run
      const goal=base.clone().addScaledVector(side,.1*lateral).addScaledVector(d,fore*.1)
      const yaw=w.heading+s*(.038+.057*(1.-footTravel))
      const contact=recovery?plant(w,base,goal,yaw):null
      f.mark.copy(w.at).addScaledVector(side,.1*lerp(o.x,lateral,up)).addScaledVector(d,foot*.1)
      f.mark.y+=raised*.1
      if(contact){
         if(!lead&&w.speed>.184)contact.mark.y=max(contact.mark.y,
            base.y+(.0055+.009*run)*smooth(.184,2.36,w.speed))
         const offset=max(0,w.at.y-base.y)
         f.mark.lerp(contact.mark,recovery)
         f.mark.y+=(offset+swingBack*.061)*recovery
      }
      f.yaw=w.heading+lerp(lerp(o.yaw,s*(.027+.055*fold),up),wrap((contact?.yaw??yaw)-w.heading),recovery)
      f.pitch=lerp(o.pitch*(1.-up),contact?.pitch||0,recovery)
      f.roll=lerp(o.roll,.032*s*fold,up)+(contact?.roll||0)*recovery
      const point=lerp(.741+.312*run-.173*crest,.557-.184*crest-.461*drop,swing)
      f.rock=lerp(lerp(o.rock+o.toe*carry,point,up),lead?-.047:.55*footTravel,recovery)
      f.lift=0;f.age=0;f.strike=f.rock
   }
   const stride=j.side*scissor*(.241+.565*footTravel)
   w.stride=ease(w.stride,lerp(j.stride,stride,up),19.2,dt);w.follow=ease(w.follow,w.stride,13.,dt)
   w.drive=ease(w.drive,lerp(j.drive,stride,up),16.3,dt);w.sweep=ease(w.sweep,w.drive,13.2,dt)
   w.echo=ease(w.echo,w.follow,15,dt)
   if(land){
      w.at.copy(base);w.level=base.y;w.active=false
      w.phase=w.cycle=w.order=0;w.lastKick=w.clock-.34
      w.stride=clamp((w.feet[1].mark.clone().sub(w.feet[0].mark)).dot(d)*10/.64,-1,1)
      j.stage='land';j.t=0
      j.catchSpread=j.spread;j.catchAngle=j.swing;j.catchLead=j.lead
      j.pressure=clamp(-j.velocity/4.48,.58,1.173)
      j.duck=.28*j.pressure
      w.jolt=min(1,.64*j.pressure)
      touch(w,w.feet[j.landing===1?1:0],j.pressure)
   }
}

// Arm extension is offset in time from the leg drive, then the wrists
// soften independently when the leading shoe accepts the body weight.
export function leapArms(w,n){
 const j=w.leap
 if(!j)return
 const weight=j.pose
 for(let s of [-1,1]){
    const arm=n['arm'+s],elbow=n['elbow'+s],palm=n['hand'+s]
    const bag=w.boy&&s>0
    const running=w.running
    const lead=-s*j.lead
    const trailing=max(0,-lead),reaching=max(0,lead)
    const float=j.reach*(.52+.48*j.tuck)
    const open=.189+j.spread*(w.boy?.74:.946)*(1.-.496*running)+.104*Number(bag)
       +float*(w.boy?.091:.192)*(1.-.824*running)
       +.093*s*j.side*float*(j.counter??1)+.129*trailing-.148*reaching
    const sweep=j.tuck*j.side*s*(j.counter??1)
    const throwArm=(w.boy?.76:.91)*max(0,-sweep)
    const trail=max(0,sweep)
    // Accelerate the high elbow first. The other arm trails behind, then
    // opens for balance. The upper body stays clear of the satchel.
    const drive=j.swing*(1.-.693*running)+.052*running-.122*float
    const angle=drive-lead*(1.034+.117*j.stretch)+.126*trailing-.086*j.fall-.123*j.duck
        +.428*trail*running-.278*throwArm
    const fold=.341+.526*running+.367*j.stretch+.435*reaching-.134*trailing+.193*j.duck-.125*j.fall-.241*trail+.227*throwArm
    arm.position.y+=weight*(.026*reaching+.025*j.stretch+.025*throwArm-.014*j.duck)
    arm.position.z+=weight*(.028*lead+.016*j.stretch)
    arm.rotation.x=lerp(arm.rotation.x,angle,weight)
    arm.rotation.z=lerp(arm.rotation.z,s*max(.204,open),weight)
    arm.rotation.y=lerp(arm.rotation.y,-s*(.087+.234*reaching+.061*j.stretch),weight)
    elbow.rotation.x=lerp(elbow.rotation.x,-fold,weight)
    elbow.rotation.z=lerp(elbow.rotation.z,-s*(.111+.069*j.fall+.058*reaching),weight)
    palm.rotation.x=lerp(palm.rotation.x,.083-.255*j.stretch+.195*j.fall+.121*trailing,weight)
    palm.rotation.z+=s*(.149*j.fall-.156*j.reach)*weight
    // A high leading hand follows the shoulder's own line. Let the
    // forearm turn in before the palm, keeping a bent elbow in silhouette.
    const high=weight*smooth(.008,.292+.234*smooth(.08,1.49,w.pace),reaching)*smooth(.009,.621,j.reach)
    const uncoil=weight*(.323*j.stretch+.677*j.tuck)*smooth(.09,.62,reaching)
    const arc=(1.-running)*smooth(.027,.625,reaching)
    arm.rotation.y+=s*(.409+.092*arc)*high
    arm.rotation.x+=(.249+.073*(1.-running)+.428*arc)*high
    elbow.rotation.z+=s*(.254+.116*arc)*high
    elbow.rotation.x+=.088*high
    palm.rotation.z+=s*(.224*high+.059*uncoil)
    palm.rotation.y+=s*(.284*high-.098*trailing*j.tuck*weight)
    palm.rotation.x+=.105*high+.096*uncoil-.094*weight*j.fall
    // Follow the knee past the descending palm instead of sweeping the
    // hand through it as the leading leg changes. Release over a soft band.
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
    const relax=j.pose*(.428*float+.397*j.fall)*(w.boy?.727:1.)*(1.-.86*high)
    for(let i=0;i<4;i++){
       const key='finger'+s+'_'+i
       n[key].rotation.x+=.088*relax*(i-1.5)
       n[key].rotation.z*=1.-.614*relax
       n[key+'b'].rotation.z*=1.-.727*relax
    }
 }
}
