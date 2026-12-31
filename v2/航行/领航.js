import {Vector3,MathUtils} from 'three'
import {cruiser,angle,blend,boardingLane} from './巡航.js'
import {approachGrove,inPortal,groundM,unitM} from '../../v3/中轴.js'
import {threshold} from '../../v3/内景/门径.js'
import {occupiesPad} from '../停机坪.js'
import {boardPose} from './登机.js'
import {framing,reframe} from '../取景.js'

const {sin,cos,PI,max,min}=Math,{clamp,lerp,smoothstep}=MathUtils
const V=(...x)=>new Vector3(...x),deg=PI/180
const movement=new Set(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE'])
const axis=(v,a,b)=>v.set(sin(a)*cos(b),-sin(b),cos(a)*cos(b))
const centre=V(0,14,0)
function confine(eye){
 eye.sub(centre).clampLength(0,140).add(centre)
}
export function navigation(outside,rooms){
 const touring=cruiser(outside),held=new Set()
 let air=outside,craft=touring,cabin
 function release(){
    if(craft===touring)craft.handBack()
    craft=touring;air=outside;cabin=null
    touring.setAir(outside)
 }
 function transit(){
    if(!rooms)return
    const at=craft.plane.at
    if(!cabin?.nav.room){
       if(approachGrove(at))rooms.approach?.('grove')
       if(at.y>.65&&at.y<2.89&&at.z< -21&&at.z> -36)rooms.approach?.('heart')
    }
    const room=threshold(at,cabin?.nav.room)
    if(!room)return
    cabin??={at}
    cabin.pickup=null
    cabin.nav=room==='dock'||room==='outside'?{}:rooms.get(room).nav
    air=cabin.nav.flight?.()??outside
    craft.setAir(air)
 }
 const eye=V(),boom=V(),anchor=V(),aim=V(),forward=V(),shift=V(),v=V(),last=V(),lead=V(),sweep=V(),probe=V()
 let mode='orbit',yaw=0,pitch=0,viewA=0,viewB=0,lens=1.17,glass=null
 let diving=false
 const freeDistance=()=>air.lens?air.lens.gap(air,eye,diving):air.dist(eye)
 function moveEye(delta){
    if(air.lens)diving=air.lens.travel(air,eye,delta,diving)
    else air.move(eye,delta)
 }
 let looking=false,lookA=0,lookB=0,aside=0,arm=.82,distance=.82,wanted=.82
 let accumulator=0,rush=0,flatten=0,corridor=0,quayView=0
 // The automatic route is tangent to the city. After flying along that
 // tangent, let the eye come to rest looking back across the island. Keep
 // the exact pilot eye point and cede control on the first manual input.
 let guide=null,launchView=null,recenter=null,entry=null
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
 function releaseToCruise(){
    diving=false
    if(mode==='pilot'){
       entry=craft.plane.board=null
       release()
    }
    launchView=recenter=null
    mode='orbit';rush=0;reset();glass=null
 }
 function cruiseOnly(dt){
    const step=1/120
    accumulator+=min(dt,.135)
    while(accumulator>=step-1e-10){
       craft.cruise(step)
       accumulator-=step
    }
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
 // Hand over the exact view the visitor chose on the submerged walk.
 // Compensate for the different portrait framing of the free camera.
 function enterStreet(sample,w,h){
    if(!sample||!air.lens?.accept(sample.pos))return false
    releaseToCruise()
    eye.copy(sample.pos)
    mode='free';diving=true
    viewA=yaw=sample.lens.x*deg
    viewB=pitch=-sample.lens.y*deg
    const crop=framing({traveller:true},w,h)/framing({airborne:true},w,h)
    lens=clamp(sample.lens.z,.51,1.6)*crop/clamp(1.24*h/w,1,1.58)
    return true
 }
 function take(reduced=false,boarding=false,previous=null,walker=null){
    diving=false
    entry=craft.plane.board=null
    launchView=recenter=null
    reset();glass=null;rush=0
    if(mode==='pilot'){
       release()
       yaw=viewA;pitch=viewB
       air.fit(eye)
       if(!reduced)seekCity()
       mode='free'
       return
    }
    // A map trip can beat an empty aircraft back to the tower.
    // Follow the walker unless the skids really occupy this berth.
    if(boarding&&walker?.at&&!occupiesPad(craft.plane))boarding=false
    const mount=boarding&&walker!=null&&!reduced&&(craft.plane.parked||!craft.plane.homebound)
    if(!boarding&&walker?.at){
       const field=walker.nav.flight?.()??outside
       const ship=cruiser(field,true)
       const d=previous?.getWorldDirection?.(boom)
       const start=d&&Math.hypot(d.x,d.z)>.02?Math.atan2(-d.x,-d.z):walker.heading+PI
       if(!ship.summon(walker,start))return false
       craft=ship;air=field
       // Keep a way back to the same flagstone while merely hovering
       // beside a balcony. Flying away or entering a portal releases it.
       const pickup=walker.leap?.stage==='air'||walker.ferry?.ride?null:walker.at.toArray()
       const queue=!!pickup&&boardingLane(walker)&&ship.plane.at.y-walker.at.y>.30
       cabin={at:ship.plane.at,nav:walker.nav,pickup,queue}
    }else craft.takeOver(boarding)
    if(mount){
       entry={boy:walker.boy,phase:5.833,rate:1}
       craft.plane.board=boardPose(entry.boy,entry.phase)
    }
    mode='pilot';yaw=craft.bearing;pitch=clamp(craft.climb,-.41,.41)
    // Lead in with the island and both seats visible. The first control
    // input settles behind the pilot, without steering the plane sideways.
    quayView=cabin?.queue&&!reduced?1:0
    looking=!reduced
    lookA=looking?.978:0;lookB=looking?-.052:0;aside=looking?1:0
    arm=distance=wanted
    // Start over the same shoulder as the approach on foot. The camera
    // can arc toward the tail as the wings open, without changing yaw.
    if(cabin){
       // Keep the heading in the last walking frame, not the broadside
       // reveal used for taking over an aircraft out at sea.
       lookA=lookB=aside=0;looking=false
       arm=distance=min(.554,wanted)
    }else if(mount){
       // The gate and boarding rail are on the left. Keep that shoulder
       // visible while the outer boot is still on the tread.
       lookA=entry.boy?1.347:1.222
       lookB=-.078
       arm=distance=.492
       launchView={a:lookA,b:lookB,d:arm,target:.461,t:0,span:1.28,start:lookA}
    }else if(boarding&&looking&&previous?.isPerspectiveCamera){
       const at=craft.plane.at,offset=boom.subVectors(previous.position,at)
       offset.y-=.029
       const flat=Math.hypot(offset.x,offset.z)
       if(flat>.13){
          lookA=angle(yaw,Math.atan2(offset.x,offset.z))
          lookB=.14-clamp(Math.atan2(offset.y,flat),.067,.568)
          arm=distance=clamp(offset.length(),.49,1.23)
          const target=clamp(lookA,-.723,.723)
          launchView={a:lookA,b:lookB,d:arm,target,t:0,span:Math.max(1.08,Math.abs(target-lookA)*.816)}
       }
    }
    last.setScalar(0);chase(0)
 }
 function releaseLook(){
    if(!looking||mode!=='pilot')return
    // Only the camera offset eases. Aircraft steering, thrust and pitch
    // respond on the first physics step. Carry the derivative of the
    // boarding arc through a key press, including when it is partway out.
    const q=launchView
    const u=q?clamp((q.t-.116)/q.span,0,1):0
    const slope=q?6*u*(1-u)/q.span:0
    const span=.286+.526*Math.hypot(lookA,.76*lookB)
    // A nudge before the boot clears the tread releases the look while
    // the boarding arc is still moving. At that point q.t is still zero.
    // Carry its measured angular velocity into the same Hermite return.
    recenter={a:lookA,b:lookB,d:distance,t:0,span,side:aside,
       va:q?.va??(q?(q.target-q.a)*slope:0),vb:q?.vb??(q?(-.052-q.b)*slope:0),vd:q?(wanted-q.d)*slope:0}
    looking=false;launchView=null
 }
 function turn(dx,dy,side=false){
    if(dx||dy)guide=null
    const scale=.00452*clamp(lens*.5,.217,.819)
    if(mode==='pilot'&&side){
       launchView=recenter=null;looking=true;lookA=angle(0,lookA-dx*scale)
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
    if(mode==='pilot'){
       launchView=null
       if(recenter)recenter.zoom=true
       wanted=clamp(wanted*factor,.486,1.672);return
    }
    const step=clamp(Math.log(factor),-.273,.273)*clamp(eye.distanceTo(centre)*.086,.195,14)
    const axisMove=axis(shift,yaw,pitch)
    const gap=freeDistance()
    moveEye(axisMove.multiplyScalar(step*clamp(.073+gap*3.97,.117,1)))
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
    held.add(k);if(mode==='pilot'&&(!entry||!launchView))releaseLook()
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
    const range=eye.distanceTo(centre),gap=freeDistance()
    const speed=(diving?1.167:clamp(1.936+(range-35)*.22,1.936,24))*(boost?2.61:1)*clamp(.087+4.07*gap,.121,1)
    shift.set(cos(yaw),0,-sin(yaw)).multiplyScalar(sx).addScaledVector(axis(forward,yaw,pitch),-sz)
    shift.y+=sy
    shift.normalize().multiplyScalar(speed)
    v.lerp(shift,1-Math.exp(-(sx||sz||sy?19:27)*dt))
    if(v.lengthSq()<.000004)v.setScalar(0)
    if(v.lengthSq()>0){
       moveEye(shift.copy(v).multiplyScalar(dt))
       confine(eye);refocus()
    }
    viewA=yaw;viewB=pitch
 }
 function chase(dt,boost=false){
    let takeoff=null
    if(launchView){
       const q=launchView
       if(!entry){q.t+=dt;q.va=q.vb=undefined}
       else if(q.start!=null){
          const across=1.-smoothstep(entry.phase,.478,4.296)
          q.a=lerp(q.start,entry.boy?1.714:1.473,across)
          q.b=-.078-.058*Math.sin(PI*across)
          if(dt>0){q.va=(q.a-lookA)/dt;q.vb=(q.b-lookB)/dt}
       }
       const f=smoothstep(q.t,.116,q.span+.116)
       lookA=lerp(q.a,q.target,f)
       lookB=lerp(q.b,-.052,f)
       takeoff=lerp(q.d,wanted,f)
       if(f===1)launchView=null
    }else if(recenter){
       const c=recenter
       c.t+=dt
       const u=min(1,c.t/c.span),k=1-smoothstep(u,0,1),h=c.span*u*(1-u)**2
       lookA=c.a*k+c.va*h
       lookB=c.b*k+c.vb*h
       const t=min(1,c.t/min(c.span,.653))
       aside=c.side*(1-smoothstep(t,0,1))
       if(!c.zoom){
          const span=min(c.span,.812),z=min(1,c.t/span)
          takeoff=lerp(c.d,wanted,smoothstep(z,0,1))+c.vd*span*z*(1-z)**2
       }
       if(u===1)recenter=null
    }
    if(!recenter)aside=blend(aside,looking?1:0,7.8,dt)
    // Look across both seats while hovering above the queue. Use the
    // normal boom sweep so piers still shorten the arm. A manual look
    // or the first thrust hands it back to the pilot without a yaw step.
    // A little further around the stern clears the bright cornice and
    // the lamps behind the two heads. Keep the return under 1 rad/s.
    if(looking||!cabin?.pickup||quayView<1)quayView=max(0,quayView-dt*1.05)
    const reveal=smoothstep(quayView,0,1)
    const a=yaw+lookA-.62*reveal,b=clamp(pitch+lookB,-1.502,1.488)
    let pull=clamp(b-.302+.162*aside,-1.543,1.449)
    const {at,rotation}=craft.plane
    // Lower the tail boom towards the gallery axis on a level pass.
    // Looking down steeply superimposed the near wing on the distant
    // patrol. Blend over the whole portal, before the room hand-off.
    let hall=0
    if(!looking&&Math.abs(b)<.42&&Math.abs(at.y*unitM-groundM-5)<4.9){
       const [u,d]=inPortal(at.x*unitM,at.z*unitM)
       hall=(1-smoothstep(Math.abs(u),3.52,6.4))*smoothstep(d,-22,3)*(1-smoothstep(d,45,72))*
          smoothstep(at.y*unitM-groundM,2.6,4.48)*(1-smoothstep(at.y*unitM-groundM,7.74,9.88))*
          (1-smoothstep(Math.abs(b),.096,.42))
    }
    // A level boom separates the waiting passengers from the skids
    // during the assisted rise. The first thrust releases pickup and
    // eases the view back through the same blend as a gallery exit.
    if(!looking&&cabin?.queue&&cabin.pickup){
       hall=max(hall,.92*(1-smoothstep(Math.abs(b),.096,.42)))
    }
    corridor=dt===0?hall:blend(corridor,hall,5.49,dt)
    pull=clamp(pull+.263*corridor-.024*reveal,-1.543,1.449)
    anchor.copy(at);anchor.y+=.029
    distance=takeoff??blend(distance,wanted,6.81,dt)
    // Under a low lintel the space behind the aircraft can still be
    // completely clear. Lower the boom into that space before cutting
    // through the two passengers. Never change the pilot's steering.
    let correction=0
    if(cabin&&!looking&&pull<-.06&&pull>-.67){
       const reach=min(distance,.618)
       let best=air.beam(anchor,axis(sweep,a,pull),reach,.075)
       if(best<reach-.011)for(let j=1;j<=5;j++){
          const x=-pull*j/5
          const room=air.beam(anchor,axis(sweep,a,pull+x),reach,.075)
          if(room>best+.031){best=room;correction=x}
          if(best>=reach-.011)break
       }
    }
    flatten=dt===0?correction:blend(flatten,correction,correction>flatten?16.7:6.4,dt)
    pull+=min(flatten,max(0,-pull))
    axis(boom,a,pull)
    // Sweep the camera arm through the next fraction of a second. Retract
    // before an off-axis pillar would obstruct the line of sight.
    let safe=air.beam(anchor,boom,distance,.046)
    lead.copy(boom).sub(last).divideScalar(max(.012,dt)).clampLength(0,2.15)
    if(dt===0)lead.setScalar(0)
    last.copy(boom)
    for(let k=.171;k<distance;k+=.057){
       probe.copy(anchor).addScaledVector(boom,k)
       const soft=smoothstep(air.dist(probe),.048,cabin?.111:.173)
       safe=min(safe,k+(distance-k)*soft)
       sweep.copy(craft.vel).addScaledVector(lead,k).multiplyScalar(.187).clampLength(0,.472)
       const ahead=sweep.length()
       if(ahead>.014){
          const n=Math.ceil(ahead/.128)
          sweep.divideScalar(n)
          for(let j=1;j<=n;j++){
             probe.add(sweep)
             const limit=k+.019+.088*ahead*j/n
             safe=min(safe,limit+(distance-limit)*smoothstep(air.dist(probe),.05,cabin?.116:.172))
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
    viewB=lerp(clamp(pull+(.189-.176*corridor)*smoothstep(arm,.321,.746)*(1-.909*aside)*(1.-smoothstep(flatten,.016,.29)),-1.555,1.45),b-.071,inside)
    // Keep the normal field of view when braking or close to a wall.
    rush=blend(rush,boost?smoothstep(craft.vel.length(),2.88,5.9):0,6.2,dt)
    if(rush<.0001)rush=0
    lens=lerp(1.19-.216*(1-smoothstep(distance,.486,.7)),1.55,inside)*(1+.10*rush)
 }
 const down=k=>Number(held.has(k))
 function advance(dt,stick=null){
    if(mode==='orbit')return cruiseOnly(dt)
    const x=down('KeyD')-down('KeyA')+(stick?.x||0)
    const y=down('KeyE')-down('KeyQ')+(stick?.climb||0)
    const z=down('KeyW')-down('KeyS')+(stick?.z||0)
    if(mode==='pilot'&&!entry&&(x||y||z)){
       if(cabin)cabin.pickup=null
       releaseLook()
    }
    const boost=down('ShiftLeft')||down('ShiftRight')||!!stick?.boost
    const step=1/120
    accumulator+=min(dt,.135)
    while(accumulator>=step-1e-10){
       if(entry){
          // The same boot/rail contacts are traversed if the player
          // asks to leave early. No input ever skips a planted foot.
          // Spend more time in the loaded steps and in the quarter
          // turn. Ease through these beats on a fixed physical clock.
          entry.rate=blend(entry.rate,x||y||z||boost?1.47:1,8,step)
          const u=entry.phase
          const plant=smoothstep(u,3.733,4.098)*(1-smoothstep(u,4.902,5.36))
          const sit=smoothstep(u,.784,1.405)*(1-smoothstep(u,3.146,3.781))
          const lever=smoothstep(u,2.472,2.782)*(1.-smoothstep(u,4.078,4.46))
          const gather=smoothstep(u,4.851,5.517)
          const rate=3.06-1.016*plant-.973*sit-.726*lever-.657*gather
          const phase=entry.phase-=step*entry.rate*rate
          // A brief nudge while the boot is on the tread asks for the
          // chase view once seated, without latching any thrust.
          if(x||y||z)entry.rear=true
          if(launchView&&phase<1.73&&entry.rear)releaseLook()
          if(phase<=(entry.boy?0:-.625))entry=craft.plane.board=null
          else craft.plane.board=boardPose(entry.boy,phase)
       }else if(mode==='pilot'){craft.move(step,yaw,pitch,x,y,z,boost);transit()}
       else{
          craft.cruise(step)
          if(mode==='free')cruiseCamera(step,x,y,z,boost)
       }
       // The walking clock is not running while a pilot has the helm.
       // Continue the gardener's single patrol rather than freezing it
       // in mid-step or advancing it twice at an exterior doorway.
       if(rooms?.ready?.('grove'))rooms.get('grove').guide.update(cabin,step,null,true)
       accumulator-=step
    }
    if(mode==='pilot')chase(dt,boost)
 }
 function frame(s,w,h){
    if(mode==='orbit')return (s.i===36||s.i===37)?s:{...s,plane:craft.plane}
    const d=mode==='pilot'?max(.24,arm):clamp((eye.distanceTo(centre)-48)*.916,1.72,29)
    const focus=axis(aim,viewA,viewB).multiplyScalar(-d).add(eye)
    return {...s,i:null,az:viewA/deg,el:-viewB/deg,moveX:0,moveY:0,focus:focus.toArray(),
       hero:false,bearing:undefined,mistAz:undefined,mistHeight:undefined,distance:d,
       span:d*lens*clamp(1.24*h/w,1,1.58),airborne:true,pilot:cabin,freeFlight:mode==='free',diving,rush,plane:craft.plane}
 }
 return {take,enterStreet,panorama:releaseToCruise,releaseToCruise,cruiseOnly,frame,turn,wheel,key,up:e=>held.delete(e.code),reset,advance,releaseLook,
    get mode(){return mode},get room(){return cabin?.nav.room},get diving(){return diving},get plane(){return craft.plane},get speed(){return craft.vel.length()},
    status:()=>({...craft.status(),mode,summoned:craft!==touring,pickup:cabin?.pickup,room:cabin?.nav.room,diving,eye:eye.toArray(),yaw,pitch,viewA,viewB,arm,lens,rush,looking})}
}
