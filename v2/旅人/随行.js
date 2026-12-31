import {site} from '../园丁.js'
import {interiors} from '../../v3/内景/筑室.js'
import {descentBearing,spiralLens,stairVista} from '../../v3/内景/地脉.js'
import {threshold,recovery} from '../../v3/内景/门径.js'
import {pair,gardenBearing} from '../../v3/内景/同行.js'
import {southMouth,approachGrove,gate,inPortal} from '../../v3/中轴.js'
import {width as hallWidth,facade} from '../../v3/内景/门厅.js'
import {shoreSeat,visits} from '../../v3/水庭漫游.js'
import {level as poolLevel,southStairs} from '../../v3/水系.js'
import {chime} from '../旧渡.js'
import {towers} from '../庭院.js'
import {corbeilles} from '../花境.js'
import {landmarks} from './见闻.js'
import {fromCraft,support} from './下机.js'
import {passMast} from '../看云台.js'
import {nearby,takeSeat,restInput,cameraRest} from './坐憩.js'
import {benches} from '../木椅.js'
import {embark,throughGate,watchPassing,boardView,throughView,moor,onDeck,railAngle,sail,cabinSight} from './云渡.js'
import {fromLift,lift,liftPoint} from '../云梯.js'
import {V,clamp,smooth,lerp} from './pattern.js'
import {startGlide} from './跃步.js'
import {walker,follow,wrap} from './步法.js'
import {alongRail,arcGuide,stairShoulder} from './梯距.js'
import {belowCity,nearestPlatform} from './归岸.js'
import {survey,surveyBatches} from './踏勘.js'
import {D,polar} from '../造型.js'
import {berth as harbour} from '../下城.js'
const {cos,sin,PI,hypot,tan,sqrt,atan2,min,max,abs}=Math
const quay=landmarks.find(p=>p.id==='dock')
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
   if(i===36||i===37)return visits[1].spawn
   if(i===38)return lane(44.909,-3.59,12.723)
   if(i===39)return [...lane(45.124,118.312,12.491,1,-90,5.23),.418]
   if(i===40)return lane(44.868,50.831,12.723)
   if(i===41)return lane(43.748,-73.82,17.421,1,2)
   if(i===42||i===43)return lane(38.714,18.94,23.719,-1)
   if(i===13)return lane(43.404,-48.158,14.483)
   if(i===21||i===6)return [-25.171,3.762,-143,32.056,9]
   if(i===14)return [-1.486,32.18,178,32.069,11]
   if(i===31)return [13.52,12.68,-175,32.20,-12,.57]
   if(i===15)return [3.927,18.968,86,32.062,8]
   if(i===35)return [9.056,17.377,-43.64,32.063,8]
   if(i===34)return [7.389,18.805,122.16,32.051,6]
   return visits[1].spawn
}
export const firstPlatform=i=>startNear(i)[3]<10?'dock':'garden'

export function routesIn(root,wardrobe,mooredShip=null){
 const rooms=interiors()
 const company=pair(wardrobe)
 let attempt=0,nav=null,w=null,offset=0,time=0,look=0,tilt=0,distance=.392,current=.392
 let fov=51,manual=0,attitude=0,slope=0,level=0,drift=0,slide=0,side=0
 let heading=0,framing=0,beside=0,shoulder=0,lane=0,climb=0,crest=0,reverse=0,aligned=false,gazeOffset=0,skyAngle=0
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
    return Promise.all([wardrobe.load(boy),wardrobe.load(!boy),chart(startNear(i)[3]<10,false)])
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
       if(chart.berth){
          if(h<1.18||hypot(u,v)<31.38)return null
          // Beside the quay, broad open galleries also take a visitor.
          // Narrow parapets, hoist rails and distant roofs are not floors.
          if(h>1.62&&(y-h>2.28||!chart.safe(u,v,h,.172)))return null
       }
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
    company.follow(w,0,where.mate)
    if(nav.room==='grove')rooms.get('grove').guide.update(w,0)
    time=t;offset=0
    look=az;tilt=attitude=pitch*D
    gazeOffset=0
    distance=current=r;level=p.y;fov=51;drift=0
    slide=side=slope=manual=framing=shoulder=beside=lane=climb=crest=reverse=0;aligned=false
    focus.copy(p);focus.y+=.105
    return w
 }
 // Select the collision layer before looking for a landing, including
 // entry from above the deck and a running jump from the high streets.
 let shipVisible=false,shipReady=false
 function preparePort(){
    if(shipReady)return
    const group=mooredShip?.(false)
    if(!group)return
    if(cache[1])shipReady=cache[1].prepareShip(group)
    else if(!queue[1])chart(true,false).catch(()=>{})
 }
 function berthLayer(chart,show=shipVisible){
    if(chart.berth){
       // A live arrival is visible even without the optional study layer.
       const group=mooredShip?.(show)
       chart.setShip(show||group?.arrival?group:null)
    }
    return chart
 }
 async function enter(boy=false,i=9,t=0,where=null,ship=null,camera=null){
    const run=++attempt,loading=Promise.all([wardrobe.load(boy),wardrobe.load(!boy)]).then(([leader])=>leader)
    const onBridge=i>=27&&i<=29
    const showShip=ship??onBridge
    const surfacing=!where&&camera?.diving
    const start=where||(surfacing?shoreSeat:showShip&&onBridge?[[-6.53,6.53,0][i-27],-31.248,180,1.262,16,.477]:startNear(i))
    if(!where&&camera?.mode==='pilot'){
       const berth=camera.pos[1]<12.034
       const [actor,surface]=await Promise.all([loading,camera.room?rooms.get(camera.room).nav:chart(berth,true)])
       if(run!==attempt)return null
       chart(!berth,false).catch(()=>{})
       nav=berthLayer(surface,showShip)
       const spot=fromCraft(surface,camera,surface.berth?mooredShip?.(false)?.arrival:null)
       const who=place(actor,spot,t)
       who.dockScale=shipVisible=showShip
       if(spot.glide){
          const [vx,vy,vz]=camera.vel??[0,0,0]
          const release=spot.mate?{vy:spot.shore?0:vy,shore:spot.shore,aligned:true}:{vx,vy,vz}
          startGlide(who,release)
          company.glide(who,release)
       }
       return who
    }
    // Return a diving lens to the flagstones above, not the sealed deck
    // or the middle street which may share its Y coordinate.
    const eye=!where&&!surfacing&&camera?.eye
    const near=eye&&eye[1]>=1.18&&eye[1]<=55.8&&hypot(eye[0],eye[2])<52.5
    const [actor,surface]=await Promise.all([loading,chart(near?eye[1]<11.91:start[3]<10,true)])
    if(run!==attempt)return null
    const spot=near&&underCamera(berthLayer(surface,showShip),camera)
    const ground=spot?surface:await chart(start[3]<10,true)
    if(run!==attempt)return null
    nav=berthLayer(ground,showShip)
    const who=place(actor,spot||start,t)
    who.dockScale=shipVisible=showShip
    return who
 }
 // Build the other band well before reaching the gate. No 3D resources
 // are fetched during a ride. If the traveller leaves during preparation
 // the pending trip cannot affect a later walk.
 function approach(){
    if(!nav.room&&!nav.berth&&approachGrove(w.at)){
       rooms.approach('grove')
    }
    if(nav.berth&&w.at.z< -20&&Math.abs(w.at.x)<24)rooms.approach('heart')
    if(nav.room==='grove'&&hypot(w.at.x+1.33,w.at.z-5.33)<3.86)rooms.approach('heart')
    if(nav.room)return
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
    return berthLayer(cache[1])
 }
 function falling(input){
    const j=w.leap
    if(j?.stage!=='air')return
    if(!nav.room&&!nav.berth&&j.sailing&&w.at.y<14.4){
       if(!cache[1]&&!queue[1])chart(true,false).catch(()=>{})
       if(w.at.y<12.034){
          nav=w.nav=obtainDock()
          moor(w)
       }
    }
    if(!nav.room&&w.at.y>=belowCity)return
    const spot=nav.room?recovery(w):nearestPlatform(w.at,obtainDock(),cache[0])
    if(nav.room&&!spot)return
    if(!spot)throw Error('无法找到可站立的平台')
    api.onRescue?.()
    nav=spot.chart
    w.returnTo(nav,spot.spot,spot.heading)
    if(input.amount)w.arrival=wrap(input.heading-look)
    else w.arrival=null
    moor(w)
    w.onPath=w.outbound=false
    level=w.level;look=spot.heading
    distance=clamp(distance,.353,.41)
    Object.assign(wallView,{turn:0,rate:0,lift:0,x:0,z:0,side:0})
    tilt=attitude=12*D
    heading=look+PI
    drift=slope=slide=side=framing=shoulder=beside=lane=climb=crest=reverse=gazeOffset=0
    current=distance
    aligned=false
    manual=.34
    fov=51
 }
 function aboard(){
    if(!w||w.leap||!onDeck(w,true))return false
    const buddy=company.other
    // Wait for the trailing boot to clear the gate before it closes.
    return !buddy||!buddy.leap&&onDeck(buddy)&&fromLift(buddy.at.x,buddy.at.z)[1]>-.391
 }
 async function ride(guide=true){
    if(w?.leap)return false
    if(w&&(w.rest||nearby(w)))return takeSeat(w)
    if(!aboard()||w.ferry.ride||w.ferry.wait)return false
    const who=w
    who.ferry.wait=true
    try{
       if(!cache[+(!nav.berth)])await chart(!nav.berth,true)
       if(w!==who||!aboard()||!embark(w,guide))return false
       if(guide&&!manual)boardView(w,look,tilt)
       return true
    }finally{who.ferry.wait=false}
 }
 // Use the same foot planting and weight transfer as a manual pivot.
 // The player can interrupt the staging at any point. Orbit or zoom
 // releases only the camera, leaving the greeting intact.
 function respond(kind,guide=true,strike){
    if(!w||w.leap||w.rest||w.ferry?.ride||w.visit?.kind===kind)return false
    const bell=kind==='bell',target=bell?chime:site
    const dx=target.x-w.at.x,dz=target.z-w.at.z
    if(abs(w.at.y-(bell?12.544:32.05))>(bell?.13:.2)||hypot(dx,dz)>(bell?.25:.79))return false
    let face=atan2(dx,dz)
    if(bell&&hypot(dx,dz)<.038)face=w.heading
    // The gardener offers the flower in one hand. On the near side,
    // a symmetrical shoulder view places that hand behind the cap.
    // Turn a little farther round the pair to open a sight line between
    // them. Choose the closest arc before the greeting starts.
    const d=hypot(dx,dz)
    const close=1.-smooth(.216,.632,d)
    const a=.498+.173*close,b=-.506-.812*close
    const opposite=abs(wrap(look-face))>2.93
    const pair=face+(opposite||abs(wrap(look-face-a))<abs(wrap(look-face-b))+.113?a:b)
    // Sight along the bridge, avoiding the tall stone socket between
    // the near parapet and the bell rope. Take the shorter of the arcs.
    const bridge=abs(wrap(look-124*D))<abs(wrap(look+57*D))?124*D:-57*D
    const direction=bell?bridge:pair
    const seconds=.51+.321*abs(wrap(direction-look))
    w.visit={kind,bell,target,face,guide,strike,age:0,amount:0,pan:0,
       from:look,direction,seconds,held:w.asked>.05}
    w.settle=0
    return true
 }
 function attend(input,rate){
    const v=w.visit
    if(!v)return
    if(!input.amount)v.held=false
    if(input.pressed||!v.held&&input.amount||w.leap||w.rest||w.ferry.ride||v.held&&v.age>.38)v.cancel=true
    if(rate||v.cancel)v.guide=false
    v.age+=fixed
    const dx=v.target.x-w.at.x,dz=v.target.z-w.at.z,d=hypot(dx,dz)
    if(!v.bell||d>.038)v.face=atan2(dx,dz)
    const delta=wrap(v.face-w.heading)
    if(!v.cancel&&!v.started){
       if(w.speed<.17&&abs(delta)<.088&&abs(w.turn)<.68&&w.idle>=.075){
          // Let the bronze enter the frame before the clapper strikes.
          // A manually aimed camera never waits for an automatic move.
          const ready=!v.guide||v.age>=1.66||current>=1.371&&v.pan>.921
          if(v.bell&&ready){
             v.started=v.age
             w.bellTime=w.clock
             v.strike?.()
          }else if(!v.bell){
             v.started=v.age
             w.waveHello()
             w.waveTime=w.clock+max(.32,1.26-(w.greeting?.beat||0))
          }
       }else{
          input.amount=1;input.heading=v.face;input.pivot=true;input.run=false
       }
    }
    const since=v.started?v.age-v.started:0
    v.amount=follow(v.amount,v.cancel?0:smooth(0,.221,v.age)*(1.-smooth(2.28,3.05,since)),12,fixed)
    v.pan=follow(v.pan,v.guide?smooth(0,v.bell?.882:.68,v.age)*(1.-smooth(1.86,2.94,since)):0,13,fixed)
    if(v.guide)look=v.from+wrap(v.direction-v.from)*smooth(.03,v.seconds,v.age)
    if(v.cancel&&v.amount<.004&&v.pan<.004||since>3.74||v.age>6.6)w.visit=null
 }
 function change(actor){
    if(!w)return
    if(w.visit)w.visit.cancel=true
    if(actor===company.other?.actor){
       const prior=w
       w=company.lead(w)
       if(!w.ferry?.ride)nav=w.nav
       w.dockScale=prior.dockScale
       w.onPath=prior.onPath
       w.depthIndex=prior.depthIndex
       w.outbound=prior.outbound
       w.gaze=prior.gaze;prior.gaze=null
       if(prior.rest&&w.rest?.b!==prior.rest.b)prior.rest.rising=true
       if(w.at.distanceTo(prior.at)>.57)aligned=false
    }else w.change(actor)
 }
 let drag=0
 function panStep(x){
    if(x&&aligned&&!w.visit&&!w.leap?.sailing&&!w.ferry.ride)drag=Math.sign(x)
    // At rest, discard only the unused part of a drag into solid stone.
    // A small reverse drag should move at once, without a dead zone.
    if(x&&aligned&&mount.limit&&!w.active&&!w.leap&&!w.rest&&!w.visit){
       const {axis,extent}=mount.limit
       const from=wrap(look+PI-axis)
       const next=clamp(from+x,-extent,extent)
       if(abs(from)<=extent+.001)return next-from
       if(from*x<0)return next-from
       return 0
    }
    // A long drag can run several turns ahead of the spring. Once
    // its target passes PI the shortest arc has the opposite sign.
    // Keep only a short lead on repeated input. A deliberately large
    // single pan (including a half turn) still gets its full travel.
    if(x&&aligned&&!w.ferry.ride&&!w.visit&&!w.leap?.sailing&&!mount.limit){
       const lag=wrap(look+PI-mount.angle)
       // A sight obstruction can put the visible eye behind the spring.
       // Limit the unused part of a held turn against both.
       const sign=Math.sign(x),waiting=max(sign*lag,sign*wrap(look+PI-heading))
       if(waiting>0){
          const lead=max(.438,abs(x))
          return sign*min(abs(x),max(0,lead-waiting))
       }
    }
    return x
 }
 function orbit(x,y){
    if(w&&!w.leap&&abs(x)+abs(y)>.00001)w.landingView=false
    if(w?.visit&&abs(x)+abs(y)>.00001)w.visit.guide=false
    if(abs(x)>.0001){manual=.688;if(w)w.onPath=false}
    if(w?.ferry.view&&abs(x)+abs(y)>.00001)w.ferry.view=null
    if(w.rest&&abs(x)+abs(y)>.0001)w.rest.pan=false
    // A strong reverse drag cancels the unplayed part of a fast orbit.
    // Keep wall avoidance in the collision pass, but don't make the
    // player undo a hidden turn before they can pan away from a wall.
    if(aligned&&abs(x)>.003&&!w.leap&&!w.rest&&!w.visit&&
       !w.ferry.ride&&!mount.limit&&abs(wallView.turn)<.003){
       const lag=wrap(look+PI-heading)
       if(lag*x<0&&abs(lag)>.068&&mount.rate*x<0){
          slide=side=0
          look-=lag
          mount.angle=heading
          mount.rate=0
       }
    }
    look+=panStep(x)
    tilt=clamp(tilt+y,(nav.room?-82:-19)*D,68*D)
 }
 function lens(zoom){
    if(w?.visit&&abs(zoom-1)>.00001)w.visit.guide=false
    if(w?.ferry.view&&abs(zoom-1)>.00001)w.ferry.view=null
    distance=clamp(distance*zoom,.25,.771)
 }
 function center(){
    if(w?.visit)w.visit.guide=false
    if(w?.ferry.view)w.ferry.view=null
    if(w.rest)w.rest.pan=false
    look+=wrap(w.heading-look)
    tilt=9*D;distance=.398
 }
 // Use the orientation the player can see. The requested orbit can be
 // half a turn ahead during a drag, a narrow wall or a rapid recenter.
 // Preserve the few degrees of look-ahead on the automatic walking line.
 function stickBearing(){
    if(!aligned)return look
    const lag=wrap(heading-PI-look)
    return look+lag*smooth(.036,.169,abs(lag))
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
          const rise=sail(w,fixed,cache)
          level+=rise;company.lift(w,rise)
          const atPort=w.ferry.height<(lift.lower+lift.upper)*.5
          const target=cache[+atPort]
          if(target&&target!==nav)nav=berthLayer(target)
          if(w.ferry.view){
             if(stick>.016||input.rotate||input.jump||input.jumpTap)w.ferry.view=null
             else [look,tilt]=throughView(w.ferry)
          }
       }
       const rate=input.rotate||0
       look+=panStep(rate*2.51*fixed)
       manual=max(0,manual-fixed)
       if(rate||abs(dx)>.115){manual=.371;w.onPath=false}
       if(!w.leap&&!manual&&dy>.177&&abs(dx)<.04&&input.heading==null){
          look+=nav.room==='heart'?descentBearing(w,look,fixed):nav.room?gardenBearing(w,look,fixed):arcGuide(w,look,fixed)
       }
       let heading=input.heading??(stickBearing()+direction)
       if(!rate&&abs(dx)<.045&&abs(dy)>.13&&input.heading==null)heading=throughGate(w,heading)
       const motion={heading,amount:input.amount??amount,run:!!input.run,
          // Absolute bearings and the orbit stick both steer the leader.
          // Only a seated/anchored gesture owns its own turning radius.
          relative:!w.visit&&!w.rest&&!w.ferry.ride,
          pressed:w.jumpBuffer,jump:!!input.jump}
       // Do not immediately run off a returned platform with a held key.
       // A fresh direction or a released stick takes control at once.
       if(w.arrival!=null&&motion.amount&&abs(wrap(heading-look-w.arrival))<.42){
          motion.amount=0
       }else if(w.arrival!=null)w.arrival=null
       w.jumpBuffer=false
       if(w.ferry.ride)watchPassing(w,motion)
       if(w.visit)attend(motion,rate)
       if(w.rest){
          const camera=cameraRest(w,look,tilt,fixed,rate)
          look=camera[0];tilt=camera[1]
          w.step(restInput(w,motion,fixed),fixed)
       }else w.step(motion,fixed)
       const door=threshold(w.at,nav.room)
       if(door){
          nav=w.nav=door==='outside'?cache[0]:door==='dock'?obtainDock():rooms.get(door).nav
          w.onPath=!manual&&(door==='grove'&&abs(wrap(look-PI))<.27||
             door==='heart'&&abs(w.at.x)<.64&&abs(wrap(look))<.35)
          w.depthIndex=0;w.outbound=false
          w.inWater=w.swim=w.paddle=w.glideStroke=0
          if(!nav.room)tilt=max(tilt,-19*D)
       }
       if(nav.room==='heart'&&!w.leap){
          w.leapStartZ=w.at.z
          if(w.at.z>10.52)(w.lastFlight??=V()).copy(w.at)
          else w.lastFlight=null
       }
       if(rooms.ready('grove'))rooms.get('grove').guide.update(w,fixed,company.other)
       falling(motion)
       company.follow(w,fixed)
       const grade=lerp(w.slope,w.ramp,.36+.47*w.riser)*cos(w.heading-look)
       slope=follow(slope,grade,6.31,fixed)
       fov=follow(fov,51+4.39*w.running+4.63*(w.leap?.glide||0),6.32,fixed)
       level=follow(level,w.level,19.383,fixed)
       drift=follow(drift,w.running*.017+.125*(w.leap?.glide||0),6.151,fixed)
       offset-=fixed
       time+=fixed
    }
    w.pose()
    company.other?.pose()
 }
 // Even with a completely clear camera boom a traveller can be
 // staring at stone from a hand's breadth away. Let the lens follow
 // the nearest wall tangent and pitch towards the next landing. Keep
 // this bias out of `look`, the reference used to steer with WASD.
 const wallView={turn:0,rate:0,lift:0,x:0,z:0,side:0}
 function passWall(at,dt,adjust){
    const a=wallView
    const j=w.leap
    let turn=0,lift=0,x=0,z=0
    if(j?.sailing&&j.glide>.03){
       w.landingView=true
    }else if(w.landingView&&(!nav.berth||w.rest||w.visit||w.ferry.ride||w.leap&&!w.leap.sailing||manual>.005)){
       w.landingView=false
    }
    if(!j?.sailing&&!w.landingView&&a.lift<.00001&&abs(a.turn)<.00001){
       a.side=a.lift=a.rate=a.turn=a.x=a.z=0
       return
    }
    if(j?.sailing&&j.glide>.02){
       const r=.461
       // The opening below an arch may turn a right angle before
       // the body clears the lintel. Keep the view along the gallery
       // rather than swinging the camera back into the masonry.
       if(cache[1]&&at.y<13.01&&at.y>2.28){
          if(!(j.previewAt>w.clock)){
             const reach=2.237
             const lower=cache[1].contact(at.x,at.y-1.09,at.z,reach)
             j.previewAt=w.clock+.073
             j.gallery=lower&&lower.x*lower.x+lower.z*lower.z>.95?
                {angle:atan2(-lower.x,-lower.z),gap:reach-lower.depth}:null
          }
       }else j.gallery=null
       const ahead=j.gallery
       const hit=nav.contact(at.x,at.y,at.z,r)
       const relative=ahead?wrap(ahead.angle-look):PI
       if(ahead&&abs(relative)<1.445&&ahead.gap<2.168){
          const alpha=j.glide*(1-smooth(1.943,2.182,ahead.gap))
          const weight=alpha*(1-smooth(1.12,1.465,abs(relative)))
          if(!a.side||abs(relative)>.23)a.side=relative>=0?1:-1
          turn=clamp(relative-a.side*(1.706+.113*smooth(.455,1.354,ahead.gap)),-1.639,1.639)*weight
          lift=(.244+.21*(1-smooth(.068,1.64,ahead.gap)))*weight
          if(hit){
             const k=1-smooth(.041,.368,r-hit.depth)
             x=hit.x*.139*k;z=hit.z*.139*k
             lift=max(lift,.383*k)
          }
       }else if(hit&&hit.x*hit.x+hit.z*hit.z>.95){
          const diff=wrap(atan2(-hit.x,-hit.z)-look)
          const strength=j.glide*(1.-smooth(.062,.423,r-hit.depth))
          if(!a.side||abs(diff)>.31)a.side=diff>=0?1:-1
          const k=strength*(1.-smooth(1.317,1.897,abs(diff)))
          const tangent=diff-a.side*1.692
          turn=clamp(tangent,-1.654,1.654)*k
          const bias=(1.-smooth(.039,.417,r-hit.depth))*j.glide
          x=hit.x*.133*bias;z=hit.z*.133*bias
          lift=(.263+.121*max(cos(diff),0))*k
       }
       // A cross-beam above the port can meet a second wall at a
       // right angle. Both tangents clear the near plane, but only one
       // looks out towards the apron. Follow the open side through the
       // elbow; allow steering away as soon as the lintel is behind.
       if(ahead&&hit&&hit.x*hit.x+hit.z*hit.z>.95){
          const along=atan2(-hit.x,-hit.z)
          const bend=wrap(along-ahead.angle)
          const clear=smooth(.659,1.187,abs(bend))*(1-smooth(1.932,2.42,abs(bend)))
          const weight=clear*(1-smooth(.109,.411,r-hit.depth))*smooth(.218,.859,ahead.gap)
          const outward=wrap(along-look+Math.sign(bend)*1.692)
          const pass=weight*(1-smooth(2.864,3.138,abs(outward)))
          // As the pilot clears a lintel, the contact normal disappears
          // before the lens has cleared the same corner. Lead the reveal
          // along the wall tangent. Preserve the shoulder offset until
          // the last hand has actually passed the stone.
          let yawWeight=pass
          if(pass>.023){
             const nx=hit.x,nz=hit.z
             const dx=.1*j.speedX+(j.windX||0),dz=.1*j.speedZ+(j.windZ||0)
             const into=min(0,dx*nx+dz*nz)
             const span=.391
             const next=nav.contact(at.x+(dx-into*nx)*span,at.y+.1*j.velocity*span,
                at.z+(dz-into*nz)*span,r)
             if(!next||next.x*nx+next.z*nz<.827)yawWeight*=.17
             x=lerp(x,.126*nx,pass);z=lerp(z,.126*nz,pass)
          }
          turn=lerp(turn,clamp(outward,-2.788,2.788),yawWeight)
          lift=max(lift,.335*pass)
          // The free look can move faster than the follow spring. Keep
          // part of that motion but never sweep the boom across the post.
          if(a.last!==undefined&&!adjust){
             const pan=wrap(look-a.last)
             if(pan*(turn-a.turn)<0)a.turn-=clamp(pan,-5.44*dt,5.44*dt)*yawWeight*.892
          }
       }
       a.last=look
    }else if(w.landingView){
       const r=.356,hit=nav.contact(at.x,at.y,at.z,r)
       if(hit&&hit.x**2+hit.z**2>.98){
          const diff=wrap(atan2(-hit.x,-hit.z)-look)
          const bias=smooth(.012,.244,hit.depth)
          if(!a.side||abs(diff)>.32)a.side=diff>=0?1:-1
          const arc=bias*(1.-smooth(1.245,1.851,abs(diff)))
          turn=clamp(diff-a.side*1.712,-1.63,1.63)*arc
          x=.117*hit.x*arc;z=.117*hit.z*arc
          lift=.088*arc
       }else w.landingView=false
    }
    const time=clamp(dt,.001,.063)
    // Dampen only the aid, never the player's yaw. At the end of a
    // lintel the preferred direction can turn by a right angle on a
    // single tick. A speed-limited critical spring carries the eye
    // out into the opening without an instant kick or a rebound.
    if(adjust){a.turn=turn;a.rate=0}
    else{
       const omega=abs(turn)>abs(a.turn)?14.6:8.91
       const cap=2*(abs(turn)>abs(a.turn)?1.992:1.49)/omega
       const error=clamp(a.turn-turn,-cap,cap)
       const force=(a.rate+omega*error)*time
       const fall=Math.exp(-omega*time)
       a.turn+=(error+force)*fall-error
       a.rate=(a.rate-omega*force)*fall
    }
    // Keep a screen margin for both hands at narrow zoom, including
    // phones whose shortest edge sets the width of the frame.
    const scale=min(1,.335*min(current,distance)/.139)
    x*=scale;z*=scale
    const mix=adjust?1:1-Math.exp(-8.237*time)
    a.lift+=mix*(lift-a.lift)
    a.x+=mix*(x-a.x);a.z+=mix*(z-a.z)
    if(lift===0&&a.lift<.0001)a.side=0
 }
 // A second-order follower on the combined view. A drag and the wall
 // normal can change in opposite directions on the same frame. Limit
 // their sum, while leaving the heading used for movement unfiltered.
 const mount={angle:0,rate:0,pitch:0,rateY:0,care:0}
 function pursue(error,rate,dt,omega,speed){
    const bound=2*speed/omega
    const goal=clamp(error,-bound,bound)
    const change=(rate-omega*goal)*dt
    const decay=Math.exp(-omega*dt)
    return [goal+(change-goal)*decay,(rate-omega*change)*decay]
 }
 // Seen from the foot of a drum, only one continuous sector is open
 // to the lens. Bound a horizontal drag by the tangent of the masonry
 // before casting the sight rays. Do not pitch up to chase an impossible
 // target on the far side of the tower.
 function towerSector(at,raw,dt,reset){
    const m=mount
    let aim=raw,limit=0
    m.shoulder=0;m.limit=null
    if(!nav.berth&&!nav.room&&at.y>31.926&&at.y<36.4&&!w.ferry?.ride&&!southMouth(at.x,at.y,at.z)){
       const arm=clamp(.874*distance,.262,.496)*max(.694,cos(tilt))
       for(const [x,z,r,top]of towers){
          const dx=at.x-x,dz=at.z-z
          if(at.y>top-.258||abs(dx)>r+arm+.247||abs(dz)>r+arm+.247)continue
          const d=hypot(dx,dz),gap=d-r
          if(gap>arm+.189||gap<-.687)continue
          m.shoulder=max(m.shoulder,.583*(1.-smooth(arm,arm+.168,gap)))
          const center=atan2(dx,dz),cone=Math.acos(clamp(((r+.129)**2-d*d-arm*arm)/(2*d*arm),-.999,.187))
          if(gap<arm-.012)m.limit={axis:center,extent:cone}
          const deviation=wrap(raw-center)
          const inside=abs(deviation)-cone
          if(inside<-.18)continue
          let f=deviation
          if(!reset&&inside>.103){
             const side=wrap(m.angle-center)
             const coast=abs(side)>.271?side:m.rate
             if(abs(coast)>.211&&coast*f<0)f+=coast>0?2*PI:-2*PI
          }
          const over=max(0,.18-abs(abs(f)-cone))
          const goal=center+Math.sign(f)*(min(abs(f),cone)-over*over/.72)
          const strength=(1-smooth(arm+.019,arm+.181,gap))*smooth(-.677,-.207,gap)
          const wanted=reset?raw+wrap(goal-raw):m.angle+wrap(goal-m.angle)
          aim=raw+(wanted-raw)*strength
          limit=max(limit,strength)
       }
    }
    if(reset)m.guard=0
    else if(limit)m.guard=aim-raw
    else m.guard=follow(wrap(m.guard||0),0,8.16,dt)
    return limit?aim:raw+m.guard
 }
 function bearing(raw,dt,reset){
    const m=mount
    if(reset){
       m.angle=raw;m.rate=m.rateY=0
       m.pitch=tilt;m.care=m.shoulder
       return raw
    }
    const view=smooth(.044,.23,wallView.lift)
    const onStone=smooth(.031,.289,abs(slide))
    const pressure=max(view,onStone,m.shoulder,.41*(w.leap?.glide||0))
    m.care=follow(m.care,pressure,pressure>m.care?15.4:4.72,dt)
    const u=m.care
    const [pan,rate]=pursue(wrap(raw-m.angle),m.rate,min(dt,.087),35-22.79*u,3.236-1.952*u)
    m.rate=rate
    return m.angle+=pan
 }
 function frame(dt=1/60,sun=47,dusk=false,adjust=false){
    if(!w)return null
    adjust=adjust||!aligned
    w.dusk=dusk
    const at=w.poseAt||w.at
    passWall(at,dt,adjust||!aligned)
    const guarded=towerSector(at,look+PI+wallView.turn,dt,adjust)
    const yaw=bearing(guarded,dt,adjust)
    // Holding back down stairs is intentional. Reveal the lower treads
    // on this side of the runner without turning the control axes.
    const back=w.riser*smooth(.1,.41,-w.ramp)*smooth(.21,.81,cos((w.course??w.heading)-yaw))*
       smooth(.29,.42,distance)*smooth(-.37,-.07,tilt)*(1-smooth(.26,.65,tilt))
    reverse=adjust?back:follow(reverse,back,back>reverse?5.62:3.91,dt)
    // Look over the *last* nosing as the landing comes into view. Use
    // distance along the whole arcade, so the eye never bobs over steps
    // or little intermediate rests. Manual orbit and steering stay free.
    const f=w.flight,b=f?.b
    let reveal=0
    if(b?.main!=null&&!w.leap&&!manual&&!w.rest){
       const left=(1-f.t)*b.L*b.n-(b.L-b.going*b.N)
       const ahead=f.dir*cos((w.course??w.heading)-yaw)
       reveal=(1-smooth(.12,.78,left))*smooth(-.45,-.17,left)*smooth(.59,.93,-ahead)*
          smooth(.285,.426,distance)*smooth(-.266,-.027,tilt)*(1-smooth(.305,.568,tilt))
    }
    crest=adjust?reveal:follow(crest,reveal,reveal>crest?7.16:3.86,dt)
    const move=.005+.005*w.strength+.43*drift
    // Leave both the head and the visitor in the frame as the gardener
    // turns towards them. A deliberate zoom still wins over this dolly.
    const dx=site.x-at.x,dz=site.z-at.z
    const d=hypot(dx,dz)
    const toward=(sin(look)*dx+cos(look)*dz)/max(.025,d)
    const together=at.y>31.97&&at.y<32.131?
       (1-smooth(.232,.715,d))*smooth(-.645,.632,toward)*smooth(.277,.386,distance):0
    framing=adjust?together:follow(framing,together,7.34,dt)
    const watch=w.visit,pan=watch?.pan||0
    const toll=watch?.bell?pan:0,greet=pan-toll
    // The second runner is lower and closer to the lens on ascents.
    // Open the shot once per flight. Coast past individual level treads
    // and ease back to the player's framing across the next landing.
    const following=company.other
    let pair=0
    // Keep the framing through a short hop. Bleeding off the extra arm
    // while the runner was off the steps cut off the lower visitor.
    if(following&&(!w.leap||!w.leap.sailing&&(climb>.03||w.riser>.21))&&!w.rest&&!pan){
       const p=following.at
       const behind=(p.x-at.x)*sin(yaw)+(p.z-at.z)*cos(yaw)
       const grade=max(smooth(.048,.189,slope),smooth(.009,.043,at.y-p.y),w.swim)
       const pitch=lerp(1-smooth(.4,.77,tilt),1,w.swim)
       pair=grade*smooth(.005,.103,behind)*smooth(.228,.356,distance)*(1-smooth(.49,.698,distance))*
            (1-smooth(.36,.57,at.distanceTo(p)))*smooth(-.32,-.084,tilt)*pitch
    }
    climb=adjust?pair:follow(climb,pair,pair>climb?16.7:3.8,dt)
    const ideal=distance+drift+.084*framing+.153*climb+.165*reverse+.079*crest+greet*.102+toll*(1.506-distance)
    // Slide the aim over the back rail from either side. React before
    // the line of sight reaches a single thin baluster or finial.
    const rear=w.rest?.focus?smooth(-.164,.635,-cos(w.heading-yaw))*w.rest.focus:0
    const float=w.leap?.glide||0
    // Compensate the two follow springs on a long descent. This leaves
    // the ground visible ahead without pushing the actor below the frame.
    // Keep tracking residual vertical lag while the arms fold for
    // landing. The glow outlasts contact, so both springs can settle.
    const lag=clamp(level-at.y,0,.346)
    const floatFocus=-min(lag,.9*lag+.015*smooth(.092,.217,lag))*smooth(.04,.83,w.stone||0)-.011*float
    // When the lens is about to cross a raised planter, look just over
    // its lip. On sloping ground each pot has a different exposed height.
    let rim=0
    if(at.y>31.85&&at.y<32.42&&!float){
       for(const [x,z,r] of corbeilles){
          const u=x-at.x,v=z-at.z,d=hypot(u,v),gap=d-r-.013
          if(gap>ideal+.057||gap<-.018)continue
          const front=(u*sin(yaw)+v*cos(yaw))/max(d,.001)
          if(front<-.06)continue
          const h=nav.probe(x,z,at.y,.341,.47)+.02
          const lift=smooth(.066,.14,h-at.y)
          rim=max(rim,lift*smooth(-.06,.562,front)*(1.-smooth(.061,.246,gap)))
       }
    }
    // On long descents the trailing eye must get above the line of
    // nosings. The filtered grade survives individual treads and landings.
    // Leave headroom for a deliberate upward look or a tight zoom.
    const down=w.riser*smooth(.08,.38,-slope)*smooth(-.36,-.05,tilt)*(1-smooth(.27,.64,tilt))
    const freeTilt=clamp(tilt+lerp(-(.494+.483*down)*slope,.114,reverse)+crest*(.262+.46*max(0,slope))-.085*framing+.223*float+(.701+.306*smooth(1.,2.42,abs(wallView.turn)))*wallView.lift,-16*D,64*D)
    // Ease over the uphill edge when the two travellers stop to look
    // down. A close zoom, a level pan or an upward tilt can still look
    // past the rail, without pulling the target along the floor.
    const view=nav.room==='heart'?stairVista(at,yaw+PI):0
    const vista=smooth(0,.98,view)*smooth(.189,.357,distance)*smooth(-.243,.113,tilt)
    let pathTilt=lerp(freeTilt,clamp(.586+.55*tilt,tilt,64*D),vista)
    // The low bridge has four short drops at each end. Lift the eye
    // before the first tread, then hold until the second walker clears
    // the sill. Track the span, never the height of an individual step.
    if(!w.rest&&at.y>32&&at.y<32.29&&abs(at.x+7)<.82&&abs(at.z-17.044)<2.03){
       const forward=cos(yaw)>0
       const lip=southStairs[forward?4:7]
       const along=(at.z-lip.z)*(forward?1:-1)+lip.d*.5
       // Blend by bearing rather than the orbit timeout. Small steering
       // adjustments must never switch the vertical framing on and off.
       const lookOver=smooth(-1.194,-.342,along)*(1-smooth(.047,1.156,along))*
          smooth(.49,.933,abs(cos(yaw)))*smooth(-.249,-.109,tilt)*smooth(.241,.428,distance)*
          (1-smooth(.487,.731,abs(at.x-lip.x)))*(1-smooth(32.149,32.283,at.y))
       pathTilt+=max(0,.235+.27*tilt-pathTilt)*lookOver
    }
    const tiltRequest=lerp(lerp(lerp(pathTilt,max(pathTilt,.573),rim),.109,greet),.249,toll)
    if(adjust||!aligned)mount.pitch=tiltRequest
    else{
       const [up,rate]=pursue(tiltRequest-mount.pitch,mount.rateY,min(dt,.087),27.3-12.64*mount.care,2.237-.946*mount.care)
       mount.pitch+=up
       mount.rateY=rate
    }
    const wanted=mount.pitch
    const low=lerp(wanted,max(wanted,.172),rear)
    const rails=railAngle(at,yaw,nav.around(at,yaw,low,ideal),ideal,w.ferry.ride)
    // At a low angle raise the point of interest from the shoulders towards
    // the head. This leaves room for the shoes without putting the camera
    // on the ground when the player looks up at the tree.
    const gaze=.0387*smooth(.053,.276,-rails)*smooth(.233,.43,current)
    gazeOffset=adjust?gaze:follow(gazeOffset,gaze,9.9,dt)
    const root=clamp(rails*-1.,0,.174)
    focus.set(at.x-sin(yaw)*move+wallView.x,level+floatFocus+.0956+.046*rim-.013*(1.-smooth(.188,.321,current))+.037*root+gazeOffset+.011*w.running+.041*framing-.0109*(w.rest?.focus||0)+.0342*rear,at.z-cos(yaw)*move+wallView.z)
    focus.y+=.032*w.swim-.034*climb-.027*crest
    // Share the frame without rotating the movement axes. Slide only
    // along the lens's right vector and release the moment a drag begins.
    const keeper=nav.keeper
    let share=0
    if(keeper&&!manual&&!pan&&!w.leap&&!w.rest){
       const x=keeper.x*.1-at.x,z=keeper.z*.1-at.z
       const across=x*cos(yaw)-z*sin(yaw)
       // Feed a steady approach into the two damped stages below. A
       // third ease here bunches most of the motion into the gesture.
       const room=min(1,w.idle/.884)*smooth(.30,.426,distance)*
          (1-smooth(.474,.772,hypot(x,z)))*smooth(-.082,.147,-x*sin(yaw)-z*cos(yaw))
       // Frame the offered hand and its visitor as a group. As the
       // keeper moves across the frame, let parallax separate the hand
       // from a companion's hat. Limit the arc near the window jamb.
       const inset=smooth(.154,.347,abs(across))
       share=clamp(across*(.345-.103*inset),-.137,.137)*room
    }
    // On the first step out of a greeting idle resets immediately.
    // Ease the shoulder target as well as the boom, so its return starts
    // gently. A manual look still releases the assist straight away.
    // The first two steps already carry both walkers to the edge of
    // the frame. Hold the keeper's side a little longer, then recover
    // the normal tracking rate as the party clears the hand.
    const pace=share?7.28:7.28-5.41*smooth(.0001,.051,abs(beside))
    shoulder=adjust||manual?share:follow(shoulder,share,pace,dt)
    beside=adjust?share:follow(beside,shoulder,manual?8.35:pace,dt)
    const guardSide=stairShoulder(w,yaw,ideal)
    lane=adjust?guardSide:follow(lane,guardSide,10.32,dt)
    // Leave room between the cap and the moving palm before the
    // bird settles. A slightly wider shoulder arc also keeps both
    // travellers clear of the window jamb. Retain the crop signal.
    const track=clamp(beside*1.203,-.137,.137)+lane
    focus.x+=cos(yaw)*track;focus.z-=sin(yaw)*track
    focus.y+=.173*abs(beside)
    // At the gangway, keep the arch and centre aisle in the same shot
    // when the walkers trade places. Frame the member nearest the axis,
    // blending symmetrically across it. The crowd and both feet stay put.
    // Orbiting, moving on or zooming in releases this before the wall tests.
    if(nav.berth&&following&&!w.ferry.ride&&!w.leap&&!w.rest&&distance>.48&&abs(at.z-quay.z)<.45){
       const p=following.at
       const range=max(hypot(at.x-quay.x,at.z-quay.z),hypot(p.x-quay.x,p.z-quay.z))
       const hold=(1-smooth(.158,.426,range))*smooth(.48,.66,distance)*
          smooth(.929,.998,cos(yaw))*(1-smooth(.02,.085,abs(p.y-at.y)))
       const share=hold*smooth(-.112,.112,abs(at.x-quay.x)-abs(p.x-quay.x))
       focus.x+=share*(p.x-at.x)
       focus.z+=share*(p.z-at.z)
    }
    if(pan){
       const offset=greet*.284
       focus.x+=dx*offset;focus.z+=dz*offset
       // On the way out the boom opens more slowly than the tilt.
       // Base the lift on the room the lens actually has at this frame.
       const room=max(0,.718*current*tan((fov+10.41*toll)*D/2)-.101)
       focus.y+=.042*greet+min(.526*toll,room)
    }
    // Pavements and the tops of shallow steps are walkable surfaces.
    // They aren't walls, so the normal line-of-sight trace ignores them.
    // Check the camera footprint and both lower corners of the frame too.
    // Use a larger clearance while aiming and keep a small buffer in
    // reserve during a sudden pan or when moving backward up the steps.
    const pedestal=(phi,az,len,preview)=>{
       if(phi>.315||len<.112)return phi
       const x=sin(az),z=cos(az),d=len*cos(phi)
       const behind=preview?.063:.023
       // The virtual lower limit belongs to the smooth camera track, not
       // the stepped collision mesh at the heels. Keep all actual lens
       // probes below, including the one just behind a downhill traveller.
       const bank=w.leap?0:max(w.grade,w.riser)
       let bottom=lerp(max(level-.037,at.y-.046),level-.022,smooth(.19,.57,bank))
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
    // A central ray can clear a root while the trunk hides the whole
    // body below the shoulders. On the lawn protect the knees, so
    // a step or a low, walkable root does not pitch the camera up.
    const lawn=at.y>31.93&&at.y<=34.26&&!w.leap&&!w.rest
    const limb=at.y>34.26?V(at.x,at.y+.022,at.z):lawn?V(at.x,at.y+.043,at.z):null
    // The composition leads a fast glide by half a metre. That target
    // can pass behind a branch or a post while the torso stays clear.
    // Cast from the wearer, then convert the hit to camera arm length.
    const chest=V(at.x,at.y+.093,at.z)
    const drum=nav.room==='heart'&&spiralLens(at)
    const cover=(phi,bias=0,feet=true)=>{
       eye.copy(focus).add(polar(ideal*cos(phi),yaw+bias,ideal*sin(phi)))
       const origin=limb||float>.03?chest:focus
       const span=eye.distanceTo(origin)
       let sight=ideal-span+nav.sight(origin,eye,min(.023,.0037+.0295*cos(phi)))
       if(feet&&limb&&sight>.13){
          const reach=eye.distanceTo(limb)
          const clear=nav.sight(limb,eye,lawn?.023:.016)
          if(clear<reach-.003)sight=min(sight,ideal*clear/reach)
       }
       const limit=cabinSight(focus,eye,w.ferry,sight>=ideal-.002?ideal:max(.071,sight-.031))
       return drum?min(limit,drum(focus,eye,ideal)):limit
    }
    let angle=h,room=cover(angle),deflect=0
    const near=min(.29,.828*ideal)
    if(room<near){
       // A waist-high rail only needs a short lift. At a tall wall, slide
       // the eye sideways along the stone instead of flipping overhead.
       const limit=max((side&&abs(slide)>.022?20:lawn?(mount.shoulder?45:60):limb?51:41)*D,h)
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
    const pitch=adjust?angle:before+clamp(advance,-(2.034-.693*seating)*dTime,(lawn?1.978:3.21-1.73*seating)*dTime)
    const bias=slide*clamp(.932-abs(slide)*.48,.132,.733)
    const assistTurn=!drag&&!float?1.-smooth(.121,.32,room):0
    const wantedAz=yaw+bias*(1.-smooth(.224,.565,manual)*(1.-assistTurn))
    if(adjust||!aligned){
       aligned=true
       heading=wantedAz
       framing=together
    }
    // A hand held against a jamb may shorten the boom, but the
    // alternate escape rays must not ratchet it against a held drag.
    const hand=adjust?0:drag
    drag=0
    const arc=wrap(wantedAz-heading)
    const turn=hand*arc<0?0:arc
    const cap=(3.043-1.361*mount.care)*dTime
    const delta=clamp(turn,-cap,cap)
    const span0=min(ideal,.172)
    // A briefly shorter arm is preferable to alternating between a high
    // and a low view on successive courses of an arch.
    const cruise=lerp(.338,.257,float)
    const stable=clamp(min(cruise,current-1.38*dTime),span0,ideal)
    // A low root can be cleared from above. Reserve the wider arc for
    // the open lawn, never for the face of a white tower.
    const high=max((lawn&&!mount.shoulder?60:46)*D,angle,low)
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
             +(lawn&&abs(el-before)>2.24*dTime?3.96*max(0,abs(arc)-2.243*dTime):0)
             +(1.139+1.476*gap)*abs(el-targetPitch)+.157*abs(pitch-el)
       }
       let best=cost(delta,pitch,arm)
       // Include the previous azimuth so that the pole never snaps through
       // a narrow gap between samples.
       if(best>.00001){
          const alpha=heading-yaw
          const side=hand||(delta>=0?1:-1)
          for(const dy of [targetPitch,pitch,before,min(high,before+boomRate*dTime),max(-16*D,before-boomRate*dTime)]){
             for(const da of [delta,delta*.5,0.,-side*.47*cap,side*cap,-side*cap]){
                // Holding the old azimuth forever is a cheap solution
                // for the solver at a right-angle corner. Reserve some
                // travel for a held pan and shorten the pole instead.
                if(da*hand<0||hand*turn>.092&&!mount.limit&&abs(da)<abs(delta)*.43)continue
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
    // Let the lower ray steer the pitch around a branch. A momentarily
    // hidden boot alone must never collapse the full follow distance.
    if(limb&&arm<ideal)arm=max(arm,cover(rise,heading-yaw,false))
    const reach=min(passMast(focus,heading,attitude,ideal),alongRail(focus,heading,attitude,ideal))
    // When a pan is about to take the lens past a column, its inner
    // shoulder sees the jamb first. Use this as advance notice for the
    // dolly only, without swerving the player's movement frame.
    let guard=ideal
    if(drum&&abs(pivot)>.16*dTime){
       const phi=heading+clamp(.118*pivot/dTime,-.28,.28)
       eye.copy(focus).add(polar(ideal*cos(attitude),phi,ideal*sin(attitude)))
       guard=drum(focus,eye,ideal)+.049
    }else if(hand&&limb&&abs(turn)>.017&&!float){
       const phi=heading+clamp(turn,-.138,.138)
       eye.copy(focus).add(polar(ideal*cos(attitude),phi,ideal*sin(attitude)))
       const hit=nav.sight(chest,eye,.045)
       guard=max(.139,ideal-eye.distanceTo(chest)+hit)
    }
    const open=min(arm,guard,reach,lerp(ideal,min(ideal,.286),smooth(.421,.967,attitude)*smooth(.04,.408,abs(turn))))
    const settle=open>current?6.34:26.36
    const eased=follow(current,open,settle,dt)
    current=max(.084,current+clamp(eased-current,-2.16*dTime,1.71*dTime))
    if(adjust)current=max(.084,open)
    current=min(current,max(.084,arm+.023))
    attitude=pedestal(attitude,heading,current,false)
    // A low orbit around a swimmer should skim the surface, never
    // switch the third-person camera into the drowned street.
    if(w.swim>.01)attitude=max(attitude,Math.asin(clamp((poolLevel+.046-focus.y)/current,-1,1)))
    const factor=clamp((.248-current)/.144)
    // A narrow return can push the other traveller to the high corner.
    // Give the shoulders some space during the dolly, without using the
    // head animation or the height of individual treads to set the lens.
    const tightPair=following?smooth(.18,.43,w.riser)*(1.-smooth(.243,.449,current)):0
    const field=(fov+13*factor+5.74*tightPair+2.28*climb+3.21*framing+10.41*toll)*D
    // Keep the *width* of the near plane clear when the field opens
    // over a shoulder. The central ray can be parallel to a wall at a
    // distance smaller than a screen corner, especially at a jamb.
    if(lawn&&current<.291){
       const l=current-.028,d=l*cos(attitude)
       const x=d*sin(heading),z=d*cos(heading)
       const y=focus.y+l*sin(attitude)-.076
       const width=.028*tan(field/2)*2+.002
       for(let i=0;i<2;i++){
          const near=nav.contact(focus.x+x,y,focus.z+z,width,true)
          if(!near||near.depth<.00001)break
          const push=min(.029,near.depth)*(1.-smooth(.257,.291,current))
          focus.x+=near.x*push;focus.z+=near.z*push
       }
    }
    // Past the low shoulder position, tilt the lens about its own centre.
    // Continuing to orbit the feet here would put the eye below the floor.
    // At a close return the near plane can shear the hair before the
    // eye touches the masonry. Frame the chest from the same shoulder,
    // level the lens, and keep the orbit and movement axes unchanged.
    // Only assist an obstructed follow shot. During a pan the user
    // controls the angle and the measured corners stay inside the jamb.
    mount.pan=adjust?0:hand?1:max(0,(mount.pan||0)-dt*2.5)
    const assist=nav.room==='heart'||nav.berth||w.ferry.ride||w.rest||w.swim>.05?0:
       1-smooth(.005,.3,mount.pan)
    const amount=(1-smooth(.138,.319+.123*float,current))*assist
    const value=adjust?amount:follow(mount.fold||0,amount,amount>mount.fold?22:8,dt)
    const fold=mount.fold=value<.0001?0:value
    const free=max(current,(.168+.048*float)*assist)
    const part=assist*(1-smooth(.165+.092*float,.254+.107*float,current))
    if(fold>0){
       focus.lerp(chest,fold*.964)
       focus.y+=.011*fold
    }
    const sky=nav.room?min(0,tilt+9*D):0
    skyAngle=adjust?sky:follow(skyAngle,sky,17.2,dt)
    // Reveal the steps below by tilting about the *clear eye*. Pulling
    // the physical aim downhill can put it inside a stair rail and
    // collapse the boom. Ease out when a tight wall shortens the arm.
    const lower=.204*reverse*smooth(.179,.683,current)*(1-smooth(.36,.72,attitude))
    const request=lerp(attitude,clamp(tiltRequest+.154,.086,.427),fold)+skyAngle+lower
    const limitPitch=3.25*dTime
    const lensPitch=mount.el=adjust||!fold?max(-83*D,request):
       max(-83*D,clamp(request,mount.el-limitPitch,mount.el+limitPitch))
    if(skyAngle||lower){
       const d=current*(cos(attitude)-cos(lensPitch))
       focus.x+=sin(heading)*d;focus.z+=cos(heading)*d
       focus.y+=current*(sin(attitude)-sin(lensPitch))
       if(skyAngle)focus.y=max(focus.y,at.y+.057-current*sin(lensPitch))
    }
    // Offset along the frame rather than swinging the camera around a
    // pilaster. The doorway and both movement axes stay on the same side.
    let yieldToWall=0
    if(part>0&&nav.room==='grove'){
       const r=.269,c=cos(heading),s=sin(heading)
       const wall=nav.contact(at.x,at.y,at.z,r)
       if(wall){
          const lateral=c*wall.x-s*wall.z,along=s*wall.x+c*wall.z
          const gap=r-wall.depth+.148*along
          if(abs(lateral)>.28&&gap<.049)yieldToWall=clamp((.049-gap)/lateral,-.128,.128)*part
       }
    }
    const x=mount.skip=adjust?yieldToWall:follow(mount.skip||0,yieldToWall,abs(yieldToWall)>abs(mount.skip)?24:10,dt)
    focus.x+=cos(heading)*x;focus.z-=sin(heading)*x
    // The pilaster can hide the tapered wall from a body contact
    // query. After the tilt and shoulder shift, keep the full near
    // plane on the aisle side of the window, even on the landing tick.
    if(nav.room==='grove'){
       const arm=free*cos(lensPitch)
       const [u,s]=inPortal((focus.x+arm*sin(heading))*10,(focus.z+arm*cos(heading))*10)
       if(s>0&&s<facade&&abs(u)<8){
          const room=hallWidth(s)-.53
          const correction=(clamp(u,-room,room)-u)*.1*smooth(0,2.14,s)*(1-smooth(facade-3,facade,s))
          focus.x+=cos(gate.angle)*correction
          focus.z-=sin(gate.angle)*correction
       }
    }
    return {
       i:-1,az:heading/D,el:lensPitch/D,distance:free,shelter:part,span:free*2*tan(field/2),focus:focus.toArray(),
       moveX:0,moveY:0,live:true,time,dt,plain:false,hero:false,traveller:w,keeperSide:beside,
       scaleStudy:w.dockScale,sun,dusk,shafts:.937
    }
 }
 function exit(){attempt++;w=null;company.follow(null,0)}
 // A first map trip already waits for the gallery worker. Survey the
 // moving deck in short turns during that wait, keeping the new layer
 // invisible until berthLayer commits this particular trip. A cancelled
 // trip can leave a partial survey for the next trip or a pilot landing.
 async function destinationChart(landmark,run){
    const surface=await chart(landmark.layer==='dock',true)
    if(landmark.id!=='dock'||!surface.berth||run!==attempt||shipReady)return surface
    const group=mooredShip?.(false)
    if(!group?.arrival)return surface
    while(run===attempt&&!shipReady){
       const start=performance.now()
       do{shipReady=surface.prepareShip(group)}while(!shipReady&&performance.now()-start<4)
       if(!shipReady){
          if(globalThis.scheduler?.yield)await globalThis.scheduler.yield()
          else await new Promise(done=>setTimeout(done,0))
       }
    }
    return surface
 }
 async function teleportTo(landmark,boy=w?.boy??false,t=w?.clock??0,ship=false,opening=null){
    const run=++attempt
    const together=landmark.room==='grove'||landmark.id==='grove'
    const interior=landmark.room||(together?'grove':null)
    const northern=!interior&&landmark.layer==='dock'&&(landmark.spawn?.[1]??landmark.z)< -21
    const preview=northern&&ship&&landmark.id==='dock'&&opening?opening():0
    const [actor,outer]=await Promise.all([wardrobe.load(boy),destinationChart(landmark,run),
       wardrobe.load(!boy),interior?rooms.prepare(interior):northern&&rooms.prepare('heart',preview)])
    // The ship can already have started or the user may have opted
    // out of the wide shot while the moving deck was being surveyed.
    if(preview&&run===attempt&&!opening())await rooms.prepare('heart')
    // An instant map arrival skips the normal approach to the south gate.
    // Finish just that view while the old location is still on screen.
    if(together&&!landmark.room&&run===attempt)await rooms.primeGrove?.(()=>run===attempt)
    if(run!==attempt)return null
    const surface=landmark.room?rooms.get(landmark.room).nav:outer
    const old=nav
    nav=berthLayer(surface,!!ship)
    try{
       const next=place(actor,landmark.spawn,t)
       next.dockScale=shipVisible=!!ship
       return next
    }catch(e){nav=old&&berthLayer(old);throw e}
 }
 const api={rooms,prepare,preparePort,enter,exit,step,frame,ride,respond,teleportTo,onRescue:null,
   ready:(boy,i)=>!!cache[+(startNear(i)[3]<10)]&&wardrobe.cache.has(boy)&&wardrobe.cache.has(!boy),
   get seat(){return w?.leap?null:w?.rest?.b||nearby(w)},
   get aboard(){return aboard()},orbit,center,lens,change,load:wardrobe.load,place,
   get hero(){return w},get friend(){return company.other},get facing(){return look},get ground(){return nav}}
 return api
}
