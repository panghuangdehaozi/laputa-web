import {climb} from './登机.js'
import {T,V,both,clamp,smooth,bell} from '../旅人/pattern.js'
import {reset,placePlayer,arm,ankle,carry,flutter,euler,loc,dab} from '../旅人/pose.js'
import {grip,stick,elbowBias} from './handles.js'
import {aircraftScale as K} from './flapter.js'
const {sin,cos,max,sqrt}=Math
function handle(p,s,center,axis,fingers,g=1,roll=0,tension=0){
 const z=axis.clone().normalize(),y=fingers.addScaledVector(z,-fingers.dot(z)).negate().normalize()
 const x=V().crossVectors(y,z).normalize()
 const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x,y,z)).multiply(euler(0,0,-s*((p.m.boy?.144:.451)+(.027*roll*s+tension))))
 const wrist=center.clone().sub(V(-s*.03555,-.04981,.002).multiplyScalar(p.m.boy?1:.967/1.065).applyQuaternion(q))
 // Keep the downhill sleeve inside the bronze rail while the body
 // counters a bank. The contact axis remains fixed through the motion.
 const aim=elbowBias(p.m.boy,s,roll)
 aim.x+=s*tension*(p.m.boy?.73:1.)
 aim.z-=.68*tension
 // Under load the scapula rides up and back before the elbow folds
 // shut. The sleeve cap blends to the sewn-in socket at the armhole.
 if(p.m.boy){
    const humerus=p.link['arm'+s]
    const load=max(0,.163-loc(humerus).distanceTo(wrist))
    const travel=1.195*load*load/(load+.0036)
    humerus.position.addScaledVector(V(-s*.19,.52,-.824),travel)
 }
 arm(p,s,wrist,q,g,aim)
}

// Same two rigged bodies as the travellers. Hands, cushions, stirrups and
// steering pivot are measured in the airframe's local coordinate system.
export function seat(p,state,t,partner=null,dt=0){
 const {bank,control,steer,power,phase}=state,n=reset(p),boy=p.m.boy
 const sway=(.237*sin(phase*2-.91)+.16*sin(phase-1.07))*power
 const turn=clamp(bank*1.31,-.58,.58)
 // Follow the disembarking partner without snapping from left to
 // right as they cross the stern. Release the look on the next takeoff.
 let glance=0
 if(partner){
    const rel=V().subVectors(partner,state.at).applyQuaternion(state.rotation.clone().invert())
    const range=Math.hypot(rel.x,rel.z)
    const near=1-T.MathUtils.smoothstep(range,.56,1.51)
    glance=.677*near*rel.x/Math.max(.23,range)
 }
 p.glance=T.MathUtils.damp(p.glance||0,glance,4.29,Math.min(dt,.1))
 // Follow the person stepping up. The seated companion sees the boot
 // first, then the face rising past the sill. Return to the controls as
 // the latch closes, well before the automatic flight path takes over.
 const u=state.board&&state.board.boy!==boy?state.board.phase:-5
 const welcome=smooth(.319,1.76,u)*smooth(5.824,4.399,u)
 const greet=bell(u-2.18,.582)
 const note=bell(u-4.17,.733)
 const horizon=(boy?.29*steer+.086*sin(.76*t):.376*sin(.82*t+cos(t*.348))+.224*turn)+p.glance
 const look=T.MathUtils.lerp(horizon,boy?-.962-.118*greet:-.892+.517*greet,welcome)
 const load=boy?state.pilotLoad:state.passengerLoad
 const surge=load?.z||0,swayOut=load?.x||0,bump=load?.y||0
 const brace=-(boy?.118:.181)*surge+(boy?.112:.151)*bump
 const lean=brace+(boy?.116:.057)+.059*power+.011*sin(t*3.85)+.011*sway+.046*control+
    welcome*(boy?-.046:.049)+.042*note
 const hip=V(0,boy?.282*K+.072:.349*K+.117,(boy?-.271:-1.072)*K)
 p.uniforms.padSeat.value.set((boy?.282:.349)*K+.0001,(boy?-.282:-1.102)*K,1,1)
 n.hips.position.copy(hip);n.hips.rotation.set(.028,0,-bank*.091)
 n.waist.rotation.set(lean,steer*.053+.011*sin(t*1.736)-swayOut*.053,-turn*(boy?.16:.229)-.009*sway+swayOut*(boy?.092:.141))
 n.head.rotation.set(-.037-.52*lean+.041*sin(1.59*t)-.014*sway+.057*control+.096*bump,look,-.194*bank+.016*cos(t*1.46)-.082*swayOut)
 if(welcome){
    n.waist.rotation.y-=welcome*(boy?.261:.135)
    n.waist.rotation.z+=welcome*(boy?.043:.069)
    n.head.rotation.z+=.067*welcome
    n.head.rotation.x+=.246*note-.101*greet+.095*bell(u-1.591,.218)
 }
 p.look.set(1.86*look+.414*sin(t*1.88),.41+.47*cos(t*.87),dab((t+(boy?.94:.13))%4.13,2.51,.184),boy?.49:.884)
 p.life.set(.066+.194*power,.42+.194*power,.026,.106+.052*cos(2.4*t))
 p.look.y-=.468*note-.229*greet
 p.look.z=max(p.look.z,.94*bell(u-1.63,.107))
 p.life.y+=.549*greet
 for(let s of both){
    const slope=.104,shoe=boy?.104375:.0845
    const floor=((boy?-.112:-.079)+.03588+slope*(boy?.048:.055))*K
    ankle(p,s,V(.128*s*K,floor+shoe*sqrt(1+slope*slope),(boy?-.057:-.863)*K),euler(Math.atan(slope),s*.071,0,'XYZ'),.19)
    const {center,axis}=grip(boy,s)
    if(boy){
      const q=euler(...stick(control,steer,'cruise')),p0=V(0,.118,.116)
      center.sub(p0).applyQuaternion(q).add(p0).multiplyScalar(K)
      handle(p,s,center,axis.applyQuaternion(q),V(.04*s,-.163,1).applyQuaternion(q),1,bank,.132*control+.15*steer*s+brace*.343)
    }else handle(p,s,center.multiplyScalar(K),axis,V(.04*s,-.172,1),1,bank,.268*brace)
    const slack=clamp(.596+.309*cos(3.941*t+s)+.077*sin(phase*.5)-.31*power-.46*Math.abs(brace))
    for(let j of [0,3]){
       const key='finger'+s+'_'+j
       n[key+'b'].rotation.z+=s*slack*(j===0?.194:.101)
       n[key+'c'].rotation.z+=s*slack*(j===0?.246:.143)
    }
    n['thumbTip'+s].rotation.x+=.138*slack
 }
 flutter(p,t,.236+.764*power,bank,0,lean)
 carry(p,0,power*.071)
 if(boy){
    n.nape.rotation.x+=.065*power
    n.pouch.rotation.z+=.023+.043*turn-.124*swayOut
    n.pouch.userData.slingAir=1
 }else{
    n.stone.rotation.z+=.266*turn-.139*swayOut
    for(let s of both){
       for(let i=0;i<7;i++){
          const strand=n['braid'+s+'_'+i],end=i/6
          strand.rotation.x+=end*(.072*surge-.046*bump)
          strand.rotation.z+=.041*turn+.081*end*swayOut+.039*sin(t*5.823-i*.765-.117*s)*end
       }
    }
 }
 if(state.board?.boy===boy)climb(p,state.board,t)
 placePlayer(p)
}
