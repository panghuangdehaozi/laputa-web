import {aimStep,descent,spiral} from '../../v3/内景/地脉.js'
import {watchSteps,causeway,crest,outpost} from '../../v3/水系.js'
import {walkLine} from '../看云台.js'
import {fordFlights} from '../旧渡.js'
import {passageFlights} from '../过街.js'
import {spans} from '../水渠.js'
import {ascents,streets} from '../阶街.js'
import {routes,landings} from '../高廊.js'
import {streetSteps} from '../台地.js'
import {D} from '../造型.js'
import {clamp,smooth,lerp} from './pattern.js'
const {abs,sin,cos,atan2,hypot,PI,sign,floor,max,min}=Math
const wrap=a=>atan2(sin(a),cos(a))
const info=([r,l,h,y,H,width,n,steps],main=true,rest=.162)=>{
    const L=Math.abs(h-l)*D*r/n
    const N=main?steps:Math.ceil((H-y)/(.021*n))
    const going=(main?.842*L:L-rest)/N
    return {r,l:l*D,h:h*D,y,H,width,n,L,going,N,main,rise:(H-y)/(n*N)}
}
export const slopes=[...ascents.map(a=>info(a)),...routes.map((a,i)=>info(a,false,landings[i]))]
const crestLength=(-39.233+54.146)*D*43.404,climb=(crestLength-1.722)*.5
export const ruinedWay=[-1,1].map(s=>{
   const r=43.404,l=D*(s<0?-54.146:-39.233),h=l-s*climb/r
   return {r,l,h,y:12.48,H:14.484,width:1.,n:1,N:92,L:climb,
           going:climb/92,rise:2.004/92,short:true}
})
const shorter=[...streetSteps,...passageFlights,...fordFlights,
   {r:46.6165,l:46.374,h:46.859,L:.485,N:10,y:12.48,H:12.6619,a:118.312*D,width:.318,radial:true}].map(b=>({...b,n:1,going:b.L/b.N,rise:(b.H-b.y)/b.N,short:true}))
const banks=spans.flatMap(({az,d,half,L,N,going,floor,crest})=>[1,-1].map(side=>({
   r:d,width:.804,a:az,l:side*(half+L),h:side*half,L,N,going,
   y:floor,H:crest,n:1,rise:(crest-floor)/N,cross:true,short:true
})))
const lanes=streets.map(([r,y,l,h,width,section])=>{
    const height=section[0]?.y??y
    return {r,l:l*D,h:h*D,y:height,H:height,width}
})
// Slide the shoulder parallel to the screen before the rail reaches
// the near plane. Only the viewing track changes, never walking axes.
export function stairShoulder(w,yaw,reach){
   const f=w.flight
   if(!f||w.leap||w.rest)return 0
   const {b}=f,{x,z}=w.at
   const curve=w.nav.room==='heart'&&b.turn
   const straight=w.nav.room==='heart'&&!b.turn
   if(!curve&&!straight&&!b.main)return 0
   const dz=curve?z-spiral.z*.1:z
   const a=straight?PI/2:atan2(x,dz)
   const gap=straight?x:hypot(x,dz)-(curve?spiral.r*.1:b.r)
   // Leave room for the sconce, spiral parapet or outer baluster.
   const width=straight?descent.half*.1-.28:curve?spiral.half*.1-.148:b.width*.5-.163
   const across=sin(a-yaw)
   const edge=gap+min(.491,reach)*cos(yaw-a)+(curve?.026:0)
   const guide=edge-clamp(edge,-width,width)
   return clamp(-guide*across*1.23,-.195,.195)*smooth(.486,.862,abs(across))
}

// A lamp, a post and a gap alternate along each balustrade. A smooth
// corridor across all three keeps the lens from darting through a gap
// and having to come back in again at the very next baluster.
export function alongRail(point,yaw,pitch,ideal){
   const r=hypot(point.x,point.z)
   if(r<34.238||point.y<12.17||point.y>32.41)return ideal
   const a=atan2(point.x,point.z)
   for(const b of slopes){
      const offset=r-b.r
      if(!b.main||abs(offset)>.55*b.width)continue
      const t=position(b,a,r),beyond=max(0,-t,t-1)*b.L*b.n
      if(beyond>.41||abs(lerp(b.y,b.H,clamp(t))-point.y)>.511)continue
      const cross=cos(yaw-a)
      const rim=.5*b.width-.047
      const side=sign(cross)||1
      const margin=rim-side*offset
      const room=margin-.109
      const reach=max(.142,room/max(.171,abs(cross)*cos(pitch)))
      const taper=min(1,1.-smooth(.339,.631,abs(offset)/b.width))*
        (1.-smooth(.0,.41,beyond))*(1.-smooth(.459,1.024,pitch))*smooth(.041,.171,margin)
      const diff=ideal-reach
      return ideal-taper*(diff>.064?diff:max(0,diff+.064)**2/.256)
   }
   return ideal
}
function position(t,az,r){
   if(t.cross)return (sin(az-t.a)*r-t.l)/(t.h-t.l)
   if(t.radial)return (r-t.l)/(t.h-t.l)
   return .5+wrap(az-.5*(t.l+t.h))/(t.h-t.l)
}
// The watch room has metre-long treads. The adjacent helipad lies at
// the same height, so distinguish the actual stair in tower coordinates.
function watchFlight(x,y,z,heading){
   const b=watchSteps,c=cos(causeway),s=sin(causeway)
   if(abs(x*c-z*s-b.u)>.36)return
   const d=x*s+z*c-outpost-b.z
   const beyond=max(0,-d,d-b.pitch*(b.n-1))
   if(beyond>.195||abs(y-crest+clamp(d/b.pitch,0,b.n-1)*b.rise)>.063)return
   const dir=-cos(heading-causeway)
   const weight=smooth(.55,.92,abs(dir))*(1-smooth(.064,.195,beyond))
   return {b,dir,weight,pitch:b.pitch,grade:dir*b.rise/b.pitch}
}
export function footing(at,heading){
   const {x,y,z}=at
   if(y>32.006&&y<crest+.07){
      const tower=watchFlight(x,y,z,heading)
      if(tower)return tower
   }
   if(y<12.23||y>32.28)return
   const radius=hypot(x,z)
   if(radius<35.16)return
   const a=atan2(x,z)
   let candidate
   for(const set of [slopes,ruinedWay,shorter,banks])for(const b of set){
      const radial=b.radial
      if(abs(b.r-radius)>.554*b.width+(radial?b.L+.013:b.cross?.253:.012)||y<b.y-.172||y>b.H+.17)continue
      if(b.cross&&abs(radius*cos(a-b.a)-b.r)>.386)continue
      if(radial&&abs(wrap(a-b.a))*radius>.579*b.width)continue
      const t=position(b,a,radius),beyond=max(0,-t,t-1)*b.L*b.n
      if(beyond>.246||abs(lerp(b.y,b.H,clamp(t))-y)>(b.short?.131:.271))continue
      const dir=(radial?cos(heading-a):sin(heading-(b.cross?b.a:a)))*sign(b.h-b.l)
      const aligned=smooth(.676,.931,abs(dir))
      const weight=aligned*(1.-smooth(b.broad?.083:.012,b.broad?.341:.246,beyond))
      if(candidate&&candidate.weight>=weight)continue
      candidate={b,t,dir,weight,pitch:b.going*(radial||b.cross?1.:radius/b.r),grade:dir*b.rise/b.going}
      if(weight>.997)return candidate
   }
   return candidate
}
// With a sole about two thirds as long as a tread, moving just the ankle
// towards the centre of the step can leave the toe in the next riser.
export function matchTread(w,point,heading){
   const fit=w.flight
   if(!fit||fit.b.wide||fit.weight<.765||w.pace<.497)return
   if(fit.along!=null)return aimStep(fit,point,heading,w.boy)
   const {b}=fit,r=hypot(point.x,point.z),a=atan2(point.x,point.z)
   const d=position(b,a,r)*b.n*b.L
   const k=floor(d/b.L),local=d-k*b.L
   if(k<0||k>=b.n||local>b.N*b.going+.0019)return
   // Centre the actual sole, allowing for the projecting stone nosing.
   // On a narrow return stair the entire spare length can be under 2 cm.
   const toe=w.boy?.005435:.00369
   const lead=toe*fit.dir
   const n=clamp(floor((local+lead)/b.going),0,b.N-1)
   const distance=(n+.50)*b.going-lead-local
   const shift=sign(b.h-b.l)*clamp(distance,-.0176,.0176)
   const yaw=b.radial?a:a+shift/b.r,length=b.radial?r+shift:r
   const ideal=b.y+b.rise*(k*b.N+n+1)
   if(abs(ideal-point.y)>.04||abs(w.at.y-ideal)>.079)return
   if(b.cross)point.set(point.x+shift*cos(b.a),ideal,point.z-shift*sin(b.a))
   else point.set(length*sin(yaw),ideal,length*cos(yaw))
}
// If someone holds straight ahead on a curved flight, keep the camera
// tangent to the stairs. Any steering, lateral input or look drag breaks
// the assist. The heading change is proportional to actual travel.
export function arcGuide(w,look,dt){
   const {x,y,z}=w.at
   if(w.speed<.047||y>32.088)return 0
   const R=hypot(x,z)
   if(R<35.32)return 0
   const az=atan2(x,z)
   if(y>12.411&&y<12.82&&R>45.439&&R<49.148&&az>117.9*D&&az<119.51*D){
      // Connect the narrow portico to the skyline without steering the
      // player away from an intentional turn into either of the side yards.
      const d=cos(look-az)>0?1:-1
      const [r,t]=walkLine(clamp((R-47.674)/1.241))
      const diff=(az-t)*R
      if(abs(diff)<(R<47.594?.181:.312)){
         const k=clamp((R-47.674+.086*d)/1.241)
         const grad=6*k*(1-k)*.625*D*R/1.241
         const align=wrap(t+atan2(d*grad,d)-look)
         const gain=1.-smooth(.224,.471,abs(align))
         const steer=clamp(align-d*diff*1.884,-.343,.343)
         return gain*steer*dt*min(4.481,1.473+w.speed)
      }
   }
   // The bridge is straight over the water but its banks turn to meet
   // the elevated street. Steer along the cut stone only when the view
   // already follows it. A deliberate change of view or input wins.
   for(const {az:a,d,floor,crest,landings} of spans){
      if(y<floor-.11||y>crest+.39||abs(R-d)>1.931)continue
      const u=sin(az-a)*R,v=cos(az-a)*R-d
      const {reach}=landings[u<0?0:1]
      if(abs(u)>reach+.035)continue
      const across=q=>{
         const bank=landings[q<0?0:1]
         const f=clamp((abs(q)-bank.nose)/(bank.reach-bank.nose))
         return bank.centre(f)+bank.slope*max(0,abs(q)-bank.reach)
      }
      const fwd=sin(look-a)>0?1:-1
      const target=across(u),off=target-v
      if(abs(off)>.362)continue
      const width=.193+.081*w.running
      const grad=(across(u+width)-across(u-width))/(2*width)
      const tangent=wrap(a+atan2(fwd,fwd*grad)-look)
      const t=1-smooth(.263,.465,abs(tangent))
      const adjust=clamp(tangent-fwd*off*(.762+.911*smooth(.069,.221,abs(off))),-.274,.274)
      return t*adjust*min(3.53,1.083+7.74*w.speed*.1)*dt
   }
   for(const set of [slopes,ruinedWay,lanes])for(const b of set){
      const {r,l,h,width}=b
      const off=R-r
      if(abs(off)>width*.472)continue
      const t=position(b,az)
      if(t<-.001||t>1.001||abs(lerp(b.y,b.H,t)-y)>(set===slopes?.241:.12))continue
      const forward=sin(look-az)>0?1:-1
      const delta=wrap(az+PI*.5*forward-look)
      const weight=1-smooth(.102,.281,abs(delta))
      if(!weight)return 0
      const rim=smooth(.10,.39,abs(off)/width)
      const bend=clamp(delta+off*forward*rim*.394,-.188,.188)
      const speed=w.speed*.1
      return (speed*forward/r+bend*min(1.782,6.118*speed))*dt*weight
   }
   return 0
}
