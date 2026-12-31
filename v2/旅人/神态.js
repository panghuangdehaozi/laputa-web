import {leapArms} from './跃步.js'
import {floatPose} from '../../v3/浮水.js'
import {vane,lookout} from '../看云台.js'
import {seatedFrame,seatedUpper,seatedKit} from './坐憩.js'
import {heartbeat,steadyBag,feelLight} from './随身物.js'
import {T,V,both,unit,clamp,smooth,lerp,bell} from './pattern.js'
import {reset,arm,ankle,carry,flutter,euler,loc,ori,dab,placePlayer} from './pose.js'
import {grasp} from './sleeves.js'
import {findCarp} from '../锦鲤.js'
import {chime,pendulum} from '../旧渡.js'
import {movingStar} from '../星廊.js'
import {prospect} from '../西台.js'
import {ponds} from '../庭院.js'
import {site} from '../园丁.js'
import {compass} from '../鼓翼机.js'
import {corbeilles} from '../花境.js'
const {sin,cos,PI,abs,sqrt,max,min,atan2,hypot,exp}=Math
const indoors=[]
const softMin=(x,y,r)=>min(x,y)-max(0,r-abs(x-y))**2/(4*r)
const blend=(a,b,s,dt)=>b+(a-b)*exp(-s*dt)
const arc=(time,a,b,c,d)=>smooth(a,b,time)*(1.-smooth(c,d,time))
const sights=[
 [vane.x,vane.z,vane.y+.355,1.241,.871],
 [chime.x,chime.z,chime.y-.239,2.763,.819,0,'bell'],
 [6.952,42.833,13.524,3.243,.704],
 [prospect.x,prospect.z,32.428,3.373,.816,0,'star'],
 [20.2,-16.641,32.281,2.773,.788],
 ...[[19.031,-15.915],[21.054,-14.992],[19.137,-12.196],[21.121,-11.49],[21.488,-13.012],[19.002,-14.034]].map(([x,z])=>[x,z,32.113,1.787,.642]),
 [site.x,site.z,32.319,2.234,.816],
 [compass.x,compass.z,compass.y+.108,1.813,.656],
 ...corbeilles.map(([x,z])=>[x,z,32.167,.903,.53]),
 ...ponds.map(([x,z,r])=>[x,z,32.071,r+1.639,.614,r])
]
// A steady stretch of walking leaves a little attention for the view.
// The cue is driven by continuous travel. A tight turn, the first step
// on a flight, and a sprint cancel it without snapping either arm.
function onTheWay(w,dt,interest){
   const {boy,clock:t,ferry}=w
   const lift=ferry?.ride&&ferry.step>1.32&&ferry.step<16.38&&w.idle>.8
   const straight=w.speed>.573&&w.strength>.731&&w.running<.135
       &&abs(w.guide)<.27&&abs(w.twist)<.28&&w.grade<.26&&w.riser<.17
   if(straight)w.passage+=dt
   else if(w.idle>.249||w.running>.361||w.riser>.391||abs(w.guide)>.7)w.passage=0
   const durable=w.passage>(boy?3.626:4.68)
   const can=(!w.rest&&!w.settle&&interest<.412&&(!w.greeting||w.greeting.weight<.138))&&
       (straight||lift)
   if(!w.token&&can&&t-(w.lastToken??-50)>16.613&&(durable||lift&&ferry.step>5.089&&ferry.step<9.19)){
      w.token=.001;w.interlude=1
      w.lastToken=t
   }
   if(w.token){
      w.token+=dt*(lift?1.09:boy?1.296:1.342)
      if(!can||w.interlude<1)w.interlude=max(0,w.interlude-dt*2.972)
      if(w.token>(boy?3.509:4.124)||!w.interlude)w.token=w.interlude=0
   }
   const touch=w.interlude*arc(w.token,.199,boy?1.062:.927,boy?2.183:2.684,boy?3.283:3.931)
   w.appeal=touch
   const over=lift?arc(ferry.step,1.63,3.24,11.4,16.31):0
   const side=(boy?1:-1)*(lift?.506:1)
   w.sidle=blend(w.sidle,side*(.412*touch+.632*over),5.97,dt)
   const beat=w.passage%(boy?7.491:8.724)
   const interestTime=arc(beat,.723,1.473,2.03,2.84)
   const bend=sin(w.heading)*w.at.z-cos(w.heading)*w.at.x
   const outward=bend<0?1:-1
   const direction=(Math.floor(w.passage/(boy?7.491:8.724))%2?-1:1)*outward
   const open=straight?interestTime*(1.-clamp(interest)*.92):0
   // Let the eye catch the skyline slightly before the chin follows.
   const gaze=(boy?.277:.316)*open*direction
   const down=arc(w.token,.297,.917,1.372,2.229)*w.interlude
   const counter=arc(w.token,1.282,1.613,1.892,2.571)*w.interlude
   return [gaze+(boy?.119:-.069)*down,
      open*(.101+.042*sin(t*2.711))-(boy?.105:.217)*down-.077*counter]
}
// Eyes lead the head. Linger on the water, the old gardener or the machine
// when the subject is actually within the traveller's field of view.
export function attention(w,dt){
   const t=w.clock,u=w.idle,move=w.strength
   const a=w.heading
   const drops=w.rain||0,stars=w.stars||0
   w.rainTime=drops>.26?(w.rainTime||0)+dt:0
   let study=0
   const beat=(w.pauseCount||0)
   const sideBeat=sin(beat*2.149+.36)
   const glance=(u*(1.+.091*sideBeat)+(w.boy?.43:0))%19.763
   const high=arc(glance,1.167,2.484,3.433,4.782)+arc(glance,11.21,12.613,14.411,15.118)
   const near=arc(glance,5.717,6.517,8.763,9.86)+arc(glance,15.829,16.588,17.937,19.141)
   let side=(w.boy?-.261:.327)*(high-near)*(beat%3===1?-.874:1)+.068*sin(t*1.432)+.032*sin(t*.674)
   let up=.173*high-.079*near+.026*sin(2.181*t)-.016*cos(1.255*t)
   let best=0,across=0,height=0,bank=-1,edge=0
   for(let [x,z,y,L,weight,r=0,signal] of w.nav.room?indoors:sights){
      if(abs(w.at.y-y)>1.47)continue
      if(signal==='star'&&abs(w.at.x-x)<L){
         const bead=movingStar(t,w.lookingStar??=V())
         const attention=.49+.483*sin(t*.693)
         x=lerp(x,bead.x,attention)
         y=lerp(y,bead.y,attention)
         z=lerp(z,bead.z,attention)
      }
      const dx=x-w.at.x,dz=z-w.at.z,d=hypot(dx,dz)
      if(d>L||d<.055)continue
      const turn=atan2(cos(a)*dx-sin(a)*dz,sin(a)*dx+cos(a)*dz)
      let k=(1-smooth(.748,1.32,abs(turn)))*(1-smooth(.067,L-r,d-r))*weight
      if(signal==='bell'){
         const ring=abs(pendulum(t-.347-d/34.3))
         const hear=smooth(.216,.388,ring)
         k=(.36*k+hear*.756*(1.-smooth(.827,1.749,abs(turn))))*(1.-smooth(1.83,L,d))
      }
      if(k<=best)continue
      best=k;across=turn
      bank=r?(z>0?0:1):-1;edge=d-r
      height=atan2(y-w.at.y-.129,max(.12,d-.925*r))
   }
   // Stop at the coping and follow one passing fish. Temporarily favour
   // that same animal if a second one swims into the field of view.
   const view=bank>=0?(1.-smooth(.121,.633,edge))*(1.-smooth(.479,1.056,abs(across))):0
   const pond=view>.01?findCarp(bank,t,w.at,a,w.fish):null
   const notice=pond?view*pond.weight:0
   w.fish=pond?.f
   if(pond){
      across=lerp(across,pond.angle,notice)
      height=lerp(height,pond.tilt,notice)
   }
   const curiosity=arc(u,.461,1.799,4.529,5.989)+.792*arc(u,8.117,9.935,12.991,14.176)
   const stoop=max(.91*curiosity,notice*smooth(.139,1.127,u))*(.934+.064*cos(1.931*t))
   w.peer=blend(w.peer||0,view*stoop,u>.261?4.113:9.827,dt)
   w.recover=blend(w.recover||0,w.fatigue*smooth(.018,.381,u),u>.023?7.415:13.18,dt)
   const interest=clamp(best*1.76)*(1.-.863*w.running)*(.793+.14*cos(.87*t)+.104*sin(1.52*t))
   side=lerp(side,clamp(across,-.681,.681)*.791+.031*sin(2*t),interest)
   up=lerp(up,clamp(height,-.366-.176*notice,.358)*.86-.128*view,interest)
   const rim=hypot(w.at.x,w.at.z)
   const facing=(sin(a)*w.at.x+cos(a)*w.at.z)/max(.031,rim)
   const east=hypot(lookout.x-w.at.x,lookout.z-w.at.z)<.59&&abs(w.at.y-lookout.y)<.061
   const vast=facing>.729&&!w.dusk&&(east||rim>31.49&&rim<33.076&&w.at.y>31.95&&w.at.y<32.27)
   const search=w.horizon?w.settle*arc(w.hat,.061,1.129,2.776,3.907):0
   if(search){
      // Scan the open sky first. Let the hand and shoulder follow.
      side=lerp(side,(w.boy?-.138:.176)*cos(w.hat*1.828+.279),search)
      up=lerp(up,(w.boy?.038:.086)+.036*cos(2.556*w.hat),search)
   }
   const ferry=w.ferry
   if(ferry?.ride){
      const u=ferry.step
      const look=arc(u,.153,1.13,3.473,4.656)+arc(u,14.374,15.37,16.376,17.81)
      const skyline=arc(u,7.669,8.654,12.744,14.235)
      const face=ferry.stance?-.523:(w.boy?.367:-.36)*ferry.ride
      side=lerp(side,face+.073*sin(t*2.28),look)
      side=lerp(side,.164*cos(u*1.833)+.19,skyline)
      const follow=arc(u,3.497,4.291,4.998,6.698)
      const brake=arc(u,16.72,17.66,18.144,18.783)
      up=lerp(up,.256*ferry.ride+.047*cos(1.94*t),look)
      up=lerp(up,.076+.047*cos(2.17*t),skyline)
      up-=.124*follow+.191*brake+.059*ferry.pulse
   }
   const [landmark,nod]=onTheWay(w,dt,best)
   const stable=move*(1-.817*w.running)
   let answer=0,shoulders=0,recognition=0
   side+=landmark
   up+=nod-.104*max(w.grade,w.riser)*stable
   // The second gaze answers a beat later. Keep the actor's independent
   // breathing, blink and torso balance, and yield to the next footfall.
   if(!w.leap&&!w.visit&&!w.rest&&!ferry?.ride&&w.riser<.24&&w.swim<.12){
      const {x,y,z}=w.at
      const gaze=(dx,dz)=>atan2(cos(a)*dx-sin(a)*dz,sin(a)*dx+cos(a)*dz)
      const gap=w.boy?.29:0
      const friend=w.companion
      if(friend&&u>1.1&&!w.settle&&best<.4){
         const dx=friend.x-x,dz=friend.z-z,theta=gaze(dx,dz)
         const pulse=arc((u+(w.boy?.28:-.37))%16.3,1.73,2.39,3.21,4.17)
         const interest=pulse*(1-smooth(1.69,2.52,abs(theta)))*(1-smooth(.231,.398,hypot(dx,dz)))
         side=lerp(side,clamp(.5*theta,-.653,.653),interest)
         up=lerp(up,(w.boy?-.062:.062)+.038*sin(3.9*u),interest)
      }
      const guide=w.nav.keeper
      if(guide){
         const dx=guide.x*.1-x,dz=guide.z*.1-z,theta=gaze(dx,dz),d=hypot(dx,dz)
         const turn=(1-smooth(.43,.93,d))*(1-smooth(.89,1.95,abs(theta)))*(1-.76*w.running)
         const wait=arc((u+gap)%13.5,.06,.71,4.6,6.22)
         const notice=turn*(.58+.42*wait)
         recognition=notice
         side=lerp(side,clamp(.82*theta,-.71,.71),notice)
         shoulders=clamp(theta*.532,-.534,.534)*notice*smooth(.06,.623,u)
         side-=shoulders*.357
         if(w.nav.keeperOffer!=null&&d<.621&&abs(theta)<1.56&&u>.394){
            answer=w.nav.keeperOffer===w.boy?1:-1
         }
         up=lerp(up,min(.468,atan2(.182,max(.066,d))*.93)+.027*sin(t*1.82),notice)
      }
      if(w.nav.room==='heart'){
         const engine=abs(y+5.6)<.17&&abs(z)<4.1
         const stone=y< -11.41&&z<9.41
         if(engine||stone){
            const theta=gaze(-x,-z),d=hypot(x,z)
            const pause=arc((u+gap)%14.12,.27,1.26,3.44,4.89)
            const draw=(1-smooth(.72,1.67,abs(theta)))*(1-.93*w.running)
            const seek=draw*(.2+.77*pause)
            up=lerp(up,(engine?.56:min(.42,atan2(1.86,d)))+.023*cos(1.3*t),seek)
            side=lerp(side,clamp(theta,-.62,.62)+.049*sin(1.4*t),seek)
         }
      }
      if(!answer&&!w.settle){
         // Respond to the actual animal and its elevation. Do not
         // swivel the whole body or turn the player's camera.
         const f=w.squirrel
         if(f){
            const dx=f.x-x,dz=f.z-z,d=hypot(dx,dz),phi=gaze(dx,dz)
            const arc0=arc((u+11.64-gap)%11.64,.21,.83,2.93,4.69)
            const k=arc0*(1-smooth(.897,1.62,abs(phi)))*(1-smooth(.31,.59,d))*(1-w.running)
            side=lerp(side,clamp(phi*.794,-.718,.718),k)
            up=lerp(up,clamp(atan2(f.y+.015-y-.126,max(.071,d)),-.481,.479),k)
            shoulders+=k*clamp(phi*.24,-.27,.27)
            study=k*(1-smooth(0,.137,f.y-y))
         }
         if(stars>.01&&best<.36){
            const sky=arc((u+gap*4)%14.87,3.85,5.23,7.16,9.26)*stars*(1-move)
            up=lerp(up,.399+.081*cos(t*.93),sky)
            side=lerp(side,.218*sin(.67*t),sky)
         }
         if(drops>.15){
            const check=arc(w.rainTime-gap,.084,.47,.89,1.41)*(1-move)
            up=lerp(up,.28,check)-.094*drops*(1-check)
         }
      }
      // Track the actual height of a nearby traveller's standing hop.
      // Eyes move first, shoulders follow, the chin dips on touchdown.
      if(friend&&w.hopNotice!=null&&t-w.hopNotice<1.21){
         const since=t-w.hopNotice,dx=friend.x-x,dz=friend.z-z
         const theta=gaze(dx,dz)
         const watch=arc(since,.041,.246,.697,1.21)*(1.-smooth(1.88,2.52,abs(theta)))*
             (1.-smooth(.28,1.24,w.speed))
         const lift=atan2(friend.y-y+(w.boy?-.007:.007),max(.089,hypot(dx,dz)))
         side=lerp(side,clamp(.617*theta,-.836,.836),watch)
         shoulders=lerp(shoulders,clamp(.234*theta,-.347,.347),watch)
         up=lerp(up,clamp(lift,-.19,.446)-.086*arc(since,.47,.62,.66,.874),watch)
      }
   }
   if(w.visit){
      const {amount,face,bell}=w.visit,delta=face-a
      side=lerp(side,clamp(atan2(sin(delta),cos(delta))*.76,-.68,.68),amount)
      const incline=atan2(.172,max(.231,hypot(site.x-w.at.x,site.z-w.at.z)))
      up=lerp(up,bell?.54:min(.36,incline*.842),amount)
   }
   w.study=blend(w.study||0,study,4.63,dt)
   w.huddle=blend(w.huddle||0,w.leap||w.ferry?.ride||w.rest||w.swim>.13?0:drops,5.8,dt)
   // The eyes acquire the visitor before the slower shoulder turn.
   // Release attention gradually if either traveller walks away.
   w.recognition=blend(w.recognition||0,recognition,recognition?7.8:3.9,dt)
   // Idle ends on a single step. Let the gaze release first, then
   // unwind the ribcage without a step change in angular velocity.
   w.keeperAim=blend(w.keeperAim||0,shoulders,17.8,dt)
   w.keeperTurn=blend(w.keeperTurn||0,w.keeperAim,3.67,dt)
   // A quiet reply after the other traveller starts to wave. The
   // nod can decay on the very next stride, without holding the feet.
   if(answer<0&&t-(w.nodded??-20)>11)w.nodded=t
   const thanks=t-(w.nodded??-20)
   w.keeperNod=blend(w.keeperNod||0,answer<0||thanks<1.803&&w.nav.keeperOffer!=null&&w.speed<2.1?arc(thanks,.692,1.127,1.257,1.803):0,12.74,dt)
   // Shift onto the other hip as the nod resolves. The answering
   // traveller starts first, the waving partner settles a beat later.
   // Unload both as soon as either foot is called back into a stride.
   const quiet=!(w.active||w.leap||w.ferry?.ride||w.rest||w.visit||w.swim>.02)&&w.speed<1.15
   const turn=quiet&&w.wave?-(w.waveSide||-1)*w.settle*arc(w.hat,2.151,2.956,3.013,3.628):0
   const weight=quiet&&!w.wave?arc(thanks,1.68,2.612,2.835,3.574):0
   w.replyLean=blend(w.replyLean||0,turn+weight,quiet?9.32:8.+8.*smooth(.18,1.3,w.speed),dt)
   w.look=blend(w.look,side*(1-.253*move),5.56,dt)
   w.up=blend(w.up,up,4.89,dt)
   w.bias=blend(w.bias,(.91*near-.699*high)*smooth(.36,1.28,u)+.603*w.sidle,3.9,dt)
   const d=hypot(site.x-w.at.x,site.z-w.at.z)
   const toward=((site.x-w.at.x)*sin(a)+(site.z-w.at.z)*cos(a))/max(.001,d)
   const salute=!!answer||d<.831&&w.at.y>31.9&&toward>.646&&(w.greeting?.weight||0)>.34
   const drizzle=drops>.35&&t-(w.lastCover??-22)>11.87&&u>(w.boy?.88:2.28)&&w.rainTime>(w.boy?.97:2.64)&&!salute
   const exposed=drizzle||stars<.27&&vast&&!salute&&t-(w.lastHorizon??-19)>12.8
   const pause=exposed?(w.boy?1.084:1.399):(w.boy?3.407:4.419)+(beat?.466*sideBeat:0)
   const first=salute&&answer>=0&&u>(answer?.466:.758)&&(answer||u<2.427)&&t-(w.greeted??-25)>11
   // Raise a hand to shade the eyes after the last glimmer at the clasp.
   const restBeat=exposed?max(pause,(w.chordTime??-20)+1.364-t+u):pause
   const later=u>restBeat&&u<=restBeat+dt&&!salute&&t-(w.lastHorizon??-19)>6.
   const rest=u>(w.stretchAt??21.38)
   // Let an unfinished gesture trail off when movement is resumed.
   if(!w.rest&&!w.leap&&(first||later||rest||drizzle)&&w.settle<.004&&!w.ferry?.ride){
      if(rest)w.stretchAt=u+17.82+4.6*sin(t*.942)
      const roof=w.at.y>=31.96
      // A wave needs room. Don't call a butterfly in the shaded lower
      // galleries or extend a hand straight into the stonework.
      const inHarbour=w.at.y<3
      const keepsake=!first&&!exposed&&(inHarbour||!roof&&!w.boy||
         rest&&(!w.keepsake||!roof)||w.fatigue>.341&&w.boy)
      if(view>.114||w.nav.contact?.(w.at.x,w.at.y,w.at.z,(first||keepsake)?.061:.091))return
      if(drizzle)w.lastCover=t
      w.catchRain=!w.boy&&drizzle
      w.horizon=exposed&&!w.catchRain
      if(exposed)w.lastHorizon=t
      w.keepsake=keepsake
      w.settle=1;w.hat=0;w.release=0;w.wave=first
      if(first){
         // Pick once, before the elbow lifts. Exchanging the lead or
         // walking past the keeper cannot swap a raised hand mid-wave.
         w.greeted=t
         w.waveSide=answer&&shoulders>0?1:-1
      }
   }
   if(u<.012)w.stretchAt=0
   if(!w.stretchAt)w.stretchAt=21.38
   if(w.settle>0){
      w.hat+=dt
      if(u<.071||w.release>0){
         w.release+=dt
         w.settle=1.-smooth(0,w.boy?.441:.398,w.release)
      }
      if(w.hat>4.108||w.settle<.0003)w.settle=0
   }
}
function capHold(p,t,opacity,visor=false){
 const n=p.link,s=-1
 const arc=(a,b,c,d)=>smooth(a,b,t)*(1.-smooth(c,d,t))
 const h=visor?arc(.174,1.356,2.529,3.842):arc(.157,1.369,2.323,3.817)
 const castOff=smooth(2.265,2.874,t)
 if(h<1e-6)return
 // The free arm and the hat grip can have the same wrist position
 // but different elbow planes. Ease the entire chain, including the
 // fingers, out of its resting pose and let the elbow lead the return.
 const blend=opacity*arc(.157,.759,3.147,4.118)
 const rest=[]
 if(blend<1)n['arm'+s].traverse(j=>rest.push([j,j.quaternion.clone()]))
 const turn=visor?arc(.578,1.344,2.622,3.517):arc(.668,1.332,2.39,3.37)
 const tip=visor?arc(.467,1.314,2.657,3.577):arc(.562,1.321,2.491,3.556)
 const muscle=arc(.054,1.006,2.489,3.893)
 const set=bell(t-1.467,.136)-.46*bell(t-1.723,.244)
 n['arm'+s].position.y+=opacity*(.026*muscle-.007*set)
 n['arm'+s].position.z+=opacity*(.011*muscle+.013*set)
 const head=ori(n.head)
 // Touch the forward rim past the buckle, with a small give in
 // the wrist as the fingers curl and settle on the brim.
 const brow=visor?V(-.081,.075+.008*Math.cos(2.76*t),.174):
    V(-.1646-.0031*bell(t-1.235,.083)+.0014*bell(t-1.75,.114),.022,.109)
 const brim=brow.applyQuaternion(head).add(loc(n.head))
 const curve=sin(PI*h)
 const wrist=n['hand'+s],start=loc(wrist)
 const pt=start.clone().lerp(brim,h)
 // The hand leaves by a shorter, lower arc inside the reach up.
 // The forearm stays bent until the far shoulder has turned.
 const torso=ori(n.waist)
 const low=bell(t-3.536,.417)
 pt.addScaledVector(V(-.093+.044*castOff,.058-.074*castOff,.149+.013*castOff).applyQuaternion(torso),curve)
 pt.addScaledVector(V(.037,.044,.073).applyQuaternion(torso),low)
 const point=(visor?V(.961,.187,.284):V(.416,.891,.154)).applyQuaternion(head).normalize()
 const palmAxis=visor?V(.248,-1.,.251):V(1.,.181,.139)
 const y=point.negate(),z=palmAxis.applyQuaternion(head).cross(y).normalize()
 const x=y.clone().cross(z)
 const palm=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
 const reach=pt.clone().sub(loc(n['arm'+s])),d=reach.length()
 const length=n['elbow'+s].position.length()+wrist.position.length()
 if(d>length-.029)pt.addScaledVector(reach.normalize(),length-.029+.019*Math.tanh((d-length+.029)/.019)-d)
 const open=smooth(.01,.744,h)
 const bias=V(-.683-.131*open,-.747+(visor?.507:.331)*open,-.318+(visor?.892:.434)*open).applyQuaternion(torso)
 // Bring up the forearm first. Blending a world-space palm that starts
 // pointing down into a palm pointing up can cross the 180 degree seam.
 // Pose in the elbow frame and let the radius turn with the wrist.
 const elbow=n['elbow'+s]
 arm(p,s,pt,null,.05+tip*.21,bias)
 if(turn>0){
    const grip=ori(elbow).invert().multiply(palm)
    wrist.quaternion.slerp(grip,turn)
    const axis=new T.Quaternion(0,wrist.quaternion.y,0,wrist.quaternion.w).normalize()
    const roll=new T.Quaternion().slerp(axis,.743*turn)
    elbow.quaternion.multiply(roll)
    wrist.quaternion.premultiply(roll.invert())
 }
 for(let j=0;j<4;j++){
   const k='finger-1_'+j
   const close=visor?0:bell(t-1.518-j*.038,.231)-.59*bell(t-2.46-j*.05,.151)
   const release=visor?bell(t-3.162-.065*j,.354):bell(t-2.906-.094*j,.433)
   const trail=release-.371*bell(t-3.78-.062*j,.241)
   n[k].rotation.x+=(j-1.5)*(.079*tip+.046*trail-.022*close)
   n[k].rotation.z=lerp(n[k].rotation.z,.097+.034*j,tip)+.076*close+.129*trail
   n[k+'b'].rotation.z=lerp(n[k+'b'].rotation.z,.166+.04*j,tip)+.148*close+.223*trail
   if(visor){
      n[k].rotation.z*=1-.682*tip
      n[k+'b'].rotation.z*=1-.704*tip
      n[k].rotation.x+=(.5-j)*.031*tip
   }
   n[k+'c'].rotation.z=lerp(n[k+'c'].rotation.z,.049+.021*j,tip)+.083*close+.161*trail
 }
 for(const [j,q] of rest)j.quaternion.slerp(q,1-blend)
}

// Turn one palm into the breeze and follow a drifting blossom for a beat.
function petal(p,t,gain){
   if(!gain)return
   const n=p.link,s=-1
   const lift=arc(t,.239,1.483,2.563,3.907)*gain
   const reach=arc(t,.431,1.611,2.394,3.463)*gain
   const free=arc(t,.66,1.83,2.186,3.094)*gain
   n['arm-1'].position.y+=.009*lift
   n['arm-1'].rotation.x-=.469*lift
   n['arm-1'].rotation.z-=.252*lift
   n['elbow-1'].rotation.x-=1.263*reach+.073*free
   n['elbow-1'].rotation.y-=.34*reach
   n['hand-1'].rotation.z+=.21*reach
   n['hand-1'].rotation.x-=.029*reach
   n['hand-1'].rotation.y-=1.55*free
   for(let i=0;i<4;i++){
      const name='finger-1_'+i
      const wave=arc(t-.079*i,.526,1.728,2.397,3.115)*gain
      n[name].rotation.x+=(i-1.27)*.076*wave
      n[name+'b'].rotation.z*=1-.568*wave
      n[name+'c'].rotation.z*=1-.6*wave
   }
}
function catchDrops(p,t,gain){
   // Turn the empty palm up, separate the fingers, then roll the
   // wrist back. The elbow stays low, well clear of the cheek.
   const n=p.link
   const weight=arc(t,.13,1.24,2.84,3.73)*gain
   const wrist=arc(t,.74,1.65,2.43,3.23)*gain
   n['arm-1'].rotation.x-=.731*weight
   n['arm-1'].rotation.z-=.317*weight
   n['elbow-1'].rotation.x-=.793*weight
   n['elbow-1'].rotation.y-=.21*weight
   n['hand-1'].rotation.y-=1.471*wrist
   n['hand-1'].rotation.x+=.186*wrist+.133*gain*sin(t*6)*wrist
   n['hand-1'].rotation.z+=.26*weight
   for(let i=0;i<4;i++){
      const name='finger-1_'+i
      n[name].rotation.x+=(i-1.47)*.103*wrist
      n[name+'b'].rotation.z*=1-.748*wrist
      n[name+'c'].rotation.z*=1-.723*wrist
   }
}
// A shoulder counterturn is strongest as the palm changes direction.
// Use the same clock through interruption and fade with the gesture.
function counterturn(w,lag=0){
   if(!w.wave)return 0
   const t=w.hat-lag
   const pulse=bell(t-1.306,.183)-.676*bell(t-1.677,.182)+.48*bell(t-2.047,.178)-.284*bell(t-2.37,.176)
   return w.settle*pulse
}
function waveHello(p,t,gain,w){
   const n=p.link,s=w.waveSide||-1,a=n['arm'+s],e=n['elbow'+s],h=n['hand'+s]
   const raise=arc(t,.083,1.024,2.448,3.526)*gain
   const bend=arc(t,.194,1.121,2.622,3.724)*gain
   const beat=arc(t,.883,1.263,2.292,2.626)
   const body=ori(n.waist)
   const phase=(t-1.146)*(p.m.boy?8.826:8.119)+.157*sin(4.528*t)
   // A wider first wave and a softer return. The fingers settle
   // after the elbow on the last sweep.
   const envelope=1.16-.571*smooth(1.33,2.105,t)
   const swing=beat*envelope*sin(phase)
   const trail=beat*envelope*sin(phase-.591)
   const moving=beat*envelope*cos(phase)
   a.position.y+=.027*raise+.012*beat*gain*sin(phase+.53)
   const target=loc(a).add(V(s*(.206-.051*swing),.139+.024*moving,.197+.033*trail).applyQuaternion(body))
   const rest=[a,e,h].map(b=>b.quaternion.clone())
   const up=V(.296*trail-.123,1,.143+.073*moving).normalize()
   const y=up.clone().negate()
   const z=V(.16,.155,1).cross(y).normalize()
   const x=y.clone().cross(z)
   const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z))
   // Reflect the local palm across the shoulder plane first.
   if(s>0){q.y=-q.y;q.z=-q.z}
   q.premultiply(body)
   arm(p,s,target,q,.024,V(.837*s,-1,-.296).applyQuaternion(body))
   const twist=new T.Quaternion(0,h.quaternion.y,0,h.quaternion.w).normalize()
   const roll=new T.Quaternion().slerp(twist,.691)
   e.quaternion.multiply(roll)
   h.quaternion.premultiply(roll.invert())
   a.quaternion.slerp(rest[0],1.-raise)
   e.quaternion.slerp(rest[1],1.-bend)
   h.quaternion.slerp(rest[2],1.-arc(t,.331,1.205,2.783,3.799)*gain)
   hands(n,w,s,0,0,w.clock,1.-raise)
   for(let j=0;j<4;j++){
      const key='finger'+s+'_'+j
      n[key].rotation.z*=1.-.946*raise
      // The index leads the fan. Let the two shorter fingers lag and
      // retain some curl as the palm turns back towards the shoulder.
      n[key].rotation.x+=(-.173+.085*j+.014*j*j)*raise
      n[key+'b'].rotation.z*=1.-.719*raise
      const cup=.024*j*j*raise
      n[key+'b'].rotation.z-=s*(.68*cup+.108*beat*envelope*gain*sin(phase-.74-j*.28))
      n[key+'c'].rotation.z=n[key+'c'].rotation.z*(1.-.736*raise)-s*.32*cup
   }
}
function hands(n,w,s,front,back,t,relaxed=1){
   const k=w.strength,r=w.running
   const curl=w.repose*s
   // The two relaxed hands shouldn't read like matching fists. Open
   // the index and middle finger a little before the other two.
   const loose=(1.-r)*(1.-.84*k)
   const rest=.061*curl+(w.boy?.283:.263)-loose*(w.boy?.037:.091)+.037*sin(2.227*t+s*1.842)+.032*front+.083*back+.259*r
   const tuck=r*(.604+.194*front-.167*back)+.027*k
   grasp(n,s,tuck,rest)
   const fold=relaxed*loose*(1.-k)
   for(let i=0;i<4;i++){
      const f='finger'+s+'_'+i
      // A resting hand cups across the palm. The distal arcs differ
      // before a reach, but release together as the grip takes over.
      const fan=[.005,.005,-.022,-.074][i]
      n[f].rotation.x=n[f].rotation.x*(.397+.504*loose)+fan*loose
      // Offset the first two pads in depth. Bend the index at the
      // knuckle and take up the longer middle finger at the next two
      // joints. This avoids a single pointed silhouette in front view.
      n[f].rotation.y+=s*[0,0,.013,.056][i]*loose
      n[f].rotation.z+=s*[-.114,.085,-.029,-.059][i]*loose
      n[f+'b'].rotation.z+=s*[.091,-.018,-.045,-.099][i]*loose
      n[f+'c'].rotation.z+=s*[-.01,-.061,.014,0][i]*loose
      n[f].rotation.z-=s*([.172,.094,.028,-.061][i]-.036*k)
      n[f+'b'].rotation.z-=s*(.102-.043*i-.104*r+(.041+.019*i)*curl)
      n[f+'c'].rotation.z+=s*(.068-.024*i)
      // The two shorter digits close towards the palm as the arm
      // settles. Release this offset as the wave or stride takes over.
      if(i>=2){
         const little=i===3
         if(w.boy){
            // Draw the last two tips together without a hooked knuckle.
            n[f].rotation.x+=fold*(little?-.045:.025)
            if(little){
               n[f].rotation.z+=s*fold*.065
               n[f+'c'].rotation.z-=s*fold*.034
            }
            n[f+'b'].rotation.z+=s*fold*(little?-.065:.01)
         }else{
            // Carry the bend closer to the palm, clear of the index.
            n[f].rotation.z-=s*fold*(little?.12:.14)
            n[f+'b'].rotation.z+=s*fold*(little?.015:.06)
         }
      }
   }
   n['thumb'+s].rotation.z-=s*(.083+.084*r+.072*curl-.064*loose)
   n['thumb'+s].rotation.x+=.018*loose
   n['thumb'+s].rotation.y+=s*.119*loose
   // Let the pad point back towards the index without changing the
   // grip when another gesture takes control of the hand.
   n['thumbTip'+s].rotation.x-=.151*loose
   n['thumbTip'+s].rotation.z+=s*(w.boy?.103:.091)*loose
}
function upperBody(w,n,k,r,stride,follow,clock,rock){
 const {boy}=w
 const bend=.437*w.twist+.563*w.flow
 const pivot=abs(bend)*(1.-.49*r)
 const phrase=.073*sin(1.137*clock+2.13)+.046*sin(2.42*clock)
 const walk=k*(1.-r)
 const sprint=r*smooth(3.21,6.35,w.pace)*(1.-w.grade)
 // Let the elbows drive uphill with the opposite knee. The arm
 // straightens slightly as it sweeps back alongside the satchel.
 const stairs=k*Math.max(w.riser,.92*w.grade)*smooth(.076,.292,w.ramp)
 const arcSize=stairs*(.123+.192*r)+(boy?.401:.399)+.557*r+.161*sprint+phrase*k*(1.-.461*r)
 for(let s of both){
    const bag=boy&&s>0,lag=s*(follow-stride),near=s*stride
    const trail=s*(w.echo-follow)
    const front=-softMin(0,s*follow,.069),back=-softMin(0,-s*follow,.069)
    // Catch a turn with the outside shoulder first. The hand on the
    // inside folds toward the body slightly later, then both release.
    const catchArm=(pivot-.717*s*bend)*.62
    const folded=(pivot+.717*s*bend)*.56
    // Recover the forearm as the thigh rises. The lag peaks when the
    // wrist passes the belt, then fades before the forward swing.
    const driving=stairs*r*(1-(w.leap?.pose||0))
    const gather=driving*smooth(-.04,.178,lag)
    const pull=driving*back*(bag?.584:1)
    const breathing=.0024*cos(clock*2.57+s*.431)+.0051*s*k*(.718*stride+.284*lag)
    n['arm'+s].position.y+=.012*(w.huddle||0)*(1-.64*k)
    n['arm'+s].position.y+=.017*gather+breathing*(1-k)+.011*catchArm+stairs*r*(.017*front-.008*back)+.005*r*front+.0054*walk*(front-.421*back)
    // Carry the clavicle forward with the opposite step before the
    // wrist catches up. Keep the bag side close to the ribs.
    const carry=walk*(1.-(w.leap?.pose||0))*(1.-w.riser)*(bag?.58:1)
    n['arm'+s].position.z+=.008*(front-.88*back)-.011*catchArm-.013*near*carry
    n['arm'+s].position.y+=.006*carry*(front-.43*back)
    const slack=(boy?.152:.171)+.018*cos(clock*1.46+.742*s)+k*.019*sin(clock*1.669+1.47*s)
    const open=slack+(bag?.132+.093*back:.019)+k*.012+.061*stairs*r+abs(w.twist)*.063+.227*catchArm+.042*back+.025*lag-.052*r*front
    const swing=arcSize*s*(.75*stride+.29*follow)*(bag?.954:1)
    const position=(bag?.076:.069)+.084*stairs*r-.048*k+.139*r-.047*sprint+walk*(.03+(bag?.077:.067)*back)-(.145+.064*Number(boy))*front*r+swing+.021*sin(clock*1.84+.78*s)-.083*w.brake+.092*catchArm+.066*carry*near-.112*folded
    const elbow=(bag?.414:boy?.303:.268)+stairs*(.186-.168*r-.174*back)+.056*k+.319*front-.263*lag-.159*back*walk+.098*w.brake+.342*folded+.122*catchArm+.934*r+.182*r*front-.048*r*back+sprint*(.104+.114*front-.307*back)
    n['arm'+s].rotation.set(position+.066*gather+.625*pull,s*(.006+.063*near+.034*rock-.135*r*front),s*open,'ZXY')
    n['elbow'+s].rotation.set(-elbow+.136*pull-(boy?.273:.458)*gather,.078*lag,-s*(.13+.112*front+.024*back-.069*r))
    n['hand'+s].rotation.set(.097+.072*gather+.073*k+.143*lag+.114*trail+.187*carry*trail-.072*back-.113*r,-.122*s-.079*trail,-.109*s-.051*s*front+.129*bend+.128*s*front*r)
    if(w.wave&&s!==w.waveSide){
       const follow=counterturn(w,.127)*(bag?.68:1)
       n['arm'+s].rotation.x+=.134*follow
       n['elbow'+s].rotation.x-=.092*follow
       n['arm'+s].position.z-=.017*follow
    }
    const ease=s*w.repose,soft=bag?.71:1
    n['arm'+s].position.y-=.009*ease
    n['arm'+s].rotation.x-=ease*.107*soft
    n['elbow'+s].rotation.x-=ease*.128*soft
    // Let the thumb turn in a little as the forearm relaxes. Keep
    // the hand loose and the inner fingers clear of the trousers.
    n['hand'+s].rotation.y+=.119*w.repose-.241*s*(1-k)*(1-abs(w.repose)*.48)
    // A loose hand hangs obliquely. Turn the forearm with the palm
    // instead of rotating just the cuff. Release before reaching or running.
    const uncurl=(1-k)*(1-r)*(1-w.settle)*(1-(w.leap?.pose||0))*((boy?.678:.717)+(s<0 ? .172 : .061))
    n['elbow'+s].rotateY(-s*.58*uncurl)
    n['hand'+s].rotation.y-=s*.42*uncurl
    const trailArm=s*(w.replyLean||0)*(1-k)
    n['arm'+s].position.y-=.012*trailArm
    n['arm'+s].rotation.x-=.097*trailArm*soft
    n['elbow'+s].rotation.x-=.063*trailArm*soft
    n['hand'+s].rotation.z-=.052*w.repose
    // Leave space between a relaxed wrist and the wide trousers. Carry
    // the outside arm farther from the ribs during a banked turn.
    const hip=n.hips.worldToLocal(n['hand'+s].localToWorld(V(-s*.022,-.077,.008)))
    const depth=hypot(hip.x,hip.z*(boy?.934:.771))
    const extra=-softMin(0,depth-(boy?.176:.187+.024*smooth(.022,.096,hip.z)),.041)*(1-smooth(.069,.209,hip.y))
    n['arm'+s].rotation.z+=s*2.084*extra
    n['elbow'+s].rotation.z+=s*1.646*extra
    hands(n,w,s,front,back,clock)
 }
}

// A pair of short, damped pendulums. Read the head nod from the same
// performance beat as the gaze. Settle the hanging length towards gravity
// while the first plait stays on the nape. A turn, a landing and a stop
// are independent impulses. Evaluate on the fixed clock, never on draw.
function accessories(w,dt,pose){
 const movement=w.bobState??={bend:0,tilt:0,sway:0,bounce:0,twist:0,lift:0,sink:0}
 const forces=w.bobRates??={bend:0,tilt:0,sway:0,bounce:0,twist:0,lift:0,sink:0}
 const spring=(name,target,h,damping)=>{
    const v=(forces[name]+h*h*(target-movement[name])*dt)/(1.+dt*2.*damping*h)
    forces[name]=v
    movement[name]+=v*dt
 }
 const {reach,tug,headTilt}=pose
 const nod=clamp(.164*w.peer+max(0,-headTilt)+.11*reach-.031*tug,0,.94)
 spring('bend',nod,17.1,.765)
 spring('tilt',movement.bend,13.05,.696)
 spring('sway',.158*w.lean-.061*w.drag+.053*w.strength,15.1,.528)
 spring('twist',w.twist,16.3,.534)
 spring('lift',w.leap?.loft||0,17.3,.568)
 // The load reaches the shoulders just after it reaches the pelvis.
 spring('sink',w.leap?.duck||0,54.2,.751)
 spring('bounce',.791*w.jolt+.454*(w.leap?.fall||0)-.287*(w.leap?.reach||0)-.346*w.running*cos(2.*w.cycle-.218)-.071*w.drag,17.82,.385)
}
function gesturePose(w){
 const {boy,strength:k}=w
 const keepsake=w.keepsake?w.settle:0
 const reach=(boy?arc(w.hat,.213,.978,2.233,3.494):arc(w.hat,.207,.987,2.797,3.791))*keepsake
 const tug=keepsake*(bell(w.hat-1.621,.307)-.47*bell(w.hat-2.612,.227))
 const study=arc(w.hat,.067,.773,1.247,1.89)
 const admire=arc(w.hat,.613,1.536,1.962,2.729)
 const gesture=w.keepsake?0:arc(w.hat,.22,1.646,2.27,3.65)*w.settle
 const headTilt=w.up*(1-.937*reach)-reach*(boy?.472*study-.109*tug:.521+.088*study+.071*admire-.183*smooth(2.247,3.016,w.hat))+.162*w.ramp*k-.201*max(0,w.ramp)*k-.096*w.recover+.044*w.peer+(w.wave?.023:w.horizon?.012:boy?.086:-.227)*gesture
 return {keepsake,reach,tug,study,admire,gesture,headTilt}
}
function inertia(w,p,n,lean,twist){
 const loadState=w.bobState
 const {clock:t,strength:k,running:r,boy,cycle}=w
 const gust=w.ferry?.ride?arc(w.ferry.step,7.61,10.58,12.78,15.96):0
 const breeze=max(w.leap?.glide||0,.527*gust)
 const wind=.046+.174*breeze+.038*breeze*cos(t*5.91)+.015*sin(t*1.164)+.017*cos(t*2.094)+k*.084+r*.126
 const bank=.062*twist+.153*w.pendulum
 flutter(p,t,wind,bank,k,lean)
 const load=s=>.014+.936*smooth(.346,1.59,2*Math.acos(clamp(abs(n['knee'+s].quaternion.w))))
 p.uniforms.kneeLoad.value.set(load(-1),load(1))
 if(!boy){
    for(const s of both){
       const upper=smooth(.218,.98,n['arm'+s].rotation.x)
       const brush=.063*k+.078*r+.282*upper-.209*s*n.head.rotation.y+.21*abs(n.head.rotation.y)+.64*max(0.,-n.head.rotation.x)
       let droop=0,sway=0
       for(let i=0;i<=6;i++){
          const cur=n['braid'+s+'_'+i],f=i/6,phi=cycle-1.14*f-.183*s
          const gravity=(.281+.773*smooth(0,.572,f))*lerp(loadState.bend,loadState.tilt,.847*f)
          const back=breeze*f*(.254+.098*sin(4.77*t-f*2.1+s*.6))+brush*min(1.,.68+f*1.95)+f*(.076*k+.118*r)*sin(2*phi)-.078*w.lean*f+loadState.sway*f-.943*gravity+.57*f*loadState.lift
          const tail=breeze*f*(.103*sin(3.94*t-f+s*.4)+.113*w.twist)+f*(.201*w.pendulum-.282*w.twist+.269*(loadState.twist-w.twist))+.093*f*sin(phi+.49)*k+.041*s*abs(w.aim)
          cur.rotation.x+=back-droop;cur.rotation.z+=tail-sway
          droop=back;sway=tail
       }
    }
    n.stone.rotation.z+=(.143*w.echo-.224*w.pendulum)*(1-.94*w.appeal)
    n.stone.rotation.x-=breeze*(.165+.077*cos(t*3.48))+.074*r*(1.+sin(2*cycle-.856))+.159*max(0,-loadState.sway)+.079*loadState.bounce
 }else{
    carry(p,1,.746*w.follow-.473*w.stride)
    const b=n.pouch
    b.userData.claspYaw=.357+.203*k
    b.rotation.y+=b.userData.claspYaw-.217*w.pendulum
    b.rotation.x+=.081+.138*w.echo+.066*w.sweep+.044*w.brake-.096*w.lean
    b.rotation.z+=.014+.075*w.twist+.074*r*sin(2*cycle-.643)-.193*(loadState.twist-w.twist)+.046*loadState.bounce
    b.position.x-=.009+.016*w.pendulum
    b.position.y+=breeze*(.018+.014*sin(t*3.146))-.002+(.013*k*sin(2*cycle-1.26)+.027*loadState.bounce+.031*loadState.lift)*(1.-.846*w.appeal)
    b.position.z-=.023+.009*k-.018*w.echo+.097*loadState.sway
 }
}
// Evaluate the load-bearing pose on the fixed physics clock, independently
// of the paint cadence. Limit hip rise after toe-off, allow the hanging knee
// to flex, and never stretch a supporting leg in order to raise the torso.
export function balance(w,goal,dt){
 const ride=w.ferry?.ride?w.ferry:null
 const {boy,clock:t,strength:k,running:r}=w,m=w.actor.m
 const stride=clamp(.992*w.stride,-1,1),swing=w.follow
 const pace=t+(boy?.639:0)
 const phase=w.cycle,beat=2*phase
 // Replace the weight shift over a whole push and catch. Freezing it
 // at take-off and restoring it at impact makes the head change sides.
 const float=w.leap?.pose||0
 const carryWeight=-w.side*sin(phase+.389-.612*r)*k*(1.-float)
 const left=.566*carryWeight+.33*w.bias
 const foot=w.feet.map(f=>goal(w,f))
 const breathing=.668*sin(2.11*pace)+.207*cos(2.547*pace)+.12*sin(1.31*pace)
 w.expression=gesturePose(w)
 accessories(w,dt,w.expression)
 const breath=lerp(breathing,1.47*sin(4.78*w.idle-.646),w.recover)
 const load=w.brake+.7*w.jolt
 const prop=w.keepsake?w.settle:0
 const shift=prop*arc(w.hat,.238,1.074,2.579,3.763)
 const tug=prop*(bell(w.hat-1.628,.298)-.43*bell(w.hat-2.412,.274))
 // The planted leg takes the weight in two long holds, offset between
 // companions. Drain the remaining lean into the next stride or gesture.
 const rest=!(w.active||w.leap||ride||w.rest||w.visit||w.swim>.02||w.riser>.31)
 const phaseAtRest=(boy?2.29:-1.08)+t*(boy?.673:.837)+.26*cos(1.41*pace)
 const bias=Math.tanh(1.65*sin(phaseAtRest))
 const target=rest?(1-k)*(1-w.settle)*(1-w.interlude)*(1-.74*w.recover)*
    clamp(.81*bias+.39*w.look+.177*w.bias,-1,1):0
 // Take up the weight of a resting hip gradually with the first steps.
 const leaving=w.active&&!w.leap&&!ride&&!w.rest&&!w.visit&&w.swim<=.02
 const releaseRate=leaving?3.9+11.1*smooth(.05,1.04,w.pace):14.37
 const repose=w.repose=dt?blend(w.repose??target,target,rest?5.38:releaseRate,dt):target
 const transfer=(1-k)*(1.-float)*(w.replyLean||0)
 const rock=left+.149*stride+shift*(boy?.303:-.313)+.438*repose+.626*transfer
 const jump=w.leap
 const coil=jump?jump.duck*jump.takeSide*(1.-.692*r):0
 const lift=jump?jump.bank*jump.reach:0
 // A tilted pelvis lets the uphill leg relax without moving either
 // ankle. Let the belt follow the slope, keeping shoulders nearly level.
 const onBank=!w.leap&&!w.rest&&!w.active&&w.riser<.31&&
    w.feet.some(f=>abs(f.pitch)>.091||abs(f.roll)>.091)
 const delta=foot[1].goal.y-foot[0].goal.y
 const rollTarget=onBank?.136*Math.tanh(12.6*delta):0
 const bank=w.bankRest=dt?blend(w.bankRest||0,rollTarget,13.2,dt):rollTarget
 const rotation=euler(.013*k+.044*r+.109*w.peer+.048*(jump?.tuck||0),
    -.137*stride+.023*w.twist-.086*coil-.146*lift+.042*transfer,.073*rock-.038*w.twist+.074*coil+.29*lift+bank)
 const shiftUp=w.riser*smooth(.086,.346,w.ramp)
 const swingSpeed=(.013+.011*(1.-r)+.0097*r*shiftUp)*k
 let x=.032*transfer+.026*repose-.026*coil+.033*lift+swingSpeed*carryWeight+(boy?.018:-.011)*shift+.026*w.bias+.0054*sin(1.52*pace)*(1.-k)
 const stagger=(foot[0].mark.z+foot[1].mark.z)*.5
 const support=(1-smooth(.068,.209,abs(foot[0].mark.y-foot[1].mark.y)))*
    smooth(.061,.391,w.idle)*w.riser
 let z=-.039*(jump?.duck||0)*(1.-.519*r)+.008*w.lean-.015*w.brake+.013*r-.031*w.slope*k-.053*w.peer-.018*w.recover+
    support*clamp(stagger,-.116,.141)+(boy?.013:.024)*shiftUp*k*r*(1.-float)
 // Shift over the planted leg *before* testing knee reach. Never
 // move a foot to support the wave, including when it is interrupted.
 const saluteWeight=w.wave?arc(w.hat,.046,.817,2.264,3.694)*w.settle:0
 const planted=(1.-k)*(1.-float)
 x+=planted*((w.waveSide||-1)*(.028*saluteWeight+.012*counterturn(w,.132))-.021*(w.keeperNod||0))
 z+=planted*(.012*saluteWeight+.027*(w.keeperNod||0))
 const airborne=w.leap?.stage==='air'
 const ground=airborne?0:(w.level-w.at.y)*10
 // At a stop, let the feet report the level of their own stone. The
 // filtered terrain spans several steps and is only a guide in transit.
 const onStone=1-smooth(.042,.689,w.pace)
 const lower=min(w.feet[0].mark.y,w.feet[1].mark.y)
 const landing=airborne?0:lerp(ground,(lower-w.at.y)*10,onStone)
 const uphill=smooth(.067,.366,w.ramp)*k
 const stairs=max(w.grade,w.riser)*k
 const walkerWave=-.016*cos(beat+1.455),runWave=.024*cos(beat+.386-1.62*smooth(3.12,6.42,w.pace))
 const slope=smooth(.076,.528,abs(w.slope))
 const length=(m.seat-m.ankle)*unit-.00187
 // A fast ground contact needs some knee flex left at toe-off. Ease
 // into the bend while the heel is rising, then extend in the air.
 const race=r*smooth(3.73,6.44,w.pace)*(1.-stairs)*(1.-.76*float)
 let y=landing-.008*abs(transfer)+.069*abs(bank)-.008*tug*Number(boy)+m.seat*unit-.0034-.009*k-.014*r+.0027*breath+
    k*lerp(walkerWave,runWave,r)*(1-.486*stairs)-.009*load-.01*abs(w.twist)-.028*slope*k+
    uphill*(.045+.018*r)+smooth(.077,.418,-w.ramp)*k*.019-.077*w.peer-.019*w.recover
 if(ride){
    // Press through one leg while the cage picks up speed. Follow the
    // passing cornice with the shoulders before leaning over the rail.
    const u=ride.step,still=1-smooth(.023,.58,k)
    const away=ride.stance?-1:ride.ride*(boy?1:-1)
    const load=arc(u,.396,.958,1.575,2.739)+.73*arc(u,16.697,17.717,17.972,18.697)
    const scan=arc(u,1.291,2.08,2.753,4.98)-.734*arc(u,7.792,8.681,9.474,11.63)
       +1.118*arc(u,14.391,15.296,15.932,17.27)
    const lean=arc(u,3.211,4.446,5.266,6.869)+.829*arc(u,12.284,13.517,14.211,15.59)
    const turn=away*still*scan,press=still*load
    // A gust at the open third tier picks up the visor or the fringe.
    // A stick input releases the hand without losing the bent elbow.
    ride.steady=blend(ride.steady||0,still*(w.interlude||w.settle?0:1),9.6,dt)
    ride.scan=turn
    ride.brace=press
    ride.lean=still*lean
    const weight=.043*turn-.033*press*away-.036*ride.lean
    x+=weight
    z+=.029*ride.lean-.039*press
    rotation.multiply(euler(.056*press,.139*turn,-1.38*weight))
    y-=.074*max(0,ride.accel)+.014*ride.pulse+.046*press+.031*ride.lean
    y+=.016*max(0,-ride.accel)+.0017*sin(21.37*t)*ride.velocity
 }
 if(w.leap){
    const j=w.leap
    y+=j.glide*(.005+.013*sin(t*2.39-.47))-j.duck*(.147-.044*r)-.036*j.tuck
    // Hips accept the landing before the chest. Do not apply this
    // running catch to the end of a slow glide or a step off a ledge.
    if(!j.sailing&&!j.stepOff){
       // Preserve a counter-movement even when the approach step has
       // already lowered the pelvis. Let the knee lead the chest.
       if(j.stage==='load')y-=.068*j.duck*r
       if(j.stage==='land')y-=.072*j.duck*r
    }
    y+=.03*j.stretch-float*k*lerp(walkerWave,runWave,r)*(1.-.486*stairs)
    if(j.glide){
       const g=j.glide,roll=j.airRoll||0,pitch=j.bow||0
       rotation.multiply(euler(.231*pitch*g,-.131*roll*g,-.299*roll*g))
       x+=.038*roll*g;z-=.03*pitch*g
       y+=g*(.017*j.catchLift-.018*(j.flare||0)+.008*j.drift)
    }
 }
 // Load the uphill knee before pushing off. Keep the pelvis below the
 // point of full extension; the shin can then cross a stair nose without
 // a one-frame change in the height of the head.
 const press=w.riser*smooth(.084,.481,w.ramp)*smooth(.341,1.66,w.pace)*(1.-float)
 y-=press*(boy?.026:.019)
 // On level ground the rear sole can still be planted as the hip passes
 // the toe. Leave a small amount of flex before lifting it, then carry
 // that load over the first part of the swing rather than one tick.
 const levelWalk=(1-r)*(1-float)*(1-w.riser)*(1-slope)
 // Follow the centre of the remaining stance before the last foot
 // gathers. The planted ankle stays fixed as the hips start to rise.
 const gathering=levelWalk*(1.-smooth(.10,.54,w.pace))*smooth(.016,.074,w.brake)
 if(!jump&&!ride&&!w.rest)z+=gathering*.55*clamp(stagger-.013,0,.098)
 const strideLoad=levelWalk*k,braking=smooth(.18,.56,w.brake)
 // Ease the additional knee flex in with a longer level stride.
 const loading=braking+(1.-braking)*smooth(1.03,1.58,w.pace)
 let ceiling=y+.12,rebound=0,settle=0
 for(const [i,s] of both.entries()){
    const a=foot[i].goal,f=w.feet[i],offset=V(s*m.hip*unit,0,0).applyQuaternion(rotation)
    const l2=(a.x-x-offset.x)**2+(a.z-z-offset.z)**2
    const behind=smooth(.064,.265,offset.z+z-a.z)
    // Keep a little bend as the free heel reaches its furthest point
    // and the trailing leg pushes off. Fade by reach, not by frame,
    // so touchdown itself cannot switch the allowance on or off.
    const extent=a.z-z-offset.z
    const reserve=strideLoad*((.006+.004*(loading-braking))*smooth(.12,.259,extent)+
       (.007+.003*loading)*smooth(.158,.326,-extent))
    const reach=length-race*(.004+.011*behind)-reserve
    const h=sqrt(max(0,reach*reach-l2))
    const short=y+offset.y-a.y-h
    if(f.air){
       const t=f.air.progress
       const fold=r*.018*smooth(.36,.641,t)*(1-smooth(.768,.986,t))
       const over=-softMin(0,-short-fold,.018+.019*r)
       // Uphill, the hips can already be two risers above the trailing
       // toe. Transfer reach to the free knee gradually as the heel
       // leaves the tread, instead of snapping to full extension.
       const release=levelWalk*(f.air.gather?.212:.048)
       const stepUp=f.air.curve?stairs*smooth(.069,.292,(f.air.curve.mark.y-f.air.from.y)*10):0
       // Ease a long reaching heel down sooner. Deferring the whole
       // release to the last few ticks yanks the pelvis down at contact.
       const early=f.air.gather?0:levelWalk*(1.-braking)*smooth(.174,.252,extent)
       const stop=f.air.gather?0:levelWalk*braking*smooth(.135,.218,extent)
       // Arrive with the heel already accepting weight. This cubic
       // starts level and still descends as the sole rolls onto the heel.
       // The first step has little forward momentum. Lower the pelvis
       // earlier, while both soles are still close to the floor.
       const leave=f.air.first?levelWalk*smooth(.084,.184,extent):0
       const travel=f.air.first||f.air.gather?0:levelWalk*(1.-braking)*smooth(.14,.208,extent)*smooth(.004,.016,short)
       const u=clamp((1.-t)*4.16)
       const base=1.-smooth(.795-.057*early-.154*leave,.993,t)
       // On subsequent strides keep the last part of the heel arc
       // curved up to contact. Cap the extra reach at 14 millimetres.
       const roll=over*lerp(base,u*(1.+u*(1.-u)),stop)+travel*smooth(.87,.982,t)*(u*(2.-u)-base)*min(.014,over)
       if(leave>0)settle=max(settle,.029*leave*smooth(.33,.715,t)*(1.-smooth(.825,1.,t)))
       a.y+=smooth(.003,.137+.142*stepUp+release,t)*roll
    }
    // Settle the weight before the lead heel finishes unrolling. Keep
    // the planted ankle and its rocker unchanged through the hand-off.
    if(strideLoad>0&&extent>.105){
       const lead=strideLoad*smooth(.105,.218,extent)
       if(f.air&&!f.air.gather){
          const phase=f.air.progress
          // The last centimetre of heel travel already loads the knee
          // slightly on a long stride. Accept more load when stopping.
          const reachLoad=(1.-braking)*smooth(.136,.235,extent)
          settle=max(settle,(.015+.011*reachLoad)*loading*lead*smooth(.59,.87-.052*reachLoad,phase)*(1.-smooth(.92+.016*reachLoad,.994+.006*braking,phase)))
       }else if(!f.air)rebound=max(rebound,braking*lead*(1.-smooth(.055,.129,f.age)))
    }
    ceiling=softMin(ceiling,a.y-offset.y+h,.019)
 }
 y-=settle
 // Follow a lower landing before the heel reaches it. The other leg
 // bends to take the load instead of dropping the body at impact.
 for(const f of w.feet){
    if(!f.air?.target)continue
    const next=f.air.target.mark.y
    const difference=(next-w.level)*10
    if(difference<-.035){
       const lead=smooth(.18,.876,f.air.progress)
       const descent=smooth(.086,.39,-w.ramp)*stairs
       // At the edge of a landing the filtered floor starts to move
       // before heel strike. Keep the leg flexed through that last
       // fraction of travel instead of lifting it back up at the lip.
       const firstDrop=stairs*smooth(.12,.18,(f.air.from.y-next)*10)
       const margin=w.riser*max(descent,firstDrop)*smooth(.043,.115,-difference)
       const nextHip=(next-w.at.y)*10+m.seat*unit-.067-.011*r+(.086+.017*r)*descent-.13*margin
       const bend=ground+m.seat*unit-.194-.027*r-.07*margin+.093*descent*(1-smooth(.173,.39,-difference))
       y=lerp(y,min(y,max(bend,nextHip)),lead*max(margin,smooth(.043,.199,-difference)))
    }
 }
 const floor=w.at.y*10
 y=softMin(y,ceiling,.013)
 // On first contact the airborne hip still includes the last increment
 // of descent. Remove that carry before the landing spring takes over.
 const firstContact=jump?.stage==='land'&&jump.t===0
 // Retain the airborne hip height when a higher stair catches the foot.
 const prev=w.balance?.world??(y+floor)
 const prior=airborne?floor+w.balance.y:firstContact?min(floor+w.balance.y,prev):prev
 let world=y+floor
 if(dt>0){
    const oldSpeed=firstContact?
       min(w.balance.velocity,-jump.pressure*(1.58-.692*r)):w.balance.velocity
    // Carry the descending floor velocity as a feed-forward term. A
    // pure spring would sit behind a runner by most of the next riser.
    const down=w.riser*smooth(.123,.436,-w.ramp)*smooth(.62,2.17,w.speed)*(1.-float)
    const gain=world>prior?39-15*rebound:39
    const desired=clamp((world-prior)*gain+down*min(0,w.levelSpeed)*10,-2.373-1.05*down,2.276)
    const velocity=blend(oldSpeed,desired,41,dt)
    world=softMin(prior+velocity*dt,floor+ceiling,.005)
 }
 const velocity=dt?clamp((world-prior)/dt,-2.687-.715*stairs,2.71):0
 y=world-floor
 for(const [i,s] of both.entries()){
    const f=w.feet[i],target=foot[i].goal
    if(f.air){
       const v=smooth(0,.271,f.air.progress)
       const limit=y-.161-.073*press*smooth(.1,.45,f.air.progress)*(1-smooth(.79,.984,f.air.progress))
       target.y=lerp(target.y,softMin(limit,target.y,.059),v)
    }
 }
 w.balance={foot,world,velocity,load,transfer,rock,stride,swing,pace,beat,breath,ground,rotation,x,y,z}
}
export function perform(w){
 const p=w.actor,n=reset(p),{m}=p
 const {boy,clock:t,strength:k,running:r}=w
 // When a shard answers, first look down at the pendant and then let
 // its coloured light come up under the chin. Never drive lift from this.
 const chord=t-(w.chordTime??-20)
 const answer=arc(chord,.206,.59,.755,1.554)
 const trace=arc(chord,.068,.401,.63,1.22)*(1-.82*k)*(1-(w.leap?.pose||0))
 const {foot,load,rock,stride,swing,pace,beat,breath,rotation,x,y,z}=seatedFrame(w)
 const {transfer}=w.balance
 const pelvis=n.hips
 pelvis.quaternion.copy(rotation)
 pelvis.position.set(x,y,z)
 const catchBreath=(.165-.037*breath)*w.recover
 const climb=max(0,w.ramp)*k
 const dip=.292*(w.leap?.duck||0)+.708*w.bobState.sink
 const brace=Math.abs(w.twist)*w.riser*(1.-(w.leap?.pose||0))
 const tilt=.126*brace+.041*k+.156*r+.057*r*smooth(3.68,6.24,w.pace)+.018*sin(2.051*pace)+.14*w.lean+.08*w.slope*k+(.344-.141*r)*climb+.052*load+.308*w.peer+catchBreath+.333*dip+.115*(w.leap?.tuck||0)-.127*(w.leap?.stretch||0)
 const look=w.look+.438*(w.glance||0)+.19*w.twist
 const pumping=k*r*smooth(.081,.34,w.ramp)*max(w.grade,w.riser)
 const roll=-(.093+.081*pumping)*rock+.027*w.peer*sin(1.39*t)-(.127+.124*r)*w.twist-.118*w.pendulum*r
 n.waist.rotation.set(tilt+.041*pumping*cos(beat-.32),.129*stride+.136*brace*w.twist+(.097+.069*pumping)*w.drive+.068*w.sweep+.134*look+.021*sin(1.374*pace)+.131*w.sidle,roll+.016*sin(1.745*pace),'YXZ')
 n.waist.rotation.y+=.104*w.repose
 n.waist.rotation.z-=.041*w.repose+.057*transfer
 n.waist.rotation.y-=.079*transfer
 const {keepsake,reach,tug,study,admire,gesture,headTilt}=w.expression
 if(w.keepsake){
    n.waist.rotation.x+=(boy?.065*reach-.067*tug:.114*reach-.043*tug)
    n.waist.rotation.y+=(boy?.109:-.109)*reach+.031*tug
    n.waist.rotation.z+=(boy?.066:-.021)*reach-(boy?.089:.026)*tug
 }
 const peek=w.study||0,huddle=w.huddle||0
 n.waist.rotation.x+=peek*.123+.049*huddle
 n.waist.rotation.z+=peek*.027*sin(t*1.817)
 if(w.wave){
    const weight=arc(w.hat,.063,.752,2.411,3.542)*w.settle
    const side=w.waveSide||-1
    n.waist.rotation.y-=side*(.092*weight+.056*counterturn(w))
    n.waist.rotation.z+=side*(.054*weight+.034*counterturn(w,.073))
    n.waist.rotation.x+=(.046*bell(w.hat-1.393,.279)+.022*bell(w.hat-2.132,.234))*w.settle
 }
 n.waist.rotation.x+=.034*w.appeal+.115*(w.keeperNod||0)
 n.waist.rotation.y+=w.keeperTurn||0
 n.waist.rotation.z+=.051*(w.keeperNod||0)+.058*w.sidle-.894*w.bankRest
 n.head.rotation.set(-.704*tilt+.168*(w.keeperNod||0)+.016*cos(1.889*pace)+.022*k*sin(beat-.6)-headTilt,
    look*(1-.886*reach)+reach*(boy?.369*study-.194*tug:-.114+.056*tug)+.004*stride-.058*w.drive-.034*w.sweep+.019*sin(1.581*pace)-(w.wave?.013:w.horizon?.011:boy?.062:.243)*gesture,
    .043*rock+.012*w.repose+.014*sin(1.346*pace)+.037*w.bias+.036*w.twist,'YXZ')
 if(trace>0){
    n.head.rotation.x+=.217*trace
    n.head.rotation.z+=(boy?.039:-.051)*trace
    n.waist.rotation.x+=.029*trace
 }
 if(w.ferry?.ride){
    const {scan=0,lean=0,brace=0}=w.ferry
    n.head.rotation.y+=.268*scan
    n.head.rotation.x+=.185*lean+.038*brace
    n.waist.rotation.x+=.201*lean+.133*brace
    n.waist.rotation.y+=.382*scan
    n.waist.rotation.z+=.071*scan+.039*lean
 }
 if(w.leap){
    const j=w.leap
    n.head.rotation.x+=.146*j.fall-.131*j.stretch+.073*dip
    n.head.rotation.z+=.552*j.bank
    n.waist.rotation.z-=.994*j.bank
    n.waist.rotation.y+=.085*j.lead-.263*j.bank+.173*j.takeSide*dip*(1.-.718*r)
    n.waist.rotation.x+=(.121-.077*r)*dip+.035*j.tuck
    if(!j.sailing&&!j.stepOff){
       const catchStep=j.stage==='land'?w.bobState.sink:0
       const gather=j.stage==='load'?j.duck:0
       const load=(boy?.133:-.054)*j.reach*j.curl
       n.waist.rotation.x+=r*(.118*catchStep-.107*j.reach*j.curl+.124*gather+load)
       n.head.rotation.x-=r*(.087*catchStep-.053*j.reach*j.curl+.102*gather+.61*load)
    }
    n.head.rotation.y-=.079*j.lead+.064*j.takeSide*dip
    if(j.stage==='land'&&j.sailing){
       const settle=smooth(.51,2.12,j.open)
       // Follow the knee with the chest, then recover the head last.
       const tip=arc(j.t,.01,.127,.163,.409)*settle*(1.-.62*r)
       n.waist.rotation.x+=.134*tip
       n.waist.rotation.z+=.061*j.landing*tip
       n.head.rotation.x+=.069*settle*arc(j.t,.081,.157,.181,.429)-.08*tip
    }
    if(j.glide){
       const g=j.glide
       const {airflow:flow,catchLift:lift,sway,peek,airRoll:angle=0,bow=0,flare=0}=j
       n.waist.rotation.x=lerp(n.waist.rotation.x,.026+.211*flow-.127*lift+.068*peek+.023*sin(t*2.32)+.815*bow,g)
       n.waist.rotation.z=lerp(n.waist.rotation.z,-.324*w.twist-.061*sway-.091*j.drift+.051*peek-.686*angle,g)
       n.waist.rotation.y+=g*(.104*j.side+.152*w.twist+.071*cos(t*1.625)-.157*peek-.201*j.drift-.324*angle)
       n.head.rotation.x=lerp(n.head.rotation.x,.107-.188*flow-.108*lift+.457*peek+.052*sin(t*1.63)-.095*j.drift-.663*bow+.182*flare,g)
       n.head.rotation.y+=g*(.103*cos(t*1.083)-.097*j.side-.077*peek+.342*j.scan)
       n.head.rotation.y=lerp(n.head.rotation.y,boy?-.016:-.086,g*peek)
       n.head.rotation.z+=g*(.154*w.twist+.032*sway-.098*peek+.493*angle)
    }
 }
 const attention=w.recognition||0
 const saccade=(.258*Math.tanh(4.21*sin(t*1.27+.22*sin(t*3.87)))+.193*sin(.937*t))*(1-.81*attention)
 p.look.set(clamp((.79*look+saccade)*(1-.926*reach)+1.12*w.guide-(w.wave?.039:w.horizon?.028:.458)*gesture+reach*(boy?.393*study:-.298),-2.37,2.37),
    .214*sin(1.377*pace)+1.87*headTilt+.17*r-(boy?1.143*study:1.137+.217*admire)*reach,0,.732+.122*breath-.27*r+.244*gesture+.209*reach)
 p.life.set(.039+.13*gesture+.16*reach+.059*tug+.074*breath+.45*w.fatigue+.128*r,.162+.633*gesture+.556*reach+.49*admire*keepsake-.31*r-.332*tug+.073*sin(1.317*pace),.018+.07*w.fatigue,.116+.052*sin(2.973*t))
 for(const [i,s] of both.entries()){
    const f=foot[i]
    const toe=f.yaw??0
    const walking=k*(1.-r)
    const yaw=s*(boy?.081:.063)*(1.-.716*k)+.302*clamp(toe,-.45,.45)*(1.-.579*r)
       -.009*walking*s-.019*r*s+.037*w.twist
    ankle(p,s,f.goal,f.axis,.101,w.rest?.stage===2?null:yaw)
 }
 upperBody(w,n,k,r,w.drive,w.sweep,pace,rock)
  for(const s of both){
      const upper=n['arm'+s],lower=n['elbow'+s],wrist=n['hand'+s]
      const huff=w.recover,press=w.peer*(boy&&s>0?.57:1.)
      upper.position.y+=.008*breath*huff-.008*press
      upper.rotation.x-=(.378+.067*s)*press+.172*huff
      lower.rotation.x+=.068*press-.087*huff
      lower.rotation.z-=.038*press*s
      wrist.rotation.x+=.077*press-.029*huff*breath
      if(w.ferry?.ride){
         const {scan=0,lean=0,brace=0}=w.ferry
         const slack=boy&&s>0?.53:1
         upper.rotation.z+=s*(.327*brace+.111*lean+.072*abs(scan))
         upper.rotation.x+=slack*(.238*s*scan-.197*lean+.18*brace)
         lower.rotation.x-=slack*(.137*lean+.14*brace+.123*abs(scan))
         wrist.rotation.z-=s*.157*brace
      }
  }
 if(!w.keepsake&&(gesture>.00001||w.hat>.073&&w.hat<4.116&&w.settle>.001)){
    if(w.wave)waveHello(p,w.hat,w.settle,w)
    else if(boy||w.horizon)capHold(p,w.hat,w.settle,!boy)
    else if(w.catchRain)catchDrops(p,w.hat,w.settle)
    else petal(p,w.hat,w.settle)
 }
 if(w.ferry?.ride&&w.ferry.step>9.872&&w.ferry.step<14.003&&w.ferry.steady>.0001){
    capHold(p,w.ferry.step-9.872,w.ferry.steady,!boy)
 }
 leapArms(w,n)
 seatedUpper(w,p,n)
 inertia(w,p,n,tilt,stride)
 seatedKit(w,p,n)
 if(w.interlude>.0001&&!w.rest&&!w.settle){
    if(boy)steadyBag(p,w.token,w.interlude)
    else heartbeat(p,w.token,w.interlude)
 }
 if(keepsake>.0001){
    if(boy)steadyBag(p,w.hat,keepsake)
    else heartbeat(p,w.hat,keepsake)
 }
 const eyeTime=(pace+.829*sin(t*.168))%13.447
 // Only one of the pair answers a blink with a second quick closure.
 // Leave the other's next blink until the following breath.
 const nextBlink=boy?dab(eyeTime,7.691,.158):dab(eyeTime,5.626,.118)
 p.look.z=clamp(.821*keepsake*dab(w.hat,boy?1.742:.527,.147)+dab(eyeTime,1.84,.163)+dab(eyeTime,5.376,.138)+nextBlink+dab(eyeTime,10.464,.177))
 // A nod closes the lids briefly. Stagger the brow lift and smile
 // across the two replies, with no change to the gesture's trigger.
 const reply=w.wave?arc(w.hat,.12,.84,2.49,3.63)*w.settle:0
 const nod=w.keeperNod||0
 // Find the visitor before the chin finishes rising. One closure
 // serves for both the nod and any blink that falls within it.
 const reopen=smooth(1.237,1.458,t-(w.nodded??-20))
 p.look.z=max(p.look.z*(1.-smooth(.11,.53,nod)),smooth(.669,.911,nod)*(1.-reopen))
 // Raise the inner brow as the visitor recognises the offer. The
 // smile remains after the eyelids lift, through the head's recovery.
 const welcome=smooth(.08,.81,nod)
 p.look.w+=.19*attention+.224*reply+.238*welcome
 p.life.y+=.371*attention+.36*reply+.619*welcome-.45*nod*nod
 p.life.x+=.21*reply+.151*welcome
 p.life.z+=.037*attention+.034*welcome
 p.look.y-=1.184*trace+.54*nod
 p.life.y+=.31*answer
 // Lift the gaze before the knee comes up, then find the landing stone.
 // Breath, brow and lids follow the impact instead of a fixed smile.
 if(w.leap){
    const j=w.leap,anticipate=j.duck*(1.-j.fall)
    const floating=j.reach*clamp(.48*j.stretch+.68*j.tuck)
    const press=j.fall*j.duck,air=j.stretch+.43*floating
    p.look.y+=.79*j.push+.546*j.stretch-.984*j.fall-1.552*j.glide*(j.peek||0)
    p.look.x+=.586*j.bank+.614*j.glide*(j.scan||0)
    p.look.x=lerp(p.look.x,boy?.085:-.164,j.glide*(j.peek||0))
    p.look.w+=.327*floating-.438*anticipate-.635*press-.238*j.stretch
    p.life.x+=(boy?.755:.56)*air+.571*j.fall-.327*press
    p.life.y+=(boy?1.25:.876)*air-.734*anticipate-.96*press
    p.life.z+=.035*j.pose
    p.look.z=max(p.look.z,.264*anticipate+.619*press)
 }
 if(w.stone>.001||answer>.001){
    const g=max(w.stone,.717*answer),lamp=p.uniforms.rising.value
    const cradle=w.leap?.cradle||0
    lamp.w=g*(.919+.061*sin(t*4.13)+.084*cradle)
    if(!boy){
       // Lift the clasp out from the blouse and up, with the stone still
       // swinging on the lower ring. No detached geometry at the neckline.
       lamp.x=g*(.026+.0034*sin(t*3.19))
       lamp.y=g*(.031+.0023*cos(t*3.19))
       n.stone.position.y+=lamp.x;n.stone.position.z+=lamp.y
       n.stone.rotation.x=lerp(n.stone.rotation.x,-.866+.101*cos(t*3.19-.25),g)
       p.life.w+=1.7*lamp.w
    }else{
       // With the pilot in control, the same light hovers in front of
       // the waistcoat. Use his own chest transform, including in turns.
       const orb=n.waist.localToWorld(V(.026,.206+.031*g+.0064*sin(t*3.19),.134+.022*g))
       p.uniforms.jewel.value.set(orb.x,orb.y,orb.z,1.93*lamp.w)
    }
    if(cradle>.0001){
       const center=boy?V().copy(p.uniforms.jewel.value):n.stone.localToWorld(V(0,-.0348,0))
       feelLight(p,w.leap,center,t)
    }
 }
 floatPose(w,n)
 placePlayer(p)
 w.measure={foot,y:pelvis.position.y-w.balance.ground,ground:w.balance.ground,error:p.error}
}
