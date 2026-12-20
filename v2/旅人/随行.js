import {site} from '../园丁.js'
import {passMast} from '../看云台.js'
import {nearby,takeSeat,restInput,cameraRest} from './坐憩.js'
import {benches} from '../木椅.js'
import {embark,boardView,throughView,moor,onDeck,railAngle,sail,cabinSight} from './云渡.js'
import {fromLift,lift,liftPoint} from '../云梯.js'
import {V,clamp,smooth,lerp} from './pattern.js'
import {walker,follow,wrap} from './步法.js'
import {alongRail,arcGuide} from './梯距.js'
import {belowCity,nearestPlatform} from './归岸.js'
import {survey,surveyBatches} from './踏勘.js'
import {D,polar} from '../造型.js'
import {berth as harbour} from '../下城.js'
const {cos,sin,PI,hypot,tan,sqrt,atan2,min,max,abs}=Math
const fixed=1/120
// Each entry is on the outside walk associated with a view in the album.
// Only garden and street floors are used. None leads inside the castle.
function startNear(i){
   const lane=(r,a,y,direction=1,extra=0,pitch=8)=>{
      const p=polar(r,a*D,y);return [p.x,p.z,a+direction*90+extra,p.y,pitch]
   }
   if(i===46||i===47){
      const upper=i===47,p=liftPoint(0,0,upper?-3.16:-4.87)
      return [p.x,p.z,lift.angle/D,upper?12.723:1.256,8]
   }
   if(i===48||i===23||i===53){
      const b=benches[i===48?0:i===23?1:2],p=b.sample(i===23?.127:-.114,i===53?.333:.361)
      return [p.x,p.z,b.a/D+(i===23?209:159),b.p.y,7,.376]
   }
   if(i===49)return lane(44.868,51.854,12.723,1,-53,-5.2)
   if(i===50)return lane(47.442,5.918,12.7,1,65,0)
   if(i===51)return lane(45.872,180.85,16.238,1,52.16,0)
   if(i===52)return lane(38.451,114.716,23.719,1,92.28,-7)
   if(i===54)return [6.927,27.617,-20.72,32.124,1.33]
   if(i===55)return [21.942,-15.831,-143,32.125,8]
   if(i===56)return lane(44.672,89.998,12.723,1,-73.46,2)
   if(i===57)return [-24.016,24.87,-43.26,1.266,-8]
   if(i===58)return lane(47.377,-70.458,12.697,1,3.613)
   if(i===59)return [-27.528,34.035,-26.56,12.482,6.25]
   if(i===60)return [1.432,-32.277,60,1.255,-6.5]
   if(i===61)return lane(45.872,181.578,16.238,1,-30.38,2.1)
   if([12,18,27,28,29,45].includes(i))return [-2.611,-32.053,117.62,1.256,5.8]
   if(i===19)return [1.632,-32.51,-93.91,1.251,4.911]
   if(i===44||i===10)return [-3.15,-44.624,62.19,1.253,5.313]
   if(i===22)return [11.681,19.567,83,32.053,10]
   if(i===33)return [20.322,-2.779,115,32.053,16]
   if(i===32)return [9.146,18.81,121,32.065,8]
   if(i===36||i===37)return [17.923,12.169,177,32.056,9]
   if(i===38)return lane(44.909,-3.59,12.723)
   if(i===39)return [...lane(45.124,118.312,12.491,1,-90,5.23),.418]
   if(i===40)return lane(44.868,50.831,12.723)
   if(i===41)return lane(43.748,-73.82,17.421,1,2)
   if(i===42||i===43)return lane(38.714,18.94,23.719,-1)
   if(i===13)return lane(43.404,-48.158,14.483)
   if(i===21||i===6)return [-25.171,3.762,-143,32.056,9]
   if(i===14)return [-1.486,32.18,178,32.069,11]
   if(i===15||i===31)return [3.927,18.968,86,32.062,8]
   if(i===35)return [9.056,17.377,-43.64,32.063,8]
   if(i===34)return [7.389,18.805,122.16,32.051,6]
   return [8.949,19.62,184.64,32.053,6.2]
}
export const firstPlatform=i=>startNear(i)[3]<10?'dock':'garden'

export function routesIn(root,wardrobe){
 let attempt=0,nav=null,w=null,offset=0,time=0,look=0,tilt=0,distance=.392,current=.392
 let fov=51,manual=0,attitude=0,slope=0,level=0,drift=0,slide=0,side=0
 let heading=0,framing=0,aligned=false,gazeOffset=0
 const target=V(),focus=V(),eye=V()
 const cache={}
 const packed=root.walkIndex
 if(packed){
    delete root.walkIndex
    for(const item of [packed,packed.dock])if(item){
       try{cache[+item.berth]=survey(root,item.berth,item)}
       catch(e){console.warn('改用本机重新计算落脚点',String(e.message))}
    }
 }
 // Never block the album on a second build of the scene. This index only
 // references existing buffers. Build one of the two elevation bands on
 // first use, sharing its promise between preloading, entry and re-entry.
 const queue={}
 function chart(berth,urgent){
    const k=+berth
    if(cache[k])return Promise.resolve(cache[k])
    if(queue[k]){queue[k].urgent||=urgent;return queue[k].promise}
    const job=surveyBatches(root,berth)
    const pending=queue[k]={urgent}
    pending.promise=new Promise((resolve,reject)=>{
       const finish=value=>{cache[k]=value;delete queue[k];resolve(value)}
       pending.finish=()=>{
          let result
          do{result=job.next()}while(!result.done)
          finish(result.value)
       }
       function batch(){
          if(cache[k])return
          try{
             const start=performance.now(),threshold=pending.urgent?12:4
             do{
                const result=job.next()
                if(result.done){finish(result.value);return}
             }while(performance.now()-start<threshold)
             if(pending.urgent&&globalThis.scheduler?.yield)globalThis.scheduler.yield().then(batch)
             else if(!pending.urgent&&globalThis.requestIdleCallback)requestIdleCallback(batch,{timeout:105})
             else setTimeout(batch,0)
          }catch(e){delete queue[k];reject(e)}
       }
       batch()
    })
    return pending.promise
 }
 function prepare(boy,i){
    return Promise.all([wardrobe.load(boy),chart(startNear(i)[3]<10,false)])
 }
 function support(chart,x,z,h){
    if(!Number.isFinite(h))return null
    const timber=chart.onWood()
    if(!chart.safe(x,z,h,timber?.029:.054)||chart.contact(x,h,z,timber?.043:.069))return null
    if(chart.berth&&Math.abs(h-harbour.floor)<.056&&!chart.openDeck(x,z))return null
    if(chart.inWood(x,h+.087,z))return null
    return V(x,h,z)
 }
 // A visitor who flew up to a branch or into an arcade should be able
 // to put their feet there. Search below the free camera, never across
 // a wall. A distant aerial view still uses its regular arrival point.
 function underCamera(chart,view){
    const [x,y,z]=view.eye
    const eye=V(x,y,z)
    const station=x< -47.54&&abs(z-10.61)<2&&abs(y-(chart.berth?lift.lower:lift.upper))<2.29
    const reach=chart.berth?10.75:2.28
    const pick=(u,v,shore=false)=>{
       const h=chart.probe(u,v,y,0,reach)
       if(chart.berth&&(h<1.18||h>1.62||hypot(u,v)<31.38))return null
       // The copper outriggers under the west elevator have a flat top
       // but no walking surface beside them. Enter on the car or the
       // station. A traveller may still jump onto a beam deliberately.
       if(station&&h<(chart.berth?lift.lower:lift.upper)-.083)return null
       const p=support(chart,u,v,h)
       if(!p)return null
       const head=V(u,h+(shore?.188:.148),v)
       if(chart.sight(eye,head,.009)<eye.distanceTo(head)-.003)return null
       return {p,az:view.viewA+PI,pitch:10,r:.398}
    }
    let hit=pick(x,z)
    for(let j=1;j<=5&&!hit;j++)for(let k=0;k<10&&!hit;k++){
       const a=view.viewA+PI+k*PI/5+j*.28
       hit=pick(x+.072*j*sin(a),z+.072*j*cos(a))
    }
    if(!hit&&station){
       const [u,b]=fromLift(x,z)
       const pad=liftPoint(clamp(u,-.351,.351),0,clamp(b,-.239,.351))
       const apron=liftPoint(clamp(u,-.363,.363),0,clamp(b,-2.19,-.861))
       hit=pick(pad.x,pad.z)||pick(apron.x,apron.z)
       if(!hit){
          // Below a station lip the car itself can block the ray. The
          // adjoining causeway is the closest entrance on that level.
          const {x:u,z:v}=apron,t=chart.berth?lift.lower:lift.upper
          const p=support(chart,u,v,chart.probe(u,v,t,.029,.05))
          if(p)hit={p,az:view.viewA+PI,pitch:10,r:.398}
       }
    }
    // Directly over the open ship lift there is deliberately no floor.
    // Use a visible shore on this level instead of the distant garden.
    if(!hit&&chart.berth&&Math.abs(x)<harbour.length/2+.42&&
       z>harbour.zOuter-.42&&z<harbour.zInner+.42){
       const landing=nearestPlatform(eye,chart)
       if(landing)hit=pick(landing.spot.x,landing.spot.z,true)
    }
    // Over broken paving or an open slip, leave enough room for a
    // first stride. Only choose a nearby, visible spot on this bank.
    // Walking afterwards has no edge test and can go straight over.
    if(hit&&chart.berth){
       const dx=sin(hit.az),dz=cos(hit.az)
       const room=({p})=>{
          let h=p.y
          for(let d=.041;d<=.206;d+=.041){
             const u=p.x+d*dx,v=p.z+d*dz
             if(chart.contact(u,h,v,.031))break
             h=chart.land(u,v,h)
             if(!Number.isFinite(h))return false
          }
          return true
       }
       if(!room(hit)){
          const p=hit.p
          search:for(let j=1;j<=4;j++)for(let k of [0,1,-1,2,-2]){
             const a=hit.az+k*.586
             const q=pick(p.x-j*.064*sin(a),p.z-j*.064*cos(a),true)
             if(q&&abs(q.p.y-p.y)<.039&&room(q)){
                hit=q
                break search
             }
          }
       }
    }
    return hit
 }
 function spawn(loc){
    const [x,z,az,y=32.053,pitch=8,r=.398]=loc
    const snap=(x,z)=>{
       return support(nav,x,z,nav.probe(x,z,y,.115,.142))
    }
    let p=snap(x,z)
    for(let j=1;j<=18&&!p;j++){
       for(let k=0;k<13&&!p;k++){
          const a=k*2.4+j*.683
          p=snap(x+j*.055*sin(a),z+j*.055*cos(a))
       }
    }
    if(!p)throw Error('此处没有安全落脚点')
    return {p,az:az*D,pitch,r}
 }
 function place(actor,where,t=0){
    const {p,az,pitch,r}=where.p?where:spawn(where)
    w=walker(nav,actor,p,az,t)
    moor(w)
    time=t;offset=0
    look=az;tilt=attitude=pitch*D
    gazeOffset=0
    distance=current=r;level=p.y;fov=51;drift=0
    slide=side=slope=manual=framing=0;aligned=false
    focus.copy(p);focus.y+=.105
    return w
 }
 async function enter(boy=false,i=9,t=0,where=null,ship=null,camera=null){
    const run=++attempt,loading=wardrobe.load(boy)
    const start=where||startNear(i)
    const view=camera?.mode==='pilot'?{eye:camera.pos,viewA:camera.bearing}:camera
    const eye=!where&&view?.eye
    const near=eye&&eye[1]>=1.18&&eye[1]<=55.8&&hypot(eye[0],eye[2])<52.5
    const [actor,surface]=await Promise.all([loading,chart(near?eye[1]<11.91:start[3]<10,true)])
    if(run!==attempt)return null
    const spot=near&&underCamera(surface,view)
    const ground=spot?surface:await chart(start[3]<10,true)
    if(run!==attempt)return null
    nav=ground
    const who=place(actor,spot||start,t)
    who.dockScale=nav.berth&&(ship??[27,28,29].includes(i))
    return who
 }
 // Build the other band well before reaching the gate. No 3D resources
 // are fetched during a ride. If the traveller leaves during preparation
 // the pending trip cannot affect a later walk.
 function approach(){
    if(w&&!w.ferry.ride&&!nav.berth&&!cache[1]&&!queue[1]&&w.at.y<18.5)chart(true,false).catch(()=>{})
    if(!w||w.ferry.ride||w.at.x> -45||Math.abs(w.at.z-10.61)>4.1)return
    if(onDeck(w)||Math.abs(fromLift(w.at.x,w.at.z)[0])<2.15){
       const k=+(!nav.berth)
       if(!cache[k]&&!queue[k])chart(!nav.berth,false).catch(()=>{})
    }
 }
 // A glide can cross from the high streets to the dock without the lift.
 // Build the lower chart in the background while still over the parapet.
 // A deterministic replay can cross the whole gap within one JS task,
 // so it must also be able to finish that same iterator synchronously.
 function obtainDock(){
    if(!cache[1]){
       if(!queue[1])chart(true,true).catch(()=>{})
       if(!cache[1])queue[1].finish()
    }
    return cache[1]
 }
 function falling(input){
    const j=w.leap
    if(j?.stage!=='air')return
    if(!nav.berth&&j.sailing&&w.at.y<14.4){
       if(!cache[1]&&!queue[1])chart(true,false).catch(()=>{})
       if(w.at.y<12.034){
          nav=w.nav=obtainDock()
          moor(w)
       }
    }
    if(w.at.y>=belowCity)return
    const spot=nearestPlatform(w.at,obtainDock(),cache[0])
    if(!spot)throw Error('无法找到可站立的平台')
    nav=spot.chart
    w.returnTo(nav,spot.spot,spot.heading)
    if(input.amount)w.arrival=wrap(input.heading-look)
    else w.arrival=null
    moor(w)
    level=w.level;look=spot.heading
    tilt=attitude=12*D
    heading=look+PI
    drift=slope=slide=side=framing=gazeOffset=0
    current=distance
    aligned=false
    manual=.34
    fov=51
 }
 async function ride(guide=true){
    if(w?.leap)return false
    if(w&&(w.rest||nearby(w)))return takeSeat(w)
    if(!w||w.ferry.ride||w.ferry.wait||!onDeck(w,true))return false
    const who=w
    who.ferry.wait=true
    try{
       if(!cache[+(!nav.berth)])await chart(!nav.berth,true)
       if(w!==who||!embark(w))return false
       if(guide&&!manual)boardView(w,look,tilt)
       return true
    }finally{who.ferry.wait=false}
 }
 function change(actor){if(w)w.change(actor)}
 function orbit(x,y){
    if(abs(x)>.0001)manual=.688
    if(w?.ferry.view&&abs(x)+abs(y)>.00001)w.ferry.view=null
    if(w.rest&&abs(x)+abs(y)>.0001)w.rest.pan=false
    look+=x
    tilt=clamp(tilt+y,-19*D,68*D)
 }
 function lens(zoom){
    if(w?.ferry.view&&abs(zoom-1)>.00001)w.ferry.view=null
    distance=clamp(distance*zoom,.25,.771)
 }
 function center(){
    if(w?.ferry.view)w.ferry.view=null
    if(w.rest)w.rest.pan=false
    look+=wrap(w.heading-look)
    tilt=9*D;distance=.398
 }
 function step(dt,input={}){
    if(!w)return
    offset+=min(dt,.135)
    approach()
    const dx=input.x||0,dy=input.y||0
    const stick=clamp(hypot(dx,dy))
    // A feather touch still has to complete a full transfer of weight.
    const amount=stick<.016?0:lerp(.165,1,stick)
    const direction=atan2(-dx,dy)
    if(input.jumpTap||input.jump&&!w.heldJump)w.jumpBuffer=true
    while(offset>=fixed-1e-10){
       if(w.ferry.ride){
          level+=sail(w,fixed,cache)
          const atPort=w.ferry.height<(lift.lower+lift.upper)*.5
          nav=cache[+atPort]||nav
          if(w.ferry.view){
             if(stick>.016||input.rotate||input.jump||input.jumpTap)w.ferry.view=null
             else [look,tilt]=throughView(w.ferry)
          }
       }
       const rate=input.rotate||0
       look+=rate*2.51*fixed
       manual=max(0,manual-fixed)
       if(rate||abs(dx)>.115)manual=.371
       if(!w.leap&&!manual&&dy>.177&&abs(dx)<.04&&input.heading==null)look+=arcGuide(w,look,fixed)
       const heading=input.heading??(look+direction)
       const motion={heading,amount:input.amount??amount,run:!!input.run,
          pressed:w.jumpBuffer,jump:!!input.jump}
       // Do not immediately run off a returned platform with a held key.
       // A fresh direction or a released stick takes control at once.
       if(w.arrival!=null&&motion.amount&&abs(wrap(heading-look-w.arrival))<.42){
          motion.amount=0
       }else if(w.arrival!=null)w.arrival=null
       w.jumpBuffer=false
       if(w.rest){
          const camera=cameraRest(w,look,tilt,fixed,rate)
          look=camera[0];tilt=camera[1]
          w.step(restInput(w,motion,fixed),fixed)
       }else w.step(motion,fixed)
       falling(motion)
       const grade=(w.slope*.64+.36*w.ramp)*cos(w.heading-look)
       slope=follow(slope,grade,6.31,fixed)
       fov=follow(fov,51+4.39*w.running+4.63*(w.leap?.glide||0),6.32,fixed)
       level=follow(level,w.level,19.383,fixed)
       drift=follow(drift,w.running*.017+.125*(w.leap?.glide||0),6.151,fixed)
       offset-=fixed
       time+=fixed
    }
    w.pose()
 }
 function frame(dt=1/60,sun=47,dusk=false,adjust=false){
    if(!w)return null
    w.dusk=dusk
    const at=w.poseAt||w.at
    const yaw=look+PI
    const move=.005+.005*w.strength+.43*drift
    // Leave both the head and the visitor in the frame as the gardener
    // turns towards them. A deliberate zoom still wins over this dolly.
    const dx=site.x-at.x,dz=site.z-at.z
    const d=hypot(dx,dz)
    const toward=(sin(look)*dx+cos(look)*dz)/max(.025,d)
    const together=at.y>31.97&&at.y<32.131?
       (1-smooth(.232,.715,d))*smooth(-.645,.632,toward)*smooth(.277,.386,distance):0
    framing=adjust?together:follow(framing,together,7.34,dt)
    const ideal=distance+drift+.084*framing
    // Slide the aim over the back rail from either side. React before
    // the line of sight reaches a single thin baluster or finial.
    const rear=w.rest?.focus?smooth(-.164,.635,-cos(w.heading-yaw))*w.rest.focus:0
    const float=w.leap?.glide||0
    // Compensate the two follow springs on a long descent. This leaves
    // the ground visible ahead without pushing the actor below the frame.
    // Keep tracking residual vertical lag while the arms fold for
    // landing. The glow outlasts contact, so both springs can settle.
    const lag=clamp(level-at.y,0,.092)
    const floatFocus=-.9*lag*smooth(.04,.83,w.stone||0)-.011*float
    const wanted=clamp(tilt-.494*slope-.085*framing+.241*float,-16*D,64*D)
    const low=lerp(wanted,max(wanted,.172),rear)
    const rails=railAngle(at,yaw,nav.around(at,yaw,low,ideal),ideal,w.ferry.ride)
    // At a low angle raise the point of interest from the shoulders towards
    // the head. This leaves room for the shoes without putting the camera
    // on the ground when the player looks up at the tree.
    const gaze=.0387*smooth(.053,.276,-rails)*smooth(.233,.43,current)
    gazeOffset=adjust?gaze:follow(gazeOffset,gaze,9.9,dt)
    const root=clamp(rails*-1.,0,.174)
    focus.set(at.x+sin(look)*move,level+floatFocus+.0956-.013*(1.-smooth(.188,.321,current))+.037*root+gazeOffset+.011*w.running+.041*framing-.0109*(w.rest?.focus||0)+.0342*rear,at.z+cos(look)*move)
    // Pavements and the tops of shallow steps are walkable surfaces.
    // They aren't walls, so the normal line-of-sight trace ignores them.
    // Check the camera footprint and both lower corners of the frame too.
    // Use a larger clearance while aiming and keep a small buffer in
    // reserve during a sudden pan or when moving backward up the steps.
    const pedestal=(phi,az,len,preview)=>{
       if(phi>.315||len<.112)return phi
       const x=sin(az),z=cos(az),d=len*cos(phi)
       const behind=preview?.063:.023
       let bottom=max(level-.037,at.y-.046)
       const inc=max(.068,min(.206,focus.y-at.y+.079))
       const sample=(r,q,slack)=>{
          const a=focus.x+x*r+z*q,b=focus.z+z*r-x*q
          // A vaulted passage has two decks over the same XZ. Follow the
          // steps from the feet towards the eye; an isolated lintel is not
          // a sudden change of floor and must never push the eye above it.
          const under=w.leap?.base?.y??at.y
          let y=nav.probe(a,b,under,inc,.121)
          if(y>under+.058){
             const hops=Math.max(2,Math.ceil(Math.hypot(a-at.x,b-at.z)/.091))
             let tread=under
             for(let j=1;j<=hops;j++){
                const t=j/hops
                const h=nav.probe(at.x+t*(a-at.x),at.z+t*(b-at.z),tread,.064,.103)
                if(!Number.isFinite(h)){tread=-Infinity;break}
                tread=h
             }
             y=min(y,tread)
          }
          bottom=max(bottom,y-slack)
       }
       sample(d,0,0)
       sample(d-.021,behind,.0031)
       sample(d-.021,-behind,.0031)
       if(preview){
          sample(d+.076,0,.013)
          sample(d*.753,0,.009)
       }
       const floor=bottom+(preview?.047:.023)
       return max(phi,Math.asin(clamp((floor-focus.y)/len,-.361,.467)))
    }
    const h=pedestal(rails,yaw,ideal,true)
    // The centre ray can see over a round limb while the legs and waist
    // are hidden. Keep the second ray local to the steep upper crown.
    const limb=at.y>34.26?V(at.x,at.y+.022,at.z):null
    const cover=(phi,bias=0)=>{
       eye.copy(focus).add(polar(ideal*cos(phi),yaw+bias,ideal*sin(phi)))
       let sight=nav.sight(focus,eye,min(.023,.0037+.0295*cos(phi)))
       if(limb&&sight>.13){
          const reach=eye.distanceTo(limb)
          const clear=nav.sight(limb,eye,.016)
          if(clear<reach-.003)sight=min(sight,ideal*clear/reach)
       }
       return cabinSight(focus,eye,w.ferry,sight>=ideal-.002?ideal:max(.071,sight-.031))
    }
    let angle=h,room=cover(angle),deflect=0
    const near=min(.29,.828*ideal)
    if(room<near){
       // A waist-high rail only needs a short lift. At a tall wall, slide
       // the eye sideways along the stone instead of flipping overhead.
       const limit=max((side&&abs(slide)>.022?20:limb?55:43)*D,h)
       for(let j=1;j<=8&&angle<limit&&room<near;j++){
          const q=min(limit,h+8.5*D*j),d=cover(q)
          if(d>room+.008){angle=q;room=d}
       }
       if((room<near||side&&abs(slide)>.022)&&h<52*D){
          const shallow=cover(h)
          const tight=1.-smooth(.039,near,shallow)
          angle=max(h,h+(26*D-h)*tight)
          const aim=(29+66*sqrt(tight))*D
          if(!side){
             const phi=max(13*D,h)
             side=cover(phi,57*D)>=cover(phi,-57*D)?1:-1
          }
          const arc=aim*side
          let d=cover(angle,arc)
          if(d<.144&&tight>.649){
             const back=cover(angle,-arc)
             if(back>d+.117&&abs(slide)<.107)side*=-1
             else if(d<.111&&cover(angle,side*112*D)>d+.053)d=.158
          }
          deflect=side*min(112*D,aim+(d<.183?11*D:0))*min(1.,tight*1.872)
          if(cover(angle,deflect)>near+.067&&tight<.925)deflect*=.832
       }
    }
    const swing=follow(slide,deflect,deflect?16.47:7.33,dt)-slide
    slide+=clamp(swing,-4.1*dt,4.1*dt)
    if(adjust)slide=deflect
    if(abs(slide)<.003&&room>=near)side=0
    // The head of the boom follows the shortest clear arc. If a turn
    // would carry the camera through a return wall, slide along its tangent
    // first and rise across the obstruction. Don't teleport the eye inward.
    const dTime=clamp(dt,.005,.068),before=attitude
    const slow=room<min(.282,.85*ideal)
    const gain=angle>attitude?(slow?16.11:12.8):7.8
    const advance=follow(attitude,angle,gain,dt)-attitude
    const seating=w.rest?.focus||0
    const pitch=adjust?angle:before+clamp(advance,-(3.21-1.87*seating)*dTime,(4.36-2.88*seating)*dTime)
    const wantedAz=yaw+slide*clamp(.932-abs(slide)*.48,.132,.733)
    if(adjust||!aligned){
       aligned=true
       heading=wantedAz
       framing=together
    }
    const turn=wrap(wantedAz-heading)
    const cap=(3.381+.752*smooth(.36,.733,before))*dTime
    const delta=clamp(turn,-cap,cap)
    const span0=min(ideal,.172)
    const stable=clamp(current-1.38*dTime,span0,ideal)
    const high=max(46*D,angle,low)
    const boomRate=2.734-1.144*seating
    let arm=cover(pitch,heading+delta-yaw)
    // Limit the angular change while panning. Going high is useful only
    // where the free sector disappears, e.g. at the mouth of a narrow lane.
    let pivot=delta,rise=pitch
    if(arm<stable-.004||abs(turn)>.18){
       let aim=pitch
       if(arm<stable-.01||abs(turn)>.12&&cover(pitch,wantedAz-yaw)<span0){
          for(let i of [21,27,34,40,46]){
             if(i*D<pitch)continue
             if(cover(i*D,heading+delta-yaw)>=span0&&cover(i*D,wantedAz-yaw)>=span0){aim=i*D;break}
             if(i===46)aim=high
          }
       }
       const gap=clamp(abs(turn)*4.86)
       // A yaw error is not a pitch request. Come back down during
       // the turn as soon as the line of sight opens up again.
       const targetPitch=clamp(aim,before-boomRate*dTime,max(before-boomRate*dTime,min(high,before+boomRate*dTime)))
       const cost=(arc,el,limit)=>{
          const distance=min(limit,stable)
          return 21.*max(0,span0-distance)+4.1*(stable-distance)
             +.71*abs(turn-arc)*max(.51,cos(el))
             +(1.139+1.476*gap)*abs(el-targetPitch)+.157*abs(pitch-el)
       }
       let best=cost(delta,pitch,arm)
       // Include the previous azimuth so that the pole never snaps through
       // a narrow gap between samples.
       if(best>.00001){
          const alpha=heading-yaw
          const side=delta>=0?1:-1
          for(const dy of [targetPitch,pitch,before,min(high,before+boomRate*dTime),max(-16*D,before-boomRate*dTime)]){
             for(const da of [delta,delta*.5,0.,-side*.47*cap,side*cap,-side*cap]){
                const space=cover(dy,alpha+da)
                const energy=cost(da,dy,space)
                if(energy<best){
                   best=energy;arm=space;pivot=da;rise=dy
                }
             }
          }
       }
    }
    heading+=pivot
    attitude=rise
    const reach=min(passMast(focus,heading,attitude,ideal),alongRail(focus,heading,attitude,ideal))
    const open=min(arm,reach,lerp(ideal,min(ideal,.286),smooth(.421,.967,attitude)*smooth(.04,.408,abs(turn))))
    const settle=open>current?6.34:26.36
    const eased=follow(current,open,settle,dt)
    current=max(.084,current+clamp(eased-current,-2.16*dTime,1.71*dTime))
    if(adjust)current=max(.084,open)
    current=min(current,max(.084,arm+.023))
    attitude=pedestal(attitude,heading,current,false)
    const factor=clamp((.248-current)/.144)
    const field=(fov+25*factor+3.21*framing)*D
    const span=current*2*tan(field/2)
    return {
       i:-1,az:heading/D,el:attitude/D,distance:current,span,focus:focus.toArray(),
       moveX:0,moveY:0,live:true,time,plain:false,hero:false,traveller:w,
       scaleStudy:w.dockScale,sun,dusk,shafts:.937
    }
 }
 function exit(){attempt++;w=null}
 return {prepare,enter,exit,step,frame,ride,
   ready:(boy,i)=>!!cache[+(startNear(i)[3]<10)]&&wardrobe.cache.has(boy),
   get seat(){return w?.leap?null:w?.rest?.b||nearby(w)},
   get aboard(){return !!w&&!w.leap&&onDeck(w,true)},orbit,center,lens,change,load:wardrobe.load,place,
   get hero(){return w},get facing(){return look},get ground(){return nav}}
}
