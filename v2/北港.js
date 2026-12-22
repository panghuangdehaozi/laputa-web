import {Vector3} from 'three'
import {berth} from './下城.js'

// Use simulation seconds, never a wall clock or render count. A photograph,
// an open map and a background tab must not start or skip an arrival.
const {abs,min,max}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(6*t-15))
const ascent=11.8,extend=3.2,ready=ascent+extend
const near=p=>p&&p.y<10.5&&p.y> -55&&p.z< -16&&p.z> -94&&abs(p.x)<54
const reaches=(p,height)=>p&&abs(p.x)<15.93&&abs(p.z-berth.cz)<4.52&&
   p.y-height> -4.22&&p.y-height<4.86
const crossing=p=>p&&abs(p.x-6.53*Math.round(p.x/6.53))<.75&&abs(p.x)<7.3&&
   p.z<berth.zInner-.004&&p.z> -35.37&&abs(p.y-berth.floor)<.384

export function arrival(port,reduced=false){
 const hull=[],links=[],propellers=[]
 for(const m of port.children){
   const rotor=m.userData.rotor
   if(rotor)propellers.push({mesh:m,hub:new Vector3().fromArray(rotor.centre),...rotor})
   else if(m.userData.source==='ship')hull.push(m)
   if(m.userData.source==='gangways')links.push(m)
 }
 const state={elapsed:reduced?ready+120:0,started:reduced,dy:0,dz:0,traffic:0,advance,conceals,
    watching:false,view,wideUntil:8.66}
 port.arrival=state
 // A cylinder wholly inside the closed hull (see sections in 尺度.js).
 // Its shadow from a perspective eye is convex. Skip the entire passenger
 // batch only if all eight corners of its box are behind that cylinder.
 function conceals(eye,box){
   const y=eye.y-state.dy,z=eye.z-berth.cz
   if(z>=-3.5)return false
   for(let i=0;i<4;i++){
      const dy=(i&1?box.min.y:box.max.y)-eye.y
      const dz=(i&2?box.min.z:box.max.z)-eye.z
      const t=-(y*dy+z*dz)/(dy*dy+dz*dz)
      if(t<=0||t>=1||(y+t*dy)**2+(z+t*dz)**2>2.36**2)return false
      const x=(1-t)*eye.x
      if(x+t*box.min.x< -9||x+t*box.max.x>9)return false
   }
   return true
 }
 function pose(){
   const t=state.elapsed
   state.dy=-16*(1-ease(t/ascent))
   state.dz=-1.995*(1-ease((t-ascent)/extend))
   for(const mesh of hull)mesh.position.y=state.dy
   // Integral of a smooth braking curve. Whole turns leave the blades in
   // their surveyed positions when the ship comes to rest.
   const u=min(1,t/ascent),spin=2*u-u**4*(5-u*(6-2*u))
   for(const {mesh,hub,axis,turns} of propellers){
      mesh.rotation[axis]=u===1?0:turns*spin*Math.PI*2
      mesh.position.copy(hub).applyQuaternion(mesh.quaternion).negate().add(hub)
      mesh.position.y+=state.dy
   }
   for(const mesh of links){
      mesh.position.set(0,state.dy,state.dz)
      mesh.visible=t>ascent
   }
 }
 // Reframe the approach from the film in the actual 3D scene, on the
 // first map trip only. Leave natural arrivals by air or foot untouched.
 function view(width,height){
   const t=min(1,state.elapsed/state.wideUntil)
   const arc=t*(.6+t*(1.2-.8*t))
   const aspect=width/height,portrait=max(0,min(1,(1.32-aspect)/.861))
   const distance=43-6*arc+13*portrait
   const span=(47-4.8*arc)/aspect/(1+.157*portrait*portrait*(3-2*portrait))
   return {az:210-25*arc,el:-16-30*arc,focus:[0,state.dy*.8+1.24,-37.8],
      span,distance,moveX:0,moveY:0}
 }
 function advance(dt,watcher,walker=null,plane=null){
   if(!(dt>0&&Number.isFinite(dt)))return
   if(!state.started){
      if(!near(watcher)&&!near(walker?.at)&&!near(plane))return
      state.started=true
   }
   // Give a glider, a free camera or a passing aircraft right of way
   // inside the lift. A visitor standing on the hull rides up with it.
   const p=walker?.at,old=state.dy
   let aboard=false
   if(state.elapsed<ascent){
      if(reaches(plane,old)||!walker&&reaches(watcher,old))return
      if(reaches(p,old)){
         if(walker.leap||!walker.nav?.berth)return
         const deck=walker.nav.probe(p.x,p.z,p.y,.025,.045)
         aboard=Number.isFinite(deck)&&walker.nav.surface()?.startsWith('ship')
         if(!aboard)return
      }
   }else if(state.elapsed<ready&&(crossing(plane)||crossing(p)||!walker&&crossing(watcher)))return
   const moving=state.elapsed<ready
   state.elapsed+=dt
   if(moving)pose()
   // Integrate the first second of foot traffic even after the ship stops.
   const age=max(0,state.elapsed-ready)
   state.traffic=age<1?age*age*.5:age-.5
   if(aboard){
      const dy=state.dy-old
      p.y+=dy
      walker.level+=dy
   }
 }
 pose()
 if(reduced)state.traffic=state.elapsed-ready-.5
 return state
}
