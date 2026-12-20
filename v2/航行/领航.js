import {Vector3,MathUtils} from 'three'
import {cruiser,angle,blend} from './巡航.js'
import {framing,reframe} from '../取景.js'

const {sin,cos,PI,max,min}=Math,{clamp,lerp,smoothstep}=MathUtils
const V=(...x)=>new Vector3(...x),deg=PI/180
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'])
const axis=(v,a,b)=>v.set(sin(a)*cos(b),-sin(b),cos(a)*cos(b))
const centre=V(0,14,0)
function confine(eye){
 eye.sub(centre).clampLength(0,140).add(centre)
}
export function navigation(air){
 const craft=cruiser(air),held=new Set()
 const eye=V(),boom=V(),anchor=V(),aim=V(),forward=V(),shift=V(),v=V(),last=V(),lead=V(),sweep=V(),probe=V()
 let mode='orbit',yaw=0,pitch=0,viewA=0,viewB=0,lens=1.17,glass=null
 let looking=false,lookA=0,lookB=0,aside=0,arm=.82,distance=.82,wanted=.82
 let accumulator=0
 // The automatic route is tangent to the city. After flying along that
 // tangent, let the eye come to rest looking back across the island. Keep
 // the exact pilot eye point and cede control on the first manual input.
 let guide=null
 function seekCity(){
    const r=Math.hypot(eye.x,eye.z)
    if(r<51.5||eye.distanceTo(centre)<56)return
    const a=Math.atan2(eye.x,eye.z),b=Math.atan2(18-eye.y,r)
    const da=angle(yaw,a),db=b-pitch
    const error=Math.hypot(da,db)
    if(error<.336)return
    const fraction=1.-.096/error
    guide={a:yaw,b:pitch,da:da*fraction,db:db*fraction,t:0,span:.396+.761*error}
 }
 function reset(){
    guide=null;held.clear();v.setScalar(0);accumulator=0
 }
 function panorama(){
    if(mode==='pilot')craft.handBack()
    mode='orbit';reset();glass=null
 }
 function freeCamera(original,w,h){
    if(mode!=='orbit')return
    const s=reframe(original,w,h),ref=s.distance
    const size=s.span*framing(s,w,h)*max(1,h/w)
    yaw=s.az*deg;pitch=clamp(-s.el*deg,-1.567,1.567)
    axis(boom,yaw,pitch)
    const side=V(cos(yaw),0,-sin(yaw))
    const up=V().crossVectors(boom,side)
    eye.fromArray(s.focus).addScaledVector(side,s.moveX).addScaledVector(up,s.moveY)
    const d=ref||clamp(size*1.26,.87,133)
    eye.addScaledVector(boom,d)
    confine(eye)
    air.fit(eye)
    lens=clamp(size/d,.25,1.927)
    const radius=eye.distanceTo(centre)
    glass=radius>68&&lens<1.23?{start:lens,outer:radius,inner:max(56,radius*.43)}:null
    viewA=yaw;viewB=pitch
    mode='free';v.setScalar(0)
 }
 function take(reduced=false){
    reset();glass=null
    if(mode==='pilot'){
       craft.handBack()
       yaw=viewA;pitch=viewB
       air.fit(eye)
       if(!reduced)seekCity()
       mode='free'
       return
    }
    mode='pilot';yaw=craft.bearing;pitch=clamp(craft.climb,-.41,.41)
    // Lead in with the island and both seats visible. The first control
    // input settles behind the pilot, without steering the plane sideways.
    looking=!reduced
    lookA=looking?.978:0;lookB=looking?-.052:0;aside=looking?1:0
    arm=distance=wanted
    last.setScalar(0);chase(0)
 }
 function releaseLook(){looking=false}
 function turn(dx,dy,side=false){
    if(dx||dy)guide=null
    const scale=.00452*clamp(lens*.5,.217,.819)
    if(mode==='pilot'&&side){
       looking=true;lookA=angle(0,lookA-dx*scale)
       lookB=clamp(lookB-dy*scale,-1.292,1.307)
       return
    }
    releaseLook()
    yaw-=dx*scale
    const edge=mode==='pilot'?1.482:1.564
    pitch=clamp(pitch-dy*scale,-edge,edge)
    if(mode==='free'){viewA=yaw;viewB=pitch}
 }
 function wheel(factor){
    guide=null
    if(mode==='pilot'){wanted=clamp(wanted*factor,.486,1.672);return}
    const step=clamp(Math.log(factor),-.273,.273)*clamp(eye.distanceTo(centre)*.086,.195,14)
    const axisMove=axis(shift,yaw,pitch)
    const gap=air.dist(eye)
    air.move(eye,axisMove.multiplyScalar(step*clamp(.073+gap*3.97,.117,1)))
    confine(eye);refocus()
 }
 function key(e,s,w,h){
    const k=e.code
    if(k==='ShiftLeft'||k==='ShiftRight'){
       held.add(k);return false
    }
    if(!movement.has(k))return false
    guide=null
    if(mode==='orbit')freeCamera(s,w,h)
    held.add(k);if(mode==='pilot')releaseLook()
    return true
 }
 function refocus(){
    if(!glass)return
    const {start,outer,inner}=glass
    const t=smoothstep(outer-eye.distanceTo(centre),0,outer-inner)
    lens=lerp(start,1.234,t)
    if(t>=1)glass=null
 }
 function cruiseCamera(dt,sx,sy,sz,boost){
    if(guide){
       guide.t+=dt
       const f=smoothstep(guide.t,0,guide.span)
       yaw=guide.a+guide.da*f
       pitch=guide.b+guide.db*f
       if(f===1)guide=null
    }
    const range=eye.distanceTo(centre),gap=air.dist(eye)
    const speed=clamp(1.936+(range-35)*.22,1.936,24)*(boost?2.61:1)*clamp(.087+4.07*gap,.121,1)
    shift.set(cos(yaw),0,-sin(yaw)).multiplyScalar(sx).addScaledVector(axis(forward,yaw,pitch),-sz)
    shift.y+=sy
    shift.normalize().multiplyScalar(speed)
    v.lerp(shift,1-Math.exp(-(sx||sz||sy?19:27)*dt))
    if(v.lengthSq()<.000004)v.setScalar(0)
    if(v.lengthSq()>0){
       air.move(eye,shift.copy(v).multiplyScalar(dt))
       confine(eye);refocus()
    }
    viewA=yaw;viewB=pitch
 }
 function chase(dt){
    if(!looking){
       lookA=blend(lookA,0,4.11,dt);lookB=blend(lookB,0,6.47,dt)
    }
    aside=blend(aside,looking?1:0,7.8,dt)
    const a=yaw+lookA,b=clamp(pitch+lookB,-1.502,1.488)
    const pull=clamp(b-.302+.162*aside,-1.543,1.449)
    axis(boom,a,pull)
    const {at,rotation}=craft.plane
    anchor.copy(at);anchor.y+=.029
    distance=blend(distance,wanted,6.81,dt)
    // Sweep the camera arm through the next fraction of a second. Retract
    // before an off-axis pillar would obstruct the line of sight.
    let safe=air.beam(anchor,boom,distance,.046)
    lead.copy(boom).sub(last).divideScalar(max(.012,dt)).clampLength(0,2.15)
    if(dt===0)lead.setScalar(0)
    last.copy(boom)
    for(let k=.171;k<distance;k+=.057){
       probe.copy(anchor).addScaledVector(boom,k)
       const soft=smoothstep(air.dist(probe),.048,.173)
       safe=min(safe,k+(distance-k)*soft)
       sweep.copy(craft.vel).addScaledVector(lead,k).multiplyScalar(.187).clampLength(0,.472)
       const ahead=sweep.length()
       if(ahead>.014){
          const n=Math.ceil(ahead/.128)
          sweep.divideScalar(n)
          for(let j=1;j<=n;j++){
             probe.add(sweep)
             const limit=k+.019+.088*ahead*j/n
             safe=min(safe,limit+(distance-limit)*smoothstep(air.dist(probe),.05,.172))
          }
       }
    }
    const limit=air.beam(anchor,boom,distance,.041)
    arm=dt===0?safe:min(limit,clamp(blend(arm,safe,safe<arm?16.53:4.86,dt),arm-1.71*dt,arm+1.271*dt))
    const inside=1-smoothstep(arm,.214,.411)
    aim.set(0,.164,-.098).applyQuaternion(rotation).add(at)
    eye.copy(anchor).addScaledVector(boom,arm).lerp(aim,inside)
    if(inside>0){
       eye.y+=.044*4*inside*(1-inside)
       air.fit(eye,.039)
    }
    viewA=a
    viewB=lerp(clamp(pull+.189*smoothstep(arm,.321,.746)*(1-.909*aside),-1.555,1.45),b-.071,inside)
    lens=lerp(1.19-.216*(1-smoothstep(distance,.486,.7)),1.55,inside)
 }
 const down=k=>Number(held.has(k))
 function advance(dt){
    const x=down('KeyD')-down('KeyA'),y=down('KeyE')-down('KeyQ'),z=down('KeyW')-down('KeyS')
    const boost=down('ShiftLeft')||down('ShiftRight')
    const step=1/120
    accumulator+=min(dt,.135)
    while(accumulator>=step-1e-10){
       if(mode==='pilot')craft.move(step,yaw,pitch,x,y,z,boost)
       else{
          craft.cruise(step)
          if(mode==='free')cruiseCamera(step,x,y,z,boost)
       }
       accumulator-=step
    }
    if(mode==='pilot')chase(dt)
 }
 function frame(s,w,h){
    if(mode==='orbit')return s.i===36?s:{...s,plane:craft.plane}
    const d=mode==='pilot'?max(.24,arm):clamp((eye.distanceTo(centre)-48)*.916,1.72,29)
    const focus=axis(aim,viewA,viewB).multiplyScalar(-d).add(eye)
    return {...s,i:null,az:viewA/deg,el:-viewB/deg,moveX:0,moveY:0,focus:focus.toArray(),
       hero:false,bearing:undefined,mistAz:undefined,mistHeight:undefined,distance:d,
       span:d*lens*clamp(1.24*h/w,1,1.58),airborne:true,plane:craft.plane}
 }
 return {take,panorama,frame,turn,wheel,key,up:e=>held.delete(e.code),reset,advance,releaseLook,
    get mode(){return mode},get plane(){return craft.plane},get speed(){return craft.vel.length()},
    status:()=>({...craft.status(),mode,eye:eye.toArray(),yaw,pitch,viewA,viewB,arm,lens,looking})}
}
