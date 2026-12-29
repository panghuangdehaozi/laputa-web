import {smooth,lerp,clamp} from './pattern.js'

const {min,max,sqrt,exp,cos,sin,abs}=Math
const G=16.8
const ease=(a,b,k,dt)=>b+(a-b)*exp(-k*dt)

// Integrate the vertical motion in metres. Air steering has already
// advanced XZ. Only surfaces crossed from above can catch a falling foot.
export function descend(w,input,dt){
   const {leap:j,nav,at}=w,{base:p}=j
   const prior=at.y
   if(!w.heldJump)j.cut=true
   const before=j.velocity
   // Read the next footfall as well as the point below the hips. A
   // narrow trough between roots used to ignite the stone for two frames.
   // Never hold up a fall on account of a shelf outside the actual path.
   if(before<0&&!j.sailing&&prior<j.launch-.019&&nav.probe(p.x,p.z,prior,.001,.096)===-Infinity){
      const lead=.0064
      const clear=nav.probe(p.x+j.speedX*lead,p.z+j.speedZ*lead,prior,.007,.092)===-Infinity
      // A jump down a staircase can be over a metre above the next
      // tread at the apex. Keep a normal fall while the flight is
      // still underfoot. A real edge has no such support below.
      const onSteps=w.flight&&!j.stepOff&&nav.probe(p.x,p.z,prior,.001,.245)>-Infinity
      if(!onSteps&&(clear||prior<j.launch-.071))j.sailing=true
   }
   if(j.sailing){
      const drop=(j.launch-prior)*10
      const dive=smooth(3.8,21.,drop)
      const slow=2.68+1.34*dive
      const fast=4.26+5.24*dive
      // Read the landing zone early enough to shed dive speed. Ease the
      // long fall into the same soft step even when boost stays held.
      // Preserve a slow, steerable glide beside the walls and over
      // terraces. In empty air outside the rim (or high over the roof)
      // a released stick can otherwise leave a minute of blank sky.
      // Below the last walkable pier, carry on to the real finial before
      // choosing a safe platform. Do not teleport from a nominal floor.
      j.coast=input.amount>.042?0:(j.coast||0)+dt
      // A last strip of floor is still reachable below the gallery.
      // When stationary over a real gap carry the current through it.
      const gap=nav.berth&&j.coast>2.53&&prior>.87&&prior<=12.1&&
         nav.probe(p.x,p.z,prior,.00065,prior+.32)===-Infinity
      const remote=gap?1:max(smooth(51.4,53.1,Math.hypot(p.x,p.z)),smooth(13.13,17.83,prior))
      const clear=remote*smooth(2.53,6.12,j.coast)
      const distance=prior-nav.probe(p.x,p.z,prior,.00065,clear?2.91:.65)
      const near=smooth(.062,.624,distance)
      // Pick up the feet before the landing. A bridge can interrupt
      // the long probe for a single sample. Only commit progressively,
      // with a little lead in a fast descent and a slower release.
      const arrival=10*distance/max(1.81,-j.velocity)
      const opening=smooth(.62,1.19,j.open)
      const ready=opening*(1.-smooth(.285,.843,arrival))
      j.flare=ease(j.flare||0,ready,ready>(j.flare||0)?9.7:5.29,dt)
      const stream=clear*smooth(1.18,2.88,distance)
      const below=smooth(0,3.68,.87-prior)*smooth(.48,2.63,j.coast)
      // Share the pilot's descent command, including a held boost when
      // both sticks are idle. The floor probe and landing flare stay local
      // to each pair of feet, e.g. over different decks of the ship.
      const lead=input.glideLead?.leap
      if(lead?.sailing)j.coast=lead.coast||0
      j.stream=lead?.stream??lerp(lerp(input.run?fast:slow,input.run?20.3:16.9,stream),29.4,below)
      const offset=lead?.sailing?(prior-input.glideLead.at.y)*10+lead.velocity*dt:0
      const target=j.stream+clamp(1.67*offset,-j.stream*.64,3.65)
      // Float into the air stream before settling into a steady glide.
      // This is drag, not a second jump. Downward speed stays negative.
      const lift=smooth(0,.155,j.open)*(1.-smooth(.169,.693,j.open))
      const terminal=lerp(1.81,lerp(target,.477,lift),near)
      j.velocity=ease(before,-terminal,5.49,dt)
      // Spend the remaining height over the actual run to shore, then
      // let the normal ground sweep and landing flare take over.
      if(j.shore&&j.shore.z-p.z>.185){
         const seconds=(j.shore.z-p.z)/.71+.38
         j.velocity=max(j.velocity,-max(.064,(prior-j.shore.y-.046)*10/seconds))
      }
      j.open+=dt
   }else{
      // Short presses add downward acceleration while rising. Releasing
      // the key never adds a second impulse or snaps the vertical speed.
      const g=G+(j.cut?21.6*smooth(0,1.74,before):0)
      j.velocity=before-g*dt
   }
   let y=prior+.05*(before+j.velocity)*dt
   if(j.velocity>0&&nav.contact?.(p.x,y,p.z,.028)){
      y=prior;j.velocity=0;j.cut=true
   }
   j.airTime+=dt
   const down=j.velocity<0
   // A diagonal approach can cross an inclined tread laterally before
   // the foot crosses its old height. Intersect that tread first, then
   // sweep the shoulders at the actual contact height.
   // A riser crossed between two physics ticks can now be above the
   // soles, including just before the apex. Catch at most one measured
   // riser on a stair jump, never a railing, tree or a distant landing.
   const riser=!j.sailing&&!j.stepOff&&w.flight?.b.rise
   const margin=riser?min(.029,riser+.0012):down?.012:.00065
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
   if(!down&&riser&&floor>y)y=floor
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
   // Anticipate touchdown against the rising staircase. The tread
   // collision stays discrete; only the ankle and shoulder preparation
   // use this continuous estimate, including the approach to the crest.
   const closing=j.velocity-(!j.stepOff&&!j.sailing?j.incline*w.speed:0)
   let remaining=land?0:closing>=0||floor===-Infinity?1:j.sailing?height/max(.01,-j.velocity):
      (sqrt(closing*closing+2*G*height)+closing)/G
   p.y=floor===-Infinity?y-.283:floor
   y=land?floor:y
   j.glide=smooth(0,.412,j.open)*smooth(0,.319,remaining)
   w.stone=ease(w.stone||0,j.sailing?smooth(0,.062,j.open):0,8.13,dt)
   // The leading boot must open towards one fixed landing stone.
   // Looking straight down re-targets it for every passing nosing,
   // including the very last one immediately before contact.
   let landing
   if(remaining<.215&&!land&&!j.sailing&&!j.stepOff&&w.flight){
      let high=y,v=j.velocity
      for(let i=1;i<=22;i++){
         const t=dt*i,x=p.x+.1*t*j.speedX,z=p.z+.1*t*j.speedZ
         const next=v-(G+(j.cut?21.6*smooth(0,1.74,v):0))*dt
         const h=high+.05*(v+next)*dt
         const hit=nav.probe(x,z,high,margin,.241)
         if(next<0&&h<=hit+.000001){
            landing=p.clone().set(x,hit,z)
            remaining=t
            break
         }
         high=max(hit,h);v=next
      }
   }
   return {land,y,remaining,landing}
}

// The stone lifts the sternum. Ankles trail at different heights behind
// the hips. Pressure in a turn is felt on the outer arm first.
export function floating(w,dt){
   const j=w.leap,g=j.glide
   if(!g)return
   const t=w.clock
   const speed=max(smooth(.37,8.37,w.speed),.63*smooth(5.6,21.,-j.velocity))
   const opening=j.open
   // The stone takes the weight at the chest. Air pressure catches the
   // palms first; ankles and baggage trail behind changes in direction.
   const flow=j.airflow=ease(j.airflow??speed,speed,5.32,dt)
   const lift=j.catchLift=smooth(.04,.278,opening)*(1-smooth(.335,1.171,opening))
   const settle=j.sway=.63*sin(1.42*t+.31)+.37*sin(2.263*t-.5)
   // Eyes find the stone before the hand rises. Release the pose
   // as soon as the pilot steers, without snapping the wrist.
   const still=(1.-smooth(.13,.81,flow))*(1.-smooth(.04,.67,abs(w.twist)))
   const look=smooth(1.06,1.87,opening)*(1.-smooth(2.57,3.49,opening))
   const reach=smooth(1.37,2.24,opening)*(1.-smooth(2.71,3.89,opening))
   j.peek=ease(j.peek||0,look*still,9.36,dt)
   j.cradle=ease(j.cradle||0,reach*still,7.41,dt)
   // One arm rides an updraft while the other trails. Phase the
   // transfer by the duration of this glide, independent of frame rate.
   const crossing=sin(opening*1.174-.447+.312*cos(opening*.707))
   const lull=smooth(3.19,4.74,opening)*(1.-.79*abs(w.twist))
   j.drift=lull*crossing*(.47+.48*sin(.816*opening)**2)
   j.scan=lull*(.53*sin(.957*opening+.191)+.28*cos(1.314*opening))
   // The pendant carries the upper chest. The forearms meet a gust
   // first, then the torso rolls and finally the trailing feet swing
   // across. Keep the full sweep out of narrow passages.
   const corridor=max(j.braceLeft||0,j.braceRight||0)
   const room=j.room=ease(j.room??1,1.-.834*corridor,13.84,dt)
   const flare=j.flare||0,stream=smooth(4.12,12.87,-j.velocity)
   const gust=.61*sin(1.047*opening+.575)+.39*sin(2.061*opening-1.318)
   const balance=j.balanceAir=ease(j.balanceAir||0,.143*settle+.479*w.twist+.237*j.drift+.116*gust,6.826,dt)
   const bank=room*balance*(1.-.787*flare)
   j.airRoll=bank
   j.tail=ease(j.tail||0,bank,4.716,dt)
   j.bow=ease(j.bow||0,room*(.209*flow+.221*stream+.121*gust-.11*lift-.233*flare),7.2,dt)
   j.pressWind=ease(j.pressWind||0,stream,4.62,dt)
   j.bank=lerp(j.bank,.069*settle+.261*w.twist+.098*j.drift+.227*bank,g)
   j.lead=lerp(j.lead,.087*cos(t*1.391+.58)+.31*w.twist-.095*j.drift,g)
   j.loft=lerp(j.loft,.743+.137*lift+.072*sin(2.31*t),g)
   j.fall=lerp(j.fall,.593-.168*lift,g)
   j.reach=lerp(j.reach,.591+.174*lift+.123*settle,g)
   // On a long descent, release the original takeoff knee. Let the
   // other one catch the air, with a still interval between changes.
   const u=max(0,opening-.87)
   const shift=smooth(-.82,.88,cos(.807*u+.24*sin(1.64*u)))
   const lead=j.side*lerp(1.,2*shift-1,(1.-.82*flow))
   const easeOut=exp(-dt*6.8*g)
   w.bias*=easeOut;w.slope*=easeOut;w.ramp*=easeOut;w.grade*=easeOut
   w.riser*=easeOut;w.pendulum=ease(w.pendulum,w.twist,7.8,dt)
   for(let f of w.feet){
      const {s}=f,phase=2.39*t+s*.8
      const ankle=s*lead
      const trailing=sin(1.641*t-.71+s*.832)
      const drive=room*(.671*flow+.329*j.pressWind)
      const tuck=room*(.043+.089*drive+.063*lift+.043*max(0,-ankle))
      const reach=s===j.landing
      const floatBack=.171+.218*flow-.084*ankle+.041*trailing+.046*lift+.068*max(0.,s*j.drift)
      const behind=lerp(min(.473,floatBack+.059*drive),reach?-.128:.154,flare)
      const width=s*(.092+.012*sin(phase)+.013*flow)-.071*w.pendulum-.044*j.drift-.209*j.tail
      const dx=width*cos(w.heading)-behind*sin(w.heading)
      const dz=-width*sin(w.heading)-behind*cos(w.heading)
      f.mark.x=lerp(f.mark.x,w.at.x+.1*dx,g)
      f.mark.z=lerp(f.mark.z,w.at.z+.1*dz,g)
      f.mark.y=lerp(f.mark.y,w.at.y+.0068+.0064*flow-.0074*ankle+.0031*trailing+.0024*lift+.0056*max(0.,s*j.drift),g)
      f.mark.y+=.1*g*(tuck*(1.-.733*flare)+(reach?.006:.077)*flare)
      f.rock=lerp(f.rock,lerp(.501+.369*flow-.147*ankle+.085*sin(phase)+.089*lift,reach?.067:.681,flare),g)
      f.roll=lerp(f.roll,.066*s+.103*w.twist,g)
      f.yaw=lerp(f.yaw,w.heading+.155*s-.262*w.twist,g)
      f.strike=f.rock
   }
}
