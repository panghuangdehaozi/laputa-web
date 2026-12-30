import {T,V,unit,both,smooth,clamp,lerp,bell,tau} from './pattern.js'
import {laySling} from './sling.js'
import {grasp} from './sleeves.js'
const {cos,sin,PI,abs,min,max,sqrt,atan2}=Math
const down=V(0,-1,0)
const quat=()=>new T.Quaternion()
export const euler=(x=0,y=0,z=0,order='YXZ')=>quat().setFromEuler(new T.Euler(x,y,z,order))
export const loc=o=>o.getWorldPosition(V()),ori=o=>o.getWorldQuaternion(quat())
const point=p=>p.isVector3?p:V(...p)
const project=(v,n)=>v.clone().addScaledVector(n,-v.dot(n))
// Solve a two-link chain in the character's local performance space. The
// anatomical bend plane is chosen explicitly even on a nearly straight limb.
export function reach(a,b,end,target,pole,tip){
 let p=loc(a),to=point(target).clone().sub(p),l=to.length(),r=b.position.length(),s=end.position.length()
 let d=clamp(l,abs(r-s)+.000025,r+s-.000002),dir=to.normalize()
 let bend=project(point(pole),dir).normalize()
 if(bend.lengthSq()<.9)bend=project(V(0,0,1),dir).normalize()
 let k=(r*r-s*s+d*d)/(2*d)
 const v=dir.clone().multiplyScalar(k).addScaledVector(bend,sqrt(max(0,r*r-k*k)))
 let w=dir.clone().multiplyScalar(d).sub(v)
 const base=ori(a.parent).invert()
 const upper=v.normalize().applyQuaternion(base)
 a.quaternion.setFromUnitVectors(down,upper)
 let lower=w.normalize().applyQuaternion(base).applyQuaternion(a.quaternion.clone().invert())
 b.quaternion.setFromUnitVectors(down,lower)
 if(tip)end.quaternion.copy(ori(b).invert().multiply(tip))
 return abs(l-d)
}
export function reset(p){
 let n=p.link
 // Three keeps the last Euler rotation order after quaternion.identity().
 // Restore each joint's authored convention so restarts and out-of-order
 // samples agree even when they follow a different exercise.
 for(let j of p.nodes)j.rotation.set(0,0,0,/^(hips|waist|head)$/.test(j.name)?'YXZ':/^arm/.test(j.name)?'ZXY':'XYZ')
 n.root.position.set(0,0,0)
 for(const s of both)n['arm'+s].position.copy(n['socket'+s].position)
 n.hips.position.set(0,p.m.seat*unit,0)
 if(n.pouch){n.pouch.userData.sling=null;n.pouch.userData.claspYaw=0;n.pouch.userData.pullGrip=0;n.pouch.userData.slingAir=0;n.pouch.userData.snug=0}
 if(n.stone){
    const socket=n.stone.userData.hook??=n.stone.position.clone()
    n.stone.position.copy(socket)
    n.stone.rotation.x=-.121
 }
 if(p.uniforms.rising){
    const rise=p.uniforms.rising.value
    rise.x=rise.y=rise.w=0
    if(!n.stone)p.uniforms.jewel.value.w=0
 }
 p.look.set(0,0,0,.79);p.life.set(0,0,0,0)
 p.uniforms.padSeat.value.w=0
 p.uniforms.kneeLoad.value.set(0,0)
 p.uniforms.clothFlow.value.set(0,0,0,Number(p.m.boy))
 p.error=0
 return n
}
export function placePlayer(p,at=V(),q=quat()){
 if(p.m.boy)laySling(p.link)
 p.link.root.position.copy(at);p.link.root.quaternion.copy(q)
 p.link.root.updateMatrixWorld(true)
 if(p.link.stone){
   const stone=p.link.stone.localToWorld(V(0,-.0348,0))
   p.uniforms.jewel.value.set(stone.x,stone.y,stone.z,.525+p.life.w)
 }
 p.uniforms.toStage.value.copy(p.link.root.matrixWorld)
 p.uniforms.fromStage.value.copy(p.link.root.matrixWorld).invert()
 for(let [j,s] of both.entries()){
    const leg=p.link['shoe'+s],pt=leg.localToWorld(V(0,-p.m.ankle*unit,.048))
    p.body.footprints[j].set(pt.x,pt.y,pt.z,.91)
 }
 p.body.refresh()
}
export function ankle(p,s,target,rotation=euler(),open=.112,kneeAz=null){
 let n=p.link
 // Rotate the free knee in the plane of travel. A fixed pole opened
 // wider at toe-off causes the knee to wing out as the shin folds.
 const leg=n['leg'+s]
 const pole=kneeAz===null?V(s*open,.2,1):
    target.clone().sub(loc(leg)).cross(V(cos(kneeAz),0,-sin(kneeAz))).normalize()
 let err=reach(leg,n['knee'+s],n['shoe'+s],target,pole,rotation)
 p.error=max(p.error,err)
}
export function arm(p,s,target,rotation,amount=.92,pole=V(s*.43,-1,-.43)){
 let n=p.link
 let err=reach(n['arm'+s],n['elbow'+s],n['hand'+s],target,pole,rotation)
 p.error=max(p.error,err);grasp(n,s,amount)
}
export const dab=(t,a,w=.15)=>{let k=(t-a)/w;return smooth(-.47,-.049,k)*(1-smooth(.013,.57,k))}
export function flutter(p,t,wind=0,bank=0,step=0,lean=0){
 const n=p.link
 const u=t+(p.m.boy?.37:0)
 p.uniforms.clothFlow.value.set(wind,step,u,Number(p.m.boy))
 let cycle=u%10.61
 p.look.z=clamp(dab(cycle,1.74)+dab(cycle,5.82,.173)+dab(cycle,8.96,.122)+dab(cycle,9.23,.104))
 // The peak shadows the pilot's fringe. Exposed wisps lift from the
 // forehead before the heavier lengths of hair have time to respond.
 for(let i=2;i<=(p.m.boy?6:8);i++){
    const flow=(.128*step+wind)*(p.m.boy?.38:1)
    const at=t-.019*(8-i),swirl=sin(12.83*at+2.21*i)+.63*cos(17.491*at-.562*i)
    n['lock'+i].rotation.set(-flow*(.068+.034*swirl),.046*flow*swirl+.036*bank,flow*(.039*sin(6.814*at-i*.71)+.035*swirl)+.041*bank,'ZXY')
 }
 if(!p.m.boy){
   for(let s of both){
     let prev=0,prevZ=0,prevY=0
     for(let i=0;i<=6;i++){
       // One gust, two slightly different travel times. Use absolute
       // bend, lateral swing and twist, then apply the differences to the
       // chain. The woven sections retain a common tangent at the joins.
       const f=i/6,x=t-i*(.0287+.0033*s)-.018*s,v=wind*(1-.063*i)
       const tip=f*f,eddy=wind*(.38+.62*f)
       // Release a distinct second bend as the ribbon comes out of
       // the turning air. Keep the nape and shoulders planted.
       const lash=wind*tip*(.262*sin(7.267*t-5.847*f+1.52*s)+.137*sin(5.14*t-3.846*f-.959*s))
       // Advect a gust from the nape to the loose ends. The heavy
       // plait has a slower second mode than the flyaway ribbon.
       const delay=t-(.246+.031*s)*f
       const gust=wind*(sin(4.221*delay-.19*s)+.54*sin(3.387*delay+1.27*s+.39*sin(1.749*delay)))
       const curl=eddy*sin(6.023*delay-3.713*f+.613*s+.914*sin(2.494*delay))
       const across=sin(8.67*x+1.358*s)+.53*sin(13.184*x-.761*s)+.392*cos(4.21*x+.37*s)
       // The middle of a heavy plait is slower to take the shape of a
       // crosswind. A return travels from the free end into the weave
       // after the rider has already steadied her head.
       const loading=wind*wind
       const echo=loading*(.358*sin(4.341*delay-1.381*s-.573)*sin(PI*f)
                      +.192*cos(5.174*t+.437*s+.894*f)*sin(2.*PI*f))
       const bend=echo+lash+v*(1.343+.076*sin(10.97*x+1.1*s)+.115*sin(6.86*x+.531*s)+.046*cos(17.24*x))+
           (.076+.231*f)*eddy*across+.176*gust*(.47+.53*f)+.282*curl*f+
           .177*eddy*sin(7.114*x-3.83*f+1.282*s+.381*sin(4.*t))+
           .094*eddy*f*cos(5.813*x-4.47*f-.879*s)+.108*step*(.77+sin(6.64*x+s*.641))+.023*sin(3.4*x+s)-lean*.29
       const roll=-.476*lash+.153*loading*sin(1.492*PI*f)*sin(5.718*delay+.718*s)+s*(.008+.278*v+.081*f*(1.-Math.min(1,wind)))+bank*.26+.217*f*gust+.149*f*curl+.031*sin(3.17*x+.31*s)+.066*step*cos(5.39*x)+
           eddy*(.068*sin(5.21*x-.99*s)+.159*tip*cos(13.22*x+2.01*s)+.106*f*sin(8.14*x-2.39*f+1.32*s))
       const spin=(.042+.169*f+.586*tip)*wind*(.82*sin(7.741*x+1.114*s)+.38*cos(14.77*x-1.23*s)+.11*s)+
           bank*.214*f+step*(.019+.088*tip)*cos(5.48*x+1.296*s)
       n['braid'+s+'_'+i].rotation.set(bend-prev,spin-prevY,roll-prevZ,'ZXY')
       prev=bend;prevZ=roll;prevY=spin
     }
     // A narrow folded ribbon turns faster than the whole plait.
     // The two hems turn at slightly different instants about the knot.
     for(let l of both){
       const at=t-.261-.019*s-.012*l
       const travel=.692*sin(10.7*at+2.11*s+1.732*l)+.311*cos(14.13*at+2.711*l-.976*s)
       const flick=.747*sin(16.233*at+.836*s+1.851*l)+.33*sin(23.38*at+.68*l-s*1.343)
       const amp=.126+.861*wind+.143*step
       n['braid'+s+'_loop'+l+'_6'].rotation.set(
         amp*(.313*flick+.18*travel)-.051*bank,
         l*(.084*wind+amp*(.223*travel+.123*flick)),
         l*amp*(.181*travel+.129*flick)+.057*bank,'ZXY')
     }
     for(let j=0;j<3;j++){
       const loose=n['braid'+s+'_tail'+j+'_6']
       const u=t-.253-.019*s-.031*j,side=(j-1)*s
       const k=(.173+1.076*wind+.149*step)*(j===1?.592:1)
       const flag=sin(14.947*u+1.92*s-1.206*j)+.42*sin(22.628*u+2.703*j-.86*s)
       const down=sin(7.281*u+1.714*j-s)+.423*cos(16.8*u+1.871*s+2.03*j)
       loose.rotation.set(k*(.214*flag+.231*down)+.151*wind+.067*bank,
          k*(.221*flag-.183*side)+.141*bank,
          k*(.112*down+.164*side+.068*flag), 'ZXY')
     }
   }
   const wave=.48*sin(12.58*t-.49)+.35*sin(7.68*t-1.42)+.16*cos(18.77*t)
   n.stone.rotation.set(-0.121-wind*(.462+.341*wave)-.133*step*abs(sin(t*6)),
     -.15*bank+.227*wind*cos(11.73*t),.554*bank+.219*step*sin(t*5.9)+wind*(.213*cos(t*10.47)+.106*sin(t*7.71)))
 }else{
   // The coat collar lifts the pilot's nape as he tilts his head back.
    // Light tips ride the slipstream while the roots stay under the band.
    n.nape.rotation.x=.099*smooth(.014,.176,-n.head.rotation.x)+wind*(.032+.013*cos(t*13.11))
    n.pouch.rotation.set(.051*wind+.088*step*sin(5.63*t-.61),-.036*bank,.037*wind*(.8+sin(12.3*t))+.083*step*(1+cos(t*5.63)))
 }
}
// The binding slides around the hip as the pilot rises. Under load the
// gusset is next to the thigh, on foot the sling settles behind the hip.
// Both leather end loops are weighted to the bag's moving suspension.
export function carry(p,u=1,lag=0){
 if(!p.m.boy)return
 const n=p.link.pouch
 // The reference-size satchel is shared by the wardrobe, flight and lighting poses.
 n.scale.setScalar(1.092)
 const x=lerp(9.5,-7.11,u)+8.33*sin(u*PI)
 n.position.set((62+x)*unit,(33+.86-2.3*u+lag*1.63)*unit,(-10-22.81*u)*unit)
 n.rotation.y+=.23+.951*u
 // As the front grip clears the rail the pouch drops to the side,
 // drawing the last length of the sling into tension.
 const relax=smooth(.397,.983,u)
 n.position.x+=15.21*unit*relax
 n.position.y-=1.28*unit*relax
 n.position.z+=14.78*unit*relax
 n.rotation.y-=0.565*relax
 n.rotation.z+=.025
}
