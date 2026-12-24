import {benches} from '../木椅.js'
import {V,clamp,smooth,bell,both,lerp,unit} from './pattern.js'
import {rollSole} from './shoes.js'
import {arm,euler,loc} from './pose.js'
const {abs,min,max,sin,cos,PI,atan2,hypot,sqrt}=Math
const delta=a=>atan2(sin(a),cos(a))
const ease=(u,a,b)=>smooth(a,b,u)
const duration=2.17
// Allow a call only from the open side of a bench. The last two steps
// stay on its level apron, clear of the armrests and flower borders.
export function nearby(w){
   if(!w||w.ferry?.ride)return null
   for(const b of benches){
      const p=w.at
      if(abs(p.y-b.p.y)>.016||abs(p.x-b.p.x)>.53||abs(p.z-b.p.z)>.53)continue
      const [x,z]=b.local(p)
      if(z>.066&&abs(x)<.243&&hypot(x,z)<.473&&z<.452)return b
   }
   return null
}
export function takeSeat(w){
   if(w.rest){
      w.rest.rising=true
      return true
   }
   const b=nearby(w)
   if(!b)return false
   const [x]=b.local(w.at)
   const u=w.companion?(b.local(w.companion)[0]<x?.061:-.061):clamp(x*.577,-.071,.071)
   reserve(w,b,u)
   if(w.settle>0)w.release=.014
   return true
}
function reserve(w,b,u){
   w.rest={b,u,target:b.sample(u,.097),start:w.clock,stage:0,t:0,wait:0,pan:true,focus:0}
}
// The companion approaches the other end a beat later. Both feet stay
// planted on the same apron during the turn. A side approach must first
// come around the armrest instead of walking through its wooden back.
export function joinSeat(w,r,dt){
   if(!r||r.rising){
      if(!w.rest)return false
      w.rest.rising=true
   }else if(!w.rest){
      if(w.leap||w.inWater||w.ferry?.ride||r.missed||w.clock-r.start<.32)return false
      const [x,z]=r.b.local(w.at)
      if(abs(w.at.y-r.b.p.y)>.032||hypot(x,z)>.666)return false
      reserve(w,r.b,-r.u)
      if(z<.073&&abs(x)>.128)w.rest.via=r.b.sample(x>=0?.214:-.214,.168)
   }
   const current=w.rest
   const motion=restInput(w,{},dt)
   if(!w.rest&&!current.rising&&r)r.missed=true
   w.step(motion,dt)
   return true
}
function finish(w){
   w.rest=null;w.poseAt=null;w.idle=0;w.stretchAt=21.38
}
export function restInput(w,input,dt){
   const r=w.rest
   if(!r)return input
   const {b}=r
   if(r.via&&r.via.distanceTo(w.at)<.033)r.via=null
   const target=r.via||r.target
   const turn=delta(b.a-w.heading)
   const since=w.clock-r.start
   if(!input.amount)r.free=true
   if(input.amount>.068&&(r.free||since>1.981)){
      r.rising=true
      if(!r.exit&&cos(input.heading-b.a)<-.286&&r.t>1.)r.exit=delta(input.heading-b.a)
   }
   if(r.stage!==2&&r.rising){finish(w);return input}
   const dx=target.x-w.at.x,dz=target.z-w.at.z,d=hypot(dx,dz)
   // Look across the shoulder while the last approach step is still
   // loaded. The sternum follows the eyes and leads the supporting foot.
   const signal=(1-ease(d,.016,.057))*clamp(turn*.864,-1,1)
   r.glance=lerp(r.glance||0,signal,1-Math.exp(-7.93*dt))
   r.shoulders=lerp(r.shoulders||0,r.glance,1-Math.exp(-9.38*dt))
   if(r.stage===0){
      const yaw=atan2(dx,dz)
      // The ordinary motor supplies the braking stride and turn in place.
      // Leave room for its foot to plant before the last backward step.
      if(d>.011&&since<5.3){
         const dir=abs(delta(yaw-w.heading))
         const amount=clamp((d-.0006)*21.636,.368,.943)*(1-smooth(.343,1.423,dir))
         return {amount:max(.0182,amount),heading:yaw,pivot:amount<.036}
      }
      r.stage=1
   }
   if(r.stage===1){
      if(abs(turn)>.001)return {heading:b.a,amount:.29,pivot:true}
      if(w.active||w.idle<.234||w.settle>.008)return {}
      const [x,z]=b.local(w.at)
      if(z>.139||z<.076||abs(x)>.085){finish(w);return {}}
      r.stage=2;r.x=x;r.z=z;r.t=0;r.lead=w.boy?1:-1
   }
   let then=r.t
   if(!r.rising){
      r.t=min(duration,r.t+dt*(w.boy?1.083:1.))
      if(r.t===duration)r.wait+=dt
   }else{
      r.t=max(0,r.t-dt*(w.boy?1.286:1.163))
      if(r.t===0)finish(w)
   }
   for(const [t,s] of (r.rising?[[.389,-r.lead],[.064,r.lead]]:[[.372,r.lead],[.731,-r.lead]])){
      if(r.rising?then>t&&r.t<=t:then<t&&r.t>=t){
         w.touch++
         w.impact={t:w.clock,speed:.68,gather:true,side:s,kind:b===benches[0]?'turf':'flagstone'}
      }
   }
   return {}
}
export function cameraRest(w,look,tilt,dt,override){
   const r=w.rest
   if(!r)return [look,tilt]
   if(override)r.pan=false
   if(!r.pan)return [look,tilt]
   // Keep the initial side of the camera. Moving the stick or dragging at
   // any time cancels this gentle framing assist.
   const yaw=r.b.a+PI+(r.u<0?.586:-.586)-(r.exit||0.)*(1.-ease(r.t,.15,2.161))
   const factor=(1-Math.exp(-dt*2.12))*smooth(.0,.58,w.clock-r.start)
   return [look+clamp(delta(yaw-look)*factor,-1.68*dt,1.68*dt),lerp(tilt,.146,factor)]
}
const pulse=(t,a,b)=>t>a&&t<b?sin(PI*(t-a)/(b-a))**2:0
// The gait solver keeps its original two ground contacts throughout the
// pause. This reversible motion transfers each foot to a second contact,
// the weight to the seat, and finally releases the heels in alternation.
export function seatedFrame(w){
   const r=w.rest,source=w.balance
   if(!r||r.stage!==2){w.poseAt=null;return source}
   const {b,t,x,z,wait}=r
   const {boy,clock,actor}=w,m=actor.m
   const settle=ease(t,.757,1.472),rest=ease(t,1.297,2.09)
   const hinge=pulse(t,.491,1.624)
   const sitting=ease(t,.816,1.498),dip=pulse(t,1.29,1.723)
   const plant=ease(t,.01,.776)
   const crossed=ease(t,.12,.698)
   const slip=ease(t,1.373,1.857)
   const leave=r.rising?ease(t,1.47,2.14):1
   const swing=leave*ease(wait,.105,1.113)
   const rate=boy?3.107:3.693
   const wistful=.5+.5*cos(1.43*wait+.254*sin(.97*wait))
   const tilt=bell(wait-2.41,.954)+bell(wait-10.7,.914)
   const sky=b===benches[2]||b===benches[3],water=b===benches[1]
   r.lift=(sky?-.162-.06*cos(wait*1.329):water?.133+.037*tilt:.014)*rest
   const forward=.0627
   const bay=lerp(lerp(z,forward,crossed),.0161,settle)-.0036*slip
   const shift=.021*(pulse(t,.033,.399)-pulse(t,.368,.736))*r.lead
   const q=b.sample(x,bay)
   w.poseAt=w.at.clone().lerp(q,ease(t,0,.157))
   const rock=sin(1.713*clock+(boy?.653:0))
   const head=ease(t,.2,1.27)
   const rotation=source.rotation.clone().slerp(euler(.058*hinge-.033*rest,.038*rest*rock,.036*shift),crossed)
   const hipsX=lerp(source.x,-shift+.009*rest*rock,crossed)
   const hipsZ=lerp(source.z,.014*hinge+.008*sin(clock*1.916)*rest,crossed)
   const foot=source.foot.map((f,i)=>{
      const s=both[i],one=s===r.lead
      const mark=w.feet[i]
      const a=one?.047:.387,d=one?.389:.724
      const u=ease(t,a,d),air=pulse(t,a,d)
      const stride=s*(boy?.0117:.0084)
      const aim=forward+s*(boy?.0058:-.0041)
      const pos=mark.mark.clone().lerp(b.sample(x+stride,aim),u)
      const yaw=lerp(delta(mark.yaw-w.heading),s*(boy?.204:.103),u)
      const local=pos.sub(w.poseAt).multiplyScalar(10).applyQuaternion(euler(0,-w.heading))
      const heel=.132*air-.057*pulse(t,d-.115,d+.054)
      const away=rollSole(boy,local,yaw,heel,.074*air)
      const free=ease(t,one?1.031:1.105,one?1.531:1.667)
      const kick=.521*(1-slip)+(.19+.76*wistful)*swing*sin(rate*wait+.359*cos(1.76*wait)+(one?0:2.824))
      const step=(boy?.072:.091)+kick*(boy?.087:.096)
      const knee=(boy?.285:.2625)
      const spin=.174-.374*step+.107*cos(wait*rate+s)*swing
      const target=V(s*(boy?.139:.079)+.007*rock,.188+.042*step+.651*step*step-(boy?.002:0),knee+step)
      away.goal.lerp(target,free)
      away.axis.slerp(euler(spin,s*(boy?.199:.075),-.067*s),free)
      away.pitch=lerp(heel,spin,free)
      return away
   })
   let y=lerp(source.y,m.seat*unit-.041,crossed)-.037*hinge
   y=lerp(y,(boy?.472:.499)+.004*rock-.007*dip,sitting)
   const length=(m.seat-m.ankle)*unit-.0006
   for(let [i,s] of both.entries()){
      const p=foot[i].goal,a=V(s*m.hip*unit,0,0).applyQuaternion(rotation)
      const span=(p.x-hipsX-a.x)**2+(p.z-hipsZ-a.z)**2
      y=min(y,p.y-a.y+sqrt(max(.0,length*length-span)))
   }
   r.weight=sitting;r.relax=rest;r.hinge=hinge;r.back=plant
   r.tilt=rock;r.heel=shift;r.tired=tilt*leave*rest
   r.look=swing*sin(.798*wait+.814*sin(.624*wait))
   r.focus=settle;r.bend=head
   return {...source,x:hipsX,y,z:hipsZ,foot,rotation}
}
// A small recoil through the spine and an anticipatory chin tuck. Their
// hands brace beside the thighs before they relax and watch the courtyard.
export function seatedUpper(w,p,n){
   const r=w.rest
   if(!r)return
   const glance=r.glance||0,turn=r.shoulders||0
   n.head.rotation.y+=.391*glance
   n.head.rotation.x+=.134*abs(glance)
   n.waist.rotation.y+=.228*turn
   n.waist.rotation.z+=.062*turn
   p.look.x+=.478*glance
   if(r.stage!==2)return
   const {weight,relax,hinge,tilt,look,tired,back,heel}=r
   const bend=hinge*(r.rising?.506:.403)
   const stretch=(w.boy?.178:.088)*relax+.059*relax*tilt+.14*tired
   n.waist.rotation.x+=bend+stretch
   n.waist.rotation.y+=.233*look-.104*hinge*r.lead
   n.waist.rotation.z+=heel*3.1+.039*look
   n.head.rotation.x+=r.lift-.43*bend-.036*relax+.076*tired+.058*tilt*weight
   n.head.rotation.y+=.238*look+.177*hinge*r.lead
   n.head.rotation.z+=.088*tilt*relax+.054*tired
   p.look.x+=.353*look+.131*hinge*r.lead
   p.look.y+=.223*relax-1.18*r.lift-.621*tired
   p.life.y+=.206*relax
   const rise=ease(r.t,.318,1.191)
   for(const s of both){
      const up=n['arm'+s],fore=n['elbow'+s],hand=n['hand'+s]
      const m=clamp(.719*rise+.281*weight)
      const joints=[up,fore,hand],q=joints.map(j=>j.quaternion.clone())
      const bag=w.boy&&s>0
      const inline=loc(up)
      const seat=V(s*(bag?.273:.231),max(.531,inline.y-.327),.041+.072*hinge)
      const knee=loc(n['knee'+s])
      const rest=V(knee.x+s*(w.boy?-.006:.016),knee.y+(w.boy?.118:.183),knee.z-(w.boy?.082:.108)+.012*s*look)
      if(!w.boy&&s===1){rest.z+=.029;rest.x+=.007;rest.y-=.004}
      if(w.boy&&s===-1){rest.z-=.037;rest.x+=.012;rest.y+=.004}
      const easeIn=ease(r.t,bag?1.135:1.319,bag?1.73:2.026)
      const reach=seat.lerp(rest,easeIn)
      reach.y+=.052*sin(PI*easeIn)
      reach.x+=s*(.036*sin(PI*easeIn)+.055*hinge)
      if(bag)reach.z+=.129*(1.-easeIn)
      const len=fore.position.length()+hand.position.length()-.0014
      const to=reach.sub(inline).clampLength(0,len).add(inline)
      const palm=euler(-.21-.055*hinge,.171*s,-.047*s).slerp(euler((w.boy?-1.337:-1.388)+.058*tired,-.091*s,-s*.034).multiply(euler(0,-s*1.379)),easeIn)
      arm(p,s,to,palm,.031,V(s*.381,-.894,-.645))
      for(let j=0;j<3;j++)joints[j].quaternion.slerp(q[j],1.-m)
   }
}
export function seatedKit(w,p,n){
   const r=w.rest
   if(!r||r.stage!==2)return
   const {weight,relax,hinge,look}=r
   const t=w.clock
   p.uniforms.padSeat.value.set(0,.391,(.0365-r.b.local(w.poseAt)[1])*10,weight)
   if(w.boy){
      const pouch=n.pouch
      pouch.position.x+=.062*weight+.019*hinge
      pouch.position.y+=.061*weight
      pouch.position.z+=.112*weight
      pouch.rotation.y-=.761*weight
      pouch.rotation.z-=.143*hinge
   }else{
      for(const s of both){
         const az=.089*sin(t*2.13+.42*s)
         const last=n['braid'+s+'_0']
         last.rotation.x-=.242*hinge+.113*weight
         last.rotation.z+=.094*look+relax*(az-.108*s)
      }
      n.stone.rotation.x-=.213*hinge+.116*weight
   }
}
