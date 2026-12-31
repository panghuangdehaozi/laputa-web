import {Vector3} from 'three'
import {squirrel,stride,bound} from './狐松鼠.js'
import {hilltop,causeway,knoll,crest,towerAxis,missingTile} from './水系.js'
import {dew} from './雨幕.js'

const {min,max,cos,sin,hypot,atan2,abs,round}=Math
const angle=x=>atan2(sin(x),cos(x))
const clamp=(x,a,b)=>min(b,max(a,x))
const smooth=x=>x<0?0:x>=1?1:x*x*(3-2*x)
const ease=(x,y,rate,dt)=>x+(y-x)*(1-Math.exp(-rate*dt))
const since=(a,b,t)=>smooth((t-a)/(b-a))
const [cx,cz]=hilltop()
const clearings=[
 [.069,.157],[-.099,.032],[-.579,-.218],[-.641,.361],
 [-.28,.207],[.014,.172],[.321,.233],[.196,.009]
]
function foot(x,z){
 const g=knoll(x,z)
 const index=round((z+2.868)/.282)
 const onStone=abs(x-towerAxis(z))<.303&&!missingTile(index,x-towerAxis(z))
 return g+(onStone?.013:0)
}
function point(x,z){
 const [a,b]=hilltop(x,z)
 return new Vector3(a,foot(x,z),b)
}
const spots=clearings.map(p=>point(...p))
// Only the low, open part of the wind rose is crossed. The grassy
// notches on either side give a startled animal somewhere to retreat.
export function scout(){
 const at=spots[0].clone()
 let goal=0,step=0,clock=0,wait=4.9,yaw=causeway-.71,startle=0,look=0,pace=0
 let tilt=0,tread=0,run=0,ear=0,body=0,sniff=0,nap=0
 let soaked=0,dry=-1,noticed=false,peek=-1,side=1,curious=0
 const pose={}
 function advance(dt,guest,other,ground,weather){
    const rain=weather?.rain||0
    let close=guest?.at
    if(other?.at&&(!close||other.at.distanceToSquared(at)<close.distanceToSquared(at)))close=other.at
    let dist=close?at.distanceTo(close):99
    const active=dist<.46
    clock+=dt
    const fleeing=startle>0
    startle-=dt
    if(!fleeing&&dist<.094){
       const far=(i)=>spots[i].distanceToSquared(close)
       goal=far(2)>far(6)?2:6
       startle=2.65
       wait=0
    }
    const hurry=startle>0
    // Soak through first. One shower earns one shake, at a halt long
    // enough to finish it. A startled scout can always leave at once.
    if(rain>.41)soaked=min(1,soaked+dt)
    if(rain<.09&&soaked<1)soaked=0
    if(dry>=0){
       dry+=dt
       if(dry>1.19||hurry||rain>.38)dry=-1
    }else if(soaked===1&&rain<.09&&wait>1.23&&!hurry&&run<.08&&nap<.1&&(weather?.night||0)<.53){
       dry=0
       soaked=0
    }
    // Let the scout curl up only at a stop. Approaching either
    // traveller opens its eyes before it rises to listen again.
    const doze=wait>0&&!active&&!hurry?since(.51,.94,weather?.night||0):0
    nap=ease(nap,doze,doze>nap?1.23:7.4,dt)
    if(wait>0){
       wait-=dt*(1-nap)
       if(wait<=0){
          if(rain>.45)goal=goal===6?7:6
          else if(active&&!hurry&&dist<.39&&dist>.199&&step%3===0){
             // A cautious hop closer, stopping before either traveller.
             let best=10
             for(const i of [0,1,4,5,7]){
                const d=abs(close.distanceTo(spots[i])-.158)
                if(i!==goal&&d<best&&close.distanceTo(spots[i])>.12){best=d;goal=i}
             }
          }else goal=(goal+1)%spots.length
          step++
       }
    }
    const dest=spots[goal],x=dest.x-at.x,z=dest.z-at.z
    const length=hypot(x,z),walking=wait<=0&&length>.004
    const heading=walking?atan2(x,z):active?atan2(close.x-at.x,close.z-at.z):causeway+1.41*sin(.92*goal-1.21)
    const delta=angle(heading-yaw)
    // One cautious pause when a visitor comes into earshot. Leave a
    // margin before rearming so a companion pacing nearby can't loop it.
    if(dist>.58)noticed=false
    if(!noticed&&active&&wait>1.31&&!hurry&&nap<.16&&run<.08&&rain<.22&&soaked<.01&&dry<0){
       noticed=true;peek=0;side=delta<0?-1:1
    }
    if(peek>=0){
       peek+=dt
       if(peek>1.13||hurry||rain>.34||dry>=0||walking||dist>.57)peek=-1
    }
    const hold=since(.09,.32,peek)*since(1.12,.69,peek)
    curious=ease(curious,side*hold,hurry?34:19,dt)
    const spin=(1-nap)*clamp(delta*(walking?10:4),walking?-9:-2.85,walking?9:2.85)
    yaw=angle(yaw+spin*dt)
    const target=walking?min(hurry?.429:.276+.042*sin(goal),Math.sqrt(2*length*.9))*since(1.2,.15,abs(delta)):0
    pace=ease(pace,target,hurry?18:12,dt)
    const travel=walking?min(length,pace*dt):0
    if(travel>0){at.x+=travel*x/length;at.z+=travel*z/length;tread+=travel/(.104*stride)}
    if(!walking&&wait<=0)wait=2.33+1.73*(1+sin(step*3.85))
    const height=ground?.sample?.(at.x,at.z,crest,.058,.06)
    const a=at.x-cx,b=at.z-cz
    const y=Number.isFinite(height)?height:foot(a*cos(causeway)-b*sin(causeway),a*sin(causeway)+b*cos(causeway))
    at.y+=clamp(ease(at.y,y+.0008,44,dt)-at.y,-.292*dt,.292*dt)
    const speed=clamp(pace/.243,0,1)
    run=ease(run,speed,17,dt)
    ear=ease(ear,active?clamp(.957-dist*1.29,.33,.82):.1,6,dt)
    const sniffing=since(.47,.85,cos(clock*1.7243+sin(clock*1.17)))*(1-ear)*(1-run)
    sniff=ease(sniff,sniffing*(.91+.09*sin(23*clock)),8.5,dt)
    body=ease(body,clamp(ear*(.57+.44*sin(clock*1.24))+.337*sin(clock*.81),0,1)*(1-sniff)*(1-.95*rain),5,dt)
    look=ease(look,clamp(delta,-.94,.94)*.824+.213*sin(clock*1.86)+.107*sin(clock*4.7),10,dt)
    tilt=ease(tilt,clamp(spin*.118,-1,1),7,dt)
    const wash=since(.68,.945,cos(clock*1.01-2.027))*(1-max(soaked,rain))*since(.37,1.04,wait)*(dry<0?1:since(.896,1.18,dry))
    const air=bound(tread,run)
    const brace=dry<0?0:since(0,.17,dry)*since(1.137,.883,dry)
    Object.assign(pose,{time:clock,tread,trail:true,nap,night:weather?.night||0,dry,curious,listen:body*(1-brace),run,sniff:sniff+.24*rain,turn:tilt,
       groom:wash*(1-since(0,.43,abs(curious))),air,startle:since(2.37,2.63,startle),
       look,pitch:-ear*.337-.072*cos(clock*3.91)})
    return pose
 }
 return {at,advance,pose,get yaw(){return yaw}}
}
// An independent, seekable pass through one short shower. Never touch the
// scout that follows the real party, including when scrubbing backwards.
export function afterRain(){
 let track,frame=-1
 const cloud={rain:1}
 return function sample(t){
    const end=round(clamp(t,0,10)*120)
    if(frame<0||end<frame){track=scout();track.advance(0);frame=0}
    while(frame<end)track.advance(1/120,null,null,null,++frame<184?cloud:null)
    return track
 }
}
export function towerGuest(group){
 let pet,resident,drops
 const sample=afterRain()
 const center=new Vector3(cx,crest,cz)
 return {draw(cam,state,guest,other,ground){
    if(drops)drops.visible=false
    if(cam.position.distanceToSquared(center)>25||state.clay||state.isolate||state.plain){
       if(pet)pet.root.visible=false
       return
    }
    if(!pet){pet=squirrel(group,false,1.04);resident=scout()}
    const filmed=state.denTime>=0
    const track=filmed?sample(state.denTime):resident
    const {root,pose}=pet
    root.visible=cam.position.distanceToSquared(track.at)<12.25
    if(!root.visible)return
    const dt=state.reduceMotion?0:clamp(state.dt??1/60,0,.126)
    const n=max(1,Math.ceil(dt*60))
    if(!filmed&&(!state.optics||track.pose.time===undefined)){
       for(let i=0;i<n;i++)track.advance(dt/n,guest,other,ground,state.climate)
    }
    root.position.copy(track.at)
    const hop=.076*track.pose.air
    root.position.y+=hop*pet.size
    pet.shadow.position.y=.009-hop
    pet.shadow.material.uniforms.weight.value=1-.62*track.pose.air
    root.rotation.y=track.yaw
    pose(track.pose)
    if(track.pose.dry>=0){
       drops??=dew(group)
       const timer=drops.material.uniforms.uDry
       if(filmed||track.pose.dry<timer.value||timer.value<0){
          drops.position.copy(track.at);drops.rotation.y=track.yaw
          drops.scale.copy(root.scale)
       }
       timer.value=track.pose.dry
       drops.visible=timer.value>.12
    }else if(drops)drops.material.uniforms.uDry.value=-1
    if(guest)guest.patter=Math.floor(track.pose.tread-.132)
    return track.at
 }}
}
