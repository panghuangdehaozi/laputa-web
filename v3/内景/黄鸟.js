import {Vector3,Quaternion,MathUtils} from 'three'
import {spreadWing} from '../../v2/黄雀.js'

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
 const frame=new Quaternion(),wrist=new Quaternion(),yaw=new Quaternion(),landing=new Quaternion()
 const tilt=new Quaternion(),base=new Quaternion(),from=new Quaternion()
 const api={state:'rest',beat:0,open:0,voice:0,reply:0,palm,draw}
 let age=0,again=0,armed=true,arc=.64,divert=false,reach=1,blink=0,look=0,neck=0
 let watchHome=0
 let wing=0,lift=0,twist=0,body=0,tail=0,sleep=0,voice=0,flutter=0,roll=0,preen=0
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
    // The visitor remains the main focus. As the finch comes back
    // over the shoulder, follow the banking wing just long enough
    // for it to clear the rim of the large lens, then ease back.
    // Hold through the first turn on the moss, then follow the return hop.
    // Spread the lift over the banking turn so the optical head stays
    // within its slew limit without losing the final sight line.
    const glanceUp=back&&!divert?ramp(u,.10,.81):rest&&again>0&&!divert?1-ramp(age,.29,.827):0
    watchHome=chase(watchHome,glanceUp*(1-duty.reach),11.6)
    // Lift on the neck bearing and keep the side tilt modest. Turn
    // the lens clear of the braking wing as the claws find the moss.
    b.head.rotation.x-=.496*watchHome
    b.head.rotation.y+=.288*watchHome
    b.head.rotation.z+=.045*watchHome
    const landed=rest&&again>0||hand
    const touch=landed?ramp(age,0,.066)*(1-ramp(age,.066,.204)):0
    const recover=landed?ramp(age,.138,.232)*(1-ramp(age,.232,.349)):0
    // Tail and chest brake before the feet reach the palm. The breast
    // can still settle after the claws have locked to the moving hand.
    const brake=flying?ramp(u,.584,.914):landed?1-ramp(age,0,.19):0
    sleep=chase(sleep,!meet&&rest?duty.night*(1-.71*pace):0,3.96)
    const quiet=1-max(sleep,duty.reach*.69)
    // The small hop after a completed round trip turns the finch
    // towards the cub. A startled retreat skips this exchange.
    const reply=rest&&again>0&&!divert?ramp(age,.1,.45)*(1-ramp(age,1.36,1.84))*quiet:0
    api.reply=reply
    const grooming=t%16.37
    const alone=rest&&!meet&&again<0&&duty.reach<.12
    const comb=alone?ramp(grooming,6.46,6.97)*(1-ramp(grooming,7.89,8.37)):0
    preen=chase(preen,comb*quiet,alone?14:21)
    const nibble=preen*(pulse(grooming,7.19,.178)+.91*pulse(grooming,7.62,.163))
    const stretch=rest&&!meet?quiet*pulse((t+.37)%8.73,4.45,.46):0
    const inspect=rest&&!meet?pulse((t+1.51)%9.41,6.29,.54)*quiet:0
    const brush=rest&&!meet?ramp(sin(t*1.15+.39),.927,1)*quiet:0
    const hopAt=(t+1.37)%11.42
    const landedHome=rest&&again>4.5
    const hop=rest&&!meet&&!landedHome?max(0,1-((hopAt-4.31)/.22)**2)*quiet*(1-.74*pace):0
    const push=pre?ramp(age,0,.136):hand?ramp(age,1.244,1.474):0
    // Look back first. Transfer the weight between four short steps
    // before jumping, rather than spinning both claws on the palm.
    const pivot=hand?clamp((age-.83)/.59,0,1):0
    const about=ramp(pivot,0,1),sway=sin(4*PI*pivot)
    const lead=hand?ramp(age,.68,.96)*(1-ramp(age,1.02,1.38)):0
    let turnHop=0
    let facing=lerp(.38+.214*sin(t*.97)+.21*meet+.37*stretch,-.34,reply)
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
       facing=-.32-1.95*about
       if(hand){
          // Retain the wrist twist as well as its normal. Otherwise the
          // stone rotates beneath the toes even while the feet are still.
          if(!age)landing.copy(wrist).invert().multiply(base)
          base.multiplyQuaternions(wrist,landing)
          foot.copy(palm)
       }
    }else{
       foot.x+=.033*hop
       foot.y+=.089*hop
       // Shift forward onto the higher, moss-lined edge when the
       // keeper bends down. The body counters the roll separately.
       foot.z-=duty.reach*.062
       // Finish the flight breast first. The bird looks back across the
       // shoulders during the little hop, once the claws have taken hold.
       const home=divert?1.34:2.847
       if(back)facing=home
       if(landedHome){
          // Take the long turn in two hops. Land between them, then
          // push off more softly and face the cub before chirping.
          const first=ramp(age,.106,.365),next=ramp(age,.401,.66)
          facing=lerp(home,facing,divert?first:.5*(first+next))
          turnHop=4*(first*(1-first)+(divert?0:.818*next*(1-next)))
          foot.y+=.034*turnHop
       }
    }
    base.multiply(yaw.setFromAxisAngle(up,facing))
    if(flying){
       const k=ramp(u,0,1)
       foot.lerpVectors(launch,out?palm:roost,k)
       const coast=transit*(1-.918*ramp(u,.66,1))*ramp(u,-.033,.104)
       const swing=back&&divert?coast*(.36+.64*reach)*ramp(u,0,.32):coast
       if(back&&divert)foot.addScaledVector(carry,age*(1-ramp(u,0,.47)))
       foot.y+=swing*(back?.331:.255)
       // Return around the outside of the lens housing. A shallow
       // bank late in the glide keeps the braking wings outboard
       // until the feet reach the moss. Preserve the interrupted arc.
       const bankHome=back&&!divert?swing*ramp(u,.12,.61):0
       foot.x+=swing*(back?(divert?.267:-.154):.229)+.241*bankHome
       foot.z+=.102*bankHome
       // Descend below the bright eye before banking in to the shoulder.
       // The bank is zero at both contacts and on an interrupted return.
       foot.y-=.149*bankHome
       foot.z+=swing*(back&&divert?.082:-.049)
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
       const align=hand?1:1-exp(-dt*(pre?17:landedHome?31:9))
       if(t===0)perch.quaternion.copy(base)
       else perch.quaternion.slerp(base,align)
    }
    const chirp=(t+.823)%7.49
    const sing=hand?pulse(age,.45,.159)+pulse(age,.81,.134):rest?lerp(
       (pulse(chirp,1.92,.132)+pulse(chirp,2.16,.117))*(1-.73*duty.showers)*(1-preen),pulse(age,.723,.149),reply):0
    const exchange=rest&&!meet?quiet*ramp(cos(.73*t+.982),.77,.928):0
    // Short changes of attention separated by holds. The tiny lean of
    // the head precedes the change of footing.
    const snap=.42*Math.tanh(6.4*sin(2.31*t+.51*sin(t*1.62)))
    const aim=flying?0:hand?.26*sin(t*6.3)-.82*lead:meet?-.46+glance*.81+.3*snap:snap-exchange*1.16
    const glanceAt=lerp(clamp(aim,-1.48,1.02),-1.101,reply)
    look=chase(look,lerp(lerp(glanceAt,1.73,sleep),2.06+.174*nibble,preen),20)
    neck=chase(neck,(meet&&!flying?.19:0)*(1-reply)+.74*inspect-.29*sing+.18*sleep+.302*preen+.223*nibble,18)
    const tick=sin(4.6*t)+.54*sin(8*t+.63),liftHead=step*.029
    const tuck=push*.65+.912*touch-.153*recover+.64*inspect+.86*sleep
    const bank=transit*(out?.29:-.36)*cos(PI*u)
    const lunge=flying?transit*(out?.38:-.128-.59*cos(PI*u)):.173*touch-.077*recover
    body=chase(body,-.058+.046*tick+.13*inspect+.21*sleep-.56*duty.reach+lunge-.22*brake,18)
    twist=chase(twist,-.045*step+.037*tick+.14*brush*sin(t*37.9)+bank,19)
    finch.position.set(-.006*sway,.055-.021*tuck-.007*push+.009*transit+.003*tick-.011*load+.005*brake+.003*sway*sway,-.009+.009*push)
    finch.rotation.set(body,.08*look,twist,'YXZ')
    birdhead.position.set(.008*preen,.085-.007*preen-.009*tuck+.006*sing+.003*sin(5.63*t)+.018*preen,.055-.034*sleep+.009*inspect-.033*preen)
    birdhead.rotation.set(-.49*body+neck+.047*tick,look,-.49*twist+.146*exchange-.135*sing+liftHead-.213*reply+.214*preen,'YXZ')
    blink=max(pulse((t+.534)%3.57,1.74,.112),pulse(t%6.39,3.18,.103),sleep,.51*brush,nibble)
    voice=chase(voice,sing*(1-sleep),29)
    b.warble.rotation.x=.55*voice*(.82+.18*cos(62*t))+.21*nibble
    // Lifting from the moss and braking use different pitches. The
    // narrow outer primaries lag behind the leading edge of the wing.
    const spread=flying?ramp(u,0,.134)*(1-ramp(u,.86,1)):0
    const fan=pre?.31*push:flying?.41+.59*spread:max(.39*push,.418*brake,.44*stretch+.31*hop+.129*turnHop)
    wing=chase(wing,fan,flying?52:29)
    // Accelerate into the first downstroke. The easy glide in the
    // middle leaves room for two shorter braking strokes on approach.
    if(flying)flutter+=dt*(out?50.2:53.2)*(1.153-.19*transit+.136*brake-.41*pulse(u,.408,.187))
    else if(wing<.05)flutter=0
    const beat=sin(flutter+.17*sin(flutter)),drag=sin(flutter-1.018)
    const effort=spread*(1-.36*brake-.156*transit+.123*sin(.37*flutter+.23)-.41*pulse(u,.412,.21))
    finch.position.y+=.0083*effort*drag
    finch.rotation.x+=.094*effort*beat
    birdhead.rotation.x-=.065*effort*beat
    lift=chase(lift,-.057-.17*body+.158*pace*step-.24*touch+.51*push+.19*inspect+.26*transit+.56*brush,13)
    tail=chase(tail,.047*tick+.334*bank+.086*step+.23*brush*sin(36*t)+.31*sin(PI*pivot),11)
    // Splay the tail for braking but keep the tips above the surface.
    // Pitch from the rump, whose height changes with the knee bend.
    const rump=finch.position.y+.014*cos(body)+.075*sin(body)
    const free=lift+.085*sin(6.71*t)-.19*brake+.124*effort*drag
    const level=clamp((.036-rump)/.113,-.69,.69)-body
    const raised=(free+level+Math.hypot(free-level,.077))*.5
    fanTail.rotation.set(lerp(raised,free,spread*(1-brake)),tail,-.42*twist,'YXZ')
    fanTail.scale.x=1+.53*wing+.17*push+.684*brake
    for(const s of sides){
       const ruffle=landed?.102*pulse(age,.223+.038*s,.111):.069*brush*(.57+.43*sin(38*t+.92*s))
       const open=clamp(wing*(1+.08*s*bank)+(s>0?.148*preen:0)+ruffle,0,1)
       const beatRoll=open*(flying?lerp((.42+.724*effort)*beat+.178+.174*brake,.49,ramp(u,.836,1)):.37+.41*stretch+.33*touch)
       const finger=b['footlet'+s]
       const fold=flying?ramp(u,.03,.21)*(1-ramp(u,.647+.021*s,.903+.019*s)):0
       const reachToe=flying?brake*(1-ramp(u,.869,1)):0
       // Keep the planted foot anchored in the palm frame until the
       // other one has touched down. Swing the toes clear of the stone.
       const p=pivot*4-(s>0?0:1),mark=s>0?.36:.64
       const planted=mark*ramp(p,0,1)+(1-mark)*ramp(p,2,3)
       const swivel=1.95*(about-planted)
       const stepUp=hand?max(0,s*sway)**2:0
       finger.rotation.set(-.61*fold-.51*hop-.17*reachToe-.31*turnHop-.214*stepUp,swivel,0,'YXZ')
       finger.position.set(s*(.02*cos(swivel)+.003*sin(swivel)+.003*stepUp),.048*fold+.019*hop+.009*turnHop+.012*stepUp,
          s*(.003*cos(swivel)-.02*sin(swivel))-.039*fold+.015*reachToe)
       // Compress the folded tarsus below the contour of the back,
       // including the high side of the bank on the way home.
       finger.scale.set(1-.33*fold+.23*reachToe,.94-.29*tuck-.391*fold,1-.28*fold+.176*reachToe)
       // Spread before contact, gather around the perch after the breast
       // yields and release one side at a time through the turn.
       const grip=landed?ramp(age,.046,.133)*(1-.48*ramp(age,.164,.36))*(1-stepUp)*(1-push)*(1-turnHop):0
       b['toes'+s].scale.set(1+.22*reachToe-.23*grip,1,1-.25*grip-.21*fold)
       b['finchEye'+s].scale.y=max(.064,1-.978*blink)
       spreadWing(b,s,open,beatRoll+.018*tick,drag,beat)
    }
    if(dt>0){
       velocity.subVectors(foot,last).multiplyScalar(1/dt)
       last.copy(foot)
    }
    api.beat=beat;api.open=wing;api.voice=voice
 }
 return api
}
