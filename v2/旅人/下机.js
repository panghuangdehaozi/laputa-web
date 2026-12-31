import {atPad,compass} from '../停机坪.js'
import {berth as harbour,boardingLane} from '../下城.js'
import {D} from '../造型.js'
import {V,clamp} from './pattern.js'

const {abs,cos,hypot,max,PI,sin}=Math

export function support(chart,x,z,h){
   if(!Number.isFinite(h))return null
   const timber=chart.onWood()
   if(!chart.safe(x,z,h,timber?.029:.054)||chart.contact(x,h,z,timber?.043:.069))return null
   if(chart.berth&&Math.abs(h-harbour.floor)<.056&&!chart.openDeck(x,z))return null
   if(chart.inWood(x,h+.087,z))return null
   return V(x,h,z)
}

// The skids can span the edge of a gangway. Test a pair of real
// footprints below the plane before inheriting its side step and speed.
// This is a one-time release decision, never a constraint on walking.
function dockExit(surface,view,az,arrival){
   const [x,y,z]=view.pos
   const lane=boardingLane(x,z)
   // Outside the boarding lane a rising engine or tailplane can be
   // several storeys below the quay. Look down to its live level.
   const depth=max(1.26,y+.12-(lane==null&&arrival?arrival.dy:0))
   const floor=(u,v)=>surface.probe(u,v,y,0,depth)
   const under=floor(x,z)
   if(!Number.isFinite(under)&&lane==null)return
   const origin=V(x,y+.04,z)
   function free(u,v){
      const p=support(surface,u,v,floor(u,v))
      if(!p)return
      const over=V(u,y+.04,v)
      if(surface.sight(origin,over,.018)<origin.distanceTo(over)-.003)return
      if(y-p.y>.25){
         if(surface.contact(u,y-.06,v,.049))return
         const toe=V(u,p.y+.054,v)
         if(surface.sight(over,toe,.028)<over.y-toe.y-.003)return
      }
      return p
   }
   function together(u,v,sideStep=false){
      const p=free(u,v)
      if(!p||sideStep&&abs(under-p.y)>.095)return
      for(const [r,lag] of [[.145,.025],[.106,.062],[.026,.142],[0,-.13]]){
         for(const side of [1,-1]){
            const mate=free(u+side*r*cos(az)-lag*sin(az),v-side*r*sin(az)-lag*cos(az))
            if(!mate||abs(mate.y-p.y)>.062)continue
            const glide=y-p.y>.25
            if(glide)p.y=mate.y=y-.06
            return {p,mate,glide}
         }
      }
   }
   // The pad aircraft retraces its route. Step clear on the inboard
   // side when possible. A summoned aircraft disappears at release.
   if(!view.summoned&&Number.isFinite(under)&&y-under>.25){
      for(const r of [.263,-.263,.16,-.16]){
         const spot=together(x+r*cos(az),z-r*sin(az),true)
         if(spot)return spot
      }
   }
   const centre=together(x,z)
   if(centre)return centre
   // The ship can still be rising on a first flight. Over a marked
   // boarding lane, steer both stones down the clear run to the quay.
   // Nothing is added to the collision mesh across the open slip.
   const half=harbour.gangwayWidth/2
   if(lane!=null&&abs(x-lane)<=half&&arrival?.dz<0){
      // Step off on the inner skid when the railing would otherwise
      // rise between the pair. Do not widen the lane into open air.
      const inset=half-.105
      const u=lane+clamp(x-lane,-inset,inset)
      const p=V(u,y-.06,z),mate=V(u+(u>lane?-.145:.145),p.y,z)
      const apron=harbour.zInner+.303
      function landing(start){
         if(surface.contact(start.x,start.y,start.z,.039)||
            surface.sight(origin,start,.026)<origin.distanceTo(start)-.002)return
         const end=support(surface,start.x,apron,floor(start.x,apron))
         // The skids can be just above the quay. Check each pair of
         // soles against the actual lip and never aim upwards through it.
         if(!end||abs(end.y-harbour.floor)>.042||start.y<end.y+.04)return
         const above=V(end.x,Math.min(start.y,end.y+.073),end.z)
         if(surface.sight(start,above,.032)>=start.distanceTo(above)-.002)return end
      }
      const shore=landing(p)
      if(shore&&landing(mate))return {p,mate,glide:true,shore}
   }
   // Leave room for a bollard or railing. Across a genuine gap only
   // the immediate skid footprint can be considered.
   for(let i=1;i<=(Number.isFinite(under)?6:2);i++){
      for(let k=0;k<12;k++){
         const a=az+k*PI/6
         const spot=together(x+.05*i*sin(a),z+.05*i*cos(a))
         if(spot)return spot
      }
   }
}

export function fromCraft(surface,view,arrival){
   const [x,y,z]=view.pos,az=view.bearing+PI
   const pitch=clamp(10-(view.pitch??view.climb??0)*.6/D,-10,35)
   const nearPad=atPad({x,y,z},.49)
   function returnView(spot){
      // The crest is above the gangway, which the shorter dismount
      // camera normally crops. Retain the pilot's azimuth and the
      // original distance on the ship, in flight and at the side exits.
      const p=spot.p
      const gate=surface.berth&&arrival&&!spot.glide&&abs(p.y-harbour.floor)<.06&&
         abs(p.x)<harbour.gangwayWidth&&p.z>harbour.zInner&&p.z<harbour.zInner+1.5&&cos(az)<-.96
      return {...spot,az,pitch:gate?Math.min(pitch,4):pitch,r:gate?.57:.46}
   }
   if(view.pickup&&!nearPad){
      // Recheck the original standing spot. A moving ship can have
      // departed and a gardener can now be on the same patch of ground.
      const [u,h,v]=view.pickup
      const top=surface.probe(u,v,h,.008,.009)
      if(Number.isFinite(top)&&hypot(u-x,v-z)<.49&&abs(h-y)<.87&&
         !surface.contact(u,top,v,.031))return returnView({p:V(u,top,v)})
   }
   if(surface.berth){
      const spot=dockExit(surface,view,az,arrival)
      if(spot)return returnView(spot)
   }
   const check=(a,b)=>{
      // Do not set a passenger down inside the landing footprint when
      // the lift from the skids is only a few centimetres in progress.
      if(nearPad&&atPad({x:a,y,z:b},.222))return null
      let floor=surface.probe(a,b,y,.08,.28)
      // A nearby branch above the aircraft cannot serve as a landing.
      if(floor>y)floor=surface.probe(a,b,y,0,.25)
      return y-floor<=.25?support(surface,a,b,floor):null
   }
   let p=check(x,z)
   const limit=nearPad?8:3
   for(let step=1;step<=limit&&!p;step++){
      for(let i=0;i<12&&!p;i++){
         const a=az+PI/2+i*PI/6
         const u=x+.05*step*sin(a),v=z+.05*step*cos(a)
         p=check(u,v)
         if(p&&surface.sight(V(x,y+.04,z),V(u,p.y+.12,v),.009)<hypot(u-x,v-z)-.003)p=null
      }
   }
   if(p&&nearPad&&atPad(p,.86)){
      // A dismount in front of the nose would leave the chase camera
      // inside the remaining passenger. Put the lens on the open side.
      const toward=Math.atan2(compass.x-p.x,compass.z-p.z)
      return {p,az:toward,pitch:max(12,pitch),r:.46}
   }
   if(p)return {p,az,pitch,r:.46}
   // Leave on the clear side of the fuselage. Never push the traveller
   // through a nearby wall just to gain lateral clearance.
   p=V(x,y-.06,z)
   // A temporary flight is gone before the first frame on foot.
   // Fall straight back onto the same stair instead of sidestepping
   // into the railing. The real craft can remain over the launch pad.
   const clear=view.summoned&&!nearPad&&!surface.contact(x,p.y,z,.053)
   clearance:for(const arm of clear?[]:[.347,.263,.16]){
      for(const sign of [1,-1]){
         const u=x+sign*arm*cos(az),v=z-sign*arm*sin(az)
         if(surface.contact(u,p.y,v,.05)||surface.probe(u,v,y,.1,.25)>-Infinity)continue
         if(surface.sight(V(x,y,z),V(u,y,v),.02)<arm-.003)continue
         p.set(u,p.y,v)
         break clearance
      }
   }
   const radius=hypot(p.x,p.z)
   if(radius>56){p.x*=56/radius;p.z*=56/radius}
   if(!surface.room)p.y=clamp(p.y,-1.2,74)
   return {p,az,pitch,r:.46,glide:true}
}
