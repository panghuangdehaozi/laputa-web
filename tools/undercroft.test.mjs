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
