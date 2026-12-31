import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Scene,DirectionalLight,Vector3,PerspectiveCamera,Raycaster} from 'three'
import {workshop} from '../v2/造型.js'
import {terrace} from '../v2/上城.js'
import {oldTree} from '../v2/巨树.js'
import {framing,arrival,partyLens} from '../v2/取景.js'
import {waterLevelAt} from '../v2/旅人/掠水.js'
import {survey} from '../v2/旅人/踏勘.js'
import {routesIn} from '../v2/旅人/随行.js'
import {companions,shadowKit} from '../v2/旅人/同行者.js'
import {gate,portal,world,route,shrine,memorial,stations,stepAt,tree,axis,unitM,groundM,
        crystal,coreLevel,machinery,sanctum} from '../v3/中轴.js'
import {reservoir,level,sill} from '../v3/水系.js'
import * as doorway from '../v3/内景/门径.js'

const W=workshop()
terrace(W)
const city=W.finish()
for(const item of city.children)item.geometry.computeBoundingBox()
const open=survey(city)

// Exercise the motor's real tread probe and sliding response, including
// the front step, both doorposts and the mortar seams in the old bridge.
function cross(chart,stops){
 const p=new Vector3(...stops[0])
 const walker={}
 const rise=()=>chart.probe(p.x,p.z,p.y,.11,.16)
 p.y=rise()
 assert.ok(Number.isFinite(p.y),'unreachable start')
 for(const [x,,z] of stops.slice(1)){
   const n=Math.ceil(Math.hypot(x-p.x,z-p.z)/.009)
   const dx=(x-p.x)/n,dz=(z-p.z)/n
   for(let i=0;i<n;i++){
     const before=p.y
     const moved=chart.move(p,dx,dz,walker)
     if(walker.leftGround||moved<Math.hypot(dx,dz)*.55||Math.abs(p.y-before)>.034)
       assert.fail('blocked '+p.toArray()+' '+(chart.contact(p.x+dx,p.y,p.z+dz)?.wall||chart.surface()))
   }
   assert.ok(Math.hypot(p.x-x,p.z-z)<.019,'slid off the path at '+p.toArray())
 }
 return p
}
test('The old bridge reaches the south threshold on foot and both doorposts remain solid',()=>{
 const path=route.slice(0,5).concat([portal(0,0,2.1)]).map(world)
 cross(open,path)
 cross(open,path.toReversed())
 for(const s of [-1,1]){
    const [x,y,z]=world(portal((gate.width/2+.73)*s,0,1.55))
    assert.ok(open.contact(x,y,z),'walked through jamb')
 }
})

globalThis.LOOMS=['A','B'].map(name=>new Uint8Array(readFileSync(new URL('../v2/旅人/'+name+'.ao',import.meta.url))))
const wardrobe=companions(new Scene(),shadowKit(),{},new DirectionalLight(),false)
city.walkIndex=open.packet()
const travel=routesIn(city,wardrobe)
const chart=name=>travel.rooms.get(name).nav

test('Both sides of the enlarged tree gate are traversable at the shoulder and in flight',async()=>{
 const hall=travel.rooms.get('grove').nav
 const {passage}=await import('../v3/内景/门景.js')
 for(const sign of [-1,1]){
    for(const u of [0,2.92,3.9]){
       const path=[-4.5,-1,0,1.5].map(d=>world(portal(u*sign,0,d)))
       cross(open,path)
       cross(hall,[...path.slice(1),world(portal(u*sign,0,6.1))])
       for(const [room,depth] of [[undefined,1.23],['grove',-.88]]){
          const at=new Vector3(...world(portal(u*sign,2.62,depth)))
          assert.equal(doorway.threshold(at,room),room?'outside':'grove')
          assert.ok(passage({at,nav:{room}})>0&&passage({at,nav:{room}})<1)
       }
    }
    const [x,y,z]=world(portal(sign*(gate.width/2+.25),0,1.22))
    assert.ok(open.contact(x,y,z)&&hall.contact(x,y,z),'both jambs must still be solid')
 }
 const centre=d=>new Vector3(...world(portal(0,12,d)))
 const high=new Raycaster(centre(-28),centre(0).sub(centre(-28)).normalize(),0,3.1)
 assert.equal(high.intersectObjects(city.children).length,0,'old lintel hangs inside the high arch')
 assert.ok(gate.width>=9.3&&gate.height>=9.95)
})

test('The two southern arch keys follow the summit of the opening',()=>{
 const up=new Vector3(0,1,0)
 // At the opening and the outer archivolt the keystone should sit
 // above the two flanks of the ellipse, even at the deepest return.
 for(const d of [-1.98,-2.93]){
    const height=x=>{
       const foot=new Vector3(...world(portal(x,14,d)))
       const hit=new Raycaster(foot,up,0,.4).intersectObjects(city.children)[0]
       assert.ok(hit,'uncovered summit at '+x+'/'+d)
       return hit.distance*unitM
    }
    const crown=height(0)
    for(const s of [-1,1])assert.ok(crown>height(s*.52),'lowered keystone at '+d)
 }
 // Check the silhouette at standing eye height, including the relief
 // on the front. A square lip on the outer edge would still show up
 // from the far side of the gallery with a level arch underneath.
 const face=city.children.filter(o=>o.userData.source==='tower12')
 const slope=x=>{
    const eye=new Vector3(...world(portal(x,1.32,40.8)))
    const axis=new Vector3(...world(portal(x,1.32,30.8))).sub(eye)
    let a=.29,b=.35
    for(let j=0;j<14;j++){
       const s=(a+b)/2
       const ray=new Raycaster(eye,axis.clone().setY(s).normalize(),4.21,4.87)
       if(ray.intersectObjects(face).length)b=s
       else a=s
    }
    return a
 }
 const summit=slope(0)
 assert.ok(summit>.32&&summit<.346)
 for(const sign of [-1,1])assert.ok(summit>=slope(sign*.52),'arch key protrudes beyond the soffit')
})

test('A summoned flapter can fly the south arch both ways while the patrol keeps moving',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const {gardener}=await import('../v3/内景/向导.js')
 const room=travel.rooms.get('grove')
 const keeper=gardener(new Scene(),{probe:()=>32.06},room.guide)
 const target={...room,guide:keeper}
 const rooms={get:()=>target,ready:()=>true}
 const n=navigation(airspace(city),rooms)
 const p=new Vector3(...world(portal(0,.79,-16.32)))
 const start=keeper.station
 n.take(false,false,null,{at:p,nav:open,heading:gate.angle+Math.PI})
 assert.equal(n.mode,'pilot')
 let changes=0
 for(let i=0;i<443;i++){
    const old=n.room
    n.advance(1/60,{z:i<204?1:-1})
    if(old!==n.room)changes++
    if(i===170)assert.equal(n.room,'grove')
    assert.ok(n.status().gap>=-.003)
 }
 assert.equal(n.room,undefined)
 assert.equal(changes,2)
 assert.ok(keeper.station-start>6,'patrol frozen in flight')
})

test('The gallery chase sees daylight between the keeper and the rotors without fighting the pilot',async()=>{
 const {rehearsals}=await import('./v3-motion.cjs')
 const {navigation}=await import('../v2/航行/领航.js')
 const {airspace}=await import('../v2/航行/空域.js')
 const r=routesIn(city,wardrobe),dt=1/60,cut=(await rehearsals())[2]
 await r.rooms.prepare('grove')
 const w=await r.teleportTo(cut.entry,false,0)
 const n=navigation(airspace(city),r.rooms),guide=r.rooms.get('grove').guide
 const camera=new PerspectiveCamera(52,16/9,.005,160),D=Math.PI/180
 const eye=new Vector3(),focus=new Vector3(),head=new Vector3(),craft=new Vector3()
 function frame(v){
    focus.fromArray(v.focus)
    eye.set(Math.sin(v.az*D)*Math.cos(v.el*D),Math.sin(v.el*D),Math.cos(v.az*D)*Math.cos(v.el*D))
    camera.position.copy(eye).multiplyScalar(v.distance).add(focus)
    camera.lookAt(focus);camera.updateMatrixWorld()
    camera.fov=2*Math.atan(v.span/(2*v.distance))/D
    camera.updateProjectionMatrix()
 }
 let previous,near=0,hidden=0,angular=0,minimum=1
 for(let i=0;i<307;i++){
    if(i<117){r.step(dt,{y:i<14?0:1,run:true});frame(r.frame(dt,48,false,i===0));continue}
    if(i===117){assert.notEqual(n.take(false,false,camera,w),false);r.exit()}
    const t=i-117
    n.advance(dt,{z:t>19&&t<163?1:0})
    const v=n.frame({sun:48,dt,time:t*dt},1920,1080)
    frame(v)
    if(previous&&t>24)angular=Math.max(angular,Math.abs(v.el-previous))
    previous=v.el
    guide.bones.head.getWorldPosition(head).multiplyScalar(1/unitM)
    head.y+=groundM/unitM
    craft.copy(n.plane.at)
    const local=head.clone().sub(craft).applyQuaternion(n.plane.rotation.clone().invert())
    minimum=Math.min(minimum,Math.hypot(Math.max(0,Math.abs(local.x)-.256),Math.max(0,Math.abs(local.y)-.169),Math.max(0,Math.abs(local.z)-.11)))
    if(local.z<1.35&&local.z>.46){
       near++
       head.project(camera);craft.project(camera)
       if(head.y>craft.y-.052)hidden++
    }
 }
 assert.equal(n.status().room,'grove')
 assert.ok(minimum>.067&&near>16,'did not fly clear of the moving keeper')
 assert.ok(hidden<=3&&angular<.752,JSON.stringify({near,hidden,angular}))
})

test('Low flight respects the moving keeper, can back out and clears the top of the lens',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const nav=chart('grove'),field=nav.flight(),old=nav.keeper
 // Freeze just the station for repeatable head-on, overhead and
 // moving-target approaches. No moving body belongs in the tile cache.
 const p=new Vector3(...portal(0,0,31.053))
 const at=new Vector3(...world(p.toArray()))
 try{
    nav.keeper=p
    const probe=at.clone()
    probe.y+=.223
    assert.ok(field.dist(probe)<.001,'a flight probe passes through the breastplate')
    p.set(...portal(2.18,0,31.053))
    assert.ok(field.dist(probe)>.063,'the flight map still remembers a departing keeper')
    p.set(...portal(0,0,31.053))
    probe.y+=.344
    assert.ok(field.dist(probe)>.13,'invisible wall above the keeper')
    for(const offset of [0,.407]){
       const n=navigation(field)
       const start=new Vector3(...world(portal(0,offset*unitM,22.06)))
       assert.notEqual(n.take(false,false,null,{at:start,nav,heading:gate.angle+Math.PI}),false)
       let near=Infinity,forward=0
       const axis=at.clone().sub(start).setY(0).normalize()
       for(let i=0;i<230;i++){
          n.advance(1/60,{z:i<158?1:-1,climb:i<2?-1:0})
          const q=n.plane.at.clone().sub(at)
          if(q.y<.409)near=Math.min(near,Math.hypot(q.x,q.z))
          forward=Math.max(forward,q.dot(axis))
       }
       if(!offset){
          assert.ok(near>.181&&near<.319,'low pass failed to clear chest '+near)
          assert.ok(n.plane.at.distanceTo(at)>.538,'unable to reverse away')
       }else assert.ok(forward>.489,'blocked a pass above the helmet '+forward)
    }
 }finally{nav.keeper=old}
})

test('Calling G next to the keeper rises over the same flag instead of relocating the company',async()=>{
 const {navigation}=await import('../v2/航行/领航.js')
 const nav=chart('grove'),field=nav.flight(),old=nav.keeper,n=navigation(field)
 try{
    nav.keeper=new Vector3(...portal(0,0,31.053))
    for(let i=0;i<8;i++){
       const t=i*Math.PI/4
       const p=new Vector3(...world(portal(1.297*Math.sin(t),0,31.053+1.297*Math.cos(t))))
       for(const theta of [0,Math.PI/2,Math.PI]){
          n.releaseToCruise()
          assert.notEqual(n.take(false,false,null,{at:p,nav,heading:gate.angle+t+theta}),false)
          const at=n.plane.at
          assert.ok(Math.hypot(at.x-p.x,at.z-p.z)<.001,'launch over a different flag at '+[i,theta])
          assert.ok(at.y-p.y>.12&&at.y-p.y<.52,'unexpected height')
       }
    }
    // A head-on transfer intersects the keeper's chest between the
    // visitor and the clear space by the wall. Keep the flight local.
    nav.keeper.set(...portal(2.396,0,26.399))
    const p=new Vector3(...world(portal(3.444,0,27.004)))
    for(let j=0;j<8;j++){
       n.releaseToCruise()
       assert.notEqual(n.take(false,false,null,{at:p,nav,heading:j*Math.PI/4}),false)
       const at=n.plane.at
       assert.ok(Math.hypot(at.x-p.x,at.z-p.z)<.194,'large shift beside the patrol '+j)
    }
 }finally{nav.keeper=old}
})

test('Hovering under the glass cannot cross the roof into the sky backdrop',async()=>{
 const {hall,vault}=await import('../v3/中轴.js')
 const field=chart('grove').flight()
 for(const a of [.815,2.17,3.15,4.31]){
    const x=hall.rx*.697*Math.sin(a),z=hall.rz*.697*Math.cos(a)
    const h=vault([x,0,z])
    const q=new Vector3(...world([x,h-2.2,z]))
    assert.ok(field.beam(q,new Vector3(0,1,0),.48,.047)<.32,'open sky above '+a)
 }
})

test('Walk in both directions through the gallery across the forest to the memorial',()=>{
 const grove=chart('grove')
 const way=route.slice(4).map(world)
 cross(grove,way)
 cross(grove,way.toReversed())
 // The base of the stone is set into the roots on each side.
 const foot=new Vector3(-1.331,32.06,5.34)
 assert.ok(grove.contact(foot.x,foot.y,foot.z,.057))
})

test('The bridge below the machine hall supports running and jumping inside the dark shell',()=>{
 const hall=chart('heart')
 const way=[[0,-11.92,9.85],[0,-11.92,5.4],[-.12,-11.92,3.53],[0,-11.92,2.46]]
 const here=cross(hall,way)
 cross(hall,way.toReversed())
 // Jumping inside the shell must not force the traveller to its exterior.
 hall.drift(here,.021,0)
 assert.ok(Math.abs(here.x-.021)<.002&&Math.abs(here.z-2.46)<.002)
 assert.ok(hall.contact(.535,-11.92,3.4,.1),'the tablet must be solid')
 assert.equal(hall.probe(1.8,7.3,-11.9,.01,.2),-Infinity,'bridge edges stay open')
})

test('Bark grain turns with each root from the main trunk down to the fine branches',()=>{
 const {secondary,branches,source}=travel.rooms.get('heart')
 for(const o of [source.roots,secondary,branches]){
    const {position,fibre}=o.geometry.attributes
    assert.equal(fibre?.count,position.count)
    assert.ok(fibre.array instanceof Uint16Array)
    assert.ok(!fibre.normalized&&fibre.itemSize===2)
    const start=fibre.getY(0)
    let end=1
    while(fibre.getY(end)===start)end++
    assert.ok(end>3&&end<36)
    const arc=(fibre.getY(end)-start)/32
    assert.ok(arc>0&&arc<41)
    assert.ok(fibre.getX(2)!==fibre.getX(0))
 }
})

test('Worn bridge blocks have beveled corners, a continuous bed and no raised runners across the path',()=>{
 const {path,edges}=travel.rooms.get('heart')
 const a=path.geometry.attributes.position
 const top=sanctum.deck
 let rim=0
 for(let i=0;i<a.count;i++){
    const drop=top-a.getY(i)
    if(drop>.013&&drop<.103)rim++
 }
 assert.ok(rim>360,'no worn edges')
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.214)
 for(let k=0;k<216;k++){
    const z=24+k/3,x=k%3===0?2.35:k%3===1?-2.17:.7
    ray.ray.origin.set(x,crystal.y+top+.2,z)
    assert.ok(ray.intersectObject(path,false).length,'uncovered bed at '+z)
    ray.far=.174
    assert.equal(ray.intersectObject(edges,false).length,0,'raised obstacle on the bridge')
    ray.far=.214
 }
})

test('Running through the door and back preserves the walker and crosses only once each way',async()=>{
 const w=await travel.enter(false,9,0,[-7.04,19.02,178.83,32.06,4,.46])
 const drive=(az,stop)=>{
    let changes=0
    for(let i=0;i<640&&!stop();i++){
       const room=w.nav.room,before=w.at.clone()
       travel.step(1/30,{run:true,heading:az,amount:1})
       if(room!==w.nav.room)changes++
       assert.ok(w.at.distanceTo(before)<.038,'teleported over the threshold')
       assert.equal(travel.hero,w)
       assert.ok(!w.leap,'unexpected drop at '+w.at.toArray())
    }
    assert.equal(changes,1,'expected one door crossing at '+w.at.toArray())
    assert.ok(stop(),'motion stalled at '+w.at.toArray())
 }
 drive(178.83*Math.PI/180,()=>w.at.z<14.48)
 assert.equal(w.nav.room,'grove')
 drive(-1.17*Math.PI/180,()=>w.at.z>17.31)
 assert.equal(w.nav.room,undefined)
})

// The first opening has a clear lip. At the second there is a 49 cm buttress.
for(const [z,jump] of [[6.49,false],[7.95,true]])test('Return to the same bridge after '+(jump?'vaulting a buttress':'running off the side'),async()=>{
 const w=await travel.teleportTo({room:'heart',spawn:[0,z,180,-11.92,-5,.47]},jump)
 assert.equal(w.nav.room,'heart')
 const home=w.at.clone()
 let height=0
 for(let i=0;i<108;i++){
   travel.step(1/60,{jump:i<18})
   height=Math.max(height,w.at.y-home.y)
   assert.equal(w.nav.room,'heart')
   assert.ok(Math.abs(w.at.x)<.1&&Math.abs(w.at.z-home.z)<.32)
 }
 // A standing tap clears a half-metre ledge (ten metres per city unit).
 assert.ok(height>.05)
 assert.ok(Math.abs(w.at.y-home.y)<.015&&!w.leap)
 let float=false
 for(let i=0;i<620&&!w.returns;i++){
   travel.step(1/30,{run:true,heading:Math.PI/2,amount:1,jump:jump&&i>=13&&i<=31})
   float||=!!w.leap?.sailing
   assert.equal(w.nav.room,'heart')
 }
 assert.ok(float&&w.returns===1)
 assert.equal(w.boy,jump)
 assert.ok(w.at.distanceTo(home)<.62&&w.nav.safe(w.at.x,w.at.z,w.at.y))
})

test('Map arrivals, the stone and the two return trips work without unlocking the old journal',async()=>{
 const stops=doorway.destinations??[]
 const tree=stops.find(p=>p.id==='grove'),heart=stops.find(p=>p.id==='heart')
 assert.ok(tree?.fastTravel&&tree.vista&&heart?.fastTravel&&heart.vista)
 const near=await travel.teleportTo(tree,false)
 assert.ok(!near.nav.room&&near.at.distanceTo(new Vector3(-7.04,32.06,19.02))<.08)
 const w=await travel.teleportTo(heart,true)
 assert.equal(w.nav.room,'heart')
 assert.equal(doorway.actionAt(w),'')
 for(let i=0;i<240&&w.at.z>3.89;i++)travel.step(1/30,{y:1,run:true})
 assert.equal(doorway.actionAt(w),'console')
 const light=travel.rooms.get('heart').kit.active
 const was=light.value
 travel.rooms.touch(true)
 assert.notEqual(light.value,was)
 travel.rooms.touch(false)
 assert.notEqual(light.value,was)
 for(let i=0;i<140;i++)travel.rooms.advance(.016)
 assert.equal(light.value,was)
 const back=await travel.teleportTo(doorway.toMeadow,true)
 assert.equal(doorway.actionAt(back),'descend')
 const down=await travel.teleportTo(doorway.toBridge,true)
 assert.equal(doorway.actionAt(down),'ascend')
 assert.equal(down.nav.room,'heart')
})

test('Look up at the glass roof without burying the camera or reversing the walk',async()=>{
 for(const stop of [doorway.toMeadow,doorway.destinations.find(p=>p.id==='heart')]){
   const w=await travel.teleportTo(stop,true)
   const az=travel.facing
   travel.orbit(0,-1.42)
   let view=travel.frame(1/30,47,false,true)
   for(let i=0;i<24;i++)view=travel.frame(1/30)
   assert.ok(view.el< -62,'view stopped at '+view.el)
   const y=view.focus[1]+Math.sin(view.el*Math.PI/180)*view.distance
   assert.ok(y>w.at.y+.045&&y<w.at.y+.26,'eye crosses the ground')
   assert.equal(travel.facing,az)
   travel.center()
   view=travel.frame(1/30,47,false,true)
   assert.ok(view.el>0)
 }
})

test('The clearing has grounded wildflowers, a clear memorial and blue sky behind the glass',()=>{
 const room=travel.rooms.get('grove')
 const at=new Vector3(),down=new Raycaster(at,new Vector3(0,-1,0),0,2)
 const field=room.flowers
 assert.ok(field?.isInstancedMesh&&field.count>350,'the walking path should lead through a flowering glade')
 const m=field.matrix.clone()
 let near=0
 for(let i=0;i<field.count;i+=11){
   field.getMatrixAt(i,m)
   at.setFromMatrixPosition(m)
   at.y+=1
   const hit=down.intersectObject(room.grass,false)[0]
   assert.ok(hit&&Math.abs(hit.distance-1)<.074,'a flower floated off the turf at '+at.toArray())
   if(at.distanceTo(new Vector3(...shrine(0,1,memorial.stop)))<12)near++
 }
 assert.ok(near>5,'barren ground at the memorial')
 const ray=new Raycaster()
 for(const eye of [stepAt(stations.end-13),stepAt(stations.end)]){
   at.set(...eye);at.y=1.48
   ray.set(at,new Vector3(...shrine(0,7.4,memorial.face)).sub(at).normalize())
   assert.equal(ray.intersectObjects([room.trunk,room.tablet],false)[0]?.object,room.tablet)
 }
 at.set(...shrine(0,1.45,memorial.stop))
 ray.set(at,new Vector3(.39,.83,.55).normalize())
 const glass=ray.intersectObject(room.glass,false)[0]
 assert.ok(glass&&glass.distance>35&&room.glass.material.transparent,'the roof is not a skybox')
 assert.equal(ray.intersectObject(room.trunk,false).length,0)
})

test('Weathering follows the hollows of the old tree, including in the transferred mesh',async()=>{
 const {transport,revive}=await import('../v3/内景/转运.js')
 const room=travel.rooms.get('grove')
 const [body]=transport(room)
 const {position,shelter,fibre}=revive(body.garden.trunk.g).attributes
 assert.equal(shelter?.count,position.count,'missing trunk relief')
 assert.equal(fibre?.count,position.count,'missing grain across the buttresses')
 assert.ok(fibre.array instanceof Uint16Array&&fibre.itemSize===2)
 let open=0,dark=0,bends=0,flat=0
 for(let i=0;i<position.count;i++){
    if(fibre.getX(i)===0){
       assert.equal(fibre.getY(i),0,'surface UVs shifted into the plain bark')
       flat++
    }else if(position.getY(i)<3&&fibre.getY(i)>25*32)bends++
    if(position.getY(i)<.4||position.getY(i)>26||position.getZ(i)<25)continue
    const shade=shelter.getX(i)
    assert.ok(shade>=0&&shade<=1)
    if(shade<.26)open++
    if(shade>.46)dark++
 }
 assert.ok(open>450&&dark>450,'no recesses or ridges in lower bole')
 assert.ok(flat>0&&bends>400,'no grain followed the downward turn at the root')
 const limbs=revive(body.garden.stems.g).attributes
 assert.equal(limbs.fibre?.count,limbs.position.count)
 assert.ok(limbs.fibre.array instanceof Uint16Array&&limbs.fibre.itemSize===2)
 let limbTips=0,edges=0
 for(let i=0;i<limbs.position.count;i++){
    if(limbs.position.getY(i)<55)continue
    if(limbs.fibre.getY(i)>28*32)limbTips++
    if(limbs.fibre.getX(i)>61000)edges++
 }
 assert.ok(limbTips>100&&edges>150,'missing length or width on the crown branches')
})

test('Root shadows follow the feet of the tree beyond the memorial and miss the sunlit path',async()=>{
 const {transport,revive}=await import('../v3/内景/转运.js')
 const [body]=transport(travel.rooms.get('grove'))
 const {position,cover,trail}=revive(body.garden.grass.g).attributes
 assert.equal(cover?.count,position.count,'need a footprint on the terrain')
 let dark=0,lit=0
 for(let i=0;i<position.count;i++){
    const d=Math.hypot(position.getX(i),position.getZ(i)),shade=cover.getX(i)
    assert.ok(shade>=0&&shade<=1)
    if(d>65&&position.getZ(i)<0&&shade>.6)dark++
    if(d>70&&trail.getX(i)<2&&shade<.04)lit++
 }
 assert.ok(dark>80&&lit>28,'expected local shading under roots, open sun on approach')
})

test('Looking out uses the city visibility index and leaves the next camera untouched',async()=>{
 const {gateways}=await import('../v3/内景/门景.js')
 const {Frustum,Matrix4}=await import('three')
 const scene=new Scene(),cast={visible:true},room={scene:new Scene()}
 const eye=new PerspectiveCamera(71,1.77,.01,270)
 eye.position.set(...world(portal(0,1.65,32)))
 // Halfway through a turn the camera can see the eastern crossroads off to
 // the side. The traveller's view through the stone door cannot.
 eye.lookAt(...world(portal(38,1.65,0)))
 eye.updateMatrixWorld()
 const view=cam=>new Frustum().setFromProjectionMatrix(new Matrix4().multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 const pad=new Vector3(17.96,32.15,10.93)
 assert.ok(view(eye).containsPoint(pad))
 const frame={width:1440,height:810},calls=[]
 const gl={active:frame,shadowMap:{needsUpdate:true},
    setRenderTarget(out){this.active=out},getRenderTarget(){return this.active},
    render(s,cam){
       assert.equal(s,scene)
       assert.equal(calls[0]?.[0],cam,'entire city submitted without culling')
       assert.equal(calls[0][1],true)
       assert.ok(cam.far<eye.far)
       assert.ok(!view(cam).containsPoint(pad),'the window compiled the crossroads behind the wall')
       const path=new Vector3(...world(portal(0,1.65,-12)))
       assert.ok(view(cam).containsPoint(path),'missing outdoor path')
       const crop=room.scene.children.at(-1).material.uniforms.vistaBox.value
       const full=path.clone().project(eye),partial=path.clone().project(cam)
       assert.ok(Math.abs((full.x+1)*.5-crop.x-(partial.x+1)*.5*crop.z)<1e-6)
       assert.ok(Math.abs((full.y+1)*.5-crop.y-(partial.y+1)*.5*crop.w)<1e-6)
       assert.ok(!cast.visible)
       throw Error('abort at the window')
    }}
 const sky={aerial:{value:{}},hour:{value:.7},clock:{value:1}}
 const door=gateways(gl,{scene,cast},frame,(...args)=>calls.push(args),sky)
 assert.throws(()=>door.look(room,eye,-1),/abort at the window/)
 const back=room.scene.children.at(-1).material
 // Reuse exterior cloud paint and the hall's motion and sundown clocks.
 for(const name in sky)assert.equal(back.uniforms[name],sky[name],name)
 assert.match(back.fragmentShader,/texture2D\(aerial,/)
 assert.match(back.fragmentShader,/stone-cameraPosition/)
 assert.equal(calls[1][0],null)
 assert.ok(cast.visible&&gl.shadowMap.needsUpdate)
 assert.ok(view(eye).containsPoint(pad))
 assert.equal(gl.active,frame)
})

test('The limited portal image budget follows the arch in both directions at different aspect ratios',async()=>{
 const {gateways}=await import('../v3/内景/门景.js')
 for(const sign of [1,-1])for(const ratio of [1.85,.65]){
    const scene=new Scene(),room={scene:new Scene()},cast={visible:true}
    const frame={width:Math.round(1000*ratio),height:1000}
    const eye=new PerspectiveCamera(62,ratio,.01,500)
    const at=(x,y,d)=>new Vector3(...(sign>0?portal(x,y,d):world(portal(x,y,d))))
    eye.position.copy(at(3,1.61,-sign*34))
    eye.lookAt(at(-5,3,0))
    eye.updateMatrixWorld()
    let count=0
    const gl={shadowMap:{needsUpdate:false},setRenderTarget(x){this.active=x},getRenderTarget(){return this.active},
       render(_,cam){
          count++
          assert.ok(this.active.width<=896&&this.active.height<=896)
          const screen=(sign>0?scene:room.scene).children.at(-1)
          const box=screen.material.uniforms.vistaBox?.value
          assert.ok(box&&box.z<.55&&box.w<.55,'most pixels should cover the opening')
          const p=screen.geometry.attributes.position
          for(let i=0;i<p.count;i++){
             const q=new Vector3().fromBufferAttribute(p,i)
             if(sign>0){q.multiplyScalar(unitM);q.y-=groundM}
             else{q.y+=groundM;q.divideScalar(unitM)}
             const a=q.clone().project(eye),b=q.clone().project(cam)
             assert.ok(Math.max(Math.abs(b.x),Math.abs(b.y))<1,'clipped the arch')
             assert.ok(Math.abs((a.x+1)*.5-box.x-(b.x+1)*.5*box.z)<1e-5)
             assert.ok(Math.abs((a.y+1)*.5-box.y-(b.y+1)*.5*box.w)<1e-5)
          }
       }}
    const door=gateways(gl,{scene,cast},frame,()=>{})
    door.look(room,eye,sign)
    assert.equal(count,1)
    door.reset()
    assert.ok(!scene.children.at(-1).visible&&!room.scene.children.at(-1).visible)
 }
})

test('A distant or loading tower retains its recessed opening before the first room draw',async()=>{
 const {gateways}=await import('../v3/内景/门景.js')
 const {approachGrove}=await import('../v3/中轴.js')
 const scene=new Scene(),cast={visible:true},room={scene:new Scene()}
 const frame={width:1440,height:810},eye=new PerspectiveCamera(56,1.777,.012,250)
 let draws=0
 const gl={active:frame,shadowMap:{needsUpdate:true},setRenderTarget(v){this.active=v},
    getRenderTarget(){return this.active},render(){draws++}}
 const door=gateways(gl,{scene,cast},frame,()=>{})
 for(const d of [-132,-102,-81,-8]){
   eye.position.set(...world(portal(0,2.28,d)))
   eye.lookAt(...world(portal(0,4.1,4)))
   assert.ok(approachGrove(eye.position),'prepare while still on the far side of the pool')
   door.preview(eye)
   const mask=scene.children.at(-1)
   assert.ok(mask.visible)
   assert.equal(mask.material.uniforms.distant.value,1)
   assert.equal(draws,0)
   door.reset()
   assert.ok(!mask.visible)
 }
 assert.ok(!approachGrove(new Vector3(...world(portal(82,2.4,-35)))))
 const actual=eye.clone()
 actual.position.set(...portal(0,2.28,-8))
 actual.lookAt(...portal(0,4.1,4))
 door.look(room,actual,1)
 assert.equal(draws,1)
 assert.equal(scene.children.length,1)
 assert.equal(scene.children[0].material.uniforms.distant.value,0)
 door.reset()
 assert.ok(!scene.children[0].visible)
})

test('Through the south window, the gallery and the outside use the same moving eye',async()=>{
 const {portalView}=await import('../v3/内景/门景.js')
 const cam=new PerspectiveCamera(54,1.64,.013,225)
 const look=(from,to,room)=>{
   cam.position.set(...world(portal(0,1.61,from)))
   cam.lookAt(...world(portal(0,1.6,to)))
   cam.updateMatrixWorld()
   return portalView(cam,room)
 }
 for(let d=-36;d<=.4;d+=1.4)assert.equal(look(d,6),1)
 for(let d=38;d>-.4;d-=1.4)assert.equal(look(d,-10,'grove'),-1)
 assert.equal(look(19,25,'grove'),0)
 assert.equal(look(-23,-27),0)
 assert.equal(look(0,3,'heart'),0)
 // The taller arch can be seen across the far side of the approach.
 assert.equal(look(-80,3),1)
 assert.equal(look(-110,3),0)
 assert.equal(look(81,-7,'grove'),-1)
 assert.equal(look(92,-7,'grove'),0)
})

test('The old arch stays legible on return, with no strip of dome glass across the opening',()=>{
 const {leaves,glass,stems}=travel.rooms.get('grove')
 const eye=new Vector3(...stepAt(stations.end-12))
 eye.y=1.6
 const clear=(a,b,meshes)=>{
   const v=new Vector3(...b).sub(a)
   const ray=new Raycaster(a,v.clone().normalize(),0,v.length())
   const item=ray.intersectObjects(meshes,false)[0]
   assert.equal(item?.object.name,undefined,'blocked by '+item?.object.name+' at '+item?.point.toArray())
 }
 for(const x of [-1.5,0,1.5]){
   for(const y of [4,9,13])clear(eye,portal(x,y,59.62),[stems,leaves.shade,...leaves.spray])
   clear(new Vector3(...portal(0,1.52,40)),portal(x,14,59),[glass])
 }
})

test('The oblique garden rim meets both edges of the passage and its outer piers',async()=>{
 const {facade}=await import('../v3/内景/门厅.js')
 const {arch,grass,wall,nav}=travel.rooms.get('grove')
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0))
 for(const u of [-8.5,-7.78,-6.38,-6.01,-5.61,-5.29,-2.5,1,4,5.68,6.42,8.33]){
    for(let j=0;j<=13;j++){
       const d=facade-.137+j*.327
       ray.ray.origin.set(...portal(u,12,d))
       assert.ok(ray.intersectObjects([arch,grass,wall],false).some(h=>h.point.y>-.18),
         'sky visible through corner at '+[u,d])
    }
 }
 for(const u of [-5.93,-5.46,0,5.91]){
    const path=[facade-.482,facade+1.383,facade+2.806].map(d=>world(portal(u,0,d)))
    cross(nav,path)
    cross(nav,path.reverse())
 }
})

test('The vaulted passage has deep, enclosed light wells and a clear centre aisle',async()=>{
 const {arch,ivy}=travel.rooms.get('grove')
 const {facade,width}=await import('../v3/内景/门厅.js')
 const ray=new Raycaster(),start=new Vector3(),aim=new Vector3()
 for(const side of [-1,1]){
    for(const n of [15,25,35]){
       const d=2.1+n*(facade-2.1)/64+.32
       function across(y){
          start.set(...portal(0,y,d))
          aim.set(...portal(side,y,d)).sub(start).normalize()
          ray.set(start,aim)
          return ray.intersectObject(arch,false)[0]?.distance
       }
       const depth=across(2.62)
       assert.ok(depth>width(d)+.86&&depth<width(d)+2,'open or flat reveal at '+d)
       assert.ok(across(.68)<width(d)+.05&&across(5.71)<width(d)+.05)
    }
    start.set(...portal(1.44*side,1.72,8))
    aim.set(...portal(1.44*side,1.72,54)).sub(start).normalize()
    ray.set(start,aim)
    assert.ok((ray.intersectObjects([arch,ivy],false)[0]?.distance??Infinity)>48)
 }
})

test('The paired inner arches bear on the central mullion and both jambs',async()=>{
 const {arch}=travel.rooms.get('grove')
 const {width,wells}=await import('../v3/内景/门厅.js')
 const {d,r,h}=wells.find(w=>w.r>1.4)
 const ray=new Raycaster()
 for(const s of [-1,1])for(const j of [-1,0,1]){
    // The two small arches share the centre shaft. From either side of
    // the bay their spring should land on a capital above the sill.
    const start=new Vector3(...portal(s*(width(d+j*r)+.39),h+.102,d+j*r))
    ray.set(start,new Vector3(0,-1,0))
    const hits=ray.intersectObject(arch,false)
    assert.ok(hits.some(hit=>hit.point.y<h+.04&&hit.point.y>h-.14),'no stone under the arch at '+s+'/'+j)
    const z=d+j*r
    const inward=new Vector3(...portal(0,2.21,z))
    const outward=new Vector3(...portal(s,2.21,z)).sub(inward).normalize()
    ray.set(inward,outward)
    const faces=ray.intersectObject(arch,false)
    assert.ok(faces.some(hit=>Math.abs(hit.distance-width(z)-.29)<.08),'missing shaft at '+s+'/'+j)
 }
})

test('The tapered hall wall meets every window shoulder without a slit up to the vault',async()=>{
 const {arch}=travel.rooms.get('grove')
 const {width,wells}=await import('../v3/内景/门厅.js')
 const ray=new Raycaster(),at=new Vector3(),aim=new Vector3()
 for(const {d,r} of wells)for(const s of [-1,1]){
   for(const sign of [-1,1]){
     for(const u of [.99,.669,.22,.04]){
        const t=d+sign*r*u
        const base=5.42+Math.max(0,t-8)*.063+(t>=26?0:5.16*(1-((t-7)/19)**2*(3-2*(t-7)/19)))
        for(const y of [5.81,base-.066]){
           at.set(...portal(0,y,t))
           aim.set(...portal(s,y,t)).sub(at).normalize()
           ray.set(at,aim)
           const q=ray.intersectObject(arch,false)[0]
           assert.ok(q&&Math.abs(q.distance-width(t))<.045,'split reveal at '+[s,t,y,q?.distance,width(t)])
        }
     }
     const lateral=width(d+sign*r)+.057
     at.set(...portal(s*lateral,3.29,d))
     aim.set(...portal(s*lateral,3.29,d+sign)).sub(at).normalize()
     ray.set(at,aim)
     const depth=ray.intersectObject(arch,false)[0]?.distance
     assert.ok(depth<=r+.034,'no stone return behind the frame at '+d)
   }
 }
})

test('The garden side of the gate has a crown, returns and an unobstructed opening',()=>{
 const {arch,wall}=travel.rooms.get('grove')
 const ray=new Raycaster(new Vector3(),new Vector3(),0,16)
 const seen=(x,y)=>{
   const p=new Vector3(...portal(x,y,71))
   ray.set(p,new Vector3(...portal(x,y,50)).sub(p).normalize())
   return ray.intersectObjects([arch,wall],false)[0]?.distance
 }
 for(let x of [-1.5,0,1.5])assert.equal(seen(x,2.3),undefined,'a wall in the exit')
 for(let x of [-9.1,-7.8,7.8,9.1])assert.ok(seen(x,5.81)<14,'the reveal is open on one side')
 assert.ok(seen(0,16.7)<14,'thin exposed roof')
})

test('The three resting guardians share plates but have independent, motionless joints and solid bodies',()=>{
 const {guide,nav,sleepers,overgrowth}=travel.rooms.get('grove')
 assert.equal(sleepers?.length,3)
 const poses=new Set()
 for(const {rig,bones} of sleepers){
    assert.notEqual(guide.bones.root,bones.root)
    assert.equal(rig.geometry,guide.rig.geometry)
    assert.equal(rig.material.defines.HUSK,1)
    assert.ok(bones.perch.scale.x<.001)
    poses.add(bones.hip.position.y)
    const a=bones.root.position
    assert.ok(a.length()>58&&a.length()<71)
    const d=new Vector3(0,0,1).applyQuaternion(bones.root.quaternion)
    const stop=new Vector3(...world(a.toArray())).addScaledVector(d,.19)
    let hit=false
    for(let j=0;j<37&&!hit;j++){
       stop.addScaledVector(d,-.005)
       hit=nav.contact(stop.x,32.06,stop.z,.033)?.wall==='静卧的旧守卫'
    }
    assert.ok(hit,'could walk through a resting guardian')
 }
 assert.equal(poses.size,sleepers.length)
 assert.ok(overgrowth?.geometry.attributes.position.count>5000)
})

test('The keeper patrols both ways, yields to either child, waits with planted feet and never respawns on handoff',()=>{
 // The staged encounter at frame 200 is relative to the start of the patrol.
 // Earlier travel.step calls also advance the shared guide outside the grove.
 const {guide,nav}=routesIn(city,wardrobe).rooms.get('grove')
 assert.ok(guide?.rig?.isSkinnedMesh,'missing articulated gardener')
 const far={at:new Vector3(...world(stepAt(stations.door))),nav,clock:0}
 const root=guide.bones.root,dt=1/60
 const near={at:new Vector3(),nav,clock:0}
 const start=root.position.clone()
 assert.ok(start.distanceTo(new Vector3(...stepAt(stations.door)))>15,'waiting directly in the doorway')
 const prev=[new Vector3(),new Vector3()]
 let moving=0,standing=0,gaze=0,lowest=Infinity,highest=-Infinity,home=false
 for(let i=0;i<11900;i++){
   const old=root.position.clone()
   if(i===200)near.at.set(...world(root.position.toArray())).add(new Vector3(-.18,0,-.22))
   if(i>=200&&i<540)guide.update(i<330?far:near,dt,i<330?near:far)
   else guide.update(far,dt)
   const pos=root.position
   assert.ok(pos.distanceTo(old)<.038,'jumped at '+i)
   if(i>300&&i<540){
     assert.ok(guide.speed<.02,'walked past one of the children')
     gaze=Math.max(gaze,Math.abs(guide.bones.head.rotation.y))
   }
   if(i===730)assert.ok(guide.speed>.8,'failed to resume the patrol')
   const k=guide.bones
   assert.ok(k.hip.position.y>1.23&&k.hip.position.y<1.64,'leg overextended at '+i)
   let planted=0
   for(let j=0;j<2;j++){
      const boot=k['foot'+(2*j-1)]
      const p=boot.position.clone().applyQuaternion(k.root.quaternion).add(pos)
      const level=nav.probe(p.x/10,p.z/10,32.06,.07,.075)
      assert.ok(Number.isFinite(level),'stepped off the paving')
      const y=p.y-(level*10-320.6)
      if(i&&p.distanceTo(prev[j])<1e-4&&Math.abs(y)<.044){standing++;planted++}
      if(y>.106)moving++
      prev[j].copy(p)
      if(i>1)assert.ok(Math.abs(y)<.27,'unnatural step '+i)
   }
   if(i>0)assert.ok(planted,'both feet loose at frame '+i)
   const d=pos.distanceTo(new Vector3(...shrine(0,0,memorial.face)))
   lowest=Math.min(lowest,d)
   highest=Math.max(highest,d)
   if(lowest<13&&d>86)home=true
   if(i%6===0){
      const contact=nav.contact(pos.x/10,32.06,pos.z/10,.045,true)
      assert.ok(!contact||contact.wall==='keeper','patrol intersects '+contact?.wall+' at '+pos.toArray())
   }
 }
 assert.ok(moving>930&&gaze>.23&&standing>11900,`no stop or articulated walk (${moving} lifts, ${gaze} gaze, ${standing} planted)`)
 assert.ok(home&&highest>86&&lowest>3&&lowest<13,'missed return journey '+[highest,lowest])
})

test('A moving culling sphere follows the whole keeper, its bird, and the greeting at rest',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
 const {rig,bones,duty}=g
 assert.ok(rig.frustumCulled&&rig.boundingSphere)
 // Each plate is rigid, so a sphere for every joint is sufficient to
 // enclose every transformed vertex, including the tips of the wings.
 const {position,skinIndex}=rig.geometry.attributes
 const v=new Vector3(),radii=rig.skeleton.bones.map(()=>0)
 for(let j=0;j<position.count;j++){
    const slot=skinIndex.getX(j)
    radii[slot]=Math.max(radii[slot],v.fromBufferAttribute(position,j).length())
 }
 const guest={at:new Vector3()}
 let focus=0,lit=0
 for(let i=0;i<630;i++){
    guest.at.copy(bones.root.position).divideScalar(unitM);guest.at.y+=groundM/unitM;guest.at.z-=.38
    g.update(i>=123&&i<446?guest:null,1/60)
    assert.ok(Math.abs(duty.focus-focus)<.06,'abrupt lens adjustment')
    focus=duty.focus;lit=Math.max(lit,focus)
    rig.updateMatrixWorld(true)
    const {center,radius}=rig.boundingSphere
    for(const [j,joint] of rig.skeleton.bones.entries()){
       const reach=v.setFromMatrixPosition(joint.matrixWorld).distanceTo(center)+radii[j]
       assert.ok(reach+.04<radius,'keeper envelope misses '+joint.name+' at '+i)
    }
 }
 assert.ok(lit>.96&&focus<.01)
})

test('A heavy patrol transfers weight, counter-rotates the shoulders and lets the distal cuffs follow',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
 const b=g.bones,dt=1/120
 let doubles=0,strokes=0,raised=false,load=0,span=0,lag=0,lean=0,contrast=0,heel=0,toe=0
 const palm=new Vector3(),center=new Vector3()
 for(let j=0;j<1200;j++){
   g.update(null,dt)
   if(j<240)continue
   const a=b.foot1,d=b['foot-1']
   const z=a.position.z-d.position.z
   if(a.position.y>.052&&!raised){strokes++;raised=true}
   if(a.position.y<.015)raised=false
   if(a.position.y<.007&&d.position.y<.007)doubles++
   b.root.updateMatrixWorld(true)
   palm.copy(b.root.worldToLocal(b.hand1.getWorldPosition(palm)))
   center.copy(b.root.worldToLocal(b.sleeve1_0.getWorldPosition(center)))
   heel=Math.max(heel,-a.rotation.x);toe=Math.max(toe,a.rotation.x)
   span=Math.max(span,Math.abs(z))
   if(d.position.y>.121)load=Math.max(load,b.hip.position.x)
   lean=Math.max(lean,Math.abs(b.hip.position.x))
   contrast+=z*center.z
   let top=b.sleeve1_0.rotation.x,lower=0
   for(let i=0;i<7;i++)lower+=b['sleeve1_'+i].rotation.x
   lag=Math.max(lag,Math.abs((lower-top)+.291))
   assert.ok(palm.y>.568,'arm clips the paving')
   const lead=new Vector3(0,.003,.346).applyQuaternion(a.quaternion).add(a.position)
   const back=new Vector3(0,.003,-.133).applyQuaternion(a.quaternion).add(a.position)
   assert.ok(Math.min(lead.y,back.y)>-.002,'rolled through floor')
 }
 assert.ok(strokes>=5&&strokes<=8,'right foot cycles in eight seconds '+strokes)
 assert.ok(doubles>94&&doubles<347,'no double-support interval '+doubles)
 assert.ok(span>.727&&span<1.12,'step length '+span)
 assert.ok(load>.076&&lean<.152,'missing load over stance leg '+load)
 assert.ok(contrast<-6.2,'shoulder follows same-side leg '+contrast)
 assert.ok(lag>.092&&lag<.444,'sleeves move as a bar '+lag)
 assert.ok(heel>.075&&toe>.185,'heel and toe do not roll')
})

test('A trailing heel keeps rolling as the sole leaves the flagstones',async()=>{
 const path=routesIn(new Scene(),wardrobe)
 const [x,y,z]=world(portal(-1.16,0,41.31)),[tx,,tz]=world(portal(-1.16,0,29))
 const heading=Math.atan2(tx-x,tz-z),dt=1/60
 const w=await path.teleportTo({room:'grove',spawn:[x,z,heading*180/Math.PI,y,2.5,.621]},false,2.5)
 const frames=[]
 for(let i=0;i<270;i++){
    path.step(dt,i<15?{}:{heading,amount:1})
    path.frame(dt,48,false,i===0)
    frames.push(w.feet.map((f,j)=>({
       knee:w.actor.link['knee'+(j?1:-1)].rotation.x,air:!!f.air,
       mark:f.mark.clone(),walking:w.pace>1.03&&w.brake<.105
    })))
 }
 let departures=0,peak=0
 for(let i=2;i<frames.length-2;i++)for(let j=0;j<2;j++){
    const a=frames[i-1][j],b=frames[i][j]
    if(!a.air&&!b.air)assert.ok(a.mark.distanceTo(b.mark)<1e-8)
    if(a.air||!b.air||!b.walking)continue
    departures++
    for(let n=i-1;n<=i+1;n++){
       const change=frames[n-1][j].knee+frames[n+1][j].knee-2*frames[n][j].knee
       peak=Math.max(peak,Math.abs(change))
    }
 }
 assert.ok(departures>=9,'not enough walking steps')
 assert.ok(peak<.14,'knee snapped at toe-off: '+peak)
})

test('The leading heel takes the load before toe closure and the long fingers follow a settled wrist',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const packet=travel.rooms.get('grove').guide
 for(const fps of [30,60,120]){
   const {bones:b,update}=gardener(new Scene(),{probe:()=>groundM/unitM},packet)
   const reach={chest:[],palm:[],tip:[]},strides=[]
   let strike=null,coast=0,strikes=0,twist=0
   for(let j=1;j<=fps*8;j++){
     update(null,1/fps)
     if(j<fps*2)continue
     b.root.updateMatrixWorld(true)
     const a=b.foot1
     const heel=a.localToWorld(new Vector3(0,0,-.136))
     const toe=a.localToWorld(new Vector3(0,0,.346))
     if(Math.abs(heel.y)<.0005&&toe.y-heel.y>.013){
       if(!strike){strike=heel;coast=0;strikes++;strides.push({pelvis:[],pitch:[],roll:[]})}
       else assert.ok(strike.distanceTo(heel)<.001,'heel skating after contact at '+fps)
       coast++
     }else if(strike){
       assert.ok(coast/fps>.032,'toe planted too quickly at '+fps)
       strike=null
     }
     if(strides.length){
        const {pelvis,pitch,roll}=strides.at(-1)
        pelvis.push(b.hip.position.y)
        pitch.push(b.trunk.rotation.x)
        roll.push(b.trunk.rotation.z)
     }
     reach.chest.push(b.trunk.rotation.x)
     reach.palm.push(b.hand1.rotation.x)
     reach.tip.push(b.digit1_3.rotation.x)
     twist=Math.max(twist,Math.abs(b.digit1_3.rotation.x-b.digit1_0.rotation.x+.132))
   }
   const range=a=>Math.max(...a)-Math.min(...a)
   assert.ok(strikes>=4,'no roll onto the heel '+strikes)
   for(const {pelvis,pitch,roll} of strides.slice(1,-1)){
      // Over the first third of a second after contact, the heavy
      // shell compresses a beat later than the bearing, then recovers.
      const peak=(values,fn)=>values.indexOf(fn(...values.slice(0,Math.floor(fps*.33))))
      const delay=(peak(pitch,Math.max)-peak(pelvis,Math.min))/fps
      assert.ok(delay>=.024&&delay<.123,'pelvis and chest land as one mass '+[fps,delay])
      assert.ok(range(roll)>.074&&range(roll)<.158,'no alternating shift over the loaded leg')
   }
   assert.ok(range(reach.chest)>.079&&range(reach.chest)<.17,'chest absorption '+range(reach.chest))
   assert.ok(range(reach.palm)>.244&&range(reach.tip)>.149&&twist>.02,'stiff hand '+[range(reach.palm),range(reach.tip),twist])
 }
})

test('The keeper uncurls separate fingers while stopped, then settles the hand as the visitor leaves',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
 const b=g.bones,dt=1/60
 for(let i=0;i<120;i++)g.update(null,dt)
 const visitor={at:new Vector3(...world(b.root.position.toArray())).add(new Vector3(0,0,-.38))}
 const fingers=[0,1,2,3].map(i=>b['digit1_'+i])
 assert.ok(fingers.every(Boolean),'no articulated grip')
 const closed=fingers.map(f=>f.rotation.x)
 let forward=0,open=0
 for(let i=0;i<540;i++){
   g.update(i<335?visitor:null,dt)
   const p=b.root.worldToLocal(b.hand1.getWorldPosition(new Vector3()))
   if(i>152&&i<212){
     assert.ok(g.speed<.02)
     forward=Math.max(forward,p.z)
     open=Math.max(open,Math.min(...fingers.map((f,j)=>f.rotation.x-closed[j])))
   }
 }
 assert.ok(open>.145&&forward>1.027,'no open palm '+[open,forward])
 assert.ok(fingers.every((f,j)=>Math.abs(f.rotation.x-closed[j])<.13))
})


// Acknowledgement is a single arc. The shoulder lifts, the last
// joint catches up, then the lens dips and the digits ease back.
test('A visitor receives a single nod and a relaxed palm before the keeper lowers its arm',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 for(const fps of [30,60,120]){
   const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
   const b=g.bones,dt=1/fps
   for(let i=0;i<2*fps;i++)g.update(null,dt)
   const visitor={at:new Vector3(...world(b.root.position.toArray())).add(new Vector3(0,0,-.38))}
   const samples=[]
   for(let i=0;i<fps*9;i++){
      g.update(visitor,dt)
      const angle=b.head.rotation.x,finger=b.digit1_3.rotation.x,wrist=b.hand1.rotation.x
      const p=b.root.worldToLocal(b.hand1.getWorldPosition(new Vector3()))
      samples.push({angle,finger,wrist,y:p.y,z:p.z})
   }
   function span(key,a,b){
     const v=samples.slice(Math.round(a*fps),Math.round(b*fps)).map(q=>q[key])
     return Math.max(...v)-Math.min(...v)
   }
   const dip=span('angle',2.13,4.38)
   assert.ok(dip>.089&&dip<.243,'no measured dip of the lens '+dip)
   assert.ok(span('finger',2.85,4.35)>.074&&span('wrist',2.9,4.4)>.066,'palm locks after it opens')
   assert.ok(span('y',3.65,5.2)>.186&&span('z',6.9,8.8)<.17,'hand stayed raised or repeatedly waved')
   for(let j=1;j<samples.length;j++){
     const a=samples[j],b=samples[j-1]
     assert.ok(fps*Math.abs(a.angle-b.angle)<1.42&&fps*Math.abs(a.finger-b.finger)<2.08,'neck or digits snap')
   }
 }
})

test('Stopping in any part of a stride cannot wrench the planted leg on restart',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const packet=travel.rooms.get('grove').guide
 for(let k=0;k<36;k++){
    const g=gardener(new Scene(),{probe:()=>groundM/unitM},packet)
    const p=180+k*2,b=g.bones
    const visitor={at:new Vector3()}
    let y
    for(let i=0;i<780;i++){
       if(i===p)visitor.at.set(...world(b.root.position.toArray())).add(new Vector3(-.18,0,-.22))
       g.update(i>=p&&i<p+288?visitor:null,1/60)
       if(y)assert(Math.abs(b.hip.position.y-y)<.028,'hip snapped on restart '+k+' '+i)
       y=b.hip.position.y
       assert(y>1.33&&y<1.54)
       assert(Math.abs(b.foot1.position.z)<.757&&Math.abs(b['foot-1'].position.z)<.757)
    }
    assert.ok(g.speed>1.06,'has not resumed')
 }
})

test('Both children stay on the dry flags beside the water when approaching and leaving the litter',async()=>{
 const {x,y,z}=sill
 for(const boy of [false,true]){
    const w=await travel.teleportTo({spawn:[x-.583,z+.107,90,y+.01,7,.43]},boy,0)
    const friend=travel.friend
    let near=1,away=0,least=2
    for(let i=0;i<705;i++){
       const there=i<300,walk=there?w.at.x<x-.009:w.at.x>x-.636
       const input=walk?{heading:there?Math.PI/2:-Math.PI/2,amount:1}:{}
       for(const body of [w,friend]){
          const p=body.at
          assert.ok(!body.leap&&!body.inWater&&waterLevelAt(p.x,p.y,p.z)<=p.y,
             'wet foot at '+i+' '+p.toArray())
       }
       least=Math.min(least,w.at.distanceTo(friend.at))
       if(there)near=Math.min(near,Math.abs(w.at.x-x))
       else away=Math.max(away,x-w.at.x)
       travel.step(1/60,input)
       assert.equal(travel.friend,friend)
    }
    assert.ok(near<.035&&away>.611&&least>.069,'route '+[near,away,least])
 }
})

test('Leaving the dry flags deliberately still lets the pair cross the shallows and swim',async()=>{
 const {x,y,z}=sill
 const w=await travel.teleportTo({spawn:[x-.544,z+.169,180,y+.01,7,.43]},false,0)
 const friend=travel.friend
 let deep=false,back=false
 for(let i=0;i<680;i++){
    const out=i<271
    const walk=out?w.at.z>z-.632:w.at.z<z+.359
    travel.step(1/60,walk?{heading:out?Math.PI:0,amount:1}:{})
    if(w.swim>.67&&friend.swim>.67)deep=true
    if(deep&&w.at.z>z+.153&&!friend.swim&&!w.swim)back=true
    assert.equal(friend,travel.friend)
 }
 assert.ok(deep&&back,'the water and bank must both be accessible to the pair')
})

test('An uninterrupted forward run from the real bridge reaches the memorial with both walkers',()=>runToStone(travel))

test('Portrait framing keeps both runners in view while passing the keeper and rejoining',async()=>{
 // The guide has its own continuous clock, independent of map travel.
 const trip=routesIn(city,wardrobe)
 await trip.rooms.prepare('grove')
 const keeper=trip.rooms.get('grove').guide
 for(let j=0;j<1512;j++)keeper.update(null,1/120,null)
 await runToStone(trip,true)
})

test('A wide greeting shares the frame, preserves the camera boom and releases its crop',()=>{
 const camera=new PerspectiveCamera(48,16/9,.01,200)
 const actor={at:new Vector3(0,32,12),nav:{room:'grove'}}
 const view={traveller:actor,distance:.62,az:0,el:6,focus:[0,32,12],keeperSide:-.08}
 const eye=camera.position.clone(),mate={at:new Vector3(.07,32,12)}
 function centre(){
    partyLens(camera,view,.93,mate)
    camera.updateProjectionMatrix()
    assert.deepEqual(camera.position,eye)
    return new Vector3(0,0,-1).project(camera)
 }
 const left=centre()
 assert.ok(left.x>.09&&left.x<.16&&left.y<-.04&&left.y>-.09)
 assert.ok(camera.view.height>=.91&&camera.view.height<.95,'favour the hand without cropping the keeper')
 view.keeperSide=.08
 const right=centre()
 assert.ok(Math.abs(left.x+right.x)<1e-8&&right.y===left.y)
 view.keeperSide=0
 assert.equal(centre().x,0)
 assert.equal(camera.view.enabled,false)
 assert.equal(centre().y,0)
 view.keeperSide=-.08
 camera.aspect=1
 assert.equal(centre().x,0)
 camera.aspect=16/9
 actor.nav.room='heart'
 assert.equal(centre().y,0)
 assert.equal(centre().x,0)
})

test('Only a portrait walk inside the grove shifts the vertical crop and it clears on exit',()=>{
 const cam=new PerspectiveCamera(72,390/844,.01,200),point=new Vector3(0,0,-1)
 const traveller={at:new Vector3(0,32,gate.z/unitM-2),nav:{room:'grove'}}
 const view={traveller,distance:.61,az:0,el:6,focus:[0,32,12]}
 const measure=()=>{
    partyLens(cam,view,.624,{at:new Vector3(0,32,12)})
    cam.updateProjectionMatrix()
    return point.clone().project(cam).y
 }
 const inside=measure()
 assert.ok(inside<-.09&&inside>-.17,'too much paving or too little room at the heels')
 traveller.at.z=gate.z/unitM-.86
 assert.ok(measure()>inside&&measure()<0,'approach did not ease in')
 traveller.at.z=gate.z/unitM
 assert.equal(measure(),0)
 traveller.at.z=gate.z/unitM-2
 view.el=42
 assert.equal(measure(),0)
 view.el=6;cam.aspect=16/9
 assert.equal(measure(),0)
 cam.aspect=390/844
 assert.equal(measure(),inside)
 traveller.nav.room='heart'
 assert.equal(measure(),0)
})

async function runToStone(travel,crossing=false){
 const w=await travel.teleportTo(doorway.destinations[0],false)
 const camera=new PerspectiveCamera(),focus=new Vector3(),p=new Vector3()
 let edge=0,leader=0,closest=Infinity,apart=Infinity,pan=0,oldX
 let minimum=9,maximum=0,paired=0
 for(let i=0;i<1090&&!doorway.actionAt(w);i++){
    travel.step(1/30,{y:1,run:true})
    if(!w.nav.room)continue
    assert.equal(w.nav.room,'grove')
    assert.ok(!w.leap&&!w.inWater&&!w.swim)
    const other=travel.friend
    assert.ok(other&&other.boy!==w.boy&&w.nav===other.nav,'the second child is missing')
    const d=other.at.distanceTo(w.at)
    minimum=Math.min(minimum,d)
    maximum=Math.max(maximum,d)
    assert.ok(!other.leap&&!other.swim,'the other walker left the path')
    if(other.speed>.8&&d<.46)paired++
    const view=travel.frame(1/30,48,false)
    if(crossing||i%8===0){
       const D=Math.PI/180,yaw=view.az*D,el=view.el*D
       const span=view.span*framing(view,390,844)
       focus.fromArray(view.focus)
       camera.position.set(Math.sin(yaw)*Math.cos(el),Math.sin(el),Math.cos(yaw)*Math.cos(el))
         .multiplyScalar(view.distance).add(focus)
       camera.lookAt(focus)
       camera.updateMatrixWorld()
       camera.aspect=390/844
       camera.fov=2*Math.atan(span/(2*view.distance*camera.aspect))/D
       partyLens(camera,view,span,other)
       camera.updateProjectionMatrix()
       p.copy(other.at);p.y+=.1
       const buddyX=p.project(camera).x
       edge=Math.max(edge,Math.abs(buddyX))
       p.copy(w.at);p.y+=.1
       const x=p.project(camera).x
       leader=Math.max(leader,Math.abs(x))
       apart=Math.min(apart,Math.abs(x-buddyX))
       if(oldX!==undefined)pan=Math.max(pan,Math.abs(x-oldX))
       oldX=x
       const keeper=w.nav.keeper
       if(keeper)for(const {at} of [w,other])
          closest=Math.min(closest,Math.hypot(keeper.x*.1-at.x,keeper.z*.1-at.z))
    }
 }
 assert.ok(edge<.83,'portrait sprint crops the companion at '+edge)
 assert.equal(doorway.actionAt(w),'descend','missed the tree at '+w.at.toArray())
 assert.ok(paired>240&&minimum>.064&&maximum<1.2,'follow distance '+[paired,minimum,maximum])
 if(crossing){
    assert.ok(leader<.62&&edge<.76,'portrait shoulder clearance '+[leader,edge])
    // The keeper must still be close enough to greet the pair (.486),
    // with room for both shoulders between the bent path and the paver.
    assert.ok(closest>.126&&closest<.39&&maximum<.28,'keeper encounter '+[closest,maximum])
    assert.ok(apart>.43&&pan<.052,'the two runners merge or the lens lurches '+[apart,pan])
    return
 }
 const other=travel.friend,old=other.at.clone()
 travel.change(await travel.load(true))
 travel.step(1/60)
 assert.ok(travel.hero.boy&&travel.friend===w&&!w.boy&&travel.hero.at.distanceTo(old)<.04,'swap should keep both travellers in place')
 await travel.teleportTo(doorway.toBridge)
 assert.ok(travel.friend&&!travel.friend.boy&&travel.friend.nav.room==='heart')
}
test('Turning the view by hand leaves full control in the forest',async()=>{
 const w=await travel.teleportTo(doorway.destinations[0],true)
 for(let i=0;i<600&&w.at.z>9.85;i++)travel.step(1/30,{y:1,run:true})
 assert.equal(w.nav.room,'grove')
 travel.orbit(.68,0)
 const look=travel.facing
 for(let i=0;i<70;i++)travel.step(1/30,{y:1})
 assert.equal(travel.facing,look)
})

for(const id of ['grove','heart'])test('Transferable '+id+' geometry keeps the same collision, materials and animation',async()=>{
 const {prebuild,assembleRoom}=await import('../v3/内景/筑室.js')
 const stages=[]
 const [data,transfer]=prebuild(id,step=>stages.push(step))
 assert.deepEqual(stages,id==='heart'?[1,2,3,4]:[1,2,3])
 const packet=structuredClone(data,{transfer})
 assert.ok(transfer.length>7&&transfer.every(b=>b.byteLength===0),'geometry was copied instead of transferred')
 const room=assembleRoom(id,packet),before=travel.rooms.get(id)
 const visual=r=>{
   const entries=[]
   r.scene.traverse(o=>{
     if(o.geometry)entries.push([o.name,o.geometry.attributes.position.count,o.count,o.material.type,o.geometry.index?.count])
   })
   return entries.sort((a,b)=>String(a).localeCompare(String(b)))
 }
 assert.deepEqual(visual(room),visual(before))
 assert.deepEqual(room.nav.stats,before.nav.stats)
 const old=id==='grove'?before.trunk:before.source.roots
 const next=id==='grove'?room.trunk:room.source.roots
 for(const k of ['normal','color']){
    const a=old.geometry.attributes[k],b=next.geometry.attributes[k]
    assert.ok(b.normalized&&b.array.BYTES_PER_ELEMENT===2)
    assert.equal(a.count,b.count)
    for(let j=0;j<a.count;j+=137){
       const source=new Vector3().fromBufferAttribute(a,j)
       const received=new Vector3().fromBufferAttribute(b,j)
       assert.ok(source.distanceTo(received)<.000027,k+' drifted at '+j)
    }
 }
 for(const [i,[positions,box]] of room.nav.shapes.entries()){
    assert.equal(positions,packet.nav.shapes[i][0],'main thread reprojected an interior mesh')
    assert.ok(box.equals(before.nav.shapes[i][1]),'restored collision bounds changed')
 }
 if(id==='grove'){
    const {skinWeight,skinIndex}=room.guide.rig.geometry.attributes
    assert.ok(skinWeight.normalized&&skinWeight.array instanceof Uint8Array)
    assert.ok(!skinIndex.normalized&&skinIndex.array instanceof Uint8Array)
    assert.ok(room.guide.rig.skeleton.bones.length<256)
    for(let j=0;j<skinWeight.count;j+=17){
       assert.equal(skinWeight.getX(j),1)
       assert.ok(skinIndex.getX(j)<room.guide.rig.skeleton.bones.length)
    }
    const hdr=room.arch.geometry.attributes.color
    assert.ok(hdr.array instanceof Float32Array&&hdr.array.some(v=>v>1),'clipped the lit arch')
    for(const key of ['arch','overgrowth']){
       const position=packet.garden[key].g.attributes.find(([k])=>k==='position')[1]
       assert.equal(room[key].geometry.attributes.position.array,position)
    }
    assert.deepEqual(room.roost,before.roost)
    for(const [i,s] of room.sleepers.entries()){
       assert.ok(s.rig.boundingSphere.equals(before.sleepers[i].rig.boundingSphere))
       assert.equal(s.rig.geometry,room.guide.rig.geometry)
    }
    cross(room.nav,route.slice(4).map(world))
    const old=room.guide.bones.root.position.clone()
    room.guide.update({at:new Vector3(...world(stepAt(stations.forest)))},1/60)
    assert.ok(room.guide.bones.root.position.distanceTo(old)<.04,'freshly restored keeper teleported to a visitor')
 }else{
    cross(room.nav,[[0,-11.92,9.8],[0,-11.92,5.4],[0,-11.92,2.25]])
    assert.equal(room.source.roots.material,room.kit.wood)
    assert.equal(room.seal.children[0].material,room.kit.lit)
    for(const [i,s] of room.stones.entries()){
       assert.equal(s.geometry.index.array,packet.stones[i][1].index)
       assert.equal(s.material,room.kit[Object.keys(before.kit).find(k=>before.kit[k]===before.stones[i].material)])
    }
    assert.equal(room.kit.lit.uniforms.powerUp,room.kit.active)
    assert.equal(room.branches.geometry.attributes.position.count,before.branches.geometry.attributes.position.count)
    const {world,crystal}=await import('../v3/中轴.js')
    const {dock}=await import('../v3/内景/地脉.js')
    assert.equal(packet.struck.length,10)
    assert.equal(packet.purses,undefined,'duplicated the loose stack positions')
    const relief=()=>room.palace.children.filter(o=>o.isInstancedMesh&&o.name==='金币 · 浮雕')
    assert.equal(relief().length,0,'uploaded coins before the gallery was visible')
    const eye=new Vector3(...world([6,crystal.y+dock+1,-264]))
    room.updatePalace({time:0},null,null,0,eye)
    assert.ok(relief().length>0&&relief().length<packet.struck.length)
    const p=new Vector3()
    for(const heap of relief()){
       const record=packet.struck.find(o=>o.matrix===heap.instanceMatrix.array)
       assert.ok(record,'computed again or copied after transfer')
       assert.equal(heap.instanceColor.array,record.color)
       assert.equal(heap.count*3,record.color.length)
       for(let i=0;i<record.matrix.length;i+=16){
          p.fromArray(record.matrix,i+12)
          const r=Math.hypot(...record.matrix.subarray(i,i+3))
          assert.ok(heap.boundingSphere.distanceToPoint(p)<-r-.107,'glint could escape the frustum bound')
       }
    }
 }
})

test('Approaching the memorial at walking and running speed brings the inscription into view',async()=>{
 const tablet=new Vector3(...world(shrine(0,0,memorial.face)))
 for(const run of [true,false]){
    const w=await travel.teleportTo(doorway.destinations[0],false)
    const dt=1/24
    let last=travel.facing
    for(let i=0;i<3000&&!doorway.actionAt(w);i++){
       travel.step(dt,{y:1,run})
       assert.ok(Math.abs(travel.facing-last)<dt*1.03,'sudden turn towards the memorial')
       last=travel.facing
    }
    for(let i=0;i<20;i++)travel.step(dt)
    assert.equal(doorway.actionAt(w),'descend')
    const d=tablet.clone().sub(w.at)
    const view=travel.frame(dt,44,false,true)
    // Orbit azimuth measures the boom behind the visitor, not the sightline.
    const error=(Math.atan2(d.x,d.z)*180/Math.PI-view.az+1080)%360-180
    assert.ok(Math.abs(error)<9,'view off center by '+error+' degrees')
    assert.ok(view.el< -3&&view.el> -18,'eyes still on the ground')
 }
})
test('The exterior trunk, memorial and levitation stone share the city axis below the first fork',()=>{
 const w=workshop(),rings=[]
 oldTree({...w,skin(rows,...rest){
   if(rows[0].length>64&&rows[0][0].y<34)rings.push(...rows)
   return w.skin(rows,...rest)
 }})
 const lower=rings.map(row=>{
    const at=row.reduce((p,q)=>p.add(q),new Vector3()).multiplyScalar(unitM/row.length)
    return {x:at.x,y:at.y-groundM,z:at.z,r:row.reduce((n,p)=>n+Math.hypot(p.x,p.z)*unitM,0)/row.length}
 }).filter(p=>p.y<tree.firstFork)
 assert.ok(lower.length>=6)
 for(const {x,z} of lower)assert.ok(Math.hypot(x-axis[0],z-axis[1])<.8,'root is offset by '+Math.hypot(x,z)+' m')
 const at=h=>lower.reduce((a,b)=>Math.abs(b.y-h)<Math.abs(a.y-h)?b:a)
 assert.ok(Math.abs(at(0).r-tree.foot)<2&&Math.abs(at(46).r-tree.shaft)<2)
})

test('Returning to the stone or swapping leads does not summon the gardener',async()=>{
 const {guide}=travel.rooms.get('grove')
 const root=guide.bones.root,old=root.position.clone()
 const w=await travel.teleportTo(doorway.toMeadow,true)
 travel.change(await travel.load(false))
 travel.step(1/60)
 assert.equal(w,travel.friend)
 assert.ok(old.distanceTo(root.position)<.04)
 assert.ok(travel.friend.at.distanceTo(travel.hero.at)>.094)
})

test('The reverse gate has a recessed pair of leaves and a wheel beyond the arrival point',()=>{
 const {seal}=travel.rooms.get('heart')
 // The moving wheel isn't part of the static navigation mesh. Update
 // its transform explicitly before testing either relief offscreen.
 seal.updateWorldMatrix(true,true)
 const at=(x,y)=>{
    const ray=new Raycaster(new Vector3(x,crystal.y+sanctum.deck+y,100),new Vector3(0,0,1),0,13)
    return ray.intersectObject(seal,false)[0]?.distance
 }
 const boss=at(0,4.28)
 for(const x of [-2.12,2.12]){
    const panel=at(x,2.15)
    assert.ok(panel>boss+.41&&boss>5.2&&panel<8.38)
 }
 const back=(x,y)=>new Raycaster(new Vector3(x,crystal.y+sanctum.deck+y,115),new Vector3(0,0,-1),0,13)
    .intersectObject(seal,false)[0]?.distance
 assert.ok(back(0,5.3)+.41<back(2.28,3.62),'the lower bridge should see a recessed lock as well')
})

test('Every counterweight carries its shoe, rails and teeth through its lifting cycle',()=>{
 const {palace}=travel.rooms.get('heart')
 const mesh=palace.getObjectByName('机房 · moving')
 const {position,fibre}=mesh.geometry.attributes,index=mesh.geometry.index
 const phase=i=>Math.floor(fibre.getX(i)/4096)
 const turned=new Set()
 const foot=palace.getObjectByName('机房 · contact').geometry.attributes.position
 const piers=[]
 // The survey boxes use 24 face vertices each. Allow for the metal
 // cap and the indicator bars just above their walkable envelope.
 for(let i=0;i<foot.count;i+=24){
    let x=0,z=0,top=-Infinity
    for(let n=i;n<i+24;n++){
       x+=foot.getX(n)/24;z+=foot.getZ(n)/24;top=Math.max(top,foot.getY(n))
    }
    const r=Math.hypot(x,z)
    if(r>15&&r<22)piers.push({x,z,top,s:x/r,c:z/r})
 }
 assert.equal(piers.length,10)
 for(let i=0;i<index.count;i+=3){
    const code=phase(index.getX(i))
    assert(code>0&&code===phase(index.getX(i+1))&&code===phase(index.getX(i+2)),
       'parts of one face received different displacements')
 }
 for(let i=0;i<position.count;i++){
    const x=position.getX(i),z=position.getZ(i),code=phase(i)
    if(code===14)continue // The square lens has an independent drive.
    const sector=Math.round((Math.atan2(x,z)-.24)*5/Math.PI)
    assert.equal(code,1+(sector+10)%10,'an attachment moves with the adjacent stone')
    assert.ok(position.getY(i)-.31>machinery.floor-crystal.y+8,'shoe descends into the gallery')
    for(const q of piers){
       if(position.getY(i)-.31>q.top+.51)continue
       const dx=x-q.x,dz=z-q.z
       assert(Math.abs(dx*q.c-dz*q.s)>3.43||Math.abs(dx*q.s+dz*q.c)>3.49,
          'shoe reaches through pier cap on drive '+code)
    }
    if(fibre.getY(i)>>12===12)turned.add(code)
 }
 assert.equal(turned.size,3)
})

test('Looking up from the bridge always sees the machine floor or the recessed shell',()=>{
 const {wall}=travel.rooms.get('heart')
 wall.updateWorldMatrix(true,false)
 const ray=new Raycaster(new Vector3(),new Vector3(0,1,0),0,machinery.floor-crystal.y+1)
 const roof=coreLevel.ceiling-crystal.y
 for(let i=0;i<17;i++){
    for(const r of [.47,9.8,19,38.1,43,49,57,66,72,88]){
       ray.ray.origin.set(crystal.x+r*Math.sin(i*2.32),crystal.y,crystal.z+r*Math.cos(i*2.32))
       const hit=ray.intersectObject(wall,false)[0]
       assert.ok(hit?.distance>roof-6,'open sky at '+r+' m')
    }
 }
})

test('The shallow water by the stele reflects the live eye and excludes the underside of the lawn',async()=>{
 const {bank,mirror,waterY}=await import('../v3/内景/积水.js')
 const eye=new PerspectiveCamera(58,1.78,.18,340)
 const reflected=eye.clone()
 eye.filmOffset=1.23
 eye.updateProjectionMatrix()
 for(const [u,r] of [[0,77],[3.1,67],[-6,71],[-17,82]]){
    eye.position.set(...shrine(u,2.21,r))
    eye.lookAt(...shrine(0,1,58))
    eye.updateMatrixWorld()
    const guard=.82
    assert.ok(mirror(eye,reflected,waterY,guard))
    for(const x of [-2.1,0,1.97]){
       const sample=new Vector3(...shrine(x,waterY,62))
       const upright=sample.clone().project(eye),inverted=sample.clone().project(reflected)
       assert.ok(Math.abs(guard*upright.x-inverted.x)<1e-5&&Math.abs(guard*upright.y+inverted.y)<1e-5,
          'the reflection should extend beyond the edges, including on a shifted portrait lens')
       sample.y+=.05
       assert.ok(sample.clone().project(reflected).z>-1)
       sample.y-=.1
       assert.ok(sample.project(reflected).z< -1)
    }
 }
 const {flowers,ferns,tufts,nav}=travel.rooms.get('grove')
 const [x,,z]=shrine(0,0,62)
 assert.ok(bank(x,z)<.5)
 const [sx,,sz]=shrine(0,0,memorial.stop)
 assert.ok(bank(sx,sz)>1)
 const h=nav.probe(x/unitM,z/unitM,groundM/unitM,.015,.025)*unitM-groundM
 assert.ok(h<=waterY&&waterY-h<.038,'the reflection must meet the grass')
 for(const o of [flowers,ferns,tufts]){
    const a=o.instanceMatrix.array
    for(let i=0;i<o.count;i++)assert.ok(bank(a[16*i+12],a[16*i+14])>.95,'a plant grows through the water')
 }
})

test('Only planted feet leave ripples, and the low preset skips both reflected passes',async()=>{
 const {rain}=await import('../v3/内景/积水.js')
 const room=travel.rooms.get('grove'),cast=new Scene()
 const eye=new PerspectiveCamera(53,1.78,.18,340)
 eye.position.set(...shrine(0,2.71,68))
 eye.lookAt(...shrine(0,0,62))
 eye.updateMatrixWorld()
 const hero=eye.clone()
 hero.position.set(...world(eye.position.toArray()))
 hero.near/=unitM;hero.far/=unitM
 hero.updateProjectionMatrix();hero.updateMatrixWorld()
 const foot=(x,h)=>new Vector3(...world(shrine(x,h,62)))
 const env={uTime:{value:1},uHour:{value:0},uLSole:{value:foot(0,.01)},uRSole:{value:foot(.2,.13)},
    uWalker:{value:{w:1}},uCompanion:{value:{w:0}},uCompanionL:{value:foot(-1,.01)},uCompanionR:{value:foot(-1.25,.32)}}
 const frame={},submissions=[],prelinked=[]
 let material
 const gl={active:frame,getRenderTarget(){return this.active},setRenderTarget(t){this.active=t},
   compile(scene){prelinked.push(scene.children[0].material)},
   render(scene){
      if(scene===room.scene||scene===cast)submissions.push(scene)
      else material=scene.children[0].material
   },clear(){}}
 const draw=rain(gl,room,cast,{},env),high={mirrorScale:1,mirrorHz:30}
 const prints=()=>material.uniforms.wakes.value.filter(v=>v.w>0).length
 draw(eye,hero,{mirrorScale:0,mirrorHz:0})
 assert.equal(prelinked.length,1)
 assert.equal(prelinked[0],material)
 assert.equal(prints(),1)
 assert.equal(material.uniforms.amount.value,0)
 assert.equal(submissions.length,0)
 const visible=room.grass.visible
 env.uTime.value=1.27
 draw(eye,hero,high)
 assert.equal(prints(),1,'a resting foot keeps splashing')
 assert.ok(submissions.length===2&&submissions[0]===room.scene&&submissions[1]===cast)
 assert.equal(gl.active,frame)
 assert.equal(room.grass.visible,visible)
 env.uTime.value+=.01
 env.uRSole.value.copy(foot(.4,.01))
 draw(eye,hero,high)
 assert.equal(prints(),2)
 assert.equal(submissions.length,2,'the reflection was recomputed inside its refresh interval')
 env.uTime.value+=.7
 env.uRSole.value.copy(foot(6,.01))
 draw(eye,hero,high)
 assert.equal(prints(),2,'walking on the bank disturbs the pool')
 env.uCompanion.value.w=1
 env.uTime.value+=.18
 draw(eye,hero,high)
 assert.equal(prints(),3,'missing companion ripple')
 env.uTime.value+=.37
 env.uCompanionL.value.copy(foot(-1,.58))
 draw(eye,hero,high)
 env.uTime.value+=.29
 env.uCompanionL.value.copy(foot(-1,.01))
 draw(eye,hero,high)
 assert.equal(prints(),4,'a jump landed on the same footprint without a splash')
 const marks=material.uniforms.wakes.value
 assert.ok(marks[3].w>marks[2].w,'jump and step had identical wakes')
 for(const [a,b] of [[env.uLSole,env.uCompanionL],[env.uRSole,env.uCompanionR]]){
    const p=a.value;a.value=b.value;b.value=p
 }
 env.uTime.value+=.32
 draw(eye,hero,high,true)
 assert.equal(prints(),4,'switching the lead invented steps')
 env.uWalker.value.w=env.uCompanion.value.w=0
 env.uRSole.value.copy(foot(-1.25,.01))
 env.uTime.value+=.23
 draw(eye,hero,high,true)
 assert.equal(prints(),4,'passengers splashed from a flying seat')
 env.uTime.value=.1
 draw(eye,hero,high,true)
 assert.equal(prints(),0,'the next visit inherited water rings')
})

test('The shallow mirror clips both cameras to the same shoreline without changing the lens',async()=>{
 const {rain,mirror,waterY}=await import('../v3/内景/积水.js')
 const room=travel.rooms.get('grove'),cast=new Scene(),seen=[]
 const gl={getRenderTarget:()=>null,setRenderTarget(t){this.map=t},clear(){},compile(){},
    render(s,c){
       if(s===cast||s===room.scene)seen.push([c,this.map.scissorTest,this.map.scissor.clone(),this.map.viewport.clone()])
    }}
 const env={uTime:{value:2},uHour:{value:0}}
 const draw=rain(gl,room,cast,{},env)
 for(const aspect of [.58,1.82]){
    const eye=new PerspectiveCamera(56,aspect,.08,416)
    eye.position.set(...shrine(0,4,79))
    eye.lookAt(...shrine(0,0,62))
    eye.updateMatrixWorld()
    const hero=eye.clone()
    hero.position.set(...world(eye.position.toArray()))
    hero.near/=unitM;hero.far/=unitM;hero.updateProjectionMatrix();hero.updateMatrixWorld()
    const full=eye.clone()
    assert.ok(mirror(eye,full,waterY,.82))
    draw(eye,hero,{mirrorScale:1,mirrorHz:30})
    const [[hall,clipped,rect,viewport],[people]]=seen.splice(0)
    assert.equal(clipped,true)
    assert.ok(rect.z*rect.w<.57*viewport.z*viewport.w)
    assert.ok(hall.projectionMatrix.equals(full.projectionMatrix))
    for(const u of [-3,0,2])for(const z of [61,62,63]){
       const p=shrine(u,waterY+.06,z)
       assert.ok(hall.userData.windowClip.bounds.containsPoint(new Vector3(...p)))
       assert.ok(people.userData.windowClip.bounds.containsPoint(new Vector3(...world(p))))
    }
    env.uTime.value+=1
 }
})

test('The worn path stays open between flowering banks, with understory behind the trunk too',()=>{
 const {grass,flowers,ferns}=travel.rooms.get('grove')
 const {position:p,trail}=grass.geometry.attributes
 let lifted=0
 for(let i=0;i<p.count;i++){
   const r=Math.hypot(p.getX(i),p.getZ(i))
   if(trail.getX(i)<3)assert.ok(Math.abs(p.getY(i))<.075,'step on the guide route')
   if(p.getZ(i)>45&&r>72&&r<93&&p.getY(i)>.23)lifted++
 }
 assert.ok(lifted>80,'lawn is level with both sides of the path')
 const patch=(o,near)=>{
    let count=0
    for(let i=0;i<o.count;i++){
      const a=o.instanceMatrix.array
      if(near(a[16*i+12],a[16*i+14]))count++
    }
    return count
 }
 const back=(x,z)=>z< -53&&Math.hypot(x,z)<96
 assert.ok(patch(flowers,back)>90&&patch(ferns,back)>45,'abrupt end of growth behind tree')
 for(const a of [-2.86,-2.22,2.46,3.04]){
   assert.ok(patch(flowers,(x,z)=>Math.hypot(x-81*Math.sin(a),z-81*Math.cos(a))<13)>45,'bare clearing behind a root')
 }
 for(const s of [stations.forest+12,stations.end-30,stations.end-10]){
    const [u,,v]=stepAt(s)
    assert.ok(patch(flowers,(x,z)=>Math.hypot(x-u,z-v)<6)>30,'flowers vanish along the trail')
 }
})

test('Woodruff by the memorial has tight buds and spread blossoms in separate drifts',()=>{
 const field=travel.rooms.get('grove').flowers
 const p=new Vector3(...shrine(0,0,65)),at=new Vector3(),size=new Vector3()
 const m=field.matrix.clone()
 let broad=0,buds=0,n=0
 for(let i=0;i<field.count;i++){
    field.getMatrixAt(i,m)
    if(at.setFromMatrixPosition(m).distanceTo(p)>10)continue
    size.setFromMatrixScale(m)
    if(size.x<.81*size.y)buds++
    if(size.x>1.09*size.y)broad++
    n++
 }
 assert.ok(buds>n*.09&&broad>n*.08,[buds,broad,n].join('/'))
})

test('The butterflies rest on real flowers and keep their local flight when the grass is culled',async()=>{
 const {butterflies}=await import('../v3/内景/花间.js')
 const {flowers}=travel.rooms.get('grove')
 const {Matrix4}=await import('three')
 const {update,flock}=butterflies(flowers)
 const m=new Matrix4(),position=(i,t)=>{
    update(t)
    flock.getMatrixAt(i,m)
    return new Vector3().setFromMatrixPosition(m)
 }
 const anchors=[]
 for(let i=0;i<flowers.count;i++){
    flowers.getMatrixAt(i,m)
    anchors.push(new Vector3(.127,.995,0).applyMatrix4(m))
 }
 const original=flowers.count
 flowers.count=0
 try{
    for(let i=0;i<flock.count;i++){
       let p=position(i,0),top=-Infinity,rest=0
       for(let j=1;j<540;j++){
          const q=position(i,j/30)
          assert.ok(q.distanceTo(p)<.23&&q.y>.01,'jump in flight')
          if(q.distanceTo(p)<.0002&&anchors.some(f=>f.distanceTo(q)<.034))rest++
          top=Math.max(top,q.y);p=q
       }
       assert.ok(rest>14&&top>1.1)
       assert.ok(position(i,11).distanceTo(position(i,11))<1e-6)
    }
 }finally{flowers.count=original}
})

test('Ground cover batches keep every nearby tuft and discard far grass as the eye moves',async()=>{
 const {meadowWindow}=await import('../v3/内景/野花.js')
 const {assembleRoom}=await import('../v3/内景/筑室.js')
 const r=assembleRoom('grove')
 const visit=meadowWindow(r)
 const getBounds=o=>{
    const all=[]
    for(let i=0;i<o.count;i++)all.push([o.instanceMatrix.array[16*i+12],
      o.instanceMatrix.array[16*i+14],o.instanceColor.getY(i)])
    return all
 }
 const tufts=getBounds(r.tufts)
 let first
 for(const s of [stations.end,stations.forest,stations.door,stations.end]){
   const pos=new Vector3(...stepAt(s))
   visit(pos)
   const seen=getBounds(r.tufts),keys=new Set(seen.map(p=>p.join()))
   assert.ok(seen.length<tufts.length*.59,'still draws distant grass')
   for(const p of tufts)if(Math.hypot(pos.x-p[0],pos.z-p[1])<17)
      assert.ok(keys.has(p.join()),'lost close tuft or its original tint')
   if(!first)first=seen
   else if(s===stations.end)assert.deepEqual(seen,first,'changes on return')
   const version=r.tufts.instanceMatrix.version
   visit(pos)
   assert.equal(r.tufts.instanceMatrix.version,version,'no re-upload for the same cell')
 }
})

test('The flowering moss breaks up both sides of the niche and stops short of the relief',()=>{
 const {ivy}=travel.rooms.get('grove')
 const {position:p,color:c}=ivy.geometry.attributes
 const {angle,face}=memorial
 let l=0,r=0
 for(let i=0;i<p.count;i++){
   if(c.getX(i)<.75||c.getY(i)<.72||c.getZ(i)<.53||p.getY(i)<3||p.getY(i)>17)continue
   const u=p.getX(i)*Math.cos(angle)-p.getZ(i)*Math.sin(angle)
   const d=p.getX(i)*Math.sin(angle)+p.getZ(i)*Math.cos(angle)-face
   if(Math.abs(u)>11||Math.abs(d)>10)continue
   assert.ok(Math.abs(u)>1.91||p.getY(i)>10.63,'blossom covers lettering')
   if(u>0)r++
   else l++
 }
 assert.ok(Math.min(l,r)>90,'no flowers among the roots')
})

test('Cut flowers rest on the memorial ledge, with living blooms at the two sides of the path',()=>{
 const {ivy,tablet}=travel.rooms.get('grove')
 const {position:p,color:c}=ivy.geometry.attributes
 const {angle,face}=memorial
 const cs=Math.cos(angle),sn=Math.sin(angle)
 let left=0,right=0,bunch=0
 const down=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1)
 for(let i=0;i<p.count;i++){
    if(c.getX(i)<.75||p.getY(i)>1)continue
    const x=cs*p.getX(i)-sn*p.getZ(i),z=sn*p.getX(i)+cs*p.getZ(i)-face
    if(z<0||z>2.5||Math.abs(x)>3.35)continue
    if(Math.abs(x)<1){
       assert.ok(z<.28&&p.getY(i)>.524,'petals clipping through the front face')
       if(x>.26&&x<.72&&z<.196)bunch++
    }else if(x<0)left++
    else right++
 }
 assert.ok(bunch>100&&left>90&&right>90)
 for(const x of [-.29,.07,.49,.69]){
    down.ray.origin.set(...shrine(x,1,face+.115))
    const stone=down.intersectObject(tablet,false)[0]
    assert.ok(stone&&Math.abs(stone.point.y-.5455)<.002,'missing ledge under stems')
 }
})

test('Ivy follows both visible buttresses without hanging over the inscription',()=>{
 const {ivy,trunk,tablet}=travel.rooms.get('grove')
 const into=new Vector3(...shrine(0,0,-1)).normalize()
 const p=new Vector3(),ray=new Raycaster(p,into,0,41)
 for(const side of [-1,1]){
    let visible=0
    for(let i=0;i<24;i++){
       p.set(...shrine(side*(3.65+(i%6)*.88),4.3+Math.floor(i/6)*2.6,76))
       const leaf=ray.intersectObject(ivy,false)[0]
       if(!leaf)continue
       const wood=ray.intersectObject(trunk,false)[0]
       if(wood&&wood.distance>leaf.distance&&wood.distance<leaf.distance+1.86)visible++
    }
    assert.ok(visible>2,'ivy over bark on side '+side+' covers only '+visible+' samples')
 }
 for(const y of [2.4,5.2,9.3]){
   p.set(...shrine(0,y,74))
   assert.ok(ray.intersectObjects([ivy,tablet],false)[0]?.object===tablet,'vine covers the carving')
 }
})

test('Sprays break up the distant crown beyond the dome and fern stems grow from a single root',()=>{
 const {ferns,leaves}=travel.rooms.get('grove')
 const {position:p}=ferns.geometry.attributes
 const feet=[]
 for(let k=0;k<p.count;k++)if(p.getY(k)<.01)feet.push(Math.hypot(p.getX(k),p.getZ(k)))
 assert.ok(feet.length>=10&&Math.max(...feet)<.12,'the fronds emerge from disconnected points')
 const outer=leaves.spray.reduce((n,o)=>{
    const a=o.instanceMatrix.array
    for(let i=13;i<a.length;i+=16)if(a[i]>131)n++
    return n
 },0)
 assert.ok(outer>550,'beyond the dome only the coarse canopy shows')
})

test('An overhead limb never cancels the solid root enclosing a landing point',()=>{
 const {nav}=travel.rooms.get('grove')
 const [x,y,z]=world(shrine(-54,0,-44))
 const base=nav.probe(x,z,y,.115,.142)
 assert.ok(nav.inWood(x,base+.087,z),'the high fork hid the root from the ground survey')
 const top=nav.probe(x,z,y,.42,.02)
 assert.ok(Number.isFinite(top)&&top-base>.2&&!nav.inWood(x,top+.087,z),'the outer surface should carry the traveller')
})

test('The broad forks turn progressively instead of reversing across a narrow elbow',async()=>{
 const {limbs}=await import('../v3/内景/树身.js')
 for(const arm of limbs){
   const points=arm.map(q=>new Vector3(...q))
   const path=points.slice(1).map((v,i)=>v.clone().sub(points[i]).normalize())
   for(let i=1;i<path.length;i++){
      assert.ok(path[i-1].dot(path[i])>.693,'angular break in a canopy limb at '+points[i].toArray())
   }
 }
})

test('The giant limbs sweep in both directions and their tips disappear inside the crown',async()=>{
 const {limbs}=await import('../v3/内景/树身.js')
 const {leaves}=travel.rooms.get('grove')
 const turns=new Set()
 assert.ok(limbs?.length,'missing the shared upper branches')
 for(const arm of limbs){
   const a=arm[1],p=arm.at(-1)
   turns.add(Math.sign(p[0]*a[2]-p[2]*a[0]))
   // A ray rising to the tip must pass the lower fringe of a leaf mass.
   const ray=new Raycaster(new Vector3(...p),new Vector3(0,-1,0),.01,30)
   assert.ok(ray.intersectObject(leaves.shade,false).length,'bare tip at '+p)
 }
 assert.equal(turns.size,2,'all upper branches spiral the same way')
})

test('Overhead foliage has hanging leaf clusters underneath the near woodland as well as around it',()=>{
 const {leaves}=travel.rooms.get('grove')
 // Near branches share their silhouette detail with two instanced fans.
 const faces=leaves.shade.geometry.index.count/3+leaves.spray.reduce((n,m)=>n+m.geometry.index.count/3*m.count,0)
 assert.ok(faces<1100000,'the fine canopy should not require a second solid layer')
 let down=0,total=0
 for(const spray of leaves.spray){
    const m=spray.instanceMatrix.array
    for(let i=0;i<m.length;i+=16){
       if(m[i+13]<16||m[i+13]>53)continue
       const area=Math.hypot(m[i],m[i+1],m[i+2])*Math.hypot(m[i+4],m[i+5],m[i+6])
       const projected=Math.abs(m[i]*m[i+6]-m[i+2]*m[i+4])
       total+=area
       if(projected>.928*area)down+=projected
    }
 }
 assert.ok(total>0&&down/total>.102,'only the faceted undersides are visible from the path')
})

test('Overhanging boughs show broken sprays of leaves when viewed straight up',()=>{
 const {leaves}=travel.rooms.get('grove')
 // The edge of a nearly vertical spray disappears at this angle. Measure
 // projected area across the inner crown, excluding the distant treetops.
 let all=0,down=0
 for(const spray of leaves.spray){
   const m=spray.instanceMatrix.array
   for(let i=0;i<m.length;i+=16){
     if(m[i+13]<68||m[i+13]>110)continue
     const projected=Math.abs(m[i]*m[i+6]-m[i+2]*m[i+4])
     const area=Math.hypot(m[i],m[i+1],m[i+2])*Math.hypot(m[i+4],m[i+5],m[i+6])
     all+=area
     if(projected>.94*area)down+=projected
   }
 }
 assert.ok(down>all*.2,'looking up reveals only the rounded backs of leaves')
})

test('A parallel start on the bridge and in the treasury never calls for a sideways pivot',async()=>{
 const entry={room:'heart',spawn:[0,-24.41,0,1.25,1,.61]}
 for(const boy of [false,true])for(const stop of [doorway.destinations[0],entry]){
    const w=await travel.teleportTo(stop,boy,2.5),mate=travel.friend
    let offset=0,tip=0
    for(let i=0;i<54;i++){
       travel.step(1/60,{y:1,run:true})
       const heading=mate.heading-w.heading
       offset=Math.max(offset,Math.abs(Math.atan2(Math.sin(heading),Math.cos(heading))))
       tip=Math.max(tip,Math.abs(mate.actor.link.waist.rotation.z))
    }
    assert.ok(offset<.144,'facing across the path at takeoff '+offset)
    assert.ok(tip<.107,'excessive initial roll '+tip)
    assert.ok(mate.pace>5.4&&w.at.distanceTo(mate.at)<.28,'companion left behind')
 }
})

test('The south bridge follow lens clears each riser without bouncing or fighting a small turn',async()=>{
 const {southStairs}=await import('../v3/水系.js')
 for(const boy of [false,true]){
   const w=await travel.teleportTo(doorway.destinations[0],boy)
   let last,crossed=0
   for(let i=0;i<530&&w.at.z>14.8;i++){
      if(boy&&i===225)travel.orbit(.023,0)
      travel.step(1/60,{y:1,run:true})
      const view=travel.frame(1/60),d=Math.PI/180
      const az=view.az*d,b=view.el*d
      const eye=new Vector3(Math.sin(az)*Math.cos(b),Math.sin(b),Math.cos(az)*Math.cos(b))
        .multiplyScalar(view.distance).add(new Vector3(...view.focus))
      if(last!=null)assert.ok(Math.abs(view.el-last)<.55,'abrupt lift on bridge')
      last=view.el
      if(w.at.z>16.34||w.at.z<15.82)continue
      // Project both ankles towards the eye. A near nosing should not
      // hide the feet as the hikers run down the far side of the span.
      for(const actor of [w,travel.friend]){
        const {y,z}=actor.at
        for(const step of southStairs){
           const t=(step.z-step.d*.5-z)/(eye.z-z)
           if(t<=0||t>=1)continue
           crossed++
           assert.ok(y+.027+(eye.y-y-.027)*t>step.y,'riser obscures the lower leg at '+z)
        }
      }
   }
   assert.ok(crossed>30&&w.at.z<14.8,'did not cross bridge')
 }
})

test('The same two children arrive on the bridge and cross the sill without a pop',async()=>{
 for(const boy of [false,true]){
   const w=await travel.teleportTo(doorway.destinations[0],boy)
   const companion=travel.friend
   assert.ok(companion&&companion.boy!==w.boy,'missing companion on the south bridge')
   let crossings=0
   for(const dir of [178.83,-1.17]){
     const stop=()=>dir>0?w.at.z<14.5:w.at.z>17.88
     for(let n=0;!stop()&&n<610;n++){
       const at=companion.at.clone(),prev=w.nav.room
       travel.step(1/60,{heading:Math.PI*dir/180,amount:1,run:true})
       if(w.nav.room!==prev)crossings++
       assert.ok(!companion.leap&&travel.friend===companion&&companion.nav===w.nav,'broken continuity at '+w.at.toArray())
       // On the old stepped bridge the ground probe moves up one riser,
       // while the gait compensates at the hip. The sill itself is level.
       assert.ok(Math.hypot(at.x-companion.at.x,at.z-companion.at.z)<.012,'companion jumped forward')
       assert.ok(Math.abs(at.y-companion.at.y)<(prev!==w.nav.room ? .012 : .034),'unexpected rise')
     }
     assert.ok(stop(),'the second character blocked the route')
   }
   assert.equal(crossings,2)
   await travel.teleportTo(doorway.destinations[1],boy)
   assert.ok(travel.friend&&travel.friend.nav.room==='heart'&&travel.friend.boy!==boy)
 }
})

test('Slow rooms renew the watchdog only for completed stages, with a hard limit',async t=>{
 const {interiors}=await import('../v3/内景/筑室.js')
 const {transport}=await import('../v3/内景/转运.js')
 const [packet]=transport(travel.rooms.get('heart'))
 const cache=interiors(),jobs=new Map()
 let worker,closed=0,seq=0,now=0
 const saved=[globalThis.Worker,globalThis.WORKSHOP]
 try{
    globalThis.WORKSHOP=''
    let request
    globalThis.Worker=class {
       postMessage(data){request=data;worker=this}
       terminate(){closed++}
    }
    t.mock.method(performance,'now',()=>now)
    t.mock.method(globalThis,'setTimeout',(fn,delay)=>{
       jobs.set(++seq,{fn,due:now+delay})
       return seq
    })
    t.mock.method(globalThis,'clearTimeout',id=>jobs.delete(id))
    const work=cache.prepare('heart')
    assert.equal(request.checkpoints,true)
    assert.equal(cache.prepare('heart'),work)
    function due(){
       assert.equal(jobs.size,1)
       return jobs.values().next().value.due
    }
    function report(at,roomStep){
       now=at
       worker.onmessage({data:{roomStep}})
       assert.equal(closed,0)
       return due()
    }
    assert.equal(due(),16000)
    assert.equal(report(600,2),16000)
    assert.equal(report(900,1),16900)
    assert.equal(report(1100,1),16900)
    // A map preview can use committed progress. A door, a short
    // opening and a return visit still need the actual packet.
    let wide=false,short=false
    const first=cache.prepare('heart',8.66).then(()=>{wide=true})
    const other=cache.prepare('heart',3).then(()=>{short=true})
    await Promise.resolve()
    assert.ok(!wide&&!short&&!cache.ready('heart'))
    assert.equal(report(3200,2),19200)
    await new Promise(done=>setImmediate(done))
    assert.ok(wide&&!short&&!cache.ready('heart'))
    assert.equal(cache.prepare('heart'),work)
    await first
    // The first two stages can be quick. A complete gallery renews
    // the deadline while the other floors are still being built.
    assert.equal(report(12000,4),19200)
    assert.equal(report(12700,3),28700)
    assert.equal(report(20200,3),28700)
    assert.equal(report(24700,4),32000)
    assert.equal(report(28100,5),32000)
    now=29500
    worker.onmessage({data:packet})
    const room=await work
    await other
    assert.ok(short&&cache.ready('heart'))
    assert.equal(closed,1)
    assert.equal(jobs.size,0)
    assert.equal(room.source.roots.geometry.attributes.position.array,
       packet.root.attributes.find(([k])=>k==='position')[1])
    worker.onmessage({data:{roomStep:3}})
    assert.equal(jobs.size,0)
 }finally{
    for(const [i,k] of ['Worker','WORKSHOP'].entries()){
       if(saved[i]===undefined)delete globalThis[k]
       else globalThis[k]=saved[i]
    }
 }
})

test('A queued room reply wins over a watchdog delayed by the first exterior shader compile',async t=>{
 const {interiors}=await import('../v3/内景/筑室.js')
 const {transport}=await import('../v3/内景/转运.js')
 const [packet]=transport(travel.rooms.get('heart'))
 const jobs=[],cache=interiors()
 let worker,closed=0
 const saved=[globalThis.Worker,globalThis.WORKSHOP]
 try{
    globalThis.WORKSHOP=''
    globalThis.Worker=class {
       postMessage(){worker=this}
       terminate(){closed++}
    }
    t.mock.method(globalThis,'setTimeout',fn=>{jobs.push(fn);return jobs.length})
    const work=cache.prepare('heart')
    // The timeout task and the message can both be ready when WebGL
    // returns. Deliver the timeout first as in a busy browser tab.
    jobs.shift()()
    assert.equal(closed,0,'discarded the built room and repeated the work synchronously')
    worker.onmessage({data:packet})
    const room=await work
    assert.equal(closed,1)
    assert.equal(room.nav.room,'heart')
    assert.equal(room.source.roots.geometry.attributes.position.array,
       packet.root.attributes.find(([k])=>k==='position')[1])
    for(const job of jobs)job()
    assert.equal(closed,1)
 }finally{
    for(const [i,k] of ['Worker','WORKSHOP'].entries()){
       if(saved[i]===undefined)delete globalThis[k]
       else globalThis[k]=saved[i]
    }
 }
})

test('Every new album view is reachable with the playable cast and the live camera',async()=>{
 const {tour,arrive}=await import('./v3-walk.mjs')
 assert.equal(tour.length,32)
 assert.equal(new Set(tour.map(p=>p.title)).size,tour.length)
 assert.deepEqual(tour.slice(12,16).map(p=>p.entry.room),['grove','grove','grove','heart'])
 const newPlates=tour.slice(16)
 assert.equal(newPlates.filter(p=>p.entry.room==='grove').length,4)
 assert.equal(newPlates.filter(p=>p.entry.room==='heart').length,7)
 assert.ok(newPlates.some(p=>p.bench)&&newPlates.some(p=>p.run))
 for(const plate of tour){
   if(plate.entry.layer==='dock')continue // Covered by the dock fixture.
   const frame=await arrive({plate,width:2560,height:1440},{scene:{travel},render:(i,w,frame)=>frame})
   const w=frame.traveller
   assert.ok(w&&w===travel.hero&&frame.live,plate.title)
   assert.equal(w.nav.room,plate.entry.room)
   assert.equal(w.boy,!!plate.boy)
   if(plate.bench)assert.ok(w.rest?.t>2&&travel.friend.rest?.t>2)
   if(plate.run)assert.ok(w.speed>2.3&&travel.friend.speed>2.3)
   assert.ok(!w.leap&&!w.inWater,'lost footing in '+plate.title)
   assert.ok([frame.az,frame.el,frame.span,frame.distance,...frame.focus].every(Number.isFinite))
   assert.ok(travel.friend&&travel.friend.boy!==travel.hero.boy)
 }
})

test('The entire south sill and its first dry flags stand clear of the old moat',()=>{
 const water=city.children.find(o=>o.userData.surface==='tarn')
 const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,1)
 for(const x of [-3.96,-1.85,-.58,0,.58,1.85,3.96])for(let i=-18;i<17;i++){
   const [a,y,b]=world(portal(x,0,i*.12))
   const floor=open.probe(a,b,y,.085,.1)
   assert.ok(Number.isFinite(floor)&&floor>=y-.012,'missing stone at '+[x,i])
   assert.equal(reservoir(a,b)?.id,undefined,'moat at '+[x,i])
   assert.notEqual(waterLevelAt(a,y,b),level)
   ray.ray.origin.set(a,y+.53,b)
   assert.equal(ray.intersectObject(water).length,0,'projected water still spans the gate')
 }
 for(const x of [-6.16,-7.81])assert.equal(reservoir(x,16.54)?.id,1,'lost canal beside the bridge')
})

test('A bridge map arrival waits for the view through the door and can be cancelled mid-link',async()=>{
 const rooms=travel.rooms
 assert.equal(rooms.primeGrove,undefined)
 const from=await travel.teleportTo(doorway.toMeadow,false)
 let started=0
 rooms.primeGrove=async active=>{
    started++
    assert.equal(travel.hero,from)
    assert.ok(rooms.ready('grove')&&active())
    if(started===1){
       await travel.teleportTo(doorway.toMeadow,true)
       assert.ok(!active())
    }
 }
 try{
    assert.ok((await travel.teleportTo(doorway.destinations[0],false))===null)
    assert.ok(travel.hero.boy)
    assert.equal(started,1)
 }finally{delete rooms.primeGrove}
})

test('The sun changes direction over the length of the first bay at running speed',async()=>{
 const {hallLight}=await import('../v3/内景/门景.js')
 for(const sign of [-1,1]){
    let prev=sign<0?1:0
    for(let j=0;j<=100;j++){
       const d=sign>0?-2+j*.107:8.7-j*.107
       const at=new Vector3(...world(portal(0,0,d)))
       const f=hallLight(at)
       assert.ok((f-prev)*sign>=0&&Math.abs(prev-f)<.021,'sun rushed across the floor at '+d)
       if(Math.abs(d)<.1)assert.ok(f>0&&f<.15,'keep the sun at the entrance')
       prev=f
    }
    assert.equal(prev,sign>0?1:0)
 }
})

test('Crossing either threshold sweeps the shared shadow continuously across the paving',async()=>{
 const {doorwayLight}=await import('../v3/内景/天光.js')
 const {passage}=await import('../v3/内景/门景.js')
 const project=ray=>ray.clone().divideScalar(ray.y)
 for(const dark of [false,true])for(const y of [.39,1.18]){
    const outdoor=new Vector3(1,y,.52).normalize()
    const indoors=doorwayLight(outdoor.clone(),dark,1)
    let prior=project(outdoor)
    for(let i=0;i<=160;i++){
       const d=(i-80)*.025
       const at=dark?new Vector3(0,1.25,-20.92+d*.54):new Vector3(...world(portal(0,0,d)))
       const f=passage({at,nav:{room:dark?'heart':d>0?'grove':null}})
       const light=doorwayLight(outdoor.clone(),dark,f)
       const tip=project(light)
       assert.ok(Math.abs(light.length()-1)<1e-7&&light.y>.19)
       assert.ok(tip.distanceTo(prior)<.085,'projected feet changed sides in one step')
       assert.ok(tip.distanceTo(project(outdoor).lerp(project(indoors),f))<1e-6)
       prior=tip
    }
    assert.ok(prior.distanceTo(project(indoors))<.00001)
 }
})

test('The two cameras fade by the same amount in both directions across the south door',async()=>{
 const {passage}=await import('../v3/内景/门景.js')
 const at=(d,u=0,h=0,room)=>passage({at:new Vector3(...world(portal(u,h,d))),nav:{room}})
 let last=0
 for(let i=-60;i<=60;i++){
    const d=.05*i,fromBridge=at(d,0,0,d>.78?'grove':undefined),fromForest=at(d,0,0,d>-.41?'grove':undefined)
    assert.equal(fromForest,fromBridge)
    assert.ok(fromBridge>=last&&fromBridge-last<.032,'abrupt change in the opening')
    last=fromBridge
 }
 assert.equal(last,1)
 assert.equal(at(0,0,0,'heart'),1)
 assert.equal(at(.53,4.9),0)
 assert.equal(at(.61,0,18),0)
 assert.equal(passage(null),0)
})

const windows=[[320,844],[390,844],[768,1024],[1024,768],[1920,1080]]
for(const [width,height] of windows)test(`Interior arrival keeps the party and black stone in view at ${width}x${height}`,async()=>{
 const D=Math.PI/180
 const screen=p=>{
   const view=travel.frame(1/60,48,false,true),focus=new Vector3(...view.focus)
   const {distance:r,el,az}=view,a=az*D,b=el*D
   const h=view.span*framing(view,width,height)*Math.max(1,height/width)
   const cam=new PerspectiveCamera(2*Math.atan(h/(2*r))/D,width/height,.01,200)
   cam.position.set(Math.sin(a)*Math.cos(b),Math.sin(b),Math.cos(a)*Math.cos(b)).multiplyScalar(r).add(focus)
   cam.lookAt(focus);cam.updateMatrixWorld()
   partyLens(cam,view,h*width/height,travel.friend)
   cam.updateProjectionMatrix()
   return p.clone().project(cam)
 }
 const [gate,heart]=doorway.destinations
 await travel.teleportTo(gate,false)
 const friend=screen(travel.friend.at)
 assert.ok(Math.abs(friend.x)<.89,'second child clipped at '+friend.x)
 const back=arrival(doorway.toMeadow,width,height)
 assert.equal(arrival(doorway.toMeadow,1920,1080),doorway.toMeadow)
 await travel.teleportTo(back,true)
 for(let i=0;i<36;i++)travel.step(1/30)
 assert.ok(Math.abs(screen(travel.hero.at).x)<.78,'visitor cropped on return')
 assert.ok(Math.abs(screen(travel.friend.at).x)<.89,'companion cropped on return')
 assert.ok(Math.abs(screen(new Vector3(...world(shrine(0,5,memorial.face)))).x)<.58,'memorial cropped on return')
 for(const stop of [heart,doorway.toBridge]){
   assert.equal(arrival(stop,1920,1080),stop)
   const w=await travel.teleportTo(arrival(stop,width,height),false)
   const {x,z,width:size,angle}=sanctum.console
   if(stop===heart&&width/height<.6){
      const gem=screen(new Vector3(0,groundM/10+crystal.y/10,0))
      const stone=screen(new Vector3(x/10,w.at.y+.23,z/10))
      const mate=screen(travel.friend.at)
      assert.ok(Math.abs(gem.x)<.4&&gem.x>mate.x&&gem.y>0,'jewel off to the side at '+gem.x)
      assert.ok(stone.x>.04&&stone.x<.76&&mate.x>-.8,'party or inscription cropped')
   }
   for(let t=0;t<1750&&doorway.actionAt(w)!=='console';t++)travel.step(1/30,{y:1})
   assert.equal(doorway.actionAt(w),'console')
   for(let i=0;i<16;i++)travel.step(1/30)
   for(const side of [-1,1]){
     const u=size*.5*side
     const edge=screen(new Vector3((x+Math.cos(angle)*u)/10,w.at.y+.23,(z-Math.sin(angle)*u)/10))
     assert.ok(Math.abs(edge.x)<.99,'side of black stone is outside frame '+edge.x+' from '+stop.spawn)
   }
   assert.ok(screen(new Vector3(0,groundM/10+crystal.y/10,0)).x>-.94,'crystal left the frame')
 }
})

test('An idle visitor leaves room in the follow lens for a keeper off one shoulder',async()=>{
 await travel.rooms.prepare('grove')
 const {guide}=travel.rooms.get('grove')
 const [x,,z]=world(guide.bones.root.position.toArray())
 const w=await travel.teleportTo({room:'grove',spawn:[x-.338,z-.243,0,32.06,5,.456]},false,0)
 let prior=travel.frame(1/60,48,false,true).focus
 const start=prior[0]
 for(let j=0;j<168;j++){
    travel.step(1/60)
    const v=travel.frame()
    assert.ok(Math.abs(v.focus[0]-prior[0])<.006,'sudden shift toward keeper')
    prior=v.focus
 }
 assert.ok(prior[0]>start+.057&&prior[0]<x-.171,'both figures should share the shot')
 const face=travel.facing
 travel.orbit(.71,.06)
 for(let j=0;j<51;j++){travel.step(1/60);travel.frame()}
 assert.ok(Math.abs(travel.facing-face-.71)<.027,'manual orbit overrides the framing')
 travel.exit()
 for(let j=0;j<15;j++)guide.update(null,1/60)
})

test('A greeting is lifted on the side of the keeper and remains a single planted gesture',async()=>{
 const {walker}=await import('../v2/旅人/步法.js')
 const source=chart('grove')
 const p=new Vector3(...world(portal(0,0,29)))
 for(const boy of [false,true])for(const s of [1,-1]){
    const nav=Object.create(source)
    Object.defineProperty(nav,'keeper',{value:new Vector3(p.x+ .246*s,p.y,p.z+.291).multiplyScalar(unitM)})
    nav.keeperOffer=boy
    const w=walker(nav,await wardrobe.load(boy),p.clone(),0,0)
    const n=w.actor.link,arm=t=>n['hand'+t].getWorldPosition(new Vector3())
    let lifted=0,across=0,body=0
    for(let i=0;i<224;i++){
       w.step({heading:0,amount:0},1/60)
       w.pose()
       if(!w.wave||w.settle<.5)continue
       const near=arm(s),away=arm(-s)
       if(near.y>away.y+.3&&near.x*s>.21)lifted++
       if(away.y>near.y+.15)across++
       body=Math.max(body,s*(n.waist.rotation.y+n.hips.rotation.y))
       assert.ok(w.at.distanceTo(p)<.01)
    }
    assert.ok(lifted>50&&across===0&&body>.38,JSON.stringify({boy,s,lifted,across,body}))
 }
})

test('The raised elbow sags below the line of the forearm and the knuckles roll up after the wrist',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 for(const fps of [30,60,120]){
    const {bones:b,update}=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
    for(let i=0;i<1.7*fps;i++)update(null,1/fps)
    const visitor={at:new Vector3()}
    const sample=name=>b.root.worldToLocal(b[name].getWorldPosition(new Vector3()))
    let curved=0,open=0,high=0,mid=0
    for(let i=0;i<fps*4.9;i++){
       visitor.at.set(b.root.position.x/unitM,groundM/unitM,b.root.position.z/unitM-.38)
       update(visitor,1/fps)
       const shoulder=sample('sleeve1_0'),elbow=sample('sleeve1_3')
       const wrist=sample('hand1'),knuckle=sample('digit1_1')
       const arm=wrist.clone().sub(shoulder),toElbow=elbow.clone().sub(shoulder)
       const fall=shoulder.y+arm.y*arm.dot(toElbow)/arm.lengthSq()-elbow.y
       if(wrist.z>1.26&&fall>.184&&elbow.x>wrist.x)curved++
       if(wrist.z>1.26&&knuckle.y>wrist.y+.041)open++
       if(!mid&&wrist.z>1.26)mid=i
       if(!high&&knuckle.y>wrist.y+.041)high=i
    }
    assert.ok(curved/fps>.84,'long arm reads as a stiff rod at '+fps+' Hz, seconds bent '+curved/fps)
    assert.ok(open/fps>.38&&high>mid,'no delayed upward roll of the hand '+[open/fps,mid,high])
 }
})

test('The keeper offers an open silhouette, then lowers the palm around a close visitor',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
 const b=g.bones,dt=1/60
 for(let i=0;i<102;i++)g.update(null,dt)
 const visitor={at:new Vector3(...world(b.root.position.toArray()))}
 const samples=[]
 for(let i=0;i<310;i++){
    visitor.at.set(b.root.position.x/unitM,groundM/unitM,b.root.position.z/unitM-(i<173?.38:.123))
    g.update(visitor,dt)
    const hand=b.root.worldToLocal(b.hand1.getWorldPosition(new Vector3()))
    const tip=b.root.worldToLocal(b.digit1_1.getWorldPosition(new Vector3()))
    samples.push({hand,tip})
 }
 const wide=samples.slice(112,173).filter(({hand,tip})=>hand.z>1.33&&hand.x>.72&&tip.x>.599)
 assert.ok(wide.length>30,'wrist turns inward against the chest '+JSON.stringify(samples[149]))
 assert.ok(samples.slice(256).every(({hand})=>hand.z<.63),'the arm cuts into a passing visitor')
})

test('A stationary pair answers a moving keeper once with different gestures and can walk away mid-wave',async()=>{
 const travel=routesIn(city,wardrobe)
 await travel.rooms.prepare('grove')
 const {guide}=travel.rooms.get('grove')
 for(const boy of [true,false]){
    for(let frame=0;frame<145;frame++)guide.update(null,1/60)
    assert.ok(guide.speed>.8,'arrive while the keeper is walking')
    const [x,,z]=world(guide.bones.root.position.toArray())
    const w=await travel.teleportTo({room:'grove',spawn:[x,z-.35,0,32.06,7,.456]},boy,0)
    const pair=[w,travel.friend]
    const waved=new Set(),nodded=new Set()
    let firstWave=0,firstNod=0,turn=0,engaged=0
    for(let j=0;j<210;j++){
       if(j===95)travel.change(pair[1].actor)
       travel.step(1/60)
       for(const q of pair){
          if(q.wave&&q.settle>.67){waved.add(q.boy);firstWave||=q.clock}
          if(q.keeperNod>.63){nodded.add(q.boy);firstNod||=q.clock}
          turn=Math.max(turn,Math.abs(q.keeperTurn||0))
          engaged=Math.max(engaged,q.recognition||0)
          assert.ok(q.actor.look.toArray().every(Number.isFinite))
       }
    }
    assert.ok(engaged>.7,'the visitors never acquired the keeper')
    assert.equal(waved.size,1,'one visitor should wave')
    assert.equal(nodded.size,1,'the second visitor should nod')
    assert.ok(!nodded.has([...waved][0])&&firstNod>firstWave+.21&&turn>.04)
    const next=pair.find(p=>waved.has(p.boy))
    for(let j=0;j<87;j++)travel.step(1/60,{heading:Math.PI,amount:1,run:true})
    assert.ok(next.settle<.02&&next.speed>1,'the greeting must yield to walking')
    for(let i=0;i<220&&w.nav.keeperOffer!=null;i++)travel.step(1/60,{heading:Math.PI,amount:1,run:true})
    assert.equal(w.nav.keeperOffer,null,'leave the patrol before starting a fresh encounter')
 }
})

test('Both visitors look up at the keeper from the real paving and follow its current position',async()=>{
 const {guide,nav}=travel.rooms.get('grove')
 const [x,,z]=world(guide.bones.root.position.toArray())
 const w=await travel.teleportTo({room:'grove',spawn:[x,z-.31,0,32.06,7,.46]},false)
 for(let i=0;i<128;i++)travel.step(1/60)
 assert.ok(guide.speed<.06)
 assert.ok(w.up>.224&&travel.friend.up>.18,'a stone path cannot be more interesting than the gardener '+[w.up,travel.friend.up])
 assert.equal(nav.keeper,guide.bones.root.position)
})
test('A pair pauses under the suspended machinery without moving their feet',async()=>{
 const w=await travel.teleportTo({room:'heart',spawn:[0,-1.13,0,-5.6,8,.54]},false)
 const a=w.at.clone(),b=travel.friend.at.clone()
 for(let i=0;i<126;i++)travel.step(1/60)
 assert.ok(w.up>.256&&travel.friend.up>.24,'no response to the hovering weights')
 assert.ok(w.at.distanceTo(a)<.003&&travel.friend.at.distanceTo(b)<.024)
})

test('A pink butterfly settles on the old shoulder and lifts when either traveller comes close',async()=>{
 const {butterflies}=await import('../v3/内景/花间.js')
 const {Matrix4}=await import('three')
 await travel.rooms.prepare('grove')
 const room=travel.rooms.get('grove')
 assert.ok(room.roost)
 const spot=new Vector3(...room.roost)
 const local=room.sleepers[1].bones.trunk.worldToLocal(spot.clone())
 assert.ok(local.y>.83&&local.y<1.28&&Math.abs(local.x)>.3&&Math.abs(local.x)<.8)
 const {flock,update}=butterflies(room.flowers,room.roost)
 const m=new Matrix4()
 const flight=(t,w)=>{
   update(t,w)
   flock.getMatrixAt(0,m)
   return new Vector3().setFromMatrixPosition(m)
 }
 const human=spot.clone().multiplyScalar(.1)
 human.y=32.06
 let q=flight(0)
 assert.ok(q.distanceTo(spot)<.084)
 for(let j=1;j<=120;j++){
    const next=flight(j/60)
    assert.ok(q.distanceTo(next)<.148,'butterfly skipped ahead')
    q=next
 }
 for(const w of [{at:human},{at:new Vector3(),companion:human}])
   assert.ok(flight(0,w).distanceTo(spot)>.45)
})

test('The yellow bird follows a moving palm, greets once and draws the cub’s gaze',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const {treetop}=await import('../v3/内景/树梢.js')
 const {nav,guide:source}=travel.rooms.get('grove')
 for(const fps of [30,60,120]){
    const scene=new Scene(),guide=gardener(scene,{probe:()=>groundM/unitM},source)
    const {bones:b,bird}=guide,dt=1/fps
    const {draw,cub}=treetop({scene,guide,nav})
    const guest={nav:{room:'grove'},at:new Vector3(...world(b.root.position.toArray())).add(new Vector3(-.1,0,-.435))}
    const states=[],normal=new Vector3(),toe=new Vector3(),palm=new Vector3()
    const rest=b.perch.position.clone(),before=rest.clone()
    let land=0,turn=0,beat=0,front=0,open=0
    const tip=[new Vector3(),new Vector3()],tail=new Vector3()
    const pads=[new Vector3(),new Vector3()],lastPad=[null,null],steps=[]
    let raised=-1,fanLow=0,fanHigh=0,grip=1,stretch=1,dip=1,settle=0
    let span=0,folded=0,reply=0,called=false
    for(let i=0;i<fps*10;i++){
       guide.update(guest,dt)
       draw(b.root.position,{dt},guest)
       assert.ok(guide.duty.claws.distanceTo(b.perch.getWorldPosition(toe))<1e-5)
       assert.ok(guide.duty.paws.distanceTo(cub.root.position)<1e-5)
       if(bird.state!==states.at(-1))states.push(bird.state)
       assert.ok(before.distanceTo(b.perch.position)<4.5*dt,'sudden change of perch')
       if(bird.state==='back'){
          const velocity=toe.subVectors(b.perch.position,before)
          velocity.y=0
          if(velocity.length()>.72*dt){
             const heading=normal.set(0,0,1).applyQuaternion(b.perch.quaternion)
             assert.ok(velocity.normalize().dot(heading)>.75,'bird turned away before alighting at '+fps+' fps, frame '+i)
          }
       }
       before.copy(b.perch.position)
       if(i===fps)front=cub.root.quaternion.clone()
       for(let j=0;j<2;j++){
          const side=j?1:-1
          b['primaries'+side].localToWorld(tip[j].set(.004*side,-.016,-.113))
       }
       const spread=tip[0].distanceTo(tip[1])
       if(bird.reply>.8){
          assert.ok(bird.state==='rest'&&states.includes('back'))
          if(bird.voice>.2)called=true
          // Both animals must face across the shoulders, even as the
          // gardener turns. Compare the two gaze vectors in world space.
          const bill=b.birdhead.getWorldDirection(toe)
          const face=cub.rig.children[0].children[0]
          const gaze=normal.set(0,0,1).transformDirection(face.matrixWorld).applyQuaternion(cub.root.quaternion)
          if(bill.dot(gaze)<-.7)reply+=dt
       }
       if(bird.state==='out'||bird.state==='back'){
          if(bird.open>.76&&bird.beat>.62)beat++
          const flex=b.pin10.rotation.y-b.pin18.rotation.y
          fanLow=Math.min(fanLow,flex)
          fanHigh=Math.max(fanHigh,flex)
          stretch=Math.max(stretch,b.toes1.scale.x)
          // A bank rolls the back over one tucked leg. Test the upper
          // end of each tarsus against the descending mantle in body space.
          for(const s of [-1,1]){
             const end=b.finch.worldToLocal(b['footlet'+s].localToWorld(toe.set(0,.075,.007)))
             if(end.z<-.027)assert.ok(end.y<.054+.52*(end.z+.027),'leg broke through the back in flight')
          }
          open=Math.max(open,bird.open)
          span=Math.max(span,spread)
       }
       if(bird.state==='hand'){
          if(!land)assert.ok(bird.open>.34,'the flight feathers folded before the feet landed')
          if(land<.16)dip=Math.min(dip,b.finch.position.y)
          if(land>.16&&land<.36)settle=Math.max(settle,b.finch.position.y)
          grip=Math.min(grip,b.toes1.scale.x)
          let lifted=-1
          for(const [j,side] of [-1,1].entries()){
             const joint=b['footlet'+side],pos=pads[j]
             const patch=b['toes'+side].localToWorld(toe.set(0,0,.008))
             assert.ok(guide.duty.toes[j].distanceTo(patch)<1e-5,'shadow lagged behind the turning foot')
             // The hand itself moves. A loaded foot must be still in
             // its coordinates throughout the turn before takeoff.
             b.hand1.worldToLocal(joint.getWorldPosition(pos))
             if(joint.position.y>1e-5){
                assert.equal(lifted,-1)
                lifted=j
                lastPad[j]=null
             }else{
                if(lastPad[j])assert.ok(lastPad[j].distanceTo(pos)<.0002,'a planted foot slid on the palm')
                lastPad[j]??=pos.clone()
             }
          }
          if(lifted!==-1&&raised!==lifted)steps.push(lifted)
          raised=lifted
          for(const s of [-1,1]){
             b.fanTail.localToWorld(tail.set(s*.0234,-.019,-.114))
             assert.ok(b.perch.worldToLocal(tail).y>0,'the braking fan cut through the palm')
          }
          if(bird.open<.05)folded=Math.max(folded,spread)
          b.perch.getWorldPosition(toe)
          b.hand1.localToWorld(palm.set(.006,-.16,.082))
          assert.ok(toe.distanceTo(palm)<1e-5,'feet should travel with the wrist')
          normal.set(0,0,1).transformDirection(b.hand1.matrixWorld)
          assert.ok(normal.y>.95,'palm should be up')
          turn=Math.max(turn,cub.root.quaternion.angleTo(front))
          land+=dt
       }
    }
    assert.deepEqual(states,['rest','gather','out','hand','back','rest'])
    assert.deepEqual(steps,[1,0,1,0])
    assert.ok(dip+.01<settle&&stretch>1.11&&grip<.83,'reach, land and yield before balancing')
    assert.ok(fanLow<-.18&&fanHigh>.18,'the leading quills must flex both ways relative to the inner row')
    assert.ok(land>1.47&&land<1.61&&open>.95&&beat>1)
    assert.ok(span>.4&&folded>0&&folded<.12,'wings must spread in flight and fold against the back on landing')
    assert.ok(called&&reply>.28,'the cub and finch should meet each other’s gaze on the shoulder')
    assert.ok(turn>.31,'the cub watches the flight')
    assert.ok(b.perch.position.distanceTo(rest)<1e-4&&bird.open<.01)
 }
})

test('Backing away from the keeper starts the flight without leaving the garden, with positional calls',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const {listen}=await import('../v2/旅人/耳畔.js')
 const g=gardener(new Scene(),{probe:()=>groundM/unitM},travel.rooms.get('grove').guide)
 const start=new Vector3(...world(g.bones.root.position.toArray()))
 const w={nav:{room:'grove'},at:start.clone(),running:0,clock:0,touch:0,speed:0,heading:0}
 let calls=0,flaps=0,was=null
 for(let i=0;i<720;i++){
    w.clock=i/60
    w.at.z=start.z-(i<360?.186:.384)
    g.update(w,1/60)
    if(i<360)assert.equal(g.bird.state,'rest')
    const a=listen(w,0,g).finch,b=listen(w,Math.PI,g).finch
    assert.ok(a.gain>0&&a.gain<=1&&Math.abs(a.pan+b.pan)<1e-6)
    if(a.down&&!was?.down)flaps++
    if(a.call&&!was?.call&&g.bird.state==='hand')calls++
    was=a
 }
 assert.ok(flaps>=8&&calls===2)
 w.nav.room='heart'
 assert.equal(listen(w,0,g).finch,null)
})

test('Startling the finch at takeoff or landing gives it room to turn, and fly-bys never summon it',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const source=travel.rooms.get('grove').guide
 for(const fps of [30,60,120]){
    for(const cut of [1.41,1.61,1.87,2.43,3.57,Infinity]){
       const g=gardener(new Scene(),{probe:()=>groundM/unitM},source)
       const {perch,root}=g.bones,dt=1/fps,aloft=cut===Infinity
       const at=new Vector3(...world(root.position.toArray()))
       const guest={nav:{room:'grove'},at:at.clone().add(new Vector3(-.1,0,-.435))}
       const rest=perch.position.clone(),last=rest.clone(),before=perch.quaternion.clone()
       let returning=false
       for(let i=0;i<fps*5.8;i++){
          const close=cut===2.43&&i/fps>=cut
          if(close)guest.at.copy(at).z-=.194
          g.update(i/fps<cut||close?guest:null,dt,null,aloft)
          if(aloft)assert.equal(g.bird.state,'rest')
          if(g.bird.state==='back')returning=true
          if(i>1)assert.ok(before.angleTo(perch.quaternion)<11.2*dt,'bird spun in place')
          assert.ok(last.distanceTo(perch.position)<5.38*dt,'jump in return flight')
          last.copy(perch.position)
          before.copy(perch.quaternion)
       }
       assert.equal(returning,!aloft&&cut>1.55)
       assert.equal(g.bird.state,'rest')
       assert.ok(perch.position.distanceTo(rest)<.001)
    }
 }
})

test('A fox squirrel descends the real buttress, visits the clearing and runs back. The cub follows the living shoulder',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const {treetop,foxTrail}=await import('../v3/内景/树梢.js')
 const {nav,guide:source}=travel.rooms.get('grove')
 const scene=new Scene(),guide=gardener(scene,{probe:()=>groundM/unitM},source)
 const path=foxTrail(nav)
 const start=path.getPointAt(.01),end=path.getPointAt(.993)
 assert.ok(start.y-end.y>2.61&&start.distanceTo(end)>8)
 const {draw,adult,cub}=treetop({scene,guide,nav})
 const w={at:new Vector3(...world(shrine(0,0,71))),nav:{room:'grove'}}
 const eye=new Vector3(...shrine(0,1.41,71))
 let low=30,up=false,close=99
 const hind=adult.rig.children[0].children.slice(1,5).filter((_,i)=>i%2).map(node=>node.children[0].children[0])
 const pad=new Vector3()
 let peak=0,lastBound=0,settling=0,strides=0,halt=0,replant=0
 const pose=adult.pose
 adult.pose=state=>{
    if(state.trot>.96&&state.run>.65){
       strides++
       assert.ok(state.air<.06,'high bound during the short turning strides')
    }
    if(state.run>.78)peak=Math.max(peak,state.air)
    if(state.brace>.5&&state.run>.15){
       settling++
       lastBound=Math.max(lastBound,state.air)
       assert.equal(state.listen,0,'sitting up before the last landing')
    }
    pose(state)
 }
 const at=new Vector3(),facing=new Vector3(),delta=new Vector3()
 for(let i=0;i<60*25;i++){
    draw(eye,{dt:1/60},w)
    assert.ok(adult.root.visible&&!cub.root.visible)
    const p=adult.root.position
    if(i>0){
       delta.subVectors(p,at);delta.y=0
       assert.ok(p.distanceTo(at)<.086,'squirrel jumped at '+i)
       // Sample the visible hind paws as the animal comes to its
       // first stop in the clearing, before it sits up to listen.
       if(p.y<.01&&p.distanceToSquared(at)<1e-8&&halt<11){
          halt++
          for(const paw of hind)replant=Math.max(replant,pad.setFromMatrixPosition(paw.matrixWorld).y)
       }
       facing.set(0,0,1).applyQuaternion(adult.root.quaternion)
       assert.ok(delta.dot(facing)>=-.00001,'backwards slide at '+i)
    }
    at.copy(p)
    close=Math.min(close,p.distanceTo(eye))
    low=Math.min(low,p.y)
    if(low<.06&&p.y>1.72)up=true
 }
 assert.ok(low<.04&&up&&close<2.82)
 assert.ok(strides>4,'missing the change of gait on the bend')
 assert.ok(halt>=10&&replant>.02,'rear foot dragged under the hips at the end of the run')
 assert.ok(settling>=5&&peak>.75&&lastBound<.38*peak,'missing the shorter, low settling step')
 adult.pose=pose
 // Approach mid-run. The animal turns towards the tree before fleeing,
 // even if a phone misses frames during the approach.
 for(let i=0;i<320;i++){
    const dt=i%4===1?.108:1/30
    const pos=adult.root.position
    if(i===118)w.at.set(pos.x,pos.y+groundM,pos.z).multiplyScalar(1/unitM)
    at.copy(pos)
    draw(eye,{dt},w)
    facing.set(0,0,1).applyQuaternion(adult.root.quaternion)
    delta.subVectors(pos,at);delta.y=0
    assert.ok(delta.dot(facing)>=-.0001,'retreat reversed direction on a long frame '+i)
    assert.ok(delta.length()<=3.4*dt)
 }
 const camera=new Vector3(),socket=new Vector3()
 for(let i=0;i<485;i++){
    guide.update(null,1/60)
    guide.bones.trunk.localToWorld(socket.set(-.548,.745,0))
    camera.copy(socket);camera.z-=3.1
    draw(camera,{dt:1/60},null)
    assert.ok(!adult.root.visible&&cub.root.visible)
    const d=cub.root.position.distanceTo(socket)
    assert.ok(d>.14&&d<.158,'lost shoulder contact')
 }
})

test('The gardener picks a flower, carries it across the meadow and leaves it at the mossy sentinel',async()=>{
 const {gardener}=await import('../v3/内景/向导.js')
 const {sprig}=await import('../v3/内景/花事.js')
 const source=travel.rooms.get('grove').guide
 const patch=new Vector3(...shrine(1.762,.279,74.781)),rest=new Vector3(...shrine(4.306,.27,65.167))
 const point=new Vector3()
 for(const [night,showers] of [[0,0],[1,0],[0,1]]){
    const g=gardener(new Scene(),{probe:()=>groundM/unitM},source)
    const k=g.duty
    k.night=night;k.showers=showers
    let picking=0,placing=0,care=0,old=false
    for(let i=0;i<30*113;i++){
       g.update(null,1/30)
       care=Math.max(k.reach,care)
       if(k.held!==old){
          const target=k.held?patch:rest
          assert.ok(sprig(g,point).distanceTo(target)<.071,'stem and fingers separated')
          assert.ok(g.speed<.012)
          if(k.held)picking++
          else placing++
          old=k.held
       }
    }
    assert.ok(care>.94,'skipped the flower bed')
    assert.equal(picking,night||showers?0:1)
    assert.equal(placing,picking)
    assert.equal(k.laid,!!placing)
    assert.equal(k.held,false)
 }
})

test('interior strips and slopes keep the original precision across batch pages',async()=>{
 const T=await import('three')
 const {batch}=await import('../v3/内景/造型.js')
 const b=batch({bark:true}),p=[],dye=[],uv=[],faces=[]
 const origin=[100,-60,23],o=new T.Vector3(...origin)
 const slope=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(-.313,1,.129).normalize())
 const tint=new T.Color(0x794216)
 let rotate
 for(let i=0;i<9000;i++){
    if(i===250)rotate=b.onSlope(origin,.313,-.129)
    const v=new T.Vector3(100+i/3897,-60+Math.cos(i*.07),23+Math.sin(i*.41))
    const tone=.73+i*.00003,form=[v,v.toArray(),new Float64Array(v.toArray())][i%3]
    assert.equal(b.point(form,tint,tone,i%41,i*13),i)
    if(i>=250&&i<8755)v.sub(o).applyQuaternion(slope).add(o)
    if(i===8754)rotate()
    p.push(...v.toArray())
    dye.push(tint.r*tone,tint.g*tone,tint.b*tone)
    uv.push(i%41,i*13)
    if(i>=5&&i%3===2){
       b.strip(3,false)
       for(const a of [i-2,i-1])faces.push(a-3,a-2,a+1,a+1,a,a-3)
    }
 }
 const g=b.geometry()
 assert.deepEqual(g.attributes.position.array,new Float32Array(p))
 assert.deepEqual(g.attributes.color.array,new Float32Array(dye))
 assert.deepEqual(g.attributes.fibre.array,new Uint16Array(uv))
 assert.deepEqual(g.index.array,new Uint16Array(faces))
 b.point([2,3,4],0xaabbcc)
 assert.equal(b.geometry().attributes.position.count,9001)
 assert.equal(g.attributes.position.count,9000)
})

test('interior batches preserve numeric and mutable dyes and independent egg transforms',async()=>{
 const T=await import('three')
 const {batch}=await import('../v3/内景/造型.js')
 const set=batch(),tint=new T.Color(0x346598),expected=[]
 for(const [index,value] of [0x56712a,0x56712a,tint,tint,0x56712a].entries()){
    if(index===3)tint.setHex(0xefa928)
    const k=.72+index*.14
    set.point([index,0,1],value,k)
    expected.push(...new T.Color(value).multiplyScalar(k).toArray())
 }
 const points=[]
 for(const [detail,seed] of [[1,.83],[0,.45],[1,1.75]]){
    const p=[2,3,seed],r=[.3,.17,.88]
    set.egg(p,r,0xeed589,seed,detail)
    const g=new T.IcosahedronGeometry(1,detail),a=g.attributes.position
    for(let i=0;i<a.count;i++){
       const x=a.getX(i),y=a.getY(i),z=a.getZ(i)
       const k=1+.081*Math.sin(6*x+8*y+seed)*Math.cos(7*z+seed)
       a.setXYZ(i,x*k,y*k,z*k)
    }
    g.scale(...r).rotateY(seed).translate(...p)
    points.push(...a.array)
 }
 const g=set.geometry()
 assert.deepEqual(g.attributes.color.array.slice(0,15),Float32Array.from(expected))
 assert.deepEqual(g.attributes.position.array.slice(15),Float32Array.from(points))
})

test('The resting pilot brushes the outside of the pilot cap and releases it',async()=>{
 const trip=routesIn(new Scene(),wardrobe)
 const [x,y,z]=world(portal(-1.16,0,41.31)),[a,,b]=world(portal(-1.16,0,29))
 const heading=Math.atan2(a-x,b-z),dt=1/60
 await trip.teleportTo({room:'grove',spawn:[x,z,heading*180/Math.PI,y,2.5,.621]},false,2.5)
 const friend=trip.friend,n=friend.actor.link,index=n['finger-1_0c']
 // Track a point on the index pad in head space. The visible outer seam
 // curves outwards as the finger relaxes, not along a flat tangent.
 const pad=new Vector3(.000448,-.020257,.000888)
 let last,count=0,low=Infinity,high=-Infinity
 for(let i=0;i<480;i++){
    trip.step(dt,{})
    trip.frame(dt,48,false,i===0)
    if(!friend.settle||friend.hat<1.44||friend.hat>2.17)continue
    const p=n.head.worldToLocal(index.localToWorld(pad.clone()))
    assert.ok(p.x<-.133&&p.x>-.139&&p.y>.118&&p.y<.13&&p.z>.048&&p.z<.054,
              'index left the cap strap at '+friend.hat+'s '+p.toArray())
    if(last)assert.ok(last.distanceTo(p)<.0015,'abrupt grip')
    last=p;count++
    low=Math.min(low,p.y);high=Math.max(high,p.y)
 }
 assert.ok(count>=42&&high-low>.007,'missed the press and release')
 assert.equal(friend.settle,0)
})

test('Approaching, answering and passing the keeper keeps the hands clear of the walking gear',async()=>{
 const {Box3,Matrix4}=await import('three')
 const trip=routesIn(new Scene(),wardrobe)
 const [x,y,z]=world(portal(-1.16,0,41.31)),[a,,b]=world(portal(-1.16,0,29))
 const heading=Math.atan2(a-x,b-z),dt=1/60
 const leader=await trip.teleportTo({room:'grove',spawn:[x,z,heading*180/Math.PI,y,2.5,.621]},false,2.5)
 const friend=trip.friend,{bones,rig}=trip.rooms.get('grove').guide
 const {position,skinIndex}=rig.geometry.attributes
 // Each plate is rigid with an identity bind. Compare the mesh extents
 // in both joint frames, including the thumb on the returning hand.
 const bounds=new Map(rig.skeleton.bones.map(j=>[j,new Box3()]))
 const v=new Vector3(),matrix=new Matrix4(),to=new Box3()
 for(let i=0;i<position.count;i++){
    const j=rig.skeleton.bones[skinIndex.getX(i)]
    bounds.get(j).expandByPoint(v.fromBufferAttribute(position,i))
 }
 function apart(a,b){
    matrix.copy(a.matrixWorld).invert().multiply(b.matrixWorld)
    to.copy(bounds.get(b)).applyMatrix4(matrix)
    return !bounds.get(a).intersectsBox(to)
 }
 const hands=[],legs=[]
 for(const s of [-1,1]){
    hands.push(bones['hand'+s],bones['thumb'+s])
    for(let j=0;j<4;j++)hands.push(bones['digit'+s+'_'+j])
    legs.push(bones['shin'+s],bones['foot'+s])
 }
 for(const bone of [...hands,...legs])assert.ok(!bounds.get(bone).isEmpty())
 let stop,nod=0,wave=0,low=Infinity,high=-Infinity
 const restShift=[0,0],knee=[[],[]]
 const lastKnee=new Map(),lastBend=new Map(),previousHip=new Map()
 let closed=false,closures=0,lids=0,fullyClosed=0
 let closest=Infinity,home=0,hip,lastDelta,screenGap=Infinity,previousSide=0
 const sideLens=new PerspectiveCamera(39,16/9,.25,60)
 for(let i=0;i<780;i++){
    const p=bones.root.position
    if(stop==null&&Math.hypot(p.x/unitM-leader.at.x,p.z/unitM-leader.at.z)<.434)stop=i
    const rest=i<15||stop!=null&&i<stop+256||i>734
    trip.step(dt,rest?{}:{heading,amount:1})
    const shot=trip.frame(dt,48,false,i===0)
    // At 60 Hz the greeting should ease into the travelling shot even
    // when the idle clock drops to zero on the first step away.
    assert.ok(Math.abs(shot.keeperSide-previousSide)<.0025,'abrupt shoulder shift at '+i)
    previousSide=shot.keeperSide
    assert.ok(trip.friend===friend&&!leader.leap&&!friend.leap)
    // Carry the check through the final gathering step. A check that
    // ends at first contact misses the rise as the rear foot lifts.
    const braking=stop!=null&&i>=stop&&i<=stop+44
    if(braking){
       const height=friend.actor.link.hips.position.y
       if(hip!=null){
          const d=height-hip
          assert.ok(Math.abs(d)<.008,'a sudden drop on the last heel strike at '+i)
          if(lastDelta!=null)assert.ok(Math.abs(d-lastDelta)<.005,'rebound at '+i)
          lastDelta=d
       }
       hip=height
    }
    // Start walking out of both replies without dropping a full step
    // in one frame. Cancel changes of the rig origin on paving seams.
    if(stop!=null&&i>=stop+246&&i<=stop+281){
       for(const actor of [leader,friend]){
          const {x,y}=actor.actor.link.hips.position
          const height=y+actor.at.y*unitM
          const prev=previousHip.get(actor)
          const yaw=actor.actor.link.waist.rotation.y
          if(prev){
             if(prev.turn!=null)assert.ok(Math.abs(yaw-prev.yaw-prev.turn)<.021,'waist snapped out of greeting at '+i)
             assert.ok(Math.abs(x-prev.x)<.0038,'hip snapped sideways on restart at '+i)
             assert.ok(Math.abs(height-prev.height)<.009,'hip dropped on restart at '+i)
          }
          previousHip.set(actor,{x,height,yaw,turn:prev?yaw-prev.yaw:null})
       }
    }
    // A stable footprint alone won't reveal an almost straight knee
    // snapping back between two frames when the rear foot lets go.
    for(const p of [leader,friend])for(const s of [-1,1]){
       const joint=p.actor.link['knee'+s],angle=joint.rotation.x
       if(lastKnee.has(joint)){
          const delta=angle-lastKnee.get(joint)
          assert.ok(Math.abs(delta)<14*Math.PI/180,'abrupt knee extension at '+i)
          const reversal=braking&&p===friend?10:16
          if(lastBend.has(joint))assert.ok(Math.abs(delta-lastBend.get(joint))<reversal*Math.PI/180,
             'knee reversed too quickly at '+i)
          lastBend.set(joint,delta)
       }
       lastKnee.set(joint,angle)
    }
    bones.root.updateMatrixWorld(true)
    for(const hand of hands)for(const leg of legs){
       assert.ok(apart(hand,leg)||apart(leg,hand),hand.name+' and '+leg.name+' at '+i)
    }
    // At the last half-step a grout joint runs beneath the outside
    // of the right boot, with level support before and after it.
    if(i>=312&&i<=330)assert.ok(Math.abs(friend.feet[1].roll)<.04,
       'companion standing on the edge of a flag at '+i)
    if(i>=488&&i<=553){
       for(const [j,q] of [leader,friend].entries()){
          restShift[j]=Math.max(restShift[j],Math.abs(q.replyLean||0))
          const links=q.actor.link
          knee[j].push(links['knee1'].rotation.x-links['knee-1'].rotation.x)
          assert.ok(q.feet.every(f=>!f.air),'a load change moved a planted foot')
       }
    }
    if(trip.rooms.get('grove').guide.bird.state==='back'){
       const eye=bones.head.localToWorld(v.set(.083,.187,.236))
       closest=Math.min(closest,eye.distanceTo(bones.birdhead.getWorldPosition(new Vector3())))
       // A side view of the returning wing can cover either lens long
       // before there is physical contact. Compare projected centres.
       const focus=p.clone()
       focus.y+=1.84
       const heading=bones.root.rotation.y-57*Math.PI/180
       sideLens.position.set(7.6*Math.sin(heading),7.6*.134,7.6*Math.cos(heading)).add(focus)
       sideLens.lookAt(focus)
       sideLens.updateMatrixWorld()
       const pixels=v=>v.project(sideLens).multiply(new Vector3(256,144,0))
       const small=bones.head.localToWorld(new Vector3(-.097,.146,.236))
       for(const lamp of [pixels(eye),pixels(small)])for(const part of [bones.finch,bones.birdhead]){
          screenGap=Math.min(screenGap,lamp.distanceTo(pixels(part.getWorldPosition(new Vector3()))))
       }
       home++
    }
    nod=Math.max(nod,leader.keeperNod||0)
    if(leader.keeperNod>.53){
       const down=leader.actor.look.z>.5
       if(down&&!closed)closures++
       if(down)lids++
       if(leader.actor.look.z>.995)fullyClosed++
       closed=down
    }
    if(friend.wave&&friend.settle>.8&&friend.hat>1.1&&friend.hat<2.4){
       wave++
       const turn=friend.actor.link.waist.rotation.y
       high=Math.max(high,turn);low=Math.min(low,turn)
    }
 }
 assert.ok(stop>0&&nod>.8&&wave>40&&high-low>.035,'lost torso follow-through during the reply')
 assert.ok(closures===1&&lids>=8&&lids<=21,'the nod should include one brief eye closure')
 assert.ok(fullyClosed>=3&&fullyClosed<=16,'the lids should meet briefly, without a long hold')
 assert.ok(home>30&&closest>.44,'return flight too close to the lens')
 assert.ok(screenGap>6,'the returning bird crosses a lens in the side view')
 assert.ok(restShift.every(a=>a>.8)&&knee.every(a=>Math.max(...a)-Math.min(...a)>.025),
    'lost the change of support after the salute')
 assert.ok(Math.abs(leader.replyLean)<.01&&Math.abs(friend.replyLean)<.01)
 assert.ok(friend.settle<.1&&leader.keeperNod<.1,'the reply never returned to rest')
})

test('A toe spanning the groove between flags stays level on the slow approach',async()=>{
 const trip=routesIn(new Scene(),wardrobe)
 const [x,y,z]=world(portal(-1.16,0,41.31)),[a,,b]=world(portal(-1.16,0,29))
 const heading=Math.atan2(a-x,b-z),dt=1/30
 await trip.teleportTo({room:'grove',spawn:[x,z,heading*180/Math.PI,y,2.5,.621]},false,2.5)
 for(let i=0;i<=135;i++){
    trip.step(dt,i<8?{}:{heading,amount:1})
    trip.frame(dt,48,false,i===0)
    const foot=trip.friend.feet[0]
    if(i>=124)assert.ok(!foot.air&&Math.abs(foot.pitch)<.04,'shoe pitched into grout at '+i)
 }
})

test('Relaxed fingers cup across the palm without flaring the little finger or stacking the tips',async()=>{
 const trip=routesIn(new Scene(),wardrobe)
 const [x,y,z]=world(portal(-1.16,0,41.31))
 const leader=await trip.teleportTo({room:'grove',spawn:[x,z,0,y,2.5,.621]},false,2.5)
 for(let i=0;i<18;i++){
   trip.step(1/60,{})
   trip.frame(1/60,48,false,i===0)
   for(const actor of [leader,trip.friend])for(const side of [-1,1]){
      const n=actor.actor.link,palm=n['hand'+side],tips=[]
      palm.updateWorldMatrix(true,true)
      // Compare distal pad centres in wrist space, independent of
      // world orientation, individual arm swing and the cuff.
      let bend=0
      for(let j=0;j<4;j++){
         const key='finger'+side+'_'+j,tip=n[key+'c']
         const pad=new Vector3(0,-.728*tip.position.length(),0)
         tips.push(palm.worldToLocal(tip.localToWorld(pad)))
         const angle=-side*(n[key].rotation.z+n[key+'b'].rotation.z+tip.rotation.z)
         assert.ok(angle>bend+.085&&angle<1.75,'implausible resting curl')
         bend=angle
         if(j)assert.ok(tips[j].distanceTo(tips[j-1])>.014,'overlapping distal pads')
         if(j<2)assert.ok(-side*tip.rotation.z>.085&&-side*tip.rotation.z<.3,'unbent or hooked distal joint')
      }
      // Allow a full fingertip of vertical relief at the short edge
      // of a loose hand, even on the side carrying less weight.
      assert.ok(tips[3].y-tips[2].y>.011,'little finger level with the ring finger')
      const spread=Math.abs(tips[0].z-tips[3].z)
      assert.ok(spread>.048&&spread<(actor.boy?.069:.063),'hand fanned at rest '+spread)
   }
 }
})

test('The palm web and all four finger sockets have outward faces on both sides',async()=>{
 const {hand}=await import('../v2/旅人/hand.js')
 for(const boy of [false,true])for(const side of [-1,1]){
   const kit={parts:[],bone(){},at(){return this},piece(g){this.parts.push({g})}}
   hand(kit,{boy,armX:0,wrist:0},side)
   const {g}=kit.parts[0],{position,normal}=g.attributes,ix=g.index.array
   const a=new Vector3(),b=new Vector3(),c=new Vector3(),n=new Vector3()
   let worst=1
   for(let i=0;i<ix.length;i+=3){
      a.fromBufferAttribute(position,ix[i])
      b.fromBufferAttribute(position,ix[i+1]).sub(a)
      c.fromBufferAttribute(position,ix[i+2]).sub(a)
      b.cross(c).normalize()
      for(let j=i;j<i+3;j++)worst=Math.min(worst,b.dot(n.fromBufferAttribute(normal,ix[j])))
   }
   assert.ok(worst>0,'folded palm at '+[boy,side,worst])
 }
})

test('The gallery herbs stay on or above the flaring paving',async()=>{
 const {inPortal}=await import('../v3/中轴.js')
 const {width}=await import('../v3/内景/门厅.js')
 const geometry=travel.rooms.get('grove').ivy.geometry
 const {position,normal}=geometry.attributes
 const counts=[0,0],roots=new Set()
 for(let i=0;i<position.count;i++){
   const y=position.getY(i)
   if(y>.86)continue
   const [across,d]=inPortal(position.getX(i),position.getZ(i))
   if(d<37||d>44||Math.abs(across)<3||Math.abs(across)>width(d)+.07)continue
   counts[Number(across>0)]++
   // The top of every floor block is at -.146+.28/2.
   assert.ok(y>=-.00601,'leaf below the flags at '+[across,d,y])
   if(y<-.00599)roots.add(i)
 }
 assert.ok(Math.min(...counts)>300,'missing gallery plants on one side')
 // Triangles emerging from the stone must have distinct corners and
 // wind the same way as the smoothly shaded blade.
 const a=new Vector3(),b=new Vector3(),c=new Vector3(),ix=geometry.index.array
 assert.ok(roots.size>20,'missing stems')
 let faces=0
 for(let i=0;i<ix.length;i+=3){
    if(!roots.has(ix[i])&&!roots.has(ix[i+1])&&!roots.has(ix[i+2]))continue
    a.fromBufferAttribute(position,ix[i])
    b.fromBufferAttribute(position,ix[i+1]).sub(a)
    c.fromBufferAttribute(position,ix[i+2]).sub(a)
    b.cross(c)
    for(let j=i;j<i+3;j++)assert.ok(b.dot(a.fromBufferAttribute(normal,ix[j]))>0,'collapsed or folded leaf at '+ix[i])
    faces++
 }
 assert.ok(faces>=roots.size,'unattached stems')
})
