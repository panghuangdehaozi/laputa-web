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
import {stoneRoads} from '../v2/阶街.js'
import {slopes} from '../v2/旅人/梯距.js'
import {visits,district} from '../v3/水庭漫游.js'
import {hilltop,causeway} from '../v3/水系.js'

globalThis.LOOMS=['A','B'].map(name=>new Uint8Array(readFileSync(new URL('../v2/旅人/'+name+'.ao',import.meta.url))))
const W=workshop()
terrace(W)
stoneRoads(W)
const city=W.finish()
for(const m of city.children)m.geometry.computeBoundingBox()
const upper=survey(city)
const wardrobe=companions(new Scene(),shadowKit(),{},new DirectionalLight(),false)
const route=routesIn(city,wardrobe)
const path=(seconds,input={},check)=>{for(let i=0;i<Math.round(seconds*60);i++){
 route.step(1/60,input)
 check?.(route.hero,route.friend,i)
}}
const source=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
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

test('Uphill runners swing both arms past the waist and clear a stair without a high kick',async()=>{
 const b=slopes[0],az=b.l+(3*b.L+.08)/b.r
 for(const boy of [false,true]){
    const w=await route.enter(boy,9,0,[b.r*Math.sin(az),b.r*Math.cos(az),az*180/Math.PI+90,b.y+3*b.N*b.rise+.055])
    const {root,link}=w.actor,point=new Vector3()
    const at=name=>root.worldToLocal(link[name].getWorldPosition(point)).multiplyScalar(.1)
    const hands=[[],[]],knees=[]
    path(2.3,{y:1,run:true},(_,__,i)=>{
       if(i<42||w.riser<.95)return
       const hipY=at('hips').y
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
    assert.ok(Math.max(...knees)<.09,'knee too high on the main staircase '+Math.max(...knees))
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
