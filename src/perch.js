import * as T from 'three'
const {sin,cos,min,max,PI}=Math
const {lerp,smoothstep:smooth}=T.MathUtils
const V=(...p)=>new T.Vector3(...p)
const Y=V(0,1,0)
const cuff=[-.011,-.168,-.638,-1.327,-2.044,-2.419,-2.318]
const shoulder=V(.351,.888,.016)
const up=V(0,1,0)
const turn=(a,b,t)=>a+Math.atan2(sin(b-a),cos(b-a))*t

// The foot frame comes from the curved palm, after every arm joint has
// turned. The bird stays on the moving hand even through the settling nod.
function fromHand(hand,trunk){
  let p=V(-.013,-.143,.084),v=V(0,0,1)
  for(let bone=hand;bone!==trunk;bone=bone.parent){
     p.applyQuaternion(bone.quaternion).add(bone.position)
     v.applyQuaternion(bone.quaternion)
  }
  return [p,v.normalize()]
}
export function friendship(n,air,index){
 let clock=-1,quiet=.0,interest=.0
 const buffer=[V(),V(),V(),V(),V()]
 const group=buffer.map((_,i)=>i<3?n['sleeve1_'+(i*2+2)]:n.hand1)
 let lift=0,reach=0,glance=0,onPalm=0
 // Do not offer a hand into a wall or hedge. Look along the future
 // reach of the arm before committing to the gesture.
 function room(a,p){
   const s=sin(a),c=cos(a)
   for(let [x,z,y] of [[.76,.46,2.06],[.8,.91,2.32],[.84,1.33,2.52],[.63,.76,3.11]]){
      if(air.at(p.x+x*c+z*s,p.y+y,p.z+z*c-x*s)<.584)return false
   }
   return true
 }
 function begin(dt,observer,p,heading,watching,turning){
    if(quiet>0)quiet=max(0,quiet-dt)
    if(clock>=0){
       clock+=dt
       if(clock>8.54){clock=-1;quiet=19+index*.84}
    }
    if(clock<0){
       let d=observer.position.distanceTo(p)
       if(!turning&&observer.isCamera&&watching&&quiet===0&&d>2.47&&d<6.037)interest+=dt
       else interest=max(0,interest-dt*4)
       if(interest>1.143){
          interest=0
          if(room(heading,p))clock=0
          else {quiet=.19;interest=.902}
       }
    }
    reach=smooth(clock,.312,2.106)*(1.-smooth(clock,6.874,8.49))
    glance=smooth(clock,.076,1.06)*(1.-smooth(clock,6.54,7.933))
    onPalm=smooth(clock,2.25,3.17)*(1.-smooth(clock,5.72,6.64))
    lift=sin(PI*onPalm)
    return clock>=0
 }
 function eyes(eye,bow,lean){
    const target=.88-.29*onPalm+.126*lift
    const nod=.177*smooth(clock,3.55,4.13)*(1.-smooth(clock,4.38,5.08))
    const angle=lerp(.286,.708,onPalm)-.171*lift+nod
    return [lerp(eye,target,glance),lerp(bow,angle,glance),lerp(lean,-.126-.102*onPalm,glance)]
 }
 function offer(){
   if(reach<.0001)return
   let settle=smooth(clock,2.963,3.224)*(1.-smooth(clock,3.224,3.51))
   const movement=.024*settle+.019*sin(clock*3.73)-.053*onPalm
   for(let j=0;j<7;j++){
      const a=n['sleeve1_'+j].rotation
      const dx=cuff[j]-(j?cuff[j-1]:0)
      const swing=j===0?.263:j===3?-.092:j===5?-.146:0
      const age=j*.031
      const t=smooth(clock,.312+age,1.919+age)*(1.-smooth(clock,6.862+age,8.277+age))
      a.set(lerp(a.x,dx+(j===0?movement:0),t),lerp(a.y,j===3?.096:0,t),lerp(a.z,swing,t),'ZXY')
   }
   const a=n.hand1.rotation
   a.set(lerp(a.x,.854-.537*movement,reach),lerp(a.y,-.058,reach),lerp(a.z,.092,reach),'ZXY')
 }
 function bird(time,sway){
   const t=clock,rest=-1.21+.369*sin(time*.92)
   let p=n.perch
   const open=smooth(t,2.036,2.388)*(1.-smooth(t,3.026,3.336))
             +smooth(t,5.52,5.97)*(1.-smooth(t,6.46,6.844))
   const leap=t<4?1:-1
   const prepare=smooth(t,1.382,2.196)*(1.-smooth(t,6.579,7.266))
   const back=smooth(t,3.65,5.411)
   const [goal,tip]=fromHand(n.hand1,n.trunk)
   p.position.copy(shoulder).lerp(goal,onPalm)
   // A short hop, a hover before the toes touch and a higher return arc.
   const k=lift*(leap>0?1:1.163)
   p.position.x+=k*(leap>0?.139:.347)
   p.position.y+=k*(.426-.071*cos(PI*onPalm))+.017*open*lift*sin(51.*t)
   p.position.z+=k*(.087+.056*cos(PI*onPalm))
   const aim=turn(.369,-2.77,back)
   let yaw=turn(rest,aim,prepare)
   yaw+=onPalm*(.234*sin(t*2.55)-.198)
   const beat=sin(52.24*t+.639*sin(12.79*t))
   const load=sin(PI*smooth(t,2.,2.31))+sin(PI*smooth(t,5.42,5.74))
   const slope=V(0,1,0).lerp(tip,onPalm).normalize()
   p.quaternion.setFromUnitVectors(up,slope).multiply(new T.Quaternion().setFromAxisAngle(Y,yaw))
   n.finch.position.y=.051-.022*load-.023*open
   n.finch.rotation.x=.041*sin(time*3.69)+.051*sway+.228*load+open*(.147-.215*leap*cos(PI*onPalm))
   let chirp=max(0,sin(time*1.13-.6))**9*(1.-open)
   const tune=sin(PI*smooth(t,3.49,4.47))*(.32+.68*max(.0,sin(24.*t)))
   chirp=max(chirp,tune)
   const ruffle=max(0,cos(time*.943+.471*sin(time*.64)))**19
   n.warble.rotation.x=chirp*(.363+.147*sin(time*29.4))
   for(let s of [-1,1]){
      const twitch=ruffle*(.374+.186*sin(time*24.1)),flap=open*(.17+.918*beat)
      let wing=n['winglet'+s]
      wing.rotation.set(lerp(twitch*.719,.159+.096*cos(52.24*t),open),-s*lerp(twitch*1.49,1.426,open),s*lerp(twitch*.39,flap,open),'ZXY')
      wing.scale.set(1,1,1+.406*open)
   }
   n.birdhead.rotation.set(.14*sin(time*3.4)-.289*chirp-.158*onPalm,.36*sin(time*1.97)+.36*sin(time*.73),.155*sin(time*1.54))
   if(reach>.001){
      n.hand1.updateWorldMatrix(true,false)
      for(let j=0;j<buffer.length;j++){
         let q=buffer[j]
         q.set(0,j===4?-.383:j===3?-.176:-.09,j===4?.052:0)
         q.applyMatrix4(group[j].matrixWorld)
      }
   }
 }
 function distance(x,y,z){
    if(reach<.001)return 1.875
    let d=1.875
    for(let pt of buffer)d=min(d,Math.hypot(x-pt.x,y-pt.y,z-pt.z)-.207)
    return d
 }
 return {begin,eyes,offer,bird,distance,get timing(){return clock}}
}
