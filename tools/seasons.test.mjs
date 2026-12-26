import {test} from 'node:test'
import assert from 'node:assert/strict'
import {almanac,forecast,skies,period} from '../v3/四时.js'
import {hilltop} from '../v3/水系.js'
import {openAir} from '../v3/雨幕.js'
import {Vector3,Group} from 'three'
import {scout} from '../v3/塔畔.js'
import {squirrel} from '../v3/狐松鼠.js'
import {padU,padV} from '../v3/水系.js'

test('one complete visit moves from clear air through showers, sunbreak, sunset, stars and dawn',()=>{
   let prev=forecast('flow')
   assert.deepEqual(prev,forecast('sun'))
   for(let frame=1;frame<=period*10;frame++){
      const sky=forecast('flow',frame/10)
      for(const [channel,value] of Object.entries(sky)){
         assert.ok(value>=0&&value<=1)
         assert.ok(Math.abs(value-prev[channel])<.019)
      }
      if(sky.rain>.12)assert.ok(sky.cloud>.15)
      if(sky.arc>.1)assert.ok(sky.wet>.21)
      prev=sky
   }
   assert.deepEqual(prev,forecast('sun'))
   assert.ok(forecast('flow',86).rain>.85)
   assert.equal(forecast('flow',126).arc,1)
   assert.equal(forecast('flow',216).hour,1)
   assert.equal(forecast('flow',273).night,1)
})

test('repeated sky changes start from the displayed colour, quiet visitors can skip the transition',()=>{
   const scene=almanac()
   scene.advance(67)
   for(const [name] of skies.slice(1)){
      const before={...scene.value}
      scene.choose(name)
      assert.deepEqual(scene.advance(0),before)
      scene.advance(.626)
   }
   const after={...scene.value}
   scene.choose('unknown')
   assert.equal(scene.mode,'sun')
   assert.deepEqual(scene.advance(0),after)
   scene.advance(2)
   assert.deepEqual(scene.value,forecast('sun'))
   scene.choose('night')
   assert.deepEqual(scene.advance(0,true),forecast('night'))
   scene.choose('flow')
   assert.ok(scene.advance(2).rain>.85)
   const frame={...scene.advance(0)}
   const next=scene.advance(period)
   for(const k in frame)assert.ok(Math.abs(frame[k]-next[k])<1e-12)
})

test('mist stops under the tower, vaults and interior ceilings but can fall on the open grass',()=>{
   const [x,z]=hilltop()
   const p=new Vector3(x,32.56,z)
   assert.equal(openAir(p),true)
   assert.equal(openAir(p,{room:'grove'}),false)
   assert.equal(openAir(p,{sight:()=>.62}),false)
   assert.equal(openAir(p,{sight:(a,b)=>a.distanceTo(b)}),true)
   p.y=32.08
   assert.equal(openAir(p),false)
   assert.equal(openAir(p.set(0,-1,0)),false)
   assert.equal(openAir(p.set(0,2,-29)),false)
})

test('the wind rose scout listens, bounds away from either visitor and stays off the pad',()=>{
   const [x,z]=hilltop(padU,padV)
   const scout1=scout(),start=scout1.at.clone()
   const cliff=start.clone().add(new Vector3(0,0,2))
   const close={at:start.clone().add(new Vector3(.01,0,.005))}
   const prev=new Vector3()
   let pause=0,moving=0,top=0
   for(let i=0;i<60*64;i++){
      prev.copy(scout1.at)
      const f=scout1.advance(1/60,{at:cliff},i>=125&&i<=181?close:null,null,{rain:i>3300?.93:0})
      if(i<=125)assert.ok(start.distanceTo(scout1.at)<.003)
      if(i===211)assert.ok(start.distanceTo(scout1.at)>.28)
      if(f.run<.08)pause++
      if(f.run>.76)moving++
      top=Math.max(top,Math.abs(f.look))
      assert.ok(scout1.at.distanceTo(prev)<.009)
      assert.ok(Math.hypot(scout1.at.x-x,scout1.at.z-z)>.447)
   }
   assert.ok(pause>820&&moving>180&&top>.32)
})

test('the two scales share one coat, not their poses, with a finite matrix for every joint',()=>{
   const group=new Group()
   const small=squirrel(group),other=squirrel(group,true,1.01,3.9)
   assert.equal(small.mesh.geometry,other.mesh.geometry)
   const kin=small.mesh.material.uniforms.bones.value
   assert.notEqual(kin[0],other.mesh.material.uniforms.bones.value[0])
   assert.ok(small.mesh.material.vertexShader.includes('bones['+kin.length+']'))
   const attr=small.mesh.geometry.attributes
   const set=new Set(attr.joint.array)
   assert.equal(set.size,kin.length)
   assert.ok(Array.from(set).every(i=>kin[i]))
   const p=new Vector3(),end=new Vector3()
   const last=kin.at(-1)
   p.setFromMatrixPosition(last)
   for(let i=0;i<=140;i++){
      const t=i/140
      small.pose({time:t*2.41,tread:3*t,run:t,listen:1-t,look:.662* Math.sin(t*2),turn:t-.5})
      assert.ok(kin.every(m=>m.elements.every(Number.isFinite)))
      if(i>0)assert.ok(end.distanceTo(new Vector3().setFromMatrixPosition(last))<.091)
      end.setFromMatrixPosition(last)
   }
   assert.ok(p.distanceTo(end)>.13)
})
