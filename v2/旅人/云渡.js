import {lift,liftRise,fromLift,liftPoint} from '../云梯.js'

const {min,max,sin,cos,PI,abs,hypot}=Math
const {lower:L,upper:H}=lift
const co=cos(lift.angle),si=sin(lift.angle)
const clamp=(a,l=0,h=1)=>max(l,min(h,a))
const ease=k=>k*k*(3.-2.*k)
const far=(x,z)=>x> -48.05||z<9.53||z>11.979
const pad=.042
const wall=(dx,dz,depth)=>({x:dx*co+dz*si,z:dz*co-dx*si,depth,wall:'hoistCart'})
export function onDeck(w,boarding=false){
   const {x,z,y}=w.at
   if(far(x,z)||y>H+.069||y<L-.06)return false
   const [u,b]=fromLift(x,z)
   return abs(u)<.531&&b<(boarding?.441:.503)&&b>(boarding?-.247:-.508)
}
// Approach the opening itself when walking squarely towards the gate.
// A turn, a sideways step or simply standing by the rail stays manual.
export function throughGate(w,heading){
   const {x,y,z}=w.at
   if(far(x,z)||w.ferry.ride||abs(y-w.ferry.height)>.06||w.leap)return heading
   const a=heading-lift.angle,fwd=cos(a)
   if(abs(fwd)<.955)return heading
   const [u,b]=fromLift(x,z)
   const run=(-.493-b)/fwd
   if(run<-.106||run>.753||abs(u)>.436)return heading
   const cross=u+sin(a)*max(0,run)
   const shift=clamp(cross,-.089,.089)-cross
   // A traveller already beside the post must step parallel to the
   // rail first. Otherwise the normal wall brake can hold both shoes.
   const limit=1.29-.58*ease(clamp((run-.109)/.15))
   const aim=clamp(shift/max(.078,run-.066),-limit,limit)
   return heading+Math.sign(fwd)*aim*ease(clamp((abs(fwd)-.955)/.038))
}
// A single local frame for the carriage at each station and on its journey.
// The lip and the inlaid compass are included, not the space under the car.
export function carriage(ferry,enclosed){
   const height=(u,b)=>ferry.height+(u*u+b*b<.167**2?.00141:0)
   function probe(x,z,from,up=.029,down=.052){
      if(far(x,z)||abs(ferry.height-from)>max(up,down)+.004)return -Infinity
      const [u,b]=fromLift(x,z)
      if(abs(u)>.55||abs(b)>.526)return -Infinity
      const y=height(u,b)
      return from+up>=y&&from-down<=y?y:-Infinity
   }
   function contact(x,y,z,r=.033){
      if(far(x,z))return null
      const dy=y-ferry.height
      if(dy<-.26||dy>.109)return null
      const [u,b]=fromLift(x,z),d=abs(u)
      // Interior rail normals point into the car. A glide approaching
      // from the outside must be deflected out instead. Include the
      // underside of the floor slab and leave its doorway open above.
      if(!enclosed){
         const slab=dy<-.035
         const outside=d>.526||b>.489||b<-.46&&d>.243
         if(slab||outside){
            const width=slab?.5785:.545,front=slab?.519:.508
            const rear=slab?.519:.463
            const dx=d-width,dz=b>=0?b-front:-b-rear
            if(dx>=r||dz>=r)return null
            if(dx>0&&dz>0){
               const n=hypot(dx,dz)
               return n>=r?null:wall((u<0?-dx:dx)/n,(b<0?-dz:dz)/n,r-n)
            }
            return dx>dz?wall(u<0?-1:1,0,r-dx):wall(0,b<0?-1:1,r-dz)
         }
      }
      if(abs(b)>.532+r||d>.551+r)return null
      const lip=.464-b,side=.489-d,back=b+.437
      let end=enclosed?back:Infinity
      if(!enclosed&&back<r){
         const du=max(0,.241-d),db=min(0,back+.019)
         if(du>=r||back<-.077-r)return null
         if(du>.0001&&db<0)return wall(u<0?1:-1,0,r-du)
         end=back
      }
      const h=min(lip,side,end)
      if(h>=r)return null
      return h===side?wall(u<0?1:-1,0,r-h):wall(0,h===lip?-1:1,r-h)
   }
   function move(at,dx,dz){
      if(dx*dx+dz*dz<1e-20)return 0
      const [u,b]=fromLift(at.x+dx,at.z+dz)
      // Sideways pressure on a rail slides the traveller along its length.
      const x=clamp(u,-.489+pad,.489-pad),z=clamp(b,-.437+pad,.464-pad)
      const q=liftPoint(x,height(x,z),z)
      const d=hypot(at.x-q.x,at.z-q.z)
      at.copy(q)
      return d
   }
   return {probe,land:probe,contact,move,surface:()=> 'hoistCart_oldWood',
       get berth(){return ferry.height<(H+L)*.5}}
}
// Integrate a half-cosine speed ramp. The middle section runs at constant
// speed and both ends have zero velocity and acceleration.
const trip=17.18,accelerating=4.08,pause=.837,v0=liftRise/(trip-accelerating)
function liftCurve(t){
   if(t<=0)return [0,0,0]
   if(t>=trip)return [liftRise,0,0]
   const from=min(t,trip-t)
   const u=from*PI/accelerating
   const amp=from<accelerating?.5*(1.-cos(u)):1
   const distance=v0*(from<accelerating?.5*(from-sin(u)*accelerating/PI):from-accelerating*.5)
   const acc=from<accelerating?v0*.5*PI/accelerating*sin(u):0
   return t<trip*.5?[distance,v0*amp,acc]:[liftRise-distance,v0*amp,-acc]
}
export function moor(w){
   const t=w.nav.berth?L:H
   w.ferry={height:t,gate:0,ride:0,velocity:0,accel:0,pulse:0,step:0}
}
// Only guide an outward-facing passenger. A manual view is retained
// exactly where the visitor leaves it. After an uninterrupted ride the
// direction of travel is through the open door, at either station.
export function boardView(w,look,pitch){
   const off=Math.atan2(sin(look-lift.angle),cos(look-lift.angle))
   if(abs(off)>.669||pitch>.443||pitch<-.232)return
   const side=off>.177?1:-1
   w.ferry.view={start:look,end:look-off+side*PI,side:look-off+side*1.833,pitch}
}
export function throughView(f){
   const p=f.view
   const u=ease(clamp(f.step/4.19))
   const travel=ease(clamp((f.step-3.293)/13.158))
   const out=ease(clamp((f.step-12.286)/5.413))
   const swing=.586*travel+.414*out
   const yaw=p.start+(p.side-p.start)*u+(p.end-p.side)*swing
   const height=p.pitch+(.019-p.pitch)*u*(1.-out)
   if(!f.ride||f.step>=17.7)f.view=null
   return [yaw,height]
}
export function embark(w,guide=true){
   if(!w||!onDeck(w,true)||w.ferry.ride)return false
   const f=w.ferry
   f.ride=w.nav.berth?1:-1
   f.step=0
   const delta=Math.atan2(sin(w.heading-lift.angle),cos(w.heading-lift.angle))
   // Only cue a passenger walking straight out to the view. Turning
   // round is a sequence of planted steps, and never carries the camera.
   f.stance=guide&&abs(delta)<.68?{from:w.heading,offset:delta}:null
   f.count=(f.count||0)+1
   w.nav=carriage(f,true)
   return true
}
export function watchPassing(w,input,delay=0){
   const {stance}=w.ferry,step=w.ferry.step-delay
   if(!stance)return
   if(input.amount||input.pressed||input.jump){
      w.ferry.stance=null
      return
   }
   // Turn toward the moving cornice. Pause to look over the rail,
   // then pivot to the gate when the brake takes the weight.
   const adapt=(a,b)=>ease(clamp((step-a)/(b-a)))
   if(step<2.364||step>18.34)return
   const shoulder=adapt(2.364,3.491)
   const again=adapt(8.568,9.824)
   const open=adapt(15.341,17.598)
   const sweep=.961*shoulder-.587*again+(PI-.374)*open
   const target=stance.from-stance.offset*shoulder-sweep
   if(abs(target-w.heading)<.001)return
   input.heading=target
   input.amount=1
   input.pivot=true
   input.run=false
}
// Lift the support marks as one rigid group. Movement relative to the deck
// is still solved by the walking and turn logic at 120 Hz. It stays usable
// while the camera is being orbited, or the active traveller changes.
export function transport(w,delta){
   w.at.y+=delta;w.level+=delta
   w.balance.world+=10*delta
   for(const f of w.feet){
      f.mark.y+=delta
      if(f.air){
         f.air.from.y+=delta
         if(f.air.target)f.air.target.mark.y+=delta
         if(f.air.curve)f.air.curve.mark.y+=delta
         if(f.air.braking)f.air.braking.from.y+=delta
      }
   }
}
export function sail(w,dt,cache){
   const f=w.ferry
   if(!f?.ride)return 0
   const dest=cache[f.ride<0?1:0]
   f.step+=dt
   if(!dest)f.step=min(f.step,pause+trip)
   const time=f.step-pause
   f.gate=ease(clamp((f.step-.093)/.606))*(1.-ease(clamp((time-trip-.124)/.61)))
   const [height,speed,accel]=liftCurve(time)
   const target=f.ride>0?L+height:H-height
   f.velocity=speed*f.ride
   f.accel=accel*f.ride
   f.pulse=Math.exp(-10*abs(time-trip))+.47*Math.exp(-10*abs(time))
   const delta=target-f.height
   f.height=target
   transport(w,delta)
   if(dest&&time>=trip+.789){
      w.nav=dest
      f.ride=f.gate=f.velocity=f.accel=f.pulse=0
      f.height=dest.berth?L:H
      w.idle=0
   }
   return delta
}
// The slab above the door and the two guideways are still solid between
// navigation bands. Ease the virtual camera inside them before the gate
// closes, then let it pull away over the platform on arrival.
export function cabinSight(start,end,ferry,distance){
   if(!ferry.ride)return distance
   const [u,b]=fromLift(start.x,start.z),[x,z]=fromLift(end.x,end.z)
   const d=start.distanceTo(end)
   const side=abs(x-u)>.0001?d*((x>u?.566:-.566)-u)/(x-u):Infinity
   const door=z<b-.0001?d*(-.474-b)/(z-b):Infinity
   // Anticipate both halves of the gate. Taper the camera clearance
   // as a ray leaves the door, without a one-frame change in lens length.
   const amount=ease(clamp(ferry.step/.423))*
      (1.-ease(clamp((ferry.step-pause-trip-.384)/.399)))
   const bound=max(.071,min(side,door)-.031)
   const soft=max(0,.031-abs(distance-bound))
   return distance-amount*(max(0,distance-bound)+soft*soft/.124)
}
// The nearest safety rail should never pass through the viewer. Ease to a
// slightly higher angle on approaching it and sight along the guide channels.
export function railAngle(at,yaw,tilt,length,aboard){
   if(!aboard&&far(at.x,at.z))return tilt
   const [u,z]=fromLift(at.x,at.z)
   if(abs(u)>1.33||z< -1.354||z>.818)return tilt
   const a=yaw-lift.angle,x=sin(a),y=cos(a)
   const test=(d,f,side,minimum)=>{
      if(d<=.001||d>length+.16)return
      const cross=f*d+side
      if(abs(cross)>.67)return
      const score=1.-ease(clamp((d/length-.41)/.73))
      tilt=max(tilt,tilt+(min(.946,Math.atan2(minimum,d))-tilt)*score)
   }
   if(abs(y)>.04){
      test((.477-z)/y,x,u,.081)
      if(aboard||abs(u)>.21)test((-.456-z)/y,x,u,.082)
   }
   if(abs(x)>.04)for(const sign of [-1,1])test((sign*.511-u)/x,y,z,.115)
   return tilt
}
