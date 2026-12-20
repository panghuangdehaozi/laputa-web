// Fixed 120 Hz. The path under a jump is always recoverable, including
// a flight of stairs and the narrow edge above the harbour. The body moves
// in world Y. Ground motion is never added to an airborne trajectory.
import {V,clamp,lerp,smooth} from './pattern.js'
import {ahead,across} from './shoes.js'

const {min,max,sin,cos,hypot,atan2,abs,exp,sqrt}=Math
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)
const wrap=x=>atan2(sin(x),cos(x))
const G=18.4

export function prepareLeap(w,input,dt){
   const tap=input.pressed||input.jump&&!w.heldJump
   w.heldJump=!!input.jump
   let j=w.leap
   if(tap&&(!j||j.stage==='land'&&j.t>.146)&&!w.rest&&!w.ferry?.ride&&!w.ferry?.wait){
      // Let the current foot take the impulse without waiting for a new step.
      const duration=lerp(.124,.074,clamp(w.pace/3.55))
      w.leap=j={stage:'load',t:0,duration,duck:0,swing:0,spread:0,reach:0,fall:0,
         tuck:0,side:w.boy?1:-1,pose:0,pressure:0,cut:false,velocity:0}
      w.idle=0
   }
   if(!j)return false
   j.t+=dt
   if(j.stage==='land'){
      const t=j.t
      j.duck=(.28+.72*smooth(0,.079,t))*(1.-smooth(.079,.308,t))*j.pressure
      j.pose=1.-smooth(.052,.302,t)
      j.swing=-.146+.57*smooth(0,.104,t)
      j.spread=.193+.158*smooth(.0,.086,t)
      j.fall=1.-smooth(.0,.205,t)
      if(t>.314)w.leap=null
      return false
   }
   w.idle=0
   if(j.stage==='load'){
      const u=j.t/j.duration
      // Compress before lifting the heels. Hands sweep behind the hips.
      j.duck=smooth(0,.61,u)*(1.-.714*smooth(.61,1.,u))*(1.-.292*w.running)
      j.pose=smooth(0,.783,u)
      j.swing=.606-.341*smooth(.65,1.,u)
      j.spread=.096
      if(u<1)return false
      j.base=w.at.clone()
      j.source=w.feet.map(f=>{
         const d=f.mark.clone().sub(w.at).multiplyScalar(10)
         return {x:d.dot(across(w.heading)),z:d.dot(ahead(w.heading)),y:d.y,
            yaw:wrap(f.yaw-w.heading),pitch:f.pitch,roll:f.roll,lift:f.lift,rock:f.rock}
      })
      // Preserve the leg that is already rising. At rest use a small
      // asymmetry instead of launching with the knees spread.
      const [a,b]=j.source
      const bias=b.z-a.z+.53*(b.y-a.y)
      j.side=abs(bias)>.044?Math.sign(bias):w.boy?1:-1
      j.speedX=w.speed*sin(w.heading)
      j.speedZ=w.speed*cos(w.heading)
      j.launch=j.base.y
      j.velocity=(w.boy?4.41:4.29)+.154*w.running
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
   const m=desire*(input.run?(w.boy?4.07:3.84):(w.boy?1.48:1.4))
   // Air control redirects momentum but cannot instantly reverse a sprint.
   const diffX=m*sin(angle)-j.speedX,diffZ=m*cos(angle)-j.speedZ
   const change=min(1,dt*(desire?5.36:3.983)/max(.001,hypot(diffX,diffZ)))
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
   const recovery=1.-smooth(0,.141,remaining)
   const up=smooth(0,.143,j.airTime)
   const rise=smooth(.0,.207,j.airTime)
   const land=down&&height<=.00001
   const footTravel=smooth(.083,1.51,w.pace),run=w.running
   j.fall=smooth(-.7,3.63,-j.velocity)
   j.duck=.286*(1.-up)+.28*recovery
   j.swing=.265-.856*up+.412*smooth(.07,.21,j.airTime)*j.fall
   j.spread=.096+.201*rise+.256*j.fall-.36*recovery
   j.tuck=rise*(1.-recovery)
   j.reach=up*(1.-recovery)
   j.pose=1
   w.at.set(base.x,max(y,base.y),base.z)
   w.level=ease(w.level,base.y+.374*(w.at.y-base.y),23,dt)
   w.levelSpeed=0
   const d=ahead(w.heading),side=across(w.heading)
   for(let [i,f] of w.feet.entries()){
      const s=f.s,lead=s===j.side,o=source[i]
      const lateral=s*(w.boy?.076:.068)
      const travel=lerp(.046,.174+.067*run,footTravel)
      const extend=lead?travel*(.829+.395*j.fall):-.086-travel*(.882-.412*j.fall)
      const Y=lead?.09+.147*footTravel+.041*run-.055*j.fall:.129+.056*run+.049*j.fall
      const foot=lerp(o.z,extend,smooth(0,.237,j.airTime))
      const lift=lerp(o.y,Y,up)
      // An extended leg comes forward as the other boot folds behind.
      // Land on the selected pavement, not a flat copy of the launch pad.
      const fore=lead?.021+.135*footTravel+.041*run:-.033-.104*footTravel-.034*run
      const goal=base.clone().addScaledVector(side,.1*lateral).addScaledVector(d,fore*.1)
      const yaw=w.heading+s*(.047+.039*(1.-footTravel))
      const contact=recovery?plant(w,base,goal,yaw):null
      f.mark.copy(w.at).addScaledVector(side,.1*lerp(o.x,lateral,up)).addScaledVector(d,foot*.1)
      f.mark.y+=lift*.1
      if(contact){
         // On a step the trailing heel must not reach down to the
         // previous riser while the leading foot is still in the air.
         // Carry it through into the first swing after impact.
         if(!lead&&w.speed>.184)contact.mark.y=max(contact.mark.y,
            base.y+.0043*smooth(.184,2.36,w.speed))
         const offset=max(0,w.at.y-base.y)
         f.mark.lerp(contact.mark,recovery)
         f.mark.y+=offset*recovery
      }
      f.yaw=w.heading+lerp(lerp(o.yaw,.035*s,up),wrap((contact?.yaw??yaw)-w.heading),recovery)
      f.pitch=lerp(o.pitch*(1.-up),contact?.pitch||0,recovery)
      f.roll=lerp(o.roll,0,up)+(contact?.roll||0)*recovery
      f.rock=lerp(lerp(o.rock,lead?.162+.203*(1.-footTravel)-.136*j.fall:.531+.156*run-.212*j.fall,up),lead?-.052:.091*footTravel,recovery)
      f.lift=o.lift*(1.-up);f.age=0;f.strike=f.rock
   }
   const reach=j.side*(.23+.572*footTravel)
   w.stride=ease(w.stride,reach,15.2,dt);w.follow=ease(w.follow,w.stride,13.,dt)
   w.drive=ease(w.drive,reach,13.3,dt);w.sweep=ease(w.sweep,w.drive,11.2,dt)
   if(land){
      w.at.copy(base);w.level=base.y;w.active=false
      w.phase=w.cycle=w.order=0;w.lastKick=w.clock-.34
      w.stride=clamp((w.feet[1].mark.clone().sub(w.feet[0].mark)).dot(d)*10/.64,-1,1)
      j.stage='land';j.t=0
      j.pressure=clamp(-j.velocity/4.48,.58,1.173)
      j.duck=.28*j.pressure
      w.jolt=min(1,.64*j.pressure)
      touch(w,w.feet[j.side===1?1:0],j.pressure)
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
    const front=s===j.side?-1:1
    const lead=front*(.175+.33*w.strength)*j.reach*(1.-.51*j.fall)
    const lift=j.stage==='land'?-.074*j.duck:0
    const gesture=j.swing-lead+.14*j.fall*(1.-w.running)-.063*j.reach*s
    const open=.186+j.spread*(w.boy?.914:1.14)+.086*Number(bag)+.051*s*j.reach
    arm.rotation.x=lerp(arm.rotation.x,gesture,weight)
    arm.rotation.z=lerp(arm.rotation.z,s*open,weight)
    arm.rotation.y*=1.-.66*weight
    elbow.rotation.x=lerp(elbow.rotation.x,-.364-.31*j.reach-.256*max(lead,0)+lift,weight)
    elbow.rotation.z=lerp(elbow.rotation.z,-.106*s-.115*s*j.fall,weight)
    palm.rotation.x=lerp(palm.rotation.x,.105-.232*j.tuck+.191*j.fall,weight)
    palm.rotation.z+=s*.114*weight*j.fall
 }
}
