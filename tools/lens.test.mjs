import test from 'node:test'
import assert from 'node:assert/strict'
import {PerspectiveCamera,OrthographicCamera} from 'three'
import {
  takeView,compose,translate,turn,opticalZoom,edgeLimit,exportSize,fit,codeFor,readCode,linkFor,extractCode,roomForView
} from '../v3/镜头/构图.js'
import {forecast} from '../v3/四时.js'

const near=(a,b,tolerance=1e-7)=>assert.ok(Math.abs(a-b)<tolerance,`${a} ≠ ${b}`)
const base=()=>({
 focus:[1.24321,32.061,-7.304],az:-27,el:-15,distance:.62,height:.825,ratio:390/844,
 shiftX:.145,shiftY:-.071,time:2.07,skyTime:3.901,sun:48,room:'grove',climate:forecast('flow',91),hero:false
})

test('Prepare only a linked room or the arcade visible beyond the northern gate',()=>{
 const p=base()
 assert.equal(roomForView(readCode('LP1.3~0~9000')),null)
 assert.equal(roomForView(readCode(codeFor(p))),'grove')
 for(const room of ['sky','water','heart']){
    const place={...p,room}
    assert.equal(roomForView(readCode(codeFor(place))),room==='heart'?'heart':null)
 }
 const gate={...p,room:'sky',focus:[0,1,-33]}
 assert.equal(roomForView(gate),'heart')
 assert.equal(roomForView({...gate,distance:0}),null)
 assert.equal(roomForView({...gate,focus:[20,1,-33]}),null)
})

test('The photo starts at the rendered eye including both portrait lens offsets',()=>{
 const cam=new PerspectiveCamera(61,390/844,.005,310)
 cam.position.set(1,3,5)
 cam.lookAt(2,3,4)
 cam.setViewOffset(cam.aspect,1,.02,-.07,cam.aspect,1)
 cam.filmOffset=.64
 cam.updateProjectionMatrix()
 const scene={az:-45,el:0,distance:Math.SQRT2,time:4,climate:forecast('arc'),traveller:{nav:{room:'grove'}}}
 const plate=takeView(cam,scene,390/844)
 near(plate.focus[0],2)
 near(plate.focus[2],4)
 near(plate.shiftX,cam.projectionMatrix.elements[8])
 near(plate.shiftY,cam.projectionMatrix.elements[9])
 const q=compose(plate)
 near(q.span/plate.ratio,2*scene.distance*Math.tan(61*Math.PI/360))
 q.climate.rain=.127
 assert.equal(scene.climate.rain,0)
 assert.equal(plate.room,'grove')
 assert.equal(plate.skyTime,4)
})

test('Orthographic panoramas preserve the panned centre and crop without stretching',()=>{
 const cam=new OrthographicCamera(-93,107,52,-48,.1,300)
 cam.position.set(0,0,190)
 const a=takeView(cam,{az:0,el:0,time:0,focus:[0,0,0]},2)
 assert.deepEqual(a.focus,[7,2,0])
 assert.equal(a.distance,0)
 near(compose(a).span,100)
 near(compose({...a,ratio:.5}).span,50)
})

test('A dolly respects the viewing direction, orbits do not flip, and zoom has hard limits',()=>{
 const p={...base(),az:0,el:0,focus:[0,0,0]}
 translate(p,1,2,3)
 assert.deepEqual(p.focus,[1,2,-3])
 turn(p,810,167)
 assert.equal(p.az,90)
 assert.ok(p.el<90)
 p.el=0
 translate(p,0,0,1)
 near(p.focus[0],0)
 const z=p.height
 opticalZoom(p,2)
 near(p.height,z/2)
 opticalZoom(p,1e12)
 assert.ok(p.height>0)
 opticalZoom(p,1e-12)
 assert.ok(p.height/p.distance<5)
})

test('Aspect mattes fit the actual viewport and exports use the native WebGL limits',()=>{
 assert.equal(edgeLimit(8192,{deviceMemory:8}),8192)
 assert.equal(edgeLimit(8192,{deviceMemory:2}),1920)
 assert.equal(edgeLimit(8192,{deviceMemory:4}),2560)
 assert.equal(edgeLimit(4096,{platform:'MacIntel',maxTouchPoints:5}),2560)
 assert.equal(edgeLimit(1024,{deviceMemory:4}),1024)
 const a=fit(390,844,16/9)
 assert.equal(a.width,390)
 near(a.height,390*9/16,1)
 const b=fit(1600,900,9/16)
 assert.equal(b.height,900)
 near(b.width,900*9/16,1)
 assert.deepEqual(exportSize(16/9,8192),[3840,2160])
 assert.deepEqual(exportSize(9/16,8192),[2160,3840])
 for(const ratio of [.43,1,1.33333,2.33]){
   for(const max of [2048,4096]){
     const [w,h]=exportSize(ratio,max)
     assert.ok(w<=max&&h<=max&&w*h<=8700000)
     near(w/h,ratio,.0025)
   }
 }
})

test('A shared view has no user or file data and restores height, weather and the clock',()=>{
 const p={...base(),traveller:{position:5},name:'private'}
 const before=JSON.stringify(p),code=codeFor(p)
 assert.ok(code.length<230)
 const k=readCode(code)
 assert.equal(k.room,'grove')
 assert.equal(k.hero,false)
 assert.equal(codeFor(k),code)
 for(const key of ['sun','time','skyTime','ratio','height','distance','az','el','shiftX','shiftY'])near(k[key],p[key],.00001)
 for(const key of Object.keys(p.climate))near(k.climate[key],p.climate[key],.001)
 assert.equal(JSON.stringify(p),before)
 const link=linkFor(p,'https://abc.test/itinerary/index.html?secret=42#draft')
 assert.ok(link.startsWith('https://abc.test/itinerary/index.html#'))
 assert.doesNotMatch(link,/private|secret|draft|position/)
 assert.equal(extractCode(link),code)
 assert.equal(extractCode(new URL(link).hash),code)
 assert.equal(extractCode(code),code)
 assert.equal(linkFor(p,'file:///private/site.html'),code)
})

test('Untrusted coordinates, truncated data and unrelated page fragments cannot enter the renderer',()=>{
 const code=codeFor(base())
 for(const val of [undefined,'',true,{},'#help',code+'a',code+'~1',code+'<script>',code.slice(0,-10),'#scene=NaN','0'.repeat(2000)]){
    assert.equal(readCode(val),null)
 }
 for(const change of [{time:Infinity},{focus:[0,1,1e6]},{ratio:0},{room:'constructor'},{height:-10},{el:1000},{sun:NaN},{climate:{...base().climate,rain:2}}])
   assert.throws(()=>codeFor({...base(),...change}))
})

import {journey,viewAt,stationAt,duration,roomsAhead} from '../v3/镜头/游程.js'

test('A tour prepares the first visible interior before the outdoor approach',()=>{
 const ship=journey.findIndex(s=>s.name==='云下归航')
 assert.equal(journey[ship].room,'sky')
 for(const id of ['grove','heart']){
    const first=journey.findIndex((s,i)=>roomForView(viewAt(i,0,9/16))===id)
    if(id==='heart')assert.equal(first,ship)
    assert.ok(first>=2&&!roomsAhead(first-3).has(id))
    assert.ok(roomsAhead(first-2).has(id))
    assert.ok(roomsAhead(first-1).has(id))
 }
 assert.equal(roomsAhead(journey.length-1).size,0)
})

test('A time-based uninterrupted journey covers both interiors, open air and the sunken city',()=>{
 assert.ok(journey.length>=10&&duration>=90)
 assert.equal(stationAt(-2).index,0)
 assert.equal(stationAt(duration+6).index,journey.length-1)
 assert.equal(stationAt(duration).seconds,journey.at(-1).seconds)
 assert.equal(new Set(journey.map(s=>s.name)).size,journey.length)
 const areas=new Set()
 let lastEnd=0
 for(const [i,stop] of journey.entries()){
    assert.equal(stop.start,lastEnd)
    assert.equal(stationAt(stop.start).index,i)
    const p=viewAt(i,0,16/9),q=viewAt(i,stop.seconds,16/9)
    assert.notDeepEqual({...p,time:0,skyTime:0},{...q,time:0,skyTime:0})
    areas.add(p.room)
    lastEnd+=stop.seconds
    for(const ratio of [16/9,390/844,1,2.2]){
       let prev
       for(let step=0;step<=stop.seconds*6;step++){
          const a=viewAt(i,step/6,ratio)
          const link=codeFor(a)
          assert.equal(codeFor(readCode(link)),link)
          if(prev){
             const d=Math.abs(a.az-prev.az)
             assert.ok(Math.min(d,360-d)<4&&Math.abs(a.el-prev.el)<4,'camera cut within '+i)
          }
          prev=a
       }
       const calm=viewAt(i,0,ratio,true)
       assert.deepEqual(calm,viewAt(i,stop.seconds*.89,ratio,true))
    }
 }
 assert.equal(lastEnd,duration)
 assert.deepEqual(areas,new Set(['sky','grove','water','heart']))
})

import {Group,Object3D,Vector3} from 'three'
import {arrival as dock} from '../v2/北港.js'
import {afterRain} from '../v3/塔畔.js'

test('A staged arrival can be rewound without moving the real deck or spending the first landing',()=>{
 const group=new Group(),hull=new Object3D(),link=new Object3D(),blade=new Object3D()
 hull.userData.source='ship'
 link.userData.source='gangways'
 blade.userData.rotor={centre:[1.24,.63,-1.9],axis:'x',turns:6}
 group.add(hull,link,blade)
 const live=dock(group)
 const watcher=new Vector3(0,2,-31)
 const geometry=()=>[...hull.position.toArray(),...blade.position.toArray(),...blade.quaternion.toArray(),
    ...link.position.toArray(),link.visible]
 const initial=geometry()
 assert.equal(live.started,false)
 const parked=live.present(41)
 near(parked.traffic,25.5)
 assert.equal(link.visible,true)
 near(hull.position.y,0)
 live.present(7.5)
 const inAir=geometry()
 assert.equal(link.visible,false)
 assert.notDeepEqual(inAir,initial)
 const code=codeFor({...base(),berthTime:7.5,denTime:-1})
 live.present(11)
 live.present(readCode(code).berthTime)
 assert.deepEqual(geometry(),inAir)
 near(live.dy,-16)
 assert.equal(live.elapsed,0)
 assert.equal(live.started,false)
 live.present()
 assert.deepEqual(geometry(),initial)
 live.advance(4,watcher)
 const running=geometry(),clock=live.elapsed
 assert.ok(live.started)
 live.present(25);live.present(0)
 live.present()
 assert.deepEqual(geometry(),running)
 assert.equal(live.elapsed,clock)
})

test('Seeking back to a shower reproduces the same pose and droplets, including a shared shot',()=>{
 const sample=afterRain()
 const at=t=>{
    const actor=sample(t)
    return [actor.at.toArray(),actor.yaw,{...actor.pose}]
 }
 const i=journey.findIndex(s=>s.den),shot=viewAt(i,.88,1.75)
 const a=at(shot.denTime)
 assert.ok(a[2].dry>.12)
 const b=at(7.25)
 assert.notDeepEqual(a[0],b[0])
 assert.deepEqual(at(readCode(codeFor(shot)).denTime),a)
 assert.deepEqual(at(7.25),b)
 assert.throws(()=>codeFor({...shot,denTime:11}))
 assert.throws(()=>codeFor({...shot,berthTime:-3}))
 assert.throws(()=>codeFor({...shot,berthTime:Infinity}))
})

function tourCamera(p){
 const k=Math.PI/180,a=p.az*k,b=p.el*k
 const camera=new PerspectiveCamera(2*Math.atan2(p.height/2,p.distance)/k,p.ratio,.001,160)
 const look=new Vector3(...p.focus)
 camera.position.set(Math.cos(b)*Math.sin(a),Math.sin(b),Math.cos(b)*Math.cos(a)).multiplyScalar(p.distance).add(look)
 camera.lookAt(look)
 camera.setViewOffset(p.ratio,1,p.shiftX*p.ratio/2,-p.shiftY/2,p.ratio,1)
 camera.updateMatrixWorld()
 return camera
}

test('The entire ship has breathing room from the start of its ascent until the cut to the pier',()=>{
 const i=journey.findIndex(s=>s.name==='云下归航')
 const port=dock(new Group())
 // Bow and outboard tips of the two tail fins in the harbour model.
 const marks=[[-15.6,-.18,-38.4],[15.52,-1.62,-41.99],[15.52,-1.62,-34.81]]
 for(const ratio of [390/844,9/16,1,4/3,16/9]){
    for(let frame=0;frame<=journey[i].seconds*60;frame++){
       const p=viewAt(i,frame/60,ratio)
       const camera=tourCamera(p),{dy}=port.present(p.berthTime)
       for(const [x,y,z] of marks){
          const ndc=new Vector3(x,y+dy,z).project(camera)
          assert.ok(Math.abs(ndc.x)<=.9&&Math.abs(ndc.y)<=.9,'clipped at '+ratio+' frame '+frame)
       }
    }
 }
})

test('The moving subject stays inside the portrait view through takeoff and landing',()=>{
 const get=afterRain(),i=journey.findIndex(s=>s.den)
 for(let frame=0;frame<=420;frame++){
    const p=viewAt(i,frame/60,390/844)
    const {at,yaw}=get(p.denTime)
    const camera=tourCamera(p)
    for(const d of [.038,-.102]){
       const point=at.clone().add(new Vector3(Math.sin(yaw)*d,.031,Math.cos(yaw)*d)).project(camera)
       assert.ok(Math.abs(point.x)<.92&&Math.abs(point.y)<.8,'framing at '+frame)
    }
 }
})
