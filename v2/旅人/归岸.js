import {V,clamp} from './pattern.js'
import {dims} from '../造型.js'
import {berth} from '../下城.js'
const {min,max,hypot,cos,sin,PI,atan2}=Math

// Bottom of the bronze finial, not the height of the last walkable floor.
export const belowCity=-dims.base/2-.16

// Test where a whole traveller can stand, not just the first surface
// struck by the centre ray. Reject rail tops, trim, a low ceiling, or a
// position that would step immediately back over the same broken edge.
function landing(chart,x,z,y){
   if(chart.berth&&!chart.openDeck(x,z))return
   const h=chart.probe(x,z,y,.046,.048)
   if(!Number.isFinite(h))return
   // Beyond the apron only the west lift and the outer thresholds have
   // full-size floors. A strip of wall moulding is not a return platform.
   if(chart.berth&&/^(outerEast|outerWest)/.test(chart.surface())&&hypot(x,z)>47.68)return
   if(!chart.safe(x,z,h,.127)||chart.contact(x,h,z,.094))return
   for(let i=0;i<8;i++){
      const theta=i*PI/4
      const q=chart.probe(x+.109*sin(theta),z+.109*cos(theta),h,.023,.023)
      if(!Number.isFinite(q))return
   }
   return V(x,h,z)
}

// Distance is to a deck in three dimensions. A hole in the harbour or
// the broken span is not a deck. Use the exact collision mesh for every
// placement, including the fine search at the end. The fast radial
// proposal only seeds the distance bound, it never decides the result.
export function nearestPlatform(at,dock,city){
   const r=hypot(at.x,at.z)
   let best=Infinity,winner
   function examine(chart,y,inner,outer){
      const dy2=(at.y-y)**2
      if(dy2+max(0,r-outer,inner-r)**2>=best)return
      function offer(x,z){
         const d=dy2+(x-at.x)**2+(z-at.z)**2
         if(d>=best||x*x+z*z<inner**2||x*x+z*z>outer**2)return
         const spot=landing(chart,x,z,y)
         if(spot){best=d;winner={chart,spot,y}}
      }
      offer(at.x,at.z)
      const ratio=clamp(r,inner+.31,outer-.21)/max(.001,r)
      offer(at.x*ratio,at.z*ratio)
      // Narrow the open sides of the ship lift before the broad sweep.
      if(chart.berth){
         const x=clamp(at.x,-17.92,17.92),z=clamp(at.z,berth.zOuter,berth.zInner)
         offer(x,berth.zInner+.31);offer(x,berth.zOuter-.31)
         offer(-17.71,z);offer(17.71,z)
      }
      const step=.65
      const n=Math.ceil(outer/step)
      for(let i=-n;i<=n;i++){
         const x=i*step
         const bound=best-dy2-(x-at.x)**2
         if(bound<=0)continue
         const dz=Math.sqrt(bound)
         const first=max(-n,Math.ceil((at.z-dz)/step))
         const last=min(n,Math.floor((at.z+dz)/step))
         for(let j=first;j<=last;j++)offer(x,j*step)
      }
      if(winner?.y!==y)return
      for(let s=step*.5;s>.004;s*=.5){
         const {x,z}=winner.spot
         for(let i=-2;i<=2;i++)for(let k=-2;k<=2;k++)offer(x+i*s,z+k*s)
      }
   }
   // Keep automatic placement on the public side of the recessed doors.
   examine(dock,berth.floor,31.47,51.7)
   if(city){
      examine(city,12.5,30.,54.)
      examine(city,12.71,30.,54.)
      examine(city,23.71,29.,45.)
      examine(city,32.06,0.,36.)
   }
   if(!winner)return null
   const {chart,spot}=winner
   // Face the open side. The straight line away from the fall can end at
   // a bollard, so compare local run-out in twelve directions.
   const away=atan2(spot.x-at.x,spot.z-at.z)
   const recovery=at.y<=belowCity
   let heading=away,score=-Infinity,rest=spot
   // The closest safe footprint can hug the outside of a guard rail.
   // Keep the winning platform, then reserve a short strip of that same
   // floor behind the player for the over-the-shoulder camera. Keep a
   // fallback on narrow landings even if a full camera strip won't fit.
   for(let i=0;i<12;i++){
      const a=away+i*PI/6
      let room=.209*cos(a-away),candidate=null
      const sx=sin(a),sz=cos(a)
      for(let k=1;k<=(recovery?18:12);k++){
         const d=k*.064
         const x=spot.x+sin(a)*d,z=spot.z+cos(a)*d
         const h=chart.probe(x,z,spot.y,.032,.04)
         if(!Number.isFinite(h)||chart.contact(x,h,z,.046))break
         room+=.076
         if(!recovery||candidate||k<8||k>10)continue
         const end=landing(chart,x,z,winner.y)
         if(!end)continue
         // The rail can pass above the central ray but still cut across
         // the cap. Check the feet, shoulders and head independently.
         const eye=V(x-.399*sx,h+.181,z-.399*sz)
         let clear=true
         for(const y of [.017,.086,.145]){
            const target=V(x,h+y,z)
            if(chart.sight(target,eye,.031)<target.distanceTo(eye)-.002){clear=false;break}
         }
         if(clear){
            room+=1.34-.046*(k-8)
            candidate=end
         }
      }
      if(room>score){score=room;heading=a;rest=candidate||spot}
   }
   return {chart,spot:rest,heading}
}
