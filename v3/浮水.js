import {V,both,unit,clamp,lerp,smooth,tau} from '../v2/旅人/pattern.js'
import {loc,euler,reach} from '../v2/旅人/pose.js'
import {grasp} from '../v2/旅人/sleeves.js'
import {level} from './水系.js'

const {sin,cos,exp,max,min}=Math

// The same bank collision mesh supports feet on dry steps and a buoyant
// body over the street. Don't drive a swimmer's shoulders from footfalls.
export function afloat(w,dt,depth){
   const deep=w.at.y>level-.116&&w.at.y<level-.046
   const lift=deep&&!w.leap?smooth(.053,.098,depth):0
   w.swim+=(lift-w.swim)*(1-exp(-(lift>w.swim?15:w.leap?27:18)*dt))
   if(w.swim<.0001){w.swim=w.paddle=w.glideStroke=0;return}
   w.paddle+=(smooth(.03,1.61,w.speed)-w.paddle)*(1-exp(-6.4*dt))
   // Drag acts on the legs after the hands stop pulling. This only
   // carries the pose, never the input direction or the collision body.
   w.glideStroke=max(w.paddle,(w.glideStroke||0)*exp(-dt*2.28))
   const phase=w.stroke
   w.stroke+=dt*(.474+.264*w.paddle+.135*smooth(1.2,2.3,w.speed))
   if(w.stroke>=1)w.stroke--
   if(phase<.26&&w.stroke>=.26&&w.swim>.5&&lift>.1){
      const dx=sin(w.heading),dz=cos(w.heading),{x,z}=w.at
      for(const s of both)w.waterEvents.push(
         {x:x+.043*s*dz+.021*dx,z:z-.043*s*dx+.021*dz},level,.22+.2*w.paddle,0)
   }
}

export function floatPose(w,n){
   const g=w.swim
   if(!(g>.0001))return
   const {paddle:pace,clock:t}=w,{m}=w.actor
   const a=tau*w.stroke,slide=cos(a),pull=sin(a)
   // Breaststroke. Extend in the glide, rise through the outsweep,
   // then gather the heels while the hands return under the chin.
   // The head clears the water before the shoulders, not in lockstep.
   const drive=max(.78*(w.glideStroke||0),pace*(.79+.21*smooth(.96,2.06,w.speed)))
   const tread=1.-smooth(.061,.749,drive)
   const breath=(1-cos(a+.32))*.5
   const tilt=.201+.979*drive+(.04+.124*pace)*cos(a+.14)+.064*tread
   const arch=.011-.062*pull-.069*breath*pace
   const bob=(.013+.024*pace)*sin(a-.873)+.009*cos(2.13*t)
   const line=clamp((level-w.at.y)*10,.59,1.1)
   // Hold the shoulder just over the surface during the catch. Ease back
   // towards the soles at the shelf so the head cannot dip below the bank.
   const y=max(m.seat*unit-.022,line+.059+bob-.024*drive*(1.-breath)-
      unit*((m.waist-m.seat)*cos(tilt)+(m.shoulder-m.waist)*cos(tilt+arch)))
   const blend=(o,x,y,z)=>o.quaternion.slerp(euler(x,y,z),g)
   n.hips.position.lerp(V(.014*sin(t*2.8),y,-.232*drive-.043*slide),g)
   blend(n.hips,tilt,.072*sin(t*2.),-.072*w.twist-.063*drive*sin(a-.43))
   blend(n.waist,arch,.041*sin(a+.51),.039*sin(a+.86*t))
   blend(n.head,-tilt-arch-.052+(.064+.315*drive)*(.5+.5*slide)+clamp(.27*w.up,-.078,.124),
      clamp(.405*w.look,-.542,.542)+.083*sin(t*1.96),-.036*sin(2.58*t))
   for(const s of both){
      // Scull in opposition when treading. The ankles bicycle under the
      // hips and the hand on the loaded side sweeps out for balance.
      const stroke=a+.08*s+tread*s*(w.boy?1.23:1.46)
      const tuck=.5-.5*cos(stroke+.4),sweep=.5+.5*sin(stroke-.08)
      // Let the heels fold first. They turn out under the surface,
      // sweep back and close as the arms finish extending. Treading
      // water keeps the shorter, wider kick used at the edge.
      const kick=.5-.5*cos(stroke-.293+s*.038)
      const draw=kick*kick*(.82+.18*drive)
      const press=(.5+.5*cos(stroke-4.36))**3
      const flare=lerp(.5-.5*cos(stroke-1.06),press,drive)
      const recovery=draw*drive
      blend(n['leg'+s],-.267*kick-.32*draw+.092*drive-.231*recovery+.235*tread*sin(stroke),s*(.09*draw-.173*recovery),s*(.076+.299*flare+.196*recovery-.059*drive))
      blend(n['knee'+s],.198+.683*draw+.121*flare+.993*recovery+.203*tread*cos(stroke-.67),s*(.163*draw-.336*recovery),s*(.236*press*drive-.142*kick))
      blend(n['shoe'+s],.482-.467*draw-.371*recovery,s*(.084+.228*draw+.253*recovery),-.073*s*flare)
      const arm=n['arm'+s],elbow=n['elbow'+s],hand=n['hand'+s]
      const extend=.5+.5*cos(stroke-.052)
      const wide=(.5+.5*cos(stroke-1.785))**2
      const cross=lerp(.127+.093*sweep,.467*wide-.079+.033*tuck,pace)
      const push=lerp(.172-.126*tuck,.077+.366*extend+.028*sin(2*stroke),pace)
      // Keep a small elbow bend even at full reach. Feather the
      // outside of the sweep before solving the wrist rather than
      // stopping the hand abruptly at a locked elbow.
      const d=V(s*cross,-.079-.096*tuck+.034*pull+.036*tread*sin(stroke),push)
      const limit=elbow.position.length()+hand.position.length(),f=d.length()/limit
      if(f>.892)d.multiplyScalar((.892+.098*(1.-exp(-10.204*(f-.892))))/f)
      const wrist=loc(arm).add(d)
      const saved=g<.999?[arm,elbow,hand].map(b=>b.quaternion.clone()):null
      reach(arm,elbow,hand,wrist,V(s*.81,-.38+.332*wide,-.58),
         euler(-1.41+.588*tuck,s*(.117+.629*pull),s*(.277+.713*wide)))
      if(saved)for(const [i,b] of [arm,elbow,hand].entries())b.quaternion.slerp(saved[i],1-g)
      grasp(n,s,.26+.36*tuck)
      if(!w.boy){
         // Braids trail with a delay as the head rises on each pull.
         for(let i=0;i<7;i++){
            const tail=n['braid'+s+'_'+i],f=i/6
            const lift=min(.29,(.37+.89*pace)*(.066+.178*f))
            blend(tail,lift+.059*sin(a-f*2),.052*sin(a-f),s*(.047+.039*sin(a-2*f+s)))
         }
      }
   }
}
