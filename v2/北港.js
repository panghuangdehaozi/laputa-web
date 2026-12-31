import {Vector3} from 'three'
import {berth,boardingLane} from './下城.js'
import {transport} from './旅人/云渡.js'

// Use simulation seconds, never a wall clock or render count. A photograph,
// an open map and a background tab must not start or skip an arrival.
const {abs,min,max}=Math
const ease=t=>t<=0?0:t>=1?1:t*t*t*(10+t*(6*t-15))
const ascent=11.8,extend=3.2,ready=ascent+extend
const near=p=>p&&p.y<10.5&&p.y> -55&&p.z< -16&&p.z> -94&&abs(p.x)<54
const reaches=(p,height)=>p&&abs(p.x)<15.93&&abs(p.z-berth.cz)<4.52&&
   p.y-height> -4.22&&p.y-height<4.86
const crossing=p=>p&&boardingLane(p.x,p.z)!=null&&abs(p.y-berth.floor)<.384
function inWay(w){
   if(!crossing(w?.at))return false
   if(w.leap?.stage==='air'||!w.nav?.berth)return true
   // The extending deck grows towards shore under these feet. Only a
   // person in the gap, alongside or underneath it needs right of way.
   const {x,y,z}=w.at
   return !Number.isFinite(w.nav.probe(x,z,y,.025,.045))||!(w.nav.onHull()||w.nav.surface()?.startsWith('gangways_'))
}

export function arrival(port,reduced=false){
 const hull=[],links=[],propellers=[]
 for(const m of port.children){
   const rotor=m.userData.rotor
   if(rotor)propellers.push({mesh:m,hub:new Vector3().fromArray(rotor.centre),...rotor})
   else if(m.userData.source==='ship')hull.push(m)
   if(m.userData.source==='gangways')links.push(m)
 }
 const state={elapsed:reduced?ready+120:0,started:reduced,dy:0,dz:0,traffic:0,advance,conceals,present,
    watching:false,view,wideUntil:8.66,
    deck:{y:0,z:0},bridge:{y:0,z:0,visible:false}}
 port.arrival=state
 // A cylinder wholly inside the closed hull (see sections in 尺度.js).
 // Its shadow from a perspective eye is convex. Skip the entire passenger
 // batch only if all eight corners of its box are behind that cylinder.
 function conceals(eye,box,dy=state.dy){
   const y=eye.y-dy,z=eye.z-berth.cz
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
 // Render a sampled arrival without advancing the player's port, moving
 // their collision deck or marking their first visit as seen. Reapply the
 // live pose on the first ordinary draw, even when the ship was at rest.
 const staged={elapsed:-1,watching:false}
 function present(at){
   if(Number.isFinite(at)){
      if(staged.elapsed!==at){
         const previous=staged.elapsed
         staged.elapsed=at
         if(previous<ready||at<ready)pose(staged)
         staged.traffic=footTraffic(at)
      }
      return staged
   }
   if(staged.elapsed>=0){pose(state);staged.elapsed=-1}
   return state
 }
 function footTraffic(t){
   const age=max(0,t-ready)
   return age<1?age*age*.5:age-.5
 }
 // A visitor arriving before the ship docks can stand on a blade.
 // Coast to the next matching blade, then keep the propellers parked
 // through the lift. A staged photograph has its own untouched clock.
 let brake=null
 function rotors(sample){
   const stop=sample===state&&brake
   const u=min(1,(stop?stop.start:sample.elapsed)/ascent)
   const spin=2*u-u**4*(5-u*(6-2*u))
   for(const {mesh,hub,axis,turns} of propellers){
      let angle=turns*spin
      if(stop){
         const blades=axis==='y'?8:4
         const next=Math.sign(turns)*Math.ceil(abs(angle)*blades)/blades
         angle+=(next-angle)*stop.t*(2-stop.t)
      }
      mesh.rotation[axis]=u===1||stop&&stop.t===1?0:angle*Math.PI*2
      mesh.position.copy(hub).applyQuaternion(mesh.quaternion).negate().add(hub)
      mesh.position.y+=sample.dy
   }
 }
 function pose(sample=state){
   const t=sample.elapsed
   sample.dy=-16*(1-ease(t/ascent))
   // The connection notice needs one transition from negative to zero.
   // Evaluate the same quintic from the nearer end. Subtracting ease(u)
   // from one near the stop can round through zero before the last tick.
   const remaining=ready-t
   sample.dz=t>=ready?0:-1.995*(remaining<extend*.5?ease(remaining/extend):1-ease((t-ascent)/extend))
   if(sample===state){
      state.deck.y=state.bridge.y=sample.dy
      state.bridge.z=sample.dz
      state.bridge.visible=t>ascent
   }
   for(const mesh of hull)mesh.position.y=sample.dy
   rotors(sample)
   for(const mesh of links){
      mesh.position.set(0,sample.dy,sample.dz)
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
 function aboard(w){
   if(w.leap||!w.nav?.berth)return false
   const {x,y,z}=w.at
   const deck=w.nav.probe(x,z,y,.025,.045)
   return Number.isFinite(deck)&&w.nav.onHull()
 }
 function advance(dt,watcher,walker=null,plane=null,companion=null){
   if(!(dt>0&&Number.isFinite(dt)))return
   if(!state.started){
      if(!near(watcher)&&!near(walker?.at)&&!near(plane))return
      state.started=true
   }
   // Give a glider, a free camera or a passing aircraft right of way
   // inside the lift. A visitor standing on the hull rides up with it.
   const p=walker?.at,q=companion?.at,old=state.dy
   let carry=false,pair=false
   if(state.elapsed<ascent){
      const planeNear=reaches(plane,old)
      carry=reaches(p,old)
      pair=reaches(q,old)
      const hold=planeNear||!walker&&reaches(watcher,old)||carry&&!aboard(walker)||pair&&!aboard(companion)
      if(brake&&state.elapsed<brake.start)brake=null
      if(!brake&&(planeNear||carry||pair))brake={start:state.elapsed,t:0}
      if(brake&&brake.t<1){
         brake.t=carry&&!walker.leap||pair&&!companion.leap?1:min(1,brake.t+dt/.38)
         if(hold)rotors(state)
      }
      if(hold)return
   }else if(state.elapsed<ready&&(crossing(plane)||inWay(walker)||inWay(companion)||!walker&&crossing(watcher)))return
   const moving=state.elapsed<ready
   state.elapsed+=dt
   if(moving)pose()
   // Integrate the first second of foot traffic even after the ship stops.
   state.traffic=footTraffic(state.elapsed)
   // Each rider's contact anchors belong to the moving deck. A passenger
   // still on the quay must not be lifted by the other boarding.
   if(carry)transport(walker,state.dy-old)
   if(pair)transport(companion,state.dy-old)
 }
 pose()
 if(reduced)state.traffic=state.elapsed-ready-.5
 return state
}
