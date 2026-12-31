import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,DirectionalLight,Vector3} from 'three'
import {workshop} from '../v2/造型.js'
import {fortress} from '../v2/城体.js'
import {wharf} from '../v2/泊台.js'
import {port} from '../v2/下城.js'
import {routesIn} from '../v2/旅人/随行.js'
import {companions,shadowKit} from '../v2/旅人/同行者.js'
import {engine,deck,sea,descent,dock} from '../v3/内景/地脉.js'
import {actionAt,roomTitle,recovery} from '../v3/内景/门径.js'

globalThis.LOOMS=['A','B'].map(name=>new Uint8Array(readFileSync(new URL('../v2/旅人/'+name+'.ao',import.meta.url))))
const W=workshop()
port(W)
wharf(W)
for(const [progress] of fortress(W))if(progress===20)break
const city=W.finish()
for(const m of city.children)m.geometry.computeBoundingBox()
const wardrobe=companions(new Scene(),shadowKit(),{},new DirectionalLight(),false)
const travel=routesIn(city,wardrobe)
const entry=(j,boy=false)=>{
   const a=Math.PI*j/15,r=32.05
   return travel.teleportTo({layer:'dock',spawn:[r*Math.sin(a),-r*Math.cos(a),-j*12,1.261,1,.61]},boy)
}
const label=w=>w.at.toArray().map(n=>n.toFixed(3)).join(',')+' '+(w.nav.room||'harbour')

test('A bare northern dock spawn prepares the room visible through the arch',async()=>{
 await entry(0)
 assert.ok(travel.rooms.ready('heart'))
})

test('Every airship arch admits an aircraft called on that quay and lets it return',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const ext=airspace(city)
 for(let j=-3;j<=3;j++){
    const n=navigation(ext,travel.rooms),w=await entry(j,j%2!==0)
    n.take(false,false,null,w)
    travel.exit()
    assert.equal(n.mode,'pilot')
    let changes=0
    for(let i=0;i<452;i++){
       const old=n.room
       n.advance(1/60,{z:i<210?1:-1})
       if(old!==n.room)changes++
       if(i===155)assert.equal(n.room,'heart','gate '+j)
       assert.ok(n.status().gap>=-.003,'pilot gap in '+j)
    }
    assert.equal(n.room,undefined)
    assert.equal(changes,2)
 }
})

test('All seven airship gateways open onto the same treasure ambulatory and lead back to the quay',async()=>{
 for(let j=-3;j<=3;j++){
   const w=await entry(j,!!(j%2)),partner=travel.friend
   for(const direction of [1,-1]){
      const inward=direction===1
      const reached=()=>inward?Math.hypot(w.at.x,w.at.z)<27.45:Math.hypot(w.at.x,w.at.z)>31.86
      let changes=0
      for(let i=0;!reached()&&i<468;i++){
         const old=w.nav
         travel.step(1/30,{heading:-j*Math.PI/15+(inward?0:Math.PI),run:true,amount:1})
         changes+=w.nav!==old
         assert.ok(!w.leap&&!partner.leap&&partner===travel.friend,'gap at bay '+j+' '+label(w))
      }
      assert.ok(reached(),'closed bay '+j+' '+label(w))
      assert.equal(changes,1)
      assert.equal(!!w.nav.berth,!inward)
      assert.equal(inward?roomTitle(w):w.nav.room,inward?'宝物回廊':undefined)
   }
 }
})

test('Holding forward from the northern threshold descends through the machinery to the crystal without a warp',async()=>{
 const w=await entry(0),partner=travel.friend
 const districts=new Set()
 let last=w.at.clone(),gap=0
 for(let i=0;i<5300;i++){
   travel.step(1/30,{y:1,run:true})
   districts.add(roomTitle(w))
   assert.ok(partner===travel.friend&&w===travel.hero,'lost the party '+i+' '+label(w))
   assert.ok(last.distanceTo(w.at)<.053,'warp '+i+' '+label(w))
   assert.ok(!w.leap&&!partner.leap,'missed a step '+i+' '+label(w)+' '+label(partner))
   last.copy(w.at)
   gap=Math.max(gap,partner.at.distanceTo(w.at))
   if(actionAt(w)==='console')break
 }
 assert.equal(actionAt(w),'console',label(w))
 for(const area of ['宝物回廊','王家宝库','巨石机房','回旋石阶','中枢石门','飞行石中枢']){
    assert.ok(districts.has(area),'missed '+area)
 }
 assert.ok(gap<.53,'separated on the stairs by '+gap*10+' m')
})

test('Both legs take comparable loads on the two deep flights without a one-sided hop',async()=>{
 const base=sea(engine+(dock-engine)*(-58.1-descent.end)/(descent.z-descent.end))
 const flights=[[0,-5.81,180,base+.034],[4,15.1,180,sea((engine+deck)/2)]]
 const mean=a=>a.reduce((b,c)=>b+c,0)/a.length
 for(const spawn of flights)for(const boy of [false,true]){
    const lead=await travel.teleportTo({room:'heart',spawn},boy)
    const team=[lead,travel.friend].map(w=>({w,peaks:[[],[]],rise:[[],[]],max:[-1,-1]}))
    const start=lead.at.clone(),p=new Vector3()
    for(let i=0;i<283;i++){
       travel.step(1/60,{y:1,run:true})
       for(const h of team){
          const {w,peaks,rise,max}=h,{link}=w.actor
          const hip=link.hips.getWorldPosition(p).y
          for(const j of [0,1])max[j]=Math.max(max[j],link[j?'knee1':'knee-1'].getWorldPosition(p).y-hip)
          if(!w.impact||w.impact===h.last)continue
          const k=w.impact.side===1?1:0,ground=w.feet[k].mark.y
          if(i>69){
             peaks[k].push(max[k])
             rise[k].push(10*(ground-h.ground))
          }
          max[k]=-1;h.ground=ground;h.last=w.impact
       }
    }
    assert.ok(lead.at.distanceTo(start)>1.48,'lost the pace of the run')
    for(const {peaks,rise} of team){
       assert.ok(peaks.every(a=>a.length>=6))
       const bias=a=>Math.abs(mean(a[0])-mean(a[1]))
       assert.ok(bias(rise)<.06,'one leg always gets the tall step '+rise.map(mean))
       assert.ok(bias(peaks)<.06,'one-sided knee lift '+peaks.map(mean))
       assert.ok(Math.max(...peaks.flat())<.095,'knee above the belt')
    }
 }
})

test('Both rooms below the quay receive the two pairs of shoes on the geometry itself',async()=>{
 await travel.rooms.prepare('heart')
 const {kit,courses}=travel.rooms.get('heart')
 const soles=kit.stone.uniforms.soles
 assert.ok(soles?.value.length===4,'missing per-shoe receivers')
 const {setSoles}=await import('../v3/内景/着地.js')
 const env=shadowKit()
 const {sea,engine}=await import('../v3/内景/地脉.js')
 for(const [i,p] of [env.uLSole,env.uRSole,env.uCompanionL,env.uCompanionR].entries()){
    p.value.set(i/10,sea(engine+i/5),-7)
 }
 setSoles(soles,env,true)
 for(let i=0;i<4;i++)assert.ok(soles.value[i].distanceTo(new Vector3(i,engine+i/5,-70))<1e-6)
 for(const {item,mode} of courses)if(!mode)assert.equal(item.material.uniforms.soles,soles)
 setSoles(soles,env,false)
 assert.ok(soles.value[0].y<100&&soles.value[2].y>500)
 setSoles(soles,null,true)
 assert.ok(soles.value.every(p=>p.y>500),'on boarding, the floor kept the last shoe positions')
 setSoles(soles,env,true)
 assert.ok(soles.value.every(p=>p.y<500),'the two travellers lost contact after landing')
})

const levelRun={room:'heart',spawn:[0,-25.3,0,1.25,9,.39]}

test('On level stone, a running landing takes the weight while the front foot still supports it',async()=>{
 for(const boy of [false,true]){
    const w=await travel.teleportTo(levelRun,boy,0)
    const heights=[]
    let off,catchUp
    for(let i=0;i<120&&heights.length<19;i++){
       travel.step(1/60,{y:+(i>0),run:true,jumpTap:i===46,jump:i>=46&&i<57})
       if(w.leap?.stage!=='land'&&!heights.length)continue
       const h=w.balance.y-w.balance.ground
       if(heights.length)assert.ok(Math.abs(h-heights.at(-1))<.04,'hip snapped on recovery')
       if(w.feet.every(f=>f.air))off??=heights.length
       else if(off!=null)catchUp??=heights.length
       heights.push(h)
    }
    assert.equal(heights.length,19,'missed the landing')
    const low=Math.min(...heights)
    assert.ok(low>.43&&low<heights[0]-.046,'failed to absorb the landing')
    assert.ok(off>=3&&heights.indexOf(low)<=off+1,'still sinking after toe-off')
    assert.ok(catchUp-off<=10&&catchUp<=15,'the second boot missed its stride')
    travel.exit()
 }
})

test('The companion watches a standing hop but follows a change of direction in the air',async()=>{
 for(const boy of [false,true])for(const go of [false,true]){
    const w=await travel.teleportTo(levelRun,boy,0)
    const q=travel.friend,start=q.at.clone()
    let high=0,turn=0,lead=false,follow=false
    for(let i=0;i<148;i++){
       travel.step(1/60,{y:+(go&&i>=54),run:true,jumpTap:i===46,jump:i>=46&&i<57})
       if(i<46)continue
       lead||=w.leap?.stage==='air'
       follow||=q.leap?.stage==='air'
       if(!go){
          assert.ok(q.at.distanceTo(start)<.015,'moved while watching the hop')
          high=Math.max(high,q.up)
          turn=Math.max(turn,Math.abs(q.look))
       }
    }
    assert.ok(lead)
    assert.equal(follow,go)
    if(!go)assert.ok(high>.095&&turn>.51,'the other traveller did not look up')
    travel.exit()
 }
})

test('A running jump up a visible tread never ejects a walker back down the flight',async()=>{
 const z=-5.81
 const y=sea(engine+(dock-engine)*(z*10-descent.end)/(descent.z-descent.end))
 for(const [hz,boy,when,hold] of [[60,false,55,13],[30,true,38,3],[60,false,83,13],[60,true,74,36],[120,false,77,2]]){
   const w=await travel.teleportTo({room:'heart',spawn:[0,z,180,y+.034,3,.571]},boy,0)
   const buddy=travel.friend
   travel.frame(1/hz,48,false,true)
   let airborne=false,landed=false
   for(let i=0;i<when+hz*1.1;i++){
      const prev=[w.at.z,buddy.at.z]
      travel.step(1/hz,{y:1,run:true,jumpTap:i===when,jump:i>=when&&i<when+hold})
      const v=travel.frame(1/hz)
      airborne||=w.leap?.stage==='air'
      landed||=airborne&&w.leap?.stage==='land'
      assert.ok(!w.leap?.sailing&&!buddy.leap?.sailing,'glided on a stair')
      for(const [k,q] of [w,buddy].entries()){
         assert.ok(q.at.z<=prev[k]+.0001,'forced downhill at '+[hz,boy,when,i,k,q.at.z-prev[k]])
      }
      assert.ok(v.distance>.32,'camera trapped behind a tread')
      assert.equal(travel.friend,buddy)
   }
   assert.ok(airborne&&landed&&!w.leap&&!buddy.leap,'missed the landing')
 }
})

test('Reversing a downhill running jump over the last risers lands on their tops',async()=>{
 const {routes}=await import('./v3-motion.cjs')
 const {entry}=(await routes())[1]
 for(const [hz,boy,turn] of [[60,true,286],[30,false,291],[120,true,296]]){
    const w=await travel.teleportTo(entry,boy,0)
    let jumped=false,settled=false
    for(let i=0;i<hz*7.7;i++){
       const t=i*60/hz,jump=t%194>=64&&t%194<83
       travel.step(1/hz,{y:t<155?1:t<turn?-1:.897,x:t>300?(boy?-.442:.475):0,jump,run:true})
       travel.frame(1/hz,48,false,!i)
       jumped||=t>258&&w.leap?.stage==='air'
       settled||=jumped&&w.leap?.stage==='land'
       for(const f of [w,travel.friend]){
          const {x,y,z}=f.at,top=f.nav.probe(x,z,y,.104,.32)
          assert.ok(y>=top-.0003,'fell through the stair '+[hz,t,y,top])
          assert.ok(!f.leap?.sailing,'opened a glide on the stair '+[hz,t])
       }
    }
    assert.ok(jumped&&settled&&w.speed>.55,'trapped at the bottom of the stair')
    travel.exit()
 }
})

test('Stopping above a stair keeps the lower landing visible and leaves free look available',async()=>{
 for(const [x,z,h] of [[0,-12.5,sea((engine+dock)/2)],[4,15.1,sea((engine+deck)/2)],[-4,15.1,sea((engine+deck)/2)]]){
    await travel.teleportTo({room:'heart',spawn:[x,z,0,h,12,.44]},false,0)
    const start=travel.frame(1/60,48,false,true)
    assert.ok(start.el>33&&start.el<43,'treads cover the view '+start.el)
    let view=start
    for(let i=0;i<120;i++){
       travel.step(1/60,{})
       view=travel.frame()
    }
    assert.ok(Math.abs(view.el-start.el)<1,'settled look changed '+[view.el,start.el])
    travel.orbit(0,-.64)
    for(let i=0;i<64;i++){
       travel.step(1/60,{})
       view=travel.frame()
    }
    assert.ok(view.el<8,'blocked intentional upward look '+view.el)
 }
})
test('Continuous ascent does not feed individual step edges into the camera pitch',async()=>{
 for(const [x,z,h] of [[0,-5.81,sea(engine+(dock-engine)*(-58.1-descent.end)/(descent.z-descent.end))+.034],[4,15.1,sea((engine+deck)/2)]]){
    const w=await travel.teleportTo({room:'heart',spawn:[x,z,180,h,3,.571]},false,0)
    let v=travel.frame(1/60,48,false,true),last=0,peak=0
    for(let i=0;i<218;i++){
       travel.step(1/60,{y:1,run:true})
       const view=travel.frame()
       const change=view.el-v.el
       if(i>92)peak=Math.max(peak,Math.abs(change-last))
       v=view;last=change
       assert.ok(!w.leap)
    }
    assert.ok(peak<.036,'alternating pitch at '+[x,z,peak])
 }
})

test('Navigation lanterns stay in the rail envelope in both directions of the helix',async()=>{
 const {batch}=await import('../v3/内景/造型.js')
 const {signal}=await import('../v3/内景/机房.js')
 const {spiral}=await import('../v3/内景/地脉.js')
 for(const s of [-1,1])for(let k=1;k<=3;k++){
    const a=spiral.a+k*.25*(Math.PI-2*spiral.a),r=spiral.r+spiral.half-.36
    const p={aged:batch(),gold:batch(),lamp:batch()}
    signal(p,[s*r*Math.sin(a),0,spiral.z-r*Math.cos(a)],-s*a,k)
    for(const q of Object.values(p)){
       const pos=q.geometry().attributes.position
       assert.ok(pos.count>16)
       for(let i=0;i<pos.count;i++){
          const r=Math.hypot(pos.getX(i),pos.getZ(i)-spiral.z)
          assert.ok(r>43.59&&r<44.58,'post crosses the camera path '+r)
          assert.ok(pos.getY(i)>-.119&&pos.getY(i)<5.14)
       }
    }
 }
})

test('Forward from either side of a winding flight follows the arc through a pause in both directions',async()=>{
 const {spiral:q}=await import('../v3/内景/地脉.js')
 const dt=1/30
 for(const s of [-1,1])for(const d of [-1,1]){
    const f=d>0?.274:.726,a=q.a+(Math.PI-2*q.a)*f
    const spawn=[4*s*Math.sin(a),q.z*.1-4*Math.cos(a),(d<0?180:0)+s*(90-a*180/Math.PI),sea(engine+(deck-engine)*f)+.02,3,.475]
    const w=await travel.teleportTo({room:'heart',spawn},s>0,0)
    let v=travel.frame(dt,48,false,true),phase=f,stopped
    // Covers 71 metres plus a stop and restart on the climb.
    for(let i=0;i<810;i++){
       const pause=i>=81&&i<119
       travel.step(dt,{y:pause?0:1,run:true})
       const next=travel.frame(dt)
       const turn=next.az-v.az
       assert.ok(Math.abs(turn-360*Math.round(turn/360))<1.2,'abrupt pan while running')
       if(i===108)stopped=next.az
       if(i===117)assert.ok(Math.abs(next.az-stopped)<.19,'panning while idle')
       v=next
       const {x,z}=w.at
       phase=(Math.atan2(Math.abs(x),q.z*.1-z)-q.a)/(Math.PI-2*q.a)
       for(const person of [w,travel.friend]){
          const r=Math.hypot(person.at.x,person.at.z-q.z*.1)
          assert.ok(Math.abs(r-4)<(person===w?.173:.314),'running into rail '+[i,r,s,d])
          assert.ok(!person.leap)
       }
       if(d*(phase-f)>.629)break
    }
    assert.ok(d*(phase-f)>.629,'cannot complete the bend')
 }
})

test('A sideways view, the lower bridge and a manual turn are independent of the spiral',async()=>{
 const {descentBearing}=await import('../v3/内景/地脉.js')
 const w={at:{x:4,z:15.1,y:sea(.5*(deck+engine))},speed:6}
 for(const angle of [.439,1.5,Math.PI-.52])assert.equal(descentBearing(w,angle,1/90),0)
 assert.equal(descentBearing({...w,at:{...w.at,y:sea(deck)}},Math.PI,1/90),0)
 assert.equal(descentBearing({...w,speed:0},Math.PI,1/90),0)
})

test('The camera clears the staircase and keeps its horizon steady at a run in both directions',async()=>{
 for(const [z,h,a] of [[-20.4,1.25,0],[-5.39,-5.6,180]]){
   const w=await travel.teleportTo({room:'heart',spawn:[0,z,a,h,3,.571]},!!a)
   travel.frame(1/30,47,false,true)
   const pitches=[],bottom=[]
   for(let i=0;i<240;i++){
      travel.step(1/30,{y:1,run:true})
      const f=travel.frame(1/30,47,false)
      if(i<128)continue
      pitches.push(f.el)
      const pitch=f.el*Math.PI/180
      const gap=f.focus[1]+f.distance*Math.sin(pitch)-w.at.y
      const back=f.distance*Math.cos(pitch)
      const h=w.nav.probe(0,w.at.z+(a?back:-back),w.at.y,.6,.7)
      bottom.push(gap+w.at.y-h)
      assert.ok(!w.leap&&!travel.friend.leap)
   }
   assert.ok(Math.min(...bottom)>.071,'the eye grazes a stair by '+Math.min(...bottom))
   assert.ok(Math.max(...pitches)-Math.min(...pitches)<1.2,'camera bobs with the risers')
   if(!a)assert.ok(Math.min(...pitches)>24,'the steps are hidden behind the lead')
   assert.ok(Math.abs(w.at.z-z)>2.53,'running should readily clear two treads')
 }
})

test('The way home works from the seal with a change of leader on the helix',async()=>{
 const first=await travel.teleportTo({room:'heart',spawn:[0,9.8,0,-11.92,3,.57]},false)
 const next=travel.friend
 let switched=false,stopped=0
 for(let i=0;i<5100;i++){
   const w=travel.hero
   const z=w.at.z
   if(w.nav.berth&&z< -31.5)break
   if(!switched&&w.at.y>-9.7&&z>11){
      switched=true
      travel.change(next.actor)
   }
   const last=travel.hero.at.clone()
   travel.step(1/30,{y:1,run:true})
   stopped=last.distanceTo(travel.hero.at)<.001?stopped+1:0
   assert.ok(stopped<60,'trapped on the way home '+label(w))
   assert.ok(!travel.friend.leap&&!travel.hero.leap,'gap on return '+i+' '+label(w))
   assert.ok(travel.friend===first||travel.friend===next,'replaced travelling companion '+i)
 }
 assert.ok(switched&&travel.hero===next&&travel.friend===first)
 assert.ok(travel.hero.nav.berth&&travel.hero.at.z< -31.5,label(travel.hero))
})
test('A slip off the winding stair returns to solid paving on that flight',async()=>{
 const w=await travel.teleportTo({room:'heart',spawn:[4,15.1,180,-8.76,3,.57]},true)
 travel.step(1/30,{})
 const at=w.at.clone()
 w.at.set(2.33,-13.6,15.28)
 const returned=recovery(w)
 assert.ok(returned&&returned.spot.distanceTo(at)<.39,'a fall must not skip the winding stair')
 assert.ok(w.nav.safe(returned.spot.x,returned.spot.z,returned.spot.y,.072))
})

test('A look back from the top of the long stair sees the same moving hull beyond the gallery',async()=>{
 const {Group,Mesh,PerspectiveCamera,BoxGeometry}=await import('three')
 const {quayView}=await import('../v3/内景/远港.js')
 const room={scene:new Scene()},hull=new Mesh(new BoxGeometry(8,2,4))
 hull.name='ship_hull'
 hull.userData.source='ship'
 const ship=new Group().add(hull),eye=new PerspectiveCamera(55,1.5,.04,250)
 const lip=city.children.find(o=>o.name==='heart')
 const draw=quayView(room,city,()=>ship,{value:0})
 eye.position.set(0,1.54,-19.42)
 eye.lookAt(0,1.7,-32)
 hull.position.set(0,-2.1,0)
 const view=draw(eye)
 assert.ok(view.visible)
 assert.equal(view.scale.x,10)
 assert.ok(view.children.some(o=>o.geometry===lip.geometry))
 const boat=view.children.find(o=>o.geometry===hull.geometry)
 assert.ok(boat&&boat.position.equals(hull.position))
 hull.position.y=0
 draw(eye)
 assert.ok(boat.position.equals(hull.position)&&boat.parent!==hull.parent)
 eye.lookAt(0,1.32,-8)
 assert.equal(draw(eye).visible,false,'distant port still drawing behind the camera')
 eye.position.set(0,-5.36,1)
 eye.lookAt(0,1.7,-32)
 assert.equal(draw(eye).visible,false,'port entered machine room')
})

test('The opaque engine floor and stair portals conceal whole rooms for one pass only',async()=>{
 const {PerspectiveCamera}=await import('three')
 const {crystal}=await import('../v3/中轴.js')
 const {palaceView}=await import('../v3/内景/深宫.js')
 const room=travel.rooms.get('heart'),cam=new PerspectiveCamera(50,16/9,.08,480)
 const gallery=room.courses.find(c=>c.name==='港内回廊 · gold').item
 const weights=room.courses.find(c=>c.mode===5).item
 const old=room.courses.map(c=>c.item.visible)
 const view=(y,z,d,dy)=>{
   cam.position.set(0,crystal.y+y,z)
   cam.lookAt(0,cam.position.y+dy,z+d)
   cam.updateMatrixWorld()
   palaceView(room,cam)
   assert.ok(room.courses.every(c=>c.wall!==2||!c.item.visible))
   const seen=[gallery.visible,weights.visible,room.base.visible,room.hall.visible]
   palaceView(room,null)
   assert.deepEqual(room.courses.map(c=>c.item.visible),old)
   assert.ok(room.hall.visible&&room.base.visible&&room.sunDust.visible)
   return seen
 }
 const y=(dock+engine)/2+2,z=(descent.z+descent.end)/2
 assert.deepEqual(view(y,z,2,-1),[false,true,false,false])
 assert.deepEqual(view(y,z,-2,1),[true,false,false,false])
 assert.deepEqual(view(engine+1.7,-8,1,0),[false,true,false,false])
 assert.deepEqual(view(deck+1.7,46,-1,.4),[false,false,true,true])
})

test('The small floating city clears its meridian through a full turn, leaving the central aisle open',async()=>{
 const {globe,miniature,windGlobe}=await import('../v3/内景/浮城仪.js')
 const {batch}=await import('../v3/内景/造型.js')
 const {Mesh}=await import('three')
 const b=batch()
 miniature(b)
 const body=new Mesh(b.geometry()),a=body.geometry.attributes.position
 const axis=new Vector3(globe.x,dock+globe.height,globe.z)
 const p=new Vector3()
 let outer=0
 for(let i=0;i<a.count;i++)outer=Math.max(outer,p.fromBufferAttribute(a,i).distanceTo(axis))
 assert.ok(outer>1.18&&outer<1.48)
 assert.ok(Math.abs(globe.x)-outer>3.28)
 for(let i=0;i<=24;i++){
    windGlobe(body,i*Math.PI/(12*.145));body.updateMatrix()
    assert.ok(p.copy(axis).applyMatrix4(body.matrix).distanceTo(axis)<1e-6)
    p.copy(axis);p.x+=1;p.applyMatrix4(body.matrix).sub(axis)
    assert.ok(Math.abs(p.x-Math.cos(i*Math.PI/12))<1e-6)
    assert.ok(Math.abs(p.z+Math.sin(i*Math.PI/12))<1e-6)
 }
 body.geometry.dispose();body.material.dispose()
})

test('Palace transfer keeps full precision stair positions and compact colours and normals',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {transport}=await import('../v3/内景/转运.js')
 const original=assembleRoom('heart')
 const [packet]=transport(original)
 const revived=assembleRoom('heart',packet)
 for(const item of [revived.source.roots,revived.courses.find(c=>c.name==='港内回廊 · gold').item]){
    const {index,attributes,userData:{sections}}=item.geometry
    assert.ok(sections.length>10)
    const p=new Vector3()
    let next=0
    for(const {begin,end,b} of sections){
       assert.equal(begin,next)
       assert.equal(end%3,0)
       for(let k=begin;k<end;k+=59)assert.ok(b.containsPoint(p.fromBufferAttribute(attributes.position,index.getX(k))))
       next=end
    }
    assert.equal(next,index.count)
 }
 for(const room of [original,revived]){
    assert.ok(room.courses.length>20)
    const city=room.courses.find(c=>c.name==='港内回廊 · 浮城仪')
    assert.equal(city.wall,0)
    assert.equal(city.item.material,room.courses.find(c=>c.name==='港内回廊 · gold').item.material)
    for(const {item,wall} of room.courses){
       const {position,color,normal}=item.geometry.attributes
       assert.ok(position.array instanceof Float32Array)
       if(wall===2)continue
       assert.ok(normal.array instanceof Int8Array&&normal.normalized,item.name+' normal')
       assert.ok(color.array instanceof Uint8Array&&color.normalized,item.name+' colour')
    }
 }
})

test('The two end bays lead around the arcades to the central nave with the same companion',async()=>{
 for(const j of [-3,3]){
    const hero=await entry(j),friend=travel.friend,side=Math.sign(j)
    const walk=(heading,reached,limit)=>{
       for(let n=0;n<limit;n++){
          const a=Math.atan2(hero.at.x,-hero.at.z),r=Math.hypot(hero.at.x,hero.at.z)
          if(reached(a,r))return
          travel.step(1/30,{heading:heading(a,r),amount:1,run:true})
          assert.ok(!hero.leap&&!friend.leap&&travel.friend===friend&&hero.at.distanceTo(friend.at)<.53)
       }
       assert.fail('blocked in the side hall '+label(hero))
    }
    walk(a=>-a,(_,r)=>r<28.37,315)
    walk((a,r)=>-side*Math.PI/2-a+side*Math.atan(2.38*(r-28.08)),a=>Math.abs(a)<.011,1140)
    walk(()=>Math.atan(-hero.at.x*.86),(_,r)=>r<25,324)
    assert.equal(roomTitle(hero),'王家宝库')
 }
})

test('A loose coin is a closed bevelled solid sitting on the surveyed slope',async()=>{
 const {mint}=await import('../v3/内景/宝库.js')
 const {batch}=await import('../v3/内景/造型.js')
 const q=batch()
 mint(q,[2,3,4],.08,0xffd984,.21,-.45,1.1)
 const {index,attributes:{position:p}}=q.geometry()
 const edges=new Map(),height=[]
 for(let i=0;i<p.count;i++){
    const h=p.getY(i)-3-.21*(p.getX(i)-2)+.45*(p.getZ(i)-4)
    height.push(h)
    assert.ok(Number.isFinite(h))
 }
 for(let i=0;i<index.count;i+=3)for(let k=0;k<3;k++){
    const a=index.getX(i+k),b=index.getX(i+(k+1)%3)
    assert.notEqual(a,b)
    const id=Math.min(a,b)+'-'+Math.max(a,b)
    edges.set(id,(edges.get(id)||0)+1)
 }
 assert.ok(edges.size>40&&[...edges.values()].every(n=>n===2),'coin has open edges')
 assert.ok(Math.abs(Math.min(...height))<.0001,'coin hovering over the bank')
 assert.ok(Math.max(...height)>.009&&Math.max(...height)<.03)
})

test('Tools settle on their own slope without transforming earlier objects in the batch',async()=>{
 const {batch}=await import('../v3/内景/造型.js')
 const q=batch()
 q.point([1,-9,3],0)
 const settle=q.onSlope([2,5,9],.7,-.28)
 for(const p of [[2,5,9],[2,6,9],[3,5,9],[2,5,10]])q.point(p,0)
 settle()
 const p=q.geometry().attributes.position
 const read=i=>new Vector3().fromBufferAttribute(p,i)
 assert.deepEqual(read(0).toArray(),[1,-9,3])
 assert.deepEqual(read(1).toArray(),[2,5,9])
 const up=read(2).sub(read(1)),normal=new Vector3(-.7,1,.28).normalize()
 assert.ok(up.distanceTo(normal)<1e-6)
 for(const i of [3,4])assert.ok(Math.abs(read(i).sub(read(1)).dot(up))<1e-6)
})

test('Open coffers have a recessed liner, rising spill and raised rim, with no crossbars across the mouth',async()=>{
 const {coffer}=await import('../v3/内景/宝库.js')
 const {batch}=await import('../v3/内景/造型.js')
 const {Mesh,Raycaster,MeshBasicMaterial,DoubleSide}=await import('three')
 const material=new MeshBasicMaterial({side:DoubleSide})
 for(const x of [5.18,-4.87,7]){
    const parts={gold:batch(),aged:batch(),contact:batch(),shade:batch()}
    coffer(parts,x,-266,0,1,true)
    const group=[parts.gold,parts.aged].map(p=>new Mesh(p.geometry(),material))
    const height=(u,d,objects=group)=>{
       const ray=new Raycaster(new Vector3(x+u,dock+4,-266+d),new Vector3(0,-1,0))
       return ray.intersectObjects(objects,false)[0]?.point.y-dock
    }
    assert.ok(height(.025,.273,[group[1]])<1.056,'wood completely fills opening')
    assert.ok(height(-.466,.802)>1.237)
    for(const u of [-1.137,.693,1.121])assert.ok(height(u,.62)<1.23,'contents level with rim')
    const bank=[-.47,-.2,0,.2,.47].map(u=>height(u,.05))
    assert.ok(Math.max(...bank)>1.447,'flat veil of coins')
    for(const m of group)m.geometry.dispose()
 }
 material.dispose()
})

test('Closed treasure lids have end boards on both sides, with the brass straps seated on the wood',async()=>{
 const {coffer}=await import('../v3/内景/宝库.js')
 const {batch}=await import('../v3/内景/造型.js')
 const {Mesh,MeshBasicMaterial,Raycaster,DoubleSide}=await import('three')
 const parts={gold:batch(),aged:batch(),contact:batch(),shade:batch()}
 coffer(parts,0,-255,0,1,false)
 const mat=new MeshBasicMaterial({side:DoubleSide})
 const wood=new Mesh(parts.aged.geometry(),mat),metal=new Mesh(parts.gold.geometry(),mat)
 for(const sign of [-1,1])for(const d of [-.47,-.18,0,.26,.47]){
    const ray=new Raycaster(new Vector3(sign*2,dock+1.47,-255+d),new Vector3(-sign,0,0))
    const cap=ray.intersectObject(wood,false)[0]
    assert.ok(cap&&Math.abs(cap.point.x-sign*1.27)<.01,'open end board')
 }
 for(const u of [-1.218,-.696,0,.696,1.218]){
    const ray=new Raycaster(new Vector3(u,dock+3,-255.17),new Vector3(0,-1,0))
    const lid=ray.intersectObject(wood,false)[0].point.y
    const strap=ray.intersectObject(metal,false).map(hit=>hit.point.y)
    assert.ok(strap.some(h=>h>lid+.02)&&strap.some(h=>h<=lid&&h>lid-.026),'floating strap')
 }
 wood.geometry.dispose();metal.geometry.dispose();mat.dispose()
})

test('Cups and crowns rest in the struck gold on every slope, including the downhill side',async()=>{
 const {treasury}=await import('../v3/内景/宝库.js')
 const {batch}=await import('../v3/内景/造型.js')
 const {Mesh,MeshBasicMaterial,Raycaster,DoubleSide}=await import('three')
 const parts={},bases=[]
 for(const k of ['stone','gold','lamp','mist','aged','moving','coins','script','shade','contact']){
    const q=parts[k]=batch(),tilt=q.onSlope
    q.onSlope=(o,l,r)=>{
       const turn=tilt(o,l,r),a=q.faces.length
       return ()=>{
          turn()
          if(q.faces.length>a)bases.push({o,l,r,a,b:q.faces.length,k})
       }
    }
 }
 treasury(parts)
 const bank=new Mesh(parts.coins.geometry(),new MeshBasicMaterial({side:DoubleSide}))
 const attr={aged:parts.aged.geometry().attributes.position,gold:parts.gold.geometry().attributes.position}
 const ray=new Raycaster();ray.ray.direction.set(0,-1,0)
 let tested=0
 for(const {o,l,r,a,b,k} of bases){
    const [x,h,z]=o,pts=attr[k]
    for(const id of new Set(parts[k].faces.slice(a,b))){
       const u=pts.getX(id),v=pts.getZ(id),y=pts.getY(id)
       if(Math.abs(y-h-l*(u-x)-r*(v-z))>.0001)continue
       ray.ray.origin.set(u,dock+7,v)
       const hit=ray.intersectObject(bank,false)[0]?.point.y??dock
       assert.ok(y<=hit+.022,'daylight under the vessel at '+[x,z])
       tested++
    }
 }
 assert.ok(tested>1450,'did not inspect the pottery feet')
})

test('Gilt slopes use the visible coins as their walking surface and chests block their own lids',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const room=assembleRoom('heart')
 const {nav}=room
 const coins=room.courses.find(c=>c.mode===6)
 assert.equal(coins.wall,1)
 assert.ok(room.solids.some(([m])=>m===coins.item))
 const top=nav.probe(-1.171,-26.4,1.51,.012,.012)
 assert.ok(Number.isFinite(top)&&Math.abs(top-1.51)<.003)
 const lid=nav.probe(-.508,-25.5,1.406,.024,.015)
 assert.ok(Number.isFinite(lid),'closed coffer has no top')
})

test('Silk clears coins, and the three compasses and both seaward bands are flush',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {transport}=await import('../v3/内景/转运.js')
 const {naveZ}=await import('../v3/内景/地脉.js')
 const room=assembleRoom('heart')
 const [packet,buffers]=transport(room)
 assert.equal(packet.veils.filter(Boolean).length,6)
 const struck=assembleRoom('heart',packet).impressions()
 for(const [i,rows] of packet.veils.entries()){
    if(!rows)continue
    assert.ok(buffers.includes(rows.buffer))
    const {matrix}=struck[i]
    const loose=packet.purses[i].length/8
    assert.ok(matrix.length/16>loose+1000)
    // Probe the real cloth at intermediate points across all 57 rows.
    // The tape rises as it rolls. No bank coin should pierce its underside.
    const cells=new Set()
    const cell=(x,z)=>Math.round(x*12)+','+Math.round(z*12)
    for(let j=0;j<rows.length;j+=4){
       for(let k=0;k<=28;k++){
          const t=k/28,x=rows[j]*(1-t)+rows[j+2]*t,z=rows[j+1]*(1-t)+rows[j+3]*t
          cells.add(cell(x,z))
       }
    }
    for(let k=0;k<matrix.length;k+=16){
       const x=matrix[k+12],z=matrix[k+14]
       assert.ok(!cells.has(cell(x,z)),'coin inside silk on bank '+i)
    }
 }
 for(const {name,item} of room.courses){
    if(!name.startsWith('港内回廊 · '))continue
    const p=item.geometry.attributes.position
    for(let i=0;i<p.count;i++){
       const dy=p.getY(i)-dock
       if(Math.abs(p.getX(i))<=2.9&&dy>-.025&&dy<.163){
          const r=Math.hypot(p.getX(i),p.getZ(i))
          for(const d of [279,282.77])assert.ok(Math.abs(r-d)>.18,'raised band across the arcade at '+r+' m, '+name)
       }
       if(Math.abs(p.getX(i))>2.3||dy<.002||dy>.163)continue
       for(let j=1;j<=3;j++){
          assert.ok(Math.hypot(p.getX(i),p.getZ(i)-naveZ(j))>2.23,'raised trim in the walking strip '+name)
       }
    }
 }
})

test('Compressed stack locations travel with the floor and expand only at the matching heap',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {transport}=await import('../v3/内景/转运.js')
 const {world,crystal}=await import('../v3/中轴.js')
 const baked=assembleRoom('heart'),[packet,buffers]=transport(baked)
 assert.equal(packet.purses?.length,10)
 for(const g of packet.purses){
    assert.ok(g instanceof Float32Array&&buffers.includes(g.buffer))
    assert.equal(g.length%8,0)
 }
 const room=assembleRoom('heart',packet)
 const near=new Vector3(...world([6,crystal.y+dock+1,-264]))
 const relief=()=>room.palace.children.filter(o=>o.isInstancedMesh&&o.name==='金币 · 浮雕')
 assert.equal(relief().length,0)
 room.updatePalace({time:0},null,null,0,near)
 const coins=relief()[0],rows=packet.purses[0]
 assert.ok(coins.count>rows.length/8)
 const start=(coins.count-rows.length/8)*16
 const m=coins.instanceMatrix.array
 // Count the projected faces, without the stacks under the vessels.
 // They must cover most of the bank without blowing up the largest heap.
 const bank=packet.courses.find(c=>c.mode===6)
 const geometry=room.courses.find(c=>c.name===bank.name).item.geometry
 const {facets,rings}=await import('../v3/内景/宝库.js')
 const p=i=>new Vector3().fromBufferAttribute(geometry.attributes.position,geometry.index.array[i])
 let area=0,reliefArea=0
 for(let f=0;f<6*facets*rings;f+=3){
    const o=p(f)
    area+=p(f+1).sub(o).cross(p(f+2).sub(o)).length()*.5
 }
 const cells=new Set()
 for(let i=0;i<start;i+=16){
    reliefArea+=Math.PI*(m[i]**2+m[i+1]**2+m[i+2]**2)
    cells.add([12,13,14].map(k=>Math.round(m[i+k]/.14)).join(','))
 }
 assert.ok(reliefArea/area>.826&&reliefArea/area<1.33,'bare stretches on the first bank '+reliefArea/area)
 assert.ok(cells.size>.869*start/16,'large clusters of coins fell in the same footprint '+cells.size*16/start)
 for(let i=0;i<rows.length;i+=8){
    const j=start+2*i
    assert.deepEqual(Array.from(m.slice(j+12,j+15)),Array.from(rows.slice(i,i+3)))
    assert.ok(Math.abs(Math.hypot(m[j],m[j+1],m[j+2])-rows[i+3])<1e-5)
 }
})

test('Only nearby piles build extra struck relief and reuse it across a trip to the machine room',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {world,crystal}=await import('../v3/中轴.js')
 const room=assembleRoom('heart')
 const point=(x,h,z)=>new Vector3(...world([x,crystal.y+h,z]))
 const see=eye=>room.updatePalace({time:0},null,null,0,eye)
 const coins=()=>room.palace.children.filter(m=>m.name==='金币 · 浮雕')
 const close=point(6.3,dock+1,-264)
 see(point(1,engine,-4))
 assert.equal(coins().length,0)
 see(close)
 const layers=coins().filter(m=>m.visible)
 assert.ok(layers.length>0&&layers.length<6)
 assert.ok(layers.every(m=>m.isInstancedMesh&&m.count>500&&m.count<8000))
 const old=coins().length
 see(point(1,engine,-4))
 assert.ok(coins().every(m=>!m.visible))
 see(close)
 assert.equal(coins().length,old)
 assert.ok(layers.every(m=>m.visible))
})

test('The treasury keeps the quay visible for rear views, peripheral views and the arch itself',async()=>{
 const {PerspectiveCamera,Frustum,Matrix4}=await import('three')
 const {sheltered}=await import('../v3/内景/门景.js')
 const cam=new PerspectiveCamera(54,16/9,.01,400)
 function closed(a,x=0,z=-24,y=1.37){
    cam.position.set(x,y,z)
    cam.lookAt(x+Math.sin(a),y,z+Math.cos(a))
    cam.updateMatrixWorld()
    const planes=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
    return sheltered(cam.position,planes)
 }
 assert.equal(closed(0),true)
 assert.equal(closed(Math.PI),false)
 for(const side of [-1,1]){
    assert.equal(closed(side*1.45),false)
    assert.equal(closed(0,4.08*side),false)
 }
 assert.equal(closed(0,0,-26.57),false)
 assert.equal(closed(0,0,-20),false)
 assert.equal(closed(0,0,-24,6.2),false)
 // Only the loaded seaward arcade can occlude the view at the outer
 // threshold. Check each rotated doorway and both sides of the ring.
 for(let j=-3;j<=3;j++){
    const t=Math.PI*j/15,x=Math.sin(t),z=-Math.cos(t)
    const hidden=(radius,dx,dz)=>{
       cam.position.set(x*radius,1.46,z*radius)
       cam.lookAt(cam.position.x+dx,1.46,cam.position.z+dz)
       cam.updateMatrixWorld()
       const planes=new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
       return sheltered(cam.position,planes,true)
    }
    assert.equal(hidden(27.85,x,z),false,'looking back through arch '+j)
    assert.equal(hidden(29.48,-x,-z),false,'outer lip '+j)
    if(Math.abs(j)<=1)assert.equal(hidden(27.02,-x,-z),true,'inside arch '+j)
 }
})

test('Stone backs the crest of the treasury arch, leaving the stair opening clear',async()=>{
 const {Mesh,MeshBasicMaterial,Raycaster,DoubleSide}=await import('three')
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const mat=new MeshBasicMaterial({side:DoubleSide})
 const walls=assembleRoom('heart').courses.filter(c=>c.name.startsWith('港内回廊')&&c.mode===0&&c.wall!==2)
    .map(c=>new Mesh(c.item.geometry,mat))
 function distance(x,h){
    const ray=new Raycaster(new Vector3(x,dock+h,-207),new Vector3(0,0,1),0,15)
    return ray.intersectObjects(walls,false)[0]?.distance??Infinity
 }
 for(const x of [-6,0,6])assert.ok(distance(x,20)<12)
 assert.equal(distance(0,3),Infinity)
})

test('The real quay camera also sees struck coins before the hall switches to the inner pass',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {world,crystal}=await import('../v3/中轴.js')
 const {passage}=await import('../v3/内景/门景.js')
 const room=assembleRoom('heart'),outside=room.palace.clone(false)
 const eye=new Vector3(...world([1.7,crystal.y+114,-266.3]))
 const w={at:new Vector3(1.65,1.25,-23.93),nav:room.nav}
 assert.equal(passage(w),0)
 const globe=room.palace.getObjectByName('港内回廊 · 浮城仪')
 const mirror=globe.clone()
 outside.add(mirror)
 const show=(time=0,reduceMotion=false)=>room.updatePalace({time,reduceMotion},null,null,0,eye,outside)
 show()
 const start=globe.quaternion.clone()
 for(const t of [3.5,9.25,15]){
    show(t)
    assert.ok(!globe.quaternion.equals(start))
    assert.ok(mirror.quaternion.equals(globe.quaternion)&&mirror.position.equals(globe.position))
 }
 show(15,true)
 assert.ok(mirror.quaternion.equals(start))
 const active=o=>o.children.filter(t=>t.visible&&t.isInstancedMesh)
 const main=active(room.palace),port=active(outside)
 assert.ok(main.length>0)
 assert.equal(port.length,main.length,'relief drawn only in the hidden room')
 for(const clone of port){
   const twin=main.find(t=>t.instanceMatrix===clone.instanceMatrix)
   assert.ok(twin&&clone.count===twin.count&&twin.instanceColor===clone.instanceColor)
   assert.equal(clone.geometry,twin.geometry)
   clone.computeBoundingSphere()
   assert.ok(clone.boundingSphere.radius<15)
 }
 eye.set(0,-7.4,0)
 show()
 assert.equal(active(outside).length,0)
 assert.equal(room.palace.children.filter(o=>o.isInstancedMesh).length,main.length)
})

test('The outer weights are stepped, joined to the upper slides and distinct from the central press',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {item}=assembleRoom('heart').courses.find(o=>o.mode===5)
 const {position:p,fibre}=item.geometry.attributes
 const mass=new Map()
 for(let i=0;i<p.count;i+=48){
    const phase=fibre.getX(i)>>12
    const group=mass.get(phase)||[]
    const y=Array.from({length:48},(_,j)=>p.getY(i+j))
    group.push([Math.min(...y),Math.max(...y)])
    mass.set(phase,group)
 }
 const cuts=new Set()
 for(let id=1;id<=10;id++){
    const slabs=mass.get(id).sort((a,b)=>a[0]-b[0])
    assert.ok(slabs.length>=3,'free gap above suspended section '+id)
    let top=slabs[0][0]
    cuts.add(Math.round(10*(slabs[0][1]-top)))
    for(const [floor,cap] of slabs){
       assert.ok(floor<=top+.012,'separated plates '+[id,floor,top])
       top=Math.max(top,cap)
    }
    assert.ok(slabs[0][0]>engine+7.3&&top<engine+29,'counterweight outside clear headroom')
 }
 assert.ok(cuts.size>=4,'same profile throughout the room')
 assert.ok(mass.has(14))
})

test('A suspended register has a single motion phase and separate coordinates on each face',async()=>{
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const {item}=assembleRoom('heart').courses.find(o=>o.mode===5)
 const {position,fibre}=item.geometry.attributes
 assert.equal(position.count,fibre.count)
 const figures=new Set(),turned=new Map()
 for(let i=0;i<position.count;){
    // Curved sleeves share this draw and use face 12. Check both
    // coordinates around the bearing before resuming the six flat faces.
    if((fibre.getY(i)>>12)===12){
       const id=fibre.getX(i)>>12,uv=turned.get(id)??[new Set(),new Set()]
       turned.set(id,uv)
       uv[0].add(fibre.getX(i)&4095)
       uv[1].add(fibre.getY(i)&4095)
       i++
       continue
    }
    const codes=new Set(),sides=new Set()
    for(let j=i;j<i+48;j++){
       const id=fibre.getX(j)>>12,side=fibre.getY(j)>>12
       codes.add(id);sides.add(side);figures.add(id)
       assert.ok((fibre.getX(j)&4095)>0&&(fibre.getY(j)&4095)>0)
    }
    assert.equal(codes.size,1,'a moving block can split across phases')
    assert.equal(sides.size,6,'the same emblem repeats on all faces')
    assert.ok(Math.max(...sides)<12,'a flat panel tears into a curved sleeve')
    i+=48
 }
 assert.equal(turned.size,3)
 for(const [id,[u,v]] of turned){
    assert.ok(figures.has(id),'the metal shoe must belong to a carved stone')
    assert.ok(u.size>=9&&v.size>=12&&!u.has(0)&&!v.has(0),'bearing surface needs a full, seam-safe UV range')
 }
 assert.ok(figures.size>=10)
})

test('The harbour plate uses the inhabited quay with the real entrance ahead',async()=>{
 const {tour,arrive}=await import('./v3-walk.mjs')
 const atPort=tour.filter(p=>p.entry.layer==='dock')
 assert.equal(atPort.length,1)
 const frame=await arrive({plate:atPort[0],width:2560,height:1440},{scene:{travel},render:(i,w,frame)=>frame})
 assert.ok(frame.scaleStudy&&frame.live&&travel.friend)
 assert.ok(frame.traveller.at.z< -30&&!frame.traveller.nav.room)
})
