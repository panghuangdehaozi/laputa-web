import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,DirectionalLight,Vector3} from 'three'
import {workshop} from '../v2/造型.js'
import {terrace} from '../v2/上城.js'
import {survey} from '../v2/旅人/踏勘.js'
import {routesIn} from '../v2/旅人/随行.js'
import {companions,shadowKit} from '../v2/旅人/同行者.js'
import {compass,atPad,foot} from '../v2/停机坪.js'
import {westHoist,liftPoint,lift,fromLift} from '../v2/云梯.js'
import {stoneRoads} from '../v2/阶街.js'
import {slopes} from '../v2/旅人/梯距.js'
import {visits,district} from '../v3/水庭漫游.js'
import {hilltop,causeway} from '../v3/水系.js'

globalThis.LOOMS=['A','B'].map(name=>new Uint8Array(readFileSync(new URL('../v2/旅人/'+name+'.ao',import.meta.url))))
const W=workshop()
terrace(W)
stoneRoads(W)
westHoist(W)
const city=W.finish()
for(const m of city.children)m.geometry.computeBoundingBox()
const upper=survey(city)
const ink={...shadowKit(),uSun:{value:new Vector3(0,1,0)}}
const wardrobe=companions(new Scene(),ink,{},new DirectionalLight(),false)
const route=routesIn(city,wardrobe)

test('Close garments, distant outlines and projected shadows share a single skinned vertex set',async()=>{
 for(const boy of [false,true]){
    const p=await wardrobe.load(boy)
    p.fit(300,false)
    const full=p.surface.geometry,stamp=p.mask.geometry
    assert.ok(stamp.index.count<full.index.count*.68)
    assert.ok(stamp.index.count>full.index.count*.52)
    assert.equal(stamp.index.count%3,0)
    for(const [name,a] of Object.entries(full.attributes))assert.equal(stamp.attributes[name],a)
    const used=new Uint8Array(full.attributes.position.count)
    for(const k of full.index.array)used[k]=1
    assert.ok(stamp.index.array.every(k=>used[k]===1))
    for(const [pixels,expected] of [[170,full],[129,stamp],[172,stamp],[218,full]]){
       p.fit(pixels,false)
       assert.equal(p.surface.geometry,expected)
       assert.equal(p.line.geometry,expected)
    }
    const foot=p.line.boundingSphere
    assert.equal(foot,p.surface.boundingSphere)
    p.fit(300,true)
    assert.ok(p.line.boundingSphere.radius>foot.radius*2)
    p.fit(300,false)
 }
})
test('A diagonal brush clears the keeper without walking through him or sticking to a tangent',async()=>{
 const {site}=await import('../v2/园丁.js')
 for(const boy of [false,true])for(const [walk,strafe] of [[88,70],[68,74],[88,45],[88,58]]){
   const w=await route.enter(boy,0,0,[8.949,19.62,184.64,32.053,6.2])
   const dt=1/60
   route.frame(dt,47,false,true)
   const tick=keys=>{route.step(dt,keys);route.frame(dt)}
   for(let j=0;j<walk;j++)tick({y:1})
   for(let j=0;j<31;j++)tick()
   let min=1
   for(let j=0;j<380&&w.distance<27;j++){
      tick({y:1,run:true,x:j<strafe?-1:0})
      min=Math.min(min,Math.hypot(w.at.x-site.x,w.at.z-site.z))
   }
   assert.ok(min>.139,'inside the keeper at '+min)
   if(strafe===58)assert.ok(w.distance<18&&w.speed<.04,'a head-on approach must come to a stop '+w.distance)
   else assert.ok(w.distance>=27&&!w.leap,'stuck after '+w.distance+' metres')
   route.exit()
 }
})

test('Summoning under an overhang during a glide never probes a nonexistent floor',async()=>{
 const {cruiser}=await import('../v2/航行/巡航.js')
 const visitor={at:new Vector3(0,24,0),leap:{sailing:true},nav:{probe:()=>-Infinity}}
 const air={
    dist(p){
       assert.ok([p.x,p.y,p.z].every(Number.isFinite),'invalid overhang sample')
       return Math.max(23.93-p.y,Math.hypot(p.x,p.z)-.16)
    },
    beam(_,d,limit){assert.ok(Number.isFinite(limit));return limit}
 }
 const machine=cruiser(air,true)
 assert.equal(machine.summon(visitor,.13),true)
 const {pos,gap}=machine.status()
 assert.ok(pos.every(Number.isFinite)&&pos[1]>24&&gap>0)
 assert.ok(Math.hypot(pos[0],pos[2])<.5,'local side clearance was missed')
})

test('Tower takeoff shares a tile across the skids, wings and upward safety sweep',async()=>{
 const {airspace}=await import('../v2/航行/空域.js')
 const {cruiser}=await import('../v2/航行/巡航.js')
 const sky=airspace(city),regular=airspace(city)
 const slow=cruiser({...regular,primeLaunch:undefined},true)
 const visitor={at:new Vector3(-30.061845,32.534309,35.236145),nav:upper}
 for(const a of [-.705,.87,2.426,-2.275]){
    const plane=cruiser(sky,true)
    assert.equal(plane.summon(visitor,a),true)
    assert.equal(slow.summon(visitor,a),true)
    for(const key of ['pos','gap','bearing'])assert.deepEqual(plane.status()[key],slow.status()[key])
 }
 assert.equal(sky.stats().tiles,1)
 assert.ok(regular.stats().tiles>=6)
})

test('Calling G from a wall, bench, edge or stair keeps the boarding path in the same room',async()=>{
 const {airspace}=await import('../v2/航行/空域.js')
 const {cruiser}=await import('../v2/航行/巡航.js')
 const sky=airspace(city)
 await route.rooms.prepare('grove')
 await route.rooms.prepare('heart')
 for(const [room,x,y,z,yaw,leap] of [
    ['heart',1.65,1.25,-23.63326,Math.PI],
    ['grove',-7.45786,32.0594,13.10135,2.307],
    ['',-30.27738,32.201,38.05954,5.578],
    ['',-32.75865,32.143,40.49637,2.436],
    ['',-32.18638,32.1705,40.20508,5.6,true]
 ]){
    const nav=room?route.rooms.get(room).nav:upper
    const air=nav.flight?.()??sky
    for(let i=0;i<4;i++){
       const machine=cruiser(air,true),a=yaw+i*Math.PI/2
       const at=new Vector3(x,y,z),mark=[room,x,z,i]
       assert.ok(machine.summon({at,nav,leap},a),'no boarding path '+mark)
       const {pos,gap,bearing:heading}=machine.status()
       assert.ok(Math.cos(heading-a)>.99&&gap>.001,'changed heading or struck a wall '+mark)
       assert.ok(Math.hypot(pos[0]-x,pos[2]-z)<.319,'distant pickup '+mark+' → '+pos)
       const from=new Vector3(x,y+.102,z),to=new Vector3(...pos)
       assert.ok(nav.sight(from,to,.011)>=from.distanceTo(to)-.002,'walk through masonry '+mark)
    }
 }
})

test('A G takeover under a low arch holds station and keeps the chase camera outside the seats',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {PerspectiveCamera}=await import('three')
 const {tour}=await import('./v3-walk.mjs')
 const {routes}=await import('./v3-motion.cjs')
 const air=airspace(city),pilot=navigation(air,route.rooms),lens=new PerspectiveCamera()
 const plazas=[(await routes())[0].entry,...tour.filter(v=>v.entry&&/望云室|窗台外/.test(v.title)).map(v=>v.entry)]
 assert.equal(plazas.length,3)
 for(const [i,entry] of plazas.entries()){
    const w=await route.teleportTo(entry,true,0)
    const a=route.frame(1/60,48,false,true).az*Math.PI/180
    lens.position.copy(w.at).add(new Vector3(.5*Math.sin(a),.145,.5*Math.cos(a)))
    lens.lookAt(w.at)
    assert.notEqual(pilot.take(false,false,lens,w),false)
    const [x,h,z]=pilot.status().pos
    assert.ok(Math.hypot(x-w.at.x,z-w.at.z)<.18)
    for(let j=0;j<120;j++){
       const {arm,pos,eye,yaw,gap}=pilot.status()
       assert.ok(arm>.399,'inside a seat at '+[i,j,arm])
       assert.ok(air.dist(new Vector3(...eye))>.03,'eye in the wall')
       assert.ok(Math.cos(a-yaw)>.999,'camera changed the steering')
       assert.ok(gap>=0&&Math.hypot(x-pos[0],z-pos[2])<.004,'hit the ceiling and slid at '+[i,j])
       assert.ok(Math.abs(pos[1]-h)<.041,'automatic ascent under a roof')
       pilot.advance(1/60)
    }
    route.exit();pilot.releaseToCruise()
 }
})

test('The pair stagger along the flagstones at the colony and leave each other a passing lane',async()=>{
 const {sill:s}=await import('../v3/水系.js')
 const entry={spawn:[s.x-.791,s.z+.127,90,s.y+.01,7,.43]}
 for(const boy of [true,false]){
    const lead=await route.teleportTo(entry,boy,0),follow=route.friend
    let flowers=0,overlap=0,gap=Infinity
    for(let i=0;i<969;i++){
       const u=lead.at.x-s.x
       const stop=i<145||i<543&&u>-.009||i>=543&&u<-.821
       route.step(1/60,stop?{}:{heading:i<543?Math.PI/2:-Math.PI/2,amount:1})
       const a=lead.at,b=follow.at
       assert.ok(follow===route.friend&&!lead.leap&&!follow.leap&&!follow.inWater&&!lead.inWater)
       gap=Math.min(gap,a.distanceTo(b))
       if(Math.abs(b.x-s.x)<.263&&b.z>s.z+.219)flowers++
       // Lateral separation from the water, with the camera beside the
       // opposite arch. Allow the brief occlusion while they pass.
       if(i>375&&i<740&&Math.abs(.846*(b.x-a.x)+.533*(b.z-a.z))<.048)overlap++
    }
    assert.ok(gap>.049&&flowers<22&&overlap<72,JSON.stringify({gap,flowers,overlap}))
    assert.ok(follow.at.x<s.x-.57&&lead.at.x<s.x-.8)
    route.exit()
 }
})

test('G meets swimmers above the waterline without treating the water as a wall',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {level}=await import('../v3/水系.js')
 const {PerspectiveCamera}=await import('three')
 const pilot=navigation(airspace(city),route.rooms),lens=new PerspectiveCamera()
 for(const boy of [false,true]){
    const w=await route.teleportTo({spawn:[-5.13,16.995,180,32.065,29,.459]},boy,0)
    for(let j=0;j<96;j++)route.step(1/60,{y:1,run:true})
    assert.ok(w.swim>.94)
    const p=w.at.clone()
    for(let k=0;k<8;k++){
       const a=k*Math.PI/4
       lens.position.copy(p).add(new Vector3(.51*Math.sin(a),.19,.51*Math.cos(a)))
       lens.lookAt(p.x,p.y+.11,p.z)
       assert.notEqual(pilot.take(false,false,lens,w),false,'water blocked pickup '+[boy,k])
       const {pos,gap,yaw}=pilot.status()
       assert.ok(pos[1]>level+.102&&pos[1]<level+.421&&gap>0)
       assert.ok(Math.hypot(pos[0]-p.x,pos[2]-p.z)<.001&&Math.cos(yaw-a)>.99)
       assert.ok(w.at.equals(p),'boarding moved the swimmer before the swap')
       pilot.releaseToCruise()
    }
    route.exit()
 }
})

test('Wading through marginal reeds does not block a vertical pickup, the hull still clears the bank',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {level}=await import('../v3/水系.js')
 const pilot=navigation(airspace(city),route.rooms)
 for(const [x,z] of [[-3.1314,27.7894],[-6.5384,31.366],[28.5958,11.9825],[31.3746,8.4602]]){
    const y=upper.probe(x,z,level,.026,.13)
    assert.ok(y<level-.01&&!upper.contact(x,y,z,.049))
    const at=new Vector3(x,y,z)
    for(let k=0;k<4;k++){
       assert.notEqual(pilot.take(false,false,null,{nav:upper,at,heading:k*Math.PI/2}),false,'failed at '+[x,z,k])
       const {pos,gap}=pilot.status()
       assert.ok(gap>.0029&&pos[1]>level+.125&&pos[1]<level+.421)
       assert.ok(Math.hypot(pos[0]-x,pos[2]-z)<.001)
       pilot.releaseToCruise()
    }
 }
})

test('G on the tower cannot pull a walker back to an aircraft still returning across the sky',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const pilot=navigation(airspace(city),route.rooms)
 pilot.take(false,true)
 for(let i=0;i<144;i++)pilot.advance(1/60,{climb:1})
 pilot.releaseToCruise()
 pilot.cruiseOnly(1/60)
 const w=await route.teleportTo({spawn:[compass.x+.213,compass.z,6,compass.y,0]},false,0)
 assert.ok(atPad(w.at,.304))
 assert.ok(pilot.plane.homebound&&!pilot.plane.parked&&w.at.distanceTo(pilot.plane.at)>1)
 assert.notEqual(pilot.take(false,true,null,w),false)
 const {pos,gap}=pilot.status()
 assert.ok(w.at.distanceTo(new Vector3(...pos))<.39&&gap>=0,'boarded the empty return flight')
 assert.ok(!pilot.plane.board,'no boarding animation in empty air')
 route.exit()
})

// Signed distance up from the bottom edge of a 16:9 perspective image.
function bottom(p,v){
   const D=Math.PI/180
   const a=v.az*D,b=v.el*D,[x,y,z]=v.focus
   const back=(p.x-x)*Math.sin(a)+(p.z-z)*Math.cos(a)
   const depth=v.distance-back*Math.cos(b)-(p.y-y)*Math.sin(b)
   return .5+((p.y-y)*Math.cos(b)-back*Math.sin(b))*v.distance/(depth*v.span)
}

test('A stair U-turn transfers the load before lifting the next foot and reaches down the flight',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const dt=1/60
 for(const [i,{entry}] of (await routes()).entries())if(i)for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    const az=w.heading,n=w.actor.link
    let hung=0,stall=0,held=0,unloaded=0,knee=-1,turned=false,perched=0
    let lead=0,answer=0
    for(let t=0;t<286;t++){
       const before=w.heading
       route.step(dt,{y:t<14?0:t<204?1:-1,run:t<204||t>227,jump:t>=74&&t<96})
       route.frame(dt,48,false,!t)
       if(t<204)continue
       if(!lead&&Math.cos(w.heading-w.wish)>-.89)lead=t
       if(!answer&&Math.cos(route.friend.heading-w.wish)>-.89)answer=t
       if(t<242&&w.feet.some(f=>f.mark.y>w.at.y+.026))hung++
       if(Math.cos(w.heading-az)>-.95){
          if(w.feet.every(f=>f.air))unloaded++
          held=Math.abs(w.heading-before)<.025?held+1:0
          stall=Math.max(held,stall)
       }else if(t<=243)turned=true
       if(t>=207&&t<231&&w.feet.some(({s})=>{
          const k=n['knee'+s].getWorldPosition(new Vector3())
          const h=n['leg'+s].getWorldPosition(new Vector3())
          return k.y>h.y-.103
       }))perched++
       if(t>=255)for(const {s} of w.feet){
          const k=n['knee'+s].getWorldPosition(new Vector3())
          const h=n['leg'+s].getWorldPosition(new Vector3())
          knee=Math.max(knee,k.y-h.y)
       }
    }
    assert.ok(turned&&stall<=4&&unloaded<=8&&hung<=9,'pivot '+[i,boy,turned,stall,unloaded,hung])
    assert.ok(answer-lead>=2&&answer-lead<=10,'partner mirrors or misses the reversal '+[i,boy,lead,answer])
    assert.ok(perched<=4,'frozen knee in stair turn '+[i,boy,perched])
    assert.ok(knee<.045,'downstairs knee above hip '+[i,boy,knee])
    route.exit()
 }
})

test('A returning pair keeps its walking lanes and pivots just once on the long stair',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[1],dt=1/60
 for(const boy of [true,false])for(const run of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    const mate=route.friend
    let near=2,away=0,old=0,once=0,settled=0,off=0,wide=0
    for(let t=0;t<316;t++){
       route.step(dt,{y:t<14?0:t<204?1:-1,run:run&&(t<204||t>227),jump:run&&t>=74&&t<96})
       route.frame(dt,48,false,!t)
       if(t<203)continue
       const {z,x}=mate.at
       if(t===203){old=z;once=x;continue}
       const lateral=Math.abs(x-w.at.x)*10
       near=Math.min(near,lateral)
       wide=Math.max(wide,lateral)
       off=Math.max(off,Math.abs(x-once)*10)
       if(z>old+.0001)settled++
       if(settled>1)away=Math.max(away,old-z)
       old=z
       const turn=Math.abs(Math.atan2(Math.sin(mate.heading-w.wish),Math.cos(mate.heading-w.wish)))
       if(turn<1.22)assert.ok(Math.cos(mate.wish-w.wish)>.35,'aimed back up the steps '+[boy,run,t])
       if(t>=265)assert.ok(turn<.45,'has not faced the downhill landing '+[boy,run,t,turn])
    }
    assert.ok(near>1.14&&wide<1.77&&off<.23,'chased a rotating shoulder '+[boy,run,near,wide,off])
    assert.ok(settled>53&&away<.0002,'resumed the climb after turning '+[boy,run,settled,away])
    route.exit()
 }
})

test('The partner at a stair landing never turns back to an abandoned shoulder slot',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[0],dt=1/60
 for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    let turned=false
    for(let t=0;t<206;t++){
       route.step(dt,{y:t<84?1:-1})
       route.frame(dt,48,false,!t)
       if(t<84)continue
       const alignment=Math.cos(w.wish-route.friend.heading)
       if(turned)assert.ok(alignment>.05,'turned up the wrong lane '+[boy,t,alignment])
       turned||=alignment>.42
    }
    assert.ok(turned&&route.friend.speed>.71)
    route.exit()
 }
})

test('A quick orbit and reversal by the stair rail cannot put the eye or aim through either runner',async()=>{
 const cuts=await (await import('./v3-motion.cjs')).routes()
 for(const [k,lens,offset,yaw] of [[3,.405,0,25],[2,.428,-.231,25],[1,.428,-.231,25],[2,.332,0,0]]){
    const c=cuts[k],spawn=[...c.entry.spawn],D=Math.PI/180
    spawn[5]=lens
    const a=spawn[2]*D
    spawn[0]+=offset*Math.cos(a);spawn[1]-=offset*Math.sin(a)
    const w=await route.teleportTo({...c.entry,spawn},!!yaw,0)
    let high=0,low=1,near=1
    for(let i=0;i<308;i++){
       if(i>=156&&i<168&&yaw)route.orbit(D*yaw/12,0)
       route.step(.02,{y:i<167?1:-1,run:true})
       const v=route.frame(.02,48,false,i===0)
       if(i<50||w.leap||route.friend.leap)continue
       near=Math.min(near,v.distance)
       for(const who of [w,route.friend]){
          const head=who.at.clone()
          head.y+=.165
          low=Math.min(low,bottom(who.at,v))
          high=Math.max(high,bottom(head,v))
       }
    }
    assert.ok(near>.12&&high<.997&&low>.002,'clipped on reversal '+[k,lens,low,high,near])
    route.exit()
 }
})

test('The eye clears the last stair before the pair reach the turn, with no steering or tread kick',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[3],dt=1/60,b=slopes[0],D=Math.PI/180
 for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    let early=-10,lens,sign=0,jerk=0,min=1,high=0
    for(let i=0;i<409;i++){
       route.step(dt,i>=19&&i<386?{y:1,run:true}:{})
       const v=route.frame(dt,48,false,!i)
       if(i<238)continue
       const left=(1-w.flight.t)*b.L*b.n-(b.L-b.going*b.N)
       const clearance=v.focus[1]+Math.sin(v.el*D)*v.distance-b.H
       if(left>=.134)early=Math.max(early,clearance)
       for(const a of [w,route.friend]){
          min=Math.min(min,bottom(a.at,v))
          const head=a.at.clone();head.y+=.161
          high=Math.max(high,bottom(head,v))
       }
       if(lens!==undefined){
          const rate=v.el-lens
          if(i>239)jerk=Math.max(jerk,Math.abs(rate-sign))
          sign=rate
       }
       lens=v.el
       assert.ok(Math.cos(v.az*D-w.heading)<-.996,'turned ahead of the runner')
    }
    assert.ok(early>.049,'turn obscured to the last steps '+[boy,early])
    assert.ok(jerk<.071&&min>.022&&high<.989,'hitch or cropped partner '+[boy,jerk,min,high])
    route.exit()
 }
})

test('Backing down the flight leaves the next landing visible without yawing the steering axes',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[1],dt=1/60
 for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    let first,gap=1
    for(let t=0;t<286;t++){
       route.step(dt,{y:t<14?0:t<204?1:-1,run:t<204||t>227,jump:t>=74&&t<96})
       const v=route.frame(dt,48,false,!t)
       if(!t)first=v.az
       if(t<250)continue
       const p=w.at.clone()
       p.z+=.318
       p.y=route.ground.land(p.x,p.z,p.y,.13,.24)
       gap=Math.min(gap,bottom(p,v))
       assert.ok(Math.cos((v.az-first)*Math.PI/180)>.999)
    }
    assert.ok(gap>.09,'lower flight lost '+[boy,gap])
    route.exit()
 }
})

test('At speed the swimmers extend, sweep wide and glide with the chin clear of the channel',async()=>{
 const {level}=await import('../v3/水系.js')
 for(const boy of [true,false]){
    const w=await route.teleportTo({spawn:[-5.13,16.995,180,32.065,29,.459]},boy,0)
    const n=w.actor.link,place=name=>n[name].getWorldPosition(new Vector3())
    let near=2,wide=0,forward=0,chin=2,tilt=0,reach=0,count=0,spread=0
    const kicks=[]
    for(let t=0;t<214;t++){
       route.step(1/60,{y:t<24?0:1,run:true})
       route.frame(1/60,48,false,!t)
       if(w.swim<.94||w.paddle<.93)continue
       const l=place('hand-1'),r=place('hand1'),neck=place('head'),a=place('arm1'),p=place('hips')
       const angle=Math.atan2(neck.z-p.z,neck.y-p.y)
       chin=Math.min(chin,neck.y-(level-w.at.y)*10)
       wide=Math.max(wide,r.x-l.x);near=Math.min(near,r.x-l.x)
       forward=Math.max(forward,r.z-a.z)
       reach=Math.max(reach,r.distanceTo(a));tilt+=angle
       const toe=place('shoe1'),left=place('shoe-1')
       kicks.push({span:toe.x-left.x,fromHip:p.z-toe.z,y:toe.y-(level-w.at.y)*10,phase:w.stroke})
       if(angle>1.)spread++
       count++
    }
    const length=n.elbow1.position.length()+n.hand1.position.length()
    const result=[boy,count,spread/count,near,wide,forward,reach,chin,tilt/count]
    assert.ok(count>=56&&spread/count>.44&&chin>.014&&near<.225&&wide>.878&&forward>.935*length&&reach<.995*length,'short stroke or submerged '+result)
    const spans=kicks.map(g=>g.span)
    const catchLeg=kicks.filter(g=>g.phase>.43&&g.phase<.65).map(g=>g.fromHip)
    const coast=kicks.filter(g=>g.phase>.03&&g.phase<.18).map(g=>g.fromHip)
    const extension=Math.max(...coast)-Math.min(...catchLeg)
    const kickWidth=Math.max(...spans)-Math.min(...spans)
    assert.ok(extension>.214&&kickWidth>.245&&Math.min(...spans)>.07,'heels should recover before closing '+[extension,kickWidth,Math.min(...spans)])
    assert.ok(kicks.every(g=>g.y<.018),'heel emerged from the water')
    route.exit()
 }
})

test('Releasing the stick keeps the body afloat through the turn before the feet begin treading independently',async()=>{
 const {level}=await import('../v3/水系.js')
 for(const boy of [false,true]){
    const w=await route.teleportTo({spawn:[-5.13,16.995,180,32.065,29,.459]},boy,0)
    const point=k=>w.actor.link[k].getWorldPosition(new Vector3())
    const laps=[]
    let glide,still,low=1,drift=0,chest=0
    for(let t=0;t<440;t++){
       route.step(1/60,{y:t<24||t>=194?0:1,x:t>=138&&t<208?-.47:0,run:t<101})
       route.frame(1/60,48,false,!t)
       if(t<194)continue
       const neck=point('head'),p=point('hips'),toe=point('shoe1'),heel=point('shoe-1')
       const angle=Math.atan2(neck.z-p.z,neck.y-p.y)
       if(t===206)glide=angle
       if(t>=244){
          still??=w.at.clone()
          drift=Math.max(drift,still.distanceTo(w.at))
          laps.push([toe.z-heel.z,point('hand1').z-point('hand-1').z])
          chest=Math.max(chest,angle)
       }
       const line=(level-w.at.y)*10
       low=Math.min(low,neck.y-line)
       assert.ok(Math.max(toe.y,heel.y)<line&&toe.distanceTo(heel)>.084)
    }
    assert.ok(glide>.441&&chest<.431&&low>.03&&drift<.008,'abrupt stop or drift '+[boy,glide,chest,low,drift])
    for(const [j,a] of [[0,.116],[1,.068]]){
       const swing=laps.map(m=>m[j])
       assert.ok(Math.min(...swing)<-a&&Math.max(...swing)>a,'synchronised treading '+[boy,j,Math.min(...swing),Math.max(...swing)])
    }
    route.exit()
 }
})

test('Both swimmers and their wake stay in frame through the turn in the deep canal',async()=>{
 const dt=1/60
 for(const boy of [true,false]){
    const w=await route.teleportTo({spawn:[-5.13,16.995,180,32.065,29,.459]},boy,0)
    let gap=1
    for(let t=0;t<264;t++){
       route.step(dt,{y:t<24||t>=194?0:1,x:t>=138&&t<208?-.47:0,run:t<101})
       const v=route.frame(dt,48,false,!t)
       gap=Math.min(gap,bottom(w.at,v),bottom(route.friend.at,v))
    }
    assert.ok(w.swim>.7&&gap>.094,'swimmer clipped '+[boy,gap])
    route.exit()
 }
})

test('The pair carry different silhouettes through shared stair jumps and recover in their own time',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const places=await routes(),dt=1/60
 for(const i of [1,3])for(const boy of [false,true]){
    const w=await route.teleportTo(places[i].entry,boy,0)
    const on=i===1?74:36
    const actors=[w,route.friend].map(w=>({w,boy:w.boy,arm:0,back:0,angle:0,n:0,press:0}))
    for(let t=0;t<=on+76;t++){
       route.step(dt,{y:t<(i===1?14:12)?0:1,run:true,jump:t>=on&&t<on+21})
       route.frame(dt,48,false,!t)
       for(const a of actors){
          const j=a.w.leap,n=a.w.actor.link,at=k=>n[k].getWorldPosition(new Vector3())
          if(j?.stage==='land')a.press++
          if(j?.stage!=='air'||j.t<.152||j.t>=.315)continue
          a.angle+=n.waist.rotation.x
          a.arm+=at('hand1').x-at('hand-1').x
          a.back+=at('shoe'+-j.landing).y-at('hips').y
          a.n++
       }
    }
    const [he,she]=actors.sort((a,b)=>Number(b.boy)-Number(a.boy))
    assert.ok(he.n>=6&&she.n>=6)
    const pitch=he.angle/he.n-she.angle/she.n
    const trail=he.back/he.n-she.back/she.n
    const wide=she.arm/she.n-he.arm/he.n
    assert.ok(pitch>.075&&trail>.018&&wide>.014,'matching poses '+[i,boy,pitch,trail,wide])
    assert.ok(he.press>=21&&she.press>=he.press+2,'matching recovery '+[i,boy,he.press,she.press])
    route.exit()
 }
})

test('Running stair jumps load the leading foot and let the shoulders settle after impact',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const places=await routes()
 for(const i of [1,3])for(const boy of [false,true]){
    const w=await route.teleportTo(places[i].entry,boy,0),n=w.actor.link
    const on=i===1?74:36
    let prep=0,roll=0,low=0,ready=0,press=0,follow=0,load=0,broad=0
    for(let t=0;t<=on+60;t++){
       route.step(1/60,{y:t<(i===1?14:12)?0:1,run:true,jump:t>=on&&t<on+21})
       route.frame(1/60,48,false,!t)
       const j=w.leap,tilt=n.waist.rotation.x
       if(t===on-1)ready=tilt
       if(j?.stage==='load'){
          load++
          prep=Math.max(prep,tilt-ready)
       }else if(j?.stage==='air'){
          roll=tilt
          const a=n.hand1.getWorldPosition(new Vector3())
          const b=n['hand-1'].getWorldPosition(new Vector3())
          // The rig is in actor space. The display root applies yaw later.
          const width=Math.abs(a.x-b.x)
          const arm=a.distanceTo(n.elbow1.getWorldPosition(new Vector3()))
          broad+=+(width>arm*2.67)
       }else if(j?.stage==='land'){
          low=Math.max(low,tilt-roll)
          press+=+(j.duck>.43)
          follow+=+(j.t>.14&&tilt>roll+.143)
       }
    }
    const sample=JSON.stringify({i,boy,prep,load,low,press,follow,broad})
    assert.ok(load<=7&&prep>.119,'no visible preparation or slow input '+sample)
    assert.ok(low>.251&&press>=9&&follow>=3,'the chest returned to run too early '+sample)
    assert.ok(broad>=6,'both arms disappeared behind the body '+sample)
    assert.equal(w.leap,null)
    route.exit()
 }
})

test('A stair vault tucks the trailing boot, unfolds once and loads the landing leg before running on',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 for(const [i,{entry}] of (await routes()).entries())for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0)
    let last,toe,air=0,landed=0,heel=0,snap=0,press=0,hip,lift=0,low=1
    for(let t=0;t<110;t++){
       route.step(1/60,{y:t<12?0:1,run:true,jump:t>=36&&t<57})
       const j=w.leap
       if(j?.stage==='land'||landed){
          const {world,y,ground}=w.balance
          low=Math.min(low,y-ground)
          lift=Math.max(lift,world-hip)
       }
       hip=w.balance.world
       if(!j||j.stage==='load')continue
       if(!landed){
          const shoe=w.feet[j.landing===1?0:1].mark
          const front=w.feet[j.landing===1?1:0].mark.y
          if(toe!=null)assert.ok(Math.abs(front-toe)<.015,'landing retargeted '+[i,boy,t,front-toe])
          toe=front
          const fore=(shoe.x-w.at.x)*Math.sin(w.heading)+(shoe.z-w.at.z)*Math.cos(w.heading)
          if(last!=null)snap=Math.max(snap,Math.abs(last-fore))
          last=fore
          if(j.stage==='air'){
             air++
             heel=Math.max(heel,shoe.y-w.at.y)
          }else assert.ok(fore<-.011,'rear foot jumped ahead of the pelvis '+[i,boy,fore])
       }
       if(j.stage==='land'){
          landed++
          press+=+(j.duck>.39)
       }
    }
    assert.ok(landed&&air>=20&&heel>.019,'stair jump still looks like a running stride '+[i,boy,air,heel])
    assert.ok(lift<.063&&low>.382,'hip leapt or crumpled on touchdown '+[i,boy,lift,low])
    assert.ok(press>=7&&snap<.012,'lost the catch or flicked an ankle '+[i,boy,press,snap])
    route.exit()
 }
})

test('The arm on the rising knee side stays back during an uphill sprint',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 for(const {entry} of await routes())for(const boy of [false,true]){
    const w=await route.teleportTo(entry,boy,0),n=w.actor.link
    const local=id=>n.hips.parent.worldToLocal(n[id].getWorldPosition(new Vector3())).sub(n.hips.position)
    const high=[]
    for(let i=0;i<235;i++){
       route.step(1/60,{y:i>9?1:0,run:i>9})
       route.frame(1/60,48,false,!i)
       if(i<79||w.ramp<.26)continue
       for(const s of [1,-1]){
          const knee=local('knee'+s)
          if(knee.y<-.145||knee.z<.168)continue
          const hand=local('hand'+s)
          high.push(hand.z)
          const reach=Math.abs(local('elbow'+s).x-local('arm'+s).x)
          assert.ok(reach<.12,'elbow flared instead of driving behind the belt')
       }
    }
    assert.ok(high.length>=16)
    assert.ok(high.reduce((a,b)=>a+b,0)/high.length<-.02,'hand and bent knee reaching out together')
 }
})

test('A running leap has a clear high arm for several frames and the trailing heel folds in the air',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 for(const [i,{entry}] of (await routes()).entries())for(const boy of [true,false]){
    const w=await route.teleportTo(entry,boy,0),n=w.actor.link
    const point=(part,s)=>n[part+s].getWorldPosition(new Vector3())
    let lift=0,tuck=0,catchAt,press=0
    const on=i===1?74:36
    for(let t=0;t<on+65;t++){
       route.step(1/60,{y:t<12?0:1,run:true,jump:t>=on&&t<on+21})
       route.frame(1/60,48,false,!t)
       const j=w.leap
       if(j?.stage==='air'){
          const s=-j.side,hand=point('hand',s),shoulder=point('arm',s)
          const arm=point('elbow',s).distanceTo(shoulder)
          lift+=+(hand.y-shoulder.y>.24*arm)
          const heel=w.feet[j.landing===1?0:1].mark
          tuck=Math.max(tuck,heel.y-w.at.y)
       }
       if(j?.stage==='land'){
          catchAt??=n.waist.rotation.x
          press=Math.max(press,n.waist.rotation.x-catchAt)
       }
    }
    assert.ok(lift>=5&&tuck>.024&&press>.073,'running silhouette unchanged '+[i,boy,lift,tuck,press])
    route.exit()
 }
})

test('The follow lens keeps both sets of boots in frame over a stair jump and its landing',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const dt=1/60
 for(const [i,{entry}] of (await routes()).entries())for(const boy of [true,false])for(const jump of [36,115]){
    const w=await route.teleportTo(entry,boy,0),friend=route.friend
    let gap=1,near=1,far=0
    for(let j=0;j<jump+76;j++){
       route.step(dt,{y:j>11?1:0,run:true,jump:j>=jump&&j<jump+21})
       const v=route.frame(dt,48,false,!j)
       for(const p of [w,friend]){
          const head=p.at.clone();head.y+=.163
          gap=Math.min(gap,1-bottom(head,v),bottom(p.at,v),...p.feet.map(f=>bottom(f.mark,v)))
       }
       if(j>=jump+8&&j<jump+31){
          near=Math.min(near,v.distance)
          far=Math.max(far,v.distance)
       }
    }
    assert.ok(gap>.025,'clipped at '+[i,boy,jump,gap])
    assert.ok(far-near<.066,'boom punched in at '+[i,boy,jump,far-near])
    route.exit()
 }
})

test('In the moving craft the pilot braces on the stick and the passenger absorbs the stop a beat later',async()=>{
 const {seat}=await import('../v2/航行/乘员.js')
 const {aircraftScale:K}=await import('../v2/航行/flapter.js')
 const {grip,stick}=await import('../v2/航行/handles.js')
 const {euler}=await import('../v2/旅人/pose.js')
 const {routes}=await import('../tools/v3-motion.cjs')
 const pair=await route.teleportTo((await routes())[1].entry,true,0)
 const dt=1/60
 const {cruiser}=await import('../v2/航行/巡航.js')
 const c=cruiser({dist:()=>5,beam:()=>9},true)
 const ps=[pair.actor,route.friend.actor]
 const yaw=c.bearing
 const rows=[[],[]]
 let error=0
 for(let i=0;i<267;i++){
  const forward=i>36&&i<102||i>163
  c.move(dt,yaw+(i>=164?.944:0),i>211?.62:0,i>=170?.41:0,0,+forward,false)
  const st=c.plane
  for(let p of ps){
     const boy=p.m.boy,n=p.link
     seat(p,st,i*dt,null,dt)
     for(const s of [-1,1]){
        const {center}=grip(boy,s)
        if(boy){
           const q=euler(...stick(st.control,st.steer,'cruise')),o=new Vector3(0,.118,.116)
           center.sub(o).applyQuaternion(q).add(o)
        }
        center.multiplyScalar(K)
        const actual=n['hand'+s].localToWorld(new Vector3(-s*.03555,-.04981,.002).multiplyScalar(boy?1:.967/1.065))
        error=Math.max(error,actual.distanceTo(center))
     }
     rows[boy?0:1].push({waist:n.waist.rotation.x,side:n.waist.rotation.z,y:n.head.rotation.x,steer:st.steer,pow:st.power})
  }
 }
 // Keep both hands on the actual rotating grip through the turn.
 assert.ok(error<.003,'lost a grip '+error)
 const peak=rows.map(q=>{
    const braking=q.slice(102,152).map(x=>x.waist)
    const pulling=q.slice(37,86).map(x=>x.waist)
    const sweep=Math.max(...braking)-Math.min(...pulling)
    assert.ok(sweep>.109&&sweep<.47,'no seated weight transfer '+sweep)
    for(let i=1;i<q.length;i++){
       assert.ok(Math.abs(q[i].waist-q[i-1].waist)<.066,'jerked against the stick at '+i)
    }
    return braking.indexOf(Math.max(...braking))
 })
 assert.ok(peak[1]-peak[0]>=3&&peak[1]-peak[0]<=13,'both seats react in lockstep '+peak)
 route.exit()
})

test('Calling the flapter retains the walking position, visible bearing and local floor on return',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {destinations}=await import('../v3/内景/门径.js')
 const {PerspectiveCamera}=await import('three')
 const air=airspace(city),nav=navigation(air,route.rooms)
 const lens=new PerspectiveCamera(47,1.6,.013,150)
 for(const [i,place] of [
    {spawn:[6.927,27.617,-20.72,32.124,1.33]},
    {spawn:[21.942,-15.831,-143,32.125,8]},
    ...destinations
 ].entries()){
    const hero=await route.teleportTo(place,!!(i%2),0)
    const p=hero.at.clone(),az=1.55+i*.82
    lens.position.copy(p).add(new Vector3(.43*Math.sin(az),.234,.43*Math.cos(az)))
    lens.lookAt(p.x,p.y+.1,p.z)
    assert.notEqual(nav.take(false,false,lens,hero),false,'clearance at '+i)
    route.exit()
    const f=nav.status()
    const dx=f.pos[0]-p.x,dz=f.pos[2]-p.z
    assert.ok(Math.hypot(dx,dz)<.27&&f.pos[1]>p.y&&f.pos[1]<p.y+.48,'unexpected takeover '+i+' '+f.pos+' from '+p.toArray())
    assert.ok(Math.cos(f.bearing-az)>.994,'camera and nose disagree '+i)
    assert.ok(f.gap>=0&&!f.retracing,'embedded in the stair or old landing route')
    assert.equal(f.room,hero.nav.room)
    for(let k=0;k<8;k++)nav.advance(1/60)
    const spot=await route.enter(hero.boy,9,1,null,false,nav.status())
    assert.equal(spot.nav.room,hero.nav.room,'return to the original room')
    assert.ok(spot.at.distanceTo(p)<.37,'local return '+i+' '+spot.at.toArray())
    nav.releaseToCruise()
    assert.ok(!nav.status().room&&!nav.plane.homebound,'no abandoned passenger')
 }
})

test('Returning from a stationary G at a window keeps the original sill until the pilot moves',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {tour}=await import('./v3-walk.mjs')
 const place=tour.find(t=>t.title==='窗台外的云海').entry
 const pilot=navigation(airspace(city),route.rooms)
 for(const [boy,t] of [[true,45],[false,60]]){
    const w=await route.teleportTo(place,boy,0)
    for(let i=0;i<=t;i++){
       route.step(1/60,{y:1,run:true})
       route.frame(1/60,48,false,!i)
    }
    const p=w.at.clone()
    assert.notEqual(pilot.take(false,false,null,w),false)
    route.exit()
    for(let j=0;j<105;j++)pilot.advance(1/60)
    const spot=await route.enter(boy,9,1,null,false,pilot.status())
    assert.ok(!spot.leap&&spot.at.distanceTo(p)<.016,'fell off the window without taking off '+[p.toArray(),spot.at.toArray()])
    pilot.advance(1/60,{z:1})
    assert.ok(!pilot.status().pickup,'take-off left a return point')
    pilot.releaseToCruise()
    route.exit()
 }
})

test('Dismounting a summoned flapter over steps or window seats leaves the path ahead open',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {tour}=await import('./v3-walk.mjs')
 const {routes}=await import('./v3-motion.cjs')
 const nav=navigation(airspace(city),route.rooms)
 for(const place of [(await routes())[3].entry,tour.find(t=>t.title==='拱窗下的日光').entry]){
    // Look straight down the stairs, away from the original uphill view.
    const w=await route.teleportTo({...place,spawn:place.spawn.map((x,j)=>j===2?x+180:x)},true,0)
    const p=w.at.clone()
    assert.notEqual(nav.take(false,false,null,w),false)
    route.exit()
    for(let j=0;j<105;j++)nav.advance(1/60)
    const spot=await route.enter(true,9,1,null,false,nav.status())
    nav.releaseToCruise()
    for(let j=0;j<360;j++){route.step(1/60);route.frame(1/60,48,false,j===0)}
    assert(!spot.leap)
    assert.ok(spot.at.distanceTo(p)<.046,'forced sideways from '+p.toArray()+' to '+spot.at.toArray())
    const at=spot.at.clone()
    for(let j=0;j<48;j++){route.step(1/60,{y:1});route.frame(1/60)}
    assert.ok(spot.at.distanceTo(at)>.06,'pinned after dismount')
    route.exit()
 }
})

const path=(seconds,input={},check)=>{for(let i=0;i<Math.round(seconds*60);i++){
 route.step(1/60,input)
 check?.(route.hero,route.friend,i)
}}
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
test('Reboarding while jumping beneath the low arch still finds a local launch',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {tour}=await import('./v3-walk.mjs')
 const nav=navigation(airspace(city),route.rooms)
 for(const i of [18,19]){
    const w=await route.teleportTo(tour[i].entry,false,0)
    for(let j=0;j<24;j++)route.step(1/60,{jump:true,jumpTap:!j,y:1,run:true})
    assert.ok(w.leap)
    assert.notEqual(nav.take(false,false,null,w),false)
    const {pos,gap}=nav.status()
    assert.ok(gap>=0&&w.at.distanceTo(new Vector3(...pos))<.62)
    route.exit()
    nav.releaseToCruise()
 }
})

test('M toggles the atlas without muting the score on Pages and offline',()=>{
 for(const file of ['ui/guide.html','v2/界面.html']){
    assert.match(source(file),/<kbd>M<\/kbd>.{0,4}(全图|展开地图)/)
    assert.doesNotMatch(source(file),/<kbd>L<\/kbd>/)
 }
 assert.match(source('v2/交互.js'),/k==='m'.{0,24}openMap\(/)
 assert.match(source('v2/旅人/旅图.js'),/key==='m'.{0,34}dialog.close/)
 assert.doesNotMatch(source('v2/交互.js'),/k==='m'.*music\(/)
})

test('A fresh departure puts both travellers on the tower next to two grounded skids',async()=>{
 const player=await route.enter(false,9)
 const [x,z]=hilltop()
 assert.equal(district(player.at),'临云塔')
 assert.ok(Math.hypot(compass.x-x,compass.z-z)<2.25)
 assert.ok(atPad(player.at)&&!atPad({x:17.96,y:32.06,z:10.93}))
 assert.ok(Math.abs(upper.probe(compass.x,compass.z,compass.y,.01,.18)-compass.y+foot.drop)<.009,'skids do not reach the tower')
 const friend=route.friend
 assert.ok(friend&&friend.boy&&friend.actor!==player.actor)
 const dist=player.at.distanceTo(friend.at)
 assert.ok(dist>.093&&dist<.24)
 const buddyAt=friend.at.clone(),start=player.at.clone()
 route.change(friend.actor)
 assert.ok(route.hero.boy&&!route.friend.boy)
 assert.ok(route.hero.at.distanceTo(buddyAt)<.001&&route.friend.at.distanceTo(start)<.001,'C should give control to the other walker without trading places')
 path(8,{y:1,run:true},(hero,buddy,i)=>{
    assert.ok(buddy&&!hero.leap&&!buddy.leap,'lost a traveller on the causeway at '+i)
    assert.ok(buddy.at.distanceTo(hero.at)<.55,'party split at '+i)
 })
 assert.ok(route.hero.at.distanceTo(start)>4.42)
})

test('Walking partners project separate full silhouettes, including swaps and a cached lead tile',async()=>{
 const calls=[]
 let current=null
 const renderer={shadowMap:{needsUpdate:true},autoClear:false,getRenderTarget:()=>current,
    setRenderTarget(target){current=target},
    render(scene){
       assert.ok(current.scissorTest&&current.scissor.equals(current.viewport))
       assert.equal(current.width,current.height*2)
       assert.equal(current.height,current.viewport.w)
       assert.equal(frame.uStrideInk.value,current.depthTexture)
       assert.ok(this.autoClear&&!this.shadowMap.needsUpdate)
       const visible=scene.children.filter(o=>o.visible)
       assert.equal(visible.length,1)
       const mask=visible[0]
       calls.push([mask,current.viewport.toArray(),mask.material.uniforms.shadowTile.value])
    }}
 const frame={...shadowKit(),uSun:{value:new Vector3(.9,.83,-.62).normalize()}}
 const pair=companions(new Scene(),frame,renderer,new DirectionalLight(),false)
 const state=routesIn(city,pair)
 await state.enter(false,9)
 for(const size of [512,256]){
    pair.setQuality(size,1)
    const a=state.hero,b=state.friend
    a.active=false
    const draw=()=>{pair.display(a,1/60);pair.accompany(b)}
    calls.length=0
    draw()
    for(const [i,p,mat] of [[0,a,frame.uStepMatrix],[1,b,frame.uMateMatrix]]){
       assert.equal(calls[i][0],p.actor.mask)
       assert.deepEqual(calls[i][1],[size*i,0,size,size])
       assert.equal(calls[i][2],i)
       const anchor=new Vector3(0,.756,0).applyMatrix4(p.actor.root.matrixWorld)
       const uv=anchor.applyMatrix4(mat.value)
       assert.ok(Math.abs(uv.x-.5)+Math.abs(uv.y-.5)<1e-5)
    }
    const original=frame.uStepMatrix.value.clone()
    draw()
    assert.equal(calls.length,3)
    assert.equal(calls[2][0],b.actor.mask)
    assert.ok(frame.uStepMatrix.value.equals(original))
    assert.ok(renderer.shadowMap.needsUpdate&&!renderer.autoClear&&!current)
    state.change(b.actor)
 }
 pair.accompany(null)
 assert.equal(frame.uCompanion.value.w,0)
})

test('The follower has independent sole positions, soft shade and a clean hand-off',async()=>{
 await route.enter(false,9)
 for(let swap=0;swap<2;swap++){
   path(.47,{y:1,run:true})
   const friend=route.friend
   wardrobe.accompany(friend)
   const {x,y,z}=friend.poseAt||friend.at
   assert.deepEqual(ink.uCompanion.value.toArray(),[x,y,z,1])
   const left=ink.uCompanionL.value,right=ink.uCompanionR.value
   assert.ok(left.distanceTo(right)>.008)
   assert.ok(left.distanceTo(friend.at)<.12&&right.distanceTo(friend.at)<.12)
   route.change(friend.actor)
 }
 wardrobe.accompany(null)
 assert.equal(ink.uCompanion.value.w,0)
})

test('Turning round the curved shaft keeps the lens inside the bronze ribs, with no one-frame zoom at a post',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {spiral}=await import('../v3/内景/地脉.js')
 const paths=await routes(),dt=1/90,D=Math.PI/180
 for(const n of [2,0]){
    await route.teleportTo(paths[n].entry,!!n,0)
    let v=route.frame(dt,48,false,true)
    for(let i=0;i<370;i++){
       const t=i*dt
       if(t>.49&&t<3.7){
          if(n===0)route.orbit(3.65*dt,1.1*Math.sin(3*t)*dt)
          else if(i%72===0)route.orbit(177*D,0)
       }
       route.step(dt,{x:0,y:n&&t%1.6>.83?-1:1,run:t<4})
       const last=v.distance
       v=route.frame(dt)
       if(n){
          const [x,,z]=v.focus,l=Math.cos(v.el*D)*v.distance
          const rim=Math.hypot(x+l*Math.sin(v.az*D),z+l*Math.cos(v.az*D)-spiral.z*.1)
          assert.ok(rim<4.404,'inside the wall relief at frame '+[i,rim])
       }
       assert.ok(last-v.distance<.06,'camera snapped at frame '+[n,i,last,v.distance])
    }
    route.exit()
 }
})

test('A reverse drag after a fast orbit responds on the open tower bridge as well as beside masonry',async()=>{
 for(const sign of [-1,1]){
    await route.enter(sign>0,9)
    path(740/60,{y:1,run:true})
    let v,prior,back
    for(let i=-54;i<109;i++){
       if(i>=0&&i<19)route.orbit(sign*730*3.72/(700*19),0)
       if(i===78){back=v.az;route.orbit(-sign*.251,0)}
       route.step(1/60,{})
       v=route.frame(1/60,37,false,i===-54)
       if(i>=0)assert.ok(Math.abs(v.az-prior)<3.1&&v.distance>.35)
       prior=v.az
    }
    assert.ok((back-v.az)*sign>7.6,'slow reversal '+[back,v.az])
    route.exit()
 }
})

test('A held pan at the flint doorpost can get back out of the corner even at low refresh rates',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[0]
 for(const rate of [24,50,90])for(const boy of [false,true]){
    const dt=1/rate,w=await route.teleportTo(entry,boy,0)
    let v=route.frame(dt,48,false,true),held=0,blocked=0,travel=0,last,stopped=0
    for(let i=0;i<5*rate;i++){
       const t=i/rate,pan=t>.49&&t<3.7
       if(pan)route.orbit(3.65*dt,1.1*Math.sin(3*t)*dt)
       route.step(dt,{x:0,y:1,run:t<4})
       const next=route.frame(dt)
       if(next.distance<.23){
          const [x,y,z]=next.focus,u=next.az*Math.PI/180,a=next.el*Math.PI/180
          const lens=new Vector3(x,y,z)
          lens.addScaledVector(new Vector3(Math.sin(u)*Math.cos(a),Math.sin(a),Math.cos(u)*Math.cos(a)),next.distance-.028)
          const centre=w.at.clone().add(new Vector3(0,.095,0))
          for(const sign of [-1,1]){
             const corner=lens.clone().addScaledVector(new Vector3(Math.cos(u),0,-Math.sin(u)),.028*.5*next.span/next.distance*16/9*sign)
             assert.ok(w.nav.sight(centre,corner,.0001)>=centre.distanceTo(corner)-.0002,'side cut through masonry '+[i,sign,rate])
          }
       }
       if(pan){
          const yaw=next.az-v.az
          assert.ok(yaw>=-.00001)
          held=yaw<10*dt?held+dt:0
          blocked=Math.max(blocked,held)
          travel+=yaw;last=next.az
       }else if(last)stopped=Math.max(stopped,Math.abs(next.az-last))
       assert(!w.leap)
       v=next
    }
    assert.ok(blocked<.31&&travel>231,'camera pinned in a corner '+[boy,rate,blocked,travel])
    assert.ok(stopped<36,'unplayed drag after release '+[boy,rate,stopped])
    route.exit()
 }
})

test('A held run and repeated mouse turns never wrap the chase camera through the opposite half-circle',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const areas=await routes(),D=Math.PI/180
 for(const i of [0,1,2,3])for(const sign of [-1,1]){
    const w=await route.teleportTo(areas[i].entry,sign>0,0)
    const dt=1/60
    let v=route.frame(dt,48,false,true),turn=0,wrong=0,reverse=0
    for(let j=0;j<175;j++){
       route.orbit(sign*(j<145?300:-182)*D*dt,0)
       route.step(dt,{y:1,run:true})
       const next=route.frame(dt)
       const step=(next.az-v.az)*sign
       const spin=Math.atan2(Math.sin(step*D),Math.cos(step*D))/D
       if(j<145){
          turn+=spin
          if(spin<-.03)wrong++
       }else if(j<155)reverse-=spin
       assert(!w.leap,'drag induced a fall on flight '+i)
       v=next
    }
    assert.equal(wrong,0,'turn reversed while dragging '+[i,sign,wrong,turn])
    assert(turn>182,'continuous turn got stuck '+turn)
    assert(reverse>4,'old drag kept turning '+reverse)
    route.exit()
 }
})

test('Retreating under the lookout arch and the south windows keeps the lens clear of the leader',async()=>{
 const {tour}=await import('./v3-walk.mjs')
 const {inPortal}=await import('../v3/中轴.js')
 const {width}=await import('../v3/内景/门厅.js')
 for(const title of ['望云室的星轨仪','窗台外的云海','拱窗下的日光']){
    const {entry}=tour.find(t=>t.title===title)
    const w=await route.teleportTo(entry,false,0)
    let close=0
    for(let i=0;i<432;i++){
       const jump=i%194>=64&&i%194<83
       route.step(1/60,{y:i<155?1:i<286?-1:.897,x:i>300?.475:0,jump,run:true})
       const view=route.frame(1/60,48,false,!i)
       const a=view.az*Math.PI/180,b=view.el*Math.PI/180,d=view.distance
       const eye=new Vector3(...view.focus).addScaledVector(new Vector3(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)),d)
       const head=(w.poseAt||w.at).clone();head.y+=.144
       const spacing=eye.distanceTo(head)
       assert.ok(spacing>.098,'lens hits the face '+[title,i,spacing])
       if(w.nav.room==='grove'){
          const [u,s]=inPortal(eye.x*10,eye.z*10)
          assert.ok(width(s)-Math.abs(u)>.39,'near plane outside the hall '+[i,u,s])
       }
       if(spacing<.245)close++
    }
    assert.ok(close,'missed the wall turn')
    route.exit()
 }
})

test('Brushing a stair rail or the lookout wall cannot push a slow stick backward',()=>{
 for(const [x,y,z] of [[-31.271,32.07,38.228],[-37.671,22.807,22.891],[-31.233,32.07,38.261]]){
    let clear=0
    for(let i=0;i<36;i++){
       const p=new Vector3(x,y,z),angle=Math.PI*i/18,dx=Math.sin(angle),dz=Math.cos(angle)
       for(let k=0;k<16;k++){
          const px=p.x,pz=p.z,step=k===0?.002:.000071
          const moved=upper.move(p,dx*step,dz*step,{})
          const along=(p.x-px)*dx+(p.z-pz)*dz
          assert(along>=-1e-9,'wall pushed into the stick '+[x,i,k,along])
          if(moved>step*.89)clear++
       }
    }
    assert(clear>180,'lost the escape tangent')
 }
})

test('WASD stays relative to the drawn camera during a fast orbit or blocked view',async()=>{
 for(const [turn,x,y] of [[2.79,0,1],[-2.73,-1,0],[2.58,0,-1],[-2.83,1,0]]){
    const w=await route.teleportTo(visits[1],true,1)
    let v=route.frame(1/60,48,false,true)
    route.orbit(turn,0)
    for(let i=0;i<54;i++){
       const forward=v.az*Math.PI/180-Math.PI
       route.step(1/60,{x,y})
       const dot=Math.cos(w.wish-forward-Math.atan2(-x,y))
       assert.ok(dot>.99,'input opposite to the shown lens '+[i,turn,x,y,dot])
       v=route.frame()
    }
 }
})

test('The first actual steps follow the screen in a sideways start or sprint reversal',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const areas=await routes()
 for(const i of [0,1,2,3])for(const [x,y,spin,warm,hop] of [
   [0,-1,0,0,false],[1,0,0,0,false],[-1,0,0,0,true],[0,1,-2.81,0,false],
   [0,-1,0,26,false],[0,-1,0,23,true],[1,0,1.8,13,false]
 ]){
    const w=await route.teleportTo(areas[i].entry,i%2===0,0)
    let v=route.frame(1/60,48,false,true)
    for(let j=0;j<warm;j++){route.step(1/60,{y:1,run:true});v=route.frame(1/60)}
    route.orbit(spin,0)
    let distance=0,moved=0
    for(let j=0;j<18;j++){
       const p=w.at.clone()
       route.step(1/60,{x,y,run:true,jump:hop&&j<10,jumpTap:hop&&!j})
       const a=v.az*Math.PI/180+Math.PI+Math.atan2(-x,y)
       p.sub(w.at).negate()
       const aim=p.x*Math.sin(a)+p.z*Math.cos(a)
       assert.ok(aim>-.00012,'ran against key '+[i,x,y,warm,hop,j,aim])
       distance+=aim;moved+=Math.hypot(p.x,p.z)
       v=route.frame(1/60)
    }
    assert.ok(distance>.005&&distance>moved*.896,'stalled or drifted '+[i,x,y,spin,warm,hop,distance,moved])
 }
})

test('Walk and run climb real stair flights at different tempos with a second traveller',async()=>{
 const b=slopes[0]
 for(const boy of [false,true])for(const run of [false,true]){
    const t=3*b.L+.08,az=b.l+t/b.r
    const w=await route.enter(boy,9,0,[b.r*Math.sin(az),b.r*Math.cos(az),az*180/Math.PI+90,b.y+3*b.N*b.rise+.055])
    const start=w.at.clone(),friend=route.friend
    let high=0,last=w.at.y,y=w.level,landing=y
    path(4,{y:1,run},(lead,buddy,i)=>{
       assert.ok(!w.leap&&!buddy.leap&&buddy===friend,'left a step '+i)
       assert.ok(Math.abs(y-w.level)<.0052,'choppy climb '+i)
       y=w.level
       if(w.impact&&w.impact!==last){
          last=w.impact
          const mark=w.feet[w.impact.side>0?1:0].mark
          if(mark.y-landing>.029)high++
          landing=mark.y
       }
       assert.ok(w.at.distanceTo(buddy.at)<.57)
    })
    const metres=10*Math.hypot(w.at.x-start.x,w.at.z-start.z)
    assert.ok(metres>(run?11.1:4.98),JSON.stringify({run,boy,metres,high}))
    if(run)assert.ok(high>=4,'still matching every riser '+high)
 }
})

test('Chase view keeps both runners in frame on open steps and the tower climb',async()=>{
 const b=slopes[0], az=b.l+(3*b.L+.08)/b.r
 for(const spawn of [
    [b.r*Math.sin(az),b.r*Math.cos(az),az*180/Math.PI+90,b.y+3*b.N*b.rise+.055,7,.4],
    [...hilltop(1.286,.136),causeway*180/Math.PI+180,32.082,-4,.46]
 ])for(const boy of [false,true]){
    await route.enter(boy,9,0,spawn)
    let peak=0
    path(spawn[3]>31?4.5:6,{y:1,run:true},(hero,buddy,i)=>{
       const frame=route.frame(1/60,47,false,!i)
       const a=frame.az*Math.PI/180,e=frame.el*Math.PI/180
       const {sin,cos}=Math
       const back=new Vector3(sin(a)*cos(e),sin(e),cos(a)*cos(e))
       const up=new Vector3(-sin(a)*sin(e),cos(e),-cos(a)*sin(e))
       for(const actor of [hero,buddy]){
          const v=actor.at.clone().sub(new Vector3().fromArray(frame.focus))
          for(const h of [0,.161]){
             v.y+=h
             const ndc=v.dot(up)*2*frame.distance/(frame.distance-v.dot(back))/frame.span
             peak=Math.max(peak,Math.abs(ndc))
          }
       }
    })
    route.exit()
    assert.ok(peak<.993,'frame clipped '+JSON.stringify({spawn,boy,peak}))
 }
})

test('At rest each child can shift balance, relax fingers and start running without moving a planted shoe',async()=>{
 for(const boy of [false,true]){
    const w=await route.teleportTo(visits[1],boy,0)
    const n=w.actor.link
    const pos=k=>n[k].getWorldPosition(new Vector3())
    const origin=w.at.clone(),shoes=[pos('shoe1'),pos('shoe-1')]
    const swing=[],shoulder=[],curl=[]
    let slide=0,head=pos('head').y+w.at.y*10
    for(let i=0;i<600;i++){
       const move=i>=554
       route.step(1/60,move?{run:true,y:1}:{})
       const level=pos('head').y+w.at.y*10
       assert.ok(Math.abs(level-head)<.057,'vertical pop '+(level-head)+' on '+i)
       head=level
       if(move)continue
       for(const [j,side] of [1,-1].entries()){
          slide=Math.max(slide,shoes[j].distanceTo(pos('shoe'+side)))
       }
       if(w.settle>.025||w.interlude)continue
       swing.push(n.arm1.rotation.x-n['arm-1'].rotation.x)
       shoulder.push(pos('arm1').y-pos('arm-1').y)
       curl.push(n.finger1_2b.rotation.z)
    }
    const span=a=>Math.max(...a)-Math.min(...a)
    assert.ok(w.at.distanceTo(origin)>.15)
    assert.ok(slide<.008,'shoe drift '+slide)
    assert.ok(span(swing)>.128&&span(shoulder)>.016&&span(curl)>.035,
       'insufficient weight transfer '+[swing,shoulder,curl].map(span))
 }
})

test('Uphill runners swing both arms past the waist and clear a stair without a high kick',async()=>{
 const b=slopes[0],az=b.l+(3*b.L+.08)/b.r
 for(const boy of [false,true]){
    const w=await route.enter(boy,9,0,[b.r*Math.sin(az),b.r*Math.cos(az),az*180/Math.PI+90,b.y+3*b.N*b.rise+.055])
    // The skeleton is already in metres. Its shader mesh lives in a
    // separate tree and may still carry a previous shot's world transform.
    const {link}=w.actor,point=new Vector3()
    const at=name=>link[name].getWorldPosition(point)
    const hands=[[],[]],knees=[],load=[]
    path(2.3,{y:1,run:true},(_,__,i)=>{
       if(i<42||w.riser<.95)return
       const hipY=at('hips').y
       load.push(at('hips').x)
       for(const [j,s] of [-1,1].entries()){
          hands[j].push(at('hand'+s).z)
          knees.push(at('knee'+s).y-hipY)
       }
    })
    assert.ok(knees.length>100)
    for(const depth of hands){
       const far=Math.max(...depth),near=Math.min(...depth)
       assert.ok(near<0&&far-near>.32,'short uphill arm stroke '+JSON.stringify({boy,near,far}))
    }
    assert.ok(Math.max(...load)-Math.min(...load)>.031,'pelvis fixed on uphill run')
    assert.ok(Math.max(...knees)<.052,'knee too high on the main staircase '+Math.max(...knees))
 }
})

test('A downhill stop after handing over the controls never drops the body a whole tread',async()=>{
 const b=slopes[0],az=b.l+(3*b.L-.08)/b.r
 for(const boy of [false,true]){
    const w=await route.enter(boy,9,0,[b.r*Math.sin(az),b.r*Math.cos(az),az*180/Math.PI-90,b.y+3*b.N*b.rise+.055])
    path(3.7,{y:1,run:true})
    path(1.2)
    path(2.1,{y:1})
    const friend=route.friend
    route.change(friend.actor)
    assert.equal(route.hero,friend)
    assert.equal(route.friend,w)
    let y=friend.balance.world
    const check=(hero,buddy,i)=>{
       assert.ok(!hero.leap&&!buddy.leap&&hero===friend&&buddy===w)
       assert.ok(Math.abs(hero.balance.world-y)<.07,'sudden step at '+i+' '+(hero.balance.world-y))
       assert.ok(hero.at.distanceTo(buddy.at)<.48)
       y=hero.balance.world
    }
    path(3.2,{y:1,run:true},check)
    path(1.6,{},check)
    for(const who of [friend,w])assert.ok(!who.active&&who.feet.every(f=>!f.air))
 }
})

test('The wide tower stair carries a steady run through its long flat treads in either direction',async()=>{
 const [x,z]=hilltop()
 for(const down of [false,true])for(const boy of [false,true]){
    await route.enter(boy,9,0,[...hilltop(1.286,down?-2.49:.136),
       causeway*180/Math.PI+(down?0:180),down?32.62:32.082,down?12:-4,.46])
    const pace=[]
    path(5.5,{y:1,run:true},(w,buddy)=>{
       const t=(w.at.x-x)*Math.sin(causeway)+(w.at.z-z)*Math.cos(causeway)
       if(t< -1.938||t>-.319)return
       assert.ok(!w.leap&&!buddy.leap)
       pace.push(w.speed)
    })
    const average=pace.reduce((a,b)=>a+b,0)/pace.length
    const ripple=Math.max(...pace)-Math.min(...pace)
    assert.ok(average>4.35&&average<5.1&&pace.length>180&&ripple<.29,
       JSON.stringify({boy,down,average,ripple}))
    route.exit()
 }
})

test('The tower workbench and telescope have solid bases but leave the aisle to the middle window open',()=>{
 const table=[.706,.641],scope=[.684,2.258]
 for(const a of [table,scope]){
    const [x,z]=hilltop(...a)
    const top=upper.probe(x,z,32.33,.021,.357)
    assert.ok(top>32.144&&top<32.372,'missing base at '+[a,top])
 }
 let foot=32.07
 for(let i=0;i<=190;i++){
    const [x,z]=hilltop(1.286,.615+1.725*i/190)
    const top=upper.probe(x,z,foot,.023,.027)
    assert.ok(Math.abs(top-foot)<.016,'step at '+i+' '+[foot,top])
    assert.ok(!upper.contact(x,top+.003,z,.064),'centre aisle blocked at '+i)
    foot=top
 }
 assert.ok(foot>32.124,'no sill')
})

test('The party can walk onto all three sills and back without jumping or losing a companion',async()=>{
 for(let n=1;n<=3;n++)for(const boy of [false,true]){
    const a=Math.PI*(n+.5)/16
    const here=(d,h=0)=>hilltop(d*Math.sin(a)+h*Math.cos(a),d*Math.cos(a)-h*Math.sin(a))
    const [x,z]=here(2.241,n===1?.178:0)
    const heading=causeway+a
    const w=await route.teleportTo({layer:'upper',spawn:[x,z,heading*180/Math.PI,32.074,5,.46]},boy)
    const distance=actor=>actor.at.x*Math.sin(heading)+actor.at.z*Math.cos(heading)-49.31*Math.cos(a)
    const start=distance(w)
    const walk=(dir,done)=>{
       for(let i=0;i<200;i++){
          route.step(1/60,{heading:dir,amount:1})
          assert.ok(!w.leap&&!route.friend.leap,'unrequested jump in bay '+n)
          assert.ok(w.at.distanceTo(route.friend.at)<.56,'companion stranded in bay '+n)
          if(done())return
       }
       assert.fail('blocked in bay '+n+' depth '+distance(w)+' from '+start)
    }
    walk(heading-(n===1?.28:0),()=>distance(w)>2.664)
    assert.ok(w.at.y>32.123)
    walk(heading+Math.PI-(n===1?.28:0),()=>distance(w)<2.323)
    assert.ok(w.at.y<32.077)
    route.exit()
 }
})

test('Tower stair descends under the lawn into the sky room and the pair can run back to the open terrace',async()=>{
 const at=(u,z)=>hilltop(u,z)
 const [x,z]=at(1.286,-2.486)
 const toRoom=causeway,toRoof=causeway+Math.PI
 for(const boy of [false,true]){
    const w=await route.teleportTo({layer:'upper',spawn:[x,z,toRoom*180/Math.PI,32.573,6,.47]},boy,4)
    const second=route.friend
    const check=(a,b,i)=>{
       assert.equal(b,second)
       assert.ok(!a.leap&&!b.leap,'lost footing at frame '+i)
       assert.ok(a.at.distanceTo(b.at)<.57,'party separated at frame '+i)
    }
    path(7.59,{amount:1,heading:toRoom,run:true},check)
    path(.45,{},check)
    const progress=p=>p.x*Math.sin(causeway)+p.z*Math.cos(causeway)-49.31
    assert.ok(progress(w.at)>1.08,'sealed entrance at '+progress(w.at))
    assert.equal(district(w.at),'望云室')
    assert.equal(district(second.at),'望云室')
    assert.ok(w.at.y<32.12&&Math.abs(w.at.y-second.at.y)<.039)
    const [u,v]=at(1.286,1.14)
    assert.ok(upper.probe(u,v,32.62,.07,.22)>32.464,'upper lawn missing')
    assert.ok(Math.abs(upper.probe(u,v,32.1,.064,.189)-32.07)<.025)
    const steps=Math.ceil((progress(w.at)-.03)*60/.625)
    path(steps/60,{amount:1,heading:toRoof,run:true},check)
    let left=6.15*60
    for(;progress(w.at)>-2.343&&left>0;left--)path(1/60,{amount:1,heading:toRoof,run:true},check)
    assert.ok(left>0,'trapped below the lawn at '+progress(w.at))
    path(.56,{},check)
    assert.equal(district(w.at),'临云塔')
    assert.ok(w.at.y>32.48&&second.at.y>32.46,'return to roof')
 }
})

test('The two passengers keep their own places through a lift turn and a hand-off in midair',async()=>{
 for(const high of [false,true])for(const boy of [false,true]){
    const start=liftPoint(0,high?lift.upper:lift.lower,-.938)
    const w=await route.enter(boy,high?47:46,9,[start.x,start.z,lift.angle*180/Math.PI,start.y+.03,7,.45])
    const pair=[w,route.friend]
    for(let i=0;i<240&&!route.aboard;i++)route.step(1/60,{y:1,run:true})
    assert.ok(route.aboard)
    path(.76)
    const bases=pair.map(a=>a.at.clone())
    assert.ok(await route.ride())
    let peak=0
    for(let i=0;i<1160;i++){
       if(i===476)route.change(pair[1].actor)
       route.step(1/60,{})
       assert.equal(route.hero,pair[+(i>=476)])
       assert.equal(route.friend,pair[+(i<476)])
       for(const [j,a]of pair.entries()){
          const [u,z]=fromLift(a.at.x,a.at.z)
          assert.ok(Math.abs(u)<.49&&z>-.438&&z<.464)
          assert.ok(Math.abs(a.at.y-w.ferry.height)<.006,'left lift deck')
          peak=Math.max(peak,Math.hypot(a.at.x-bases[j].x,a.at.z-bases[j].z))
       }
    }
    assert.ok(peak<.035,'passenger circled their friend '+peak)
    assert.ok(pair.every(a=>!a.ferry.ride&&Math.cos(a.heading-lift.angle)<-.965))
    assert.equal(route.ground.berth,high)
    path(2.56,{y:1,run:true})
    assert.ok(pair.every(a=>fromLift(a.at.x,a.at.z)[1]<-.62))
    route.exit()
 }
})

test('A straight run can still clear either side of the lift doorway after steering on deck',async()=>{
 for(const high of [false,true])for(const [u,from] of [[-.215,-.086],[.215,-.086],[-.29,-.086],[.29,-.086],[-.38,-.376],[.38,-.376]]){
    const start=liftPoint(u,high?lift.upper:lift.lower,from)
    const w=await route.enter(u>0,high?47:46,9,[start.x,start.z,180+lift.angle*180/Math.PI,start.y+.02,7,.45])
    const guest=route.friend
    path(2.6,{y:1,run:true},(a,b)=>{
       assert.equal(b,guest)
       assert.ok(!a.leap&&!b.leap)
    })
    for(const a of [w,guest])assert.ok(fromLift(a.at.x,a.at.z)[1]<-.728,'caught the jamb at '+u)
    route.exit()
 }
})

test('Pause on a bench with the other child, swap in place, then get up and leave together',async()=>{
 const {benches}=await import('../v2/木椅.js')
 const bench=benches.find(b=>b.title==='望云室')
 assert.ok(bench,'bench inside the tower')
 for(const boy of [false,true]){
    const p=boy?bench.sample(.167,.131):bench.sample(.027,.277)
    const w=await route.teleportTo({layer:'upper',spawn:[p.x,p.z,bench.a*180/Math.PI+(boy?150:177),p.y+.01,4,.61]},boy)
    const guest=route.friend
    assert.equal(route.seat,bench)
    assert.ok(await route.ride())
    let nearest=Infinity,maxStep=0
    const previous=guest.at.clone()
    path(8,{},(w,g)=>{
       nearest=Math.min(nearest,w.at.distanceTo(g.at))
       maxStep=Math.max(maxStep,previous.distanceTo(g.at))
       previous.copy(g.at)
    })
    assert.ok(maxStep<.014&&nearest>.054,'inconsistent approach '+[nearest,maxStep])
    for(const h of [guest,w]){
       assert.equal(h.rest?.stage,2,'reached the seat')
       assert.ok(h.rest?.t>=2.1)
       const [x,z]=bench.local(h.at)
       assert.ok(Math.abs(x)<.09&&z<.126&&z>.076)
    }
    assert.ok(w.rest.u*guest.rest.u<0,'opposite places')
    route.change(guest.actor)
    path(.8)
    assert.equal(route.hero,guest)
    assert.ok(!guest.rest?.rising&&!w.rest?.rising,'swap stays seated')
    assert.ok(await route.ride())
    path(3.5)
    assert.ok(!guest.rest&&!w.rest)
    path(1.6,{amount:1,heading:bench.a},(a,b)=>assert.ok(!a.leap&&!b.leap&&a.at.distanceTo(b.at)<.44))
    assert.ok(bench.local(w.at)[1]>.148)
 }
})

test('Both skids can be reached on foot across the wind rose from the flower path and sides',async()=>{
 const w=await route.enter(false,36)
 const nose=compass.yaw
 const approaches=[Math.atan2(compass.x-w.at.x,compass.z-w.at.z),nose+Math.PI/2,nose-Math.PI/2,nose+Math.PI]
 for(const [j,heading] of approaches.entries()){
    const d=j===0?1.059:.559
    if(j){
       const start=[compass.x-Math.sin(heading)*d,compass.z-Math.cos(heading)*d]
       await route.teleportTo({layer:'upper',spawn:[...start,heading*180/Math.PI,32.622,6,.475]},!!(j%2))
    }
    const h=route.hero
    const position=()=>Math.hypot(h.at.x-compass.x,h.at.z-compass.z)
    let closest=10
    path(j===0?2.37:4.4,{heading,amount:1,run:j===0},()=>{
       closest=Math.min(closest,position())
       assert.ok(!h.leap&&!route.friend.leap,'lost contact with the stone ring '+j)
    })
    assert.ok(closest<.222,'stranded at the compass rim '+[j,closest])
    assert.ok(closest>.09&&Math.abs(h.at.y-compass.y+foot.drop)<.017,'foot went under the drum '+[j,closest,h.at.y])
 }
})

test('A companion in the arched gallery steps out of the return line after a landing',async()=>{
 const {tour}=await import('./v3-walk.mjs')
 const {entry}=tour.find(t=>t.title==='拱窗下的日光')
 for(const [boy,end,axis] of [[false,286,.475],[true,286,-.442],[true,257,.51],[false,316,-.32]]){
    const w=await route.teleportTo(entry,boy,0),b=route.friend
    const turn=end===286?155:153
    let turns=0
    for(let i=0;i<406;i++){
       const jump=i%194>=64&&i%194<83
       route.step(1/60,{y:i<turn?1:i<end?(end===286?-1:-.976):.897,x:i>(end===286?300:295)?axis:0,jump,run:true})
       route.frame(1/60,48,false,!i)
       if(Math.abs(w.at.y-b.at.y)<.14){
          const d=Math.hypot(w.at.x-b.at.x,w.at.z-b.at.z)
          assert.ok(d>.054,'blocked retreat '+[boy,i,d])
          if(i>155&&i<222||i>305&&i<367)turns++
       }
    }
    assert.ok(turns>96,'lost the companion')
    route.exit()
 }
})

test('The trailing glider banks clear when a sprint turns back past the cloud window',async()=>{
 const {tour}=await import('./v3-walk.mjs')
 const {entry}=tour.find(t=>t.title==='窗台外的云海')
 for(const [hz,boy,end,x] of [[30,false,263,0],[60,true,286,-.442],[90,true,286,0]]){
    const w=await route.teleportTo(entry,boy,0),b=route.friend
    let samples=0
    for(let j=0;j<7.2*hz;j++){
       const t=j*60/hz,jump=t%194>=64&&t%194<83
       const last=b.at.clone()
       route.step(1/hz,{y:t<155?1:t<end?-1:.897,x:t>300?x:0,jump,run:true})
       route.frame(1/hz,48,false,!j)
       if(w.leap?.stage!=='air'||b.leap?.stage!=='air'||!w.leap.sailing||!b.leap.sailing)continue
       samples++
       const d=Math.hypot(w.at.x-b.at.x,w.at.z-b.at.z)
       if(Math.abs(w.at.y-b.at.y)<.15)assert.ok(d>.061,'overlap '+[hz,boy,t,d])
       assert.ok(hz*Math.hypot(last.x-b.at.x,last.z-b.at.z)<1.36,'snap '+[hz,boy,t])
    }
    assert.ok(samples>1.76*hz,'missed the double glide')
    route.exit()
 }
})

test('A held boost, released controls and mid-air swaps keep the two gliders together',async()=>{
 const heading=causeway
 for(const rate of [30,60]){
    const w=await route.enter(false,9,0,null,false,{mode:'pilot',pos:[0,46,35.9],bearing:heading})
    const f=route.friend
    assert.ok(w.leap?.sailing&&f.leap?.sailing)
    let maxY=0,separation=0
    for(let i=1;i<rate*8;i++){
       const t=i/rate
       route.step(1/rate,{heading,run:t<4||t>6,amount:t>3.1&&t<4.9?.54:0})
       if(i===rate*2||i===rate*5)route.change(route.friend.actor)
       assert.ok(w.leap?.sailing&&f.leap?.sailing)
       assert.ok(route.friend===f||route.friend===w,'a new character was created in the air')
       maxY=Math.max(maxY,Math.abs(w.at.y-f.at.y))
       separation=Math.max(separation,w.at.distanceTo(f.at))
    }
    assert.ok(maxY<.16&&separation<.54,'split in flight '+[rate,maxY,separation])
 }
})
