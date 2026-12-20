import {overWater,skim,rim} from './掠水.js'
import {smooth,lerp} from './pattern.js'

const {min,max,sqrt,exp,cos,sin}=Math
const G=16.8
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)

// Integrate the vertical motion in metres. Air steering has already
// advanced XZ. Only surfaces crossed from above can catch a falling foot.
export function descend(w,input,dt){
   const {leap:j,nav,at}=w,{base:p}=j
   const prior=at.y
   if(!w.heldJump)j.cut=true
   const before=j.velocity
   // Allow short hops down a step to finish normally. Once the stone
   // wakes, keep it active until the feet actually meet a platform.
   if(before<0&&!j.sailing&&prior<j.launch-.019&&nav.probe(p.x,p.z,prior,0,.06)===-Infinity)j.sailing=true
   // A branch can hang directly above a pool. Brake before touching
   // the water. Hover only while over it, with no extra upward impulse.
   if(before<0&&prior>rim&&prior<skim+.43){
      j.pool=overWater(p.x,p.z,j.pool?.102:0)
      if(j.pool)j.sailing=true
   }
   if(j.sailing){
      const drop=(j.launch-prior)*10
      const dive=smooth(3.8,21.,drop)
      const slow=2.68+1.34*dive
      const fast=4.26+5.24*dive
      // Read the landing zone early enough to shed dive speed. Ease the
      // long fall into the same soft step even when boost stays held.
      const distance=prior-nav.probe(p.x,p.z,prior,.00065,.65)
      const near=smooth(.062,.624,distance)
      // Float into the air stream before settling into a steady glide.
      // This is drag, not a second jump. Downward speed stays negative.
      const lift=smooth(0,.155,j.open)*(1.-smooth(.169,.693,j.open))
      const terminal=lerp(1.81,lerp(input.run?fast:slow,.477,lift),near)
      j.velocity=ease(before,-terminal,5.49,dt)
      if(j.pool)j.velocity=max(j.velocity,-max(.014,(prior-skim)*51))
      j.open+=dt
   }else{
      // Short presses add downward acceleration while rising. Releasing
      // the key never adds a second impulse or snaps the vertical speed.
      const g=G+(j.cut?21.6*smooth(0,1.74,before):0)
      j.velocity=before-g*dt
   }
   let y=prior+.05*(before+j.velocity)*dt
   if(j.pool)y=max(y,min(prior,skim))
   if(j.velocity>0&&nav.contact?.(p.x,y,p.z,.028)){
      y=prior;j.velocity=0;j.cut=true
   }
   j.airTime+=dt
   const down=j.velocity<0
   // A diagonal approach can cross an inclined tread laterally before
   // the foot crosses its old height. Intersect that tread first, then
   // sweep the shoulders at the actual contact height.
   const margin=down?.012:.00065
   let floor=nav.probe(p.x,p.z,prior,nav.onWood ? .046 : margin,.277)
   if(floor>prior+margin&&!nav.onWood?.())floor=nav.probe(p.x,p.z,prior,margin,.277)
   if(floor>max(y,prior)+.001&&nav.onWood?.()){
      // A crossing branch can rise faster than the jumping feet. Shorten
      // the horizontal step to first contact instead of lifting the body.
      let lo=0,hi=1
      for(let i=0;i<5;i++){
         const u=(lo+hi)/2
         const h=nav.probe(lerp(at.x,p.x,u),lerp(at.z,p.z,u),prior,.046,.055)
         if(h>max(y,prior)+.0007)hi=u
         else lo=u
      }
      p.x=lerp(at.x,p.x,lo);p.z=lerp(at.z,p.z,lo)
      floor=nav.probe(p.x,p.z,prior,margin,.277)
   }
   if(j.pool&&floor<rim+.001)floor=-Infinity
   if(down&&nav.separate){
      const x=p.x,z=p.z
      const slide=nav.separate(p,max(y,floor),at,.96*dt)
      if(slide!=null){
         y=slide
         // Collision can take up the downward part of a step. Don't
         // accumulate terminal speed during that contact.
         if(y>=prior-1e-6)j.velocity=max(j.velocity,-1.84)
      }
      if(p.x!==x||p.z!==z)floor=nav.probe(p.x,p.z,prior,margin,.277)
   }
   const land=down&&y<=floor+.000001
   const height=max(0,floor===-Infinity?3.:(y-floor)*10)
   const remaining=!down?1:j.sailing?height/max(.01,-j.velocity):
      (sqrt(j.velocity*j.velocity+2*G*height)+j.velocity)/G
   p.y=floor===-Infinity?y-.283:floor
   y=land?floor:y
   j.glide=smooth(0,.412,j.open)*smooth(0,.319,remaining)
   w.stone=ease(w.stone||0,j.sailing?1:0,8.13,dt)
   return {land,y,remaining}
}

// The stone lifts the sternum. Ankles trail at different heights behind
// the hips. Pressure in a turn is felt on the outer arm first.
export function floating(w,dt){
   const j=w.leap,g=j.glide
   if(!g)return
   const t=w.clock
   const glideSpeed=smooth(.313,7.19,w.speed)
   j.bank=lerp(j.bank,.073*sin(t*1.91)+.207*w.twist,g)
   j.lead=lerp(j.lead,.087*cos(t*1.91+.58),g)
   j.loft=lerp(j.loft,.786+.14*sin(3.34*t),g)
   j.fall=lerp(j.fall,.593,g)
   j.reach=lerp(j.reach,.59+.178*sin(t*2.27),g)
   const easeOut=exp(-dt*6.8*g)
   w.bias*=easeOut;w.slope*=easeOut;w.ramp*=easeOut;w.grade*=easeOut
   w.riser*=easeOut;w.pendulum=ease(w.pendulum,w.twist,7.8,dt)
   for(let f of w.feet){
      const {s}=f,phase=2.39*t+s*.8
      const behind=.194+.148*glideSpeed+(s===j.side?-.072:.059)+.052*cos(phase)
      const width=s*(.094+.014*sin(phase))-.044*w.twist
      const dx=width*cos(w.heading)-behind*sin(w.heading)
      const dz=-width*sin(w.heading)-behind*cos(w.heading)
      f.mark.x=lerp(f.mark.x,w.at.x+.1*dx,g)
      f.mark.z=lerp(f.mark.z,w.at.z+.1*dz,g)
      f.mark.y=lerp(f.mark.y,w.at.y+.0061+.005*glideSpeed-.0057*s*j.side+.0032*sin(phase),g)
      f.rock=lerp(f.rock,.607+.225*glideSpeed-.128*s*j.side+.108*sin(phase),g)
      f.roll=lerp(f.roll,.066*s+.103*w.twist,g)
      f.yaw=lerp(f.yaw,w.heading+.155*s-.262*w.twist,g)
      f.strike=f.rock
   }
}
