import {Vector3,Quaternion,MathUtils} from 'three'

const {sin,cos,PI,exp,abs,min,max}=Math
const {smoothstep:ramp,clamp,lerp}=MathUtils
const up=new Vector3(0,1,0)
const pulse=(t,centre,half)=>Math.max(0,1-abs(t-centre)/half)**2
const sides=[-1,1]

// Everything is expressed relative to the current chest. This keeps the
// perch glued to the moss, including during turns and the deep bow. When
// the arm withdraws early the return arc starts at the *current* claws.
export function companionBird(b){
 const roost=b.perch.position.clone(),foot=b.perch.position
 const palm=new Vector3(),normal=new Vector3(),launch=new Vector3(),cup=new Vector3()
 const last=foot.clone(),velocity=new Vector3(),carry=new Vector3(),aiming=new Quaternion()
 const frame=new Quaternion(),wrist=new Quaternion(),yaw=new Quaternion()
 const tilt=new Quaternion(),base=new Quaternion(),from=new Quaternion()
 const api={state:'rest',beat:0,open:0,voice:0,palm,draw}
 let age=0,again=0,armed=true,arc=.64,divert=false,reach=1,blink=0,look=0,neck=0
 let wing=0,lift=0,twist=0,body=0,tail=0,sleep=0,voice=0,flutter=0,roll=0
 function start(id){api.state=id;age=0}
 function leave(){
    launch.copy(foot);from.copy(b.perch.quaternion)
    divert=api.state==='out'||age<1.28
    reach=divert?ramp(launch.distanceTo(roost),0,1.34):1
    // If the visitor backs away mid-flight, keep travelling along the
    // original tangent before circling back. Short hops need less loft.
    carry.copy(velocity).clampLength(0,3.84)
    arc=clamp(.249+.31*launch.distanceTo(roost),.36,.742)
    start('back')
 }
 function draw(t,dt,pace,step,load,glance,meet,idle,stance,range,duty){
    const {perch,finch,birdhead,fanTail}=b
    const chase=(a,g,r)=>lerp(a,g,1-exp(-r*dt))
    age+=dt;again-=dt
    const ready=meet&&range>2.96&&stance>.43&&pace<.32
    // Roll the wrist as the palm opens. The claws share its local
    // normal, so the bird can actually balance when the keeper nods.
    roll=chase(roll,.233*ramp(idle,2.23,2.84)*(1-ramp(idle,3.59,4.24)),15)
    if(stance>.38){
       b.hand1.getWorldQuaternion(frame).invert()
       normal.copy(up).applyQuaternion(frame)
       // First give the feet a level landing. As the bird settles,
       // curl the palm upward from the wrist to shelter it.
       cup.set(0,-sin(roll),cos(roll))
       base.setFromUnitVectors(cup,normal)
       b.hand1.quaternion.multiply(yaw.identity().slerp(base,ramp(stance,.38,.857)))
    }
    if(!meet)armed=true
    if(api.state==='rest'&&armed&&again<=0&&ready&&idle>1.18&&idle<1.93){
       start('gather')
    }
    if(api.state==='gather'){
       if(!ready)start('rest')
       else if(age>=.175){armed=false;launch.copy(foot);from.copy(perch.quaternion);start('out')}
    }
    if(api.state==='out'||api.state==='hand'){
       if(!meet||range<2.57||stance<.32||pace>.37)leave()
       else if(api.state==='out'&&age>=.645)start('hand')
       else if(api.state==='hand'&&age>=1.52)leave()
    }
    if(api.state==='back'&&age>=arc){again=5.25;start('rest')}
    const state=api.state,rest=state==='rest',pre=state==='gather',hand=state==='hand'
    const out=state==='out',back=state==='back',flying=out||back
    const u=clamp(age/(back?arc:.645),0,1)
    const transit=flying?sin(PI*u):0
    const touch=rest&&again>0||hand?pulse(age,.053,.136):0
    sleep=chase(sleep,!meet&&rest?duty.night*(1-.71*pace):0,3.96)
    const quiet=1-max(sleep,duty.reach*.69)
    const stretch=rest&&!meet?quiet*pulse((t+.37)%8.73,4.45,.46):0
    const inspect=rest&&!meet?pulse((t+1.51)%9.41,6.29,.54)*quiet:0
    const brush=rest&&!meet?ramp(sin(t*1.15+.39),.927,1)*quiet:0
    const hopAt=(t+1.37)%11.42
    const hop=rest&&!meet?max(0,1-((hopAt-4.31)/.22)**2)*quiet*(1-.74*pace):0
    const push=pre?ramp(age,0,.136):hand?ramp(age,1.32,1.49):0
    let facing=.38+.214*sin(t*.97)+.21*meet+.37*stretch
    foot.copy(roost)
    base.identity()
    if(out||hand){
       b.trunk.updateWorldMatrix(true,false)
       b.hand1.updateWorldMatrix(true,false)
       b.trunk.worldToLocal(b.hand1.localToWorld(palm.set(.006,-.16,.082)))
       b.trunk.getWorldQuaternion(frame).invert()
       b.hand1.getWorldQuaternion(wrist).premultiply(frame)
       normal.set(0,0,1).applyQuaternion(wrist)
       base.setFromUnitVectors(up,normal)
       facing=-.32-1.95*ramp(age,.9,1.47)*hand
       if(hand)foot.copy(palm)
    }else{
       foot.x+=.033*hop
       foot.y+=.089*hop
       // Shift forward onto the higher, moss-lined edge when the
       // keeper bends down. The body counters the roll separately.
       foot.z-=duty.reach*.062
       if(back)facing=1.34
       if(rest&&again>4.82){
          facing=lerp(1.34,facing,ramp(age,.09,.39))
          foot.y+=.035*pulse(age,.246,.143)
       }
    }
    base.multiply(yaw.setFromAxisAngle(up,facing))
    if(flying){
       const k=ramp(u,0,1)
       foot.lerpVectors(launch,out?palm:roost,k)
       const swing=back&&divert?transit*(.36+.64*reach)*ramp(u,0,.32):transit
       if(back&&divert)foot.addScaledVector(carry,age*(1-ramp(u,0,.47)))
       foot.y+=swing*(back?.331:.255)
       foot.x+=swing*(back?.267:.229)
       foot.z+=swing*(back?.082:-.049)
       // Shed the landing angle before flapping. The toes spread to
       // match the next surface only in the last quarter of the arc.
       if(back&&divert){
          tilt.setFromAxisAngle(up,1.34+1.18*reach)
          aiming.slerpQuaternions(from,tilt,ramp(u,0,.57)).slerp(base,ramp(u,.57,1))
       }else{
          tilt.setFromAxisAngle(up,(out?.24:-2.94)+.49*cos(PI*u))
          aiming.slerpQuaternions(from,tilt,ramp(u,0,.28)).slerp(base,ramp(u,back?.55:.73,1))
       }
       perch.quaternion.rotateTowards(aiming,11*dt)
    }else{
       const align=hand?1:1-exp(-dt*(pre?17:9))
       if(t===0)perch.quaternion.copy(base)
       else perch.quaternion.slerp(base,align)
    }
    const chirp=(t+.823)%7.49
    const sing=hand?pulse(age,.45,.159)+pulse(age,.81,.134):rest?(pulse(chirp,1.92,.132)+pulse(chirp,2.16,.117))*(1-.73*duty.showers):0
    const exchange=rest&&!meet?quiet*ramp(cos(.73*t+.982),.77,.928):0
    // Short changes of attention separated by holds. The tiny lean of
    // the head precedes the change of footing.
    const snap=.42*Math.tanh(6.4*sin(2.31*t+.51*sin(t*1.62)))
    const aim=flying?0:hand?.26*sin(t*6.3):meet?-.46+glance*.81+.3*snap:snap-exchange*1.16
    look=chase(look,clamp(aim,-1.48,1.02)*(1-sleep)+sleep*1.73,20)
    neck=chase(neck,(meet&&!flying?.19:0)+.74*inspect-.29*sing+.18*sleep,18)
    const tick=sin(4.6*t)+.54*sin(8*t+.63),liftHead=step*.029
    const tuck=push*.61+.45*touch+.64*inspect+.86*sleep
    const bank=transit*(out?.24:-.26)*cos(PI*u)
    const lunge=flying?transit*(out?.38:-.28):0
    body=chase(body,-.058+.046*tick+.13*inspect+.21*sleep-.56*duty.reach+lunge,18)
    twist=chase(twist,-.045*step+.037*tick+.14*brush*sin(t*37.9)+bank,19)
    finch.position.set(0,.055-.021*tuck+.009*transit+.003*tick-.011*load,-.009+.009*push)
    finch.rotation.set(body,.08*look,twist,'YXZ')
    birdhead.position.set(0,.078-.009*tuck+.006*sing+.003*sin(5.63*t),.055-.034*sleep+.009*inspect)
    birdhead.rotation.set(-.49*body+neck+.047*tick,look,-.49*twist+.146*exchange-.135*sing+liftHead,'YXZ')
    blink=max(pulse((t+.534)%3.57,1.74,.112),pulse(t%6.39,3.18,.103),sleep,.51*brush)
    voice=chase(voice,sing*(1-sleep),29)
    b.warble.rotation.x=.55*voice*(.82+.18*cos(62*t))
    // Lifting from the moss and braking use different pitches. The
    // narrow outer primaries lag behind the leading edge of the wing.
    const spread=flying?ramp(u,0,.134)*(1-ramp(u,.866,1)):0
    const fan=pre?.31*push:hand?.4*push:flying?.36+.64*spread:.44*stretch+.31*hop
    wing=chase(wing,fan,flying?52:29)
    if(flying)flutter+=dt*(out?53.71:57.96)
    else if(wing<.05)flutter=0
    const beat=sin(flutter+.133*sin(flutter)),drag=sin(flutter-.78)
    lift=chase(lift,-.057-.17*body+.158*pace*step-.24*touch+.51*push+.19*inspect+.26*transit+.56*brush,13)
    tail=chase(tail,.047*tick+.334*bank+.086*step+.23*brush*sin(36*t),11)
    fanTail.rotation.set(lift+.085*sin(6.71*t),tail,-.42*twist,'YXZ')
    fanTail.scale.x=1+.81*wing+.17*push
    for(const s of sides){
       const open=clamp(wing*(1+.08*s*bank),0,1)
       const beatRoll=open*(flying?1.075*beat+.178:.37+.41*stretch)
       const finger=b['footlet'+s]
       finger.rotation.x=-(.53*spread+.51*hop)
       finger.position.y=.049*spread+.019*hop
       finger.position.z=.003*s-.036*spread
       finger.scale.y=.94-.29*tuck-.23*spread
       b['finchEye'+s].scale.y=max(.064,1-.978*blink)
       b['winglet'+s].rotation.set(-.168+.31*open,-s*(.039+1.47*open),s*(.036+.018*tick+beatRoll),'ZXY')
       b['cover'+s].rotation.z=s*(1.34+.124*drag)*open
       const flight=b['primaries'+s]
       flight.rotation.set(-.096+.28*open,-s*(-.245+(.48*(drag-beat)+.306)*open),s*.17*drag*open,'XYZ')
       flight.scale.set(1,.636+.98*open,.826+.22*open)
    }
    if(dt>0){
       velocity.subVectors(foot,last).multiplyScalar(1/dt)
       last.copy(foot)
    }
    api.beat=beat;api.open=wing;api.voice=voice
 }
 return api
}
