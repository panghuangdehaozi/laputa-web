import {Vector3,Quaternion,Euler,MathUtils} from 'three'
import {waterDepthAt} from '../旅人/掠水.js'
import {compass,rest,atPad,foot,aircraftScale} from '../停机坪.js'
const V=(...x)=>new Vector3(...x)
const {sin,cos,max,min,abs,hypot,atan2,PI,ceil}=Math
const {clamp,lerp,smoothstep}=MathUtils
export const blend=(a,b,r,dt)=>lerp(a,b,1-Math.exp(-r*dt))
export const angle=(a,b)=>atan2(sin(b-a),cos(b-a))

const quayY=1.262
const overQueue=(w,p)=>w.nav.berth&&abs(p.x)<7.8&&p.z> -35.56&&p.z< -30.85
export function boardingLane(w,p=w.at){
 // Both feet can be down while the landing animation is still settling.
 return overQueue(w,p)&&abs(p.y-quayY)<.004&&(!w.leap||w.leap.stage==='land')
}

// Keep the V1 steering convention. The cockpit faces local +Z and the
// chase camera looks down -Z. Shell, feet, headrests and skids are separate
// contact probes. Never derive a collision from the wing phase on one frame.
const shell=[
 [0,.011,.086,.089],[0,.01,-.078,.092],[0,0,0,.092],
 [0,.122,-.084,.043],[0,.107,-.025,.043],[0,.077,.016,.066],
 [0,.049,-.107,.064],[0,-.019,.115,.066],[0,-.031,.027,.061]
]
for(let s of [-1,1]){
 for(let z of [-.099,-.043,.012,.068,.124])shell.push([.061*s,-.073,z,.046,true])
 shell.push([s*.053,-.029,.061,.045],[s*.045,-.032,-.052,.044])
}
function envelope(list,w){
 let k=0
 for(let side of [1,-1])for(let fore of [1,-1]){
    const front=fore>0,openness=w[side===1?0:1]
    const arc=lerp(1.295,front?.165:-.058,openness)
    for(let r of [.043,.097,.143]){
        const v=list[k]||[]
        v[0]=side*(.063+cos(arc)*r)
        v[1]=(front?-.0148:-.019)+sin(arc)*r
        v[2]=(front?.038:.01)+(front?.376:-.284)*r
        v[3]=.044+r*openness*.332
        list[k++]=v
    }
 }
}
export function cruiser(air,local=false){
 const pos=V(),vel=V(),q=new Quaternion(),rot=new Euler(0,0,0,'YXZ')
 const at=V(),test=V(),next=V(),hit=V(),dir=V(),right=V(),target=V(),nextQ=new Quaternion()
 const setRot=(q,a,b,r)=>q.setFromEuler(rot.set(-b,a+PI,r,'YXZ'))
 const wings=[],fold=[1,1],edge=[0,0],nearest=V()
 const change=V(),pilotLoad=V(),passengerLoad=V()
 const plane={at,rotation:q,steer:0,control:0,bank:0,power:.6,phase:0,fold,pilotLoad,passengerLoad}
 let bearing=0,climb=0,bank=0,lowest=1,contact=false,power=.6,phase=0
 envelope(wings,fold)
 function probe(p,orientation,parts,from=0,to=parts.length){
    let gap=Infinity
    // The rounded flight probes deliberately extend below each runner.
    // On the level compass they would leave the machine hovering. Blend
    // out to them as the supports leave the accurately known landing bed.
    const blendOut=parts===shell&&atPad(p,.139)&&p.y>=compass.y-.051?
       smoothstep(hypot(p.x-compass.x,p.z-compass.z),.052,.139):1
    for(let i=from;i<to;i++){
       const v=parts[i]
       test.set(v[0],v[1],v[2]).applyQuaternion(orientation).add(p)
       let d=air.dist(test)-v[3]
       if(v[4]&&blendOut<1){
          test.set(Math.sign(v[0])*foot.half,-foot.drop,v[2]*aircraftScale).applyQuaternion(orientation).add(p)
          d=lerp(test.y-(compass.y-foot.drop),d,blendOut)
       }
       if(d<gap){gap=d;nearest.copy(test)}
    }
    return gap
 }
 function space(p,orientation){
    if(hypot(p.x,p.z)>55||p.y>80||p.y< -47){
       edge[0]=edge[1]=.18
       return .18
    }
    let closest=probe(p,orientation,shell)
    hit.copy(nearest)
    for(let j=0;j<2;j++){
       edge[j]=probe(p,orientation,wings,j*6,j*6+6)
       if(edge[j]<closest){closest=edge[j];hit.copy(nearest)}
    }
    return closest
 }
 function pose(dt){
    phase+=dt*PI*2*(7.15+3.85*power*power)
    at.copy(pos)
    const high=clamp(lowest*18,0,1)
    at.y+=(.0045*sin(.057*phase)+.0016*sin(.112*phase)+.00052*sin(phase*2-.71))*high
    plane.steer=blend(plane.steer,clamp(bank*2.54,-1,1),8.34,dt)
    plane.control=blend(plane.control,clamp(-climb*1.614,-1,1),6.87,dt)
    Object.assign(plane,{power,bank,phase})
 }
 function advance(dt,yaw,pitch,sx,sy,sz,boost,auto){
    const slow=clamp(.209+max(0,lowest)*6.92,.212,1)
    const turn=clamp(angle(bearing,yaw)*9.81,-3.67,3.67),f=clamp(pitch,-1.482,1.482)
    const speed=(auto?2.52:boost?7.61:2.88)*slow
    dir.set(-sin(yaw)*cos(f),sin(f),-cos(yaw)*cos(f))
    right.set(cos(yaw),0,-sin(yaw))
    target.copy(dir).multiplyScalar(sz).addScaledVector(right,sx)
    target.y+=sy
    target.normalize().multiplyScalar(speed)
    // A short assisted rise clears the skids. Vertical input immediately
    // takes over, and steering remains live throughout.
    if(rise>0){
       if(sy!==0||auto)rise=0
       else{
          const lift=riseSpeed*smoothstep(.84-rise,0,.176)*smoothstep(rise,0,.325)
          target.y=max(target.y,lift)
          rise=max(0,rise-dt)
       }
    }
    change.copy(vel)
    vel.lerp(target,1-Math.exp(-dt*(target.lengthSq()<vel.lengthSq()?7.72:4.83)))
    if(vel.length()<.0017)vel.setScalar(0)
    const fast=clamp(vel.length()/7.61,0,1)
    power=blend(power,clamp(.198+.807*fast+(sy>0?.104:0),0,1),4.96,dt)
    const da=turn*dt
    const desired=(auto?f:f*(.231+.53*fast))-.041*sz+.094*sy
    const db=blend(climb,clamp(desired,-1.48,1.48),8.55,dt)-climb
    const dr=blend(bank,clamp(-.102*turn+.248*sx,-.404,.404),5.731,dt)-bank
    const count=max(1,ceil((vel.length()*dt+.261*(abs(da)+abs(db)+abs(dr)))/.026))
    contact=false
    for(let k=0;k<count;k++){
       setRot(nextQ,bearing+da/count,climb+db/count,bank+dr/count)
       next.copy(pos).addScaledVector(vel,dt/count)
       const left=fold[0],right=fold[1]
       let gap=space(next,nextQ)
       if(gap<.043||left<1||right<1){
          // Fold only the side gaining clearance. Under a low lintel
          // unfolding is sometimes the better way to go.
          for(let j=0;j<2;j++){
             const old=fold[j],now=edge[j]
             const proposal=clamp(old+(now<.043?-4.91:1.89)*dt/count,.063,1)
             if(old===proposal)continue
             fold[j]=proposal;envelope(wings,fold)
             const margin=probe(next,nextQ,wings,6*j,6*j+6)
             if(proposal<old?margin<now+.000015:margin<.004){
                fold[j]=old;envelope(wings,fold)
             }
          }
          gap=space(next,nextQ)
       }
       const margin=gap<.002&&atPad(next,.139)?0:.002
       for(let n=0;n<6&&gap<margin;n++){
          const normal=air.normal(hit)
          if(normal.lengthSq()<.5)break
          next.addScaledVector(normal,min(.027,margin+.0004-gap))
          const inward=vel.dot(normal)
          if(inward<0)vel.addScaledVector(normal,-inward)
          gap=space(next,nextQ);contact=true
       }
       if(gap>=0&&next.distanceToSquared(pos)<.00136){
          pos.copy(next);q.copy(nextQ)
          bearing+=da/count;climb+=db/count;bank+=dr/count
       }else{
          fold[0]=left;fold[1]=right;envelope(wings,fold)
          contact=true;vel.multiplyScalar(.51);break
       }
    }
    pos.y=clamp(pos.y,-84,110)
    pos.clampLength(0,139)
    lowest=space(pos,q)
    // Include braking against an obstacle. Measure in the seated frame
    // after clipping, once per simulation step even if a map, shadow
    // pass or second viewport draws the body more than once.
    if(dt>0){
       change.subVectors(vel,change).applyQuaternion(nextQ.copy(q).invert())
          .multiplyScalar(1/(12*dt)).clampLength(0,1.16)
       previous.copy(pilotLoad)
       pilotLoad.lerp(change,1-Math.exp(-13.24*dt))
       passengerLoad.lerp(previous.lerp(pilotLoad,.5),1-Math.exp(-7.11*dt))
    }
    pose(dt)
 }
 // A smooth climbing orbit over the old quays. Preserve the last safe
 // approach when handing back inside an opening instead of flying through it.
 const path=[],course=V(),previous=V()
 const radius=a=>60.96+2.16*cos(2*a-.65)+1.134*sin(3*a)
 const altitude=a=>29.8+5.3*sin(2*a+.83)+3.914*sin(3*a+.39)
 function courseAt(a){
    const u=a+.143,r=radius(u),d=hypot(pos.x,pos.z)
    course.set(r*sin(u)-pos.x,altitude(u)-pos.y,r*cos(u)-pos.z)
    if(d<56.4&&pos.y>76)course.set(sin(a)*14,0,cos(a)*14)
    course.normalize()
    return [atan2(-course.x,-course.z),Math.asin(clamp(course.y,-.986,.986))]
 }
 const start=2.675
 pos.set(radius(start)*sin(start),altitude(start),radius(start)*cos(start))
 const [heading,level]=courseAt(start)
 bearing=heading;climb=level*.68
 vel.copy(course).multiplyScalar(2.52)
 setRot(q,bearing,climb,bank)
 lowest=space(pos,q);pose(0)
 const launchSpeed=.584
 let retracing=false,rise=0,riseSpeed=launchSpeed
 // A call from the ground starts over the visitor's feet. Try height
 // before moving sideways. Limit the search to the same side of a wall,
 // and test both folded wingtips as well as the seats, skids and nose.
 function summon(w,yaw){
    bearing=yaw;bank=climb=0
    setRot(q,bearing,0,0)
    fold.fill(.32);envelope(wings,fold)
    // Water is a solid boundary for the hull. A swimmer's origin is on
    // the submerged walk surface, so clear the freeboard from the local
    // waterline. Keep stone bridges and the caller's pose unchanged.
    const p=w.at.clone()
    const depth=w.nav.room?0:waterDepthAt(p.x,p.y,p.z)
    p.y+=depth
    air.primeLaunch?.(p.x,p.y,p.z)
    const from=p.clone();from.y+=.102
    // The air grid contains stone and hulls, but not the moving queue.
    // At the boarding lanes, try a hover above the passenger envelope
    // first. The lowest runner probe sits .119 below the cabin centre.
    // Keep the usual clearance search for low arches and moving decks.
    const queue=boardingLane(w,p)
    const height=queue?[.318,.151,.19,.244,.42,.136,.125,.167]:[.151,.19,.244,.318,.42,.136,.125,.167]
    // A low glider can reboard just before contact. Prefer the same
    // absolute runner clearance without granting another powered rise.
    // A stationary pickup still bobs by up to .00662 in pose().
    const safeY=quayY+.318+.010
    if(!queue&&w.leap&&overQueue(w,p)&&p.y>=quayY-.004&&p.y+.151<safeY)
       height.unshift(safeY-p.y)
    // A brief vertical clearance over a nearby moving guardian is
    // preferable to boarding on the opposite side of its path.
    if(w.nav.keeper)height.push(.479)
    // In a low passage a jumping child can be touching the vault. There
    // may still be a perfectly clear hover below, over the same paving.
    if(w.leap){
       const h=w.nav.probe(p.x,p.z,p.y,.011,.42)+.151-p.y
       // A glide below a projecting ledge has no floor in reach.
       // Keep looking sideways instead of casting a ray to -Infinity.
       if(Number.isFinite(h)&&h<.136)height.push(h,h+.024)
    }
    // A ledge or a window seat can be higher than the floor of a
    // covered bay. Look for a lower hover on the near side first.
    if(!depth)for(let i=0;i<11;i++)height.push(.115-.014*i)
    for(const r of [0,.044,.082,.112,.132,.149,.166,.181,.193,.221,.246,.277,.31,.335,.36,.385,.411,.49,.58,.69,.81]){
       for(let k=0;k<(r?18:1);k++){
          const a=yaw+PI+k*2.618
          pos.set(p.x+r*sin(a),p.y,p.z+r*cos(a))
          for(const h of height){
             pos.y=p.y+h
             if(probe(pos,q,shell)<.003)continue
             // Try the narrow envelope, and then the flatter one, before
             // moving away from the caller. Both wrists can fold independently.
             for(let j=0;j<2;j++){
                for(const opening of [.32,.078,.674,1]){
                   fold[j]=opening;envelope(wings,fold)
                   if(probe(pos,q,wings,j*6,j*6+6)>=.003)break
                }
             }
             if(space(pos,q)<.003)continue
             const d=dir.subVectors(pos,from).length()
             // The coarse air grid includes a shell around stone and
             // foliage. At arm's length recheck the actual passage,
             // keeping the full hull and wing clearances above.
             if(d>.1&&air.beam(from,dir.normalize(),d,.022)<d-.002&&
                 !(r<=.31&&w.nav.sight?.(from,pos,depth?.032:.018)>=d-.002)){
                // The straight diagonal can pass through the keeper's
                // chest. First rise, then test a short level connection
                // from the same side of the masonry, above its shoulder.
                if(h<=.42||r>.246)continue
                next.copy(from)
                const lift=pos.y-from.y
                if(air.beam(from,dir.set(0,1,0),lift,.022)<lift-.002)continue
                next.y=pos.y
                if(air.beam(next,dir.subVectors(pos,next).normalize(),r,.022)<r-.002)continue
             }
             vel.setScalar(0);power=.36;lowest=0;rise=(w.leap&&!queue)||h>.42?0:.84
             // Subtract the height already gained from the normal .302
             // rise, preserving both the easing and the final hover.
             riseSpeed=queue&&h===.318?launchSpeed*(1-(h-.151)/.302):launchSpeed
             // The assisted lift consumes about three metres. If the
             // top of the arch ever enters the envelope, stay in hover
             // until the player chooses a direction. Avoid pushing the
             // pilot sideways along a sloping ceiling with no keys held.
             if(rise)for(let y=.024;y<=.361;y+=.024){
                next.copy(pos);next.y+=y
                if(space(next,q)<.006){rise=0;break}
             }
             pose(0);lowest=space(pos,q)
             return true
          }
       }
    }
    return false
 }
 function takeOver(boarding){
    if(plane.parked||boarding&&!plane.homebound)return launch()
    // A walker can change their mind during the return. Keep the exact
    // pose and the path home. The pilot only needs help near the skids.
    if(plane.homebound&&retracing&&atPad(pos,.139)&&pos.y-compass.y<.12){
       rise=.84;riseSpeed=launchSpeed
       vel.y=max(0,vel.y)
    }
    retracing=false
 }
 function launch(){
    path.length=0
    retracing=false;plane.homebound=true;rise=.84;riseSpeed=launchSpeed
    plane.parked=false
    bearing=compass.yaw+PI
    climb=bank=0;phase=rest.phase;power=rest.power;contact=false
    pilotLoad.setScalar(0);passengerLoad.setScalar(0)
    plane.steer=plane.control=0
    pos.set(compass.x,compass.y,compass.z)
    vel.setScalar(0)
    setRot(q,bearing,climb,bank)
    for(let i=0;i<2;i++)fold[i]=rest.fold[i]
    envelope(wings,fold)
    lowest=space(pos,q)
    pose(0);remember()
 }
 const open=()=>hypot(pos.x,pos.z)>56.85||pos.y>78
 function remember(){
    if(open()){path.length=0;plane.homebound=false}
    const last=path[path.length-1]
    if(!last||last.p.distanceToSquared(pos)>.00159||last.q.angleTo(q)>.127){
       path.push({p:pos.clone(),q:q.clone(),a:bearing,b:climb,r:bank,w:fold.slice()})
    }
 }
 function handBack(){
    rise=0
    retracing=path.length>0&&!open()
 }
 function backtrack(dt){
    // Ease the last metre onto the landing gear instead of racing into
    // the stationary mesh at the normal return speed.
    const left=plane.homebound?pos.distanceTo(path[0].p):1
    const settle=smoothstep(left,.024,.473)
    const sink=lerp(.042,.247,Math.sqrt(min(1,left/.092)))
    let budget=dt*lerp(sink,1.461,settle)
    previous.copy(pos)
    while(path.length&&budget>0){
       const item=path[path.length-1]
       const dist=max(pos.distanceTo(item.p),q.angleTo(item.q)*.187,.0001)
       const t=min(1,budget/dist)
       pos.lerp(item.p,t);bearing+=angle(bearing,item.a)*t
       climb=lerp(climb,item.b,t);bank=lerp(bank,item.r,t)
       setRot(q,bearing,climb,bank)
       for(let i=0;i<2;i++)fold[i]=lerp(fold[i],item.w[i],t)
       budget-=dist*t
       if(t>=1)path.pop()
    }
    if(dt>0)vel.subVectors(pos,previous).divideScalar(dt)
    envelope(wings,fold);lowest=space(pos,q)
    const arrive=1-smoothstep(left,0,.087)
    power=lerp(blend(power,.425,4.32,dt),rest.power,arrive)
    pose(dt*(1-arrive))
    if(arrive>0){
       phase+=angle(phase,rest.phase)*arrive
       pose(0)
    }
    retracing=path.length>0
    if(!retracing&&plane.homebound){
       vel.setScalar(0);plane.parked=true
    }
 }
 function cruise(dt){
    if(plane.parked)return
    if(retracing)backtrack(dt)
    else{
       const [yaw,pitch]=courseAt(atan2(pos.x,pos.z))
       advance(dt,yaw,pitch,0,0,1,false,true)
    }
 }
 function move(dt,yaw,pitch,sx,sy,sz,boost){
    if(!local&&!path.length)remember()
    retracing=false
    advance(dt,yaw,pitch,sx,sy,sz,boost,false)
    if(!local)remember()
 }
 return {summon,setAir:field=>{air=field},plane,vel,cruise,move,handBack,takeOver,launch,get bearing(){return bearing},get climb(){return climb},
   status:()=>({pos:pos.toArray(),vel:vel.toArray(),speed:vel.length(),contact,bearing,climb,bank,phase,gap:lowest,fold:fold.slice(),retracing})}
}
